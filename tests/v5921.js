// v5.9.21: herdar grupo, linhas antigas do log, missão só em grupo abaixo do 30
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const B={ts:Date.now(),dados:{RATMEN:{card:'ratman',criaturas:[{nome:'Ratman',rec:15,dif:'trivial',xp:39},{nome:'Ratman Archer',rec:20,dif:'medio',xp:50}]},BRIGANDS:{card:'brigand',criaturas:[{nome:'Brigand',rec:20,dif:'trivial',xp:55},{nome:'Executioner',rec:25,dif:'medio',xp:80}]}}};
const card=(lider,n,mob,dif,extra='')=>`<div class="hunt-lfg-card">${extra}<div class="hunt-lfg-card-arte" data-tip="${mob}"></div><div class="hunt-lfg-card-head"><strong>${lider}</strong><span class="hunt-lfg-vagas">${n}/6</span></div><div class="hunt-lfg-regras"><img src="/hunt/dif${dif}.png"></div><button>Ask to join</button></div>`;
const mk=(ls={},hhmm=null,nivel=30,nome='ZeMarreta',custo=false,lid=false)=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}</div><div class="gump-frame hunt-gump"><div id="lista">${card('Brig1',4,'Brigand',3)}${card('Brig2',3,'Brigand',1)}${custo?card('Caro',5,'Brigand',3,'<span>Costs: ON · min 50,000 gp</span>'):''}${lid?card('Kxota',4,'Brigand',1,'<span class="hunt-lfg-card-classe"><span data-classe-icone="warrior"></span><small>87</small></span>')+card('Fraco',5,'Brigand',3,'<span class="hunt-lfg-card-classe"><span data-classe-icone="mage"></span><small>15</small></span>'):''}</div></div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});
  const w=dom.window;
  if(hhmm){const [h,m,sx]=hhmm.split(':').map(Number);const fixo=Date.UTC(2026,11,6,h+3,m,sx||0);const D0=w.Date;class D extends D0{constructor(...a){super(...(a.length?a:[fixo]))}static now(){return fixo}}w.Date=D;}
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.localStorage.setItem('uoAuto.bestiario',JSON.stringify(B));w.localStorage.setItem('uoAuto.cfg',JSON.stringify({penalidadeDif:{}}));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));w.console.log=()=>{};w.eval(code);return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  let w=mk(); let g=await w.__uoAuto._escolherTodas(30);
  t('sem herança escolhe o melhor (Brig1): '+(g&&g.lider), g&&g.lider==='Brig1');
  w=mk({herdarGrupo:{lider:'Brig2',usuario:false,t:Date.now()}}); g=await w.__uoAuto._escolherTodas(30);
  t('com herança vai para o grupo herdado (Brig2): '+(g&&g.lider), g&&g.lider==='Brig2'&&g.herdado);
  w=mk({herdarGrupo:{lider:'Brig2',usuario:false,t:Date.now()-40*60e3}}); g=await w.__uoAuto._escolherTodas(30);
  t('herança expira em 30 min', g&&g.lider==='Brig1');
  w=mk({},'09:32:08'); const ts=w.__uoAuto._hmParaTs('09:33');
  t('linha "09:33" lida às 09:32:08 é de ontem', w.Date.now()-ts>23*36e5);
  t('linha "09:31" lida às 09:32:08 é de hoje', w.Date.now()-w.__uoAuto._hmParaTs('09:31')<2*60e3);
  const gu={tag:'LC',membros:[],missoes:[{id:'ratman',feita:false,criaturas:['Ratman']}],t:Date.now()};
  w=mk({'guilda.ZeMarreta':gu},null,18); let mc=w.__uoAuto._melhorCaca(18);
  t('nível 18: missão não vira caçada solo', !mc||!mc.missao);
  w=mk({'guilda.ZeMarreta':gu},null,35,'ZeMarreta'); w.__uoAuto.set({focarMissoes:true}); mc=w.__uoAuto._melhorCaca(35);
  t('(missões ligadas) nível 35: missão continua primeiro na caçada própria', !!(mc&&mc.missao));
  w=mk({},null,30,'ZeMarreta',true); g=await w.__uoAuto._escolherTodas(30);
  t('v5.9.23: grupo com "Costs: ON" é ignorado (escolhe '+(g&&g.lider)+')', g&&g.lider!=='Caro');
  w=mk({},null,30,'ZeMarreta',false,true); g=await w.__uoAuto._escolherTodas(30);
  t('v6.0: XP primeiro: grupo de XP maior vence o amigo forte (Kxota 87): '+(g&&g.lider), g&&g.lider==='Brig1');
  w=mk({amigos:[]},null,30,'ZeMarreta',false,true); w.__uoAuto.set({amigos:[],guildaPrioridade:false}); g=await w.__uoAuto._escolherTodas(30);
  t('v5.9.25: líder 15 para nível 30 é descartado: '+(g&&g.lider), g&&g.lider!=='Fraco');
  w=mk({'guilda.ZeMarreta':gu},null,35,'ZeMarreta'); mc=w.__uoAuto._melhorCaca(35);
  t('v6.0 (padrão): missão não decide a caçada própria', !(mc&&mc.missao));
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
