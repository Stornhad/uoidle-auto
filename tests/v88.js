// v8.8 (SPEC-v8.8.md): R-v88-1 VIP não sai da caçada para comprar; -2 aviso e saída com item zerado há mais de 10 min; -3 auditoria (coleta).
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API87=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v87.json'),'utf8'));
const API88=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v88.json'),'utf8'));
const API90=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8')); // v9.0: versões seguintes podem ADICIONAR chaves
/* mesmo harness da tests/v87.js (hm = hora BRT simulada; semDono = o tick desta aba age) */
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
const MIN=60e3;
const fam={card:'terathandrone',criaturas:[{nome:'Terathan Drone',rec:40,dif:'trivial',papel:'comum',xp:900}]};
const best=x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:{TERATHANS:fam,...Object.fromEntries([...Array(10)].map((_,i)=>['F'+i,{card:null,criaturas:[]}]))}}));
const REAGS=['blackPearl','mandrakeRoot','sulfurousAsh','bloodMoss','nightshade','spidersSilk','garlic','ginseng'];
const cheio=(o={})=>({...Object.fromEntries(REAGS.map(k=>[k,900])),...o});
const sups=o=>Object.entries(o).map(([k,v])=>`<div data-suprimento="${k}" data-qtd="${v}"></div>`).join('');
const party=(...ns)=>`<div class="gump-frame party-gump">Party<button class="party-sair">Leave</button>${ns.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const caca='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-stop">Stop</button></div>';
const lojas=`<div data-npc="reagents"></div><div data-npc="carpenter"></div><div data-npc="alchemist"></div><div class="gump-frame city-shop-gump"><div class="city-shop-saldo">500000</div>${['bandage','arrow','bolt','heal',...REAGS.map(k=>k.toLowerCase().replace(/root$/,''))].map(i=>`<div data-loja-item="${i}">${i}</div>`).join('')}<div class="city-shop-detail">Item 5 each<button data-loja-passo="zerar">0</button><button data-loja-passo="1000">+1000</button><button data-loja-passo="100">+100</button><button data-loja-passo="10">+10</button><button class="city-shop-action">Buy</button></div></div>`;
const MAGO={nome:'Stornhad',nivel:95,classe:'mage'},GUER={nome:'Elentari',nivel:97,classe:'warrior'},ARQ={nome:'MinamotonoTame',nivel:60,classe:'ranger'};
const calmo={manterVirtudes:false,checarEquipamento:false,reparar:false,reavaliarGrupo:false,trocarPersonagem:false,sentinelas:false,prey:false,diaria:false,resgatarCorreio:false};
/* cena: personagem no grupo do Rion; vip = selo VIP; cacando = dentro da caçada; sup = suprimentos. O clique em Stop encerra a caçada. As rotinas periódicas ficam adiadas (relógios no futuro). */
const cena=({c=MAGO,vip=true,cacando=true,sup=cheio(),cfg={},ls={},hm='10:30',corpo='',...o}={})=>{const F=Date.now()+1e10;
  const rot=Object.fromEntries(['t.workersCheck','t.coleta','t.correio','t.mortesLog','t.juntarMeus','t.juntar','t.juntarAmigos','t.diaria.'+c.nome,'t.guilda.'+c.nome,'t.prey.'+c.nome,'t.reparoAgendado.'+c.nome,'t.rendBaixo.'+c.nome].map(k=>[k,F]));
  const w=mk({...c,hm,semDono:true,pre:best,cfg:{...calmo,...cfg},ls:{...rot,...ls},...o,
    corpo:`${vip?'<span class="chrome-vip-selo-vip">VIP</span>':''}${cacando?caca:''}${party('Rion',c.nome)}<div class="inventory-gump">Backpack 50/900</div><button class="chrome-suprimentos-botao" aria-expanded="true">Sup</button><div id="sup">${sups(sup)}</div>${lojas}${corpo}`});
  const d=w.document;d.addEventListener('click',e=>{if(e.target.closest('.hunt-stop'))d.querySelector('.hunt-gump')?.remove();});
  w.av=relogio(w);w.sup=x=>{d.querySelector('#sup').innerHTML=sups(x);};w.saiu=()=>w.cliques.includes('Stop');w.comprou=()=>w.cliques.includes('Buy');
  w.ciclo=async(n=1,passo=61e3)=>{for(let i=0;i<n;i++){w.av(passo);await w.__uoAuto.tick();}};return w;};
const AV=/VIP: .* acabando em /g;const usoB={'consumo.Elentari':{ult:null,taxa:{bandage:100},uso:{bandage:Date.now()},pico:{bandage:100}}};

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.8+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.8;})());
  t('CHANGELOG com o bloco v8.8', /^## v8\.8 \(22\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk(),ks=Object.keys(w.__uoAuto);t('API da v8.7 intacta e igual a tests/api-v88.json', API87.every(k=>ks.includes(k)) && API88.every(k=>ks.includes(k)) && ks.every(k=>API90.includes(k)));
    t('chave nova ligada por padrão', w.__uoAuto.cfg.vipNaoSaiParaReabastecer===true); w.__uoAuto.stop(); }

  /* ---------- 1) VIP não sai da caçada para comprar ---------- */
  { const w=cena({c:GUER,sup:{bandage:4},ls:usoB});await w.ciclo(5);
    t('1/2 VIP caçando com bandagem baixa: não sai, não compra, avisa 1x', !w.saiu() && !w.comprou() && N(w,AV)===1 && /VIP: bandagem acabando em Elentari \(4\); o reabastecimento do jogo não repôs\. Confira Hunting bot > VIP auto restock/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=cena({c:GUER,cacando:false,sup:{bandage:4},ls:usoB});await w.ciclo();t('1 VIP fora da caçada: compra, sem aviso', w.comprou() && N(w,AV)===0 && /reabastecendo \(item essencial acabando: bandage 4/.test(LOG(w))); w.__uoAuto.stop(); }
  for(const [q,o] of [['sem VIP',{vip:false}],['vipNaoSaiParaReabastecer: false',{cfg:{vipNaoSaiParaReabastecer:false}}]]){
    const w=cena({c:GUER,sup:{bandage:4},ls:usoB,...o});await w.ciclo();t(`1 ${q}: igual à v8.7 (bandagem: sai no 1º ciclo e compra)`, w.saiu() && w.comprou() && N(w,/VIP: /g)===0 && /reabastecendo \(item essencial acabando: bandage 4/.test(LOG(w))); w.__uoAuto.stop();
    const x=cena({sup:cheio({garlic:0}),...o});await x.ciclo();t(`1 ${q}: igual à v8.7 (reagente: piso, marca pisoGat)`, x.saiu() && x.comprou() && N(x,/VIP: /g)===0 && /reabastecendo \(piso de reagente: Garlic 0 < 100\)/.test(LOG(x)) && !!J(x,'pisoGat.Stornhad',{}).garlic); x.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:50})});await w.ciclo();const p=J(w,'pisoGat.Stornhad',{}).garlic;w.document.querySelector('.hunt-gump').remove();await w.ciclo();
    t('1 VIP: o piso visto caçando não gasta a marca pisoGat; ao parar de caçar compra no ciclo seguinte', !p && !w.saiu() && w.comprou()); w.__uoAuto.stop(); }
  { const w=cena({c:GUER,sup:{bandage:4},ls:usoB});w.r=await w.__uoAuto._reabastecer('depois do boss');t('1 depois do boss, VIP ainda caçando: não sai', w.r===false && !w.saiu()); w.__uoAuto.stop();
    const x=cena({c:GUER,cacando:false,sup:{bandage:4},ls:usoB});x.r=await x.__uoAuto._reabastecer('depois do boss');t('1 depois do boss, VIP na cidade: compra', x.r===true && x.comprou()); x.__uoAuto.stop(); }
  { const w=cena({c:GUER,sup:{bandage:4},ls:usoB,energia:'0 min',cfg:{trocarPersonagem:true},chars:[GUER,MAGO]});await w.__uoAuto._trocar();
    t('1 troca de personagem no VIP caçando: compra', w.saiu() && w.comprou() && /reabastecendo \(antes de trocar de personagem\)/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- 2) aviso e item zerado ---------- */
  { const w=cena({sup:cheio({garlic:0})});await w.ciclo(10);const a=w.saiu();await w.ciclo(2);
    t('2 mago com reagente zerado: há menos de 10 min não sai; há mais de 10 min sai e compra', !a && w.saiu() && w.comprou() && N(w,/VIP: Garlic zerado por 10 min; saio para comprar/g)===1 && N(w,AV)===1); w.__uoAuto.stop(); }
  { const w=cena({c:ARQ,sup:{arrow:0,bandage:200},ls:{'arma.MinamotonoTame':'Composite Bow'}});await w.ciclo(12);t('2 arqueiro sem munição: sai depois de 10 min', w.saiu() && /VIP: flecha zerado por 10 min/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=cena({c:GUER,sup:{bandage:0},ls:usoB});await w.ciclo(12);t('2 guerreira sem bandagem: sai depois de 10 min', w.saiu() && w.comprou() && /VIP: bandagem zerado por 10 min/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=cena({c:GUER,sup:{arrow:0,bandage:300},ls:{...usoB,'arma.Elentari':'Double Axe'}});await w.ciclo(12);t('2 guerreira de machado com 0 flechas: nem aviso nem saída', !w.saiu() && N(w,AV)===0); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:5})});await w.ciclo(15);t('2 abaixo do piso mas não zerado: nunca sai', !w.saiu() && N(w,AV)===1); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:0})});await w.ciclo(8);w.sup(cheio());await w.ciclo();w.sup(cheio({garlic:0}));await w.ciclo(8);t('2 o jogo repôs no meio: a contagem recomeça', !w.saiu()); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:0})});await w.ciclo(8);await w.ciclo(1,30*MIN);const a=w.saiu();await w.ciclo(8);t('2 mais de 5 min sem leitura: a contagem recomeça', !a && !w.saiu()); w.__uoAuto.stop(); }
  { const w=cena({sup:{}});await w.ciclo(15);t('2 painel de suprimentos vazio nunca vale como zerado', !w.saiu() && N(w,AV)===0); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({healPotion:0}),ls:{'consumo.Stornhad':{ult:null,taxa:{healPotion:20}}}});await w.ciclo(15);t('2 poção de cura zerada: avisa e não sai', !w.saiu() && N(w,/VIP: poção de cura acabando em Stornhad \(0\)/g)===1); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:0}),cfg:{restockDoJogo:true}});await w.ciclo(12);t('2 restockDoJogo: true: avisa e, zerado por 10 min, também sai e compra', N(w,AV)===1 && w.saiu() && w.comprou()); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:0}),cfg:{reabastecer:false}});await w.ciclo(12);t('2 reabastecer: false: nada', !w.saiu() && N(w,AV)===0); w.__uoAuto.stop(); }
  { const w=cena({c:GUER,sup:{bandage:4},ls:usoB});await w.ciclo(29);const a=N(w,AV);await w.ciclo(2);const b=N(w,AV);await w.ciclo(31);
    t('2 aviso 1x/30 min por item; ALERTA (webhook) 1x/h', a===1 && b===2 && N(w,AV)===3 && N(w,/ALERTA: VIP: /g)===2 && !w.saiu()); w.__uoAuto.stop(); }
  { const w=cena({sup:cheio({garlic:9,ginseng:9})});await w.ciclo();t('2 dois itens: um aviso para cada, um só ALERTA', N(w,AV)===2 && N(w,/ALERTA: VIP: /g)===1);
    w.__uoAuto.stop(); const x=cena({sup:cheio({garlic:9}),ls:{'t.vipSupExterno':Date.now(),'vipSup.Elentari':{visto:Date.now(),zero:{},aviso:{garlic:Date.now()}}}});await x.ciclo();t('2 o limite do aviso é por personagem; o do ALERTA é da conta', N(x,AV)===1 && N(x,/ALERTA: VIP: /g)===0); x.__uoAuto.stop(); }
  for(const hm of ['15:50','15:55','15:57','16:01']){const w=cena({hm,sup:cheio({garlic:0}),ls:{'vipSup.Stornhad':{visto:Date.now(),zero:{garlic:Date.now()-60*MIN},aviso:{}}}});await w.ciclo(3);
    t(`2 perto do boss (${hm}): nunca sai para comprar`, !/saio para comprar|reabastecendo/.test(LOG(w)) && !w.comprou()); w.__uoAuto.stop(); }
  { const w=cena({hm:'15:49',sup:cheio({garlic:0}),ls:{'vipSup.Stornhad':{visto:Date.now(),zero:{garlic:Date.now()-60*MIN},aviso:{}}}});await w.ciclo();t('2 às 15:49 ainda sai', w.saiu() && w.comprou()); w.__uoAuto.stop(); }

  /* ---------- 3) coleta e reparo ---------- */
  const workers='<div class="npcs-gump"><div data-npc="mina">Mine ready to collect</div></div>';
  for(const vip of [true,false]){const w=cena({vip,corpo:workers,ls:{'t.workersCheck':0,'t.coleta':0}});await w.ciclo();t(`3 workers prontos, ${vip?'VIP: não sai':'sem VIP: sai para coletar (como na v8.7)'}`, w.saiu()===!vip && /saindo da caçada \(fico no grupo\) para coletar/.test(LOG(w))===!vip); w.__uoAuto.stop(); }
  { const w=cena({ls:{'t.correio':0,'t.diaria.Stornhad':0,'t.prey.Stornhad':0},cfg:{resgatarCorreio:true,diaria:true,prey:true}});await w.ciclo(2);t('3 correio, diária e Prey: não saem da caçada', !w.saiu() && J(w,'t.correio')>0 && J(w,'t.diaria.Stornhad')>0 && J(w,'t.prey.Stornhad')>0); w.__uoAuto.stop(); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
