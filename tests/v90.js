// v9.0 (SPEC-v9.0.md): R-v90-1 aviso na 1ª janela escondida; -2 vigia de ociosidade e de pausa; -3 diag(); -4 versão e documentação.
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8');const API89=JSON.parse(ler('api-v89.json')),API90=JSON.parse(ler('api-v90.json'));
const MIN=60e3,H=36e5;
/* Harness da v89 com três diferenças: relógio próprio desde o início (w.av), foco/visibilidade simulados (w.foco, w.escondida) e o ciclo de fundo desligado (stop) — o vigia roda pelo tick.
   mundo=false: tela de personagens (sem retrato e sem .chrome-id-boss). */
const mk=({nome='ZERO',nivel=60,classe='warrior',chars=null,hm='10:30',corpo='',cfg=null,ls={},energia='10h 0min',mundo=true,foco=true,escondida=false}={})=>{
  const m=mundo?`<div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div><span class="chrome-id-energia-tempo">${energia}</span>`:'';
  const dom=new JSDOM(`<body><main></main>${m}${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window,d=w.document;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.foco=foco;w.escondida=escondida;d.hasFocus=()=>w.foco;Object.defineProperty(d,'hidden',{get:()=>w.escondida});
  w.saida=[];w.console.log=x=>w.saida.push(String(x));w.console.warn=()=>{};
  let off=0;const n0=w.Date.now.bind(w.Date);w.Date.now=()=>n0()+off;w.av=ms=>{off+=ms;};
  const base={ultimoReload:Date.now()+1e10,chars:chars||[{nome,nivel,classe}],ativo:nome,...ls};for(const[k,v]of Object.entries(base))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
  w.localStorage.setItem('uoAuto.cfg',JSON.stringify({sentinelas:false,...cfg}));
  const DTF=w.Intl.DateTimeFormat;w.hm=hm;w.Intl.DateTimeFormat=function(l,o){const x=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second){const [hh,mm,ss='00']=w.hm.split(':');return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:ss}]};}return x;};
  w.cliques=0;d.addEventListener('click',()=>{w.cliques++;},true);
  w.fetches=[];w.fetch=async(u,o)=>{w.fetches.push({u,o});return {ok:true,status:204};};
  w.setInterval=()=>1;w.setTimeout=()=>1; // nenhum ciclo de fundo
  w.eval(code);w.u=w.__uoAuto;
  /* n minutos, um tick por minuto. Sem timers, o 1º tick fica preso na primeira espera do ciclo; os seguintes só passam pelo vigia (como durante uma rotina demorada) */
  w.min=(n,cada)=>{for(let i=0;i<n;i++){w.av(MIN);cada&&cada(i);w.u.tick();}};
  return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const OC=/ALERTA: ocioso há \d+ min/g,PA=/ALERTA: script pausado há \d+ min; retome ou ignore/g,JAN=/ALERTA: .*janela escondida ou minimizada/g;
const ultOc=w=>(LOG(w).split('\n').filter(x=>/ALERTA: ocioso/.test(x)).pop()||'');
const caca='<div class="gump-frame hunt-gump"><button class="hunt-stop">Stop</button></div>';
const pausa=(min=0,nome='ZERO')=>({pausado:true,pausaEstado:{t:Date.now()-min*MIN,cacando:false,nome}});
const DOIS=[{nome:'ZERO',nivel:60,classe:'warrior'},{nome:'Elentari',nivel:50,classe:'warrior'}];

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};let w;
  /* ---------- 0) versão, API, documentação ---------- */
  t('0 @version 9.0+ e constante interna igual',(()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=9;})());
  t('0 sem auto-update',!/@(updateURL|downloadURL)/.test(code));
  t('0 CHANGELOG: v9.0 congelada',/^## v9\.0 /m.test(ler('../CHANGELOG.md'))&&/v9\.0 = v8\.9 \+ vigia de ociosidade \+ aviso na 1ª janela escondida \+ diag\(\)\. Congelada: só correções de falha comprovada no log/.test(ler('../CHANGELOG.md')));
  t('0 README: seção Avisos externos',/## Avisos externos[\s\S]*webhookTipo: 'discord'[\s\S]*webhookChatId[\s\S]*testarWebhook\(\)/.test(ler('../README.md')));
  w=mk();{const ks=Object.keys(w.u);t('0 API = v8.9 + diag',API89.every(k=>ks.includes(k))&&ks.slice().sort().join()===API90.slice().sort().join()&&API90.length===API89.length+1);}

  /* ---------- 1) janela escondida ---------- */
  const preso=async(ls={})=>{const w=mk({hm:'10:30',mundo:false,escondida:true,foco:false,cfg:{webhookUrl:'https://exemplo.test/x',webhookTipo:'generico'},ls:{ultimoReload:0,...ls}});w.document.querySelector('main').textContent='Placing ZERO in the world';
    w.trava=()=>{w.u._vigia(true);w.av(5.1*MIN);w.u._vigia(true);};w.trava();return w;};
  w=await preso();t('1 1ª vez: ALERTA pedindo a janela visível, sem ligar a espera',N(w,/ALERTA: .*não carrega com a janela escondida ou minimizada: deixe a janela visível/g)===1&&J(w,'carregPreso').n===1&&!J(w,'esperarVisivel')&&N(w,/recarregando: carregamento preso/g)===1);
  t('1 o aviso vai ao webhook com keepalive (a página recarrega em seguida)',w.fetches.length===1&&/deixe a janela visível/.test(w.fetches[0].o.body)&&w.fetches[0].o.keepalive===true);
  w.av(10*MIN);w.trava();t('1 2ª vez em menos de 30 min: liga a espera e registra, sem 2º ALERTA',J(w,'carregPreso').n===2&&!!J(w,'esperarVisivel')&&N(w,JAN)===1&&N(w,/\(2ª vez\): volto para a tela/g)===1);
  w.av(30*MIN);w.trava();t('1 3ª vez depois de 30 min: novo ALERTA',J(w,'carregPreso').n===3&&N(w,JAN)===2);

  /* ---------- 2) vigia: motivos ---------- */
  w=mk({ls:pausa()});w.min(25);t('2a até 25 min: nada',N(w,OC)===0);w.min(2);t('2a pausado: ALERTA com os minutos da pausa',N(w,OC)===1&&/script pausado há 2\d min; retome ou ignore/.test(ultOc(w)));
  for(const [n,o] of [['document.hidden',{escondida:true}],['sem foco',{foco:false}]]){w=mk({mundo:false,...o});w.min(27);t(`2b tela de personagens, ${n}: janela escondida`,N(w,OC)===1&&/: janela escondida ou minimizada/.test(ultOc(w)));}
  w=mk({escondida:true,foco:false,energia:'0h 0min'});w.min(27);t('2b dentro do mundo a janela escondida não é o motivo',N(w,OC)===1&&!/janela escondida/.test(ultOc(w)));
  const zer=()=>({zerados:{Elentari:Date.now()},energiaChars:{Elentari:{min:0,t:Date.now()}}});
  w=mk({energia:'0h 0min',chars:DOIS,ls:zer()});w.min(27);t('2c todos sem energia',N(w,OC)===1&&/\(ZERO\): sem energia em todos/.test(ultOc(w)));
  w=mk({energia:'0h 0min',chars:DOIS,ls:{energiaChars:{Elentari:{min:600,t:Date.now()}}}});w.min(27);t('2c outro personagem com energia: não é esse o motivo',N(w,OC)===1&&!/sem energia em todos/.test(ultOc(w)));
  w=mk({energia:'5h 0min',chars:DOIS,ls:zer()});w.min(27);t('2c o atual com energia: não é esse o motivo',N(w,OC)===1&&!/sem energia em todos/.test(ultOc(w)));
  w=mk({mundo:false,chars:DOIS,ls:{zerados:{ZERO:Date.now(),Elentari:Date.now()}}});w.min(27);t('2c tela de personagens com a janela visível e todos zerados',/sem energia em todos/.test(ultOc(w)));
  w=mk();w.min(27,()=>S(w,'semGrupoEspera.ZERO',w.Date.now()));t('2d sem grupo seguro',N(w,OC)===1&&/: sem grupo seguro/.test(ultOc(w)));
  w=mk();w.min(27,i=>{if(i===20){S(w,'falhaItem.greatermana.ZERO',w.Date.now());w.u._log('greatermana: bloqueado nessa loja (Alchemy 80); não tento de novo por 6 h com ZERO');}});t('2e loja bloqueada, com o motivo do log',N(w,OC)===1&&/bloqueado: greatermana \(.*Alchemy 80/.test(ultOc(w)));
  w=mk();w.min(27,i=>{if(i===20)S(w,'t.alertaReparo.ZERO',w.Date.now());});t('2e reparo bloqueado',/'Repair all' bloqueado/.test(ultOc(w)));
  w=mk({ls:{'falhaItem.arrow':Date.now()-3*H,'falhaItem.bolt.Elentari':Date.now()+10*MIN}});w.min(27);t('2e falha antiga ou de outro personagem não é o motivo',N(w,OC)===1&&/motivo não identificado/.test(ultOc(w)));
  w=mk();w.min(5);w.u._log('MORTE (log do jogo): ZERO morreu para a troll');{const d=()=>Object.keys(w.localStorage).filter(k=>/^uoAuto\.dia\.\d/.test(k)).reduce((a,k)=>a+((JSON.parse(w.localStorage.getItem(k)).chars.ZERO||{}).mortes||0),0),a=d();w.min(22);t('2f não identificado: cita a última linha, sem contar a morte de novo no diário',/motivo não identificado; última linha do log: .*ZERO morreu para a troll/.test(ultOc(w))&&a===1&&d()===1);}
  w=mk({ls:{...pausa(),'semGrupoEspera.ZERO':Date.now()+H},energia:'0h 0min'});w.min(27);t('2 ordem: pausa vem antes dos outros',/: script pausado/.test(ultOc(w)));
  w=mk({energia:'0h 0min',ls:{'semGrupoEspera.ZERO':Date.now()+H}});w.min(27);t('2 ordem: energia vem antes de grupo',/sem energia em todos/.test(ultOc(w)));
  w=mk({ls:{'semGrupoEspera.ZERO':Date.now()+H,'falhaItem.arrow':Date.now()+MIN}});w.min(27);t('2 ordem: grupo vem antes de loja',/sem grupo seguro/.test(ultOc(w)));

  /* ---------- 3) vigia: quando não avisa ---------- */
  w=mk({corpo:caca});w.min(90);t('3 caçando: nada',N(w,OC)===0);
  w=mk();w.min(20);w.document.body.insertAdjacentHTML('beforeend',caca);w.min(1);w.document.querySelector('.hunt-gump').remove();w.min(24);{const a=N(w,OC);w.min(4);t('3 caçar zera o relógio (25 min seguidos)',a===0&&N(w,OC)===1);}
  w=mk();w.min(15);w.min(60,()=>S(w,'pausa.ZERO',w.Date.now()+5*MIN));{const a=N(w,OC);w.min(18);t('3 pausa de morte: não conta; depois o relógio continua',a===0&&N(w,OC)===1);}
  for(const hm of ['07:55','07:59','08:00','08:04','23:55']){w=mk({hm});w.min(60);t(`3 janela do boss ${hm}: nada`,N(w,OC)===0);}
  for(const hm of ['07:54','08:05','06:57','07:03']){w=mk({hm});w.min(27);t(`3 fora da janela do boss ${hm}: avisa`,N(w,OC)===1);}
  w=mk({hm:'07:57',cfg:{boss:false}});w.min(27);t('3 com o boss desligado a janela não vale',N(w,OC)===1);
  w=mk({hm:'07:50',mundo:false,foco:false});w.min(60);t('3 tela de personagens esperando o boss: nada',N(w,OC)===0);
  w=mk({mundo:false});w.min(60,()=>S(w,'ultimaTroca',w.Date.now()-MIN));t('3 troca de personagem em andamento: nada',N(w,OC)===0);
  w=mk({mundo:false});S(w,'trocaPend',{alvo:'ZERO',n:1,t:w.Date.now()+MIN});w.min(27);{const a=N(w,OC);w.min(12);t('3 troca pendente segura só 10 min',a===0&&N(w,OC)===1);}
  w=mk();w.min(20);w.min(9,()=>S(w,'consertando.ZERO',w.Date.now()));{const a=N(w,OC);w.min(9,()=>S(w,'consertando.ZERO',w.Date.now()));t('3 compra/reparo: não conta por até 10 min; depois conta',a===0&&N(w,OC)===1);}
  w=mk();w.min(20);w.av(3*H);w.min(20);t('3 computador dormindo (buraco de 3 h): recomeça a contar',N(w,OC)===0);
  w=mk();S(w,'dono',{id:'outra',t:Date.now()+1e10});w.min(60);t('3 aba em espera não avisa',N(w,OC)===0&&!J(w,'vigiaOcio'));
  w=mk({ls:{vigiaOcio:{ms:20*MIN,t:Date.now(),pausado:false,alerta:0}}});w.min(7);t('3 o tempo resiste à recarga da página',N(w,OC)===1);

  /* ---------- 4) limites ---------- */
  w=mk();w.min(80);{const a=N(w,OC);w.min(10);t('4 no máx. 1 por hora',a===1&&N(w,OC)===2);}
  w=mk({corpo:caca,ls:pausa()});w.min(29);{const a=N(w,PA);w.min(3);const b=N(w,PA);w.min(110);const c=N(w,PA);w.min(15);t('4 pausa longa (mesmo caçando à mão): avisa 1x aos 30 min e de novo 2 h depois',a===0&&b===1&&c===1&&N(w,PA)===2&&N(w,OC)===0);}
  w=mk({ls:pausa()});w.min(100);t('4 pausa parada: 1 ALERTA só por pausa (o de ociosidade conta)',N(w,OC)+N(w,PA)===1);w.min(60);t('4 …e mais um depois de 2 h',N(w,OC)+N(w,PA)===2);
  w=mk({hm:'08:02',corpo:caca,ls:pausa(29)});w.min(3);t('4 pausa longa avisa em qualquer horário, até na janela do boss',N(w,PA)===1);
  w=mk({ls:pausa(29)});w.min(3);w.u.retomar();w.min(20);t('4 retomar zera o relógio: nenhum aviso logo em seguida',N(w,PA)===1&&N(w,OC)===0);
  w=mk({ls:pausa()});w.min(24);w.u.retomar();w.min(10);{const a=N(w,OC);w.min(18);t('4 24 min de pausa não somam com o tempo depois de retomar',a===0&&N(w,OC)===1);}
  w=mk({ls:pausa(29)});w.min(3);w.u.retomar();w.u.pausar();w.min(1);S(w,'pausaEstado',{t:w.Date.now()-31*MIN});w.min(1);t('4 pausa nova: aviso novo',N(w,PA)===2);
  w=mk();w.u.tick();{const c=w.cliques,h=w.document.body.innerHTML.replace(/<div id="uoauto-badge"[\s\S]*?<\/div>/,'');w.min(27);t('4 o vigia não clica nem mexe na página',N(w,OC)===1&&w.cliques===c&&w.document.body.innerHTML.replace(/<div id="uoauto-badge"[\s\S]*?<\/div>/,'')===h);}

  /* ---------- 5) diag() ---------- */
  const foto=w=>JSON.stringify(Object.keys(w.localStorage).sort().map(k=>[k,w.localStorage.getItem(k)]));
  w=mk({chars:DOIS,corpo:caca+'<div class="inventory-gump">Backpack 120/400</div>',ls:{...pausa(12),energiaChars:{Elentari:{min:100,t:Date.now()}},cacaDoScript:{nome:'ZERO',fam:'MINOTAURS',t:Date.now()}},cfg:{webhookUrl:'https://exemplo.test/SEGREDO'}});
  for(const m of ['MORTE (log do jogo): ZERO morreu para a troll','trocando para ZERO','reabastecendo (teste)','ALERTA: teste','fim'])w.u._log(m);
  {const a=foto(w),c=w.cliques;w.saida.length=0;const r=w.u.diag(),j=JSON.parse(r);
    t('5 não escreve em localStorage nem clica',foto(w)===a&&w.cliques===c);
    t('5 devolve e imprime o mesmo JSON',w.saida.length===1&&w.saida[0]===r);
    t('5 campos',j.version===w.u.version&&j.pausado===true&&j.pausadoMin===12&&j.personagem==='ZERO'&&j.cacando===true&&/MINOTAURS/.test(j.onde)&&j.hidden===false&&j.hasFocus===true&&j.peso==='120/400'&&j.energiaMin.ZERO===600&&j.energiaMin.Elentari>=100&&j.webhookLigado===true);
    t('5 últimos de cada tipo',/morreu para a troll/.test(j.ultimos.morte)&&/trocando para ZERO/.test(j.ultimos.troca)&&/ALERTA: teste/.test(j.ultimos.ALERTA)&&/reabastecendo/.test(j.ultimos.loja));
    t('5 não mostra a URL do webhook',!/SEGREDO/.test(r));}
  w=mk({chars:[...Array(15)].map((_,i)=>({nome:'Personagem'+String(i).padStart(10,'x'),nivel:9,classe:'mage'}))});for(const m of ['MORTE (log do jogo): X morreu ','trocando para ','reabastecendo ','ALERTA: '])w.u._log(m+'"\\'.repeat(300));
  {const r=w.u.diag();t(`5 no máx. 1500 caracteres com log cheio (${r.length})`,r.length<=1500&&!!JSON.parse(r).ultimos.morte);}
  w=mk({mundo:false});{const a=foto(w),j=JSON.parse(w.u.diag());t('5 na tela de personagens',j.personagem===null&&j.cacando===false&&j.onde===null&&j.peso===null&&foto(w)===a);}
  w=mk({nome:'Placing ZERO in the world',chars:[]});{const a=foto(w);w.u.diag();t('5 nome ilegível (carregando): também não grava nada',foto(w)===a);}

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
