// v6.8: aviso 'pouco' do jogo só vale se o estoque durar menos de 1 h; o gatilho da saída é registrado
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=()=>{const dom=new JSDOM('<body><div><div class="chrome-portrait-wrap">1</div>\nMinamotonoTame</div></body>',{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.eval(code);
  w.localStorage.setItem('uoAuto.arma.MinamotonoTame',JSON.stringify('Copperwood copperwood bow'));
  w.localStorage.setItem('uoAuto.consumo.MinamotonoTame',JSON.stringify({ult:null,taxa:{arrow:727}}));return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  const w=mk();const f=(sup)=>w.__uoAuto._precisaRepor(sup,true);
  let r=f({arrow:{qtd:1500,pouco:true}}); t('1500 flechas (~2 h) com aviso do jogo: não sai',r.r===false);
  r=f({arrow:{qtd:1160,pouco:true}}); t('1160 flechas (~1,6 h) com aviso do jogo: não sai',r.r===false);
  r=f({arrow:{qtd:500,pouco:true}}); t('500 flechas (<1 h) com aviso do jogo: sai',r.r===true && /arrow 500/.test(r.g) && /aviso do jogo/.test(r.g));
  r=f({arrow:{qtd:300,pouco:false}}); t('300 flechas (<30 min), sem aviso: sai',r.r===true && /arrow 300/.test(r.g));
  r=f({arrow:{qtd:20,pouco:false}}); t('menos de 30 flechas: sai e registra a regra da arma',r.r===true && /menos de 30/.test(r.g));
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
