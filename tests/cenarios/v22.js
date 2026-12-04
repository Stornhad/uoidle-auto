const {JSDOM}=require('jsdom');const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'..','..','uoidle-auto.user.js'),'utf8');
const mk=(html,ls={})=>{const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
 w.HTMLElement.prototype.getBoundingClientRect=function(){return {x:0,y:0,width:10,height:10}};Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
 for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,typeof v==='string'?v:JSON.stringify(v));w.eval(code);return w;};
const last=(w,n=1)=>w.__uoAuto.logs.slice(-n).map(l=>'   '+l.slice(15,220)).join('\n');
(async()=>{
 // 1. reparo
 let w=mk('');const v=w.__uoAuto._valeReparar;
 console.log('1. reparo');
 console.log('   pouco gasto (290/300, 270/300):',JSON.stringify(v('Durability 290/300 → 270/270 Durability 270/300 → 270/270')));
 console.log('   média baixa (100/300, 90/300):',JSON.stringify(v('Durability 100/300 → 270/270 Durability 90/300 → 270/270')));
 console.log('   uma peça em 10%, outra cheia:',JSON.stringify(v('Durability 30/300 → 270/270 Durability 290/300 → 270/270')));
 console.log('   sem leitura:',JSON.stringify(v('Repair all (3) · 334')));
 // 2. paginação + offline
 console.log('2. grupos em páginas');
 const card=(lider,n,off)=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-arte" data-tip="Terathan Warrior"></div><div class="hunt-lfg-card-head"><strong>${lider}</strong><span class="hunt-lfg-vagas">${n}/6</span>${off?'<span class="hunt-lfg-tag is-offline">offline farm</span>':''}</div><div class="hunt-lfg-regras">Medium</div><button>Ask to join</button></div>`;
 const pags=[[card('Estranho1',2),card('Estranho2',3)],[card('Kxota',5,true),card('Yuri KC',4)]];
 w=mk(`<div id="lista"></div><div data-hunt-lfg-paginas><button id="prev">‹</button><span></span><button id="next">›</button></div>`,{cfg:{amigos:['Kxota','Yuri KC'],amigosSemLimite:true,guildaPrioridade:false},bestiario:{ts:Date.now(),dados:{TERATHANS:{card:'terathandrone',criaturas:[{nome:'Terathan Warrior',rec:75,dif:'medio',xp:171}]}}}});
 let pg=0;const d=w.document;const render=()=>{d.getElementById('lista').innerHTML=pags[pg].join('');d.getElementById('prev').disabled=pg===0;d.getElementById('next').disabled=pg===pags.length-1};render();
 d.getElementById('prev').addEventListener('click',()=>{if(pg>0){pg--;render()}});d.getElementById('next').addEventListener('click',()=>{if(pg<pags.length-1){pg++;render()}});
 const g=await w.__uoAuto._escolherTodas(40);console.log('   escolhido:',g&&g.lider,'| página atual:',pg,'| botão pertence ao card certo:',!!g&&g.botao.closest('.hunt-lfg-card').querySelector('strong').textContent===g.lider);
 // 3. fila
 console.log('3. fila do servidor');
 w=mk(`<div class="chrome-id-boss"></div><div><div class="chrome-portrait-wrap">30</div>\nJuggernaut</div><div data-hunt-fila><p><strong>In the hunt queue</strong> — 1 of 7</p><p>Waiting for a free instance</p></div>`,{bestiario:{ts:Date.now(),dados:Object.fromEntries([...Array(12)].map((_,i)=>['F'+i,{card:'c'+i,criaturas:[]}]))},chars:[{nome:'Juggernaut',nivel:30}]});
 await w.__uoAuto.tick();console.log(last(w,2));const b=[...w.document.querySelectorAll('div')].find(e=>/fila do servidor/.test(e.textContent)&&e.childElementCount===0);console.log('   selo:',b&&b.textContent);
 // 4. rendimento baixo
 console.log('4. rendimento baixo');
 const now=Date.now();
 w=mk(`<div class="hunt-stop"></div><div><div class="chrome-portrait-wrap">43</div>\nMagoMerDin</div>`,{'xp.hist':[{nome:'MagoMerDin',nivel:43,fam:'RATS',grupo:1,min:30,ganho:2.8,ts:now-35*60e3},{nome:'MagoMerDin',nivel:43,fam:'RATS',grupo:1,min:30,ganho:2.7,ts:now-5*60e3}]});
 const r=await w.__uoAuto._rend('MagoMerDin');console.log('   agiu:',r);console.log(last(w));console.log('   família evitada:',w.localStorage.getItem('uoAuto.famFraca.MagoMerDin')?.includes('RATS'));
 w=mk(`<div class="hunt-stop"></div><div><div class="chrome-portrait-wrap">43</div>\nStornhad</div>`,{'xp.hist':[{nome:'Stornhad',nivel:43,fam:'TERATHANS',grupo:6,min:30,ganho:60,ts:now-35*60e3},{nome:'Stornhad',nivel:43,fam:'TERATHANS',grupo:6,min:30,ganho:70,ts:now-5*60e3}]});
 console.log('   Terathans a 130%/h, agiu:',await w.__uoAuto._rend('Stornhad'));
 process.exit(0);})();
