// v6.5: personagem fora de rotação não entra nem no fallback "todos travados"
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const btn=(n,l,c)=>`<button class="char-enter" data-n="${n}"><span>${n}</span>\n<span>Level ${l}</span>\n<span>${c}</span>\n<span>Enter</span></button>`;
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  const dom=new JSDOM(`<body>${btn('HahmedHasheed',35,'Warrior')}${btn('Elentari',73,'Warrior')}${btn('MagoMerDin',57,'Mage')}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  const S=(k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));const now=Date.now();
  S('cfg',{foraRotacao:['HahmedHasheed'],energiaMinimaVoltar:20});S('escolher',true);S('ativo','MagoMerDin');S('semEquip.MagoMerDin',now);S('zerados',{Elentari:now});
  let clicado=null;w.console.log=()=>{};w.eval(code);w.document.querySelectorAll('button.char-enter').forEach(b=>b.addEventListener('click',()=>{clicado=b.dataset.n}));
  const sl=w.setTimeout;w.setTimeout=(f,ms)=>sl(f,0);
  await Promise.race([w.__uoAuto._entrar(),new Promise(r=>setTimeout(r,4000))]);
  t('todos travados: não entra com o Hasheed (entrou com '+clicado+')', clicado && clicado!=='HahmedHasheed');
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
