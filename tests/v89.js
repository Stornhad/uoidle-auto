// v8.9 (SPEC-v8.9.md): R-v89-1 estoqueFixo (meta e gatilho por item); -2 compra por meta fixa; -3 gatilho por unidades; -4 auditoria (saiu a compra por consumo/peso).
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8');const API88=JSON.parse(ler('api-v88.json')),API89=JSON.parse(ler('api-v89.json')),API90=JSON.parse(ler('api-v90.json')); // v9.0: versões seguintes podem ADICIONAR chaves
/* mesmo harness da tests/v88.js (hm = hora BRT simulada; semDono = o tick desta aba age) */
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
const cheio=(o={})=>({...Object.fromEntries(REAGS.map(k=>[k,2000])),manaPotion:250,...o});
const sups=o=>Object.entries(o).map(([k,v])=>`<div data-suprimento="${k}" data-qtd="${v}"></div>`).join('');
const party=(...ns)=>`<div class="gump-frame party-gump">Party<button class="party-sair">Leave</button>${ns.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const caca='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-stop">Stop</button></div>';
const IDS=['bandage','arrow','bolt','heal','mana','greatermana','greaterintelligence','greateragility','greaterstrength',...REAGS.map(k=>k.toLowerCase().replace(/root$/,''))];
const lojas=`<div data-npc="reagents"></div><div data-npc="carpenter"></div><div data-npc="alchemist"></div><div class="gump-frame city-shop-gump"><div class="city-shop-saldo">500000</div>${IDS.map(i=>`<div data-loja-item="${i}">${i}</div>`).join('')}<div class="city-shop-detail">Item 5 each<p class="city-shop-hint"></p><div class="city-shop-qty"><button>−</button><button>+</button><span id="passos"></span><button data-loja-passo="zerar">1</button></div><button class="city-shop-action">Buy</button></div></div>`;
/* loja como a do jogo: poção só tem o passo +10; comprar muda o estoque e o peso (real = peso por unidade de verdade). trava = { id: motivo } */
const PAINEL={greatermana:'manaPotion',mana:'manaPotion',heal:'healPotion',greateragility:'agilityPotion',greaterstrength:'strengthPotion',mandrake:'mandrakeRoot',blackpearl:'blackPearl',sulfurousash:'sulfurousAsh',bloodmoss:'bloodMoss',spiderssilk:'spidersSilk'};
const lojaViva=(w,{real={},trava={},pesoFixo=false,aoComprar}={})=>{const d=w.document;let id='',n=1;w.compras=[];const inv=()=>d.querySelector('.inventory-gump');
  for(const k of Object.keys(trava))d.querySelector(`[data-loja-item="${k}"]`).classList.add('is-locked');
  d.addEventListener('click',e=>{const it=e.target.closest('[data-loja-item]'),b=e.target.closest('button');
    if(it){id=it.dataset.lojaItem;n=1;const pot=/^(heal|mana|greater)/.test(id);d.querySelector('#passos').innerHTML=(pot?[10]:[10,100,1000]).map(x=>`<button data-loja-passo="${x}">+${x}</button>`).join('');d.querySelector('.city-shop-hint').textContent=trava[id]||'';return;}
    if(!b)return;if(b.dataset.lojaPasso)n=b.dataset.lojaPasso==='zerar'?1:n+ +b.dataset.lojaPasso;else if(b.textContent==='+')n++;
    else if(b.classList.contains('city-shop-action')){const pot=/^(heal|mana|greater)/.test(id),m=inv().textContent.match(/(\d+)\/(\d+)/);w.compras.push([id,n]);
      if(!pesoFixo)inv().childNodes[0].textContent=`Backpack ${Math.round(+m[1]+n*(real[id]??(pot?1:0.1)))}/${m[2]}`;
      const k=PAINEL[id]||id;let x=d.querySelector(`[data-suprimento="${k}"]`);if(k!=='greaterintelligence'){if(!x){x=d.createElement('div');x.dataset.suprimento=k;x.dataset.qtd=0;d.querySelector('#sup').append(x);}x.dataset.qtd=+x.dataset.qtd+n;}
      aoComprar&&aoComprar(w,id,n);}},true);
  w.pesoAgora=()=>+inv().textContent.match(/(\d+)\//)[1];w.levou=k=>(w.compras.find(c=>c[0]===k)||[])[1]||0;return w;};
const MAGO={nome:'Stornhad',nivel:95,classe:'mage'},GUER={nome:'Elentari',nivel:97,classe:'warrior'},ARQ={nome:'MinamotonoTame',nivel:60,classe:'ranger'};
const calmo={manterVirtudes:false,checarEquipamento:false,reparar:false,reavaliarGrupo:false,trocarPersonagem:false,sentinelas:false,prey:false,diaria:false,resgatarCorreio:false};
/* cena: personagem no grupo do Rion; vip = selo VIP; cacando = dentro da caçada; sup = suprimentos. O clique em Stop encerra a caçada. As rotinas periódicas ficam adiadas (relógios no futuro). */
const cena=({c=MAGO,vip=false,cacando=true,peso='50/900',sup=cheio(),cfg={},ls={},hm='10:30',corpo='',...o}={})=>{const F=Date.now()+1e10;
  const rot=Object.fromEntries(['t.workersCheck','t.coleta','t.correio','t.mortesLog','t.juntarMeus','t.juntar','t.juntarAmigos','t.diaria.'+c.nome,'t.guilda.'+c.nome,'t.prey.'+c.nome,'t.reparoAgendado.'+c.nome,'t.rendBaixo.'+c.nome].map(k=>[k,F]));
  const w=mk({...c,hm,semDono:true,pre:best,cfg:{...calmo,...cfg},ls:{...rot,...ls},...o,
    corpo:`${vip?'<span class="chrome-vip-selo-vip">VIP</span>':''}${cacando?caca:''}${party('Rion',c.nome)}<div class="inventory-gump">Backpack ${peso}</div><button class="chrome-suprimentos-botao" aria-expanded="true">Sup</button><div id="sup">${sups(sup)}</div>${lojas}${corpo}`});
  const d=w.document;d.addEventListener('click',e=>{if(e.target.closest('.hunt-stop'))d.querySelector('.hunt-gump')?.remove();});
  w.av=relogio(w);w.sup=x=>{d.querySelector('#sup').innerHTML=sups(x);};w.saiu=()=>w.cliques.includes('Stop');w.comprou=()=>w.cliques.includes('Buy');
  w.ciclo=async(n=1,passo=61e3)=>{for(let i=0;i<n;i++){w.av(passo);await w.__uoAuto.tick();}};return w;};
const AV=/VIP: .* acabando em /g;const tx=(n,taxa)=>({['consumo.'+n]:{ult:null,taxa}});
const PAD={reagente:{meta:1500,gatilho:100},reagenteMaisUsado:{meta:2000,gatilho:100},bandage:{meta:150,gatilho:40},arrow:{meta:1000,gatilho:250},bolt:{meta:1000,gatilho:250},healPotion:{meta:15,gatilho:4},curePotion:{meta:15,gatilho:4},refreshPotion:{meta:15,gatilho:4},manaPotion:{meta:15,gatilho:4},greaterManaPotion:{meta:250,gatilho:100},greaterIntelligencePotion:{meta:20,gatilho:5},greaterAgilityPotion:{meta:20,gatilho:5},greaterStrengthPotion:{meta:20,gatilho:5}};
const ARCO={'arma.MinamotonoTame':'Composite Bow'},POCOES={healPotion:20,curePotion:20,refreshPotion:20,manaPotion:20};
const S1=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='object'?v:{qtd:v}]));
/* personagem parado (o ciclo não age): só as contas. peso = 'atual/máximo' */
const so=(c,{peso='50/9000',cfg=null,ls={},vip=false}={})=>{const w=mk({...c,cfg,ls,corpo:`${vip?'<span class="chrome-vip-selo-vip">VIP</span>':''}<div class="inventory-gump">Backpack ${peso}</div>`});const u=w.__uoAuto;
  w.tudo=s=>Object.fromEntries(u._compras(S1(s)).map(x=>[x.k,x.qtd]));w.compra=s=>Object.fromEntries(Object.entries(w.tudo(s)).filter(([k])=>!/^greater/.test(k)));w.repor=(s,e=true)=>{const r=u._precisaRepor(S1(s),e);return r.r?r.g:'';};w.u=u;return w;};
const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};let w;
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.9+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.9;})());
  t('CHANGELOG com o bloco v8.9', /^## v8\.9 \(22\/12\)/m.test(ler('../CHANGELOG.md')));
  { const w=mk(),ks=Object.keys(w.__uoAuto);t('API da v8.8 intacta e igual a tests/api-v89.json', API88.every(k=>ks.includes(k)) && API89.every(k=>ks.includes(k)) && ks.every(k=>API90.includes(k))); w.__uoAuto.stop(); }

  /* ---------- 1) estoqueFixo ---------- */
  w=so(GUER);t('1 padrões', igual(w.u.cfg.estoqueFixo,PAD));
  w.u.set({estoqueFixo:{arrow:{meta:800}}});w.u.set({estoqueFixo:{bandage:{gatilho:30}}});
  const esp={...PAD,arrow:{meta:800,gatilho:250},bandage:{meta:150,gatilho:30}};
  t('1 set parcial: mescla por item e por campo, e grava', igual(w.u.cfg.estoqueFixo,esp) && igual(J(w,'cfg').estoqueFixo,esp));
  w.u.set({margemSolo:-4});t('1 set de outra chave não mexe no estoqueFixo', igual(w.u.cfg.estoqueFixo,esp));w.u.stop();
  w=so(GUER,{cfg:{estoqueFixo:{bolt:{gatilho:200}}}});t('1 config salva parcial: os outros itens e campos ficam no padrão', igual(w.u.cfg.estoqueFixo,{...PAD,bolt:{meta:1000,gatilho:200}}) && !/estoqueFixo/.test(LOG(w)));w.u.stop();
  for(const [n,v] of [['texto',{meta:'800'}],['zero',{gatilho:0}],['negativo',{meta:-5}],['gatilho = meta',{meta:500,gatilho:500}],['gatilho > meta',{gatilho:2000}],['nulo',{meta:null}],['item não é objeto',800]]){
    w=so(GUER);w.u.set({estoqueFixo:{arrow:v,bolt:{meta:900}}});t(`1 inválido (${n}): padrão só naquele item, 1 log`, igual(w.u.cfg.estoqueFixo,{...PAD,bolt:{meta:900,gatilho:250}}) && N(w,/estoqueFixo\.arrow inválido/g)===1);w.u.stop(); }
  w=so(GUER,{cfg:{estoqueFixo:{arrow:{meta:'x'},bolt:{meta:900}}}});t('1 inválido já salvo: padrão, 1 log e a config fica corrigida', igual(J(w,'cfg').estoqueFixo,{...PAD,bolt:{meta:900,gatilho:250}}) && N(w,/estoqueFixo\.arrow inválido/g)===1);w.u.stop();
  w=so(GUER);w.u.set({estoqueFixo:null});w.u.set({estoqueFixo:{garlic:{meta:50,gatilho:5}}});t('1 estoqueFixo nulo e item desconhecido: padrões e log', igual(w.u.cfg.estoqueFixo,PAD) && N(w,/estoqueFixo inválido/g)===1 && N(w,/estoqueFixo\.garlic: item desconhecido/g)===1);w.u.stop();

  /* ---------- 2) compra por meta fixa ---------- */
  w=so(ARQ,{ls:{...ARCO,...tx('MinamotonoTame',POCOES)}});
  t('2 estoque zero: compra a meta inteira', igual(w.tudo({arrow:0}),{arrow:1000,bandage:150,greaterManaPotion:250,greaterIntelligencePotion:20,greaterAgilityPotion:20,greaterStrengthPotion:20,healPotion:15,curePotion:15,refreshPotion:15,manaPotion:15}));
  t('2 parcial: completa até a meta', igual(w.tudo({arrow:400,bandage:90,healPotion:3,curePotion:15,refreshPotion:15,manaPotion:200,agilityPotion:5,strengthPotion:20}),{arrow:600,bandage:60,greaterManaPotion:50,greaterIntelligencePotion:20,greaterAgilityPotion:15,healPotion:12}));
  t('2 cheio (ou acima da meta): nada', igual(w.compra({arrow:1000,bandage:151,healPotion:15,curePotion:40,refreshPotion:15,manaPotion:15}),{}));
  t('2 falta menos de 10: não compra; 10: compra', igual(w.compra({arrow:991,bandage:140,healPotion:6,curePotion:15,refreshPotion:15,manaPotion:15}),{bandage:10}));w.u.stop();
  w=so(MAGO);t('2 mago sem consumo medido: Blood moss, Mandrake, Nightshade e Black pearl até 2000, os outros 1500; sem bandagem, agilidade e força', igual(w.tudo({garlic:0}),{bloodMoss:2000,mandrakeRoot:2000,nightshade:2000,blackPearl:2000,sulfurousAsh:1500,spidersSilk:1500,garlic:1500,ginseng:1500,greaterManaPotion:250,greaterIntelligencePotion:20}));w.u.stop();
  w=so(MAGO,{ls:tx('Stornhad',{garlic:100,ginseng:99,bloodMoss:145})});{const c=w.compra(cheio(Object.fromEntries(REAGS.map(k=>[k,0]))));t('2 mais usados com consumo medido: só os de 100/h ou mais', c.garlic===2000 && c.bloodMoss===2000 && REAGS.filter(k=>!/garlic|bloodMoss/.test(k)).every(k=>c[k]===1500));}w.u.stop();
  w=so(MAGO,{vip:true,ls:tx('Stornhad',{garlic:900,ginseng:800})});{const c=w.compra({garlic:0});t('2 conta VIP: a taxa medida não escolhe os mais usados (ordem fixa)', c.garlic===1500 && c.ginseng===1500 && ['bloodMoss','mandrakeRoot','nightshade','blackPearl'].every(k=>c[k]===2000));}w.u.stop();
  w=so(MAGO,{ls:tx('Stornhad',{garlic:50,ginseng:40,bloodMoss:30,mandrake:20,nightshade:10})});{const c=w.compra({garlic:0,mandrake:0});t('2 nenhum chega a 100/h: os 4 maiores', c.garlic===2000 && c.ginseng===2000 && c.bloodMoss===2000 && c.mandrake===2000 && c.nightshade===1500 && c.blackPearl===1500);}w.u.stop();
  w=so(MAGO,{ls:{...tx('Stornhad',{batWing:5,garlic:900,bandage:80,arrow:500}),'arma.Stornhad':'Gnarled staff'}});t('2 mago: outro reagente com consumo medido entra; bandagem e flecha não', igual(w.compra({...cheio({garlic:0}),graveDust:0,arrow:0}),{garlic:2000,batWing:1500}));w.u.stop();
  w=so(GUER,{ls:{...tx('Elentari',{garlic:200,batWing:50,arrow:700,bolt:700,bandage:80}),'arma.Elentari':'Double Axe'}});t('2 guerreira de machado: nem reagente nem munição', igual(w.tudo({...cheio({garlic:0}),arrow:0,bolt:0}),{bandage:150,greaterIntelligencePotion:20,greaterAgilityPotion:20,greaterStrengthPotion:20}) && w.repor({...cheio({garlic:0}),arrow:0,bolt:0,bandage:150})==='');w.u.stop();
  w=so(ARQ,{ls:{'arma.MinamotonoTame':'Heavy Crossbow',...tx('MinamotonoTame',{arrow:900})}});t('2 besta: só bolts', igual(w.compra({arrow:0,bolt:0,bandage:150}),{bolt:1000}));w.u.stop();
  for(const taxa of [2,2900]){w=so(ARQ,{ls:{...ARCO,...tx('MinamotonoTame',{arrow:taxa,bandage:Math.min(taxa,590)})}});t(`2 consumo medido de ${taxa}/h não muda a compra`, igual(w.compra({arrow:100,bandage:10}),{arrow:900,bandage:140}));w.u.stop();}
  w=so(ARQ,{cfg:{horasEstoque:20,reagenteMinimo:5000,estoqueFixo:{arrow:{meta:800,gatilho:200}}},ls:{...ARCO,...tx('MinamotonoTame',{arrow:700})}});t('2 meta do usuário vale; horasEstoque e reagenteMinimo salvos não contam', igual(w.compra({arrow:100,bandage:150}),{arrow:700}));w.u.stop();
  /* inteligência: fora do painel; com a mochila aberta conta pelo nome */
  const slot=(n,q)=>`<div class="container-slot container-slot-filled"><span role="img" aria-label="${n}"></span>${q>1?`<span class="container-item-amount">${q}</span>`:''}</div>`;
  { const w=mk({...MAGO,corpo:`<div class="inventory-gump">Backpack 50/9000${slot('Greater Intelligence Potion',8)}${slot('Intelligence Potion',30)}${slot('Greater Mana Potion',100)}${slot('Lesser Mana Potion',200)}</div>`});const c=Object.fromEntries(w.__uoAuto._compras(S1(cheio({manaPotion:300}))).map(x=>[x.k,x.qtd]));
    t('2 mochila aberta: conta as Greater pelo nome (as fracas não valem)', igual(c,{greaterManaPotion:150,greaterIntelligencePotion:12}));w.__uoAuto.stop(); }
  w=so(MAGO,{ls:{'compraInt.Stornhad':{n:20,t:Date.now()-6*36e5}}});t('2 inteligência não legível: desconta a compra recente (2/h)', igual(w.tudo(cheio()),{greaterIntelligencePotion:12}));w.u.stop();
  /* peso */
  w=so(MAGO,{peso:'243/380'}); /* livre = 323 - 243 = 80 */
  { const c=w.tudo(Object.fromEntries(REAGS.map(k=>[k,0])));t('2 mochila sem espaço para tudo: cabe no peso livre, nenhum reagente fica sem, e as poções ficam de fora', Object.keys(c).length===8 && Object.values(c).every(q=>q>=99) && Object.values(c).reduce((a,q)=>a+q*0.1,0)<=80 && N(w,/reabastecer: greaterManaPotion não coube: faltam 250 de peso/g)===1);
    w.tudo({garlic:0});t('2 item que não coube: 1 log a cada 30 min', N(w,/greaterManaPotion não coube/g)===1);w.u.stop(); }
  w=so(MAGO,{peso:'243/380'});t('2 prioridade: mínimo do reagente, depois Greater Mana, e só então o resto', igual(w.tudo(cheio({garlic:100,manaPotion:0})),{garlic:100,greaterManaPotion:70}) && igual(w.tudo(cheio({garlic:1000,manaPotion:200})),{garlic:300,greaterManaPotion:50}));w.u.stop();
  w=so(MAGO,{peso:'243/380'});t('2 mesma faixa: divide na proporção do que falta (2000 x 1500)', igual(w.tudo(cheio({bloodMoss:0,garlic:0})),{bloodMoss:457,garlic:342}));w.u.stop();
  w=so(GUER,{peso:'243/380',ls:{...tx('Elentari',{garlic:900,arrow:2000,healPotion:20}),'arma.Elentari':'Katana'}});t('2 guerreira: mínimo de bandagem, Greater Mana, e o resto não cabe', igual(w.tudo({bandage:0}),{bandage:80,greaterManaPotion:72}));w.u.stop();
  { const zero=Object.fromEntries(REAGS.map(k=>[k,0]));w=so(MAGO,{peso:'50/380'});t('2 mago vazio, 50/380: 200 de cada reagente e Greater Mana', igual(w.tudo(zero),{bloodMoss:200,mandrakeRoot:200,nightshade:200,blackPearl:200,sulfurousAsh:200,spidersSilk:200,garlic:200,ginseng:200,greaterManaPotion:113}));
    const c=w.tudo({...zero,manaPotion:250});t('2 com a mana na meta, os reagentes dividem o resto 2000:1500', ['bloodMoss','mandrakeRoot','nightshade','blackPearl'].every(k=>c[k]===390) && ['garlic','ginseng','spidersSilk','sulfurousAsh'].every(k=>c[k]===292));w.u.stop();
    w=lojaViva(cena({peso:'50/380',cacando:false,sup:zero}));await w.__uoAuto._reabastecer('t');t('2 mago vazio comprando na loja: os 8 reagentes com 200 e Greater Mana, sem passar de 323', w.compras.filter(([k,n])=>!/^greater/.test(k)&&n===200).length===8 && w.levou('greatermana')>=110 && w.pesoAgora()<=323);w.__uoAuto.stop(); }
  w=so(MAGO,{peso:'223/380'});t('2 divisão: quem ficaria abaixo de 2x o gatilho recebe o mínimo, o resto é proporcional', igual(w.compra(cheio({bloodMoss:0,mandrakeRoot:0,nightshade:0,garlic:1400,ginseng:0})),{bloodMoss:262,mandrakeRoot:262,nightshade:262,garlic:13,ginseng:200}));w.u.stop();
  w=so(GUER,{peso:'278/380'});t('2 buffs: 45 livres para 60 = 15 de cada', igual(w.tudo({bandage:150,manaPotion:250}),{greaterIntelligencePotion:15,greaterAgilityPotion:15,greaterStrengthPotion:15}));w.u.stop();
  w=so(ARQ,{peso:'278/380',ls:ARCO});t('2 munição e bandagem juntas: a bandagem garante 2x o gatilho (80)', igual(w.tudo({arrow:300,bandage:0,manaPotion:250}),{arrow:370,bandage:80}));w.u.stop();
  w=so(MAGO,{peso:'322/380'});t('2 mochila quase cheia: nada além do peso livre', Object.values(w.tudo(cheio({garlic:0,manaPotion:0}))).reduce((a,q)=>a+q*0.1,0)<=1);w.u.stop();
  w=so(GUER,{peso:'340/380'});t('2 bandagem garantida: sem peso livre ainda compra, só abaixo do gatilho', igual(w.tudo({bandage:39}),{bandage:111}) && igual(w.tudo({bandage:40}),{}));w.u.stop();
  w=so(GUER,{peso:'350/380'});t('2 bandagem garantida não chega à marca de mochila pesada (357 de 380)', igual(w.tudo({bandage:0}),{bandage:72}));w.u.stop();
  w=so(GUER,{ls:{'pesado.Elentari':Date.now()}});t('2 mochila pesada: nenhuma compra', igual(w.tudo({bandage:0}),{}));w.u.stop();
  { const w=mk(GUER);t('2 peso ilegível: nenhuma compra', w.__uoAuto._compras(S1({bandage:0})).length===0);w.__uoAuto.stop(); }
  /* compra de verdade, em sequência */
  w=lojaViva(cena({peso:'100/380',cacando:false,sup:cheio({garlic:0,bloodMoss:0,manaPotion:0})}));await w.__uoAuto._reabastecer('t');
  t('2 em sequência: reagentes e depois Greater Mana, sem passar de 323 de peso', igual(w.compras.map(c=>c[0]),['bloodmoss','garlic']) || (w.compras[0][0]==='bloodmoss' && w.compras[1][0]==='garlic' && w.pesoAgora()<=323 && w.pesoAgora()>=313));
  t('2 peso por unidade medido, 1 log por item', N(w,/peso por unidade medido: garlic 0\.1/g)===1 && J(w,'pesoUn.Stornhad').bloodMoss===0.1);w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/1000',cacando:false,sup:cheio({manaPotion:100})}));await w.__uoAuto._reabastecer('t');t('2 poção só tem o passo +10: compra a quantidade exata', w.levou('greatermana')===150 && w.levou('greaterintelligence')===20 && J(w,'compraInt.Stornhad').n===20);w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/380',cacando:false,sup:cheio({bloodMoss:0,garlic:0,manaPotion:0})}),{real:{bloodmoss:0.12}});await w.__uoAuto._reabastecer('t');
  t('2 peso real maior que o assumido: o peso relido corrige os itens seguintes', w.levou('bloodmoss')>0 && w.levou('garlic')<1500 && w.pesoAgora()<=323+w.levou('bloodmoss')*0.02 && /peso por unidade medido: bloodMoss 0\.12/.test(LOG(w)));w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/380',cacando:false,sup:cheio({bloodMoss:0,garlic:0,manaPotion:0})}),{pesoFixo:true});await w.__uoAuto._reabastecer('t');
  t('2 peso que não atualiza na tela: desconta o que já comprou', w.compras.reduce((a,[k,n])=>a+n*(/^greater/.test(k)?1:0.1),0)<=223 && w.compras.length>=2);w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/1000',cacando:false,sup:cheio({bloodMoss:0,garlic:0})}),{aoComprar:w=>w.document.querySelector('[data-suprimento=garlic]').dataset.qtd=1400});await w.__uoAuto._reabastecer('t');t('2 o estoque é relido na hora de cada compra', w.levou('garlic')===100);w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/1000',cacando:false,sup:cheio({bloodMoss:0,garlic:0})}),{aoComprar:w=>w.document.querySelector('#sup').remove()});await w.__uoAuto._reabastecer('t');t('2 estoque ilegível no meio: para de comprar', w.compras.length===1 && /não consegui reler os suprimentos/.test(LOG(w)));w.__uoAuto.stop();
  w=lojaViva(cena({peso:'100/1000',cacando:false,sup:cheio({bloodMoss:0,garlic:0})}),{aoComprar:w=>{w.document.querySelector('.inventory-gump').remove();}});await w.__uoAuto._reabastecer('t');t('2 peso ilegível no meio: para de comprar', w.compras.length===1 && /peso da mochila ilegível/.test(LOG(w)));w.__uoAuto.stop();
  w=cena({peso:'sem leitura',sup:cheio({garlic:0})});await w.ciclo(2);t('2 peso ilegível: não sai da caçada, 1 log', !w.saiu() && !w.comprou() && N(w,/peso da mochila ilegível: não compro/g)===1);w.__uoAuto.stop();
  w=cena({peso:'323/380',sup:cheio({garlic:0})});await w.ciclo(2);t('2 nada cabe: não sai da caçada', !w.saiu());w.__uoAuto.stop();
  /* item bloqueado */
  w=lojaViva(cena({peso:'100/1000',cacando:false,sup:cheio({manaPotion:0})}),{trava:{greatermana:'Needs Alchemy 80.0 (at the alchemist)'}});await w.__uoAuto._reabastecer('t');await w.__uoAuto._reabastecer('t');S(w,'t.falhaLoja',0);await w.__uoAuto._reabastecer('t');
  t('2 Greater Mana bloqueada: motivo no log 1x, 6 h sem tentar, só neste personagem', w.levou('greatermana')===0 && N(w,/greatermana: bloqueado nessa loja \(Needs Alchemy 80\.0 \(at the alchemist\)\)/g)===1 && J(w,'falhaItem.greatermana.Stornhad')>0 && J(w,'falhaItem.greatermana')===null && w.repor===undefined);w.__uoAuto.stop();

  /* ---------- 3) gatilho por unidades ---------- */
  w=so(MAGO);t('3 reagente: 101 e 100 não puxam, 99 puxa', w.repor(cheio({garlic:101}))==='' && w.repor(cheio({garlic:100}))==='' && w.repor(cheio({garlic:99}))==='piso de reagente: Garlic 99 < 100');
  t('3 o mesmo reagente não puxa de novo por 30 min (pisoGat); outro puxa', w.repor(cheio({garlic:99}))==='' && /Ginseng 50 < 100/.test(w.repor(cheio({garlic:99,ginseng:50}))));w.u.stop();
  w=so(MAGO,{ls:tx('Stornhad',{garlic:900})});w.repor(cheio({garlic:20}));t('3 a trava de 30 min vale também com consumo medido', w.repor(cheio({garlic:20}))==='');w.u.stop();
  for(const peso of ['50/380','300/380','330/380']){w=so(MAGO,{peso});t(`3 piso de reagente com peso ${peso}: 100 (não cai com o peso livre)`, w.u._pisoReag()===100);w.u.stop();}
  w=so(MAGO,{ls:{'pesado.Stornhad':Date.now()}});t('3 mochila pesada: piso 0 e não puxa', w.u._pisoReag()===0 && w.repor(cheio({garlic:0}))==='');w.u.stop();
  w=so(MAGO,{cfg:{estoqueFixo:{reagente:{gatilho:60}}}});t('3 gatilho de reagente do usuário vale', w.repor(cheio({garlic:61}))==='' && /Garlic 59 < 60/.test(w.repor(cheio({garlic:59}))));w.u.stop();
  w=so(ARQ,{ls:{...ARCO,...tx('MinamotonoTame',{arrow:2900,bandage:500,healPotion:200})}});const A=o=>({arrow:1000,bandage:150,healPotion:15,manaPotion:250,agilityPotion:60,strengthPotion:60,...o});S(w,'compraInt.MinamotonoTame',{n:60,t:Date.now()});
  t('3 flecha 250 não puxa (mesmo gastando 2.900/h), 249 puxa', w.repor(A({arrow:250}))==='' && w.repor(A({arrow:249}))==='arrow 249 < 250');
  t('3 bandagem 40 não puxa, 39 puxa', w.repor(A({bandage:40}))==='' && w.repor(A({bandage:39}))==='bandage 39 < 40');
  t('3 poção: só fora do grupo (não essencial), abaixo de 4', w.repor(A({healPotion:3}),true)==='' && w.repor(A({healPotion:4}),false)==='' && w.repor(A({healPotion:3}),false)==='healPotion 3 < 4');
  t('3 a mesma poção não puxa de novo por 30 min', w.repor(A({healPotion:3}),false)==='');
  t("3 aviso 'pouco' do jogo: sozinho não decide; com menos da metade da meta, sim", w.repor(A({arrow:{qtd:500,pouco:true}}))==='' && /arrow 499 \(aviso do jogo/.test(w.repor(A({arrow:{qtd:499,pouco:true}}))) && w.repor(A({arrow:499}))==='');
  S(w,'t.reab',Date.now()-5*MIN);
  t('3 até 20 min depois de comprar: só abaixo da metade do gatilho', w.repor(A({arrow:125}))==='' && w.repor(A({arrow:124}))==='arrow 124 < 125' && w.repor(A({bandage:20}))==='' && w.repor(A({bandage:19}))!=='' && w.repor(A({arrow:{qtd:200,pouco:true}}))==='');
  S(w,'t.reab',Date.now()-21*MIN);t('3 depois de 20 min volta o gatilho inteiro', w.repor(A({arrow:125}))!=='');w.u.stop();
  w=so(MAGO,{ls:{'t.reab':Date.now()-5*MIN}});t('3 mago, 5 min depois de comprar: 50 não puxa, 49 puxa', w.repor(cheio({garlic:50}))==='' && w.repor(cheio({garlic:49}))!=='');w.u.stop();
  w=so(ARQ,{ls:{...ARCO,'t.reab':Date.now()-5*MIN},cfg:{estoqueFixo:{arrow:{meta:100,gatilho:35}}}});t('3 munição da arma: abaixo de 30 puxa sempre, mesmo recém-comprada ou ausente do painel', /menos de 30, munição da arma/.test(w.repor({arrow:29})) && w.repor({arrow:30,bandage:150})==='' && w.repor({bandage:150})!=='');w.u.stop();
  w=so(ARQ,{ls:ARCO,cfg:{estoqueFixo:{arrow:{gatilho:20}}}});t('3 munição da arma com gatilho menor que 30: vale o gatilho', w.repor({arrow:20,bandage:150})==='' && w.repor({arrow:19})!=='');w.u.stop();
  w=so(GUER,{ls:{'falhaItem.bandage':Date.now()-5*36e5}});t('3 loja sem o item há menos de 6 h: não puxa', w.repor({bandage:0})==='');S(w,'falhaItem.bandage',Date.now()-7*36e5);t('3 …depois de 6 h volta a puxar', w.repor({bandage:0})!=='');w.u.stop();

  w=so(GUER,{ls:{'compraInt.Elentari':{n:60,t:Date.now()}}});const G=o=>({bandage:150,manaPotion:250,agilityPotion:60,strengthPotion:60,...o});
  t('3 Greater: 100 de mana e 5 de buff não puxam; 99 e 4 puxam, só fora do grupo', w.repor(G({manaPotion:100,agilityPotion:5}),false)==='' && w.repor(G({manaPotion:99,strengthPotion:4}),true)==='' && w.repor(G({manaPotion:99}),false)==='greaterManaPotion 99 < 100' && w.repor(G({strengthPotion:4}),false)==='greaterStrengthPotion 4 < 5');
  t('3 painel vazio não vale como zero; bandagem ausente do painel vale', w.repor({})==='' && w.repor({manaPotion:250})==='bandage 0 < 40');w.u.stop();

  /* ciclo completo: v8.8 com o novo cálculo */
  w=cena({sup:cheio({garlic:99})});await w.ciclo();t('3 sem VIP: 99 de um reagente tira da caçada e compra', w.saiu() && w.comprou() && /reabastecendo \(piso de reagente: Garlic 99 < 100\)/.test(LOG(w)) && /comprou \d+ garlic/.test(LOG(w)));w.__uoAuto.stop();
  w=cena({sup:cheio({garlic:101})});await w.ciclo(3);t('3 sem VIP: 101 não tira da caçada', !w.saiu());w.__uoAuto.stop();
  for(const [c,q,ls,o] of [[MAGO,'garlic 25',{},cheio({garlic:25})],[ARQ,'arrow 63',ARCO,{arrow:63,bandage:150}],[GUER,'bandage 10',{},{bandage:10}]]){
    w=cena({c,vip:true,ls,sup:o});await w.ciclo(3);t(`3 VIP caçando com ${q}: nem sai nem avisa (1/4 do gatilho)`, !w.saiu() && N(w,AV)===0);w.__uoAuto.stop();
    const o2={...o,[q.split(' ')[0]]:+q.split(' ')[1]-1};w=cena({c,vip:true,ls,sup:o2});await w.ciclo(15);t(`3 …uma unidade a menos: avisa 1x e não sai`, !w.saiu() && N(w,AV)===1);w.__uoAuto.stop(); }
  w=cena({c:{...MAGO},vip:true,sup:(({mandrakeRoot,...r})=>({...r,mandrake:3}))(cheio())});await w.ciclo();t('3 aviso do VIP com o nome do reagente', /VIP: Mandrake root acabando em Stornhad \(3\)/.test(LOG(w)));w.__uoAuto.stop();
  w=cena({vip:true,sup:cheio({garlic:0})});await w.ciclo(10);{const a=w.saiu();await w.ciclo(2);t('3 VIP com item zerado: só sai depois de 10 min', !a && w.saiu() && w.comprou());}w.__uoAuto.stop();
  w=cena({vip:true,cacando:false,sup:cheio({garlic:99})});await w.ciclo();t('3 VIP fora da caçada: compra', w.comprou());w.__uoAuto.stop();

  /* ---------- 4) auditoria ---------- */
  t('4 config sem as chaves antigas', (()=>{const w=mk(),c=w.__uoAuto.cfg;w.__uoAuto.stop();return !['horasEstoque','reagenteMinimo','reagPiso','reagenteGatilho'].some(k=>k in c);})());
  t('4 código não lê mais as chaves antigas', !/horasEstoque|reagenteMinimo|reagPiso|reagenteGatilho|taxasArma/.test(code));
  t('4 descrição e README: quantidade fixa', /@description.*reabastecimento por quantidade fixa/.test(code) && !/reabastecimento por peso/.test(code) && /estoqueFixo/.test(ler('../README.md')));
  { const w=mk({...ARQ,corpo:caca,ls:ARCO}),av=relogio(w);w.__uoAuto._consumo({arrow:{qtd:900}});av(6*MIN);w.__uoAuto._consumo({arrow:{qtd:850}});t('4 o consumo medido continua registrado', J(w,'consumo.MinamotonoTame').taxa.arrow>0);w.__uoAuto.stop(); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
