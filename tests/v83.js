// v8.3: o Dark Father é o boss das 00:00 (lido do painel do Doom Gauntlet: item 'N/5'), não das 16h. Bosses das 04/08/12/16/20h entram sempre sem olhar tickets;
// no das 00h só vai quem tem 5/5 (o de maior nível entre eles); ninguém 5/5 = ninguém sai nem tenta entrar; aviso/ALERTA de ticket só para a hora do DF;
// linha informativa 1x/h do ticket que falta por hora; tickets[nome].porHora; horaDF() do painel (texto exato de 20/12 20:25 e outra hora), fallback 0, hora 0 não é falsy.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API82=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v82.json'),'utf8'));
const API83=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v83.json'),'utf8'));
const API84=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8')))) /* v8.5 */; // v8.4: versões seguintes podem ADICIONAR chaves (em tests/api-v84.json)
/* mesmo harness da tests/v82.js: hm = hora BRT simulada; corpo = HTML extra; chars = personagens; cfg = config salva; ls = chaves uoAuto.* gravadas antes */
const mk=({nome='Stornhad',nivel=95,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,ls={},pre=null}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div><span class="chrome-id-energia-tempo">10h 0min</span>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',JSON.stringify(cfg));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;const [hh,mm,ss='00']=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:ss}]};return d;};
  w.cliques=[];const d=w.document;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;w.cliques.push((b.textContent||'').trim());},true);
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
/* painel DOOM GAUNTLET: texto exato lido na VIP em 20/12 20:25 */
const TXT='Server time: 20:25 GMT-3 Artifact chance: 3.08% ? 04:00 1 08:00 5 12:00 1 16:00 0 20:00 1 00:00 4/5';
const painel=(txt=TXT)=>`<div class="gump-frame boss-gump"><div class="boss-gauntlet"><div class="boss-aviso">${txt}</div></div></div>`;
/* mesmo conteúdo em elementos separados (como um painel com um item por hora) */
const painelItens=`<div class="gump-frame boss-gump"><div class="boss-gauntlet"><span>Server time: 20:25 GMT-3</span><span>Artifact chance: 3.08%</span><span>?</span>${[['04:00','1'],['08:00','5'],['12:00','1'],['16:00','0'],['20:00','1'],['00:00','4/5']].map(([h,v])=>`<div class="boss-gauntlet-ticket"><b>${h}</b><i>${v}</i></div>`).join('')}</div></div>`;
const entrar='<div class="boss-info"></div><button data-boss-entrar>Enter</button>';
const CH=[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'Elentari',nivel:80,classe:'warrior'},{nome:'MagoMerDin',nivel:68,classe:'mage'}];

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, código ---------- */
  t('@version 8.3+ e constante interna igual (v8.4: aceita versões seguintes)', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.3;})());
  t('CHANGELOG com o bloco v8.3 (v8.4: pode haver versões mais novas no topo)', /^## v8\.3 \(20\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk();const u=w.__uoAuto,keys=Object.keys(u);
    t('__uoAuto.version 8.3+', +u.version>=8.3);
    t('API da v8.2 intacta (todas as chaves de tests/api-v82.json)', API82.every(k=>keys.includes(k)));
    t('API contém tests/api-v83.json (novas: _horaDF, _lerPainelBoss; v8.4: as seguintes em tests/api-v84.json)', API83.every(k=>keys.includes(k)) && keys.every(k=>API83.includes(k)||API84.includes(k)) && typeof u._horaDF==='function' && typeof u._lerPainelBoss==='function'); u.stop(); }
  { const sem=code.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
    t('HORA_DF fixo removido (nenhum uso fora de comentário)', !/\bHORA_DF\b/.test(sem));
    t('usos trocados por horaDF() (cuidarBoss, personagemDoBoss, aviso)', (sem.match(/horaDF\(\)/g)||[]).length>=4 && /const ehDF = proximoBossH\(\) === horaDF\(\);/.test(code) && /const df = proximoBossH\(\) === horaDF\(\);/.test(code) && /if \(hb !== horaDF\(\)\) return null;/.test(code)); }

  /* ---------- 1) horaDF() lida do painel ---------- */
  { const w=mk({corpo:painel()});const u=w.__uoAuto;
    const p=u._lerPainelBoss();
    t('texto exato do painel (20/12 20:25): Dark Father às 00:00 com 4/5', p && p.dfHora===0 && p.dfN===4);
    t('…tickets por hora 04:1 08:5 12:1 16:0 20:1 (Server time 20:25 e 3.08% não confundem)', JSON.stringify(p.porHora)===JSON.stringify({4:1,8:5,12:1,16:0,20:1}));
    t('horaDF() = 0 e grava LS bossDF.hora = 0 (não nulo)', u._horaDF()===0 && L(w,'bossDF.hora')==='0');
    t("log 'Dark Father: hora lida do painel do boss = 00:00' 1x", N(w,/Dark Father: hora lida do painel do boss = 00:00/g)===1 && (u._horaDF(),N(w,/hora lida do painel/g)===1)); u.stop(); }
  { const w=mk({corpo:painelItens});
    const p=w.__uoAuto._lerPainelBoss();
    t('painel com um elemento por hora (textos vizinhos não grudam): mesma leitura', p && p.dfHora===0 && p.dfN===4 && JSON.stringify(p.porHora)===JSON.stringify({4:1,8:5,12:1,16:0,20:1})); w.__uoAuto.stop(); }
  { const w=mk({corpo:painel('Server time: 16:00 GMT-3 Artifact chance: 3.08% ? 00:00 1 04:00 1 08:00 5 12:00 1 16:00 1 20:00 3/5'),ls:{'bossDF.hora':0}});const u=w.__uoAuto;
    t('outra hora no painel (20:00 3/5): horaDF() = 20 e grava', u._horaDF()===20 && L(w,'bossDF.hora')==='20' && /hora lida do painel do boss = 20:00 \(antes 00:00\)/.test(LOG(w)));
    t('…por hora inclui 00:00 (=1) e não inclui 20h; "Server time: 16:00 GMT" não vira ticket', JSON.stringify(u._lerPainelBoss().porHora)===JSON.stringify({0:1,4:1,8:5,12:1,16:1}));
    w.document.querySelector('.boss-gump').remove();
    t('painel fechado: usa o último valor guardado (20)', u._horaDF()===20); u.stop(); }
  { const w=mk();
    t('sem painel e sem valor guardado: padrão 0 (meia-noite)', w.__uoAuto._horaDF()===0 && L(w,'bossDF.hora')===null); w.__uoAuto.stop(); }
  { const w=mk({ls:{'bossDF.hora':'x'}});t('valor guardado inválido: padrão 0', w.__uoAuto._horaDF()===0); w.__uoAuto.stop(); }
  { const w=mk({corpo:painel('Artifact chance: 3.08% 04:00 1 08:00 5 13:00 2/5')});t('hora que não é de boss (13:00) não é aceita como DF: padrão', w.__uoAuto._horaDF()===0 && w.__uoAuto._lerPainelBoss()===null); w.__uoAuto.stop(); }

  /* ---------- 2) hora 0 não vira falsy ---------- */
  { const w=mk({chars:CH,hm:'15:57',ls:{'bossDF.hora':0,tickets:{Stornhad:{df:3},MagoMerDin:{df:5}}}});
    t('bossDF.hora=0 guardado: às 15:57 (boss das 16h) NÃO é DF (0 não vira 16 nem "sem valor")', w.__uoAuto.bossAlvo()==='Stornhad'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:30',ls:{'bossDF.hora':0,tickets:{Stornhad:{df:3},MagoMerDin:{df:5}}}});
    t('às 00:30 (h = 0, dentro da janela do boss das 00h): é DF -> MagoMerDin 5/5', w.__uoAuto.bossAlvo()==='MagoMerDin'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'23:57',ls:{tickets:{Stornhad:{df:3},MagoMerDin:{df:5}}}});
    t('às 23:57 (próximo boss = 0, sem valor guardado = padrão 0): é DF', w.__uoAuto.bossAlvo()==='MagoMerDin'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'19:57',ls:{'bossDF.hora':20,tickets:{Stornhad:{df:3},MagoMerDin:{df:5}}}});
    t('DF lido em outra hora (20h): a regra segue a hora lida (19:57 -> MagoMerDin)', w.__uoAuto.bossAlvo()==='MagoMerDin'); w.__uoAuto.stop(); }

  /* ---------- 3) boss das 16h: entra normalmente com 3/5 ---------- */
  { const w=mk({chars:CH,hm:'15:57',ls:{tickets:{Stornhad:{df:3},Elentari:{df:0},MagoMerDin:{df:5}}}});
    t('15:57: personagem do boss das 16h = maior nível (Stornhad 3/5), tickets ignorados', w.__uoAuto.bossAlvo()==='Stornhad' && !/Dark Father/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'16:02',corpo:entrar,ls:{tickets:{Stornhad:{df:3}}}});
    const r=await w.__uoAuto._cuidarBoss();
    t('16:02, Stornhad com 3/5: clica em Entrar (não "não entro")', r===true && w.cliques.includes('Enter') && /clicou em Entrar no boss/.test(LOG(w)) && !/não entro/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'16:02',corpo:entrar+painel(),ls:{tickets:{Stornhad:{df:4}}}});
    const r=await w.__uoAuto._cuidarBoss();
    t('16:02 com o painel aberto (16:00 0, 00:00 4/5): entra no boss das 16h', r===true && w.cliques.includes('Enter')); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'08:02',corpo:entrar,ls:{tickets:{Stornhad:{df:0}}}});
    t('08:02 com 0/5: entra também (04/08/12/16/20h nunca pulam por ticket)', await w.__uoAuto._cuidarBoss()===true && w.cliques.includes('Enter')); w.__uoAuto.stop(); }

  /* ---------- 4) boss das 00h: exige 5/5 e escolhe o 5/5 de nível menor ---------- */
  { const w=mk({chars:CH,hm:'23:57',ls:{tickets:{Stornhad:{df:4},Elentari:{df:5},MagoMerDin:{df:5}}}});
    t('23:57: Stornhad (95) 4/5 fica; entre os 5/5 vai o de maior nível (Elentari 80)', w.__uoAuto.bossAlvo()==='Elentari');
    t('…log do motivo (tickets do Dark Father 4/5)', /boss: Stornhad \(nível 95\) fora do boss por tickets do Dark Father \(4\/5\); vai Elentari/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'23:57',ls:{tickets:{Stornhad:{df:4},Elentari:{df:2},MagoMerDin:{df:5}}}});
    t('23:57: só MagoMerDin (68) tem 5/5: vai ele, mesmo não sendo o de maior nível', w.__uoAuto.bossAlvo()==='MagoMerDin'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:02',corpo:entrar,ls:{tickets:{Stornhad:{df:3},MagoMerDin:{df:5}}}});
    const r=await w.__uoAuto._cuidarBoss();
    t('00:02, Stornhad logado com 3/5: não entra no Dark Father', r===false && !w.cliques.includes('Enter') && /Dark Father: Stornhad tem 3\/5 tickets, não entro/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:02',corpo:entrar,ls:{tickets:{Stornhad:{df:5}}}});
    t('00:02, Stornhad com 5/5: entra', await w.__uoAuto._cuidarBoss()===true && w.cliques.includes('Enter')); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'23:59:40',corpo:entrar,ls:{tickets:{Stornhad:{df:3}}}});
    t('23:59:40 (janela do boss das 00h, brt().h = 23): regra do DF já vale (não entra com 3/5)', await w.__uoAuto._cuidarBoss()===false && !w.cliques.includes('Enter') && /Stornhad tem 3\/5 tickets, não entro/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'15:59:40',corpo:entrar,ls:{tickets:{Stornhad:{df:3}}}});
    t('15:59:40 (janela do boss das 16h): entra com 3/5', await w.__uoAuto._cuidarBoss()===true && w.cliques.includes('Enter')); w.__uoAuto.stop(); }

  /* ---------- 5) boss das 00h sem ninguém 5/5 ---------- */
  { const w=mk({chars:CH,hm:'23:57',ls:{tickets:{Stornhad:{df:4},Elentari:{df:3}}}});
    t('23:57 sem ninguém 5/5: ninguém vai (ninguém sai da caçada)', w.__uoAuto.bossAlvo()==null && /Dark Father: nenhum personagem com 5\/5 tickets conhecido \(Stornhad: 4\/5\); ninguém sai da caçada/.test(LOG(w)));
    w.__uoAuto.bossAlvo();t('…log 1x/30 min', N(w,/nenhum personagem com 5\/5/g)===1); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:02',corpo:entrar,ls:{tickets:{Elentari:{df:3}}}});
    const r=await w.__uoAuto._cuidarBoss();
    t('00:02, tickets do logado desconhecidos e ninguém 5/5: não tenta entrar', r===false && !w.cliques.includes('Enter') && /Dark Father: tickets de Stornhad desconhecidos e ninguém da conta com 5\/5 conhecido: não entro/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:02',corpo:entrar+painel('Server time: 00:02 GMT-3 04:00 1 08:00 1 12:00 1 16:00 1 20:00 1 00:00 5/5')});
    const r=await w.__uoAuto._cuidarBoss();
    t('00:02, desconhecido mas o painel aberto mostra 00:00 5/5: relê e entra', r===true && w.cliques.includes('Enter') && J(w,'tickets',{}).Stornhad.df===5); w.__uoAuto.stop(); }

  /* ---------- 6) aviso antecipado só para a hora do DF ---------- */
  const SUP=[{nome:'Support',nivel:60,classe:'warrior'},{nome:'Ajudante',nivel:40,classe:'mage'}];
  for (const hm of ['03:10','07:10','11:10','15:10','19:10']) {
    const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm,corpo:'<div class="boss-info" data-boss-df-tickets="2"></div>'});
    t(`${hm}: sem aviso nem ALERTA de ticket (não é o DF)`, await w.__uoAuto._avisoTickets()===null && !/faltam tickets|ALERTA/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'23:10',corpo:'<div class="boss-info" data-boss-df-tickets="2"></div>'});
    t('23:10 (DF das 00h) com 2/5: ALERTA de aviso antecipado', await w.__uoAuto._avisoTickets()==='falta' && /ALERTA: boss das 00h: faltam tickets \(2\/5\) em Support/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'19:10',ls:{'bossDF.hora':20},corpo:'<div class="boss-info" data-boss-df-tickets="2"></div>'});
    t('DF lido às 20h: aviso às 19:10 (boss das 20h)', await w.__uoAuto._avisoTickets()==='falta' && /boss das 20h: faltam tickets/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- 7) R4/R5: tickets por hora e linha informativa ---------- */
  { const w=mk({hm:'15:10',corpo:painel()});const u=w.__uoAuto;
    u._lerTickets();const tk=J(w,'tickets',{}).Stornhad||{};
    t('lerTickets sem [data-boss-df-tickets]: df = 4 do painel e porHora gravado', tk.df===4 && JSON.stringify(tk.porHora)===JSON.stringify({4:1,8:5,12:1,16:0,20:1}) && tk.tPorHora>0);
    t("linha informativa 'tickets de boss de Stornhad: faltam 1 (16:00)…Dark Father às 00:00 com 4/5' (não é ALERTA)", /tickets de boss de Stornhad: faltam 1 \(16:00\); o ticket vai para a metade de cima em dano\. Dark Father às 00:00 com 4\/5/.test(LOG(w)) && !/ALERTA/.test(LOG(w)));
    u._lerTickets();t('…1x/h por personagem', N(w,/tickets de boss de Stornhad/g)===1);
    S(w,'t.ticketsFaltam.Stornhad',Date.now()-61*60e3);u._lerTickets();t('…depois de 1 h repete', N(w,/tickets de boss de Stornhad/g)===2); u.stop(); }
  { const w=mk({corpo:painel('00:00 5/5 04:00 1 08:00 2 12:00 1 16:00 1 20:00 1')});w.__uoAuto._lerTickets();
    t('nenhuma hora com 0: sem linha informativa', !/tickets de boss de/.test(LOG(w)) && J(w,'tickets',{}).Stornhad.df===5); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="boss-gauntlet-ticket boss-gauntlet-ticket-df" data-boss-df-tickets="3">3/5</div>'+painel()});w.__uoAuto._lerTickets();
    t('[data-boss-df-tickets] continua tendo prioridade (3) e o porHora vem do painel', J(w,'tickets',{}).Stornhad.df===3 && J(w,'tickets',{}).Stornhad.porHora['16']===0 && /tickets do Dark Father de Stornhad: 3\/5/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="boss-gauntlet-ticket boss-gauntlet-ticket-df" data-boss-df-tickets="4">4/5</div>',ls:{tickets:{Stornhad:{df:2,t:1,porHora:{16:0},tPorHora:5}}}});w.__uoAuto._lerTickets();
    const tk=J(w,'tickets',{}).Stornhad;
    t('só o contador (fixture da v5.9.18): df atualizado e porHora anterior preservado', tk.df===4 && tk.porHora['16']===0 && tk.tPorHora===5 && tk.t>1); w.__uoAuto.stop(); }
  { const w=mk({ls:{tickets:{Stornhad:{df:5,porHora:{16:0}}}}});
    t('sem nada na tela: lerTickets não grava nem quebra; ticketsDF intacto (bossAlvo usa df)', (w.__uoAuto._lerTickets(),J(w,'tickets',{}).Stornhad.df===5)); w.__uoAuto.stop(); }

  /* ---------- 8) regras fixas no trecho novo ---------- */
  { const i=code.indexOf('/* v8.3: o Dark Father é o boss das 00:00'),j=code.indexOf('const proximoBossH');const sem=x=>x.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
    t('trecho novo sem clique, venda, descarte, banco ou pontos', i>0&&j>i&&!/click\(|Mark as spare|Destroy|Sell on|Bank|banco\(|Test build/i.test(sem(code.slice(i,j)))); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
