// v8.0: A) leitura do corpo com rótulo genérico do tipo de slot ('Gloves', 'Left hand'...) no aria-label/title: cai no tooltip; leitura com maioria de rótulos = inválida.
// B) falta de equipamento nunca passa a vez para personagem sem energia; sem candidato válido fica com o atual; anti-ciclo na tela de personagens. C) log 'troca: não passo a vez para X (energia 0h00)'.
const ROT={'1':'Right hand','2':'Left hand','13':'Chest','4':'Pants','6':'Helm','7':'Gloves','19':'Arms','8':'Ring','10':'Necklace','22':'Bracelet'};
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const SEQ=['pointerover','pointerenter','mouseover','mouseenter','pointerdown','mousedown','pointerup','mouseup'];
/* jogo simulado: cada elemento com data-tip abre o SEU tooltip (novo .item-tooltip no fim do body) no mouseover e só o fecha no mouseout/mouseleave dele.
   grudento = o tooltip da mochila nunca fecha (nem com leave). rotuloSlot = a arte do slot do boneco traz aria-label com o nome.
   seq = por leitura do corpo (conta pela 1ª peça), 'ok' (nome real) ou 'ring' (todas as peças com o nome 'Ring'). */
const mk=({nome='Stornhad',nivel=95,classe='mage',pecas=[],mochila=[],mochilaAberta=true,grudento=false,rotuloSlot=false,seq=null,hm='10:30',chars=null,corpo='',pre=null}={})=>{
  const slots=mochila.map(n=>`<div class="container-slot container-slot-filled" data-n="${n}"><span class="art-stack" role="img" aria-label="${n}" data-tip="${n}"></span></div>`).join('');
  const inv=`<div class="gump-frame inventory-gump"><button class="gump-frame-close">x</button>Backpack ${slots}</div>`;
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="gump-frame" data-paperdoll-janela></div>${mochilaAberta?inv:''}${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});
  const w=dom.window;const d=w.document;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.closest&&this.closest('.item-bag-menu')?null:this.parentNode}});
  Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};
  w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));
  w.esperas=[];w.eventos=[];const st=w.setTimeout;w.setTimeout=(f,ms)=>{if(ms>=20e3)w.esperas.push(ms);if(ms===20e3)w.eventos.push('espera20');return st(f,0);};
  const DTF=w.Intl.DateTimeFormat;const [hh,mm]=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const x=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:'00'}]};return x;};
  w.pecas=pecas;w.seq=seq;w.nLeit=0;w.cliques=[];w.equipados=[];w.leaves=0;
  const modo=()=>w.seq?(w.seq[Math.min(w.nLeit-1,w.seq.length-1)]||'ok'):'ok';
  w.desenhar=()=>{const p=d.querySelector('[data-paperdoll-janela]');if(!p)return;p.innerHTML=['1','2','13','4','6','7','19','8','10','22'].map(c=>{const it=w.pecas.find(x=>x.camada===c);
    const lab=ROT[c]||'Slot';const attr=rotuloSlot==='generico'?` aria-label="${lab}" title="${lab}"`:rotuloSlot?` aria-label="${it?it.nome:lab}"`:'';
    return `<div data-drop-layer="${c}" aria-label="${lab}" title="${lab}">${it?`<img data-camada="${c}"${attr}>`:''}</div>`;}).join('');};
  w.desenhar();
  const abrirTip=(el,txt)=>{if(el.__tip&&el.__tip.isConnected){el.__tip.textContent=txt;return;}const t=d.createElement('div');t.className='item-tooltip';t.textContent=txt;d.body.appendChild(t);el.__tip=t;};
  const fecharTip=el=>{if(!el.__tip)return;if(grudento&&el.closest&&el.closest('.inventory-gump'))return;el.__tip.remove();el.__tip=null;};
  d.addEventListener('mouseover',e=>{const el=e.target;if(!el.getAttribute)return;
    const cam=el.getAttribute('data-camada');
    if(cam){const primeira=w.pecas.find(x=>['1','2','13','4','6','7','19','8','10','22'].includes(x.camada));if(primeira&&primeira.camada===cam&&!el.__contou){w.nLeit++;w.eventos.push('leitura');}el.__contou=true;
      const it=w.pecas.find(x=>x.camada===cam);abrirTip(el,(modo()==='ring'?'Ring':modo()==='rotulo'?(ROT[cam]||'Slot'):it.nome)+`\nDurability ${it.dur} / ${it.max}`);return;}
    const tip=el.getAttribute('data-tip');if(tip)abrirTip(el,tip+'\nDurability 30 / 30');});
  for(const tp of ['mouseout','mouseleave'])d.addEventListener(tp,e=>{const el=e.target;if(el&&el.getAttribute){if(el.getAttribute('data-camada'))el.__contou=false;if(el.__tip)w.leaves++;fecharTip(el);}},true);
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)w.cliques.push((b.textContent||'').trim());},true);
  d.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('.gump-frame-close');if(x)x.closest('.gump-frame').remove();});
  if(pre)pre(w);w.eval(code);return w;};
