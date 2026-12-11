// v6.6: liga 'Apenas ativas' na lista de grupos públicos
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(html,cfg)=>{const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  if(cfg)w.localStorage.setItem('uoAuto.cfg',JSON.stringify(cfg));w.console.log=()=>{};w.eval(code);
  w.document.querySelectorAll('[role=switch]').forEach(b=>b.addEventListener('click',()=>{b.setAttribute('aria-checked',b.getAttribute('aria-checked')==='true'?'false':'true')}));return w;};
const H=(a,g)=>`<div class="f"><span>Apenas Ativas</span><button role="switch" id="a" aria-checked="${a}"></button></div><div class="f"><span>Apenas Guilda</span><button role="switch" id="g" aria-checked="${g}"></button></div>`;
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  let w=mk(H(false,false)); w.setTimeout=(f)=>f(); await w.__uoAuto._soAtivas();
  t("liga 'Apenas Ativas'", w.document.getElementById('a').getAttribute('aria-checked')==='true');
  t("não mexe em 'Apenas Guilda'", w.document.getElementById('g').getAttribute('aria-checked')==='false');
  await w.__uoAuto._soAtivas(); t('segunda chamada não desliga', w.document.getElementById('a').getAttribute('aria-checked')==='true');
  w=mk(H(false,false),{soAtivas:false}); await w.__uoAuto._soAtivas(); t('cfg.soAtivas=false não liga', w.document.getElementById('a').getAttribute('aria-checked')==='false');
  w=mk(H(true,false).replace('Apenas Ativas','Only active')); await w.__uoAuto._soAtivas(); t('já ligado (EN): continua ligado', w.document.getElementById('a').getAttribute('aria-checked')==='true');
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
