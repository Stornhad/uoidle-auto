const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">32</div>\nHahmedHasheed</div><div class="gump-frame npcs-gump"><button class="gump-frame-close">x</button><button data-npc="mina">Miner Miner</button><button data-npc="fazenda">Farmer Farmer</button><button data-npc="couro">Leatherworker Leatherworker "Your leather is ready to collect!" (26)</button><button data-npc="lenhador">Lumberjack</button></div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});
const w=dom.window;Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});w.console.log=()=>{};w.eval(code);
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 const r=await w.__uoAuto._workersProntos(); t('lista de NPCs: só o couro está pronto: '+JSON.stringify(r), JSON.stringify(r)==='["couro"]');
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
