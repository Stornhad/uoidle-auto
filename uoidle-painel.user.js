// ==UserScript==
// @name         UO Idle — Painel do Auto
// @namespace    uoidle-auto
// @version      0.1.0
// @description  Painel de leitura do UO Idle Auto: nível, XP/h, virtudes, fila, personagens e eventos. Não clica em nada no jogo; só lê. O único botão que age é Pausar/Retomar, que chama o próprio script.
// @match        https://uoidle.com/jogar*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.__uoPainel) return;

  // ------------------------------------------------------------------
  // Leitura (nunca escreve no estado do script principal)
  // ------------------------------------------------------------------
  const LSG = (k, d) => { try { const v = localStorage.getItem('uoAuto.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const auto = () => window.__uoAuto || null;
  const logs = () => (auto()?.logs || []).slice();
  const hojeTag = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  const hm = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dur = min => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h ${String(m).padStart(2, '0')}` : `${m} min`; };
  const num = n => n == null ? '—' : Number(n).toLocaleString('pt-BR');

  const personagem = () => {
    const w = q('.chrome-portrait-wrap'); if (!w) return null;
    const linhas = (w.parentElement?.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
    const nivel = parseInt(w.innerText, 10);
    const classeLinha = linhas.find(l => /Lv\./.test(l)) || '';
    const pctTxt = q('.chrome-anel-xp')?.style.getPropertyValue('--pct');
    return {
      nome: linhas[1] || linhas[0] || '?',
      classe: (classeLinha.split('·')[0] || '').trim(),
      nivel: Number.isFinite(nivel) ? nivel : null,
      pct: pctTxt ? parseFloat(pctTxt) : null,
      energia: q('.chrome-id-energia-tempo')?.innerText.trim() || '—',
      ouro: q('.chrome-id-moeda')?.innerText.trim() || '—',
      cacando: !!q('.hunt-stop'),
    };
  };

  const grupo = () => {
    const cards = qa('.party-slot-card strong.friends-nome').map(e => e.innerText.trim());
    if (!cards.length) return null;
    const lider = (cards.find(c => c.includes('★')) || '').replace(/★/g, '').trim();
    return { lider, n: cards.length };
  };

  let filaCache = { t: 0, v: null };
  const filaServidor = () => { // "In the hunt queue — 1 of 7"
    if (Date.now() - filaCache.t < 15e3) return filaCache.v;
    let v = null;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => /hunt queue/i.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
    const n = w.nextNode();
    if (n) { const txt = (n.parentElement?.parentElement?.innerText || n.nodeValue).replace(/\s+/g, ' '); const m = txt.match(/(\d+)\s*of\s*(\d+)/i); v = m ? { pos: +m[1], total: +m[2] } : { pos: null, total: null }; }
    filaCache = { t: Date.now(), v }; return v;
  };

  // XP/h ao vivo: amostra a barra de XP a cada minuto (só em memória)
  const amostras = [];
  const amostrar = () => {
    const p = personagem(); if (!p || p.nivel == null || p.pct == null) return;
    amostras.push({ t: Date.now(), nome: p.nome, x: p.nivel + p.pct / 100 });
    while (amostras.length && Date.now() - amostras[0].t > 60 * 60e3) amostras.shift();
  };
  const xpAoVivo = nome => {
    const a = amostras.filter(s => s.nome === nome && Date.now() - s.t <= 15 * 60e3);
    if (a.length < 2) return null;
    const [i, f] = [a[0], a[a.length - 1]]; const h = (f.t - i.t) / 36e5; if (h < 2 / 60) return null;
    return { porHora: (f.x - i.x) * 100 / h, min: Math.round(h * 60) };
  };

  const ultimoXPLog = nome => {
    const l = logs().reverse().find(x => x.includes(`XP/h ${nome}:`)); if (!l) return null;
    const m = l.match(/XP\/h [^:]+:\s*([^,]*),\s*grupo de (\d+).*?([\d.]+)%\/h/);
    return m ? { caca: m[1].trim() || '?', grupo: +m[2], porHora: +m[3], hora: l.slice(6, 11) } : null;
  };

  const piorPeca = nome => {
    const l = logs().reverse().find(x => x.includes(`equip ${nome}:`)); if (!l) return null;
    const pares = [...l.slice(15).matchAll(/(\d+)\/(\d+)/g)].map(m => +m[1] / +m[2]).filter(r => r > 0 && r <= 1.01);
    return pares.length ? Math.round(Math.min(...pares) * 100) : null;
  };

  const virtudes = nome => {
    const p = LSG('virtPend.' + nome, null);
    const pend = p?.lista || [];
    const ultima = v => LSG('virtMorte.' + v + '.' + nome, 0);
    return ['Compassion', 'Spirituality'].map(v => ({
      nome: v,
      pendente: pend.includes(v),
      desde: ultima(v),
      proxima: pend.includes(v) ? p.prox : null,
      semOuro: pend.includes(v) && p.semOuro ? p.semOuro : 0,
    }));
  };

  const outros = ativo => {
    const chars = LSG('chars', []), zs = LSG('zerados', {}), agora = Date.now();
    return chars.filter(c => c.nome !== ativo).map(c => {
      const parado = LSG('parado.' + c.nome, 0), semEq = Math.max(LSG('semEquip.' + c.nome, 0), LSG('faltaEquip.' + c.nome, 0));
      let st = 'livre', cor = 'ok';
      if (parado > agora - 3 * 36e5) { st = 'parado (perda de XP)'; cor = 'ruim'; }
      else if (semEq > agora - 2 * 36e5) { st = 'sem equipamento'; cor = 'ruim'; }
      else if (zs[c.nome] > agora - 3 * 36e5) { st = `sem energia desde ${hm(zs[c.nome])}`; cor = 'neutro'; }
      return { nome: c.nome, nivel: c.nivel, classe: c.classe, st, cor };
    }).sort((a, b) => (b.nivel || 0) - (a.nivel || 0));
  };

  const proximoBoss = () => {
    const H = [0, 4, 8, 12, 16, 20], d = new Date();
    for (let i = 1; i <= 24 * 60; i++) { const t = new Date(d.getTime() + i * 60e3); if (t.getMinutes() === 0 && H.includes(t.getHours())) return { hora: t, min: i }; }
    return null;
  };

  const resumoHoje = () => {
    const tag = hojeTag(), L = logs().filter(l => l.startsWith(tag));
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const hist = LSG('xp.hist', []).filter(h => h.ts >= +t0);
    const por = {}; for (const h of hist) { const o = por[h.nome] = por[h.nome] || { ini: h.nivel, fim: h.nivel, ti: h.ts, tf: h.ts }; if (h.ts < o.ti) { o.ti = h.ts; o.ini = h.nivel; } if (h.ts > o.tf) { o.tf = h.ts; o.fim = h.nivel; } }
    const niveis = Object.values(por).reduce((a, o) => a + Math.max(0, o.fim - o.ini), 0);
    const ouroVirt = L.filter(l => /virtude .*(ativada|renovada) \(/.test(l)).reduce((a, l) => a + (+((l.match(/\((\d+) gp\)/) || [])[1] || 0)), 0);
    return {
      niveis, personagens: Object.keys(por).length,
      mortes: L.filter(l => /MORTE \(log do jogo\)/.test(l) && !/SIMULADA/.test(l)).length,
      ouroVirt, idas: L.filter(l => /reabastecendo \(/.test(l)).length,
      erros: L.filter(l => /erro:|travado/.test(l)).length,
      desde: L[0] ? L[0].slice(6, 11) : null,
    };
  };

  const TIPOS = [
    { id: 'morte', re: /MORTE \(log|PERDA DE XP/, rot: 'Morte', cor: '#f3a99c' },
    { id: 'alerta', re: /ALERTA|travado|erro:/, rot: 'Alerta', cor: '#f3a99c' },
    { id: 'virtude', re: /virtude .*(ativada|renovada)|virtudes pós-morte|virtudes pendentes/, rot: 'Virtude', cor: '#9fe0a8' },
    { id: 'troca', re: /entrando com|trocando para/, rot: 'Troca', cor: '#c9b897' },
    { id: 'boss', re: /na arena do boss|boss terminou|faltam tickets|não entro/, rot: 'Boss', cor: '#e8c56a' },
    { id: 'compra', re: /reabastecendo \(|comprou \d+|reparo .*Repair all/, rot: 'Compra', cor: '#c9b897' },
    { id: 'pausa', re: /pausado pelo|retomado pelo|recarregando/, rot: 'Sistema', cor: '#a8977c' },
  ];
  const eventos = filtro => {
    const out = [];
    for (const l of logs().reverse()) {
      const tp = TIPOS.find(t => t.re.test(l)); if (!tp) continue;
      if (filtro === 'importantes' && (tp.id === 'compra' && !/reabastecendo/.test(l))) continue;
      if (filtro !== 'tudo' && filtro !== 'importantes' && tp.id !== filtro) continue;
      out.push({ hora: l.slice(6, 11), tipo: tp, txt: l.slice(15) });
      if (out.length >= 30) break;
    }
    return out;
  };

  // ------------------------------------------------------------------
  // Interface (Shadow DOM: o CSS do painel não vaza para o jogo nem o contrário)
  // ------------------------------------------------------------------
  const host = document.createElement('div'); host.id = 'uopainel-host';
  host.style.cssText = 'position:fixed;left:8px;bottom:96px;z-index:99998';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{all:initial}
    *{box-sizing:border-box}
    .btn{font:600 12px Inter,system-ui,sans-serif;background:rgba(20,10,5,.92);color:#e8c56a;border:1px solid #8a6a2a;border-radius:6px;padding:6px 10px;cursor:pointer;min-height:32px}
    .btn:hover{background:#2a1d10}
    .painel{position:absolute;left:0;bottom:40px;width:400px;max-width:calc(100vw - 24px);max-height:72vh;overflow:auto;background:#15100b;color:#eadfcb;border:1px solid #3a2c1c;border-radius:12px;padding:14px;font:13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:12px}
    .esc{display:none}
    .topo{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .tit{font:700 15px Cinzel,Georgia,serif;color:#e8c56a}
    .mut{color:#a8977c;font-size:11px}
    .pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-weight:600;font-size:12px}
    .on{background:#1f3a24;color:#9fe0a8}.off{background:#4a3a14;color:#f0d27a}
    .card{background:#1e170f;border:1px solid #3a2c1c;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px}
    .nome{font:600 18px Cinzel,Georgia,serif;color:#f3e6cc}
    .nv{font-size:28px;font-weight:700;color:#e8c56a;line-height:1}
    .barra{height:8px;background:#2c2216;border-radius:999px;overflow:hidden}.barra>div{height:100%;background:#e8c56a}
    .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    .cel{background:#261d13;border-radius:6px;padding:6px 8px}.cel b{display:block;font-size:13px}
    .chips{display:flex;flex-wrap:wrap;gap:6px}
    .chip{border-radius:6px;padding:3px 8px;font-size:11px;font-weight:600}
    .ok{background:#1f3a24;color:#9fe0a8}.ruim{background:#4a1f1a;color:#f3a99c}.neutro{background:#2c2216;color:#c9b897}.aviso{background:#3a2f14;color:#f0d27a}
    .linha{display:flex;justify-content:space-between;gap:8px;font-size:12px}
    .ev{display:grid;grid-template-columns:40px 58px minmax(0,1fr);gap:4px 8px;font-size:12px}
    .filtros{display:flex;gap:4px;flex-wrap:wrap}
    .f{font:600 11px Inter,sans-serif;background:#261d13;color:#c9b897;border:0;border-radius:999px;padding:4px 10px;cursor:pointer}
    .f.sel{background:#e8c56a;color:#1a1208}
    h3{margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#a8977c;font-weight:600}
  </style>
  <button class="btn" id="abrir" type="button" title="Painel do UO Idle Auto">Painel</button>
  <div class="painel esc" id="painel" role="dialog" aria-label="Painel do UO Idle Auto"></div>`;
  (document.body || document.documentElement).appendChild(host);

  const $ = id => root.getElementById(id);
  let aberto = false, filtro = 'importantes';
  $('abrir').addEventListener('click', () => { aberto = !aberto; $('painel').classList.toggle('esc', !aberto); if (aberto) render(); });

  // construção segura (textContent; nada de HTML vindo do log)
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const add = (pai, ...f) => { f.filter(Boolean).forEach(x => pai.appendChild(x)); return pai; };

  function render() {
    if (!aberto) return;
    try {
      const P = $('painel'); P.replaceChildren();
      const a = auto(), p = personagem(), pausado = LSG('pausado', false) === true;

      // topo
      const topo = el('div', 'topo');
      const esq = add(el('div'), el('div', 'tit', 'UO Idle Auto'), el('div', 'mut', a ? `script v${a.version}` : 'script principal não encontrado'));
      const st = el('span', 'pill ' + (!a ? 'off' : pausado ? 'off' : 'on'), !a ? 'desligado' : pausado ? 'Pausado' : 'Rodando');
      const bt = el('button', 'btn', pausado ? 'Retomar' : 'Pausar'); bt.type = 'button';
      bt.disabled = !a; bt.addEventListener('click', () => { const x = auto(); if (!x) return; if (LSG('pausado', false) === true) x.retomar?.(); else x.pausar?.(); setTimeout(render, 300); });
      add(topo, esq, add(el('div', 'chips'), st, bt)); P.appendChild(topo);

      const boss = proximoBoss(); let alvo = null; try { alvo = a?.bossAlvo?.(); } catch {}
      if (boss) P.appendChild(el('div', 'mut', `Próximo boss ${hm(boss.hora)} (em ${dur(boss.min)})${alvo ? ' · vai ' + alvo : a?.cfg?.boss === false ? ' · boss desligado' : ' · nenhum personagem apto'}`));

      const fila = filaServidor();
      if (fila) P.appendChild(add(el('div', 'chips'), el('span', 'chip aviso', `Fila do servidor: ${fila.pos ?? '?'} de ${fila.total ?? '?'} · não saia da fila`)));

      // personagem ativo
      if (p) {
        const c = el('div', 'card');
        add(c, add(el('div', 'linha'), add(el('div'), el('div', 'nome', p.nome), el('div', 'mut', p.classe + (p.cacando ? ' · caçando' : ' · fora da caçada'))), el('div', 'nv', p.nivel ?? '?')));
        const vivo = xpAoVivo(p.nome), ult = ultimoXPLog(p.nome);
        const taxa = vivo?.porHora ?? ult?.porHora ?? null;
        const falta = p.pct != null ? 100 - p.pct : null;
        const eta = taxa > 0 && falta != null ? dur(falta / taxa * 60) : '—';
        add(c, add(el('div', 'linha'), el('span', null, p.pct != null ? `${p.pct.toFixed(1)}% para o nível ${(p.nivel || 0) + 1}` : '—'), el('span', 'mut', `próximo nível em ${eta}`)));
        const b = el('div', 'barra'), bi = el('div'); bi.style.width = (p.pct || 0) + '%'; b.appendChild(bi); c.appendChild(b);
        const g = el('div', 'grid');
        const cel = (r, v) => { const d = el('div', 'cel'); add(d, el('span', 'mut', r), el('b', null, v)); return d; };
        add(g,
          cel('XP/h ao vivo', vivo ? `${vivo.porHora.toFixed(0)}% (${vivo.min} min)` : 'medindo…'),
          cel('XP/h 30 min', ult ? `${ult.porHora.toFixed(0)}% · ${ult.hora}` : '—'),
          cel('Energia', p.energia),
          cel('Ouro', p.ouro),
          cel('Pior peça', (() => { const v = piorPeca(p.nome); return v == null ? '—' : v + '%'; })()),
          cel('Caçada', ult ? `${ult.caca} · ${ult.grupo}p` : '—'));
        c.appendChild(g);
        const gr = grupo(); if (gr) c.appendChild(el('div', 'mut', `Grupo de ${gr.lider || '?'} (${gr.n})`));
        const vs = add(el('div', 'chips'), ...virtudes(p.nome).map(v => v.pendente
          ? el('span', 'chip ruim', `${v.nome} pendente${v.semOuro ? ` · falta ouro (${num(v.semOuro)})` : v.proxima ? ` · tenta ${hm(v.proxima)}` : ''}`)
          : el('span', 'chip ok', `${v.nome} ok${v.desde ? ' · ' + hm(v.desde) : ''}`)));
        if (virtudes(p.nome).some(v => v.pendente)) vs.appendChild(el('span', 'chip aviso', 'Modo conservador'));
        c.appendChild(vs);
        const prey = logs().reverse().find(l => /Prey escolhido/.test(l)); if (prey) c.appendChild(el('div', 'mut', 'Prey: ' + prey.split('Prey escolhido:')[1].trim()));
        P.appendChild(c);
        const os = outros(p.nome);
        if (os.length) { const o = el('div', 'card'); o.appendChild(el('h3', null, 'Outros personagens')); os.forEach(x => add(o, add(el('div', 'linha'), el('span', null, `${x.nome} · ${x.nivel ?? '?'}`), el('span', 'chip ' + x.cor, x.st)))); P.appendChild(o); }
      } else P.appendChild(el('div', 'card', 'Na tela de personagens ou carregando.'));

      // hoje
      const r = resumoHoje(), h = el('div', 'card'); h.appendChild(el('h3', null, `Hoje${r.desde ? ' (registro desde ' + r.desde + ')' : ''}`));
      const g2 = el('div', 'grid');
      const cel2 = (t, v) => add(el('div', 'cel'), el('span', 'mut', t), el('b', null, v));
      add(g2, cel2('Níveis', '+' + r.niveis), cel2('Mortes', String(r.mortes)), cel2('Erros', String(r.erros)), cel2('Ouro virtudes', num(r.ouroVirt)), cel2('Idas à cidade', String(r.idas)), cel2('Personagens', String(r.personagens)));
      h.appendChild(g2); P.appendChild(h);

      // eventos
      const e = el('div', 'card'); e.appendChild(el('h3', null, 'Eventos'));
      const fs = el('div', 'filtros');
      [['importantes', 'Importantes'], ['morte', 'Mortes'], ['alerta', 'Alertas'], ['virtude', 'Virtudes'], ['compra', 'Compras'], ['tudo', 'Tudo']].forEach(([id, rot]) => { const b = el('button', 'f' + (filtro === id ? ' sel' : ''), rot); b.type = 'button'; b.addEventListener('click', () => { filtro = id; render(); }); fs.appendChild(b); });
      e.appendChild(fs);
      const lista = el('div', 'ev');
      const evs = eventos(filtro);
      if (!evs.length) lista.appendChild(el('span', 'mut', 'Nada registrado.'));
      evs.forEach(x => { const t = el('span', null, x.tipo.rot); t.style.color = x.tipo.cor; t.style.fontWeight = '600'; add(lista, el('span', 'mut', x.hora), t, el('span', null, x.txt)); });
      e.appendChild(lista); P.appendChild(e);
      P.appendChild(el('div', 'mut', 'Só leitura. Atualiza a cada 5 s com o painel aberto.'));
    } catch (err) { try { $('painel').replaceChildren(el('div', 'card', 'Painel: erro ao ler (' + err.message + '). O script principal não é afetado.')); } catch {} }
  }

  // Timers próprios, independentes do script principal
  setInterval(() => { try { amostrar(); } catch {} }, 60e3);
  setTimeout(() => { try { amostrar(); } catch {} }, 3000);
  setInterval(() => { try { render(); } catch {} }, 5000);

  window.__uoPainel = { versao: '0.1.0', render, _amostras: amostras };
})();
