// v8.5 (SPEC-v8.5.md): R-v85-1 veto de dificuldade com a caçada em andamento; R-v85-2 aviso de pausa antes do boss; R-v85-3 recarga rápida na janela do boss; R-v85-4 ticket que não subiu.
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API84=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8'));
const API85=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'));
const API86=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8'))); // v8.6: versões seguintes podem ADICIONAR chaves (em tests/api-v86.json)
/* mesmo harness da tests/v84.js (hm = hora BRT simulada; semDono = o tick desta aba age); w.niveis = cliques em .hunt-nivel */
const mk=({nome='Stornhad',nivel=95,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,ls={},pre=null,energia='10h 0min',semDono=false}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div><span class="chrome-id-energia-tempo">${energia}</span>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',typeof cfg==='string'?cfg:JSON.stringify(cfg));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
  if(!semDono) w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;w.hm=hm;w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second){const [hh,mm,ss='00']=w.hm.split(':');return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:ss}]};}return d;};
  w.cliques=[];w.niveis=[];const d=w.document;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;w.cliques.push((b.textContent||'').trim());if(b.classList.contains('hunt-nivel'))w.niveis.push(b.dataset.nivel);},true);
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const relogio=w=>{let off=0;const n0=w.Date.now.bind(w.Date);w.Date.now=()=>n0()+off;return ms=>{off+=ms;};}; // avança o relógio do script
const semCom=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
const MIN=60e3;
const entrar='<div class="boss-info"></div><button data-boss-entrar>Enter</button>';
const party=(...ns)=>`<div class="gump-frame party-gump">Party<button class="party-sair">Leave</button>${ns.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const NIV=['trivial','facil','medio','desafiador','dificil','pesadelo','inferno'];
const vivos=at=>`<div class="hunt-niveis-vivos">${NIV.map(n=>`<button class="hunt-nivel${n===at?' chrome-btn-active':''}" aria-pressed="${n===at}" data-nivel="${n}">${n}</button>`).join('')}</div>`;
const caca=at=>`<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-stop">Stop</button>${vivos(at)}</div>`;
const fam={card:'terathandrone',criaturas:[{nome:'Terathan Drone',rec:40,dif:'trivial',papel:'comum',xp:900},{nome:'Terathan Warrior',rec:50,dif:'medio',papel:'forte',xp:2000},{nome:'Terathan Matriarch',rec:60,dif:'dificil',papel:'elite',xp:6000}]};
const painel=(n16,df='4/5',n20=1)=>`<div class="gump-frame boss-gump"><div class="boss-acoes"></div><div class="boss-gauntlet">Server time: 16:01 GMT-3 04:00 1 08:00 5 12:00 1 16:00 ${n16} 20:00 ${n20} 00:00 ${df}</div></div>`;
const selo=w=>w.document.getElementById('uoauto-badge');const vermelho=w=>/170, ?20, ?20/.test(selo(w).style.background);

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.5+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.5;})());
  t('CHANGELOG com o bloco v8.5', /^## v8\.5 \(21\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk(),ks=Object.keys(w.__uoAuto);t('API da v8.4 intacta e igual a tests/api-v85.json', API84.every(k=>ks.includes(k)) && API85.every(k=>ks.includes(k)) && ks.every(k=>API85.includes(k)||API86.includes(k))); w.__uoAuto.stop(); }

  /* ---------- 1) veto de dificuldade com a caçada em andamento ---------- */
  const best=x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:{TERATHANS:fam,...Object.fromEntries([...Array(10)].map((_,i)=>['F'+i,{card:null,criaturas:[]}]))}})); // 10+ famílias: bestiário pronto, o tick segue
  const agora=Date.now();
  const recentes={...Object.fromEntries(['t.workersCheck','t.coleta','t.correio','t.diaria.Stornhad','t.guilda.Stornhad','t.mortesLog','t.reparoAgendado.Stornhad','t.prey.Stornhad','t.juntarMeus','t.juntar','t.juntarAmigos','t.missaoCheck','t.missaoTroca','t.trocarParaGrupo','t.equip.Stornhad','t.equipProx.Stornhad'].map(k=>[k,agora]))};
  const cs=(extra={})=>({cacaDoScript:{fam:'TERATHANS',nome:'Stornhad',t:agora-10*MIN,dif:'facil'},'t.grupo3':agora-5*MIN,...extra});
  const cinco=party('Stornhad','Aa','Bb','Cc','Dd');
  { const w=mk({nivel:104,corpo:caca('facil')+cinco,ls:cs(),pre:best,cfg:{difAoVivo:true}});const u=w.__uoAuto,av=relogio(w);
    t('1 cfg.difAoVivo salvo como true é ignorado (vira false)', u.cfg.difAoVivo===false);
    u.set({difAoVivo:true});
    const r=u._vetoDif();await new Promise(x=>setTimeout(x,30));
    t('1 5 no grupo, caçada fácil: nenhum clique em .hunt-nivel, mesmo com set({difAoVivo:true})', w.niveis.length===0);
    t("1 registro 'veto: não mudo a dificuldade com a caçada em andamento (era facil)'", r===true && N(w,/veto: não mudo a dificuldade com a caçada em andamento \(era facil\)/g)===1);
    u._vetoDif();av(2*36e5);u._vetoDif(); t('1 …1 vez por sessão e personagem', N(w,/veto: não mudo a dificuldade/g)===1); u.stop(); }
  { const w=mk({nivel:104,corpo:caca('facil')+cinco,ls:cs({'t.logVetoDif.Stornhad':agora-30*MIN}),pre:best});
    w.__uoAuto._vetoDif(); t('1 …página recarregada: no máx. 1 por hora', N(w,/veto: não mudo/g)===0); w.__uoAuto.stop(); }
  { const w=mk({nivel:104,corpo:caca('pesadelo')+party('Stornhad'),ls:cs({'t.ultimaMorte.Stornhad':agora-MIN}),pre:best});
    w.__uoAuto._vetoDif(); t('1 sozinho e com morte recente em pesadelo: também não desce (só registra)', w.niveis.length===0 && /veto: não mudo a dificuldade com a caçada em andamento \(era pesadelo\)/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({nivel:104,semDono:true,corpo:caca('facil')+cinco,ls:{...recentes,...cs()},pre:best,cfg:{manterVirtudes:false,checarEquipamento:false,reparar:false,cacaFixa:null,semSolo:[]}});
    await w.__uoAuto.tick(); t('1 ciclo completo (tick) com 5 no grupo: chega ao veto e não clica em .hunt-nivel', w.niveis.length===0 && /veto: não mudo a dificuldade/.test(LOG(w))); w.__uoAuto.stop(); }
  { const tela=ex=>`<div class="gump-frame hunt-gump" data-hunt-abas="1">${ex}<button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><div class="hunt-card" data-monstro="terathandrone">T</div>${NIV.map(n=>`<button class="hunt-nivel" data-nivel="${n}">${n}</button>`).join('')}<button class="hunt-start">Start</button></div>`;
    const op={nome:'Elentari',nivel:80,classe:'warrior',cfg:{fichaJogo:false},pre:best};
    const w=mk({...op,corpo:tela('')});const r=await w.__uoAuto._abrirProprio(80);
    t('1 ao ABRIR a caçada a dificuldade continua sendo escolhida', r===true && w.niveis.length===1 && w.cliques.includes('Start')); w.__uoAuto.stop();
    const w2=mk({...op,corpo:tela('<button class="hunt-stop">Stop</button>')});const r2=await w2.__uoAuto._abrirProprio(80);
    t('1 abertura com a caçada anterior ainda em andamento: não clica na dificuldade nem em Start', r2===false && w2.niveis.length===0 && !w2.cliques.includes('Start') && /veto: não mudo a dificuldade/.test(LOG(w2))); w2.__uoAuto.stop(); }
  t('1 só há um clique em .hunt-nivel no código (o da abertura)', (()=>{const s=semCom(code);return (s.match(/hunt-nivel\[data-nivel=/g)||[]).length===1 && !/dificuldade ao vivo: /.test(s);})());

  /* ---------- 2) aviso de pausa antes do boss ---------- */
  const pausa=(min=5)=>({pausado:true,pausaEstado:{t:Date.now()-min*MIN,cacando:false,nome:'Stornhad'}});
  for(const h of [0,4,8,12,16,20]){ const ant=String((h+23)%24).padStart(2,'0'),hh=String(h).padStart(2,'0');
    const w=mk({hm:ant+':49:59',ls:pausa(),semDono:true});const u=w.__uoAuto;await u.tick();
    const antes=N(w,/ALERTA: script pausado/g)===0&&!vermelho(w);
    w.hm=ant+':50';await u.tick();w.hm=ant+':53';await u.tick();u._amostra();
    t(`2 boss das ${hh}:00: nada às :49:59; 1 ALERTA desde :50 e selo vermelho com os minutos de agora`, antes && N(w,/ALERTA: script pausado e o boss das /g)===1 && LOG(w).includes(`ALERTA: script pausado e o boss das ${hh}:00 começa em 10 min; retome para entrar`) && vermelho(w) && selo(w).textContent.includes(`boss das ${hh}:00 começa em 7 min; retome para entrar`));
    t(`2 …${hh}:00: continua pausado (nunca retoma)`, J(w,'pausado')===true && !/retomado/.test(LOG(w)) && w.cliques.length===0); u.stop(); }
  { const w=mk({hm:'15:52',ls:pausa()});w.__uoAuto._amostra();t('2 só pela amostra do diário (1/min, roda pausado): alerta sai', N(w,/ALERTA: script pausado/g)===1); w.__uoAuto.stop(); }
  { const w=mk({hm:'15:55',ls:pausa(),semDono:true});const u=w.__uoAuto,av=relogio(w);await u.tick();
    w.hm='16:04:59';await u.tick();const a=vermelho(w);w.hm='16:05';await u.tick();
    t('2 vermelho até 16:04:59; às 16:05 volta ao selo normal, ainda pausado', a && !vermelho(w) && /pausado há/.test(selo(w).textContent) && J(w,'pausado')===true && N(w,/ALERTA: script pausado/g)===1);
    av(4*36e5);w.hm='19:51';await u.tick();t('2 boss seguinte (20:00): novo alerta', N(w,/ALERTA: script pausado e o boss/g)===2); // v9.0: o aviso de pausa de mais de 30 min é outro ALERTA
    u.retomar();t('2 retomar (você): selo volta ao normal', !vermelho(w) && J(w,'pausado')===false); u.stop(); }
  { const w=mk({hm:'15:55',semDono:false});w.__uoAuto._amostra();t('2 sem pausa: nenhum alerta', !/script pausado/.test(LOG(w)));
    w.__uoAuto.pausar();t('2 pausar às 15:55: alerta na hora', N(w,/ALERTA: script pausado e o boss das 16:00 começa em 5 min/g)===1 && vermelho(w)); w.__uoAuto.stop(); }
  { const w=mk({hm:'10:30',ls:pausa(135),semDono:true});const n=J(w,'log',[]).length;await w.__uoAuto.tick();
    t("2 pausa longa fora do boss: 'pausado há 2h 15m'; no log só o ALERTA de pausa longa (v9.0)", /pausado há 2h 15m/.test(selo(w).textContent) && !vermelho(w) && J(w,'log',[]).length===n+1 && N(w,/ALERTA: script pausado há 135 min; retome ou ignore/g)===1); w.__uoAuto.stop(); }
  { const env=[];const w=mk({hm:'15:50',ls:pausa(),cfg:{webhookUrl:'https://exemplo.test/x',webhookTipo:'generico'},pre:x=>{x.fetch=async(u,o)=>{env.push(o.body);return {ok:true,status:200};};}});
    w.__uoAuto._amostra();await new Promise(r=>setTimeout(r,20));t('2 com webhook: o alerta também é enviado', env.some(b=>/script pausado e o boss das 16:00/.test(String(b)))); w.__uoAuto.stop(); }

  /* ---------- 3) recarga rápida na janela do boss ---------- */
  const preso='<main>Placing Stornhad in the world...</main>';const REC=/boss: jogo travado no carregamento, recarregando rápido \(janela do boss\)/g;
  const roda=(hm,{ls={},seg=46,ult=2*MIN,cfg=null}={})=>{const w=mk({hm,corpo:preso,ls:{ultimoReload:Date.now()-ult,...ls},cfg});const av=relogio(w);w.__uoAuto._vigia(true);av(seg*1e3);w.__uoAuto._vigia(true);w.av=av;return w;};
  { const w=roda('16:00');t('3 16:00, preso há 46 s, última recarga há 2 min (< 10 min): recarrega', N(w,REC)===1 && Date.now()-J(w,'ultimoReload')<MIN && J(w,'carregPreso').n===1); w.__uoAuto.stop(); }
  { const w=roda('16:00',{seg:40});t('3 preso há 40 s: ainda não', N(w,REC)===0); w.__uoAuto.stop(); }
  { const w=roda('16:00',{ult:20e3});const a=N(w,REC);w.av(30e3);w.__uoAuto._vigia(true);t('3 recarregou há menos de 90 s: espera; passados os 90 s recarrega', a===0 && N(w,REC)===1); w.__uoAuto.stop(); }
  for(const [hm,v] of [['15:57:59',0],['15:58',1],['23:59',1],['00:04:59',1],['16:05',0],['10:00',0]]){const w=roda(hm);t(`3 janela ${hm}: ${v?'recarrega rápido':'comportamento antigo'}`, N(w,REC)===v); w.__uoAuto.stop();}
  { const w=roda('16:01',{ls:{carregPreso:{n:2,t:Date.now()-10*MIN}}});t('3 já houve 2 carregamentos presos na última hora: sem recarga rápida', N(w,REC)===0); w.__uoAuto.stop(); }
  { const w=roda('16:01',{ls:{carregPreso:{n:1,t:Date.now()-5*MIN}}});t('3 2ª vez: recarrega e liga a espera pela janela visível (lógica atual)', N(w,REC)===1 && J(w,'carregPreso').n===2 && !!J(w,'esperarVisivel')); w.__uoAuto.stop(); }
  { const w=roda('16:01',{ls:{pausado:true}});t('3 pausado: não recarrega', N(w,REC)===0); w.__uoAuto.stop(); }
  { const w=roda('10:30',{seg:301,ult:11*MIN});t('3 fora da janela: 5 min e 10 min como antes', N(w,REC)===0 && /recarregando: carregamento preso/.test(LOG(w))); w.__uoAuto.stop(); }
  for(const [hm,v] of [['16:04:50',true],['16:58',false]]){ const w=mk({hm,semDono:true,corpo:entrar,ls:{...recentes,ultimoReload:Date.now()-5e3,carregPreso:{n:1,t:Date.now()-5e3}}});await w.__uoAuto.tick();
    t(`3 depois da recarga, ${hm}: ${v?'o ciclo entra no boss':'não entra fora do horário'}`, w.cliques.includes('Enter')===v && /clicou em Entrar no boss/.test(LOG(w))===v); w.__uoAuto.stop(); }

  /* ---------- 4) ticket que não subiu ---------- */
  const boss=async(hm,o={})=>{const w=mk({hm,corpo:painel(...(o.p||[0]))+entrar,ls:o.ls||{}});const u=w.__uoAuto;w.av=relogio(w);await u._cuidarBoss();
    w.document.querySelector('[data-boss-entrar]').outerHTML='<div data-boss-sair>x</div>';await u._cuidarBoss();w.document.querySelector('[data-boss-sair]').remove();w.av(3*MIN);u._setNoBoss(false);await u._conferirTicket();return w;};
  const troca=(w,...p)=>{w.document.querySelector('.boss-gump').outerHTML=painel(...p);};
  const AL=/ALERTA: entrou no boss das 16:00 mas o ticket desse boss não subiu \(painel: [^\n]*16:00 0[^\n]*\)/g;
  { const w=await boss('16:01');const u=w.__uoAuto;const r=J(w,'ticketBoss.Stornhad');
    t('4 entrada registrada com a hora (16) e o contador de antes (0)', /na arena do boss/.test(LOG(w)) && r.h===16 && r.antes===0 && r.fim>0);
    w.av(170e3);await u._conferirTicket();const a=N(w,AL);w.av(15e3);await u._conferirTicket();
    t('4 sem correio: nada antes de 3 min; depois ALERTA com o texto do painel', a===0 && N(w,AL)===1);
    t('4 …tickets atualizados com a leitura nova', J(w,'tickets').Stornhad.porHora['16']===0 && J(w,'tickets').Stornhad.df===4);
    w.av(10*MIN);await u._conferirTicket();t('4 …1 vez por boss', N(w,/ALERTA: entrou no boss/g)===1);
    S(w,'t.correioResgatado',w.Date.now());troca(w,1);w.av(91e3);await u._conferirTicket();
    t('4 …correio resgatado depois do alerta e o contador subiu: registra o recebimento', N(w,/ticket do boss das 16:00 recebido/g)===1 && J(w,'tickets').Stornhad.porHora['16']===1); u.stop(); }
  { const w=await boss('16:01');const u=w.__uoAuto;w.av(MIN);S(w,'t.correioResgatado',w.Date.now());troca(w,1);
    w.av(80e3);await u._conferirTicket();const a=N(w,/recebido/g);w.av(11e3);await u._conferirTicket();
    t('4 com correio: confere 90 s depois dele; subiu = recebido, sem ALERTA', a===0 && N(w,/ticket do boss das 16:00 recebido/g)===1 && !/ALERTA: entrou/.test(LOG(w))); u.stop(); }
  { const w=await boss('16:01',{p:[2]});const u=w.__uoAuto;w.av(181e3);await u._conferirTicket();t('4 contador igual (2 → 2): ALERTA', N(w,/ALERTA: entrou no boss das 16:00/g)===1); u.stop(); }
  { const w=await boss('19:59:31',{p:[1,'4/5',0]});t('4 entrada às 19:59:31 conta para o boss das 20:00', J(w,'ticketBoss.Stornhad').h===20);
    const u=w.__uoAuto;w.av(181e3);await u._conferirTicket();t('4 …caso real da VIP: ALERTA das 20:00', N(w,/ALERTA: entrou no boss das 20:00/g)===1); u.stop(); }
  { const w=await boss('00:01',{p:[1,'5/5'],ls:{tickets:{Stornhad:{df:5,t:Date.now()}}}});t('4 Dark Father (00:00): não é conferido', /na arena do boss/.test(LOG(w)) && !J(w,'ticketBoss.Stornhad')); w.__uoAuto.stop(); }
  { const w=await boss('16:01');const u=w.__uoAuto;w.document.querySelector('.boss-gump').remove();for(let i=0;i<8;i++){w.av(181e3);await u._conferirTicket();}
    t('4 painel ilegível não vira ALERTA; desiste depois de 5 tentativas', !/ALERTA: entrou/.test(LOG(w)) && N(w,/não consegui ler o painel do boss/g)===1 && !J(w,'ticketBoss.Stornhad')); u.stop(); }
  { const w=mk({hm:'16:10',semDono:true,corpo:painel(0),ls:{...recentes,'ticketBoss.Stornhad':{h:16,antes:0,t:Date.now()-8*MIN,fim:Date.now()-4*MIN}},pre:best,cfg:{manterVirtudes:false,checarEquipamento:false,reparar:false}});
    await w.__uoAuto.tick();t('4 o ciclo normal (tick) faz a conferência', N(w,AL)===1); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:02',semDono:true,corpo:painel(0),ls:{...recentes,'ticketBoss.Stornhad':{h:16,antes:0,t:Date.now()-MIN,fim:0}}});w.__uoAuto._setNoBoss(true);
    const av=relogio(w);av(30e3);await w.__uoAuto.tick();t("4 'boss terminou' no ciclo grava o fim", /boss terminou/.test(LOG(w)) && J(w,'ticketBoss.Stornhad').fim>0); w.__uoAuto.stop(); }
  { const s=semCom(code),i=s.indexOf('const personagemDoBoss'),cb=s.slice(s.indexOf('const cuidarBoss ='),s.indexOf('const pedidos = new Map'));
    t('4 nenhuma decisão de entrada lê ticketBoss', i>0 && !/ticketBoss/.test(cb) && !/ticketBoss/.test(s.slice(i,i+2500))); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
