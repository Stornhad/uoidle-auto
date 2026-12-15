const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(html,ls={},quota)=>{const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
 Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){let e=this;while(e){if(e.classList&&e.classList.contains('oculto'))return null;e=e.parentElement;}return this.parentNode}});
 Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.offsetParent===null?'':this.textContent}});
 for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,typeof v==='string'?v:JSON.stringify(v));
 if(quota){const orig=w.Storage.prototype.setItem;let tot=()=>Object.keys(w.localStorage).reduce((a,k)=>a+w.localStorage.getItem(k).length,0);w.Storage.prototype.setItem=function(k,v){const old=(this.getItem(k)||'').length;if(tot()-old+String(v).length>quota)throw new Error('QuotaExceededError');return orig.call(this,k,v);};}
 w.console.log=()=>{};w.console.warn=()=>{};w.eval(code);return w;};
const P='<div><div class="chrome-portrait-wrap">31</div>\nHahmedHasheed</div>';
const party=(oculto)=>`<div class="gump-frame party-gump ${oculto?'oculto':''}"><button class="party-sair">Leave</button><div class="party-slot-card is-lead"><strong class="friends-nome">Jet ★</strong> Lv. 70</div><div class="party-slot-card"><strong class="friends-nome">Leia</strong></div><div class="party-slot-card"><strong class="friends-nome">HahmedHasheed</strong></div><div class="party-slot-card">locked</div></div>`;
const solo=`<div class="gump-frame party-gump oculto"><div class="party-slot-card is-lead"><strong class="friends-nome">HahmedHasheed ★</strong></div><div class="party-slot-card">locked</div></div>`;
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
 let w=mk(P+party(true));let g=w.__uoAuto._grupo();t('janela oculta: tamanho 3 '+JSON.stringify(g),g.tamanho===3&&g.lider==='Jet'&&g.souLider===false&&g.emGrupo===true);
 w=mk(P+party(false));g=w.__uoAuto._grupo();t('janela visível: igual',g.tamanho===3&&g.souLider===false);
 w=mk(P+solo);g=w.__uoAuto._grupo();t('sozinho (líder da própria): '+JSON.stringify(g),g.tamanho===1&&g.souLider===true);
 // quota: enche com lixo do "jogo" e muitos logs
 const big='x'.repeat(200000); const logs=Array.from({length:1500},(_,i)=>'04/12 06:00:00 linha '+i+' '+'y'.repeat(100));
 w=mk(P,{log:JSON.stringify(logs),jogoGrande:big},390000); try{w.localStorage.setItem('jogo',big);}catch(e){}
 let erro=null; try{ for(let i=0;i<50;i++) w.__uoAuto.set({teste:i}); }catch(e){erro=e.message}
 t('armazenamento cheio não derruba: '+(erro||'sem erro'),!erro);
 {const lg=JSON.parse(w.localStorage.getItem('uoAuto.log')),n=lg.length; t('log podado para caber ('+n+') (v7.3: corta pela metade, não mais para 400)',n<1500&&n>=400&&/config atualizada/.test(lg[n-1]));}
 console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
