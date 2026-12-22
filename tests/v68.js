// v6.8: aviso 'pouco' do jogo não decide sozinho (v8.9: só com menos da metade da meta fixa; o consumo não conta); o gatilho da saída é registrado
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=()=>{const dom=new JSDOM('<body><div><div class="chrome-portrait-wrap">1</div>\nMinamotonoTame</div></body>',{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.eval(code);
  w.localStorage.setItem('uoAuto.arma.MinamotonoTame',JSON.stringify('Copperwood copperwood bow'));
  w.localStorage.setItem('uoAuto.consumo.MinamotonoTame',JSON.stringify({ult:null,taxa:{arrow:727}}));return w;};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  const w=mk();const f=(sup)=>w.__uoAuto._precisaRepor(sup,true);
  let r=f({arrow:{qtd:1500,pouco:true}}); t('1500 flechas com aviso do jogo: não sai',r.r===false);
  r=f({arrow:{qtd:1160,pouco:true}}); t('1160 flechas com aviso do jogo: não sai',r.r===false);
  r=f({arrow:{qtd:499,pouco:true}}); t('v8.9: 499 flechas (menos da metade da meta 1000) com aviso do jogo: sai',r.r===true && /arrow 499/.test(r.g) && /aviso do jogo/.test(r.g));
  r=f({arrow:{qtd:300,pouco:false}}); t('v8.9: 300 flechas sem aviso: não sai (gatilho 250, mesmo gastando 727/h)',r.r===false);
  r=f({arrow:{qtd:249,pouco:false}}); t('v8.9: 249 flechas sem aviso: sai',r.r===true && /arrow 249 < 250/.test(r.g));
  r=f({arrow:{qtd:20,pouco:false}}); t('menos de 30 flechas: sai e registra a regra da arma',r.r===true && /menos de 30/.test(r.g));
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
