// v8.4: correções da auditoria completa (SPEC-v8.4.md). Um bloco por requisito: B1–B9 (boss), G1–G4 (grupo do usuário), S1–S4 (segurança), H1–H3 (higiene), D1/D2 (decisões do dono).
// Casos de borda: hora 0, :59:25, troca de personagem, tag no nome do líder ('[ATR] Rion'), classe 'Mago'.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API83=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v83.json'),'utf8'));
const API84=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8'));
const API85=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v87.json'),'utf8')))) /* v8.6 */; // v8.5: versões seguintes podem ADICIONAR chaves (em tests/api-v85.json)
/* mesmo harness da tests/v83.js: hm = hora BRT simulada (hh:mm[:ss]); corpo = HTML extra; chars; cfg salva; ls = chaves uoAuto.* gravadas antes; pre(w) antes do script;
   energia = texto do tempo de energia do retrato; semDono = não grava o selo de outra aba (o tick desta aba age) */
const mk=({nome='Stornhad',nivel=95,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,ls={},pre=null,energia='10h 0min',semDono=false}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div><span class="chrome-id-energia-tempo">${energia}</span>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',typeof cfg==='string'?cfg:JSON.stringify(cfg));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
  if(!semDono) w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;w.hm=hm;w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second){const [hh,mm,ss='00']=w.hm.split(':');return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:ss}]};}return d;};
  w.cliques=[];const d=w.document;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;w.cliques.push((b.textContent||'').trim());},true);
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const relogio=w=>{let off=0;const n0=w.Date.now.bind(w.Date);w.Date.now=()=>n0()+off;return ms=>{off+=ms;};}; // avança o relógio do script
const entrar='<div class="boss-info"></div><button data-boss-entrar>Enter</button>';
const cacando='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-stop">Stop</button></div><button>Leave in 5s</button>';
const CH=[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'Elentari',nivel:80,classe:'warrior'},{nome:'MagoMerDin',nivel:68,classe:'mage'}];
const party=(...nomes)=>`<div class="gump-frame party-gump">Party\n<button class="party-sair">Leave</button>${nomes.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}${i>0&&i===nomes.length-1?' party-eu':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const painelVirt=(estado)=>`<div class="chrome-id-moeda">${estado.__ouro??200000}</div><div class="gump-frame virtude-gump">VIRTUES<div>${Object.keys(estado).filter(k=>!k.startsWith('__')).map(v=>`<button data-virtude="${v.toLowerCase()}" data-ativa="${estado[v]===true?'1':'0'}">${v}</button>`).join('')}</div><div class="virtude-painel"></div></div>`;
const ligarVirt=(w,estado,custo={})=>{const d=w.document;w.compradas=[];let atual=null;
  const desenhar=()=>{const v=atual,e=estado[v],p=d.querySelector('.virtude-painel');const ativa=e===true;const c=custo[v]||10000;
    p.innerHTML=`${v} ${ativa?'Active — 3h 20min':`Inactive ${c.toLocaleString('en-US')} gold`} <button class="ativar">${ativa?'Renew':'Activate'}</button>`;};
  d.addEventListener('click',ev=>{const s=ev.target.closest('[data-virtude]');if(s){atual=[...Object.keys(estado)].find(k=>k.toLowerCase()===s.dataset.virtude);desenhar();return;}
    if(ev.target.closest('.ativar')){w.compradas.push(atual);estado[atual]=true;d.querySelector(`[data-virtude="${atual.toLowerCase()}"]`).dataset.ativa='1';desenhar();}});};
const card=(lider,extra='')=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-head"><strong>${lider}</strong></div><span class="hunt-lfg-vagas">2/6</span><div class="hunt-lfg-regras">Easy</div><div class="hunt-lfg-card-arte" data-tip="Troll"></div><button>Request</button>${extra}</div>`;
const pesoInv=(a,m)=>`<div class="inventory-gump">Backpack ${a}/${m}</div>`;
const loja=(acao='Buy',saldo='50000',preco='5 each')=>`<div data-npc="reagents"></div><div class="gump-frame city-shop-gump"><div class="city-shop-saldo">${saldo}</div><div data-loja-item="garlic">Garlic</div><div data-loja-item="heal">Heal</div><div class="city-shop-detail">Item ${preco}<button data-loja-passo="zerar">0</button><button data-loja-passo="1000">+1000</button><button data-loja-passo="100">+100</button><button data-loja-passo="10">+10</button><button class="city-shop-action">${acao}</button></div></div>`;
const semCom=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.4+ e constante interna igual (v8.5: aceita versões seguintes)', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.4;})());
  t('CHANGELOG com o bloco v8.4 (v8.5: pode haver versões mais novas no topo)', /^## v8\.4 \(20\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk();const u=w.__uoAuto,keys=Object.keys(u);
    t('__uoAuto.version 8.4+', +u.version>=8.4);
    t('API da v8.3 intacta (todas as chaves de tests/api-v83.json)', API83.every(k=>keys.includes(k)));
    t('API = tests/api-v84.json (novas: _podeTeleportar, _quietoBoss, _vetoFixo…)', API84.every(k=>keys.includes(k)) && keys.every(k=>API84.includes(k)||API85.includes(k)) && ['_podeTeleportar','_voltarAoGrupo','_quietoBoss','_vetoFixo','_sairDoGrupo','_energiaMin','_ticketsDF','_usaBandagem','_comprar'].every(k=>typeof u[k]==='function')); u.stop(); }

  /* ---------- B1) saída da caçada às :59:25; caçando não gasta tentativas; Entrar desligado; 1 clique a cada 2 s ---------- */
  { const w=mk({chars:CH,hm:'15:59:30',corpo:entrar+cacando});const u=w.__uoAuto;
    for(let i=0;i<8;i++) await u._cuidarBoss();
    t('B1 15:59:30 caçando: 8 ciclos do cuidarBoss não gastam as 6 tentativas (tentBoss 0) nem clicam em Entrar', u._estadoBoss().tentBoss===0 && !w.cliques.includes('Enter'));
    t("B1 …sai da caça pelo sairDaCacaEsperar (Stop + confirma 'Leave in')", w.cliques.includes('Stop') && w.cliques.includes('Leave in 5s') && /ainda caçando: saio da caça \(confirmo o 'Leave in'\)/.test(LOG(w)));
    w.document.querySelector('.hunt-gump').remove();
    t('B1 …fora da caça: clica em Entrar e conta 1 tentativa', await u._cuidarBoss()===true && w.cliques.includes('Enter') && u._estadoBoss().tentBoss===1);
    const n=w.cliques.filter(x=>x==='Enter').length; await u._cuidarBoss();
    t('B1 no máx. 1 clique em Entrar a cada 2 s (o rapido chama o ciclo a cada 1 s)', w.cliques.filter(x=>x==='Enter').length===n && u._estadoBoss().tentBoss===1); u.stop(); }
  { const w=mk({chars:CH,hm:'16:00:05',corpo:'<div class="boss-info"></div><button data-boss-entrar disabled>Enter</button>'});const u=w.__uoAuto;
    const r=[];for(let i=0;i<5;i++) r.push(await u._cuidarBoss());
    t('B1 Entrar desligado (boss nascendo): não conta tentativa, não clica e segura o ciclo', r.every(x=>x===true) && u._estadoBoss().tentBoss===0 && !w.cliques.includes('Enter'));
    const av=relogio(w); av(4*60e3); t('B1 …desligado há mais de 3 min: libera o ciclo (sem contar tentativa)', await u._cuidarBoss()===false && u._estadoBoss().tentBoss===0); u.stop(); }
  { const w=mk({chars:CH,hm:'15:59:30',corpo:entrar});const u=w.__uoAuto,av=relogio(w);
    for(let i=0;i<10;i++){ await u._cuidarBoss(); av(2500); }
    t('B1 fora da caça: as 6 tentativas continuam valendo (6 cliques espaçados e para)', w.cliques.filter(x=>x==='Enter').length===6 && u._estadoBoss().tentBoss===6); u.stop(); }
  { const w=mk({chars:CH,hm:'15:59:25',corpo:cacando,semDono:true});const u=w.__uoAuto;
    await u.tick();
    t('B1 tick às 15:59:25 com o personagem do boss caçando: sai da caça já (antes só em :59:40)', /boss em 35 s: saindo da caça para entrar primeiro/.test(LOG(w)) && w.cliques.includes('Leave in 5s')); u.stop(); }
  { const w=mk({chars:CH,hm:'15:59:24',corpo:cacando,semDono:true});const u=w.__uoAuto;
    await u.tick(); t('B1 …às 15:59:24 ainda não sai', !/saindo da caça para entrar primeiro/.test(LOG(w))); u.stop(); }
  { const w=mk({chars:CH,hm:'23:59:25',corpo:cacando,semDono:true,ls:{tickets:{Stornhad:{df:5,t:Date.now()}}}});
    await w.__uoAuto.tick(); t('B1 hora 0 (23:59:25, Dark Father, Stornhad 5/5): sai da caça às :59:25', /boss em 35 s: saindo da caça/.test(LOG(w))); w.__uoAuto.stop(); }
  t("B1 rapido (tick de 1 s) começa em :59:25", /m === 59 && s >= 25\) \|\| \(HORAS_BOSS\.includes\(h\) && m === 0 && s < 40\)\) tick\(\)/.test(code));

  /* ---------- B2) nível ilegível logo após o login ---------- */
  { const w=mk({nivel:'',chars:CH,hm:'16:01',corpo:entrar});const u=w.__uoAuto;
    const r=[];for(let i=0;i<3;i++) r.push(await u._cuidarBoss());
    t('B2 nível null: 3 ciclos esperando a releitura (sem clicar, sem tentBoss = 99)', r.every(x=>x===true) && !w.cliques.includes('Enter') && u._estadoBoss().tentBoss===0 && /nível de Stornhad ainda não lido: espero a releitura/.test(LOG(w)) && !/abaixo do nível mínimo/.test(LOG(w)));
    t('B2 …depois usa o nível gravado (95) e entra', await u._cuidarBoss()===true && w.cliques.includes('Enter')); u.stop(); }
  { const w=mk({nivel:'',chars:[{nome:'Outro',nivel:90,classe:'warrior'}],hm:'16:01',corpo:entrar});const u=w.__uoAuto;
    for(let i=0;i<5;i++) await u._cuidarBoss();
    t('B2 nível null e sem nível gravado: não entra mas não bloqueia a janela (tentBoss < 99)', !w.cliques.includes('Enter') && u._estadoBoss().tentBoss<99);
    w.document.querySelector('.chrome-portrait-wrap').textContent='95';
    t('B2 …nível volta a ser lido: entra na mesma janela', await u._cuidarBoss()===true && w.cliques.includes('Enter')); u.stop(); }
  { const w=mk({nivel:20,hm:'16:01',corpo:entrar});
    await w.__uoAuto._cuidarBoss(); t('B2 nível lido 20 (< 25): continua não entrando (tentBoss 99)', w.__uoAuto._estadoBoss().tentBoss===99 && !w.cliques.includes('Enter')); w.__uoAuto.stop(); }

  /* ---------- B3) troca de personagem zera tentBoss/reentradas; forcar só some depois da entrada confirmada ---------- */
  { const w=mk({chars:CH,hm:'16:05',corpo:entrar});const u=w.__uoAuto,av=relogio(w);
    for(let i=0;i<8;i++){ await u._cuidarBoss(); av(2500); }
    const antes=u._estadoBoss().tentBoss;
    w.document.querySelector('.chrome-portrait-wrap').parentElement.innerHTML='<div class="chrome-portrait-wrap">80</div>\nElentari\nwarrior · x';
    const r=await u._cuidarBoss();
    t('B3 troca de personagem na janela: tentativas do anterior (6) zeradas e o novo entra', antes===6 && r===true && u._estadoBoss().tentBoss===1 && /troca de personagem \(Stornhad -> Elentari\): tentativas zeradas/.test(LOG(w))); u.stop(); }
  const telaChars=(recusa)=>w=>{const d=w.document;d.body.innerHTML=['Stornhad','Elentari','MagoMerDin'].map((n,i)=>`<button class="char-enter">${n}\n${i===1?'Warrior':'Mage'}\nLevel ${[95,80,68][i]}\nEnter</button>`).join('');
    if(recusa) d.addEventListener('click',e=>{const b=e.target.closest('.char-enter');if(b&&/Elentari/.test(b.textContent)&&!d.querySelector('#recusa'))d.body.insertAdjacentHTML('beforeend','<div id="recusa">This account already in the world</div>');},true);};
  { const w=mk({chars:CH,ls:{forcar:'Elentari',escolher:true}});telaChars(false)(w);
    await w.__uoAuto._entrar();
    t('B3 forcar Elentari: entra com ela e só então apaga o pedido', /entrando com Elentari/.test(LOG(w)) && J(w,'forcar')===null); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,ls:{forcar:'Elentari'}});telaChars(true)(w);
    await w.__uoAuto._entrar();
    t("B3 forcar Elentari recusado ('already in the world'): o pedido continua gravado", /entrando com Elentari/.test(LOG(w)) && J(w,'forcar')==='Elentari'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,ls:{forcar:'Elentari',forcarDesde:{nome:'Elentari',t:Date.now()-25*60e3}}});telaChars(false)(w);
    await w.__uoAuto._entrar();
    t('B3 forcar com mais de 20 min sem confirmar: desiste do pedido (não fica valendo para sempre)', /pedida há mais de 20 min sem confirmar a entrada: desisto/.test(LOG(w)) && J(w,'forcar')===null); w.__uoAuto.stop(); }

  /* ---------- B4) diálogo de tickets fora da hora do Dark Father ---------- */
  const dlg=(des)=>`<div class="gump-frame boss-tk">Gauntlet tickets: confirm<button data-boss-tickets-entrar ${des?'disabled':''}>Use tickets</button><button data-boss-tickets-fechar>Close</button></div>`;
  { const w=mk({chars:CH,hm:'16:02',corpo:entrar+dlg(true)});const u=w.__uoAuto;
    const r=await u._cuidarBoss();
    t('B4 16:02 diálogo de tickets com botão desligado: NÃO pula a janela (sem tentBoss 99 nem t.bossFim)', r===true && u._estadoBoss().tentBoss===0 && !L(w,'t.bossFim') && !/Dark Father: faltam tickets, pulando/.test(LOG(w)));
    t('B4 …registra o texto do diálogo 1x e fecha', /boss das 16h: diálogo de tickets com o botão desligado \(não é o Dark Father\)/.test(LOG(w)) && w.cliques.includes('Close'));
    relogio(w)(3000); await u._cuidarBoss(); t('B4 …na próxima tentativa não repete o registro', N(w,/diálogo de tickets com o botão desligado/g)===1); u.stop(); }
  { const w=mk({chars:CH,hm:'00:02',corpo:entrar+dlg(true),ls:{tickets:{Stornhad:{df:5,t:Date.now()}}}});const u=w.__uoAuto;
    await u._cuidarBoss(); t('B4 hora 0 (00:02, Dark Father) com o botão desligado: pula como antes (tentBoss 99)', u._estadoBoss().tentBoss===99 && /Dark Father: faltam tickets, pulando/.test(LOG(w))); u.stop(); }
  { const w=mk({chars:CH,hm:'16:02',corpo:entrar+dlg(false)});
    await w.__uoAuto._cuidarBoss(); t("B4 16:02 diálogo com botão ligado: confirma e o log não diz 'Dark Father'", w.cliques.includes('Use tickets') && /boss das 16h: confirmei o diálogo de entrada \(não é o Dark Father\)/.test(LOG(w)) && !/entrando no Dark Father/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- B5) energia ilegível ---------- */
  for (const [tx,v] of [['45m',45],['∞',1440],['Full',1440],['1d 2h',1560],['2h 05m',125],['10h 0min',600],['59s',1],['0 min',0],['abc',null]]) {
    const w=mk({energia:tx});t(`B5 energiaMin('${tx}') = ${v}`, w.__uoAuto._energiaMin()===v); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'15:57',energia:'??'});
    t("B5 energia ilegível ('??'): o personagem logado continua sendo o do boss (era ?? 0)", w.__uoAuto.bossAlvo()==='Stornhad'); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'15:57',energia:'3 min'});
    t('B5 energia lida 3 min: fora do boss (regra antiga mantida)', w.__uoAuto.bossAlvo()==='Elentari'); w.__uoAuto.stop(); }

  /* ---------- B6) zona de silêncio perto do boss ---------- */
  for (const [hm,v] of [['15:55',false],['15:56',true],['15:59:50',true],['16:00',true],['16:30',true],['16:57',true],['16:58',false],['17:30',false],['23:56',true],['00:10',true],['10:30',false]]) {
    const w=mk({hm});t(`B6 quietoBoss às ${hm} = ${v}`, w.__uoAuto._quietoBoss()===v); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:30',ls:{'t.bossFim':Date.now()-5*60e3}});t('B6 16:30 com o boss desta janela já terminado (t.bossFim): rotinas liberadas', w.__uoAuto._quietoBoss()===false); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:30',ls:{'t.bossFim':Date.now()-50*60e3}});t('B6 16:30 com t.bossFim de antes desta janela: continua quieto', w.__uoAuto._quietoBoss()===true); w.__uoAuto.stop(); }
  { const w=mk({hm:'15:57',cfg:{boss:false}});t('B6 cfg.boss false: nunca quieto', w.__uoAuto._quietoBoss()===false); w.__uoAuto.stop(); }
  { const w=mk({hm:'15:57',corpo:'<button class="chrome-suprimentos-botao" aria-expanded="true">Sup</button><div data-suprimento="garlic" data-qtd="0"></div>'+pesoInv(50,380)});
    const r=await w.__uoAuto._reabastecer('teste');
    t("B6 15:57: reabastecer não roda ('boss perto: reabastecer fica para depois do boss')", r===false && /boss perto: reabastecer fica para depois do boss/.test(LOG(w)) && !/reabastecendo/.test(LOG(w))); w.__uoAuto.stop(); }
  { const sem=semCom(code);
    t('B6 checagem única no começo de cada rotina longa (reabastecer, coleta, correio, diária, Prey, guilda, amigos)', ['reabastecer','coleta dos workers','correio','recompensa diária','Prey','leitura da guilda','lista de amigos'].every(r=>sem.includes(`quietoBoss() && logQuieto('${r}')`)));
    t('B6 tick: juntarMeus, guilda sozinho, coleta, guilda, Prey e suprimentos pulam com !quieto', (sem.match(/!quieto/g)||[]).length>=9); }

  /* ---------- B7) esperarVisivel perto do boss ---------- */
  const preChars=w=>{const d=w.document;d.body.innerHTML=['Stornhad','Elentari'].map((n,i)=>`<button class="char-enter">${n}\n${i?'Warrior':'Mage'}\nLevel ${i?80:95}\nEnter</button>`).join('');w.document.hasFocus=()=>false;};
  { const w=mk({chars:CH,hm:'10:30',ls:{esperarVisivel:Date.now()-60e3,'t.tentaEntrar':Date.now()-2*60e3}});preChars(w);
    await w.__uoAuto._entrar(); t('B7 10:30 janela escondida, tentou há 2 min: espera (até 30 min, como antes)', !/entrando com/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'15:52',ls:{esperarVisivel:Date.now()-60e3,'t.tentaEntrar':Date.now()-2*60e3}});preChars(w);
    await w.__uoAuto._entrar(); t('B7 15:52 (boss perto) janela escondida, tentou há 2 min: não segura mais que 60 s e entra', /entrando com/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({chars:CH,hm:'00:20',ls:{esperarVisivel:Date.now()-60e3,'t.tentaEntrar':Date.now()-30e3}});preChars(w);
    await w.__uoAuto._entrar(); t('B7 hora 0 (00:20, janela do boss) tentou há 30 s: ainda espera (60 s)', !/entrando com/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- B8) painel de virtudes x chat; Personagem; OK de morte ---------- */
  { const chat='<div class="gump-frame chat-gump"><div class="chat-log"><div class="chat-line">Virtues até a morte acabaram: Compassion, Spirituality</div></div></div>';
    const est={Compassion:false,Spirituality:true};const w=mk({corpo:chat+painelVirt(est)});ligarVirt(w,est,{Compassion:20000});
    const r=await w.__uoAuto._virt(false);
    t('B8 chat com "Virtues…" antes do painel: acha o painel certo (lidas) e ativa a Compassion', r.lidas===true && w.compradas.includes('Compassion') && r.ok.includes('Compassion') && !r.falha.Compassion && !r.falha.Spirituality); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="gump-frame chat-gump"><div class="chat-log"><div class="chat-line">VIRTUES</div></div></div>'});
    const r=await w.__uoAuto._virt(false); t('B8 só o chat na tela: "painel não abriu" (não lê o chat como painel)', Object.values(r.falha).every(x=>x==='painel não abriu') && r.lidas===false); w.__uoAuto.stop(); }
  t("B8 menu 'Character' ou 'Personagem'", /\^\(Character\|Personagem\)\/i\.test\(b\.innerText\.trim\(\)\)\)\?\.click\(\); await sleep\(500\); qa\('button\.chrome-icon'\)\.find\(b => \/Virtues\|Virtudes/.test(code));
  { const w=mk({corpo:'<div class="gump-frame item-dlg" role="dialog">Destroy Death Shroud? This cannot be undone. <button>OK</button></div>'});
    await w.__uoAuto._prompts(); t("B8 OK de um diálogo 'Destroy Death Shroud' NÃO é clicado (antes 'death' solto casava)", !w.cliques.includes('OK')); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="gump-frame"><div role="dialog">You died (Juka Mage). Back to town in 5s… <button>OK</button></div></div>'});
    await w.__uoAuto._prompts(); t("B8 janela de morte 'You died (Juka Mage)': OK clicado como antes", w.cliques.includes('OK') && /janela de morte fechada/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="gump-frame hunt-death-gump">YOU DIED. Your item was lost <button>OK</button></div>'});
    await w.__uoAuto._prompts(); t('B8 .hunt-death-gump: OK clicado', w.cliques.includes('OK')); w.__uoAuto.stop(); }

  /* ---------- B9) validade dos tickets do Dark Father; atributo vazio ---------- */
  { const w=mk({ls:{tickets:{A:{df:5,t:Date.now()-21*36e5},B:{df:5,t:Date.now()-36e5},C:{df:3,t:Date.now()-30*36e5},D:{df:5},E:{df:null,t:Date.now()}}}});const u=w.__uoAuto;
    t('B9 5/5 lido há 21 h = desconhecido (null)', u._ticketsDF('A')===null);
    t('B9 5/5 lido há 1 h = 5', u._ticketsDF('B')===5);
    t('B9 3/5 antigo continua 3 (só o 5/5 vence)', u._ticketsDF('C')===3);
    t('B9 sem hora de leitura (t): valor mantido', u._ticketsDF('D')===5);
    t('B9 df null não vira 0', u._ticketsDF('E')===null); u.stop(); }
  { const w=mk({chars:CH,hm:'23:57',ls:{tickets:{Stornhad:{df:5,t:Date.now()-22*36e5},Elentari:{df:5,t:Date.now()-36e5}}}});
    t('B9 23:57 (DF): Stornhad 5/5 velho fica de fora; vai Elentari 5/5 recente', w.__uoAuto.bossAlvo()==='Elentari'); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="boss-gauntlet-ticket" data-boss-df-tickets="">?</div>',ls:{tickets:{Stornhad:{df:4,t:1}}}});
    w.__uoAuto._lerTickets(); t('B9 data-boss-df-tickets="" não grava df 0', J(w,'tickets',{}).Stornhad.df===4 && !/tickets do Dark Father de Stornhad: 0\/5/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- G1/D1) trava própria do sairDoGrupo e saídas que faltavam ---------- */
  const gu=(lider='Rion',nome='Stornhad')=>({grupoUsuario:{lider,nome,t:Date.now()}});
  { const w=mk({corpo:party('[ATR] Rion','Stornhad'),ls:gu('Rion')});const u=w.__uoAuto;
    const r=await u._sairDoGrupo('rendimento baixo');
    t("G1 grupo escolhido por você ('[ATR] Rion' na janela, 'Rion' gravado): sairDoGrupo('rendimento baixo') fica", r===false && !w.cliques.includes('Leave') && /mantenho o grupo escolhido por você \(rendimento baixo\)/.test(LOG(w)));
    await u._sairDoGrupo('perda de XP'); t('G1 …log no máx. 1x/10 min', N(w,/mantenho o grupo escolhido por você/g)===1);
    await u._sairDoGrupo('usuario'); t("G1 …motivo 'usuario' (pedido seu) sai", w.cliques.includes('Leave')); u.stop(); }
  { const w=mk({corpo:party('Rion','Stornhad')});await w.__uoAuto._sairDoGrupo('rendimento baixo');
    t('G1 grupo que não é seu: sai como antes', w.cliques.includes('Leave')); w.__uoAuto.stop(); }
  { const w=mk({corpo:party('Rion','Stornhad'),ls:gu('Rion')});const u=w.__uoAuto;
    u._processarMorte('Stornhad','Troll');u._processarMorte('Stornhad','Troll');
    t('G1 (parte2 C1) 2 mortes em 10 min no grupo escolhido por você: grupoUsuario NÃO é apagado, Rion não vira líder ruim', !!J(w,'grupoUsuario') && !(J(w,'liderRuim',{})||{}).Rion && !/saindo e ignorando Rion/.test(LOG(w)) && J(w,'pausaSair.Stornhad')===false); u.stop(); }
  { const w=mk({corpo:party('Kxx','Stornhad')});const u=w.__uoAuto;
    u._processarMorte('Stornhad','Troll');u._processarMorte('Stornhad','Troll');
    t('G1 …grupo de estranho: sai e ignora como antes', (J(w,'liderRuim',{})||{}).Kxx>Date.now() && /2 mortes em 10 min no grupo de Kxx: saindo/.test(LOG(w))); u.stop(); }
  { const conv='<div class="gump-frame party-ask">Kxx invites you to join the party <button>Accept</button></div>';
    const w=mk({corpo:party('Rion','Stornhad')+conv,ls:gu('Rion')});await w.__uoAuto._prompts();
    t('G1 (parte2 C3) convite com o grupo escolhido por você: não aceita', !w.cliques.includes('Accept') && /convite de grupo ignorado: mantenho o grupo escolhido por você/.test(LOG(w))); w.__uoAuto.stop();
    const w2=mk({corpo:party('Rion','Stornhad')+conv});await w2.__uoAuto._prompts();
    t('G1 …sem grupo seu: aceita como antes', w2.cliques.includes('Accept')); w2.__uoAuto.stop(); }
  { const sem=semCom(code);
    t('G1 (parte4 C1) juntarAmigos não age com grupo/caçada sua', /cfg\.juntarAmigos !== false && cacando\(\) && !noBoss && !janelaBoss\(\) && !pertoDoBoss && !grupoDoUsuario\(\) && !cacaSoloDoUsuario\(nome\)/.test(sem));
    t('G1 (parte4 C2) juntarMeus e guilda sozinho não largam caçada solo sua', /cfg\.juntarMeus && cacando\(\) && !quieto && !temMeuNoGrupo\(\) && !grupoDoUsuario\(\) && !cacaSoloDoUsuario\(nome\)/.test(sem) && /cfg\.guildaPrioridade && cacando\(\) && !quieto && tamanhoGrupo\(\) <= 1 && !cacaSoloDoUsuario\(nome\) && !grupoDoUsuario\(\)/.test(sem));
    t('G1 (parte4 C3) missão (focarMissoes) não age com grupo/caçada sua', /cfg\.focarMissoes && !cfg\.cacaFixa && cacando\(\) && !quieto && !grupoProtegido\(\)/.test(sem));
    t('G1 (parte2 C2) falta de equipamento não sai do grupo seu', /if \(emGrupo\(\) && !grupoDoUsuario\(\)\) await sairDoGrupo\('falta de equipamento'\)/.test(sem));
    t('G1 todo chamador de sairDoGrupo passa um motivo', !/sairDoGrupo\(\)/.test(sem.replace(/const sairDoGrupo = async \(motivo = ''\) =>/,''))); }
  { const tela='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button></div>';
    const w=mk({corpo:tela+party('[ATR] Rion','Stornhad'),ls:gu('Rion')});const u=w.__uoAuto;
    u._ocioso(Date.now()-16*60e3);await u._cuidarCaca();
    t('D1 grupo escolhido por você parado há 16 min: não sai; ALERTA "grupo escolhido parado há 16 min (mantenho)"', !w.cliques.includes('Leave') && /ALERTA: grupo escolhido parado há 16 min \(mantenho\)/.test(LOG(w)));
    u._ocioso(Date.now()-40*60e3);await u._cuidarCaca(); t('D1 …ALERTA no máx. 1x/30 min e continua sem sair', N(w,/grupo escolhido parado há/g)===1 && !w.cliques.includes('Leave')); u.stop(); }
  { const tela='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button></div>';
    const w=mk({corpo:tela+party('Kxx','Stornhad')});w.__uoAuto._ocioso(Date.now()-6*60e3);await w.__uoAuto._cuidarCaca();
    t('D1 …grupo de estranho parado 6 min: sai como antes', w.cliques.includes('Leave') && /grupo parado há 5 min, saindo \(Kxx ignorado por 1 h\)/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- G2) semTag dos dois lados ---------- */
  { const w=mk({corpo:card('Rion'),ls:{grupoUsuario:{lider:'[ATR] Rion',nome:'Stornhad',t:Date.now()},herdarGrupo:{lider:'[ATR] Rion',usuario:true,t:Date.now()}}});
    const i=w.__uoAuto._infoCard(w.document.querySelector('.hunt-lfg-card'));
    t("G2 card 'Rion' x gravado '[ATR] Rion': usuario e herdado reconhecidos", i.usuario===true && i.herdado===true); w.__uoAuto.stop(); }
  { const w=mk({corpo:party('[ATR] Rion ','Stornhad'),ls:{herdarGrupo:{lider:'Rion',usuario:true,t:Date.now()}}});
    t("G2 herança gravada 'Rion' x janela '[ATR] Rion': caçada sua (cacaSoloDoUsuario) e sairDoGrupo fica", (await w.__uoAuto._sairDoGrupo('reavaliação'))===false && !w.cliques.includes('Leave')); w.__uoAuto.stop(); }
  { const w=mk({corpo:party('[ATR] Rion','Stornhad'),ls:{ultimoGrupo:{lider:'Rion',nome:'Stornhad',t:Date.now()}}});
    w.__uoAuto._detectarEscolha(); t("G2 pedido do script 'Rion' x janela '[ATR] Rion': não vira 'escolhido por você'", !J(w,'grupoUsuario')); w.__uoAuto.stop(); }
  t('G2 reavaliarGrupo compara com semTag e procura o card sem a tag', /acharCard\(ld\) \|\| \(semTag\(ld\) !== ld \? await acharCard\(semTag\(ld\)\) : null\)/.test(code) && /semTag\(g\.lider\) !== semTag\(ld\)/.test(code));

  /* ---------- G3) grupo que matou o personagem / pedidos do script não viram 'escolhido por você' ---------- */
  { const w=mk({corpo:party('Kxx','Stornhad')});const u=w.__uoAuto;
    u._processarMorte('Stornhad','Troll');u._processarMorte('Stornhad','Troll');
    u._detectarEscolha();
    t('G3 2 mortes no grupo de Kxx: no ciclo seguinte o grupo NÃO vira escolhido por você', !J(w,'grupoUsuario') && J(w,'ultimoGrupo').lider==='Kxx' && J(w,'ultimoGrupo').sair===true);
    S(w,'mortes.recente',Date.now()-20*60e3);S(w,'pausa.Stornhad',0);
    w.document.querySelector('.party-gump').outerHTML=party('Outro','Stornhad');
    u._detectarEscolha(); t('G3 …controle: 20 min depois, entrar à mão no grupo de outro líder (sem pedido do script) vira escolha sua', !!J(w,'grupoUsuario') && J(w,'grupoUsuario').lider==='Outro'); u.stop(); }
  t('G3 caminhos da missão, guilda sozinho e juntarMeus gravam pedidos/ultimoGrupo', (semCom(code).match(/pedidos\.set\((liderMissoes\(\)|outro\.lider|alvo\.lider), Date\.now\(\)\)/g)||[]).length>=4);

  /* ---------- G4) proprioAberto gravado; morte em caçada própria com 2+ pessoas conta como própria ---------- */
  { const fT={card:'troll',criaturas:[{nome:'Troll',rec:60,dif:'trivial',papel:'comum',xp:900}]};
    const tela='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><div class="hunt-card" data-monstro="troll">Troll</div><button class="hunt-nivel" data-nivel="trivial">T</button><button class="hunt-nivel" data-nivel="facil">F</button><button class="hunt-start">Start</button></div>';
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:tela,cfg:{fichaJogo:false},pre:x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:{Troll:fT}}))});const u=w.__uoAuto;
    const r=await u._abrirProprio(80);
    t('G4 abrir caçada própria grava proprioAberto.<nome> (estava dentro de um comentário)', r===true && +L(w,'proprioAberto.Elentari')>Date.now()-10e3);
    w.document.body.insertAdjacentHTML('beforeend',party('Elentari','Fulano'));
    u._processarMorte('Elentari','Troll'); const v2=J(w,'mortes.v2',[]);
    t('G4 morte na caçada própria com 2 pessoas: registrada como própria (R3/disjuntor v7.3)', v2.length && v2[v2.length-1].propria===true && v2[v2.length-1].tamGrupo===2); u.stop(); }

  /* ---------- S1) mago não compra bandagem ---------- */
  for (const [cl,v] of [['Mago',false],['mage',false],['Mage/Healer',false],['MAGE',false],['warrior',true],['ranger',true]]) {
    const w=mk({classe:cl,chars:[{nome:'Stornhad',nivel:95,classe:cl.toLowerCase()}]});t(`S1 classe '${cl}': usaBandagem ${v}`, w.__uoAuto._usaBandagem()===v); w.__uoAuto.stop(); }
  { const w=mk({classe:'',chars:[{nome:'Stornhad',nivel:95,classe:''}]});t('S1 classe desconhecida: não usa/compra bandagem', w.__uoAuto._usaBandagem()===false); w.__uoAuto.stop(); }
  { const w=mk({classe:'Mago',corpo:pesoInv(50,380),ls:{'consumo.Stornhad':{taxa:{bandage:60,garlic:20},uso:{},pico:{}}}});
    const l=w.__uoAuto._compras({bandage:{qtd:2},garlic:{qtd:10}});
    t("S1 mago ('Mago') com consumo medido de bandagem: a lista de compras não tem bandagem (só o reagente)", !l.some(x=>x.k==='bandage') && l.some(x=>x.k==='garlic')); w.__uoAuto.stop(); }
  { const w=mk({classe:'warrior',chars:[{nome:'Stornhad',nivel:95,classe:'warrior'}],corpo:pesoInv(50,380),ls:{'consumo.Stornhad':{taxa:{bandage:60},uso:{},pico:{}}}});
    t('S1 guerreiro: continua comprando bandagem', w.__uoAuto._compras({bandage:{qtd:2}}).some(x=>x.k==='bandage')); w.__uoAuto.stop(); }

  /* ---------- S2) teleporte de volta ao grupo com as travas ---------- */
  const tpUi='<button class="party-tp-lider">TP</button><button>Teleport</button>';
  { const w=mk({hm:'10:30',corpo:party('Rion','Stornhad')+tpUi});const u=w.__uoAuto;
    t('S2 10:30 sem trava: podeTeleportar ok', u._podeTeleportar().ok===true);
    await u._voltarAoGrupo('teste'); t("S2 …voltarAoGrupo clica em Teleport ('voltando ao grupo') e confere pelo data-party-onde", w.cliques.includes('Teleport') && /voltando ao grupo/.test(LOG(w)) && /teleporte não confirmado/.test(LOG(w))); u.stop(); }
  { const w=mk({hm:'15:58',corpo:party('Rion','Stornhad')+tpUi});const u=w.__uoAuto;
    t("S2 15:58: não teleporta (motivo 'boss perto')", u._podeTeleportar().motivo==='boss perto' && (await u._voltarAoGrupo('reabastecimento'))===false && !w.cliques.includes('Teleport')); u.stop(); }
  { const w=mk({hm:'00:01',corpo:party('Rion','Stornhad')+tpUi});t('S2 hora 0 (00:01): boss perto', w.__uoAuto._podeTeleportar().ok===false); w.__uoAuto.stop(); }
  { const tb='<div class="gump-frame"><div class="gump-frame-title">Test build</div><button>Restart session</button><button>Teleport</button></div>';
    const w=mk({corpo:party('Rion','Stornhad')+'<button class="party-tp-lider">TP</button>'+tb});const u=w.__uoAuto;
    t("S2 janela Test build aberta: não teleporta (motivo) e nada é clicado nela", u._podeTeleportar().motivo==='janela Test build aberta' && (await u._voltarAoGrupo('teste'))===false && !w.cliques.includes('Teleport') && !w.cliques.includes('Restart session')); u.stop(); }
  { const w=mk({corpo:party('Rion','Stornhad')+tpUi,ls:{'virtPend.Stornhad':{lista:['Compassion'],desde:Date.now()},'t.ultimaMorte.Stornhad':Date.now()-4*60e3}});
    t('S2 virtudes pendentes depois da morte: não teleporta', /virtudes pendentes/.test(w.__uoAuto._podeTeleportar().motivo||'')); w.__uoAuto.stop(); }
  t('S2 os 3 pontos (reabastecer, reavaliação, coleta) usam voltarAoGrupo; nenhum btnTxt(Teleport) cru fora do tratarPrompts', (semCom(code).match(/await voltarAoGrupo\('/g)||[]).length===3 && (semCom(code).match(/btnTxt\(\/\^\(Teleport\|Teleportar\)\$\/\)\?\.click\(\)/g)||[]).length===0);

  /* ---------- S3) suprimentos ilegíveis, saldo/preço, Buy, aba de reparo ---------- */
  { const w=mk({corpo:pesoInv(50,380)+loja()});
    const r=await w.__uoAuto._reabastecer('teste');
    t("S3 sem o botão de suprimentos: não compra nada e registra", r===false && !w.cliques.some(x=>/^Buy/.test(x)) && /não consegui ler os suprimentos \(botão de suprimentos não encontrado\): não compro nada/.test(LOG(w)));
    await w.__uoAuto._reabastecer('teste'); t('S3 …registro no máx. 1x/h', N(w,/não consegui ler os suprimentos/g)===1); w.__uoAuto.stop(); }
  { const w=mk({corpo:pesoInv(50,380)+'<button class="chrome-suprimentos-botao" aria-expanded="true">Sup</button>'+loja()});
    t("S3 painel de suprimentos vazio: não compra", await w.__uoAuto._reabastecer('teste')===false && /painel vazio/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Sell')});const r=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t("S3 botão de ação 'Sell': não clica (nunca vender)", r===false && !w.cliques.includes('Sell') && /não 'Buy\/Comprar': não clico/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Buy')});const r=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t("S3 botão 'Buy': compra", r===true && w.cliques.includes('Buy') && /comprou \d+ garlic/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Buy','')});const r=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t('S3 saldo ilegível e sem ouro no topo: não compra', r===false && !w.cliques.includes('Buy') && /saldo de ouro ilegível/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="chrome-id-moeda">40000</div>'+loja('Buy','')});const r=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t('S3 saldo da loja ilegível: usa o ouro do topo e compra', r===true && w.cliques.includes('Buy')); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Buy','50000','5 / un')});const r=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t("S3 preço ilegível ('5 / un'): não compra", r===false && !w.cliques.includes('Buy') && /preço ilegível/.test(LOG(w))); w.__uoAuto.stop(); }
  { const shop='<div data-npc="farmbuy"></div><div data-npc="tailor"></div><div data-npc="carpenter"></div><div class="gump-frame city-shop-gump"><button>Buy</button><button>Repair all (6) · 1,240 gp</button></div>';
    const w=mk({corpo:shop});await w.__uoAuto._reparar(false,false);
    t("S3 aba de reparo nunca é o 'Repair all' (sem a aba: não clica nele)", !w.cliques.some(x=>/^Repair all/.test(x)) && /sem aba de reparo/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- S4) reserva das virtudes nas compras ---------- */
  { const w=mk({corpo:loja('Buy','20000'),ls:{'virtPend.Stornhad':{lista:['Compassion'],desde:Date.now()}}});
    const r=await w.__uoAuto._comprar('alchemist','heal',100,false);
    t('S4 Compassion pendente, 20.000 gp (< reserva 30.000): item não essencial não compra', r==='reserva' && !w.cliques.includes('Buy') && /guardo o ouro das virtudes/.test(LOG(w)));
    const r2=await w.__uoAuto._comprar('reagents','garlic',100,true);
    t('S4 …item essencial (reagente) compra (até o ouroMinimo)', r2===true && w.cliques.includes('Buy')); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Buy','32000'),ls:{'virtPend.Stornhad':{lista:['Compassion'],desde:Date.now()}}});
    await w.__uoAuto._comprar('alchemist','heal',1000,false);
    const nq=+((LOG(w).match(/comprou (\d+) heal/)||[])[1]||0); t('S4 32.000 gp com proteção pendente: compra só o que passa da reserva (até 400 a 5 gp)', nq>0 && nq<=400); w.__uoAuto.stop(); }
  { const w=mk({corpo:loja('Buy','20000')});const r=await w.__uoAuto._comprar('alchemist','heal',100,false);
    t('S4 sem virtude pendente: compra normal (piso ouroMinimo)', r===true && w.cliques.includes('Buy')); w.__uoAuto.stop(); }

  /* ---------- D2) veto fixo vale mesmo em modo observação ---------- */
  { const f=(n,rec)=>({card:n,criaturas:[{nome:n[0].toUpperCase()+n.slice(1),rec,dif:'trivial',papel:'comum',xp:900}]});
    const dados={drake:f('drake',70),gargoyle:f('gargoyle',70),wyvern:f('wyvern',70),lich:f('lich',70),terathan:f('terathan',60),troll:f('troll',55)};
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',cfg:{fichaJogo:false},pre:x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados}))});const u=w.__uoAuto;
    t('D2 modo observação (padrão): melhorCaca pula drake/gargoyle/wyvern/lich e escolhe Terathan', u.cfg.modoObservacao===true && u._melhorCaca(80).fam==='terathan');
    t('D2 vetoFixo: drake (dragoes), gargoyle, lich (lancadores); Terathan e Troll livres', u._vetoFixo('drake','drake','facil').grupo==='dragoes' && u._vetoFixo('gargoyle','gargoyle','facil').grupo==='gargoyles' && u._vetoFixo('lich','lich','facil').grupo==='lancadores' && u._vetoFixo('terathan','terathan','facil')===null && u._vetoFixo('troll','troll','facil')===null);
    t('D2 R3 (aprendido por morte) continua em observação: Terathan com veto aprendido ainda é escolhida', (S(w,'vetoFam.Elentari',{terathan:Date.now()+36e5}),u._melhorCaca(80).fam==='terathan'));
    u.set({vetoCacadaPropria:{ativo:false}}); t('D2 vetoCacadaPropria.ativo = false desliga (decisão explícita sua)', ['drake','gargoyle','wyvern','lich'].includes(u._melhorCaca(80).fam)); u.stop(); }
  { const fD={card:'drake',criaturas:[{nome:'Drake',rec:70,dif:'trivial',papel:'comum',xp:900}]},fT={card:'troll',criaturas:[{nome:'Troll',rec:60,dif:'trivial',papel:'comum',xp:500}]};
    const tela='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><div class="hunt-card" data-monstro="troll">Troll</div><button class="hunt-nivel" data-nivel="trivial">T</button><p>Troll ×1 Wyvern ×2</p><button data-passo-trocar="1">Voltar</button><button class="hunt-start">Start</button></div>';
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:tela,cfg:{fichaJogo:false},pre:x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:{Drake:fD,Troll:fT}}))});
    const r=await w.__uoAuto._abrirProprio(80);
    t('D2 confirmação do spawn (modo observação): Wyvern nascendo na janela = não abre, marca a caçada (vetoSpawn) e não clica em Start', r===false && !w.cliques.includes('Start') && w.cliques.includes('Voltar') && (J(w,'vetoSpawn.Elentari',{})||{}).troll?.grupo==='dragoes');
    t('D2 …sem nenhuma caçada própria permitida em modo observação: não passa a vez nem diz "não caça sozinho"', /nenhuma caçada própria permitida para Elentari/.test(LOG(w)) && !/não caça sozinho/.test(LOG(w))); w.__uoAuto.stop(); }
  { const sem=semCom(code);t('D2 grupo de terceiros não usa o veto fixo (escolherGrupo/infoCard sem vetoFixo)', (()=>{const i=sem.indexOf('const escolherGrupo = '),j=sem.indexOf('const bonusXP');return i>0&&j>i&&!/vetoFixo/.test(sem.slice(i,j));})()); }

  /* ---------- H1) configuração corrompida; mapa de timers do worker ---------- */
  { const w=mk({cfg:'{"boss":true,"margem'});const u=w.__uoAuto;
    t('H1 cfg corrompida: o script carrega com os padrões e registra ALERTA', +u.version>=8.4 && u.cfg.boss===true && u.cfg.modoObservacao===true && /ALERTA: configuração salva corrompida/.test(LOG(w)) && L(w,'cfg.corrompida')==='{"boss":true,"margem'); u.stop(); }
  t('H1 worker apaga o timer que disparou e o cancelado', /setTimeout\(\(\)=>\{delete t\[d\.i\];postMessage\(d\.i\)\},d\.ms\)/.test(code) && /clearInterval\(t\[d\.i\]\);delete t\[d\.i\];/.test(code));

  /* ---------- H2) código morto removido ---------- */
  { const sem=semCom(code);t('H2 checarMorte e cfg.ajusteMorte/cfg.ultimaMorte/cfg.ultimoDecaimento removidos (nada dependia)', !/checarMorte|cfg\.ajusteMorte|cfg\.ultimaMorte|cfg\.ultimoDecaimento|mortesVistas/.test(sem) && /const ajusteChar = /.test(sem)); }

  /* ---------- H3) selo de dono renovado dentro de esperas longas ---------- */
  { const w=mk({chars:CH,hm:'16:02',corpo:entrar,semDono:true});const u=w.__uoAuto;let idDono=null;
    w.document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-boss-entrar]')){const d=J(w,'dono');idDono=d&&d.id;S(w,'dono',{id:idDono,t:Date.now()-19e3});}},true);
    await u.tick(); const d=J(w,'dono');
    t('H3 o ciclo dorme depois do clique: o selo (t) é renovado dentro da espera (antes só no começo do ciclo)', !!idDono && d && d.id===idDono && Date.now()-d.t<5e3); u.stop(); }
  { const w=mk({hm:'10:30'});const u=w.__uoAuto;S(w,'dono',{id:'outra',t:Date.now()-10e3});
    await u._cuidarBoss(); t('H3 aba que não é a dona nunca grava o selo', J(w,'dono').id==='outra'); u.stop(); }

  /* ---------- regras fixas no código novo ---------- */
  { const blocos=[...code.matchAll(/\/\* v8\.4[\s\S]*?\*\//g)].length;t('comentários /* v8.4: … */ nas mudanças', blocos>=25);
    const novas=code.split('\n').filter(l=>/v8\.4/.test(l)).map(semCom).join('\n');
    t('linhas novas sem venda, descarte, banco, pontos ou Test build clicado', !/Mark as spare|Sell on|Destroy\b.*click|banco\(|addStat|skillPoint|Restart session'\)\?\.click|Stop test'\)\?\.click/i.test(novas)); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
