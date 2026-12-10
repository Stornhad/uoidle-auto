// v6.4: janela de morte marca a morte na hora e o teleporte para o líder espera (Elentari morreu 2x em 1 min)
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(janela)=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">73</div>\nElentari</div><div class="gump-frame">${janela?'<div role="dialog">You died (Juka Mage). Back to town in 5s… <button>OK</button></div>':''}<button id="tp">Teleport</button></div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.__tp=0;w.console.log=()=>{};w.eval(code);w.document.getElementById('tp').addEventListener('click',()=>w.__tp++);return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  let w=mk(true); await w.__uoAuto._prompts();
  t('janela de morte marca t.morteJanela', +w.localStorage.getItem('uoAuto.t.morteJanela.Elentari')>0);
  t('janela de morte marca virtudes pendentes', !!w.localStorage.getItem('uoAuto.virtPend.Elentari'));
  t('não teleportou logo depois da morte', w.__tp===0);
  w=mk(false); await w.__uoAuto._prompts();
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
