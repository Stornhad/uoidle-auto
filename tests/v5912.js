const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">45</div>\nMinamotonoTame</div><div class="chrome-id-boss"></div><div class="gump-frame inventory-gump"><button class="gump-frame-close">×</button></div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});
const w=dom.window;Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
w.document.addEventListener('click',e=>{if(e.target.classList.contains('gump-frame-close'))e.target.closest('.gump-frame').remove();},true);
w.localStorage.setItem('uoAuto.pausado','false');w.console.log=()=>{};w.eval(code);
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 // durante o ciclo, o "script" abre a lista de NPCs e a janela da mina
 const orig=w.__uoAuto.tick; const abrir=()=>{for(const c of ['npcs-gump','mina-gump couro-gump']){const g=w.document.createElement('div');g.className='gump-frame '+c;g.innerHTML='<button class="gump-frame-close">×</button>';w.document.body.appendChild(g);}};
 w.document.body.addEventListener('abrir',abrir); setTimeout(abrir,5); await w.__uoAuto.tick(); 
 t('fecha NPCs e coleta abertas no ciclo', !w.document.querySelector('.npcs-gump') && !w.document.querySelector('.mina-gump'));
 t('mantém a mochila que já estava aberta', !!w.document.querySelector('.inventory-gump'));
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
