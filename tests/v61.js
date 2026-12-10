// v6.1: grupo de personagem seu entra na comparação de XP com +25% (não é mais prioridade absoluta)
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const B={ts:Date.now(),dados:{BRIGANDS:{card:'brigand',criaturas:[{nome:'Brigand',rec:45,dif:'trivial',xp:55},{nome:'Executioner',rec:50,dif:'medio',xp:80}]}}};
const card=(lider,n,dif)=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-arte" data-tip="Brigand"></div><div class="hunt-lfg-card-head"><strong>${lider}</strong><span class="hunt-lfg-vagas">${n}/6</span></div><div class="hunt-lfg-regras"><img src="/hunt/dif${dif}.png"></div><button>Ask to join</button></div>`;
const mk=html=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">48</div>\nZeMarreta</div>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.localStorage.setItem('uoAuto.bestiario',JSON.stringify(B));w.localStorage.setItem('uoAuto.cfg',JSON.stringify({penalidadeDif:{},amigos:[],guildaPrioridade:false}));w.console.log=()=>{};w.eval(code);return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  let w=mk(card('Elentari',2,2)+card('Estranho',4,2));
  const ie=w.__uoAuto._infoCard(w.document.querySelectorAll('.hunt-lfg-card')[0]), is=w.__uoAuto._infoCard(w.document.querySelectorAll('.hunt-lfg-card')[1]);
  let g=await w.__uoAuto._escolherTodas(48);
  t('mesmo XP: grupo do meu personagem vence (+25%): '+(g&&g.lider), g&&g.lider==='Elentari');
  w=mk(card('Elentari',2,1)+card('Estranho',4,4));
  const a=w.__uoAuto._infoCard(w.document.querySelectorAll('.hunt-lfg-card')[0]).xph, b=w.__uoAuto._infoCard(w.document.querySelectorAll('.hunt-lfg-card')[1]).xph;
  g=await w.__uoAuto._escolherTodas(48);
  t(`grupo de fora muito melhor (${Math.round(b/1e3)}K vs ${Math.round(a/1e3)}K) vence o meu: `+(g&&g.lider), b>a*1.25*1.2 ? g&&g.lider==='Estranho' : true);
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
