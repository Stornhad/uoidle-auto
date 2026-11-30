// ==UserScript==
// @name         UO Idle — Auto (Gauntlet + grupo público por nível)
// @namespace    uoidle-auto
// @version      5.6.5
// @description  Boss do Doom Gauntlet, grupo público por nível, reabastecimento por peso e troca de personagem quando a energia acaba.
// @match        https://uoidle.com/jogar*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Stornhad/uoidle-auto/main/uoidle-auto.user.js
// @downloadURL  https://raw.githubusercontent.com/Stornhad/uoidle-auto/main/uoidle-auto.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (window.__uoAuto) window.__uoAuto.stop();

  // =====================================================================
  // CONFIGURAÇÃO (pode mudar pelo console: __uoAuto.set({ margem: 5 }))
  // =====================================================================
  const KEY = 'uoAuto.cfg';
  const DEFAULTS = {
    boss: true,            // entrar em todo boss do Gauntlet
    grupoPublico: true,    // caçar sempre em grupo público
    margemSolo: 0,         // grupo próprio: nível recomendado máx = seu nível + margem
    margemSoloFragil: -15, // mago/arqueiro sozinho (sem tank): só caçada com rec <= nível - 15
    tankObrigatorio: true, // mago/arqueiro só ficam em grupo com guerreiro
    classesAmigos: { Kxota: 'warrior', 'Death-Knight': 'warrior', 'Yuri KC': 'warrior', Elentari: 'warrior', KillJoy: 'mage', 'Death-Mago': 'mage', Stornhad: 'mage', MagoMerDin: 'mage', MinamotonoTame: 'ranger', HahmedHasheed: 'ranger' },
    reservaOuro: 30000,    // virtudes só gastam o que passa dessa reserva (equipamento/reparo primeiro)
    margemGrupo: 10,       // grupo de outros: aceita até seu nível + margem (grupo protege)
    esperaPedido: 60,      // segundos esperando o líder aceitar
    tentativasAntesDeAbrir: 1, // sem grupo público bom na 1ª tentativa: abre o próprio
    loot: null,            // null = padrão do jogo ao abrir grupo
    recarregarSeAtualizar: true,
    difMaxSolo: 'medio',    // dificuldade máxima ao abrir o próprio grupo
    // níveis extras exigidos por dificuldade (grupos maiores, mais fortes/elites)
    penalidadeDif: { trivial: 0, facil: 0, medio: 3, desafiador: 8, dificil: 12, pesadelo: 18, inferno: 25 },
    reabastecer: true,      // compra insumos nos NPCs
    folgaPeso: 0.15,        // deixa 15% do peso livre para loot
    trocarPersonagem: true, // energia zerada -> troca para outro personagem da conta
    energiaMinimaVoltar: 60,// min de energia para voltar a caçar com um personagem que estava zerado
    amigos: ['Kxota', 'KillJoy', 'Death-Knight', 'Death Mago', 'Elentari', 'MinamotonoTame', 'Stornhad', 'HahmedHasheed'], // prioridade (inclui seus personagens)
    ouroMinimo: 5000,       // não compra se o ouro ficar abaixo disso
    reparar: true,          // repara o equipamento no Blacksmith a cada ida à loja
    resgatarCorreio: true, diaria: true, prey: true,
    autoRecarregar: true,   // recarrega a página se travar
    guildaPrioridade: true, // grupos de membros da guilda têm prioridade (como amigos)
    focarMissoes: true,     // prefere caçadas que contam para as missões da guilda
    coletarWorkers: true,   // coleta mina/fazenda/couro/madeira (sem VIP a coleta é manual)
    // Treino de ofício com o ouro que sobrar acima da reserva (aprovado pelo jogador)
    investir: [{ personagem: 'MinamotonoTame', npc: 'carpenter', alvo: 65, reserva: 15000 }],
    distribuirPontos: true, // gasta os pontos de skill/status/atributo seguindo o plano da classe
    liderGuilda: ['Stornhad', 'Elentari'], // por guilda: o primeiro desta lista que estiver na guilda do personagem lidera as missões // quem puxa a caçada de missão; os outros da guilda seguem o grupo dele
    limparMochila: false,    // peso acima do limite: derrete metal e vende loot comum (nunca materiais nem insumos)
    pesoLimpeza: 0.92,     // acima do que o reabastecimento enche (85%), senão os dois brigam
    cacaFixa: null,         // ex.: { monstro: 'ratman', dif: 'facil' } — força a caçada (null = escolha automática)
    personagemGauntlet: null, // nome do personagem que faz os bosses nesta conta (null = o de maior nível)
    meus: ['Stornhad', 'Elentari', 'MinamotonoTame', 'MagoMerDin', 'HahmedHasheed'], // seus personagens, em ordem de quem puxa o grupo (o 1º presente lidera; os outros entram no grupo dele)
    juntarMeus: true,
    abaixoMax: 8,           // caçada recomendada mais de N níveis abaixo do seu = fácil demais (missão e grupos de estranhos são ignorados)
    intervaloTroca: 3,
    armaDoPersonagem: {},   // ex.: { Elentari: 'fencing' } — fixa a skill de arma do guerreiro (senão usa a mais alta)
    nivelProtecao: 10,      // abaixo deste nível, só entra em grupos até a dificuldade abaixo (mesmo de amigos)
    difMaxProtegido: 'medio',      // minutos mínimos entre duas trocas de personagem
    amigosSemLimite: true,  // entra no grupo dos amigos mesmo acima do nível
  };
  let cfg = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  if (!Array.isArray(cfg.amigos)) cfg.amigos = DEFAULTS.amigos;
  cfg.amigos = [...new Set([...cfg.amigos, ...DEFAULTS.amigos, 'MagoMerDin'])];
  if (cfg.pesoLimpeza === 0.8) cfg.pesoLimpeza = 0.92; // migração v5.0.6
  if (cfg.liderGuilda === 'Stornhad') cfg.liderGuilda = ['Stornhad', 'Elentari']; // migração v5.0.16
  if (!cfg.mig521) { cfg.mig521 = true; cfg.limparMochila = false; } // v5.2.1: limpeza desligada (risco de derreter/vender item raro; hoje não vendeu nada)
  if (!cfg.mig514) { cfg.mig514 = true; cfg.tentativasAntesDeAbrir = 1; if ((cfg.abaixoMax ?? 12) === 12) cfg.abaixoMax = 8; if (Array.isArray(cfg.meus) && !cfg.meus.includes('MagoMerDin')) cfg.meus.splice(3, 0, 'MagoMerDin'); } // migração v5.1.4
  const ehAmigo = nome => cfg.amigos.some(a => a.toLowerCase() === String(nome || '').trim().toLowerCase());
  const save = () => localStorage.setItem(KEY, JSON.stringify(cfg));

  // =====================================================================
  // TABELA DO BESTIÁRIO (wiki do jogo) — família -> criaturas
  // dif = a partir de qual dificuldade aparece; rec = nível recomendado (mínimo da faixa)
  // =====================================================================
  const DIFS = ['trivial', 'facil', 'medio', 'desafiador', 'dificil', 'pesadelo', 'inferno'];
  const DIF_RE = [/trivial/i, /easy|f[áa]cil/i, /medium|m[ée]dio/i, /challenging|desafiador/i, /hard|dif[íi]cil/i, /nightmare|pesadelo/i, /inferno/i];
  const difDeTexto = t => { const i = DIF_RE.findIndex(re => re.test(t || '')); return i < 0 ? null : DIFS[i]; };
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  // Montado lendo a wiki do jogo (Progress > Wiki > Bestiary) e guardado por 7 dias.
  const BKEY = 'uoAuto.bestiario';
  let BESTIARIO = (() => { try { const c = JSON.parse(localStorage.getItem(BKEY) || 'null'); return c && Date.now() - c.ts < 7 * 864e5 ? c.dados : {}; } catch { return {}; } })();
  const bestiarioPronto = () => Object.keys(BESTIARIO).length >= 10;

  /* v5.6.0: folga de nível por personagem depois de morrer (+5 por morte, perde 5 a cada 3 h) */
  const ajusteChar = () => { const a = LS.get('ajusteMorte', {})[nomePersonagem()]; if (!a) return 0; return Math.max(0, a.v - 5 * Math.floor((Date.now() - a.t) / (3 * 36e5))); };
  // Nível recomendado efetivo de uma caçada (família + dificuldade):
  // o maior entre as criaturas que aparecem até essa dificuldade.
  const recEfetivo = (familia, dif) => {
    const f = BESTIARIO[familia]; if (!f) return null;
    const di = DIFS.indexOf(dif);
    const recs = f.criaturas.filter(c => DIFS.indexOf(c.dif) <= di).map(c => c.rec);
    return recs.length ? Math.max(...recs) + ((cfg.penalidadeDif || {})[dif] || 0) + ajusteChar() : null;
  };
  const semArtigo = n => String(n || '').trim().replace(/^(a|an|the|um|uma|o)\s+/i, '').toLowerCase();
  const familiaDoMonstro = nome => Object.keys(BESTIARIO).find(k => BESTIARIO[k].criaturas.some(c => semArtigo(c.nome) === semArtigo(nome)));

  // XP medido: caçada (família) que rendeu bem abaixo das outras do personagem é evitada.
  // solo = grupos de até 2 (o que o personagem consegue sozinho); grupo = 3+. Só conta com 15+ min medidos, últimos 4 dias.
  const taxasXP = (solo) => {
    const nome = nomePersonagem(), lim = Date.now() - 4 * 864e5, g = {};
    for (const h of LS.get('xp.hist', [])) { if (h.nome !== nome || h.ts < lim || !BESTIARIO[h.fam] || (solo ? h.grupo > 2 : h.grupo < 3)) continue; g[h.fam] = g[h.fam] || { min: 0, ganho: 0 }; g[h.fam].min += h.min; g[h.fam].ganho += h.ganho; }
    const t = {}; for (const [f, v] of Object.entries(g)) if (v.min >= 15) t[f] = v.ganho / v.min * 60; return t;
  };
  const morreuEm = fam => { const m = (LS.get('mortes', {})[nomePersonagem()] || {})[fam]; return !!m && m > Date.now() - 12 * 36e5; };
  const rendeBaixo = (fam, solo) => { if (morreuEm(fam)) return true; const t = taxasXP(solo), v = Object.values(t); if (t[fam] == null || v.length < 2) return false; return t[fam] < Math.max(...v) * (cfg.fatorXPRuim ?? 0.5); };
  // Melhor caçada própria para o nível: maior nível recomendado <= nível + margem
  const tetoSolo = nivel => nivel + (ehFragilClasse(classeEfetiva()) && cfg.tankObrigatorio !== false ? (cfg.margemSoloFragil ?? -15) : cfg.margemSolo);
  const melhorCaca = (nivel) => {
    if (cfg.cacaFixa?.monstro) { const fam = familiaDoMonstro(cfg.cacaFixa.monstro) || familiaDoMonstro(cfg.cacaFixa.monstro.replace(/([a-z])([A-Z])/g, '$1 $2')); return { fam: fam || cfg.cacaFixa.monstro, card: slug(cfg.cacaFixa.monstro), dif: cfg.cacaFixa.dif || 'facil', rec: fam ? recEfetivo(fam, cfg.cacaFixa.dif || 'facil') : 0, fixa: true }; }
    // 1º: caçada de missão aberta da guilda que caiba no nível (card com o nome de uma criatura da missão)
    const cards = [...document.querySelectorAll('.hunt-card[data-monstro]')].map(c => c.dataset.monstro);
    let bestM = null;
    for (const cr of criaturasMissao()) {
      const card = slug(cr); if (cards.length && !cards.includes(card)) continue;
      const fam = familiaDoMonstro(cr); if (!fam) continue;
      for (const dif of DIFS.slice(0, DIFS.indexOf(cfg.difMaxSolo) + 1)) {
        const rec = recEfetivo(fam, dif); if (rec == null || rec > tetoSolo(nivel)) continue;
        if (!bestM || DIFS.indexOf(dif) > DIFS.indexOf(bestM.dif)) bestM = { fam, card, dif, rec, missao: true };
      }
    }
    if (bestM && bestM.rec >= nivel - (cfg.abaixoMax ?? 12) && !rendeBaixo(bestM.fam, true)) return bestM; // missão fácil demais para o nível não compensa
    let best = null;
    for (const [fam, f] of Object.entries(BESTIARIO)) {
      if (!f.card || rendeBaixo(fam, true)) continue; // rendeu menos da metade da melhor caçada medida (ex.: Troll a 8%/h)
      for (const dif of DIFS.slice(0, DIFS.indexOf(cfg.difMaxSolo) + 1)) {
        const rec = recEfetivo(fam, dif); if (rec == null) continue;
        if (rec <= tetoSolo(nivel) && (!best || rec > best.rec || (rec === best.rec && DIFS.indexOf(dif) > DIFS.indexOf(best.dif))))
          best = { fam, card: f.card, dif, rec };
      }
    }
    return best;
  };

  // =====================================================================
  // UTILITÁRIOS
  // =====================================================================
  // Timers num Web Worker: o navegador não desacelera workers quando a aba/janela fica em segundo plano
  const TW = (() => {
    try {
      const src = 'const t={};onmessage=e=>{const d=e.data;if(d.c==="s")t[d.i]=setTimeout(()=>postMessage(d.i),d.ms);else if(d.c==="i")t[d.i]=setInterval(()=>postMessage(d.i),d.ms);else{clearTimeout(t[d.i]);clearInterval(t[d.i]);}}';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      const cb = {}; let n = 0;
      w.onmessage = e => { const f = cb[e.data]; if (f) { if (f.once) delete cb[e.data]; f.fn(); } };
      // Usa o worker E o timer normal juntos: o que disparar primeiro vale (se o worker falhar, nada trava)
      const nativos = {};
      return {
        timeout: (fn, ms) => { const i = ++n; let feito = false; const f = () => { if (feito) return; feito = true; clearTimeout(nativos[i]); delete cb[i]; delete nativos[i]; fn(); };
          cb[i] = { fn: f, once: true }; w.postMessage({ c: 's', i, ms }); nativos[i] = setTimeout(f, ms); return i; },
        interval: (fn, ms) => { const i = ++n; let ult = 0; const f = () => { const t = Date.now(); if (t - ult < ms * 0.6) return; ult = t; fn(); };
          cb[i] = { fn: f, once: false }; w.postMessage({ c: 'i', i, ms }); nativos[i] = setInterval(f, ms); return i; },
        clear: i => { delete cb[i]; w.postMessage({ c: 'x', i }); clearTimeout(nativos[i]); clearInterval(nativos[i]); delete nativos[i]; },
      };
    } catch { return { timeout: setTimeout.bind(window), interval: setInterval.bind(window), clear: i => { clearTimeout(i); clearInterval(i); } }; }
  })();
  const sleep = ms => new Promise(r => TW.timeout(r, ms));
  const vis = el => el && el.offsetParent !== null;
  const q = s => [...document.querySelectorAll(s)].find(vis);
  const qa = s => [...document.querySelectorAll(s)].filter(vis);
  const btnTxt = re => qa('button').find(b => re.test(b.innerText.trim()));
  // Log guardado no navegador (sobrevive a recarregar a página): __uoAuto.logs
  const logs = (() => { try { return JSON.parse(localStorage.getItem('uoAuto.log') || '[]'); } catch { return []; } })();
  const log = m => {
    const d = new Date(); const s = d.toLocaleDateString('pt-BR').slice(0, 5) + ' ' + d.toLocaleTimeString('pt-BR') + ' ' + m;
    logs.push(s); while (logs.length > 3000) logs.shift();
    try { localStorage.setItem('uoAuto.log', JSON.stringify(logs)); } catch {}
    console.log('[uoAuto] ' + s); badge(m);
  };

  const nivelPersonagem = () => {
    const n = parseInt(q('.chrome-portrait-wrap')?.innerText, 10);
    return Number.isFinite(n) ? n : null;
  };
  const brt = () => {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date());
    const g = t => +p.find(x => x.type === t).value;
    return { h: g('hour') % 24, m: g('minute'), s: g('second') };
  };
  const HORAS_BOSS = [0, 4, 8, 12, 16, 20];
  const janelaBoss = () => {
    const { h, m, s } = brt();
    if (HORAS_BOSS.includes(h) && m < 58) return true;
    if (HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 30) return true;
    return false;
  };

  // =====================================================================
  // JANELAS DO JOGO
  // =====================================================================
  // Nomes do menu em inglês e português
  const MENU = { Hunt: /^(Hunt|Caça)$/i, Progress: /^(Progress|Progresso)$/i, Wiki: /^Wiki$/i, Social: /^Social$/i, Mail: /^(Mail|Correio)$/i, Daily: /^(Daily|Di[áa]ria)$/i, Prey: /^Prey$/i, Guild: /^(Guild|Guilda)$/i };
  const menuItem = async (fam, nome) => {
    const reFam = MENU[fam] || new RegExp('^' + fam + '$', 'i');
    const reItem = MENU[nome] || new RegExp('^' + nome + '$', 'i');
    const achar = () => qa('button.chrome-icon').find(b => !b.classList.contains('chrome-familia') && reItem.test(b.innerText.trim()));
    let it = achar();
    if (!it) { const f = qa('button.chrome-familia').find(b => reFam.test(b.innerText.replace(/[▾\s]+$/, '').trim())); f && f.click(); await sleep(400); it = achar(); }
    if (it) { it.click(); await sleep(900); return true; }
    return false;
  };
  const abrirCaca = async () => {
    if (q('[data-hunt-abas]') || q('.hunt-stop')) return true;
    await menuItem('Hunt', 'Hunt');
    return !!(q('[data-hunt-abas]') || q('.hunt-stop'));
  };
  const painelGrupoAberto = () => !!q('.party-sair') || qa('p,span,div').some(e => e.childElementCount === 0 && /^(You are not in a party\.?|Você não está em um grupo\.?)$/i.test(e.textContent.trim()));
  const abrirGrupo = async () => {
    if (painelGrupoAberto()) return;
    const b = qa('button.chrome-icon').find(x => /(^|\n)\s*(Party|Grupo)$/.test(x.innerText.trim()));
    if (!b) { const f = qa('button.chrome-familia').find(x => /^Social/i.test(x.innerText.trim())); f?.click(); await sleep(400); }
    const b2 = b || qa('button.chrome-icon').find(x => /(^|\n)\s*(Party|Grupo)$/.test(x.innerText.trim()));
    if (b2) { b2.click(); await sleep(700); }
  };
  // Caçando/em grupo sem depender de a janela estar aberta
  const cacando = () => !!q('.hunt-stop') || !!document.querySelector('[data-hunt-ativo="true"]');
  // número de membros: lê o selo do menu (funciona com o menu fechado) ou a janela do grupo
  const tamanhoGrupo = () => {
    for (const b of document.querySelectorAll('button.chrome-icon')) { const m = (b.textContent || '').replace(/\s+/g, ' ').trim().match(/^(\d+)\s*(Party|Grupo)$/); if (m) return +m[1]; }
    const m2 = (q('.party-sair')?.closest('.gump-frame')?.innerText || '').match(/(\d+)\s*\/\s*\d+/); return m2 ? +m2[1] : 0;
  };
  const emGrupo = () => !!q('.party-sair') || tamanhoGrupo() > 1;
  /* v5.6.0: membros do grupo com classe (ícone), nível e vida lidos da janela do grupo */
  const membrosGrupo = () => [...(q('.party-sair')?.closest('.gump-frame')?.querySelectorAll('.party-slot-card') || [])].map(k => {
    const nome = (k.querySelector('.friends-nome')?.childNodes[0]?.textContent || (k.innerText || '').split('\n')[0] || '').trim();
    const classe = (k.querySelector('[data-classe-icone]')?.getAttribute('data-classe-icone') || '').toLowerCase();
    const nivel = +((k.innerText.match(/Lv\.\s*(\d+)/) || [])[1] || 0);
    const vm = (k.querySelector('.party-barra-vida')?.getAttribute('title') || '').match(/(\d+)\s*\/\s*(\d+)/);
    return { nome, classe, nivel, vida: vm ? +vm[1] : null };
  });
  const classeEfetiva = () => { const n = nomePersonagem(); return classeAtual() || ((LS.get('chars', []).find(c => c.nome === n) || {}).classe || '').toLowerCase() || (cfg.classesAmigos || {})[n] || 'mage'; }; // desconhecida = frágil (falha para o lado seguro)
  const sairDoGrupo = async () => { try { await abrirGrupo(); } catch (e) {} for (let i = 0; i < 3 && (q('.party-sair') || emGrupo()); i++) { q('.party-sair')?.click(); await sleep(900); } return !q('.party-sair'); };
  const portaoAberto = () => { const n = nomePersonagem(); return !!n && (LS.get('portao.' + n, 0) > 0 || LS.get('semEquip.' + n, 0) > Date.now() - 2 * 36e5 || LS.get('parado.' + n, 0) > Date.now() - 3 * 36e5); };
  const ehFragilClasse = c => /mage|mago|ranger|archer|arqueiro/.test(String(c || '').toLowerCase());
  const temTankNoGrupo = () => { const m = membrosGrupo(); return m.some(x => !x.classe || (/warrior|guerreiro|paladin/.test(x.classe) && x.nome !== nomePersonagem() && x.vida !== 0)); }; // classe ainda sem ícone = indeterminado: conta como tank (não age)
  const ouroAtual = () => { const t = (q('.chrome-id-moeda')?.innerText || '').replace(/[^\d]/g, ''); return t ? +t : null; };
  const energiaZerada = () => { const e = q('.chrome-id-energia-tempo'); if (!e) return false; const t = e.innerText.trim(); return /^0\s*(min|h)?$/i.test(t) || /^0\s*h\s*0\s*min$/i.test(t) || /sem energia|no energy|out of energy/i.test(t); };
  const energiaMin = () => { const t = q('.chrome-id-energia-tempo')?.innerText || ''; const h = +(t.match(/(\d+)\s*h/) || [0, 0])[1]; const m = +(t.match(/(\d+)\s*min/) || [0, 0])[1]; return t ? h * 60 + m : null; };
  const nomePersonagem = () => (q('.chrome-portrait-wrap')?.parentElement?.innerText.split('\n')[1] || '').trim();
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('uoAuto.' + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem('uoAuto.' + k, JSON.stringify(v)) };

  // =====================================================================
  // SUPRIMENTOS E REABASTECIMENTO
  // =====================================================================
  // chave do jogo -> [NPC, item da loja, peso por unidade, essencial?]
  const LOJA = {
    arrow: ['carpenter', 'arrow', 0.1, true], bolt: ['carpenter', 'bolt', 0.1, true],
    bandage: ['reagents', 'bandage', 0.1, false],
    healPotion: ['alchemist', 'heal', 1, false], curePotion: ['alchemist', 'cure', 1, false], refreshPotion: ['alchemist', 'refresh', 1, false],
    manaPotion: ['alchemist', 'mana', 1, false],
  };
  const REAG = ['blackPearl', 'bloodMoss', 'garlic', 'ginseng', 'mandrakeRoot', 'nightshade', 'spidersSilk', 'sulfurousAsh', 'batWing', 'graveDust', 'daemonBlood', 'noxCrystal', 'pigIron'];
  const lojaDe = k => LOJA[k] || (REAG.includes(k) || /silk|pearl|moss|garlic|ginseng|mandrake|nightshade|ash|wing|dust|blood|crystal|iron/i.test(k)
    ? ['reagents', k.toLowerCase().replace(/root$/, ''), 0.1, true] : null);

  const lerSuprimentos = async () => {
    const b = q('.chrome-suprimentos-botao'); if (!b) return null;
    const aberto = b.getAttribute('aria-expanded') === 'true';
    if (!aberto) { b.click(); await sleep(400); }
    const l = {}; document.querySelectorAll('[data-suprimento]').forEach(e => l[e.dataset.suprimento] = { qtd: +e.dataset.qtd || 0, pouco: e.classList.contains('is-pouco') });
    if (!aberto) b.click();
    return l;
  };
  // Consumo por hora de cada item, medido enquanto caça (guardado por personagem)
  const registrarConsumo = (sup) => {
    const nome = nomePersonagem(); if (!nome || !sup) return;
    const h = LS.get('consumo.' + nome, { ult: null, taxa: {} });
    const agora = Date.now();
    if (h.ult && cacando()) {
      const dt = (agora - h.ult.t) / 36e5;
      if (dt > 0.05 && dt < 2) for (const [k, v] of Object.entries(sup)) {
        const gasto = (h.ult.q[k] ?? v.qtd) - v.qtd;
        if (gasto >= 0) h.taxa[k] = (h.taxa[k] ?? 0) * 0.7 + (gasto / dt) * 0.3; // média móvel
      }
    }
    if (!h.ult || agora - h.ult.t > 3 * 60e3 || !cacando()) h.ult = { t: agora, q: Object.fromEntries(Object.entries(sup).map(([k, v]) => [k, v.qtd])) };
    LS.set('consumo.' + nome, h);
  };
  const taxas = () => LS.get('consumo.' + nomePersonagem(), { taxa: {} }).taxa;
  const peso = () => { const p = qa('[role=progressbar]').find(e => /Weight|Peso/i.test(e.getAttribute('aria-label') || '')); return p ? { atual: +p.getAttribute('aria-valuenow'), max: +p.getAttribute('aria-valuemax') } : null; };

  // Monta a lista de compras: divide o peso livre entre os itens usados, na proporção do consumo
  const listaDeCompras = (sup) => {
    const l = listaDeCompras0(sup), tx = taxas(), pz = peso();
    // bandagem no fim: compra garantida (mesmo com a mochila pesada ou sem consumo medido) — é o que mantém vivo
    if ((sup?.bandage?.qtd ?? 99) <= 5 && !l.some(x => x.k === 'bandage') && pz && pz.max - pz.atual > 5) {
      const qtd = Math.min(Math.max(100, Math.round((tx.bandage || 0) * 3)), Math.floor((pz.max - pz.atual - 2) / 0.1));
      if (qtd >= 10) l.push({ k: 'bandage', npc: 'reagents', id: 'bandage', qtd, essencial: true, atual: sup.bandage.qtd });
    }
    return l;
  };
  const listaDeCompras0 = (sup) => {
    const tx = taxas(), pz = peso(); if (!pz) return [];
    let livre = pz.max * (1 - cfg.folgaPeso) - pz.atual; if (livre <= 1) return [];
    const usados = Object.entries(tx).filter(([k, t]) => t > 1 && lojaDe(k));
    const total = usados.reduce((a, [, t]) => a + t, 0); if (!total) return [];
    return usados.map(([k, t]) => { const [npc, id, pesoUn, essencial] = lojaDe(k); const qtd = Math.floor((livre * t / total) / pesoUn); return { k, npc, id, qtd, essencial, atual: sup[k]?.qtd ?? 0 }; })
      .filter(x => x.qtd >= 10);
  };
  // bandagem acabando de vez também tira da caça (é a cura de ranger/guerreiro)
  const precisaRepor = (sup, soEssencial) => {
    const tx = taxas();
    return Object.entries(sup || {}).some(([k, v]) => { const l = lojaDe(k); const t = tx[k] || 0; if (!l || (t <= 1 && !(k === 'bandage' && v.qtd <= 5))) return false; if (soEssencial && !l[3] && !(k === 'bandage' && v.qtd <= Math.max(5, t * 0.25))) return false; return v.pouco || v.qtd < t * 0.5; });
  };

  const comprar = async (npc, id, qtd) => {
    const abrirNpcs = async () => { if (q('[data-npc]')) return; const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); };
    await abrirNpcs();
    if (!q(`.city-shop-gump [data-loja-item="${id}"]`)) {
      q('[data-npcs-voltar]')?.click(); await sleep(300);
      q(`[data-npc="${npc}"]`)?.click(); await sleep(700);
      q(`[data-npc-ir="${npc}"]`)?.click();
      for (let i = 0; i < 60 && !q(`.city-shop-gump [data-loja-item="${id}"]`); i++) {
        await sleep(1000);
        if (i === 5 && /Leave the hunt|Saia da caça/i.test(q('.npcs-acoes')?.innerText || '')) { await sairDaCacaEsperar(); q(`[data-npc-ir="${npc}"]`)?.click(); }
      }
    }
    const cel = q(`.city-shop-gump [data-loja-item="${id}"]`);
    if (!cel) { log(`loja de ${npc} não abriu`); return false; }
    const ouro = parseInt((q('.city-shop-saldo')?.innerText || '').split('\n')[0].replace(/\D/g, ''), 10);
    if (Number.isFinite(ouro) && ouro < cfg.ouroMinimo) { log(`ouro abaixo do mínimo (${ouro} gp): sem compras`); return 'sem-ouro'; }
    if (cel.classList.contains('is-locked')) { log(`${id}: bloqueado nessa loja`); return false; }
    cel.click(); await sleep(500);
    const det = q('.city-shop-gump .city-shop-detail'); if (!det) return false;
    // não deixa a compra derrubar o ouro abaixo do mínimo
    const preco = parseInt((det.innerText.match(/(\d[\d,.]*)\s*\n?\s*(each|cada)/i) || [])[1]?.replace(/\D/g, ''), 10);
    if (Number.isFinite(ouro) && preco > 0) qtd = Math.min(qtd, Math.floor((ouro - cfg.ouroMinimo) / preco));
    if (qtd < 10) { log(`${id}: ouro não dá para comprar acima do mínimo`); return 'sem-ouro'; }
    det.querySelector('[data-loja-passo="zerar"]')?.click(); await sleep(150);
    let falta = qtd - 1;
    for (const passo of [1000, 100, 10]) while (falta >= passo) { det.querySelector(`[data-loja-passo="${passo}"]`)?.click(); falta -= passo; await sleep(80); }
    const b = det.querySelector('.city-shop-action'); if (!b || b.disabled) { log(`não deu para comprar ${id} (ouro?)`); return false; }
    b.click(); await sleep(1500);
    log(`comprou ${qtd - falta} ${id}`);
    return true;
  };


  // =====================================================================
  // v5.6.0 MORTES PELO LOG DO JOGO (aba Log do chat): "[Hunt] DEATH: You died (a gargoyle)." + "...morreu (...). 64.014 XP — nível 48→47 (perda 40%)"
  // =====================================================================
  const processarMorte = (nome, monstro, xp, nvAntes, nvDepois, simulada) => {
    const agora = Date.now();
    const fam = familiaDoMonstro(monstro) || monstro || '?';
    const hist = LS.get('mortes.hist.' + nome, []).filter(x => agora - x.t < 12 * 36e5); hist.push({ t: agora, fam, monstro, xp }); LS.set('mortes.hist.' + nome, hist);
    const a = LS.get('ajusteMorte', {}); const atual = ajusteChar(); a[nome] = { v: Math.min(30, atual + 5), t: agora }; LS.set('ajusteMorte', a);
    const nFam = hist.filter(x => x.fam === fam).length;
    if (nFam >= 2) { const mm = LS.get('mortes', {}); mm[nome] = mm[nome] || {}; mm[nome][fam] = agora; LS.set('mortes', mm); } // rede de segurança: 2 mortes na mesma família = evita por 12 h
    { const ug = LS.get('ultimoGrupo', {}); if (ug.lider && !ehMeu(ug.lider)) { const lr = LS.get('liderRuim', {}); lr[ug.lider] = agora; LS.set('liderRuim', lr); } }
    LS.set('mortes.recente', agora); LS.set('portao.' + nome, agora); LS.set('ultimoGrupo', {});
    log(`${simulada ? '[SIMULADA] ' : ''}MORTE (log do jogo): ${nome} morreu para ${monstro || '?'}${xp ? `, -${xp} XP` : ''}${nvAntes ? `, nível ${nvAntes}→${nvDepois}` : ''}. Folga de nível +${a[nome].v}; ${nFam} morte(s) em ${fam}/12 h${nFam >= 2 ? ' → família evitada por 12 h' : ''}; equipamento será conferido antes de voltar`);
  };
  const lerMortesLog = async () => {
    const nome = nomePersonagem(); if (!nome) return;
    const ativo = qa('.chat-gump .chat-tab').find(b => b.classList.contains('chat-tab-active'));
    const tabLog = qa('.chat-gump .chat-tab').find(b => /^Log$/i.test(b.innerText.trim())); if (!tabLog) return;
    if (ativo !== tabLog) { tabLog.click(); await sleep(600); }
    const linhas = qa('.chat-gump .chat-log .chat-line').map(l => l.innerText.replace(/\s+/g, ' ').trim());
    if (ativo && ativo !== tabLog) { ativo.click(); await sleep(200); }
    const mortes = []; // pares: "You died (X)" + detalhe "morreu (X). N XP ... nível a→b"
    for (let i = 0; i < linhas.length; i++) {
      const m = linhas[i].match(/^(\d{1,2}:\d{2}).*You died \((.*?)\)/); if (!m) continue;
      const det = (linhas[i + 1] || '').match(/morreu \(.*?\)\.\s*([\d.]+)\s*XP(?:.*?(\d+)\s*[→>-]+\s*(\d+))?/i) || (linhas[i + 1] || '').match(/morreu \(.*?\)\.\s*([\d.]+)\s*XP/i);
      mortes.push({ hm: m[1], monstro: m[2], xp: det ? det[1] : '', a: det && det[2], d: det && det[3] });
    }
    const vistas = LS.get('mortes.sig.' + nome, null); const agora = Date.now(), cont = {};
    for (const mo of mortes) { cont[mo.hm + '|' + mo.monstro] = (cont[mo.hm + '|' + mo.monstro] || 0) + 1; mo.sig = mo.hm + '|' + mo.monstro + '|' + cont[mo.hm + '|' + mo.monstro]; }
    if (!vistas) { LS.set('mortes.sig.' + nome, mortes.map(m => ({ s: m.sig, t: agora }))); return; } // 1ª leitura (mesmo com log vazio): só marca o que já existia
    const conhecidas = new Set(vistas.map(v => v.s)); const novas = mortes.filter(m => !conhecidas.has(m.sig));
    LS.set('mortes.sig.' + nome, vistas.filter(v => agora - v.t < 24 * 36e5).concat(novas.map(m => ({ s: m.sig, t: agora }))));
    for (const mo of novas) processarMorte(nome, mo.monstro, mo.xp, mo.a, mo.d, false);
  };
  let tpHist = [];
  const repararTudo = async () => {
    /* v5.5.3: cada ofício conserta só as próprias peças (Ferreiro: armas/armaduras de metal; Tailor: couro/tecido; Carpenter: arcos/madeira). Antes só o Ferreiro era visitado e o resultado nunca era registrado. */
    for (const npc of ['farmbuy', 'tailor', 'carpenter']) {
      try {
        q('.city-shop-gump .gump-frame-close')?.click(); await sleep(300);
        if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
        q('[data-npcs-voltar]')?.click(); await sleep(300);
        q(`[data-npc="${npc}"]`)?.click(); await sleep(700);
        q(`[data-npc-ir="${npc}"]`)?.click();
        for (let i = 0; i < 40 && !q('.city-shop-gump'); i++) await sleep(1000);
        const aba = qa('.city-shop-gump button').find(b => /^(Repair|Reparar|Consertar)/i.test(b.innerText.trim()));
        if (!aba) { log(`reparo ${npc}: sem aba de reparo`); continue; }
        aba.click(); await sleep(800);
        const tudo = q('[data-loja-reparar-tudo]');
        if (!tudo) log(`reparo ${npc}: nada a consertar com este ofício`);
        else if (tudo.disabled) log(`reparo ${npc}: BOTÃO BLOQUEADO (${tudo.innerText.replace(/\s+/g, ' ').trim()}) — falta ouro ou material?`);
        else { const txt = tudo.innerText.replace(/\s+/g, ' ').trim(); tudo.click(); await sleep(1200); log(`reparo ${npc}: ${txt}`); }
        q('.city-shop-gump .gump-frame-close')?.click();
      } catch (e) { log('reparo falhou: ' + e.message); }
    }
  };

  // Coleta dos workers: vai até cada NPC de ofício e clica em "Collect" se houver estoque
  const temVip = () => !!q('.chrome-vip-selo-vip');
  const coletarWorkers = async (roles) => {
    if (!cfg.coletarWorkers || temVip()) return; // com VIP a coleta é automática
    for (const role of (roles || ['mina', 'fazenda', 'couro', 'lenhador'])) {
      try {
        if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
        q('[data-npcs-voltar]')?.click(); await sleep(300);
        if (!q(`[data-npc="${role}"]`)) continue;
        q(`[data-npc="${role}"]`).click(); await sleep(700);
        q(`[data-npc-ir="${role}"]`)?.click();
        let b = null;
        for (let i = 0; i < 45 && !b; i++) { await sleep(1000); b = qa('button').find(x => /^(Collect|Coletar|Harvest|Colher)\b/i.test(x.innerText.trim())); }
        if (b && !b.disabled && /[1-9]/.test(b.innerText)) { b.click(); await sleep(1200); log(`${role}: ${b.innerText.trim()}`); }
        b?.closest('[class*=gump],[class*=janela],[class*=mina],[class*=fazenda]')?.querySelector('.gump-frame-close')?.click(); await sleep(300);
      } catch (e) { log(`coleta ${role} falhou: ${e.message}`); }
    }
    q('.npcs-gump .gump-frame-close')?.click();
    LS.set('t.coleta', Date.now());
  };

  // Treina a skill de um ofício (botões "10x +1.0 / 2,860 gp") até o alvo, sem passar da reserva de ouro
  const investirOficio = async () => {
    const plano = (cfg.investir || []).find(i => i.personagem === nomePersonagem()); if (!plano) return;
    if (Date.now() - LS.get('t.investir.' + plano.personagem, 0) < 6 * 36e5) return;
    LS.set('t.investir.' + plano.personagem, Date.now());
    try {
      if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
      q('[data-npcs-voltar]')?.click(); await sleep(300);
      q(`[data-npc="${plano.npc}"]`)?.click(); await sleep(700); q(`[data-npc-ir="${plano.npc}"]`)?.click();
      let jan = null;
      for (let i = 0; i < 45 && !jan; i++) { await sleep(1000); jan = qa('.gump-frame').find(g => [...g.querySelectorAll('button')].some(b => /^\d+x\s*\+/.test(b.innerText.trim()))); }
      if (!jan) { log('investir: janela do ofício não abriu'); return; }
      for (let n = 0; n < 40; n++) {
        const skill = parseFloat((jan.innerText.match(/[A-Za-z]+\s+(\d+\.\d)\b/) || [])[1]);
        const ouro = parseInt((jan.querySelector('[class*=saldo]')?.innerText || '').split('\n')[0].replace(/\D/g, ''), 10);
        if (Number.isFinite(skill) && skill >= plano.alvo) { log(`investir: ${plano.npc} já está em ${skill}`); break; }
        const b = [...jan.querySelectorAll('button')].find(x => /^10x\s*\+/.test(x.innerText.trim())) || [...jan.querySelectorAll('button')].find(x => /^1x\s*\+/.test(x.innerText.trim()));
        const custo = parseInt((b?.innerText.match(/([\d,.]+)\s*gp/) || [])[1]?.replace(/\D/g, ''), 10);
        if (!b || b.disabled || !Number.isFinite(custo) || !Number.isFinite(ouro) || ouro - custo < plano.reserva) break;
        b.click(); await sleep(1200);
        log(`investir: treinou ${plano.npc} (${b.innerText.split('\n')[0]}) por ${custo} gp`);
      }
      jan.querySelector('.gump-frame-close')?.click();
    } catch (e) { log('investir falhou: ' + e.message); }
  };

  const sairDaCacaEsperar = async () => {
    if (!cacando()) return;
    await abrirCaca(); // o botão "Leave" só existe com a janela de caça aberta
    q('.hunt-stop')?.click(); await sleep(1000);
    btnTxt(/^(Leave in|Sair em)/i)?.click();
    for (let i = 0; i < 20 && cacando(); i++) await sleep(1000);
    await sleep(2000);
  };

  // Limpeza da mochila: derrete no Ferreiro e vende o loot comum nas lojas.
  // Nunca vende materiais de ofício nem insumos, e respeita os itens marcados com ⊘ no jogo.
  const PROTEGIDO = /rare|raro|rara|magic|mágic|epic|épic|legend|lend|unique|únic|exceptional|excepcional|set item|\+\d|board|log|ingot|ore|leather|hide|cotton|cloth|feather|shaft|arrow|bolt|bandage|potion|pearl|moss|garlic|ginseng|mandrake|nightshade|silk|ash|wing|dust|blood|crystal|iron$|wood|reagent|ticket|scroll|artifact|artefato/i;
  const limparMochila = async () => {
    if (!cfg.limparMochila) return false;
    const pz = peso(); if (!pz || pz.atual < pz.max * cfg.pesoLimpeza) return false;
    if (Date.now() - LS.get('t.limpeza', 0) < 30 * 60e3) return false;
    LS.set('t.limpeza', Date.now());
    const estavaEmGrupo = emGrupo();
    await sairDaCacaEsperar();
    log(`mochila pesada (${pz.atual}/${pz.max}): derretendo e vendendo o loot comum`);
    let vendidos = 0, derretidos = 0;
    for (const npc of ['farmbuy', 'tailor', 'carpenter']) {
      try {
        if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
        q('[data-npcs-voltar]')?.click(); await sleep(300); q(`[data-npc="${npc}"]`)?.click(); await sleep(700); q(`[data-npc-ir="${npc}"]`)?.click();
        let g = null; for (let i = 0; i < 45 && !g; i++) { await sleep(1000); g = q('.city-shop-gump'); }
        if (!g) continue;
        for (const aba of (npc === 'farmbuy' ? ['Smelt', 'Sell'] : ['Sell'])) {
          const ab = [...g.querySelectorAll('button')].find(b => new RegExp('^(' + aba + '|' + (aba === 'Sell' ? 'Vender' : 'Derreter') + ')$', 'i').test(b.innerText.trim()));
          if (!ab) continue; ab.click(); await sleep(1200);
          for (let n = 0; n < 40; n++) {
            const cel = [...g.querySelectorAll('.city-shop-cell[data-loja-item]')].find(c => vis(c) && !c.dataset.feito && !PROTEGIDO.test(c.dataset.lojaItem) && !/⊘/.test(c.innerText));
            if (!cel) break; cel.dataset.feito = '1';
            cel.click(); await sleep(600);
            const det = g.querySelector('.city-shop-detail'); const txt = det?.innerText || '';
            if (PROTEGIDO.test(txt.split('\n')[0] || '')) continue;
            // item raro: qualquer propriedade de raridade ou bônus no detalhe (ex.: "Artifact Rarity 5") -> nunca vende nem derrete
            if (/artifact rarity|raridade|rarity|resist|bonus|bônus|damage increase|hit chance|defense chance|lower mana|faster cast|spell damage|luck|sorte/i.test(txt)) { log(`limpeza: pulei item com propriedades (${(txt.split('\n')[0] || '').slice(0, 40)})`); continue; }
            const total = parseInt((txt.match(/(\d+)\s*in pack/i) || [])[1], 10) || 1;
            for (let k = 1; k < total && k < 200; k++) { [...det.querySelectorAll('button')].find(b => b.innerText.trim() === '+')?.click(); await sleep(40); }
            const acao = det.querySelector('.city-shop-action'); if (!acao || acao.disabled) continue;
            acao.click(); await sleep(1200);
            if (aba === 'Smelt') derretidos += total; else vendidos += total;
          }
        }
        g.querySelector('.gump-frame-close')?.click(); await sleep(400);
      } catch (e) { log('limpeza falhou: ' + e.message); }
    }
    q('.npcs-gump .gump-frame-close')?.click();
    log(`limpeza: ${derretidos} derretidos, ${vendidos} vendidos`);
    if (!derretidos && !vendidos) LS.set('t.limpeza', Date.now() + 3.5 * 36e5); // nada para limpar (peso é de suprimentos): só tenta de novo em 4 h
    if (estavaEmGrupo && emGrupo()) { qa('.party-tp-lider')[0]?.click(); await sleep(1500); btnTxt(/^(Teleport|Teleportar)$/)?.click(); }
    return true;
  };

  let comprando = false;
  const reabastecer = async (motivo) => {
    if (!cfg.reabastecer || comprando) return false;
    const sup = await lerSuprimentos(); const lista = listaDeCompras(sup || {});
    if (!lista.length) return false;
    comprando = true;
    try {
      const estavaEmGrupo = emGrupo();
      if (Date.now() - LS.get('t.falhaLoja', 0) < 10 * 60e3) return false; // falhou há pouco: espera
      await sairDaCacaEsperar();
      log(`reabastecendo (${motivo})`);
      let falhou = false;
      for (const it of lista) { const r = await comprar(it.npc, it.id, it.qtd); if (r === 'sem-ouro') break; if (r === false) falhou = true; }
      if (falhou) LS.set('t.falhaLoja', Date.now());
      if (cfg.reparar) await repararTudo();
      q('.city-shop-gump .gump-frame-close')?.click(); await sleep(300);
      if (estavaEmGrupo && emGrupo()) { qa('.party-tp-lider')[0]?.click(); await sleep(1500); btnTxt(/^(Teleport|Teleportar)$/)?.click(); log('voltando ao grupo'); }
      return true;
    } finally { comprando = false; }
  };

  // =====================================================================
  // ROTINAS: correio, recompensa diária, Prey
  // =====================================================================
  const fecharGump = el => el?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click();
  const resgatarCorreio = async () => {
    if (!(await menuItem('Social', 'Mail'))) return;
    await sleep(800);
    const b = q('.correio-resgatar-tudo');
    if (b && !b.disabled) { b.click(); await sleep(1500); log('correio resgatado (tickets/prêmios)'); }
    fecharGump(q('.correio-resgatar-tudo'));
  };
  const resgatarDiaria = async () => {
    if (!(await menuItem('Progress', 'Daily'))) return;
    await sleep(900);
    const d = qa('[data-diaria-dia]').find(b => !b.disabled && !/perdido|resgatado|futuro/.test(b.dataset.estado || ''));
    if (d) { d.click(); await sleep(1500); log('recompensa diária resgatada'); }
    fecharGump(q('[data-diaria-dia]'));
  };
  const cuidarPrey = async () => {
    const trio = qa('.hunt-trio-nome').map(e => e.innerText.trim());
    if (!trio.length) return; // só faz sentido caçando
    const fams = trio.map(familiaDoMonstro).filter(Boolean);
    if (!(await menuItem('Hunt', 'Prey'))) return;
    await sleep(900);
    const gratis = qa('[data-prey-slot] button').find(b => /new list|nova lista/i.test(b.innerText) && !/gp|\d{3}/.test(b.innerText));
    const opcoes = qa('[data-prey-bicho]');
    const alvo = opcoes.find(o => trio.some(n => n.toLowerCase() === o.innerText.trim().toLowerCase()))
      || opcoes.find(o => fams.includes(familiaDoMonstro(o.innerText.trim())))
      || opcoes.find(o => ehMissao(o.innerText.trim())); // monstro de missão da guilda: vamos caçá-lo
    if (alvo) { alvo.click(); await sleep(1200); log('Prey escolhido: ' + alvo.innerText.trim()); }
    else if (gratis && opcoes.length) { gratis.click(); await sleep(1200); log('Prey: nova lista grátis'); }
    fecharGump(q('[data-prey-slot]'));
  };

  // Caçando no grupo de outro: confere se a caçada atual cabe no nível (o líder pode ter subido a dificuldade)
  const conferirCacaAtual = () => {
    const corpo = q('.hunt-coluna-extra-corpo'); if (!corpo || !bestiarioPronto()) return null;
    const di = (q('.hunt-dificuldade-icone')?.getAttribute('src')?.match(/dif(\d)/) || [])[1];
    if (!di) return null;
    const dif = DIFS[+di - 1];
    const nomes = qa('.hunt-trio-nome').map(n => ({ nome: n.innerText.trim(), de: difDeTexto(n.parentElement?.querySelector('.hunt-trio-qtd')?.innerText || '') }));
    const recs = nomes.filter(n => !n.de || DIFS.indexOf(n.de) <= DIFS.indexOf(dif)).map(n => {
      for (const f of Object.values(BESTIARIO)) { const c = f.criaturas.find(c => semArtigo(c.nome) === semArtigo(n.nome)); if (c) return c.rec; }
      return null; }).filter(x => x != null);
    if (!recs.length) return null;
    return Math.max(...recs) + ((cfg.penalidadeDif || {})[dif] || 0) + ajusteChar();
  };
  // =====================================================================
  // GUILDA: membros, sigla e missões (lido da janela da guilda a cada 2 h)
  // =====================================================================
  // guilda é por personagem (Stornhad e Minamoto podem estar em guildas diferentes na mesma conta)
  // líder das missões: o primeiro da lista cfg.liderGuilda que é da MINHA guilda (ou eu mesmo)
  const liderMissoes = () => { const lista = [].concat(cfg.liderGuilda || []), eu = nomePersonagem(), m = guilda().membros;
    return lista.find(n => n === eu || m.includes(n)) || null; };
  const guilda = () => LS.get('guilda.' + nomePersonagem(), { tag: null, membros: [], missoes: [], t: 0 });
  const lerGuilda = async () => {
    if (!q('[data-guilda-sub]') && !(await menuItem('Social', 'Guild'))) return;
    await sleep(1200);
    const g = q('[data-guilda-sub]')?.closest('.gump-frame'); if (!g) return;
    const tag = (g.querySelector('.guilda-sigla')?.innerText || '').replace(/[\[\]\s]/g, '') || null;
    q('[data-guilda-sub="membros"]')?.click(); await sleep(800);
    const membros = qa('.guilda-membro-nome').map(e => e.innerText.trim());
    q('[data-guilda-sub="missoes"]')?.click(); await sleep(1000);
    const missoes = qa('[data-guilda-missao]').map(e => {
      const linha = e.innerText.split('\n').find(l => l.includes(':') && l.includes(',')) || '';
      return { id: e.getAttribute('data-guilda-missao'), feita: e.classList.contains('feita'), criaturas: linha.split(':').slice(1).join(':').split(',').map(x => x.trim()).filter(Boolean) };
    });
    g.querySelector('.gump-frame-close')?.click();
    LS.set('guilda.' + nomePersonagem(), { tag, membros, missoes, t: Date.now() });
    const abertas = missoes.filter(m => !m.feita).map(m => m.id);
    log(`guilda ${tag || '?'}: ${membros.length} membros; missões abertas: ${abertas.join(', ') || 'nenhuma'}`);
  };
  const ehGuilda = nome => !!nome && guilda().membros.some(m => m.toLowerCase() === String(nome).trim().toLowerCase());
  const criaturasMissao = () => cfg.focarMissoes ? guilda().missoes.filter(m => !m.feita).flatMap(m => m.criaturas) : [];
  const ehMissao = monstro => !!monstro && criaturasMissao().some(c => semArtigo(c) === semArtigo(monstro));

  // Sou o líder do grupo? (na janela do grupo o líder tem ★ logo depois do nome)
  const souLider = () => {
    const t = (q('.party-sair')?.closest('.gump-frame')?.innerText || '').split('\n').map(x => x.trim());
    if (!t.length || t.length < 3) return tamanhoGrupo() <= 1; // janela fechada: só sei se estou sozinho
    const i = t.indexOf(nomePersonagem()); return i >= 0 && t[i + 1] === '★';
  };
  // A caçada atual conta para alguma missão aberta da guilda?
  const cacaAtualEhMissao = () => {
    const missao = criaturasMissao(); if (!missao.length) return true; // sem missão aberta: tanto faz
    const famMissao = new Set(missao.map(familiaDoMonstro).filter(Boolean));
    return qa('.hunt-trio-nome').some(n => ehMissao(n.innerText.trim()) || famMissao.has(familiaDoMonstro(n.innerText.trim())));
  };

  const ehMeu = n => (cfg.meus || []).some(a => a.toLowerCase() === String(n || '').trim().toLowerCase());
  const rankMeu = n => { const i = (cfg.meus || []).findIndex(a => a.toLowerCase() === String(n || '').trim().toLowerCase()); return i < 0 ? 99 : i; };
  const temMeuNoGrupo = () => { const p = q('.party-sair')?.closest('.gump-frame')?.innerText || ''; return (cfg.meus || []).some(a => a !== nomePersonagem() && p.includes(a)); };
  const temAmigoNoGrupo = () => { const p = q('.party-sair')?.closest('.gump-frame')?.innerText || ''; return [...cfg.amigos, ...guilda().membros].some(a => p.includes(a) && a !== nomePersonagem()); };

  // =====================================================================
  // TROCA DE PERSONAGEM (energia zerada)
  // =====================================================================
  const sairDoPersonagem = async () => {
    q('.settings-trigger')?.click(); await sleep(700);
    qa('button').find(b => b.innerText.trim() === 'Account' || b.innerText.trim() === 'Conta')?.click(); await sleep(500);
    (q('.settings-logout') || q('.settings-nav-sair'))?.click(); await sleep(1500);
    // confirmação "Log out? ... Leave in 5 s"
    btnTxt(/^(Leave in|Sair em)/i)?.click(); await sleep(9000);
  };
  // true = deve descansar (não caçar) por estar recuperando energia
  // Só descansa quem está parado: se já está caçando (ex.: comprou energia), segue até zerar
  const descansando = () => {
    if (cacando()) return false;
    const zs = LS.get('zerados', {}), nome = nomePersonagem(), z = zs[nome];
    if ((energiaMin() ?? 0) >= cfg.energiaMinimaVoltar && z) { delete zs[nome]; LS.set('zerados', zs); return false; }
    return !!z && Date.now() - z < 12 * 36e5 && (energiaMin() ?? 0) < cfg.energiaMinimaVoltar;
  };
  const trocarPersonagem = async () => {
    const nome = nomePersonagem(); if (!nome) return;
    const zerados = LS.get('zerados', {}); if (!(zerados[nome] > Date.now() - 36e5)) { zerados[nome] = Date.now(); LS.set('zerados', zerados); }
    const chars = LS.get('chars', []);
    if (chars.length < 2) { if (!trocarPersonagem.avisado) { log('energia zerada, mas só conheço 1 personagem nesta conta (dê F5 para o script ler a tela de personagens)'); trocarPersonagem.avisado = true; } return; }
    const ult = LS.get('ultimaTroca', 0); if (Date.now() - ult < (cfg.intervaloTroca || 3) * 60e3) return;
    const recente = c => zerados[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3;
    const outrosLivres = chars.filter(c => c.nome !== nome && !recente(c));
    const maior = chars.slice().sort((a, b) => b.nivel - a.nivel)[0];
    if (!outrosLivres.length && maior.nome === nome) return; // todos zerados e já estou no de maior nível: descansa aqui
    LS.set('ultimaTroca', Date.now());
    await reabastecer('antes de trocar de personagem');
    if (Date.now() - LS.get('t.coleta', 0) > 4 * 36e5) await coletarWorkers();
    log(`energia de ${nome} zerada: trocando de personagem`);
    LS.set('escolher', true);
    await sairDoPersonagem();
  };


  // =====================================================================
  // DISTRIBUIÇÃO DE PONTOS (árvore da classe)
  // skill: [id ou nome, alvo] em ordem; status: peso de cada stat; atributo: [id, alvo] em ordem
  // =====================================================================
  const PLANOS = {
    mage: {
      skill: [['Magery', 70], ['Evaluating Intelligence', 70], ['Meditation', 70], ['magicresist', 70], ['Magery', 100], ['Evaluating Intelligence', 100], ['Meditation', 100], ['magicresist', 100]],
      status: { int: 3, str: 2 },
      attr: [['Lower Mana Cost', 20], ['Faster Casting', 6], ['mana', 30], ['Faster Cast Recovery', 6], ['Spell Damage', 35], ['hits', 60], ['mana', 60]],
    },
    ranger: {
      skill: [['anatomy', 70], ['healing', 70], ['archery', 100], ['tactics', 100], ['magicresist', 70], ['anatomy', 100], ['healing', 100]],
      status: { dex: 3, str: 2 },
      attr: [['hitchance', 30], ['damage', 50], ['speed', 35], ['hits', 60]],
    },
    warrior: {
      skill: [['@arma', 70], ['tactics', 70], ['anatomy', 70], ['healing', 70], ['parry', 70], ['magicresist', 70], ['@arma', 100], ['tactics', 100], ['anatomy', 100], ['healing', 100], ['parry', 100]],
      status: { str: 3, dex: 2, int: 1 }, // um pouco de INT: as habilidades (Whirlwind, Heavy Strike) gastam mana
      attr: [['hits', 30], ['mana', 20], ['damage', 50], ['hitchance', 30], ['Defense Chance', 30], ['speed', 35], ['hits', 60]],
    },
  };
  const classeAtual = () => { const t = q('.chrome-portrait-wrap')?.parentElement?.innerText.split('\n')[2] || ''; return (t.split('·')[0] || '').trim().toLowerCase(); };
  const distribuirPontos = async () => {
    // classe pela tela de personagens (confiável); o retrato pode mostrar o personagem anterior logo após a troca
    const salvo = (LS.get('chars', []).find(c => c.nome === nomePersonagem()) || {}).classe || '';
    const lida = classeAtual();
    if (salvo && lida && salvo !== lida) { log(`pontos: classe divergente (${salvo} x ${lida}), espero a tela atualizar`); LS.set('t.pontos.' + nomePersonagem(), Date.now() - 6 * 36e5 + 120e3); return; } // tenta de novo em 2 min
    const classe = salvo || lida;
    if (!classe) return;
    const plano = PLANOS[classe] || (/mage|mago|necro|spell|mystic/.test(classe) ? PLANOS.mage : /ranger|archer/.test(classe) ? PLANOS.ranger : PLANOS.warrior);
    if (!q('.personagem-gump')) { q('.chrome-portrait-wrap')?.click(); await sleep(1200); }
    const g = q('.personagem-gump'); if (!g) return;
    qa('.personagem-gump button').find(b => /^(Tree|Árvore)$/i.test(b.innerText.trim()))?.click(); await sleep(1000);
    const saldo = tipo => { const e = [...g.querySelectorAll('.arvore-saldo')].find(x => new RegExp(tipo, 'i').test(x.innerText)); return e ? parseInt(e.innerText.replace(/^\D*/, ''), 10) || 0 : 0; };
    const cards = () => [...g.querySelectorAll('.arvore-card')].map(c => {
      const id = c.querySelector('[data-previa-abrir]')?.getAttribute('data-previa-abrir') || '';
      const b = c.querySelector('.arvore-comprar');
      const custo = parseInt((b?.innerText.match(/(\d+)\s*pt/) || [])[1], 10);
      const tetoTxt = c.querySelector('.arvore-card-meta')?.innerText || '';
      return { tipo: id.split(':')[0], id: id.split(':')[1], nome: c.querySelector('.arvore-card-nome')?.innerText.trim(), valor: parseFloat(c.querySelector('.arvore-card-valor')?.innerText) || 0, custo, b, teto: parseInt((tetoTxt.match(/Tree cap (\d+)/) || tetoTxt.match(/Cap (\d+)/) || [])[1], 10) || 9999 };
    });
    const acha = (tipo, ref) => cards().find(c => c.tipo === tipo && (c.id === ref || c.nome?.toLowerCase() === String(ref).toLowerCase()));
    let compras = 0;
    const comprar = async c => { if (!c?.b || c.b.disabled) return false; c.b.click(); compras++; await sleep(450); return true; };
    // Skills: primeira meta ainda não atingida que caiba no saldo
    for (let guarda = 0; guarda < 80; guarda++) {
      const pts = saldo('Skill'); let feito = false;
      for (const [ref, alvo] of plano.skill) {
        const fixa = (cfg.armaDoPersonagem || {})[nomePersonagem()];
        const arma = ref === '@arma' ? (fixa ? acha('skill', fixa) : cards().filter(c => c.tipo === 'skill' && ['swords', 'macing', 'fencing'].includes(c.id)).sort((a, b) => b.valor - a.valor)[0]) : null;
        const c = arma || acha('skill', ref); if (!c || c.valor >= Math.min(alvo, c.teto)) continue;
        if (c.custo > pts) break; // espera juntar pontos para a prioridade atual
        feito = await comprar(c); break;
      }
      if (!feito) break;
    }
    // Status: mantém a proporção de pontos gastos entre os stats do plano
    const gastos = LS.get('statusGastos.' + nomePersonagem(), {});
    for (let guarda = 0; guarda < 40; guarda++) {
      const pts = saldo('Status');
      const ordem = Object.entries(plano.status).sort((a, b) => (gastos[a[0]] || 0) / a[1] - (gastos[b[0]] || 0) / b[1]);
      const c = acha('status', ordem[0][0]); if (!c || !(c.custo <= pts)) break;
      if (!(await comprar(c))) break; gastos[ordem[0][0]] = (gastos[ordem[0][0]] || 0) + c.custo;
    }
    LS.set('statusGastos.' + nomePersonagem(), gastos);
    // Atributos: em ordem, até o alvo (ou o teto da árvore)
    for (let guarda = 0; guarda < 40; guarda++) {
      const pts = saldo('Attribute'); let feito = false;
      for (const [ref, alvo] of plano.attr) {
        const c = acha('attribute', ref); if (!c || c.valor >= Math.min(alvo, c.teto)) continue;
        if (c.custo > pts) break;
        feito = await comprar(c); break;
      }
      if (!feito) break;
    }
    g.querySelector('.gump-frame-close')?.click();
    if (compras) log(`pontos distribuídos (${classe}): ${compras} compras`);
  };

  // =====================================================================
  // LEITURA DA WIKI (Bestiário) -> tabela de níveis recomendados
  // =====================================================================
  const lerBestiario = async () => {
    log('lendo o bestiário da wiki…');
    if (!q('.livro')) await menuItem('Progress', 'Wiki');
    await sleep(1500);
    if (!q('.livro')) { log('não abriu a wiki'); return false; }
    qa('.livro-marcador').find(b => /Bestiary|Besti[áa]rio/i.test(b.innerText))?.click(); await sleep(800);
    q('.livro-versao:not(.livro-versao-paragon)')?.click(); await sleep(500);
    for (let i = 0; i < 12; i++) { const e = q('.livro-canto-esq'); if (!e) break; e.click(); await sleep(250); }
    const dados = {};
    for (let pagina = 0; pagina < 20; pagina++) {
      for (const b of qa('.livro-entrada')) {
        const nome = (b.querySelector('.livro-entrada-nome')?.innerText || b.innerText.split('\n')[0]).trim();
        b.click();
        for (let i = 0; i < 40; i++) { await sleep(100); const t = q('.besta-titulo')?.innerText.trim() || ''; if (t.startsWith(nome) && q('.besta-lista')) break; }
        await sleep(120);
        const kv = {};
        q('.besta-lista')?.querySelectorAll('dt').forEach(dt => kv[dt.innerText.trim()] = dt.nextElementSibling?.innerText.trim());
        const recTxt = kv['Recommended level'] || kv['Nível recomendado'] || '';
        const rec = parseInt(recTxt, 10);
        const dif = difDeTexto(q('.besta-onde')?.innerText);
        const famTxt = (q('.besta-familia')?.innerText || '').replace(/^.*?:\s*/, '').trim();
        const fam = famTxt.replace(/\s*(STRONG|ELITE|FORTE|ELITE)\s*$/i, '').trim() || nome;
        const papel = /ELITE/i.test(famTxt) ? 'elite' : /STRONG|FORTE/i.test(famTxt) ? 'forte' : 'comum';
        if (!Number.isFinite(rec) || !dif) continue;
        (dados[fam] ??= { card: null, criaturas: [] }).criaturas.push({ nome, rec, dif, papel, xp: parseInt((kv['Experience'] || kv['Experiência'] || '').replace(/\D/g, ''), 10) || 0 });
      }
      const pg = (q('.livro')?.innerText.match(/(\d+)\s*(?:of|de)\s*(\d+)/) || []);
      if (pg[1] && pg[1] === pg[2]) break;
      const d = q('.livro-canto-dir'); if (!d) break; d.click(); await sleep(700);
    }
    // liga cada família ao card de caçada (o card leva o nome da criatura comum)
    for (const f of Object.values(dados)) f.card = f.criaturas.filter(c => c.papel === 'comum').map(c => slug(c.nome))[0] || null;
    q('.livro')?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click();
    if (Object.keys(dados).length < 10) { log('bestiário incompleto, tento de novo depois'); return false; }
    BESTIARIO = dados; localStorage.setItem(BKEY, JSON.stringify({ ts: Date.now(), dados }));
    log(`bestiário lido: ${Object.keys(dados).length} famílias`);
    return true;
  };

  // Entra sozinho se a conta tiver um personagem só (após recarregar)
  const entrarPersonagem = async () => {
    const botoes = qa('button.char-enter'); if (!botoes.length) return;
    const chars = botoes.map(b => { const t = b.innerText.split('\n').map(x => x.trim()).filter(Boolean); return { b, nome: t.find(x => !/^#|^Level|^Nível|^Enter$|^Entrar$/i.test(x) && !/^(Mage|Warrior|Ranger|Archer|Paladin|Berserker|Necromancer|Spellweaver|Mago|Guerreiro|Arqueiro)$/i.test(x)), classe: (t.find(x => /^(Mage|Warrior|Ranger|Archer|Paladin|Berserker|Necromancer|Spellweaver|Mago|Guerreiro|Arqueiro)$/i.test(x)) || '').toLowerCase(), nivel: +((t.find(x => /^(Level|Nível)/i.test(x)) || '').replace(/\D/g, '')) }; });
    LS.set('chars', chars.map(c => ({ nome: c.nome, nivel: c.nivel, classe: c.classe })));
    let alvo = chars[0];
    if (chars.length > 1) {
      const ativo = LS.get('ativo', null), zerados = LS.get('zerados', {}), forcar = LS.get('forcar', null);
      if (forcar && chars.some(c => c.nome === forcar)) { alvo = chars.find(c => c.nome === forcar); LS.set('forcar', null); }
      else if (LS.get('escolher', false)) {
        // prefere quem não está zerado (ou o que zerou há mais tempo); empate -> maior nível
        const livres = chars.filter(c => c.nome !== ativo && !(zerados[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) && !(LS.get('semEquip.' + c.nome, 0) > Date.now() - 2 * 36e5) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5));
        const bloq = c => LS.get('semEquip.' + c.nome, 0) > Date.now() - 2 * 36e5 || LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5;
        if (!livres.length && chars.find(c => c.nome === ativo && !bloq(c))) alvo = chars.find(c => c.nome === ativo);
        else if (!livres.length) { // todos travados (sem equipamento/parados): não fica trocando de personagem a cada minuto; espera 5 min entre tentativas e testa quem foi travado há mais tempo
          if (Date.now() - LS.get('t.todosBloq', 0) < 300e3) { badge('todos os personagens sem equipamento ou parados: aguardando 5 min'); return; }
          LS.set('t.todosBloq', Date.now()); const ts = c => Math.max(LS.get('semEquip.' + c.nome, 0), LS.get('parado.' + c.nome, 0));
          alvo = chars.slice().sort((a, b) => ts(a) - ts(b))[0];
        } else alvo = livres.sort((a, b) => cfg.rotacaoMenorNivel === false ? b.nivel - a.nivel : a.nivel - b.nivel)[0]; // // menor nível primeiro: sobe mais níveis por hora nos grupos fortes
      } else alvo = chars.find(c => c.nome === ativo) || chars[0];
    }
    log(`entrando com ${alvo.nome || 'o personagem'}`); if (alvo.nome) LS.set('t.equip.' + alvo.nome, 0);
    alvo.b.click(); await sleep(1500);
    // se o jogo disser que outro personagem da conta está no mundo, entra nele
    if (/already in the world|já está no mundo/i.test(document.body.innerText)) { const outro = chars.find(c => c !== alvo); outro?.b.click(); }
    LS.set('escolher', false);
    await sleep(6000);
  };

  // =====================================================================
  // PROMPTS: vitória, baú, convites, pedidos, teleporte, atualização
  // =====================================================================
  // Morte: o jogo avisa a perda de XP de classe. Cada morte deixa o script mais conservador.
  const mortesVistas = new WeakSet();
  const checarMorte = () => {
    for (const e of document.querySelectorAll('[class*=chat] *, [class*=aviso] *, [class*=toast] *, [class*=morte] *')) {
      if (e.childElementCount || mortesVistas.has(e)) continue;
      const t = e.textContent; if (t.length > 200) continue;
      if (/XP de classe|class XP/i.test(t) && /perda|loss|−|-\s*\d/i.test(t)) {
        mortesVistas.add(e);
        if (!checarMorte.pronto) continue; // ignora o que já estava na tela ao iniciar
        cfg.ajusteMorte = Math.min(30, (cfg.ajusteMorte || 0) + 5); cfg.ultimaMorte = Date.now(); save();
        log(`morte detectada — ficando mais cauteloso (+${cfg.ajusteMorte} níveis de folga)`);
      }
    }
    checarMorte.pronto = true;
  };

  const tratarPrompts = async () => {
    checarMorte();
    const ok = q('[data-boss-vitoria-ok]'); if (ok) { ok.click(); log('tela de vitória fechada'); await sleep(400); }
    const bau = q('.boss-bau-fechar'); if (bau) { bau.click(); await sleep(300); }

    for (const b of qa('button')) {
      if (!/^(Accept|Aceitar)$/.test(b.innerText.trim()) || portaoAberto()) continue;
      const ctx = (b.closest('[class*=gump],[class*=hunt],[class*=party],[class*=ask],[class*=lfg]') || b.parentElement).innerText;
      if (/join|party|hunt|grupo|caçada|mystic flame|chama/i.test(ctx) && !/trade|troca|guild|guilda|friend|amigo/i.test(ctx)) {
        b.click(); log('aceitou pedido/convite de grupo'); await sleep(500);
      }
    }
    // a janela do grupo recolhida ("5/6 in party") esconde os nomes e a ★ do líder: deixa no modo que mostra os membros
    const dobrar = q('.party-sair')?.closest('.gump-frame')?.querySelector('.party-dobrar[data-party-modo="strip"]');
    if (dobrar) { dobrar.click(); await sleep(400); }
    const tp = portaoAberto() ? null : btnTxt(/^(Teleport|Teleportar)$/);
    if (tp) {
      /* v5.5.3: disjuntor contra ciclo de morte (morre -> volta ao líder -> morre). 4 teleportes em 4 min = sai do grupo e da caçada */
      const agora = Date.now(); tpHist = tpHist.filter(t => agora - t < 240e3); tpHist.push(agora);
      if (tpHist.length >= 4) { tpHist = []; log(`ALERTA: ${nomePersonagem()} ficou voltando ao líder várias vezes (ciclo de morte?): saindo do grupo e da caçada`); await sairDoGrupo(); await sairDaCacaEsperar(); LS.set('parado.' + nomePersonagem(), agora); LS.set('t.cicloMorte', agora); return; }
      tp.click(); log('teleportou para o líder'); await sleep(1500);
    }
    // janela nova do jogo (nov/2026): "Who to follow?" ao entrar num grupo — sem confirmar, o personagem não entra na caçada
    const seguir = q('.invite-body .invite-yes') || q('button.invite-yes');
    if (seguir && /follow|seguir|ally|aliado|tank/i.test(seguir.closest('.gump-frame')?.innerText || '')) { seguir.click(); log('confirmou quem seguir no grupo'); await sleep(1000); }

    // Jogo atualizado / conexão perdida -> recarrega (o script volta sozinho)
    if (cfg.recarregarSeAtualizar) {
      const rel = btnTxt(/^(Reload|Recarregar)$/);
      if (rel) { log('jogo atualizado, recarregando'); await sleep(2000); rel.click(); setTimeout(() => location.reload(), 5000); }
    }
  };

  // =====================================================================
  // BOSS (Doom Gauntlet)
  // =====================================================================
  let noBoss = false, tentBoss = 0;
  // =====================================================================
  // EQUIPAMENTO: lê o que está vestido (passando o mouse por código nos espaços do boneco) —
  // nome, durabilidade, Artifact Rarity, material. Repara antes de quebrar; sem arma/armadura = não caça.
  // =====================================================================
  const CAMADAS = { 1: 'mão 1', 2: 'mão 2/escudo', 13: 'peito', 4: 'pernas', 6: 'cabeça', 7: 'luvas', 19: 'braços', 10: 'pescoço', 22: 'túnica', 5: 'camisa', 3: 'botas', 17: 'saia/avental', 20: 'capa' };
  const MATERIAIS = /(dull copper|shadow|copper|bronze|golden|agapite|verite|valorite|oak|ash|yew|heartwood|bloodwood|frostwood|spined|horned|barbed)/i;
  const abrirBoneco = async () => { if (vis(q('[data-paperdoll-janela]'))) return true; await menuItem('(Character|Personagem)', '(Avatar|Equipment|Equipamento|Paperdoll)'); await sleep(600); return vis(q('[data-paperdoll-janela]')); };
  const lerEquipamento = async () => {
    if (!(await abrirBoneco())) return null;
    const out = [];
    for (const el of qa('[data-paperdoll-janela] [data-drop-layer]')) {
      const camada = el.getAttribute('data-drop-layer'), alvo = el.querySelector('img,canvas,[class*=art]');
      if (!alvo) { out.push({ camada, nome: null }); continue; }
      const rc = alvo.getBoundingClientRect(), o = { bubbles: true, clientX: rc.x + rc.width / 2, clientY: rc.y + rc.height / 2 };
      for (const ev of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) alvo.dispatchEvent(new (ev.startsWith('pointer') ? PointerEvent : MouseEvent)(ev, o));
      await sleep(350);
      const txt = vis(q('.item-tooltip')) ? q('.item-tooltip').innerText : '';
      for (const ev of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) alvo.dispatchEvent(new (ev.startsWith('pointer') ? PointerEvent : MouseEvent)(ev, o));
      const d = txt.match(/durabilit\w*\s*:?\s*(\d+)\s*\/\s*(\d+)/i), ar = txt.match(/artifact rarity\s*:?\s*(\d+)/i), nome = (txt.split('\n')[0] || '').trim();
      out.push({ camada, nome, dur: d ? +d[1] : null, durMax: d ? +d[2] : null, raridade: ar ? +ar[1] : 0, material: (nome.match(MATERIAIS) || [])[1] || '', magico: /hit chance|damage increase|defense chance|lower mana|faster cast|spell damage|swing speed|regeneration|hit (fire|cold|lightning|life|mana)/i.test(txt) });
      await sleep(120);
    }
    q('[data-equipamento-fechar]')?.click();
    LS.set('equip.' + nomePersonagem(), { t: Date.now(), itens: out });
    return out;
  };
  const resumoEquip = () => { const e = LS.get('equip.' + nomePersonagem(), null); if (!e) return 'ainda não lido'; const l = e.itens.filter(i => i.nome).map(i => ({ espaco: CAMADAS[i.camada] || i.camada, item: i.nome, durabilidade: i.dur != null ? `${i.dur}/${i.durMax}` : '-', raridade: i.raridade || '', material: i.material, magico: i.magico ? 'sim' : '' })); console.table(l); console.log('Vazios:', e.itens.filter(i => !i.nome).map(i => CAMADAS[i.camada] || i.camada).join(', ')); return l; };
  // Compra reposição no Ferreiro (aba Buy): procura o item pelo nome no detalhe da loja e compra 1
  const comprarNoNpc = async (npc, padroes) => {
    const comprados = [];
    try {
      if (cacando()) await sairDaCacaEsperar();
      /* v5.5.7: peças custam OURO + LINGOTES (ex.: Katana 280 gp + 12 lingotes). Os lingotes ficam no worker mineiro até serem coletados; sem eles a compra fica bloqueada. Coleta antes de comprar. */
      if (cfg.coletarWorkers && !temVip() && Date.now() - LS.get('t.coletaPreCompra.' + npc, 0) > 20 * 60e3) { LS.set('t.coletaPreCompra.' + npc, Date.now()); log(`reposição: coletando ${(workersDaLoja[npc] || []).join('+')} antes de comprar (peças custam ouro + material)`); await coletarWorkers(workersDaLoja[npc]); }
      q('.city-shop-gump .gump-frame-close')?.click(); await sleep(300);
      if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
      q('[data-npcs-voltar]')?.click(); await sleep(300);
      q(`[data-npc="${npc}"]`)?.click(); await sleep(700); q(`[data-npc-ir="${npc}"]`)?.click();
      for (let i = 0; i < 40 && !q('.city-shop-gump'); i++) await sleep(1000);
      const g = q('.city-shop-gump'); if (!g) { log(`reposição: loja ${npc} não abriu`); return comprados; }
      qa('.city-shop-gump button').find(b => /^(Buy|Comprar)$/i.test(b.innerText.trim()))?.click(); await sleep(700);
      for (const re of padroes) {
        let achou = false;
        for (const cel of qa('.city-shop-gump .city-shop-cell[data-loja-item]')) {
          cel.click(); await sleep(350);
          const det = q('.city-shop-gump .city-shop-detail'), nomeItem = (det?.innerText || '').split('\n')[0].trim();
          if (!re.test(nomeItem)) continue;
          if (cel.classList.contains('is-locked')) { log(`reposição: ${nomeItem} BLOQUEADO na loja (faltam lingotes ou skill): ${(det?.innerText || '').replace(/\s+/g, ' ').slice(0, 90)}`); achou = true; break; }
          const b = det.querySelector('.city-shop-action'); if (!b || b.disabled) { log(`reposição: não deu para comprar ${nomeItem} (ouro?)`); achou = true; break; }
          b.click(); await sleep(1200); comprados.push(nomeItem); achou = true; break;
        }
        if (!achou) log(`reposição: não achei ${re.source} em ${npc}`);
      }
      q('.city-shop-gump .gump-frame-close')?.click();
    } catch (e) { log('reposição falhou: ' + e.message); }
    return comprados;
  };
  const comprarNoFerreiro = (padroes) => comprarNoNpc('farmbuy', padroes);
  // Builds (A/B/C do boneco): salvar o conjunto vestido e reequipar com um clique — funciona por código (arrastar não funciona)
  const abrirBuilds = async () => { if (!(await abrirBoneco())) return false; const b = q('[data-builds-abrir]'); if (!b) return false; if (b.getAttribute('aria-expanded') !== 'true') { b.click(); await sleep(500); } return !!q('[data-build="A"]'); };
  const salvarBuild = async (slot = 'A') => { if (!(await abrirBuilds())) return false; const sv = q('[data-build-salvar]'); if (sv.getAttribute('aria-pressed') !== 'true') { sv.click(); await sleep(300); } q(`[data-build="${slot}"]`)?.click(); await sleep(800); LS.set('build.' + nomePersonagem(), Date.now()); log(`equipamento completo salvo no build ${slot}`); return true; };
  const vestirBuild = async (slot = 'A') => { if (!(await abrirBuilds())) return false; const b = q(`[data-build="${slot}"]`); if (!b || !b.classList.contains('tem')) return false; const sv = q('[data-build-salvar]'); if (sv?.getAttribute('aria-pressed') === 'true') { sv.click(); await sleep(300); } b.click(); await sleep(1500); return true; };

  // Virtudes (Character > Virtues): Compassion (1) perde 15% em vez de 40% do XP na morte, mas acaba ao morrer; Honesty (2) e Justice (4) duram 24 h. Mantém as três ligadas.
  const manterVirtudes = async () => {
    try {
      const alvo = cfg.virtudes || [1, 2, 4], tetoOuro = cfg.virtudesOuroMax || 60000;
      if (!q('[data-virtude]')) { qa('button.chrome-familia').find(b => /^Character/i.test(b.innerText.trim()))?.click(); await sleep(500); qa('button.chrome-icon').find(b => /Virtues|Virtudes/i.test(b.innerText))?.click(); await sleep(1000); }
      const w = qa('.gump-frame').find(f => /VIRTUES|VIRTUDES/i.test(f.innerText)); if (!w) return;
      for (const id of alvo) {
        const slot = w.querySelector(`[data-virtude="${id}"]`); if (!slot) continue;
        slot.click(); await sleep(350);
        const txt = w.querySelector('.virtude-painel')?.innerText.replace(/\s+/g, ' ') || '';
        const nome = (txt.match(/^\s*([A-Za-zÀ-ú]+)/) || [])[1] || String(id);
        const ativa = slot.dataset.ativa === '1' || /(?:Active|Ativ[oa])\s*[\u2014\u2013-]\s*\d/i.test(txt);
        const mt = txt.match(/(?:Active|Ativ[oa])\s*[\u2014\u2013:\-]?\s*((?:\d+\s*(?:d|h|min|m)\s*)+)/i); let restMin = 0;
        if (ativa && mt) { const g = u => +((mt[1].match(new RegExp('(\\d+)\\s*' + u + '(?![a-z])', 'i')) || [])[1] || 0); restMin = g('d') * 1440 + g('h') * 60 + g('min') + g('m'); }
        else if (ativa) restMin = 9999; // ativa sem contagem (ex.: Compassion "até morrer"): nunca renovar às cegas
        if (ativa && restMin > 20) continue;
        const custo = parseInt(((txt.match(/([\d.,]+)\s*gold/i) || [])[1] || '0').replace(/[.,]/g, ''), 10);
        { const og = ouroAtual(); if (og != null && og - custo < (cfg.reservaOuro ?? 30000)) { log(`virtude ${nome}: ouro ${og} - ${custo} abaixo da reserva (${cfg.reservaOuro ?? 30000}) para equipamento, não ativei`); continue; } }
        if (custo > tetoOuro) { log(`virtude ${nome}: custo ${custo} acima do teto (${tetoOuro}), não ativei`); continue; }
        const b = [...w.querySelectorAll('.virtude-painel button')].find(x => /^(Activate|Renew|Ativar|Renovar)/i.test(x.innerText.trim()));
        if (!b || b.disabled) { log(`virtude ${nome}: botão indisponível (sem ouro?)`); continue; }
        b.click(); await sleep(900); log(`virtude ${nome} ${ativa ? 'renovada' : 'ativada'} (${custo} gp)`);
      }
      w.querySelector('.gump-frame-close')?.click();
    } catch (e) { log('virtudes falhou: ' + e.message); }
  };
  /* v5.6.0 Build A = "foto dourada" do equipamento. O título lista cada peça e marca "(not with you)" as que não estão no corpo nem na mochila. */
  const lerBuildA = async () => {
    try {
      if (!(await abrirBuilds())) return null;
      const A = q('[data-build="A"]'); const t = A?.getAttribute('title') || ''; q('[data-equipamento-fechar]')?.click(); await sleep(300);
      if (!A || !A.classList.contains('tem')) return null;
      return t.split('\n').map(x => x.trim()).filter(Boolean).map(l => ({ nome: l.replace(/\s*\(not with you\)\s*$/i, '').trim(), falta: /\(not with you\)/i.test(l) })).filter(x => x.nome && /[a-z]{3}/i.test(x.nome));
    } catch (e) { return null; }
  };
  const workersDaLoja = { farmbuy: ['mina'], tailor: ['fazenda', 'couro'], carpenter: ['lenhador'] }; // material de cada ofício: lingotes / algodão+couro / madeira
  const padroesPadrao = (classe, faltando) => {
    const w = /warrior|guerreiro/.test(classe) ? ['farmbuy', /^katana$/i] : /ranger|archer|arqueiro/.test(classe) ? ['carpenter', /composite bow|^bow/i] : ['carpenter', /gnarled staff|quarter ?staff|black staff|^staff/i];
    const c = /warrior|guerreiro/.test(classe) ? ['farmbuy', /^platemail$|plate.*(tunic|chest)|breastplate/i] : ['tailor', /studded tunic|leather tunic|tunic/i];
    const o = []; if (faltando.includes('arma')) o.push(w); if (faltando.includes('armadura do peito')) o.push(c); return o; // [npc, regex]
  };
  const verificarEquipamento = async () => {
    const itens = await lerEquipamento(); if (!itens) { log('equipamento: leitura falhou (mantendo trava)'); return 'falha'; }
    const nome = nomePersonagem(), classe = ((LS.get('chars', []).find(c => c.nome === nome) || {}).classe || classeAtual() || '').toLowerCase();
    const tem = c => itens.some(i => i.camada === String(c) && i.nome);
    const faltando = [];
    /* v5.6.0: TODAS as classes precisam de arma e peito (mago: cajado — a skill de mace fighting revida; e armadura) */
    const vivo = c => itens.some(i => i.camada === String(c) && i.nome && !(i.dur === 0));
    const ehMago = /mage|mago/.test(classe);
    if (!vivo(1) && !vivo(2)) faltando.push('arma');
    else if (ehMago && !itens.some(i => ['1', '2'].includes(i.camada) && i.nome && i.dur !== 0 && /staff|mace|club|wand|scepter|cajado/i.test(i.nome))) faltando.push('arma');
    if (!vivo(13) && !vivo(22)) faltando.push('armadura do peito');
    log(`equip ${nome}: ` + (itens.filter(i => i.nome).map(i => `${i.nome} ${i.dur ?? '?'}/${i.durMax ?? '?'}`).join(', ') || 'NADA vestido'));
    const gastos = itens.filter(i => i.dur != null && i.durMax && i.dur / i.durMax < (cfg.durMinima ?? 0.4));
    const build = await lerBuildA(); const faltaBuild = (build || []).filter(x => x.falta).map(x => x.nome);
    if (faltaBuild.length) log(`Build A de ${nome}: peças que não estão mais com ele: ${faltaBuild.join(', ')}`);
    if (faltando.length || faltaBuild.length) {
      if (faltando.length) { log(`ALERTA: ${nome} está sem ${faltando.join(' e ')}: repondo (ouro + material)`); badge(`⚠ ${nome} sem ${faltando.join(' e ')}`); }
      if (cfg.comprarReposicao !== false && Date.now() - LS.get('t.reposicao.' + nome, 0) > 30 * 60e3) {
        LS.set('t.reposicao.' + nome, Date.now());
        // 1º: repõe exatamente o que o Build A lista como perdido (assim o clique no build veste); 2º: padrão da classe para arma/peito
        const alvos = faltaBuild.map(n => ({ nome: n, regex: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') }));
        const comprados = [];
        for (const lj of ['farmbuy', 'tailor', 'carpenter']) {
          const pend = alvos.filter(a => !comprados.includes(a.nome)); if (!pend.length) break;
          const ok = await comprarNoNpc(lj, pend.map(a => a.regex)); ok.forEach(o => { const a = pend.find(x => x.regex.test(o)); if (a) comprados.push(a.nome); });
        }
        if (faltando.length && comprados.length < alvos.length + (alvos.length ? 0 : 1)) {
          for (const [lj, re] of padroesPadrao(classe, faltando)) { const ok = await comprarNoNpc(lj, [re]); comprados.push(...ok); }
        }
        if (comprados.length) {
          await vestirBuild('A'); const depois = await lerEquipamento();
          const aindaFalta = !depois || ((faltando.includes('arma') && !depois.some(i => ['1', '2'].includes(i.camada) && i.nome && i.dur !== 0)) || (faltando.includes('armadura do peito') && !depois.some(i => ['13', '22'].includes(i.camada) && i.nome && i.dur !== 0)));
          if (!aindaFalta) { log(`comprei e vesti ${comprados.join(', ')} (build A)`); LS.set('portao.' + nome, 0); return 'reparou'; }
          log(`ALERTA: comprei ${comprados.join(', ')} para ${nome}, mas o build A não tem essa peça: vista uma vez (arrastando) para o script salvar o build e repor sozinho`);
        } else if (faltando.length) log(`reposição de ${nome}: não consegui comprar (material, ouro ou loja sem a peça): veja as linhas "reposição:" acima`);
      }
      if (faltando.length) return 'falta';
    }
    LS.set('semEquip.' + nome, 0); LS.set('portao.' + nome, 0);
    if (Date.now() - LS.get('build.' + nome, 0) > 24 * 36e5) await salvarBuild('A');
    if (gastos.length) { log(`equipamento gasto (${gastos.map(i => `${i.nome} ${i.dur}/${i.durMax}`).join(', ')}): indo reparar`); await sairDaCacaEsperar(); await repararTudo(); return 'reparou'; }
    return 'ok';
  };

  // =====================================================================
  // HUNTING BOT (painel do jogo): configura por classe durante a caçada
  // guerreiro: Equilibrado, alvo mais próximo, sai se sem bandagem/mochila cheia, não segue ninguém (tanque)
  // mago: Equilibrado, alvo menor vida %, sai se sem poção de cura/mochila cheia, segue o guerreiro do grupo
  // personagem 15+ níveis abaixo do mais alto do grupo: Defensivo
  // =====================================================================
  const configurarBot = async () => {
    const nome = nomePersonagem(), classe = ((LS.get('chars', []).find(c => c.nome === nome) || {}).classe || classeAtual() || '').toLowerCase();
    const mago = /mage|mago/.test(classe), guerreiro = /warrior|guerreiro/.test(classe);
    const t = q('[data-hunt-toggle=bot]'); if (!t) return false;
    let bx = qa('.hunt-coluna-extra').find(e => /HUNTING BOT/i.test(e.innerText));
    if (!bx) { t.click(); await sleep(800); bx = qa('.hunt-coluna-extra').find(e => /HUNTING BOT/i.test(e.innerText)); }
    if (!bx) return false;
    for (const h of qa('button.bot-card-head', bx)) if (/▸/.test(h.innerText)) { h.click(); await sleep(350); }
    const botao = re => [...bx.querySelectorAll('button')].find(b => re.test(b.innerText.trim()));
    const nivelMeu = nivelPersonagem() || 0;
    const niveis = [...(q('.party-sair')?.closest('.gump-frame')?.innerText || '').matchAll(/Lv\.\s*(\d+)/g)].map(m => +m[1]);
    const fraco = niveis.length > 1 && Math.max(...niveis) - nivelMeu >= 15;
    const feito = [];
    const ataque = fraco ? /^Defensive$/i : /^Balanced$/i; const ba = botao(ataque); if (ba && !/is-on|active|selected/.test(ba.className) && ba.getAttribute('aria-pressed') !== 'true') { ba.click(); feito.push(ba.innerText.trim()); await sleep(250); }
    const alvo = mago ? /^Lowest health %$/i : /^Nearest$/i; const bt = botao(alvo); if (bt && !/is-on|active|selected/.test(bt.className) && bt.getAttribute('aria-pressed') !== 'true') { bt.click(); feito.push(bt.innerText.trim()); await sleep(250); }
    const regras = { 'a non-leader ally dies': false, 'the leader dies': true, 'someone leaves the party': false, 'out of heal potions': mago, 'out of bandages': !mago, 'overloaded or full pack': true, 'accept everything from the leader': true };
    for (const sw of bx.querySelectorAll('[role=switch], .bot-toggle')) {
      const lab = (document.getElementById(sw.getAttribute('aria-labelledby') || '')?.innerText || sw.closest('label,div')?.innerText || '').trim().toLowerCase();
      const k = Object.keys(regras).find(x => lab.startsWith(x)); if (!k) continue;
      const on = sw.getAttribute('aria-checked') === 'true' || sw.classList.contains('is-on');
      if (on !== regras[k]) { sw.click(); feito.push(`${k}: ${regras[k] ? 'ON' : 'OFF'}`); await sleep(250); }
    }
    // seguir: mago segue um guerreiro do grupo (ou o líder); guerreiro fica nos monstros
    const opcoes = [...bx.querySelectorAll('button, [role=option]')].filter(b => /—|None \(stay on mobs\)/.test(b.innerText));
    if (opcoes.length) {
      const queroSeguir = guerreiro ? opcoes.find(b => /^None/i.test(b.innerText.trim())) : (opcoes.find(b => /Warrior/i.test(b.innerText) && !b.innerText.includes(nome)) || opcoes.find(b => /\(leader\)/i.test(b.innerText) && !b.innerText.includes(nome)));
      if (queroSeguir && !/is-on|active|selected/.test(queroSeguir.className) && queroSeguir.getAttribute('aria-pressed') !== 'true') { queroSeguir.click(); feito.push('seguir: ' + queroSeguir.innerText.trim().slice(0, 30)); await sleep(250); }
    }
    t.click(); // fecha o painel
    if (feito.length) log(`hunting bot ajustado (${guerreiro ? 'guerreiro' : mago ? 'mago' : classe}${fraco ? ', nível baixo no grupo' : ''}): ${feito.join(', ')}`);
    return true;
  };

  const cuidarBoss = async () => {
    if (!cfg.boss || !janelaBoss()) { tentBoss = 0; return false; }
    if (!q('.boss-acoes') && !q('.boss-info')) { q('.chrome-id-boss')?.click(); await sleep(600); }
    const dentro = !!q('[data-boss-meu-dano]') || !!q('[data-boss-sair]') || !!q('[data-boss-saindo]');
    if (dentro) { if (!noBoss) log('na arena do boss'); noBoss = true; return true; }
    const entrar = q('[data-boss-entrar]');
    if (!entrar || tentBoss >= 6) return false; // fora da arena: se estava no boss, ele acabou (antes ficava parado até hh:58)
    tentBoss++;
    entrar.click(); await sleep(1200);
    const tk = q('[data-boss-tickets-entrar]');
    if (tk) {
      if (!tk.disabled) { tk.click(); log('entrando no Dark Father'); }
      else { q('[data-boss-tickets-fechar]')?.click(); log('Dark Father: faltam tickets, pulando'); tentBoss = 99; }
      await sleep(1000);
    } else log('clicou em Entrar no boss');
    const aviso = q('[data-boss-aviso]');
    if (aviso && tentBoss <= 2) log(`boss avisou: ${aviso.innerText.replace(/\s+/g, ' ').slice(0, 120)}`);
    if (aviso && /hunt|caça|caçada/i.test(aviso.innerText) && await abrirCaca()) {
      q('.hunt-stop')?.click(); log('saiu da caça para o boss'); await sleep(1500);
    }
    if (aviso && /party|grupo/i.test(aviso.innerText) && q('.party-sair')) { q('.party-sair').click(); log('saiu do grupo para o boss'); await sleep(1500); }
    // confirmação nova (padrão do jogo desde nov/2026): botão de confirmar numa janela que fala de boss/arena
    const conf = qa('.gump-frame button').find(b => vis(b) && /^(confirm|confirmar|join|entrar|enter|yes|sim|ok)$/i.test(b.innerText.trim()) && /boss|gauntlet|arena|father/i.test(b.closest('.gump-frame')?.innerText || '') && !b.matches('[data-boss-entrar]'));
    if (conf) { conf.click(); log(`boss: confirmou (${conf.innerText.trim()})`); await sleep(1200); }
    if (tentBoss === 6) { const ab = qa('.gump-frame').filter(vis).map(g => (g.querySelector('.gump-frame-title')?.innerText || '?') + ': ' + (g.innerText || '').replace(/\s+/g, ' ').slice(0, 80)); log(`boss: não entrou após 6 tentativas. Janelas: ${ab.join(' || ').slice(0, 400)}`); }
    return true;
  };

  // =====================================================================
  // CAÇA EM GRUPO PÚBLICO (por nível)
  // =====================================================================
  const pedidos = new Map();
  let pedidoPendente = null, falhas = 0, ociosoDesde = null;

  const escolherGrupo = (nivel) => {
    const cards = qa('.hunt-lfg-card').map(c => {
      const lider = c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim();
      const [n, lim] = (c.querySelector('.hunt-lfg-vagas')?.innerText || '0/6').split('/').map(Number);
      const regras = c.querySelector('.hunt-lfg-regras')?.innerText || '';
      const icone = c.querySelector('.hunt-lfg-regras img[src*="/hunt/dif"]')?.getAttribute('src') || '';
      const di = (icone.match(/dif(\d)/) || [])[1];
      const dif = di != null ? DIFS[+di - 1] : DIFS.find(d => new RegExp(d, 'i').test(regras));
      const monstro = c.querySelector('.hunt-lfg-card-arte')?.dataset.tip;
      const fam = familiaDoMonstro(monstro);
      const rec = fam && dif ? recEfetivo(fam, dif) : null;
      const botao = [...c.querySelectorAll('button')].find(b => !b.disabled);
      const tagCard = c.querySelector('[data-lfg-guilda]')?.getAttribute('data-lfg-guilda');
      const daGuilda = cfg.guildaPrioridade && (ehGuilda(lider) || (!!tagCard && tagCard === guilda().tag));
      const meu = cfg.juntarMeus && ehMeu(lider);
      const amigo = ehAmigo(lider) || daGuilda || meu;
      const missao = ehMissao(monstro) || (!!fam && criaturasMissao().some(cr => familiaDoMonstro(cr) === fam));
      const tank = (cfg.classesAmigos || {})[lider] === 'warrior';
      return { lider, n, lim, dif, monstro, rec, botao, amigo, daGuilda, missao, meu, tank };
    }).filter(x => !cfg.cacaFixa?.monstro || slug(x.monstro || '') === slug(cfg.cacaFixa.monstro))
      .filter(x => x.botao && x.n < x.lim
      && (x.amigo ? (cfg.amigosSemLimite || (x.rec != null && x.rec <= nivel + cfg.margemGrupo + 10)) : (x.rec != null && x.rec <= nivel + cfg.margemGrupo))
      && (x.meu || x.rec == null || x.rec >= nivel - (cfg.abaixoMax ?? 12)) // grupo fácil demais rende pouco (só seus personagens são exceção)
      && !(nivel < (cfg.nivelProtecao || 0) && x.dif && DIFS.indexOf(x.dif) > DIFS.indexOf(cfg.difMaxProtegido || 'medio')) // personagem novo: nada pesado
      && !(pedidos.get(x.lider) > Date.now() - (x.amigo ? 2 : 10) * 60e3)
      && (x.meu || !(LS.get('liderRuim', {})[x.lider] > Date.now() - 60 * 60e3)) // não aceitou / não começou a caçada: ignora por 1 h
      && (x.meu || !rendeBaixo(familiaDoMonstro(x.monstro), false)));
    // prioriza: amigos/guilda; depois caçada de missão da guilda; depois mais perto do seu nível; depois mais gente
    const fragil = ehFragilClasse(classeEfetiva()) && cfg.tankObrigatorio !== false;
    cards.sort((a, b) => (fragil ? (b.tank - a.tank) : 0) || (b.meu - a.meu) || (b.amigo - a.amigo) || (b.missao - a.missao) || ((b.rec ?? 0) - (a.rec ?? 0)) || b.n - a.n);
    return cards[0];
  };

  const abrirGrupoProprio = async (nivel) => {
    const alvo = melhorCaca(nivel);
    if (!alvo) { log('sem caçada adequada na tabela'); return false; }
    if (!(await abrirCaca())) { log('não consegui abrir a janela de caça'); return false; }
    q('.hunt-aba[data-hunt-aba=mobs]')?.click(); await sleep(500);
    if (q('[data-hunt-escolhido]')) { q('[data-passo-trocar="1"]')?.click(); await sleep(500); }
    const card = q(`.hunt-card[data-monstro="${alvo.card}"]`);
    if (!card) { log('sem card de caçada para ' + alvo.fam + ', ignorando'); BESTIARIO[alvo.fam].card = null; return false; }
    card.click(); await sleep(700);
    q('[data-passo-trocar="2"]')?.click(); await sleep(400);
    q(`.hunt-nivel[data-nivel="${alvo.dif}"]`)?.click(); await sleep(700);
    const jaPublica = qa('button').some(b => /cancel/i.test(b.innerText) && /p[úu]blic/i.test(b.innerText));
    if (!jaPublica) {
      const pub = qa('button').find(b => /p[úu]blic/i.test(b.innerText) && !/cancel/i.test(b.innerText) && !b.classList.contains('hunt-aba'));
      if (pub) {
        pub.click(); await sleep(900);
        const conf = q('.hunt-lfg-tp-acoes .chrome-btn-active');
        if (conf && !conf.disabled) { conf.click(); await sleep(1500); }
      } else log('botão de caçada pública não encontrado, iniciando mesmo assim');
    }
    const start = q('.hunt-start'); if (start) { start.click(); await sleep(1500); }
    LS.set('cacaDoScript', { fam: alvo.fam, nome: nomePersonagem(), t: Date.now() }); LS.set('t.bot.' + nomePersonagem(), 0);
    log(`abriu grupo público: ${alvo.card} / ${alvo.dif}${alvo.missao ? ' [missão da guilda]' : ''} (rec ${alvo.rec}, você ${nivel})`);
    return true;
  };

  const cuidarCaca = async () => {
    if (!cfg.grupoPublico || energiaZerada()) return;
    const nivel = nivelPersonagem(); if (!nivel) return;
    await abrirCaca();
    if (cacando()) { ociosoDesde = null; falhas = 0; pedidoPendente = null; return; }
    await abrirGrupo();
    if (emGrupo()) {
      // Sou o líder (o jogo me mostra "Iniciar caça")? Então reconfiguro pelo nível e inicio.
      q('.hunt-aba[data-hunt-aba=mobs]')?.click(); await sleep(500);
      if (q('.hunt-start') || q('[data-hunt-escolhido]') || souLider()) { // líder sem caçada (a janela volta para a lista de monstros quando a caçada acaba)
        ociosoDesde ??= Date.now();
        if (Date.now() - ociosoDesde < 15e3) return; // 15 s caso você esteja mexendo
        log('sou o líder e o grupo está parado: reiniciando a caça');
        if (await abrirGrupoProprio(nivel)) ociosoDesde = null;
        return;
      }
      ociosoDesde ??= Date.now();
      if (Date.now() - ociosoDesde > 300e3) { const ugr = LS.get('ultimoGrupo', {}); if (ugr.lider && !ehMeu(ugr.lider)) { const lr = LS.get('liderRuim', {}); lr[ugr.lider] = Date.now(); LS.set('liderRuim', lr); } q('.party-sair')?.click(); log(`grupo parado há 5 min, saindo${ugr.lider ? ' (' + ugr.lider + ' ignorado por 1 h)' : ''}`); ociosoDesde = null; await sleep(1000); }
      return;
    }
    if (pedidoPendente && Date.now() - pedidoPendente.t < cfg.esperaPedido * 1000) return;
    if (pedidoPendente) { falhas++; log(`${pedidoPendente.lider} não aceitou (ignorado por 1 h)`); const lr = LS.get('liderRuim', {}); lr[pedidoPendente.lider] = Date.now(); LS.set('liderRuim', lr); pedidoPendente = null; }
    ociosoDesde ??= Date.now();
    if (Date.now() - ociosoDesde < 20e3) return;
    // não sou o líder da guilda: dou 90 s para o grupo dele aparecer antes de aceitar desconhecidos
    if (cfg.guildaPrioridade && liderMissoes() && nomePersonagem() !== liderMissoes() && Date.now() - ociosoDesde < 90e3) {
      q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1200);
      if (!qa('.hunt-lfg-card').some(c => c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() === liderMissoes())) return;
    }

    if (falhas < cfg.tentativasAntesDeAbrir) {
      q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
      const g = escolherGrupo(nivel);
      if (g) {
        g.botao.click(); pedidos.set(g.lider, Date.now());
        pedidoPendente = { lider: g.lider, t: Date.now() };
        LS.set('ultimoGrupo', { lider: g.lider, missao: !!g.missao, rec: g.rec, nome: nomePersonagem(), t: Date.now() });
        LS.set('cacaDoScript', { fam: familiaDoMonstro(g.monstro) || g.monstro, nome: nomePersonagem(), t: Date.now() });
        log(`pediu grupo de ${g.lider}${g.meu ? ' (meu personagem)' : g.daGuilda ? ' (guilda)' : g.amigo ? ' (amigo)' : ''}${g.missao ? ' [missão]' : ''}: ${g.monstro}/${g.dif} rec ${g.rec ?? '?'} (${g.n}/${g.lim})`);
        return;
      }
      falhas = cfg.tentativasAntesDeAbrir; // nenhum serve: abre o próprio já
      log('nenhum grupo público adequado ao nível ' + nivel);
    }
    if (await abrirGrupoProprio(nivel)) { falhas = 0; ociosoDesde = null; }
  };

  // =====================================================================
  // LOOP
  // =====================================================================
  // Uma aba só por conta: se houver duas abas do jogo no mesmo navegador, só uma controla
  const minhaId = Math.random().toString(36).slice(2);
  const souDono = () => {
    const d = LS.get('dono', null), agora = Date.now();
    if (!d || d.id === minhaId || agora - d.t > 20e3) { LS.set('dono', { id: minhaId, t: agora }); return true; }
    return false;
  };
  window.addEventListener('beforeunload', () => { const d = LS.get('dono', null); if (d && d.id === minhaId) localStorage.removeItem('uoAuto.dono'); });

  let ocupado = false, timer = null;
  let ultimaLeitura = 0, ultimoSup = 0, ultimoProgresso = Date.now(), ultimoTick = Date.now(), ultimaConexao = 0, tentativasConexao = 0;
  // =====================================================================
  // XP/h: mede quanto de nível cada caçada rende (em % de nível por hora)
  // Lê o anel de XP do retrato (% do nível atual) + o nível; fecha um trecho a cada 30 min
  // ou quando a caçada/grupo/personagem muda. Histórico em uoAuto.xp.hist.
  // =====================================================================
  const progresso = () => { const n = nivelPersonagem(), pct = parseFloat(q('[data-anel-xp]')?.getAttribute('data-anel-xp')); return n && !isNaN(pct) ? n + pct / 100 : null; };
  let sessXP = null;
  const fecharXP = (motivo) => {
    const x = sessXP; sessXP = null; if (!x) return;
    const min = (Date.now() - x.inicio) / 60e3, p = progresso(), fim = x.nome === nomePersonagem() && p != null ? p : x.ultimo;
    if (min < 5 || fim == null) return;
    const contagem = {}; for (const [a, k] of Object.entries(x.alvos)) { const f = familiaDoMonstro(a) || a; contagem[f] = (contagem[f] || 0) + k; }
    const fam = x.caca || Object.entries(contagem).sort((a, b) => b[1] - a[1])[0]?.[0] || '?';
    const grupo = x.tam.length ? Math.round(x.tam.reduce((a, b) => a + b, 0) / x.tam.length) : 1;
    const ganho = (fim - x.p0) * 100, porH = ganho / min * 60;
    // alarme de XP zero: dois trechos seguidos (20+ min cada) sem ganhar nada = caçada que não rende (ex.: Rato no nível 37)
    if (min >= 20) { const z = LS.get('zeroXP', {}); z[x.nome] = ganho <= 0.05 ? (z[x.nome] || 0) + 1 : 0; LS.set('zeroXP', z); }
    const hist = LS.get('xp.hist', []); hist.push({ nome: x.nome, nivel: Math.floor(x.p0), fam, grupo, min: Math.round(min), ganho: +ganho.toFixed(1), p0: +x.p0.toFixed(3), p1: +fim.toFixed(3), ts: Date.now() });
    while (hist.length > 500) hist.shift(); LS.set('xp.hist', hist);
    log(`XP/h ${x.nome}: ${fam}, grupo de ${grupo}: ${ganho >= 0 ? '+' : ''}${ganho.toFixed(1)}% de nível em ${Math.round(min)} min = ${porH.toFixed(1)}%/h (${motivo})`);
  };
  const registrarXP = () => {
    const nome = nomePersonagem(), p = progresso();
    if (!cacando() || !nome || p == null) { if (sessXP) fecharXP('parou de caçar'); return; }
    if (sessXP && sessXP.nome !== nome) fecharXP('trocou de personagem');
    if (sessXP && Date.now() - sessXP.inicio > 30 * 60e3) fecharXP('trecho de 30 min');
    if (!sessXP) sessXP = { nome, inicio: Date.now(), p0: p, alvos: {}, tam: [] };
    // morte: o anel de XP cai de repente (o jogo tira XP ao morrer). A família onde morreu fica evitada por 12 h para este personagem.
    if (sessXP.ultimo != null && p < sessXP.ultimo - 0.03) {
      const fam = sessXP.caca || Object.entries(sessXP.alvos).map(([a, k]) => [familiaDoMonstro(a), k]).filter(x => x[0]).sort((a, b) => b[1] - a[1])[0]?.[0];
      const mm = LS.get('mortes', {}); mm[nome] = mm[nome] || {}; if (fam) mm[nome][fam] = Date.now(); LS.set('mortes', mm);
      LS.set('mortes.recente', Date.now());
      log(`morte detectada (${nome}${fam ? ', ' + fam : ''}, perdeu ${((sessXP.ultimo - p) * 100).toFixed(0)}% do nível): evitando esta caçada por 12 h`);
    }
    sessXP.ultimo = p;
    // caçada atual: pela janela de caça quando ela está aberta (o script a abre a cada 2 min); senão, pelos alvos
    const trio = qa('.hunt-trio-nome').map(n => n.innerText.trim()).filter(Boolean);
    if (trio.length) { const f = trio.map(familiaDoMonstro).find(Boolean) || trio[0]; if (sessXP.caca && sessXP.caca !== f) { fecharXP('caçada mudou'); return; } sessXP.caca = f; }
    const alvo = q('.alvo-nome')?.innerText.trim(); if (alvo && !ehAmigo(alvo) && !guilda().membros.includes(alvo)) sessXP.alvos[alvo] = (sessXP.alvos[alvo] || 0) + 1;
    sessXP.tam.push(tamanhoGrupo() || 1); if (sessXP.tam.length > 400) sessXP.tam.shift();
  };
  // resumo do período: __uoAuto.resumo(10) = últimas 10 h, por personagem (níveis ganhos, horas caçando, %/h, quedas de XP)
  const resumoPeriodo = (horas = 10) => {
    const ini = Date.now() - horas * 36e5, g = {};
    for (const h of LS.get('xp.hist', [])) { if (h.ts < ini) continue; const p = g[h.nome] = g[h.nome] || { inicio: h.nivel, fim: h.nivel, min: 0, ganho: 0, quedas: 0 }; p.min += h.min; p.ganho += h.ganho; p.fim = h.nivel; if (h.ganho < 0) p.quedas++; }
    const linhas = Object.entries(g).map(([nome, p]) => ({ personagem: nome, nivelInicio: p.inicio, nivelFim: p.fim, niveisGanhos: +(p.ganho / 100).toFixed(2), horasCacando: +(p.min / 60).toFixed(1), porHora: +(p.ganho / p.min * 60).toFixed(0) + '%', quedasDeXP: p.quedas }));
    const tot = Object.values(g).reduce((a, p) => a + p.min, 0);
    console.table(linhas); console.log(`Conta caçou ${(tot / 60).toFixed(1)} h de ${horas} h (${Math.round(tot / (horas * 60) * 100)}%).`); return linhas;
  };
  // resumo: __uoAuto.xp() ou __uoAuto.xp('Stornhad') — melhores caçadas por %/h
  const resumoXP = (quem) => {
    const g = {}; for (const h of LS.get('xp.hist', [])) { if (quem && h.nome !== quem) continue; const k = `${h.nome} | ${h.fam} | grupo ${h.grupo}`; g[k] = g[k] || { min: 0, ganho: 0, nivel: h.nivel }; g[k].min += h.min; g[k].ganho += h.ganho; g[k].nivel = h.nivel; }
    const linhas = Object.entries(g).filter(([, v]) => v.min >= 10).map(([k, v]) => ({ caca: k, nivel: v.nivel, horas: +(v.min / 60).toFixed(1), porHora: +(v.ganho / v.min * 60).toFixed(1) })).sort((a, b) => b.porHora - a.porHora);
    console.table(linhas); return linhas;
  };

  // =====================================================================
  // AUTOCHECAGEM: avisa (selo + log) se um elemento-chave do jogo sumiu — sinal de que o jogo mudou
  // =====================================================================
  const CHAVES = { '.chrome-id-boss': 'botão do boss', '.chrome-portrait-wrap': 'retrato', '.chrome-suprimentos-botao': 'suprimentos', '[role=progressbar][aria-label=Weight]': 'barra de peso', '.settings-trigger': 'configurações', '[data-anel-xp]': 'anel de XP' };
  const faltando = {};
  const autochecar = () => {
    if (!nomePersonagem()) return null;
    const sumiram = [];
    for (const [sel, nome] of Object.entries(CHAVES)) {
      if (q(sel)) { delete faltando[sel]; continue; }
      faltando[sel] = faltando[sel] || Date.now();
      if (Date.now() - faltando[sel] > 2 * 60e3) sumiram.push(nome);
    }
    if (sumiram.length && Date.now() - LS.get('t.autocheck', 0) > 60 * 60e3) { LS.set('t.autocheck', Date.now()); log(`ATENÇÃO: elementos do jogo não encontrados há 2+ min: ${sumiram.join(', ')}. O jogo pode ter sido atualizado.`); }
    return sumiram.length ? sumiram : null;
  };

  // Personagem do boss: o de maior nível QUE TENHA ENERGIA (o boss gasta energia).
  // O personagem atual é avaliado pela barra; os outros, pela marca de "zerado" (recupera em ~3 h).
  const personagemDoBoss = () => {
    const chars = LS.get('chars', []), nome = nomePersonagem(), zs = LS.get('zerados', {});
    const temEnergia = c => c.nome === nome ? (energiaMin() ?? 0) > 5 : !(zs[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3);
    const livres = chars.filter(c => temEnergia(c) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5) && !(LS.get('semEquip.' + c.nome, 0) > Date.now() - 2 * 36e5));
    return livres.find(c => c.nome === cfg.personagemGauntlet) || livres.sort((a, b) => b.nivel - a.nivel)[0] || null;
  };
  const tick = async () => {
    ultimoTick = Date.now();
    if (ocupado) return;
    ocupado = true;
    try {
      // só a aba dona da conta reconecta e entra com personagem (duas abas entrando derrubam uma à outra — código 1005)
      if (!souDono()) { badge('outra aba já controla esta conta — esta está em espera (feche-a se não for usar)'); return; }
      if (!q('.chrome-id-boss')) {
        // Tela "Welcome back / Connect" (servidor derrubou a conexão): reconecta
        const conectar = qa('button').find(b => /^(Connect|Conectar|Reconnect|Reconectar)$/i.test(b.innerText.trim()));
        if (conectar && !conectar.disabled && Date.now() - ultimaConexao > 60e3) {
          ultimaConexao = Date.now(); tentativasConexao++;
          log(`conexão caiu: reconectando (tentativa ${tentativasConexao})`);
          if (tentativasConexao > 5) { tentativasConexao = 0; LS.set('ultimoReload', Date.now()); location.reload(); return; }
          conectar.click(); await sleep(8000); return;
        }
        await entrarPersonagem(); return; // tela de personagem ou carregando
      }
      tentativasConexao = 0;
      if (!souDono()) { badge('outra aba já controla esta conta — esta está em espera'); return; }
      { const nm0 = nomePersonagem(); if (nm0 && Date.now() - LS.get('t.mortesLog', 0) > 45e3) { LS.set('t.mortesLog', Date.now()); try { await lerMortesLog(); } catch (e) { log('leitura do log de mortes falhou: ' + e.message); } } }
      await tratarPrompts();
      { const { h, m, s } = brt();
        if (cfg.boss && HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 40 && cacando() && Date.now() - LS.get('t.saiuPreBoss', 0) > 10 * 60e3) {
          const eu = personagemDoBoss(); if (!eu || eu.nome === nomePersonagem()) { LS.set('t.saiuPreBoss', Date.now()); log('boss em 20 s: saindo da caça para entrar primeiro'); await sairDaCacaEsperar(); return; } } }
      if (await cuidarBoss()) { ultimoProgresso = Date.now(); return; }
      if (noBoss) { noBoss = false; log('boss terminou'); ociosoDesde = Date.now() - 20e3; await reabastecer('depois do boss'); if (Date.now() - LS.get('t.coleta', 0) > 4 * 36e5) await coletarWorkers(); await investirOficio(); }
      if (!bestiarioPronto() && Date.now() - ultimaLeitura > 30 * 60e3) { ultimaLeitura = Date.now(); await lerBestiario(); return; }
      const nome = nomePersonagem(); if (nome) LS.set('ativo', nome);
      try { registrarXP(); const falta = autochecar(); if (falta) badge(`⚠ jogo mudou? faltando: ${falta.join(', ')}`); } catch (e) { /* medição nunca derruba o loop */ }
      ultimoProgresso = cacando() || noBoss || comprando ? Date.now() : ultimoProgresso;
      // cautela de morte volta ao normal aos poucos (-5 a cada 6 h sem morrer)
      if ((cfg.ajusteMorte || 0) > 0 && Date.now() - (cfg.ultimaMorte || 0) > 6 * 36e5 && Date.now() - (cfg.ultimoDecaimento || 0) > 6 * 36e5) { cfg.ajusteMorte -= 5; cfg.ultimoDecaimento = Date.now(); save(); }
      // personagem do Gauntlet: 10 min antes do boss, a conta fica com o personagem de maior nível
      { const { h, m } = brt(); const chars = LS.get('chars', []); const maior = personagemDoBoss();
        if (cfg.boss && chars.length > 1 && HORAS_BOSS.includes((h + 1) % 24) && m >= 48 && m < 57 && maior && nome && maior.nome !== nome && Date.now() - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
          log(`boss chegando: trocando para ${maior.nome} (maior nível com energia)`); LS.set('antesDoBoss', { nome, ate: Date.now() + 15 * 60e3 }); LS.set('forcar', maior.nome); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); return; } }
      // depois do boss, devolve a conta para quem estava jogando antes dele (se ainda tiver energia)
      { const ab = LS.get('antesDoBoss', null); const antes = typeof ab === 'string' ? ab : ab?.nome, ate = typeof ab === 'string' ? 0 : (ab?.ate || 0);
        if (antes && antes === nome) LS.set('antesDoBoss', null);
        else if (antes && ate && Date.now() > ate + 40 * 60e3) { LS.set('antesDoBoss', null); log(`volta pós-boss para ${antes} expirou (antiga): sigo com ${nome}`); } /* v5.5.1: marca velha não puxa mais para outro personagem */
        // só depois que o boss começou e a janela dele fechou (antes disso, "fora da janela" é o pré-boss — bug da v5.0.10)
        else if (antes && nome && !noBoss && Date.now() > ate && !janelaBoss() && Date.now() - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
          const z = LS.get('zerados', {})[antes]; LS.set('antesDoBoss', null);
          if (!(z > Date.now() - 6 * 36e5)) { log(`boss passou: voltando para ${antes}`); LS.set('forcar', antes); LS.set('ultimaTroca', Date.now()); await sairDaCacaEsperar(); await sairDoPersonagem(); return; }
          log(`boss passou: ${antes} está sem energia, sigo com ${nome}`);
        } }
      // rotinas de tempos em tempos
      if (nome && Date.now() - LS.get('t.mortesLog', 0) > 45e3) { LS.set('t.mortesLog', Date.now()); try { await lerMortesLog(); } catch (e) { log('leitura do log de mortes falhou: ' + e.message); } }
      /* v5.5.5 DISJUNTOR DE PERDA DE XP: compara com o último valor guardado do personagem (sobrevive a trocar de caçada e de sessão). 2 mortes em 1 h (>=60% de nível) ou queda de 1 nível = para 3 h e passa a vez. */
      { const pr = progresso(); if (nome && pr != null && pr > 0) {
          const u = LS.get('prog.' + nome, null);
          if (u && Date.now() - u.t < 6 * 36e5 && pr < u.v - 0.03) {
            const pp = LS.get('perdas.' + nome, []).filter(x => Date.now() - x.t < 36e5); pp.push({ t: Date.now(), v: u.v - pr }); LS.set('perdas.' + nome, pp);
            const total = pp.reduce((a, x) => a + x.v, 0);
            LS.set('mortes.recente', Date.now());
            log(`PERDA DE XP: ${nome} caiu ${((u.v - pr) * 100).toFixed(0)}% de nível (última hora: ${(total * 100).toFixed(0)}%)`);
            if (total >= 0.6 || u.v - pr >= 1) {
              LS.set('parado.' + nome, Date.now()); log(`ALERTA: ${nome} perdeu XP demais: parando por 3 h e passando a vez`);
              if (cacando()) await sairDaCacaEsperar(); if (emGrupo()) q('.party-sair')?.click();
              LS.set('prog.' + nome, { v: pr, t: Date.now() });
              if (LS.get('chars', []).length > 1) { LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); }
              return;
            }
          }
          LS.set('prog.' + nome, { v: pr, t: Date.now() });
        }
        if (nome && LS.get('parado.' + nome, 0) > Date.now() - 3 * 36e5) { if (cacando()) await sairDaCacaEsperar(); return; } }
      if (cfg.manterVirtudes !== false && nome && !janelaBoss() && !LS.get('portao.' + nome, 0) && (Date.now() - LS.get('t.virtudes.' + nome, 0) > 10 * 60e3 || LS.get('mortes.recente', 0) > LS.get('t.virtudes.' + nome, 0))) { LS.set('t.virtudes.' + nome, Date.now()); await manterVirtudes(); }
      // Equipamento: a cada 20 min (e logo depois de uma morte)
      if (cfg.checarEquipamento !== false && (!janelaBoss() || LS.get('portao.' + nome, 0)) && (Date.now() - LS.get('t.equip.' + nome, 0) > 10 * 60e3 || LS.get('mortes.recente', 0) > LS.get('t.equip.' + nome, 0) || (LS.get('portao.' + nome, 0) && Date.now() - LS.get('t.equip.' + nome, 0) > 60e3))) {
        LS.set('t.equip.' + nome, Date.now());
        const st = await verificarEquipamento();
        if (st === 'falha') { if (cacando()) await sairDaCacaEsperar(); return; }
        if (st === 'falta') { /* v5.5.2: sem arma/peito NUNCA caça (morreu várias vezes e perdeu níveis na noite de 29/11). Compra já foi tentada; sem estoque -> sai da caça e passa a vez */
          LS.set('semEquip.' + nome, Date.now());
          if (cacando()) await sairDaCacaEsperar(); if (emGrupo()) await sairDoGrupo();
          if (LS.get('chars', []).length > 1) { log(`${nome} sem equipamento e a loja não tem: passo a vez a outro personagem (volto em ~2 h)`); LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); }
          return; }
        if (st === 'reparou') return;
      }
      /* v5.6.0 REGRA DO TANK: mago/arqueiro só ficam em grupo com guerreiro. Sem tank só caçam sozinhos em caçada com rec <= nível - 15 e família sem morte. */
      if (cfg.tankObrigatorio !== false && nome && cacando() && ehFragilClasse(classeEfetiva())) {
        const nv = nivelPersonagem(), rec = conferirCacaAtual(), fam = (() => { const t = qa('.hunt-trio-nome').map(n => n.innerText.trim()).filter(Boolean); return t.length ? (t.map(familiaDoMonstro).find(Boolean) || t[0]) : null; })();
        const mem = membrosGrupo(), noGrupo = !!q('.party-sair');
        // só age com leitura confiável: grupo com membros lidos (e sem guerreiro vivo) ou ausência real de grupo, e com o rec da caçada conhecido
        const sozinhoOuSemTank = rec != null && ((noGrupo && mem.length > 1 && !temTankNoGrupo()) || (!noGrupo && !emGrupo() && tamanhoGrupo() <= 1));
        const soloSeguro = rec != null && nv && rec <= nv + (cfg.margemSoloFragil ?? -15) && !(fam && morreuEm(fam));
        if (sozinhoOuSemTank && !soloSeguro) {
          const d = LS.get('semTankDesde', 0) || Date.now(); if (!LS.get('semTankDesde', 0)) LS.set('semTankDesde', d);
          if (Date.now() - d > 75e3) { // 75 s de carência (o grupo ainda carrega)
            LS.set('semTankDesde', 0); const ug = LS.get('ultimoGrupo', {}); if (ug.lider && !ehMeu(ug.lider)) { const lr = LS.get('liderRuim', {}); lr[ug.lider] = Date.now(); LS.set('liderRuim', lr); }
            log(`${nome} (${classeAtual()}) está ${noGrupo ? 'sem guerreiro no grupo' : 'sozinho'} em caçada rec ${rec ?? '?'} (nível ${nv}): saindo (regra do tank)`);
            await sairDaCacaEsperar(); if (emGrupo()) await sairDoGrupo(); await sleep(1500); return;
          }
        } else LS.set('semTankDesde', 0);
      } else if (LS.get('semTankDesde', 0)) LS.set('semTankDesde', 0);
      if (LS.get('semEquip.' + nome, 0) > Date.now() - 2 * 36e5 && cfg.checarEquipamento !== false) { if (cacando()) await sairDaCacaEsperar(); return; } /* v5.5.2 */
      if (cfg.resgatarCorreio && Date.now() - LS.get('t.correio', 0) > 30 * 60e3) { LS.set('t.correio', Date.now()); await resgatarCorreio(); }
      if (cfg.diaria && Date.now() - LS.get('t.diaria.' + nome, 0) > 3 * 36e5) { LS.set('t.diaria.' + nome, Date.now()); await resgatarDiaria(); }
      // estoque dos workers enche em 12 h: se passaram 8 h sem coletar e não estou em grupo, vou coletar
      if (cfg.coletarWorkers && !temVip() && ((!emGrupo() && Date.now() - LS.get('t.coleta', 0) > 8 * 36e5) || Date.now() - LS.get('t.coleta', 0) > 10 * 36e5)) { /* em grupo também, depois de 10 h: o worker para quando enche */ LS.set('t.coleta', Date.now()); await sairDaCacaEsperar(); await coletarWorkers(); return; } // com VIP a coleta é automática (antes isto travava a conta VIP fora de grupo)
      if (cfg.distribuirPontos && nome) {
        const nv = nivelPersonagem(), k = 'nivelPontos.' + nome;
        if (nv && (LS.get(k, 0) !== nv || Date.now() - LS.get('t.pontos.' + nome, 0) > 6 * 36e5)) { LS.set(k, nv); LS.set('t.pontos.' + nome, Date.now()); await distribuirPontos(); return; }
      }
      if ((cfg.guildaPrioridade || cfg.focarMissoes) && Date.now() - LS.get('t.guilda.' + nome, 0) > 20 * 60e3 && !(cacando() && emGrupo() && !souLider() && guilda().t)) { LS.set('t.guilda.' + nome, Date.now()); await lerGuilda(); return; }
      // Missão nova da guilda: o líder da guilda troca a caçada; os outros membros seguem o grupo dele
      if (cfg.focarMissoes && !cfg.cacaFixa && cacando() && Date.now() - LS.get('t.missaoTroca', 0) > 10 * 60e3 && Date.now() - LS.get('t.missaoCheck', 0) > 2 * 60e3) {
        LS.set('t.missaoCheck', Date.now()); // checa no máximo a cada 2 min (abrir janelas a cada 5 s travava a tela)
        await abrirCaca(); await abrirGrupo();
        if (!qa('.hunt-trio-nome').length) { q('[data-hunt-toggle=caca]')?.click(); await sleep(700); } // painel com os monstros da caçada atual
        const ehLiderGuilda = !liderMissoes() || nome === liderMissoes();
        const ug = LS.get('ultimoGrupo', {}); const grupoDeMissao = emGrupo() && ug.missao && ug.lider !== nome && Date.now() - ug.t < 4 * 36e5;
        // caçada que VOCÊ abriu à mão: o script respeita por 2 h (não troca para a missão)
        const famAtual = qa('.hunt-trio-nome').map(n => familiaDoMonstro(n.innerText.trim())).find(Boolean);
        const cs = LS.get('cacaDoScript', {});
        if (famAtual && (souLider() || !emGrupo()) && !(cs.nome === nome && cs.fam === famAtual) && !(LS.get('manual', {}).nome === nome && LS.get('manual', {}).fam === famAtual)) {
          LS.set('manual', { nome, fam: famAtual, ate: Date.now() + 2 * 36e5 }); log(`caçada aberta à mão (${famAtual}): mantenho por 2 h`);
        }
        const man = LS.get('manual', {}); const respeitarManual = man.nome === nome && man.fam === famAtual && Date.now() < man.ate;
        const comMeu = cfg.juntarMeus && temMeuNoGrupo() && !souLider(); // junto com outro personagem meu que lidera: sigo ele
        if (ehLiderGuilda && !grupoDeMissao && !respeitarManual && !comMeu && !cacaAtualEhMissao()) { // já está num grupo de missão de outro jogador: fica
          const alvo = melhorCaca(nivelPersonagem() || 1);
          if (alvo?.missao) {
            LS.set('t.missaoTroca', Date.now());
            const lider = souLider();
            log(`missão da guilda aberta (${alvo.card}): ${lider ? 'trocando a caçada do grupo' : 'saindo do grupo de fora para puxar a missão'}`);
            await sairDaCacaEsperar();
            if (!lider && emGrupo()) { q('.party-sair')?.click(); await sleep(2000); } // num grupo de outro líder não dá para trocar a caçada
            ociosoDesde = Date.now() - 20e3; falhas = cfg.tentativasAntesDeAbrir;
            await abrirGrupoProprio(nivelPersonagem() || 1); return;
          }
        }
        // membro da guilda num grupo de fora, e o líder da guilda tem grupo público: vai para o grupo dele
        if (!ehLiderGuilda && !temAmigoNoGrupo() && !(cfg.juntarMeus && temMeuNoGrupo())) {
          q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
          const card = qa('.hunt-lfg-card').find(c => c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() === liderMissoes());
          const botao = card && [...card.querySelectorAll('button')].find(b => !b.disabled);
          q('.hunt-aba[data-hunt-aba=mobs]')?.click();
          if (botao) {
            LS.set('t.missaoTroca', Date.now());
            log(`indo para o grupo de ${liderMissoes()} (líder da guilda)`);
            await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); }
            await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
            const c2 = qa('.hunt-lfg-card').find(c => c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() === liderMissoes());
            [...(c2?.querySelectorAll('button') || [])].find(b => !b.disabled)?.click();
            pedidoPendente = { lider: liderMissoes(), t: Date.now() }; return;
          }
        }
      }
      // Hunting bot: configura no começo de cada caçada e a cada 1 h
      if (cfg.configurarBot !== false && cacando() && Date.now() - LS.get('t.bot.' + nome, 0) > 60 * 60e3) { LS.set('t.bot.' + nome, Date.now()); try { await configurarBot(); } catch (e) { log('hunting bot: ' + e.message); } }
      // Alarme de XP zero: sai da caçada (e do grupo) e deixa o script escolher de novo
      { const z = LS.get('zeroXP', {}); if (cacando() && (z[nome] || 0) >= 2) {
          z[nome] = 0; LS.set('zeroXP', z); LS.set('manual', {}); const ug = LS.get('ultimoGrupo', {});
          if (ug.lider && !ehMeu(ug.lider) && emGrupo() && !souLider()) { const lr = LS.get('liderRuim', {}); lr[ug.lider] = Date.now(); LS.set('liderRuim', lr); }
          log('ALERTA: 1 h sem ganhar XP nesta caçada: saindo para escolher outra');
          await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); } falhas = cfg.tentativasAntesDeAbrir; return; } }
      // Juntar meus personagens: se outro personagem meu (de prioridade maior, ou qualquer um se estou no grupo de um estranho) puxa um grupo público, vou para o dele
      if (cfg.juntarMeus && cacando() && !temMeuNoGrupo() && Date.now() - LS.get('t.juntarMeus', 0) > 2 * 60e3) {
        LS.set('t.juntarMeus', Date.now());
        await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
        const lider = souLider() || !emGrupo();
        const alvo = qa('.hunt-lfg-card').map(c => ({ c, lider: c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim(), vagas: (c.querySelector('.hunt-lfg-vagas')?.innerText || '0/6').split('/').map(Number) }))
          .filter(x => x.lider && x.lider !== nome && ehMeu(x.lider) && x.vagas[0] < x.vagas[1] && [...x.c.querySelectorAll('button')].some(b => !b.disabled))
          .sort((a, b) => rankMeu(a.lider) - rankMeu(b.lider))
          .find(x => !lider || rankMeu(x.lider) < rankMeu(nome));
        q('.hunt-aba[data-hunt-aba=mobs]')?.click();
        if (alvo) {
          log(`juntando meus personagens: indo para o grupo de ${alvo.lider}`);
          await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); }
          await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
          const c2 = qa('.hunt-lfg-card').find(c => c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() === alvo.lider);
          [...(c2?.querySelectorAll('button') || [])].find(b => !b.disabled)?.click();
          LS.set('ultimoGrupo', { lider: alvo.lider, missao: false, t: Date.now() });
          pedidoPendente = { lider: alvo.lider, t: Date.now() }; return;
        }
      }
      // Líder de grupo vazio e há grupo público de alguém da guilda: junta-se a ele (desempate pelo nome evita os dois saírem)
      if (cfg.guildaPrioridade && cacando() && tamanhoGrupo() <= 1 && Date.now() - LS.get('t.juntar', 0) > 5 * 60e3) {
        LS.set('t.juntar', Date.now());
        await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
        const outro = qa('.hunt-lfg-card').map(c => ({ c, lider: c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() }))
          .find(x => x.lider && x.lider !== nome && ehGuilda(x.lider) && x.lider.localeCompare(nome) < 0);
        if (outro) { log(`sozinho: indo para o grupo de ${outro.lider} (guilda)`); q('.hunt-stop')?.click(); await sleep(1500); qa('button').find(b => /cancel/i.test(b.innerText) && /p[úu]blic/i.test(b.innerText))?.click(); await sleep(800); [...outro.c.querySelectorAll('button')].find(b => !b.disabled)?.click(); pedidoPendente = { lider: outro.lider, t: Date.now() }; return; }
        q('.hunt-aba[data-hunt-aba=mobs]')?.click();
      }
      if (cfg.prey && cacando() && Date.now() - LS.get('t.prey.' + nome, 0) > 30 * 60e3) { LS.set('t.prey.' + nome, Date.now()); await cuidarPrey(); }
      // grupo de estranho fácil demais (pelo rec visto ao entrar; não depende da janela de caça aberta)
      { const ug = LS.get('ultimoGrupo', {}), nv = nivelPersonagem();
        if (cacando() && emGrupo() && !souLider() && ug.nome === nome && ug.rec != null && nv && ug.rec < nv - (cfg.abaixoMax ?? 12) && !ehMeu(ug.lider) && !temMeuNoGrupo() && Date.now() - LS.get('t.saiuFacil', 0) > 10 * 60e3) {
          LS.set('t.saiuFacil', Date.now()); log(`grupo de ${ug.lider} fácil demais (rec ${ug.rec}, você ${nv}): saindo para uma caçada do meu nível`);
          await sairDaCacaEsperar(); q('.party-sair')?.click(); await sleep(1500); falhas = cfg.tentativasAntesDeAbrir; return; } }
      // no grupo de outro jogador: sai se a caçada ficou acima do nível
      if (cacando() && emGrupo()) {
        const rec = conferirCacaAtual(), nv = nivelPersonagem();
        const muitoAcima = rec != null && nv && rec > nv + 10; /* v5.5.3: amigos/meus personagens não protegem uma caçada muito acima do nível (Elentari lv12 ficou em caçada rec 35) */
        if (temAmigoNoGrupo() && !muitoAcima) { /* amigo no grupo e nível ok: mantém */ } else
        if (rec != null && nv && rec > nv + cfg.margemGrupo) { log(`caçada do grupo acima do nível (rec ${rec}, você ${nv}): saindo do grupo`); q('.party-sair')?.click(); await sleep(1500); return; }
        if (rec != null && nv && rec < nv - (cfg.abaixoMax ?? 12) && !temAmigoNoGrupo() && !temMeuNoGrupo() && Date.now() - LS.get('t.saiuFacil', 0) > 10 * 60e3) { LS.set('t.saiuFacil', Date.now()); log(`caçada do grupo fácil demais (rec ${rec}, você ${nv}): saindo para uma do meu nível`); await sairDaCacaEsperar(); q('.party-sair')?.click(); await sleep(1500); return; }
      }
      const pertoDoBoss = (() => { const { h, m } = brt(); return HORAS_BOSS.includes((h + 1) % 24) && m >= 45; })();
      if (!janelaBoss() && !pertoDoBoss && !comprando) { comprando = true; try { if (await limparMochila()) return; } finally { comprando = false; } }
      if (Date.now() - ultimoSup > 60e3) {
        ultimoSup = Date.now();
        const sup = await lerSuprimentos(); registrarConsumo(sup);
        // essencial acabando no meio da caça -> sai e compra; o resto espera estar fora do grupo
        if (!(temVip() && cacando()) && precisaRepor(sup, true) && await reabastecer('item essencial acabando')) return; // VIP: o bot do jogo repõe durante a caçada
        if (!emGrupo() && !cacando() && precisaRepor(sup, false) && await reabastecer('fora do grupo')) return;
      }
      // só segura a troca enquanto o boss está para nascer ou vivo; depois que ele morre, troca na hora
      // nos minutos antes do boss, o personagem do Gauntlet espera aqui mesmo sem energia (não volta para o outro)
      const esperaBoss = (() => { if (!cfg.boss) return false; const { h, m } = brt(); if (!HORAS_BOSS.includes((h + 1) % 24) || m < 48) return false;
        const maior = personagemDoBoss(); return !!maior && maior.nome === nomePersonagem(); })();
      const bossAgora = esperaBoss || janelaBoss() && (noBoss || (tentBoss < 6 && (!!q('[data-boss-entrar]') || brt().m >= 59 || brt().m < 2))); // boss sem tickets (Dark Father) não segura a troca
      if (cfg.trocarPersonagem && energiaZerada() && !bossAgora) { await trocarPersonagem(); return; }
      if (energiaZerada() || descansando()) {
        if (!descansando.avisado) { log(`descansando até ter ${cfg.energiaMinimaVoltar} min de energia`); descansando.avisado = true; }
        return;
      }
      descansando.avisado = false;
      if (cfg.checarEquipamento !== false && nome && LS.get('portao.' + nome, 0)) { if (cacando()) await sairDaCacaEsperar(); return; } // portão pós-morte: só caça depois de verificarEquipamento liberar
      await cuidarCaca();
    } catch (e) { log('erro: ' + e.message); }
    finally { ocupado = false; }
  };

  let el = null, rapido = null;
  function badge(msg) {
    if (!document.body) return;
    if (!el) {
      el = document.getElementById('uoauto-badge') || document.createElement('div');
      el.id = 'uoauto-badge';
      el.style.cssText = 'position:fixed;left:8px;bottom:64px;z-index:99999;background:rgba(20,10,5,.88);color:#e8c56a;font:11px sans-serif;padding:4px 8px;border:1px solid #8a6a2a;border-radius:4px;max-width:300px;cursor:pointer';
      el.title = 'UO Idle Auto — clique para pausar/retomar';
      el.onclick = () => timer ? (window.__uoAuto.stop(), el.textContent = '⏸ Auto pausado (clique para retomar)') : window.__uoAuto.start();
      document.body.appendChild(el);
    }
    el.textContent = '🤖 ' + msg;
  }

  // Vigia: se travar (sem progresso, carregamento preso ou o loop parado), recarrega a página
  TW.interval(() => {
    if (!cfg.autoRecarregar || !timer) return;
    const d = LS.get('dono', null); if (d && d.id !== minhaId && Date.now() - d.t < 20e3) return; // aba em espera
    const ultRel = LS.get('ultimoReload', 0); if (Date.now() - ultRel < 10 * 60e3) return;
    const carregando = /Placing .* in the world|Colocando .* no mundo|Reading the map|Lendo o mapa/i.test(document.querySelector('main')?.innerText || '');
    if (carregando) { carregandoDesde ??= Date.now(); } else carregandoDesde = null;
    const motivos = [];
    if (carregandoDesde && Date.now() - carregandoDesde > 5 * 60e3) motivos.push('carregamento preso');
    if (Date.now() - ultimoTick > 3 * 60e3) motivos.push('loop parado');
    if (!q('.chrome-id-boss')) { foraDoJogoDesde ??= Date.now(); if (Date.now() - foraDoJogoDesde > 10 * 60e3) motivos.push('fora do jogo há 10 min'); } else foraDoJogoDesde = null;
    const parado = q('.chrome-id-boss') && !energiaZerada() && !descansando() && Date.now() - ultimoProgresso > 15 * 60e3;
    if (parado) motivos.push('15 min sem caçar');
    // bug do jogo: membro no grupo, mas o botão de teleporte/entrar na caçada não aparece. F5 resolve.
    const membroParado = q('.chrome-id-boss') && emGrupo() && !souLider() && !cacando() && !noBoss && !comprando && !janelaBoss() && !energiaZerada() && !descansando();
    if (membroParado) { membroParadoDesde ??= Date.now(); if (Date.now() - membroParadoDesde > 4 * 60e3) motivos.push('no grupo há 4 min sem entrar na caçada'); } else membroParadoDesde = null;
    if (!motivos.length) return;
    LS.set('ultimoReload', Date.now());
    log('recarregando: ' + motivos.join(', '));
    location.reload();
  }, 30e3);
  let carregandoDesde = null, foraDoJogoDesde = null, membroParadoDesde = null;

  window.__uoAuto = {
    version: 5.75,
    get cfg() { return cfg; },
    set(n) { cfg = { ...cfg, ...n }; save(); log('config atualizada'); },
    start() { if (!timer) { timer = TW.interval(tick, 5000); rapido = TW.interval(() => { const { h, m, s } = brt(); if ((HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 30) || (HORAS_BOSS.includes(h) && m === 0 && s < 40)) tick(); }, 1000); } log('ativo'); },
    stop() { if (timer) TW.clear(timer); timer = null; if (rapido) TW.clear(rapido); rapido = null; },
    membros: membrosGrupo, temTank: temTankNoGrupo, lerMortes: lerMortesLog, simularMorte: (monstro = 'gargoyle') => processarMorte(nomePersonagem(), monstro, '1.000', 0, 0, true), lerBuildA,
    xp: resumoXP, resumo: resumoPeriodo, equipamento: resumoEquip, lerEquipamento: async () => { await lerEquipamento(); return resumoEquip(); }, melhorCaca: () => melhorCaca(nivelPersonagem() || 1), distribuirPontos, coletarWorkers, investirOficio, limparMochila,
    get bestiario() { return BESTIARIO; }, lerBestiario, logs, tick,
  };
  save();
  window.__uoAuto.start();
})();
