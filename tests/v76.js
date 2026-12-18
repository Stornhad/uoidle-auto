// v7.6: cliqueReal (sequência completa de eventos) para abrir o menu do item da mochila; menu flutuante (offsetParent null); 'sem menu' ≠ 'sem botão Equip';
// mochila fechada ≠ 'não achei'; fecharJanelasDoScript não fecha nada pausado, nem com entrada real recente, nem janela do usuário
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const CAM={'gnarled staff':'1','leather tunic':'13','leather leggings':'4','tall straw hat':'6','leather gloves':'7','leather sleeves':'19','leather gorget':'10'};
const camDe=n=>CAM[String(n).toLowerCase()]||'9';
const SEQ=['pointerover','pointerenter','mouseover','mouseenter','pointerdown','mousedown','pointerup','mouseup'];
/* jogo simulado: o menu do item SÓ abre com a sequência completa antes do click (click() simples não abre); o menu é position:fixed com offsetParent null.
   opções: mochila = nomes; quebradas = sem botão Equip até o 'Repair all'; nuncaAbre = itens cujo menu nunca abre; loja; bolsaNoBoneco = a mochila só abre pelo slot 21 do boneco */
const mk=({nome='MagoMerDin',nivel=57,classe='mage',mochila=[],mochilaAberta=true,quebradas=[],nuncaAbre=[],pecas=[],loja=false,bolsaNoBoneco=false,hm='10:30',pre=null}={})=>{
  const slots=mochila.map(n=>`<div class="container-slot container-slot-filled" data-n="${n}"><span class="art-stack" role="img" aria-label="${n}"></span></div>`).join('');
  const shop=loja?`<div class="gump-frame city-shop-gump"><button>Buy</button><button class="aba-rep">Repair</button><div class="city-shop-sell-all-bar"><button data-loja-reparar-tudo>Repair all (6) · 1,240 gp</button></div></div>`:'';
  const inv=`<div class="gump-frame inventory-gump"><button class="gump-frame-close">x</button>Backpack ${slots}</div>`;
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="gump-frame" data-paperdoll-janela></div>${mochilaAberta&&!bolsaNoBoneco?inv:''}${shop}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});
  const w=dom.window;const d=w.document;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.closest&&this.closest('.item-bag-menu')?null:this.parentNode}});
  Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  const gbr=w.Element.prototype.getBoundingClientRect;w.Element.prototype.getBoundingClientRect=function(){if(this.closest&&this.closest('.item-bag-menu'))return {x:300,y:200,left:300,top:200,width:120,height:80,right:420,bottom:280};return gbr.call(this);};
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify([{nome,nivel,classe}]));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;const [hh,mm]=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const x=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:'00'}]};return x;};
  w.pecas=pecas;w.consertado=false;w.equipados=[];w.cliques=[];w.reparos=0;w.menusAbertos=0;w.eventosSlot=[];w.ouvintes={};
  const ael=d.addEventListener.bind(d);d.addEventListener=(tp,f,o)=>{(w.ouvintes[tp]=w.ouvintes[tp]||[]).push(f);return ael(tp,f,o);};
  w.desenhar=()=>{const p=d.querySelector('[data-paperdoll-janela]');if(!p)return;p.innerHTML=['1','2','13','4','6','7','19','9','10','22'].map(c=>{const it=w.pecas.find(x=>x.camada===c);return `<div data-drop-layer="${c}">${it?`<img data-tip="${it.nome}\nDurability ${it.dur} / ${it.max}">`:''}</div>`;}).join('')+(bolsaNoBoneco?'<div data-drop-layer="21"><span class="art-bag">bag</span></div>':'');};
  w.desenhar();
  d.addEventListener('mouseover',e=>{const tip=e.target.getAttribute&&e.target.getAttribute('data-tip');if(!tip)return;let t=d.querySelector('.item-tooltip');if(!t){t=d.createElement('div');t.className='item-tooltip';d.body.appendChild(t);}t.textContent=tip;});
  d.addEventListener('mouseout',()=>{d.querySelector('.item-tooltip')?.remove();});
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)w.cliques.push((b.textContent||'').trim());},true);
  d.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('.gump-frame-close');if(x)x.closest('.gump-frame').remove();});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')d.querySelectorAll('.item-bag-menu').forEach(m=>m.remove());});
  const ligarSlot=s=>{let vistos=new Set();
    SEQ.forEach(tp=>s.addEventListener(tp,e=>{vistos.add(tp);w.eventosSlot.push(tp+':'+e.constructor.name);}));
    s.addEventListener('click',()=>{const completo=SEQ.every(x=>vistos.has(x));vistos=new Set();const n=s.dataset.n;if(!completo||nuncaAbre.includes(n))return;
      d.querySelector('.item-bag-menu')?.remove();const m=d.createElement('div');m.className='item-bag-menu';m.style.position='fixed';m.setAttribute('data-item',n);
      const pode=w.consertado||!quebradas.includes(n);w.menusAbertos++;
      m.innerHTML=(pode?'<button class="item-bag-menu-btn">Equip</button>':'')+'<button class="item-bag-menu-btn">Mark as spare</button><button class="item-bag-menu-btn">Destroy</button><button class="item-bag-menu-btn">Sell on the Auction</button><button class="item-bag-menu-btn">Sell on the RMT</button>';d.body.appendChild(m);
      if(pode)m.querySelector('button').addEventListener('click',()=>{w.equipados.push(n);w.pecas.push({camada:camDe(n),nome:n,dur:82,max:116});s.remove();m.remove();w.desenhar();});});};
  d.querySelectorAll('.container-slot-filled').forEach(ligarSlot);
  if(bolsaNoBoneco){ // bolsa do boneco: também só reage à sequência completa
    d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-drop-layer="21"]');if(!b||!w.bolsaSeq)return;w.bolsaSeq=false;if(d.querySelector('.inventory-gump'))return;d.body.insertAdjacentHTML('beforeend',inv);d.querySelectorAll('.inventory-gump .container-slot-filled').forEach(ligarSlot);});
    d.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('[data-drop-layer="21"]'))w.bolsaSeq=true;});}
  const rt=d.querySelector('[data-loja-reparar-tudo]');if(rt)rt.addEventListener('click',()=>{w.reparos++;w.consertado=true;});
  if(pre)pre(w);w.eval(code);return w;};
