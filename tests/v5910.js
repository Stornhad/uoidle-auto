const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
// loja do Tailor com 3 itens; um tooltip VELHO (arco 77/270) já aberto na tela
const html=`<div><div class="chrome-portrait-wrap">45</div>\nMinamotonoTame</div><div class="item-tooltip">Bow | durability 77 / 270</div><div class="gump-frame city-shop-gump"><button data-loja-item="reparar1" data-d="290/300">i</button><button data-loja-item="reparar2" data-d="296/300">i</button><button data-loja-item="reparar3" data-d="299/300">i</button></div>`;
const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
w.HTMLElement.prototype.getBoundingClientRect=function(){return {x:0,y:0,width:10,height:10}};
// simula o jogo: mouseenter num item da loja mostra o tooltip dele; mouseleave em qualquer coisa esconde
w.document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('[data-loja-item]'); if(!b) return; w.document.querySelectorAll('.item-tooltip').forEach(x=>x.remove()); setTimeout(()=>{const t=w.document.createElement('div');t.className='item-tooltip';t.textContent='Studded | durability '+b.dataset.d.replace('/',' / ');w.document.body.appendChild(t);},150);},true);
w.document.addEventListener('mouseout',()=>{setTimeout(()=>w.document.querySelectorAll('.item-tooltip').forEach(x=>x.remove()),30);},true);
w.console.log=()=>{};w.eval(code);
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 const r=await w.__uoAuto._lerReparo(); t('ignora o tooltip velho do arco e lê as 3 peças (~98%): '+JSON.stringify(r), r&&r.n===3&&r.min>0.9&&!r.vale);
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
