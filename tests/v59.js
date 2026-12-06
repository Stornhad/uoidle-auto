const {JSDOM}=require('jsdom');const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(html,ls={})=>{const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
 Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
 for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,typeof v==='string'?v:JSON.stringify(v));w.eval(code);return w;};
const TIP=`Terathan Drone\nHit points\n258–285\nExperience\n94\nGroup creatures\nTerathan Drone\nTerathan Warrior\nfrom Médio\nTerathan Avenger\nfrom Difícil\nSESSIONS\n\tLast\tRecord\nSolo\t76.8K XP/h · 46.5K gp/h\t124.4K XP/h · 24.7K gp/h\nParty\t126.3K XP/h · 86.3K gp/h\t235.4K XP/h · 89.4K gp/h`;
const B={ts:Date.now(),dados:{
 TERATHANS:{card:'terathandrone',criaturas:[{nome:'Terathan Drone',rec:50,dif:'trivial',xp:94},{nome:'Terathan Warrior',rec:75,dif:'medio',xp:171}]},
 ORCS:{card:'orc',criaturas:[{nome:'Orc',rec:15,dif:'trivial',xp:39},{nome:'Orc Captain',rec:20,dif:'medio',xp:50},{nome:'Orcish Mage',rec:25,dif:'dificil',xp:60}]},
 UNDEAD:{card:'zombie',criaturas:[{nome:'Zombie',rec:5,dif:'trivial',xp:21},{nome:'Spectre',rec:15,dif:'trivial',xp:37}]},
 ELEMENTALS:{card:'airelemental',criaturas:[{nome:'Air Elemental',rec:25,dif:'trivial',xp:57}]},
 RATS:{card:'rat',criaturas:[{nome:'Rat',rec:1,dif:'trivial',xp:10}]}}};
for(let i=0;i<6;i++)B.dados['X'+i]={card:null,criaturas:[]};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 let w=mk('',{bestiario:B});const A=w.__uoAuto;
 const s=A._lerTip(TIP);t('lê sessões: party último 126300',s.party.ult===126300&&s.party.rec===235400&&s.solo.ult===76800);
 t('sessão vazia (—) vira null',A._lerTip('SESSIONS\nSolo\t—\t—\nParty\t—\t—').solo.ult===null);
 const gc=A._lerCriaturas(TIP);t('criaturas do card com dificuldade',gc.length===3&&gc[1].dif==='medio'&&gc[2].dif==='dificil');
 t('solo evita elementais',A._soloEvita('ELEMENTALS','trivial','airelemental'));
 t('solo evita Orc em qualquer dificuldade (v5.9.18) e Rat médio não',A._soloEvita('ORCS','dificil','orc')&&A._soloEvita('ORCS','trivial','orc')&&!A._soloEvita('RATS','medio','rat'));
 t('sem dados do card: família inteira (Spectre bloqueia undead trivial)',A._soloEvita('UNDEAD','trivial','zombie'));
 w=mk('',{bestiario:B,mobsCard:{zombie:[{nome:'Zombie',dif:'trivial'},{nome:'Ghoul',dif:'medio'},{nome:'Wraith',dif:'dificil'}]}});
 t('com dados do card: zombie trivial liberado, difícil bloqueado (Wraith)',!w.__uoAuto._soloEvita('UNDEAD','trivial','zombie')&&w.__uoAuto._soloEvita('UNDEAD','dificil','zombie'));
 // XP esperado: sem medição usa XP/kill; com medição usa o medido limitado
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>',{bestiario:B});
 const semMed=w.__uoAuto.xpHora('TERATHANS','trivial');t('sem medição: Terathan > Orc',semMed>w.__uoAuto.xpHora('ORCS','trivial'));
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>',{bestiario:B,'sessoesMob.Stornhad':{ts:Date.now(),dados:{terathandrone:{party:{ult:126300}},orc:{party:{ult:114400}},zombie:{party:{ult:20700}},rat:{party:{ult:721000}}}}});
 const xr=w.__uoAuto.xpHora('RATS','trivial'),xt=w.__uoAuto.xpHora('TERATHANS','trivial');
 t(`recorde estranho do Rat limitado (${Math.round(xr)}) abaixo de Terathan (${Math.round(xt)})`,xr<xt);
 // ordem de grupos: dois estranhos com 3+, Terathan vs Zombie -> Terathan; amigo vence
 const card=(lider,n,mob,dif='Trivial')=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-arte" data-tip="${mob}"></div><div class="hunt-lfg-card-head"><strong>${lider}</strong><span class="hunt-lfg-vagas">${n}/6</span></div><div class="hunt-lfg-regras">${dif}</div><button>Ask</button></div>`;
 const ls={bestiario:B,cfg:{amigos:['Kxota'],amigosSemLimite:true,guildaPrioridade:false,margemGrupo:10},'sessoesMob.Stornhad':{ts:Date.now(),dados:{terathandrone:{party:{ult:126300}},zombie:{party:{ult:20700}},orc:{party:{ult:114400}}}}};
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>'+card('Zed',4,'Zombie')+card('Tera',3,'Terathan Drone'),ls);
 let g=await w.__uoAuto._escolherTodas(45);t('grupos 3+: maior XP vence (Terathan) mesmo com menos gente: '+(g&&g.lider),g&&g.lider==='Tera');
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>'+card('Kxota',3,'Orc')+card('Tera',4,'Terathan Drone'),ls);
 g=await w.__uoAuto._escolherTodas(30);t('amigo continua primeiro: '+(g&&g.lider),g&&g.lider==='Kxota');
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>'+card('Duo',2,'Terathan Drone')+card('Trio',3,'Orc'),ls);
 g=await w.__uoAuto._escolherTodas(30);t('segurança: grupo de 3+ vence grupo de 2 com mais XP: '+(g&&g.lider),g&&g.lider==='Trio');
 w=mk('<div><div class="chrome-portrait-wrap">45</div>\nStornhad</div>'+card('Solo1',1,'Air Elemental'),ls);
 g=await w.__uoAuto._escolherTodas(45);t('não entra a 2 em elementais',!g);
 // melhorCaca nunca elementais
 w=mk('<div><div class="chrome-portrait-wrap">30</div>\nStornhad</div>',{bestiario:B});
 const mc=w.__uoAuto.melhorCaca();t('caça própria nível 30: '+(mc&&mc.fam+'/'+mc.dif),mc&&mc.fam!=='ELEMENTALS'&&!(mc.fam==='ORCS'&&mc.dif==='dificil'));
 // diário + retomar
 w=mk('<div class="chrome-id-boss"></div>',{bestiario:B});
 w.__uoAuto.pausar();w.__uoAuto.retomar();const d=w.__uoAuto.diario();
 t('diário registra pausa e retomada',d.eventos.some(e=>/pausa:/.test(e))&&d.eventos.some(e=>/retomada:/.test(e)));
 t('lista de dias',w.__uoAuto.dias().length===1);
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