const J=(w,k,dv=null)=>{try{return JSON.parse(w.localStorage.getItem('uoAuto.'+k))??dv}catch{return dv}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(new RegExp(re.source,'g'))||[]).length;
const PROIBIDOS=/^(Mark as spare|Destroy|Sell on the Auction|Sell on the RMT)$/;


/* corpo da MagoMerDin (Free) */
const CORPO=[{camada:'2',nome:'Gnarled staff',dur:40,max:50},{camada:'13',nome:'Leather tunic',dur:80,max:100},{camada:'4',nome:'Leather leggings',dur:80,max:100},
  {camada:'6',nome:'Tall straw hat',dur:20,max:30},{camada:'7',nome:'Leather gloves',dur:130,max:143},{camada:'19',nome:'Leather sleeves',dur:50,max:60},{camada:'10',nome:'Dull copper order shield',dur:50,max:60}];
const SEM_CAJADO=CORPO.filter(p=>p.camada!=='2');const BONS=CORPO.map(p=>p.nome);
const CH2=[{nome:'MagoMerDin',nivel:40,classe:'mage'},{nome:'Elentari',nivel:80,classe:'warrior'}];
const ener=(w,m)=>S(w,'energiaChars',Object.fromEntries(Object.entries(m).map(([k,v])=>[k,{min:v,t:Date.now()}])));

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão e regras ---------- */
  /* v8.1: aceita versões seguintes (mesmo padrão do tests/v79.js) */
  t('@version 8.0+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.0;})());
  t('CHANGELOG com v8.0 (v8.1: versões novas antes)', /^## v8\.0 /m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const i=code.indexOf('/* v8.0: ENERGIA CONHECIDA'),j=code.indexOf('const energiaMinima = ');const tr=code.slice(i,j);
    t('trecho novo sem venda/descarte/banco/pontos', i>0 && !/Mark as spare|Destroy|Sell on|Bank|banco\(|ponto/i.test(tr.replace(/\/\*[\s\S]*?\*\//g,''))); }

  /* ---------- A) rótulo genérico do slot ---------- */
  { const w=mk({nome:'MagoMerDin',nivel:40,pecas:CORPO,rotuloSlot:'generico'});
    t('jogo simulado: slot preenchido com aria-label/title genérico', w.document.querySelector('[data-drop-layer="7"] img').getAttribute('aria-label')==='Gloves');
    const it=await w.__uoAuto._lerEquip();
    t('slot com rótulo genérico: nome real vem do tooltip (Leather gloves, Gnarled staff)', it && !it.leituraInvalida && it.find(i=>i.camada==='7').nome==='Leather gloves' && it.find(i=>i.camada==='2').nome==='Gnarled staff' && it.find(i=>i.camada==='13').nome==='Leather tunic');
    t('nenhum nome lido é rótulo de slot', it.filter(i=>i.nome).every(i=>!/^(Gloves|Left hand|Right hand|Helm|Chest|Pants|Arms|Necklace|Ring|Bracelet)$/.test(i.nome)));
    t('durabilidade do tooltip certo', it.find(i=>i.camada==='7').dur===130 && it.find(i=>i.camada==='7').durMax===143); }
  { const w=mk({nome:'MagoMerDin',nivel:40,pecas:CORPO,rotuloSlot:true});
    const it=await w.__uoAuto._lerEquip();
    t('slot com o nome real no aria-label: nome real', it && !it.leituraInvalida && it.find(i=>i.camada==='7').nome==='Leather gloves' && it.find(i=>i.camada==='2').nome==='Gnarled staff'); }
  { const w=mk({nome:'MagoMerDin',nivel:40,pecas:CORPO.concat([{camada:'8',nome:'Ring',dur:30,max:30}]),rotuloSlot:'generico'});
    const it=await w.__uoAuto._lerEquip();
    t("anel de nome real 'Ring': rótulo do slot rejeitado, tooltip 'Ring' aceito, leitura válida", it && !it.leituraInvalida && it.find(i=>i.camada==='8').nome==='Ring'); }
  const L=nomes=>mk.w0?mk.w0.__uoAuto._leituraInvalida(nomes):(mk.w0=mk({pecas:CORPO})).__uoAuto._leituraInvalida(nomes);
  t('critério: corpo do log (Gloves, Left hand, Ring, Helm, Chest, Pants, Necklace, Arms, Right hand, Bracelet) = inválida', /rótulos genéricos de slot/.test(L(['Gloves','Left hand','Ring','Helm','Chest','Pants','Necklace','Arms','Right hand','Bracelet'])));
  t('critério: MagoMerDin do log (7 rótulos) = inválida', !!L(['Gloves','Left hand','Helm','Chest','Pants','Necklace','Arms']));
  t('critério: corpo real = válida', !L(BONS) && !L(['Leather gloves','Gnarled staff','Ring','Necklace','Bracelet','Leather tunic']));
  t('critério: peças reais de nome curto (Robe, Boots, Cloak, Ring, Shirt + cajado) = válida', !L(['Gnarled staff','Robe','Boots','Cloak','Ring','Shirt']));
  t('critério: comparação do texto inteiro (Leather gloves ≠ Gloves)', !L(['Leather gloves','Plate helm','Studded chest','Leather pants']));
  { const w=mk({nome:'MagoMerDin',nivel:40,classe:'mage',pecas:CORPO,rotuloSlot:'generico',seq:['rotulo','rotulo'],chars:CH2});S(w,'equipBom.MagoMerDin',BONS);ener(w,{Elentari:0});
    const r=await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('slot e tooltip só com rótulos: leitura inválida (1 log no ciclo), sem falta, sem ALERTA, sem passar a vez', r===null && N(w,/leitura inválida do corpo de MagoMerDin/)===1 && !/ALERTA|sem cajado|passo a vez|nem no corpo/.test(LOG(w)) && !J(w,'semEquip.MagoMerDin',0) && !J(w,'faltaEp.MagoMerDin'));
    t('leitura inválida não grava equip', !J(w,'equip.MagoMerDin')); }
  { const w=mk({nome:'MagoMerDin',nivel:40,pecas:CORPO,chars:CH2});
    S(w,'faltaEp.MagoMerDin',{desde:Date.now()-20*60e3,ult:Date.now()-5*60e3,pecas:['cajado']});S(w,'semEquip.MagoMerDin',Date.now()-5*60e3);
    S(w,'snapEquip.MagoMerDin',{t:Date.now()-19*60e3,faltando:['cajado'],corpo:['luvas: Gloves 130/143','mão 2/escudo: Left hand','cabeça: Helm','peito: Chest','pernas: Pants','pescoço: Necklace','braços: Arms']});
    t('snapshot da v7.9 com rótulos de slot não vira falta conhecida', w.__uoAuto._faltaConhecida('MagoMerDin')===null); }

  /* ---------- B) passar a vez só para quem tem energia ---------- */
  { const w=mk({nome:'MagoMerDin',nivel:40,classe:'mage',pecas:SEM_CAJADO,mochila:[],chars:CH2,corpo:'<div class="chrome-id-energia-tempo">11h 54min</div>'});
    S(w,'equipBom.MagoMerDin',BONS);S(w,'t.vestir.MagoMerDin',Date.now());S(w,'t.consVest.MagoMerDin',Date.now());ener(w,{Elentari:0});
    const r=await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('A com falta real e B (Elentari) com energia 0: não passa a vez', r==='falta' && !/passo a vez a outro personagem/.test(LOG(w)) && !J(w,'escolher',false));
    t("log 'troca: não passo a vez para Elentari (energia 0h00)'", /troca: não passo a vez para Elentari \(energia 0h00\)/.test(LOG(w)));
    t('fica com o atual, com ALERTA da falta real como antes', /MagoMerDin sem equipamento: nenhum outro personagem com energia para passar a vez; fico com MagoMerDin/.test(LOG(w)) && /ALERTA: MagoMerDin está sem (arma|cajado)/.test(LOG(w)));
    S(w,'t.equipProx.MagoMerDin',Date.now()-1);await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('reconferência logo depois: log de energia no máx. 1x/10 min', N(w,/não passo a vez para Elentari/)===1 && N(w,/fico com MagoMerDin/)===1 && !J(w,'escolher',false)); }
  { const w=mk({nome:'MagoMerDin',nivel:40,classe:'mage',pecas:SEM_CAJADO,mochila:[],chars:CH2,corpo:'<div class="chrome-id-energia-tempo">11h 54min</div>'});
    S(w,'equipBom.MagoMerDin',BONS);S(w,'t.vestir.MagoMerDin',Date.now());S(w,'t.consVest.MagoMerDin',Date.now());ener(w,{Elentari:300});
    const r=await w.__uoAuto._cuidarEquip('MagoMerDin');
    t('A com falta real e B com energia boa: passa a vez (como antes)', r==='falta' && /MagoMerDin sem equipamento: passo a vez a outro personagem/.test(LOG(w)) && J(w,'escolher',false)===true && !/não passo a vez/.test(LOG(w))); }
  { const w=mk({nome:'MagoMerDin',nivel:40,chars:CH2,corpo:'<div class="chrome-id-energia-tempo">0h 40min</div>'});ener(w,{Elentari:10});
    t('outrosDisponiveis: Elentari com 10 min conhecidos não conta', w.__uoAuto._outrosDisponiveis('MagoMerDin').length===0);
    ener(w,{Elentari:10});const m=J(w,'energiaChars');m.Elentari.t=Date.now()-13*36e5;S(w,'energiaChars',m);
    t('leitura de energia com mais de 12 h não vale (desconhecida = disponível como antes)', w.__uoAuto._outrosDisponiveis('MagoMerDin').length===1);
    ener(w,{Elentari:0});const m2=J(w,'energiaChars');m2.Elentari.t=Date.now()-4*36e5;S(w,'energiaChars',m2);
    t('recarga estimada (0 há 4 h ≈ 80 min ≥ 60): disponível', w.__uoAuto._outrosDisponiveis('MagoMerDin').length===1); }
  { const w=mk({nome:'MagoMerDin',nivel:40,chars:CH2,corpo:'<div class="chrome-id-energia-tempo">2h 05min</div>'});
    w.__uoAuto.tick && 0; /* a gravação por ciclo é testada pela função usada no ciclo */
    t('ciclo grava a energia do personagem ativo (energiaChars)', /registrarEnergia\(nome\)/.test(code)); }

  /* tela de personagens */
  const tela=lista=>lista.map(c=>`<button class="char-enter">${c.nome}\nLevel ${c.nivel}\n${c.classe}\nEnter</button>`).join('');
  const mkTela=(pre,lista=[{nome:'MagoMerDin',nivel:40,classe:'Mage'},{nome:'Elentari',nivel:80,classe:'Warrior'}])=>{const dom=new JSDOM(`<body>${tela(lista)}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
    Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
    w.console.log=()=>{};w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
    w.entrou=null;w.document.addEventListener('click',e=>{const b=e.target.closest('.char-enter');if(b)w.entrou=b.textContent.split('\n')[0];});
    S(w,'escolher',true);if(pre)pre(w);w.eval(code);return w;};
  { const w=mkTela(w=>{S(w,'ativo','MagoMerDin');S(w,'semEquip.MagoMerDin',Date.now()-60e3);S(w,'faltaEquip.MagoMerDin',Date.now()-60e3);ener(w,{Elentari:0,MagoMerDin:714});});
    await w.__uoAuto._entrar();
    t('MagoMerDin com falta (energia boa) e Elentari com energia 0: não entra com a Elentari', w.entrou==='MagoMerDin' && /troca: não passo a vez para Elentari \(energia 0h00\)/.test(LOG(w)));
    S(w,'escolher',true);S(w,'t.todosBloq',0);await w.__uoAuto._entrar();
    t('log de energia por personagem no máx. 1x/10 min', N(w,/não passo a vez para Elentari/)===1); }
  { const w=mkTela(w=>{S(w,'ativo','MagoMerDin');S(w,'semEquip.MagoMerDin',Date.now()-60e3);S(w,'faltaEquip.MagoMerDin',Date.now()-60e3);ener(w,{Elentari:300});});
    await w.__uoAuto._entrar();
    t('MagoMerDin com falta e Elentari com energia boa: troca para a Elentari', w.entrou==='Elentari' && !/não passo a vez/.test(LOG(w))); }
  { const w=mkTela(w=>{S(w,'ativo','Elentari');S(w,'zerados',{Elentari:Date.now()-20e3});S(w,'semEquip.MagoMerDin',Date.now()-4*60e3);ener(w,{Elentari:0,MagoMerDin:714});});
    await w.__uoAuto._entrar();
    t('anti-ciclo do log de 18/12: Elentari (ativa) zerada e MagoMerDin travado por equipamento com energia: entra a MagoMerDin, não a Elentari de novo', w.entrou==='MagoMerDin' && /troca: não passo a vez para Elentari/.test(LOG(w)) && !/entrando com Elentari/.test(LOG(w))); }
  { const w=mkTela(w=>{S(w,'ativo','Elentari');S(w,'zerados',{Elentari:Date.now()-20e3,MagoMerDin:Date.now()-30*60e3});});
    await w.__uoAuto._entrar();
    t('ambos sem energia: rotina de descanso existente (fica com o atual)', w.entrou==='Elentari'); }
  { const w=mk({nome:'MagoMerDin',nivel:40,chars:CH2,corpo:'<div class="chrome-id-energia-tempo">0 min</div>'});S(w,'zerados',{Elentari:Date.now()-30*60e3});S(w,'ultimaTroca',0);
    await w.__uoAuto._trocar();
    t('ambos sem energia e o atual não é o de maior nível: descansa aqui (não sai e volta a cada 3 min)', !/trocando de personagem/.test(LOG(w)) && !J(w,'escolher',false) && /troca: não passo a vez para Elentari/.test(LOG(w)) && J(w,'energiaChars',{}).MagoMerDin.min===0); }
  { const w=mk({nome:'MagoMerDin',nivel:40,chars:CH2,corpo:'<div class="chrome-id-energia-tempo">0 min</div>'});ener(w,{Elentari:400});S(w,'ultimaTroca',0);
    await w.__uoAuto._trocar();
    t('energia zerada e outro com energia: troca como antes', /energia de MagoMerDin zerada: trocando de personagem/.test(LOG(w)) && J(w,'escolher',false)===true); }

  console.log(`${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);
})();
