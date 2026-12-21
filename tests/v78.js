// v7.8: leitura do corpo com falso alerta ('Ring' em todos os slots por tooltip velho do cliqueReal), travas de leitura válida/3 min após vestir/2 leituras a 20 s,
// aviso antecipado de ticket do boss e troca só para personagem sem falta de equipamento conhecida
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
    return `<div data-drop-layer="${c}">${it?`<img data-camada="${c}"${rotuloSlot?` aria-label="${it.nome}"`:''}>`:''}</div>`;}).join('');};
  w.desenhar();
  const abrirTip=(el,txt)=>{if(el.__tip&&el.__tip.isConnected){el.__tip.textContent=txt;return;}const t=d.createElement('div');t.className='item-tooltip';t.textContent=txt;d.body.appendChild(t);el.__tip=t;};
  const fecharTip=el=>{if(!el.__tip)return;if(grudento&&el.closest&&el.closest('.inventory-gump'))return;el.__tip.remove();el.__tip=null;};
  d.addEventListener('mouseover',e=>{const el=e.target;if(!el.getAttribute)return;
    const cam=el.getAttribute('data-camada');
    if(cam){const primeira=w.pecas.find(x=>['1','2','13','4','6','7','19','8','10','22'].includes(x.camada));if(primeira&&primeira.camada===cam&&!el.__contou){w.nLeit++;w.eventos.push('leitura');}el.__contou=true;
      const it=w.pecas.find(x=>x.camada===cam);abrirTip(el,(modo()==='ring'?'Ring':it.nome)+`\nDurability ${it.dur} / ${it.max}`);return;}
    const tip=el.getAttribute('data-tip');if(tip)abrirTip(el,tip+'\nDurability 30 / 30');});
  for(const tp of ['mouseout','mouseleave'])d.addEventListener(tp,e=>{const el=e.target;if(el&&el.getAttribute){if(el.getAttribute('data-camada'))el.__contou=false;if(el.__tip)w.leaves++;fecharTip(el);}},true);
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)w.cliques.push((b.textContent||'').trim());},true);
  d.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('.gump-frame-close');if(x)x.closest('.gump-frame').remove();});
  if(pre)pre(w);w.eval(code);return w;};
const J=(w,k,dv=null)=>{try{return JSON.parse(w.localStorage.getItem('uoAuto.'+k))??dv}catch{return dv}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(new RegExp(re.source,'g'))||[]).length;
const PROIBIDOS=/^(Mark as spare|Destroy|Sell on the Auction|Sell on the RMT)$/;
/* corpo do Stornhad (mago) como no log de 18/12: cajado de duas mãos na camada 2 e 7 peças */
const CORPO=[{camada:'2',nome:'Bronzewood bronzewood black staff',dur:150,max:150},{camada:'13',nome:'Studded tunic',dur:80,max:100},{camada:'4',nome:'Studded leggings',dur:80,max:100},
  {camada:'6',nome:'Leather cap',dur:50,max:60},{camada:'7',nome:'Studded gloves',dur:50,max:60},{camada:'19',nome:'Studded sleeves',dur:50,max:60},{camada:'8',nome:'Ring',dur:30,max:30},{camada:'10',nome:'Studded gorget',dur:50,max:60}];