const J=(w,k,dv=null)=>{try{return JSON.parse(w.localStorage.getItem('uoAuto.'+k))??dv}catch{return dv}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');
const PROIBIDOS=/^(Mark as spare|Destroy|Sell on the Auction|Sell on the RMT)$/;
const entrada=(w,tp='pointerdown',confiavel=true)=>(w.ouvintes[tp]||[]).forEach(f=>{try{f({type:tp,isTrusted:confiavel});}catch{}});
const gump=(w,cls)=>{const g=w.document.createElement('div');g.className='gump-frame '+cls;g.innerHTML='<button class="gump-frame-close">x</button>';w.document.body.appendChild(g);return g;};
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão e regras fixas ---------- */
  t('@version 7.6+ e constante interna igual (v7.7: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.6;})());
  t('cabeçalho de changelog v7.6 (v7.9: no CHANGELOG.md)', /\/\* v7\.6 \(16\/12\): 1\) vestir da mochila/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  t('guard de cópia duplicada mantido', /outra cópia do script já está ativa/.test(code) && /cópia antiga do script/.test(code));
  { const i=code.indexOf('const cliqueReal'),j=code.indexOf('const q = s =>');const tr=code.slice(i,j);
    t('cliqueReal: 9 eventos na ordem, PointerEvent/MouseEvent, sem sleeps', i>0 && /'pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'/.test(tr) && !/sleep\(/.test(tr) && /pointerType: 'mouse'/.test(tr) && /isPrimary: true/.test(tr)); }
  { const i=code.indexOf('const vestirDaMochila'),j=code.indexOf('/* v7.4: momento da última morte');const tr=code.slice(i,j);
    t('vestir: nada de slot.click() simples; só cliqueReal no item', i>0 && !/slot\.click\(\)/.test(tr) && /cliqueReal\(slot\)/.test(tr));
    t('vestir: sem venda, descarte, banco ou pontos', !/Mark as spare'\)|Destroy'\)|Sell on|Bank|banco|skill|atribut/i.test(tr.replace(/\/\/.*$/gm,''))); }

  /* ---------- 1) o mock exige a sequência completa ---------- */
  { const w=mk({mochila:['leather gorget']});const s=w.document.querySelector('.container-slot-filled');
    s.click(); t('jogo simulado: click() simples NÃO abre o menu', !w.document.querySelector('.item-bag-menu'));
    w.__uoAuto._cliqueReal(s); const m=w.document.querySelector('.item-bag-menu');
    t('cliqueReal abre o menu (menu flutuante, offsetParent null)', !!m && m.offsetParent===null);
    t('cliqueReal usa PointerEvent nos pointer* (quando o navegador tem)', typeof w.PointerEvent!=='function' || w.eventosSlot.includes('pointerdown:PointerEvent') && w.eventosSlot.includes('mousedown:MouseEvent'));
    m.querySelector('button').click(); t('botão Equip com click() simples veste (como no jogo real)', w.equipados[0]==='leather gorget'); }

  /* ---------- 2) vestirDaMochila veste com o menu flutuante ---------- */
  const MOCH=['leather gloves','leather gorget','leather leggings','leather tunic','leather sleeves','tall straw hat'];
  const BONS=['Gnarled staff','Tall straw hat','Leather tunic','Leather leggings','Leather gorget','Leather sleeves','Leather gloves'];
  { const w=mk({mochila:MOCH,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w,'equipBom.MagoMerDin',BONS);
    const n=await w.__uoAuto._vestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('vestirDaMochila veste as 6 peças (menu só abre com a sequência completa)', n===6 && MOCH.every(x=>w.equipados.includes(x)));
    t('log por peça "vesti: X"', /vestir MagoMerDin: vesti: Leather tunic/.test(LOG(w)) && /vestir MagoMerDin: vesti: Leather gloves/.test(LOG(w)));
    t('sem "não achei" / "sem menu" / "sem botão Equip"', !/não achei na mochila|sem menu|sem botão Equip/.test(LOG(w)));
    t('nenhum clique em Mark as spare / Destroy / Sell', !w.cliques.some(c=>PROIBIDOS.test(c))); }

  /* ---------- 3) peça sem botão Equip com o menu aberto → conserto ---------- */
  { const w=mk({mochila:MOCH,quebradas:MOCH,loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w,'equipBom.MagoMerDin',BONS); S(w,'t.equip.MagoMerDin',0);
    const r=await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('sem botão Equip (menu aberto): registra "sem botão Equip: X"', /vestir MagoMerDin: sem botão Equip: Leather tunic/.test(LOG(w)));
    t('sem botão Equip dispara o Repair all forçado (3 ofícios) e depois veste', w.reparos===3 && w.equipados.length===6 && r===null);
    t('nenhum clique proibido no ciclo de conserto', !w.cliques.some(c=>PROIBIDOS.test(c))); }

  /* ---------- 4) menu que não abre: 'sem menu', sem conserto ---------- */
  { const w=mk({mochila:MOCH,nuncaAbre:MOCH,loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w,'equipBom.MagoMerDin',BONS); S(w,'t.equip.MagoMerDin',0);
    await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('menu não abre (nem com contextmenu): "sem menu: X", distinto de "sem botão Equip"', /vestir MagoMerDin: sem menu: Leather tunic/.test(LOG(w)) && !/sem botão Equip/.test(LOG(w)));
    t('falha de clique NÃO dispara conserto', w.reparos===0 && !/conserto\+vestir de MagoMerDin: falta/.test(LOG(w))); }
  { const w=mk({mochila:['leather tunic'],quebradas:[],pecas:[{camada:'1',nome:'Gnarled staff',dur:0,max:40}],loja:true});
    S(w,'equipBom.MagoMerDin',BONS);
    const r=await w.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:0,durMax:40}],['cajado']);
    t('durabilidade 0 lida no corpo continua disparando o conserto', w.reparos===3 && !!r); }

  /* ---------- 5) mochila fechada ≠ não achei ---------- */
  { const w=mk({mochila:MOCH,mochilaAberta:false});
    S(w,'equipBom.MagoMerDin',BONS);
    const n=await w.__uoAuto._vestir('MagoMerDin',[]);
    t('mochila fechada/que não abriu: mensagem própria, sem "não achei na mochila"', n===0 && /vestir MagoMerDin: mochila fechada\/não abriu/.test(LOG(w)) && !/não achei na mochila/.test(LOG(w))); }
  { const w=mk({mochila:['leather tunic']});
    S(w,'equipBom.MagoMerDin',['Leather tunic','Leather gloves']);
    await w.__uoAuto._vestir('MagoMerDin',[]);
    t('"não achei na mochila" só com a mochila aberta e o nome ausente', /não achei na mochila: Leather gloves/.test(LOG(w)) && w.equipados[0]==='leather tunic'); }
  { const w=mk({mochila:['leather tunic'],bolsaNoBoneco:true});
    S(w,'equipBom.MagoMerDin',['Leather tunic']);
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    const n=await w.__uoAuto._vestir('MagoMerDin',[]);
    t('abrirMochila pelo slot da bolsa no boneco (cliqueReal) e veste', n===1 && w.equipados[0]==='leather tunic');
    const k=w.__uoAuto._fecharJanelas(antes);
    t('mochila aberta pelo próprio script é fechada no fim do ciclo', k>=1 && !w.document.querySelector('.inventory-gump')); }

  /* ---------- 6) fecharJanelasDoScript ---------- */
  { const w=mk({mochila:['leather tunic'],mochilaAberta:false});
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    gump(w,'npcs-gump');
    t('janela aberta pelo script no ciclo continua sendo fechada', w.__uoAuto._fecharJanelas(antes)===1 && !w.document.querySelector('.npcs-gump')); }
  { const w=mk({mochilaAberta:false});
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    entrada(w,'pointerdown',false); gump(w,'npcs-gump');
    t('evento sintético (isTrusted false) não conta como usuário', w.__uoAuto._ultimaEntrada()===0 && w.__uoAuto._fecharJanelas(antes)===1); }
  { const w=mk({mochilaAberta:false});
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    entrada(w,'click'); gump(w,'inventory-gump'); await pausa(20);
    t('mochila aberta pelo usuário no meio do ciclo (entrada real) não é fechada', w.__uoAuto._ultimaEntrada()>0 && w.__uoAuto._fecharJanelas(antes)===0 && !!w.document.querySelector('.inventory-gump'));
    const g2=gump(w,'npcs-gump');
    t('entrada real nos últimos 90 s: não fecha nem janela do script', w.__uoAuto._fecharJanelas(antes)===0 && g2.isConnected);
    const agora=Date.now(); w.Date.now=()=>agora+100e3;
    t('passados 90 s: fecha só a do script; a do usuário (marcada) fica', w.__uoAuto._fecharJanelas(antes)===1 && !g2.isConnected && !!w.document.querySelector('.inventory-gump')); }
  { const w=mk({mochilaAberta:false});
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    entrada(w,'keydown');const agora=Date.now(); w.Date.now=()=>agora+100e3; gump(w,'npcs-gump');
    t('tecla real também registra entrada (e janela muito depois dela é do script)', w.__uoAuto._ultimaEntrada()===agora && w.__uoAuto._fecharJanelas(antes)===1); }
  { const w=mk({mochilaAberta:false});
    const antes=new Set(w.document.querySelectorAll('.gump-frame'));
    gump(w,'inventory-gump'); gump(w,'npcs-gump'); S(w,'pausado',true);
    t('script pausado não fecha janelas', w.__uoAuto._fecharJanelas(antes)===0 && !!w.document.querySelector('.inventory-gump') && !!w.document.querySelector('.npcs-gump')); }
  { const w=mk({mochila:['leather tunic']});
    const r=await w.__uoAuto._abrirMochila();
    t('abrirMochila com a mochila já aberta pelo usuário: não fecha depois (mesmo contada como nova no ciclo)', r===true && w.__uoAuto._fecharJanelas(new Set())===0 && !!w.document.querySelector('.inventory-gump')); }
  /* tick real com pausa no meio do ciclo: o finally não fecha a mochila do usuário */
  { const w=mk({mochilaAberta:false});
    S(w,'pausado',true); const g=gump(w,'inventory-gump'); await w.__uoAuto.tick(); await pausa(20);
    t('tick com o script pausado: mochila continua aberta', g.isConnected); }
  { const src=code.slice(code.indexOf('const fecharJanelasDoScript'),code.indexOf('const fecharJanelasDoScript')+400);
    t('fechar: guarda de pausa e de entrada recente antes de qualquer clique', /estaPausado\(\)\) return 0/.test(src) && /ENTRADA_USUARIO_MS\) return 0/.test(src)); }
  t('listeners de entrada no document, fase de captura, isTrusted', /ev\.isTrusted !== true/.test(code) && /\['pointerdown', 'mousedown', 'keydown', 'click', 'wheel'\]\) document\.addEventListener\(tp, aoEntradaUsuario, \{ capture: true/.test(code));
  console.log(`${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
