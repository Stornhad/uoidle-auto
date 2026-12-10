// v5.9.26: faixa de nível do líder, penalidade do jogo, grupo só de outra guilda, ficha do jogo na caçada própria, lista de amigos
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const B={ts:Date.now(),dados:{RATMEN:{card:'ratman',criaturas:[{nome:'Ratman',rec:15,dif:'trivial',xp:39},{nome:'Ratman Archer',rec:20,dif:'medio',xp:50}]},BRIGANDS:{card:'brigand',criaturas:[{nome:'Brigand',rec:20,dif:'trivial',xp:55},{nome:'Executioner',rec:25,dif:'medio',xp:80}]}}};
const card=(lider,n,mob,dif,extra='')=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-arte" data-tip="${mob}"></div><div class="hunt-lfg-card-head"><strong>${lider}</strong><span class="hunt-lfg-vagas">${n}/6</span></div><div class="hunt-lfg-regras"><img src="/hunt/dif${dif}.png">${extra}</div><button>Ask to join</button></div>`;
const mk=(cards,{ls={},nivel=30,nome='ZeMarreta',extra=''}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}</div><div class="gump-frame hunt-gump"><div id="lista">${cards}</div></div>${extra}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});
  const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.localStorage.setItem('uoAuto.bestiario',JSON.stringify(B));w.localStorage.setItem('uoAuto.cfg',JSON.stringify({penalidadeDif:{},amigos:[],guildaPrioridade:false}));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));w.console.log=()=>{};w.eval(code);return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  let w=mk(card('Fora',5,'Brigand',3,'<span class="hunt-lfg-tag is-linha is-fora" data-lfg-faixa="50-80">Level 50–80</span>')+card('Dentro',3,'Brigand',3,'<span class="hunt-lfg-tag is-linha" data-lfg-faixa="20-40">Level 20–40</span>'));
  let g=await w.__uoAuto._escolherTodas(30);
  t('fora da faixa do líder é ignorado: '+(g&&g.lider), g&&g.lider==='Dentro');
  w=mk(card('Pen60',5,'Brigand',3,'<span class="hunt-lfg-tag is-penalidade" data-lfg-pen="60">−60%</span>')+card('Limpo',3,'Brigand',3));
  g=await w.__uoAuto._escolherTodas(30);
  t('penalidade 60% (acima do teto 40) é ignorada: '+(g&&g.lider), g&&g.lider==='Limpo');
  w=mk(card('Pen30',3,'Brigand',3,'<span class="hunt-lfg-tag is-penalidade" data-lfg-pen="30">−30%</span>'));
  const c1=w.__uoAuto._infoCard(w.document.querySelector('.hunt-lfg-card'));
  w=mk(card('Pen0',3,'Brigand',3)); const c0=w.__uoAuto._infoCard(w.document.querySelector('.hunt-lfg-card'));
  t('penalidade 30% desconta 30% do XP esperado', c0.xph>0 && Math.abs(c1.xph/c0.xph-0.7)<1e-6 && c1.pen===30);
  w=mk(card('OutraG',5,'Brigand',3,'<span class="hunt-lfg-tag hunt-lfg-guilda-tag" data-lfg-guilda="XYZ">[XYZ]</span>')+card('Aberto',3,'Brigand',3),{ls:{'guilda.ZeMarreta':{tag:'LC',membros:[],missoes:[],t:Date.now()}}});
  g=await w.__uoAuto._escolherTodas(30);
  t('grupo só de outra guilda é ignorado: '+(g&&g.lider), g&&g.lider==='Aberto');
  w=mk(card('MinhaG',3,'Brigand',3,'<span class="hunt-lfg-tag hunt-lfg-guilda-tag" data-lfg-guilda="LC">[LC]</span>'),{ls:{'guilda.ZeMarreta':{tag:'LC',membros:[],missoes:[],t:Date.now()}}});
  g=await w.__uoAuto._escolherTodas(30);
  t('grupo só da minha guilda é aceito', g&&g.lider==='MinhaG');
  // ficha do jogo: rec alta derruba a caçada própria
  w=mk('',{nivel:40});let mc=w.__uoAuto._melhorCaca(40);const antes=mc&&mc.card+'/'+mc.dif;
  w=mk('',{nivel:40,ls:{fichaRec:{[mc.card+'|'+mc.dif]:{rec:60,indisp:false,ts:Date.now()}}}});let mc2=w.__uoAuto._melhorCaca(40);
  t('ficha do jogo com rec 60 tira '+antes+' do nível 40 (agora '+(mc2&&mc2.card+'/'+mc2.dif)+')', !mc2 || (mc2.card+'/'+mc2.dif)!==antes);
  w=mk('',{nivel:40,ls:{fichaRec:{[mc.card+'|'+mc.dif]:{rec:10,indisp:false,ts:Date.now()-4*864e5}}}});
  t('ficha com mais de 3 dias é ignorada', !w.__uoAuto._fichaAlta(mc.card,mc.dif,40));
  // lista de amigos
  const amigos=`<div class="gump-frame"><div class="friends-row"><span class="friends-ponto friends-ponto-on"></span><span class="friends-nome">Kxota [SA]</span><span class="friends-onde" data-amigo-onde="caca">Hunting: Khaldun</span><span class="friends-lv">87</span></div><div class="friends-row"><span class="friends-ponto"></span><span class="friends-nome">KillJoy</span><span class="friends-lv">60</span></div><button class="gump-frame-close"></button></div>`;
  w=mk('',{extra:amigos,ls:{'amigosOnline.ZeMarreta':{t:Date.now()-60e3,lista:[]}}}); await w.__uoAuto.lerAmigos();
  const ao=JSON.parse(w.localStorage.getItem('uoAuto.amigosOnline.ZeMarreta'));const gat=JSON.parse(w.localStorage.getItem('uoAuto.gatilhoReavaliar')||'null');
  t('amigos lidos: Kxota online caçando em Khaldun, KillJoy offline', ao.lista.length===2&&ao.lista[0].nome==='Kxota'&&ao.lista[0].on&&ao.lista[0].dg==='Khaldun'&&ao.lista[0].lv===87&&!ao.lista[1].on);
  t('amigo que começou a caçar dispara a reavaliação', gat&&/Kxota/.test(gat.motivo));
  // diálogo de grupo público: custos ON -> desliga; só guilda ON -> desliga; faixa mínima = nível - 25
  const dlg=`<div class="hunt-lfg-confirm-publica"><div class="hunt-lfg-confirm-cel">Cost share<button role="switch" aria-checked="true" id="sc"></button></div><div class="hunt-lfg-confirm-cel">Only guild<button role="switch" aria-checked="true" id="sg"></button></div><div class="hunt-lfg-confirm-cel"><div class="party-faixa" data-party-faixa><div class="party-faixa-linha"><label><button role="switch" aria-checked="false" id="sm"></button></label><input type="number" data-party-faixa-min value="1"></div><div class="party-faixa-linha"><input type="number" data-party-faixa-max value="68"></div></div></div></div>`;
  w=mk('',{nivel:48,extra:dlg});const d=w.document;const cl={};for(const id of['sc','sg','sm'])d.getElementById(id).addEventListener('click',()=>{cl[id]=1;const b=d.getElementById(id);b.setAttribute('aria-checked',String(b.getAttribute('aria-checked')!=='true'))});
  const fx=await w.__uoAuto._ajustarConfirm(48);
  t('diálogo: custos e só guilda desligados, mínimo ligado em 23 (máx 68 mantido): '+JSON.stringify(fx), cl.sc&&cl.sg&&cl.sm&&fx.min==='23'&&fx.max==='68');
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