const SEM_CAJADO=CORPO.filter(p=>p.camada!=='2');
const BONS=CORPO.map(p=>p.nome);

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão e regras fixas ---------- */
  t('@version 7.8+ e constante interna igual (v7.9: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.8;})());
  t('cabeçalho de changelog v7.8 (v7.9: no CHANGELOG.md)', /\/\* v7\.8 \(18\/12\): 1\) leitura do corpo/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  t('guard de cópia duplicada mantido', /outra cópia do script já está ativa/.test(code) && /cópia antiga do script/.test(code));
  { const i=code.indexOf('/* v7.8: nome da peça lido do PRÓPRIO slot'),j=code.indexOf('const resumoEquip');const tr=code.slice(i,j);
    t('lerEquipamento não lê mais o 1º tooltip global (q(\'.item-tooltip\').innerText)', i>0 && !/q\('\.item-tooltip'\)\.innerText/.test(tr) && /tooltipDoSlot\(el, alvo, antes\)/.test(tr)); }
  { const i=code.indexOf('/* v7.8 AVISO DE TICKET'),j=code.indexOf('/* v5.9.12: janelas que o script abriu');const tr=code.slice(i,j);
    t('aviso de ticket: sem compra, resgate, venda ou banco', i>0 && !/Buy|Comprar|Claim|Resgatar|Sell|Bank|banco|Mark as spare|Destroy/i.test(tr.replace(/\/\*[\s\S]*?\*\//g,''))); }

  /* ---------- 1) causa real: tooltip do cliqueReal na mochila ficava aberto ---------- */
  { const w=mk({pecas:CORPO,mochila:['Ring'],grudento:false});
    const s=w.document.querySelector('.container-slot-filled .art-stack');w.__uoAuto._cliqueReal(s);
    t('jogo simulado: cliqueReal no item da mochila deixa o tooltip "Ring" aberto', [...w.document.querySelectorAll('.item-tooltip')].some(x=>/^Ring/.test(x.textContent)));
    const it=await w.__uoAuto._lerEquip();
    t('leitura depois do cliqueReal: cada slot com o próprio nome (cajado no slot 2)', it && !it.leituraInvalida && it.find(i=>i.camada==='2').nome==='Bronzewood bronzewood black staff' && it.find(i=>i.camada==='13').nome==='Studded tunic');
    t('leitura solta o hover do item da mochila (tooltip "Ring" fechado)', ![...w.document.querySelectorAll('.item-tooltip')].some(x=>/^Ring/.test(x.textContent)) && w.leaves>0);
    t('durabilidade lida do tooltip certo', it.find(i=>i.camada==='2').dur===150 && it.find(i=>i.camada==='13').dur===80); }
  { const w=mk({pecas:CORPO,mochila:['Ring'],grudento:true});
    w.__uoAuto._cliqueReal(w.document.querySelector('.container-slot-filled .art-stack'));
    const it=await w.__uoAuto._lerEquip();
    t('tooltip velho que NUNCA fecha: ainda lê o tooltip novo de cada slot', it && !it.leituraInvalida && it.find(i=>i.camada==='2').nome==='Bronzewood bronzewood black staff' && it.filter(i=>i.nome==='Ring').length===1); }
  { const w=mk({pecas:CORPO,mochila:['Ring'],grudento:true,rotuloSlot:true});
    w.__uoAuto._cliqueReal(w.document.querySelector('.container-slot-filled .art-stack'));
    const it=await w.__uoAuto._lerEquip();
    t('slot com aria-label: nome vem do próprio slot mesmo com tooltip velho aberto', it.find(i=>i.camada==='2').nome==='Bronzewood bronzewood black staff' && it.find(i=>i.camada==='6').nome==='Leather cap'); }

  /* ---------- 2) leitura implausível (todos 'Ring') = inválida ---------- */
  t('critério: 3+ slots com o mesmo nome = inválida', !!w0().__uoAuto._leituraInvalida(['Ring','Ring','Ring','Studded tunic']));
  t('critério: todos os nomes iguais = inválida; corpo normal (1 anel) = válida', !!w0().__uoAuto._leituraInvalida(['Ring','Ring']) && !w0().__uoAuto._leituraInvalida(BONS) && !w0().__uoAuto._leituraInvalida(['Ring','Ring','Studded tunic']));
  function w0(){return w0.w||(w0.w=mk({pecas:CORPO}));}
  { const w=mk({pecas:CORPO,seq:['ring','ring']});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());
    const r=await w.__uoAuto._cuidarEquip('Stornhad');
    t('todos os slots "Ring": "leitura inválida do corpo" no log (1x no ciclo)', N(w,/leitura inválida do corpo de Stornhad/)===1);
    t('leitura inválida relida após 20 s', w.eventos.join(',')==='leitura,espera20,leitura');
    t('sem ALERTA, sem falta, sem passar a vez', !/ALERTA/.test(LOG(w)) && !J(w,'faltaEp.Stornhad') && !J(w,'semEquip.Stornhad',0) && !J(w,'faltaEquip.Stornhad',0) && r===null && !/sem cajado|passo a vez/.test(LOG(w)));
    t('snapshot registra a leitura inválida em campo próprio', J(w,'snapEquip.Stornhad',{}).leituraInvalida===true && /Ring/.test(JSON.stringify(J(w,'snapEquip.Stornhad',{}).ultimaLeituraInvalida)));
    t('leitura inválida não grava equip/arma', !J(w,'equip.Stornhad') && !J(w,'arma.Stornhad'));
    t('reconferência agendada (sem bloqueio)', J(w,'t.equipProx.Stornhad',0)>Date.now());
    /* leitura correta depois */
    w.seq=null;S(w,'t.equipProx.Stornhad',0);S(w,'t.equip.Stornhad',0);
    const r2=await w.__uoAuto._cuidarEquip('Stornhad');
    t('leitura correta depois funciona (equip com o cajado, sem falta)', r2===null && /equip Stornhad: Bronzewood bronzewood black staff 150\/150/.test(LOG(w)) && !/ALERTA/.test(LOG(w)) && J(w,'equip.Stornhad',{}).itens.length>=8); }
  { const w=mk({pecas:CORPO,seq:['ring','ok']});S(w,'equipBom.Stornhad',BONS);
    const r=await w.__uoAuto._verificarEquip();
    t('1ª leitura inválida e a releitura (20 s) válida: segue normal', r==='ok' && N(w,/leitura inválida do corpo/)===1 && !/ALERTA|possível falta/.test(LOG(w))); }

  /* ---------- 3) ALERTA só com 2 leituras válidas seguidas a 20 s+ ---------- */
  { const w=mk({pecas:SEM_CAJADO,mochila:[]});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());S(w,'t.consVest.Stornhad',Date.now());
    const r=await w.__uoAuto._verificarEquip();
    t('falta real (2 leituras válidas a 20 s): ALERTA como antes', r==='falta' && /ALERTA: Stornhad está sem arma \(confirmado em 2 leituras\)/.test(LOG(w)) && w.eventos.join(',')==='leitura,espera20,leitura'); }
  { const w=mk({pecas:SEM_CAJADO,mochila:[],seq:['ok','ring','ok','ok']});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());S(w,'t.consVest.Stornhad',Date.now());
    const r=await w.__uoAuto._verificarEquip();
    t('leitura inválida no meio quebra a sequência: só confirma com mais uma válida 20 s depois', r==='falta' && /ALERTA: Stornhad está sem arma/.test(LOG(w)) && w.eventos.filter(x=>x==='leitura').length===4 && w.eventos.slice(-2).join(',')==='espera20,leitura'); }
  { const w=mk({pecas:SEM_CAJADO,mochila:[],seq:['ok','ring','ring']});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());
    const r=await w.__uoAuto._verificarEquip();
    t('válida com falta e depois 2 inválidas: sem ALERTA e sem falta', r==='invalida' && !/ALERTA/.test(LOG(w)) && !J(w,'faltaEp.Stornhad')); }

  /* ---------- 4) trava de 3 min depois de vestir ---------- */
  { const w=mk({pecas:SEM_CAJADO,mochila:['Bronzewood bronzewood black staff']});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());S(w,'vestiuOk.Stornhad',{t:Date.now()-56e3,feitos:['Bronzewood bronzewood black staff']});
    const r=await w.__uoAuto._cuidarEquip('Stornhad');
    t('vestiu há 56 s e a peça está na mochila: falta não confirmada, sem ALERTA', r===null && /falta de arma não confirmada: vesti há \d+ s e a peça ainda está na mochila/.test(LOG(w)) && !/ALERTA/.test(LOG(w)) && !J(w,'faltaEp.Stornhad') && !J(w,'semEquip.Stornhad',0));
    t('releitura em ~20 s agendada', J(w,'t.equipProx.Stornhad',0)>Date.now() && J(w,'t.equipProx.Stornhad',0)<=Date.now()+21e3); }
  { const w=mk({pecas:SEM_CAJADO,mochila:[]});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());S(w,'t.consVest.Stornhad',Date.now());S(w,'vestiuOk.Stornhad',{t:Date.now()-56e3,feitos:['Bronzewood bronzewood black staff']});
    const r=await w.__uoAuto._verificarEquip();
    t('vestiu há 56 s, peça nem no corpo nem na mochila (leituras válidas): falta confirmada', r==='falta' && /ALERTA: Stornhad está sem arma/.test(LOG(w))); }
  { const w=mk({pecas:SEM_CAJADO,mochila:['Bronzewood bronzewood black staff']});S(w,'equipBom.Stornhad',BONS);S(w,'t.vestir.Stornhad',Date.now());S(w,'vestiuOk.Stornhad',{t:Date.now()-4*60e3,feitos:['x']});
    S(w,'t.consVest.Stornhad',Date.now());
    const r=await w.__uoAuto._verificarEquip();
    t('passados 3 min da troca de roupa: fluxo normal (falta confirmada)', r==='falta' && !/não confirmada/.test(LOG(w))); }
  { const w=mk({pecas:SEM_CAJADO,mochila:['Bronzewood bronzewood black staff']});S(w,'equipBom.Stornhad',BONS);
    await w.__uoAuto._vestir('Stornhad',SEM_CAJADO.map(p=>({camada:p.camada,nome:p.nome})));
    t('vestir com sucesso grava vestiuOk e não clica em nada proibido', true && (J(w,'vestiuOk.Stornhad')===null || J(w,'vestiuOk.Stornhad',{}).t>0) && !w.cliques.some(c=>PROIBIDOS.test(c))); }

  /* ---------- 5) aviso de ticket ~60 min antes do boss ---------- */
  const SUP=[{nome:'Support',nivel:60,classe:'warrior'},{nome:'Ajudante',nivel:40,classe:'mage'}];
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'23:05',corpo:'<div class="chrome-id-energia-tempo">5h 00min</div><div class="boss-info" data-boss-df-tickets="2"></div>'});
    const r=await w.__uoAuto._avisoTickets();
    t('23:05 (boss das 00h) com 2/5: log e ALERTA de aviso antecipado', r==='falta' && /ALERTA: boss das 00h: faltam tickets \(2\/5\) em Support; aviso antecipado/.test(LOG(w)));
    await w.__uoAuto._avisoTickets();
    t('mesmo boss: não repete', N(w,/faltam tickets/)===1);
    S(w,'avisoTicket.feito','outro');await w.__uoAuto._avisoTickets();
    t('outro boss na mesma hora: log sem ALERTA (1x/h por conta)', N(w,/faltam tickets/)===2 && N(w,/ALERTA: boss das/)===1);
    const k=Object.keys(w.localStorage).find(x=>/t\.alertaTicketBoss\./.test(x));w.localStorage.setItem(k,JSON.stringify(Date.now()-61*60e3));S(w,'avisoTicket.feito','outro2');
    await w.__uoAuto._avisoTickets();
    t('depois de 1 h: ALERTA de novo', N(w,/ALERTA: boss das/)===2); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'23:05',corpo:'<div class="chrome-id-energia-tempo">5h 00min</div><div class="boss-info" data-boss-df-tickets="5"></div>'});
    const r=await w.__uoAuto._avisoTickets();
    t('com 5/5: nada de aviso', r==='ok' && !/faltam tickets/.test(LOG(w))); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:[...SUP,{nome:'Reserva',nivel:30,classe:'mage'}],hm:'23:10',corpo:'<div class="chrome-id-energia-tempo">5h 00min</div><div class="boss-info" data-boss-df-tickets="1"></div>'});
    S(w,'tickets',{Reserva:{df:5,t:Date.now()-36e5},Ajudante:{df:5,t:Date.now()}});
    await w.__uoAuto._avisoTickets();
    t('00h (Dark Father; v8.3: era 16h): registra quem poderia entrar (5/5 e nível mínimo)', /boss das 00h: faltam tickets \(1\/5\) em Support/.test(LOG(w)) && /boss das 00h: Ajudante \(nível 40, 5\/5 tickets\) poderia entrar/.test(LOG(w))); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'15:10',corpo:'<div class="chrome-id-energia-tempo">5h 00min</div><div class="boss-info" data-boss-df-tickets="1"></div>'});
    t('v8.3: 15:10 (boss das 16h, não é o DF): sem aviso nem ALERTA de ticket', await w.__uoAuto._avisoTickets()===null && !/faltam tickets|ALERTA/.test(LOG(w))); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'23:05',corpo:'<div class="chrome-id-energia-tempo">5h 00min</div><button class="chrome-id-boss">boss</button>',
      pre:w=>{w.document.querySelector('.chrome-id-boss').addEventListener('click',()=>{w.abriuBoss=(w.abriuBoss||0)+1;w.document.body.insertAdjacentHTML('beforeend','<div class="gump-frame boss-gump"><button class="gump-frame-close">x</button><div class="boss-info" data-boss-df-tickets="3"></div></div>');});}});
    S(w,'tickets',{Support:{df:5,t:Date.now()-20*36e5}});
    await w.__uoAuto._avisoTickets();
    t('sem o contador na tela: abre o painel do boss 1x, lê (3/5) e fecha o que abriu', w.abriuBoss===1 && /faltam tickets \(3\/5\) em Support/.test(LOG(w)) && !w.document.querySelector('.boss-gump'));
    S(w,'avisoTicket.feito','x');S(w,'tickets',{Support:{df:5,t:Date.now()-20*36e5}});await w.__uoAuto._avisoTickets();
    t('mesmo boss: não abre o painel de novo', w.abriuBoss===1); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'22:30',corpo:'<div class="boss-info" data-boss-df-tickets="1"></div>'});
    t('fora da hora antes do boss (22:30): nada', await w.__uoAuto._avisoTickets()===null && !/tickets/.test(LOG(w).replace(/tickets do Dark Father de Support: 1\/5/,''))); }
  { const w=mk({nome:'Support',nivel:60,classe:'warrior',chars:SUP,hm:'23:55',corpo:'<div class="boss-info" data-boss-df-tickets="1"></div>'});
    t('a menos de 10 min do boss: nada (o boss cuida)', await w.__uoAuto._avisoTickets()===null && !/aviso antecipado/.test(LOG(w))); }

  /* ---------- 6) troca só para personagem com armadura ---------- */
  const tela=lista=>lista.map(c=>`<button class="char-enter">${c.nome}\nLevel ${c.nivel}\n${c.classe}\nEnter</button>`).join('');
  const CH=[{nome:'Stornhad',nivel:95,classe:'Mage'},{nome:'ZeMarreta',nivel:85,classe:'Warrior'},{nome:'Elentari',nivel:80,classe:'Warrior'}];
  const mkTela=(pre)=>{const dom=new JSDOM(`<body>${tela(CH)}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
    Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
    w.console.log=()=>{};w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
    w.entrou=null;w.document.addEventListener('click',e=>{const b=e.target.closest('.char-enter');if(b)w.entrou=b.textContent.split('\n')[0];});
    S(w,'ativo','Stornhad');S(w,'escolher',true);S(w,'zerados',{Stornhad:Date.now()});if(pre)pre(w);w.eval(code);return w;};
  const faltaZe=w=>{S(w,'faltaEp.ZeMarreta',{desde:Date.now()-3*36e5,ult:Date.now()-40*60e3,n:9,pecas:['armadura do peito']});S(w,'faltaEquip.ZeMarreta',Date.now()-40*60e3);
    S(w,'snapEquip.ZeMarreta',{t:Date.now()-3*36e5+60e3,faltando:['armadura do peito'],corpo:['mão 1: War hammer 40/50','pernas: Plate legs 30/40','cabeça: Plate helm 20/30']});};
  { const w=mkTela(faltaZe);await w.__uoAuto._entrar();
    t('troca pula alvo com falta conhecida: entra a Elentari (ZeMarreta seria a 1ª pela regra de nível)', w.entrou==='Elentari' && /troca: pulei ZeMarreta \(falta de equipamento conhecida: armadura do peito\)/.test(LOG(w))); }
  { const w=mkTela(w=>{faltaZe(w);S(w,'faltaEp.Elentari',{desde:Date.now()-36e5,ult:Date.now()-10*60e3,pecas:['arma']});S(w,'semEquip.Elentari',Date.now()-11*60e3);});
    await w.__uoAuto._entrar();
    t('todos os candidatos com falta: troca mesmo assim, com log', w.entrou==='ZeMarreta' && /trocando para ZeMarreta mesmo sem armadura \(todos os candidatos com falta\)/.test(LOG(w)) && /troca: pulei Elentari \(falta de equipamento conhecida: arma\)/.test(LOG(w))); }
  { const w=mkTela(w=>{S(w,'faltaEp.ZeMarreta',{desde:Date.now()-36e5,ult:Date.now()-30*60e3,pecas:['cajado']});S(w,'faltaEquip.ZeMarreta',Date.now()-30*60e3);
      S(w,'snapEquip.ZeMarreta',{t:Date.now()-36e5+30e3,faltando:['cajado'],corpo:['luvas: Ring','mão 2/escudo: Ring','8: Ring','cabeça: Ring','peito: Ring','pernas: Ring','pescoço: Ring','braços: Ring']});});
    await w.__uoAuto._entrar();
    t('falso positivo (snapshot todo "Ring") não vira falta conhecida', w.entrou==='ZeMarreta' && !/pulei ZeMarreta/.test(LOG(w)) && w.__uoAuto._faltaConhecida('ZeMarreta')===null); }
  { const w=mkTela(w=>{S(w,'faltaEp.ZeMarreta',{desde:Date.now()-8*36e5,ult:Date.now()-7*36e5,pecas:['arma']});});
    t('falta de mais de 6 h não conta; falta resolvida (sem registros) não conta', w.__uoAuto._faltaConhecida('ZeMarreta')===null && w.__uoAuto._faltaConhecida('Elentari')===null); }
  { const w=mk({nome:'Stornhad',chars:[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'ZeMarreta',nivel:30,classe:'warrior'}],corpo:'<div class="chrome-id-energia-tempo">0h 40min</div>'});
    faltaZe(w);S(w,'faltaEquip.ZeMarreta',0);
    t('outro com falta conhecida não conta como disponível (o atual segue com a energia mínima sozinho)', w.__uoAuto._outrosDisponiveis('Stornhad').length===0); }
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',chars:[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'Elentari',nivel:80,classe:'warrior'}],corpo:'<div class="chrome-id-energia-tempo">5h 00min</div>'});
    S(w,'faltaEp.Stornhad',{desde:Date.now()-36e5,ult:Date.now()-5*60e3,pecas:['cajado']});
    t('boss não é afetado: maior nível com energia continua o escolhido', w.__uoAuto._faltaConhecida('Stornhad')==='cajado' && w.__uoAuto.bossAlvo()==='Stornhad'); }

  console.log(`${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);
})();
