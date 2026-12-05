const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(ls={})=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">34</div>\nHahmedHasheed</div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));w.console.log=()=>{};w.eval(code);return w;};
const B={ts:Date.now(),dados:{RATS:{card:'rat',criaturas:[{nome:'Rat',rec:1,dif:'trivial',xp:10},{nome:'Giant Rat',rec:8,dif:'medio',xp:20},{nome:'Alligator',rec:22,dif:'dificil',xp:60}]},BRIGANDS:{card:'brigand',criaturas:[{nome:'Brigand',rec:20,dif:'trivial',xp:55},{nome:'Executioner',rec:25,dif:'medio',xp:80},{nome:'Evil Mage',rec:30,dif:'dificil',xp:100}]}}};for(let i=0;i<10;i++)B.dados['X'+i]={card:null,criaturas:[]};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 const w=mk({bestiario:B}); const A=w.__uoAuto;
 const r1=A.xpHora('RATS','trivial'), r5=A.xpHora('RATS','dificil'), b5=A.xpHora('BRIGANDS','dificil');
 t(`leva maior rende mais (Rat trivial ${Math.round(r1)} < Rat difícil ${Math.round(r5)})`, r5>r1*3);
 t(`Brigand difícil rende mais que Rat difícil (${Math.round(b5)} > ${Math.round(r5)})`, b5>r5*1.5);
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
