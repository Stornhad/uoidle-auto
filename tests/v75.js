// v7.5: conserto+vestir (Repair all forçado e Equip na ordem armadura → arma → escudo; nomes com prefixo de qualidade), troca de personagem que retenta o mesmo alvo,
// energia mínima sozinho, vigia que não recarrega em parada legítima, família evitada na 2ª morte e fila de armadura longa
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const CAM={'gnarled staff':'1','shadow iron broadsword':'1','dull copper order shield':'2','wooden shield':'2','leather tunic':'13','leather leggings':'4','tall straw hat':'6','leather gloves':'7','leather sleeves':'19','leather gorget':'10','spined studded leggings':'4'};
const camDe=n=>CAM[String(n).toLowerCase().replace(/^exceptional\s+/,'')]||'9';
/* opções: hm = hora BRT simulada; mochila = nomes; quebradas = nomes sem botão Equip até o 'Repair all'; loja = monta a .city-shop-gump; bloqueado = 'Repair all' desligado;
   telaChars = botões de personagem (tela de entrada); energia = texto do relógio de energia; noMundo = HUD do jogo (.chrome-id-boss) */
const mk=({nome='MagoMerDin',nivel=57,classe='mage',chars=null,mochila=[],quebradas=[],pecas=[],loja=false,bloqueado=false,hm='10:30',telaChars=null,energia=null,noMundo=false,corpoExtra='',cfg=null,pre=null}={})=>{
  const slots=mochila.map(n=>`<div class="container-slot container-slot-filled" data-n="${n}"><span class="art-stack" role="img" aria-label="${n}"></span></div>`).join('');
  const shop=loja?`<div class="gump-frame city-shop-gump"><button>Buy</button><button class="aba-rep">Repair</button><button>Fabric</button><div class="city-shop-sell-all-bar"><button data-loja-reparar-tudo ${bloqueado?'disabled':''}>Repair all (6) · 1,240 gp</button></div></div>`:'';
  const hud=telaChars?telaChars.map(c=>`<button class="char-enter" data-n="${c.nome}"><span>${c.nome}</span>\n<span>Level ${c.nivel}</span>\n<span>${c.classe||'Warrior'}</span>\n<span>Enter</span></button>`).join('')
    :`<div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div>${noMundo?'<div class="chrome-id-boss">boss</div>':''}${energia!=null?`<div class="chrome-id-energia-tempo">${energia}</div>`:''}<div class="gump-frame" data-paperdoll-janela></div>${mochila.length?`<div class="gump-frame inventory-gump">Backpack ${slots}</div>`:''}${shop}${corpoExtra}`;
  const dom=new JSDOM(`<body>${hud}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',JSON.stringify(cfg));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;const [hh,mm]=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:'00'}]};return d;};
  w.pecas=pecas;w.consertado=false;w.equipados=[];w.cliques=[];w.reparos=0;w.entrou=[];const d=w.document;
  w.desenhar=()=>{const p=d.querySelector('[data-paperdoll-janela]');if(!p)return;p.innerHTML=['1','2','13','4','6','7','19','9','10','22'].map(c=>{const it=w.pecas.find(x=>x.camada===c);return `<div data-drop-layer="${c}">${it?`<img data-tip="${it.nome}\nDurability ${it.dur} / ${it.max}">`:''}</div>`;}).join('');};
  w.desenhar();
  d.addEventListener('mouseover',e=>{const tip=e.target.getAttribute&&e.target.getAttribute('data-tip');if(!tip)return;let t=d.querySelector('.item-tooltip');if(!t){t=d.createElement('div');t.className='item-tooltip';d.body.appendChild(t);}t.textContent=tip;});
  d.addEventListener('mouseout',()=>{d.querySelector('.item-tooltip')?.remove();});
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)w.cliques.push((b.textContent||'').trim());},true);
  d.querySelectorAll('.container-slot-filled').forEach(s=>s.addEventListener('click',()=>{d.querySelector('.item-bag-menu')?.remove();const n=s.dataset.n;const m=d.createElement('div');m.className='item-bag-menu';m.setAttribute('data-item',n);
    const pode=w.consertado||!quebradas.includes(n);
    m.innerHTML=(pode?'<button>Equip</button>':'')+'<button>Mark as spare</button><button>Destroy</button><button>Sell on the Auction</button><button>Sell on the RMT</button>';d.body.appendChild(m);
    if(pode)m.querySelector('button').addEventListener('click',()=>{w.equipados.push(n);w.pecas.push({camada:camDe(n),nome:n,dur:40,max:40});s.remove();m.remove();w.desenhar();});}));
  const rt=d.querySelector('[data-loja-reparar-tudo]');if(rt)rt.addEventListener('click',()=>{if(rt.disabled)return;w.reparos++;w.consertado=true;});
  d.querySelectorAll('button.char-enter').forEach(b=>b.addEventListener('click',()=>{w.entrou.push(b.dataset.n);if(w.recusar&&w.recusar.includes(b.dataset.n)&&!d.querySelector('.recusa')){const x=d.createElement('div');x.className='recusa';x.textContent='Error: character '+b.dataset.n+' is already in the world. Please wait a moment and try again.';d.body.appendChild(x);}}));
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const PROIBIDOS=/^(Mark as spare|Destroy|Sell on the Auction|Sell on the RMT)$/;
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, padrões, migração, regras fixas ---------- */
  t('@version 7.5+ e constante interna igual (v7.6: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.5;})());
  t('cabeçalho de changelog v7.5 (v7.9: no CHANGELOG.md)', /\/\* v7\.5 \(16\/12\): 1\) conserto e vestir/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  t('padrões: energiaMinimaSozinho 15, mortesFamilia 2, consertoVestirMin 20, consertoVestirLongoMin 30', /energiaMinimaSozinho: 15,/.test(code) && /mortesFamilia: 2,/.test(code) && /consertoVestirMin: 20,/.test(code) && /consertoVestirLongoMin: 30,/.test(code));
  { const w=mk({cfg:{mortesFamilia:3,energiaMinimaVoltar:60}}); t('migração mig75: mortesFamilia salvo 3 vira 2; resto da config mantido', w.__uoAuto.cfg.mortesFamilia===2 && w.__uoAuto.cfg.energiaMinimaVoltar===60 && w.__uoAuto.cfg.mig75===true); }
  { const w=mk({cfg:{mortesFamilia:4,mig75:true}}); t('migração não mexe em valor escolhido depois dela', w.__uoAuto.cfg.mortesFamilia===4); }
  { const i=code.indexOf('const pecasNaMochila'),j=code.indexOf('/* v7.4 falta real'),tr=code.slice(i,j);
    t('rotina de conserto+vestir: só Repair all e Equip (sem venda, descarte, banco ou pontos)', i>0&&j>i&&!/Mark as spare|Destroy|Sell|Bank|banco|vender|comprar\(|skill|stat|atribut/i.test(tr)); }
  t('vestir clica só o botão Equip', /\/\^\(Equip\|Equipar\|Vestir\)\$\/i/.test(code));

  /* ---------- 1) casamento de nomes tolerante ---------- */
  { const w=mk(); const m=w.__uoAuto._mesmaPeca;
    t('prefixo "exceptional" e caixa: casa', m('exceptional spined studded leggings','Spined studded leggings') && m('Leather Tunic','leather tunic'));
    t('peças diferentes não casam', !m('leather tunic','leather leggings') && !m('exceptional leather gloves','leather gorget')); }
  { const w=mk({nome:'Elentari',nivel:77,classe:'warrior',mochila:['exceptional spined studded leggings','shirt']});
    S(w,'equipBom.Elentari',['Spined studded leggings','Shadow iron broadsword']);
    const n=await w.__uoAuto._vestir('Elentari',[{camada:'1',nome:'Shadow iron broadsword'}]);
    t('vestir acha "exceptional spined studded leggings" pela lista sem prefixo', n===1 && w.equipados[0]==='exceptional spined studded leggings' && !/não achei na mochila/.test(LOG(w))); }
  /* ordem armadura → arma → escudo; escudo só com arma de uma mão */
  { const w=mk({nome:'Elentari',nivel:77,classe:'warrior',mochila:['Dull copper order shield','Shadow iron broadsword','Leather gloves']});
    S(w,'equipBom.Elentari',['Dull copper order shield','Shadow iron broadsword','Leather gloves']);
    const n=await w.__uoAuto._vestir('Elentari',[]);
    t('arma de uma mão: armadura, depois a arma, por último o escudo', n===3 && JSON.stringify(w.equipados)==='["Leather gloves","Shadow iron broadsword","Dull copper order shield"]');
    t('nenhum clique em Mark as spare / Destroy / Sell', !w.cliques.some(c=>PROIBIDOS.test(c))); }
  { const w=mk({mochila:['Wooden shield','Gnarled staff','Leather tunic']});
    S(w,'equipBom.MagoMerDin',['Wooden shield','Gnarled staff','Leather tunic']);
    const n=await w.__uoAuto._vestir('MagoMerDin',[]);
    t('arma de duas mãos (cajado): veste só ela, sem escudo', n===2 && JSON.stringify(w.equipados)==='["Leather tunic","Gnarled staff"]' && /escudo não \(arma de duas mãos\): Wooden shield/.test(LOG(w))); }

  /* ---------- 1) conserto + vestir: caso real da MagoMerDin ---------- */
  const MOCH=['leather gloves','leather gorget','leather leggings','leather tunic','leather sleeves','tall straw hat'];
  const BONS=['Gnarled staff','Tall straw hat','Leather tunic','Leather leggings','Leather gorget','Leather sleeves','Leather gloves'];
  let w=mk({mochila:MOCH,quebradas:MOCH,loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}],chars:[{nome:'MagoMerDin',nivel:57,classe:'mage'},{nome:'Juggernaut',nivel:40,classe:'warrior'}]});
  S(w,'equipBom.MagoMerDin',BONS); S(w,'t.equip.MagoMerDin',0);
  let r=await w.__uoAuto._cuidarEquip('MagoMerDin');
  t('falta real com peças quebradas na mochila: Repair all forçado nos 3 ofícios', w.reparos===3 && /reparo farmbuy: Repair all \(6\) · 1,240 gp \(forçado/.test(LOG(w)) && /reparo tailor: .*forçado/.test(LOG(w)) && /reparo carpenter: .*forçado/.test(LOG(w)));
  t('depois do conserto veste as 6 peças da mochila', w.equipados.length===6 && MOCH.every(n=>w.equipados.includes(n)));
  t('log "peças consertadas e vestidas: X, Y"', /peças consertadas e vestidas: Tall straw hat, Leather tunic, Leather leggings, Leather gorget, Leather sleeves, Leather gloves/.test(LOG(w)));
  if (process.env.V75LOG) console.log(LOG(w));
  t('personagem liberado na hora (null, sem semEquip, sem passar a vez, sem ALERTA)', r===null && !(J(w,'semEquip.MagoMerDin',0)>0) && !/passo a vez/.test(LOG(w)) && N(w,/ALERTA/g)===0);
  t('nenhum clique em Mark as spare / Destroy / Sell no ciclo todo', !w.cliques.some(c=>PROIBIDOS.test(c)));
  t('peça quebrada antes do conserto: registrada como "sem botão Equip"', /sem botão Equip: .*Leather tunic/.test(LOG(w)));
  /* limite: 1 ciclo por 20 min */
  { const w2=mk({mochila:MOCH,quebradas:MOCH,loja:true,bloqueado:false,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w2,'equipBom.MagoMerDin',BONS); S(w2,'t.consVest.MagoMerDin',Date.now()-10*60e3);
    const r2=await w2.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('ciclo conserto+vestir há 10 min: não repete (limite de 20 min)', r2===null && w2.reparos===0);
    S(w2,'t.consVest.MagoMerDin',Date.now()-21*60e3);
    const r3=await w2.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('passados 20 min: roda de novo', r3 && w2.reparos===3); }
  /* 'Repair all' bloqueado: ALERTA 1x/h com o texto do botão, volta à reconferência */
  { const w3=mk({mochila:MOCH,quebradas:MOCH,loja:true,bloqueado:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}],chars:[{nome:'MagoMerDin',nivel:57,classe:'mage'},{nome:'Juggernaut',nivel:40,classe:'warrior'}]});
    S(w3,'equipBom.MagoMerDin',BONS); S(w3,'t.equip.MagoMerDin',0);
    const r4=await w3.__uoAuto._cuidarEquip('MagoMerDin');
    t('bloqueado: ALERTA com o texto do botão', /ALERTA: MagoMerDin: 'Repair all' bloqueado \(farmbuy: Repair all \(6\) · 1,240 gp/.test(LOG(w3)) && w3.reparos===0);
    t('bloqueado: segue como falta real com reconferência de 10 min', r4==='falta' && Math.abs(J(w3,'t.equipProx.MagoMerDin')-Date.now()-10*60e3)<5e3 && /próxima conferência em 10 min/.test(LOG(w3)));
    S(w3,'t.consVest.MagoMerDin',Date.now()-21*60e3);
    await w3.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('bloqueado de novo na mesma hora: sem novo ALERTA de reparo', N(w3,/ALERTA: MagoMerDin: 'Repair all' bloqueado/g)===1 && /conserto MagoMerDin: 'Repair all' bloqueado/.test(LOG(w3))); }
  /* sem peça na mochila e sem quebra: não vai à loja */
  { const w4=mk({mochila:['shirt'],loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w4,'equipBom.MagoMerDin',BONS);
    const r5=await w4.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('peças em lugar nenhum: não conserta (nada a fazer na loja)', r5===null && w4.reparos===0 && !L(w4,'t.consVest.MagoMerDin')); }
  /* mochila que não abre: usa o snapshot da v7.4 */
  { const w5=mk({loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w5,'equipBom.MagoMerDin',BONS); S(w5,'snapEquip.MagoMerDin',{t:Date.now()-60e3,mochilaAberta:true,mochilaEquip:MOCH,nemCorpoNemMochila:[]});
    await w5.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('mochila fechada: snapshot mostra as peças na mochila e o conserto roda', w5.reparos===3 && /na mochila \(pelo snapshot\): Tall straw hat/.test(LOG(w5))); }

  /* ---------- 6) falta que passa de 60 min ---------- */
  { const w6=mk({mochila:['shirt'],pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w6,'equipBom.MagoMerDin',BONS); S(w6,'t.equip.MagoMerDin',0); S(w6,'faltaEp.MagoMerDin',{desde:Date.now()-61*60e3,n:6,snap:true});
    await w6.__uoAuto._cuidarEquip('MagoMerDin');
    t('falta há 61 min: ALERTA de falta longa (conserto a cada 30 min, leitura a cada 10)', /ALERTA: MagoMerDin sem armadura do peito há 61 min: conserto e vestir a cada 30 min, leitura a cada 10 min/.test(LOG(w6)));
    S(w6,'t.equipProx.MagoMerDin',Date.now()-1); await w6.__uoAuto._cuidarEquip('MagoMerDin');
    t('ALERTA de falta longa no máx. 1x/h', N(w6,/ALERTA: MagoMerDin sem armadura do peito há/g)===1); }
  { const w7=mk({mochila:MOCH,quebradas:MOCH,loja:true,pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w7,'equipBom.MagoMerDin',BONS); S(w7,'faltaEp.MagoMerDin',{desde:Date.now()-70*60e3,n:7}); S(w7,'t.consVest.MagoMerDin',Date.now()-25*60e3);
    let r7=await w7.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('falta longa: conserto+vestir há 25 min não repete (intervalo 30 min)', r7===null && w7.reparos===0);
    S(w7,'t.consVest.MagoMerDin',Date.now()-31*60e3); r7=await w7.__uoAuto._consertarVestir('MagoMerDin',[{camada:'1',nome:'Gnarled staff',dur:20,durMax:40}]);
    t('falta longa: depois de 30 min roda', !!r7 && w7.reparos===3); }

  /* ---------- 2) troca de personagem: retentativa do mesmo alvo ---------- */
  { const CH=[{nome:'Stornhad',nivel:80,classe:'Warrior'},{nome:'MinamotonoTame',nivel:60,classe:'Archer'}];
    const w8=mk({telaChars:CH,cfg:{rotacaoMenorNivel:false}}); w8.recusar=['MinamotonoTame'];
    S(w8,'escolher',true); S(w8,'ativo','Stornhad'); S(w8,'zerados',{Stornhad:Date.now()});
    await w8.__uoAuto._entrar();
    t('Minamoto recusado ("already in the world"): não volta para o Stornhad sem energia', JSON.stringify(w8.entrou)==='["MinamotonoTame"]');
    t('registra o texto da tela uma vez (até 200 caracteres)', /MinamotonoTame: o jogo recusou a entrada .* Tela: ".*already in the world/.test(LOG(w8)) && N(w8,/Tela: "/g)===1);
    const tp=J(w8,'trocaPend'); t('troca pendente para o mesmo alvo em ~3 min', tp && tp.alvo==='MinamotonoTame' && tp.n===1 && Math.abs(tp.ate-Date.now()-3*60e3)<5e3);
    await w8.__uoAuto._entrar(); t('antes dos 3 min: não clica em ninguém', w8.entrou.length===1);
    S(w8,'trocaPend',{...J(w8,'trocaPend'),ate:Date.now()-1}); w8.document.querySelector('.recusa').remove();
    await w8.__uoAuto._entrar(); t('depois de ~3 min: tenta o MESMO personagem de novo', JSON.stringify(w8.entrou)==='["MinamotonoTame","MinamotonoTame"]' && J(w8,'trocaPend').n===2 && N(w8,/Tela: "/g)===1);
    S(w8,'trocaPend',{...J(w8,'trocaPend'),ate:Date.now()-1}); w8.document.querySelector('.recusa').remove();
    await w8.__uoAuto._entrar(); t('3 falhas seguidas: ALERTA', /ALERTA: MinamotonoTame: 3 tentativas seguidas de entrar recusadas/.test(LOG(w8)) && J(w8,'trocaPend').n===3);
    S(w8,'trocaPend',{...J(w8,'trocaPend'),ate:Date.now()-1}); w8.document.querySelector('.recusa').remove();
    await w8.__uoAuto._entrar(); t('4ª falha: ALERTA único (não repete)', N(w8,/ALERTA: MinamotonoTame/g)===1 && !w8.entrou.includes('Stornhad'));
    S(w8,'trocaPend',{...J(w8,'trocaPend'),ate:Date.now()-1}); w8.document.querySelector('.recusa').remove(); w8.recusar=[];
    await w8.__uoAuto._entrar(); t('jogo aceita: entra com o Minamoto e limpa a pendência', w8.entrou[w8.entrou.length-1]==='MinamotonoTame' && !J(w8,'trocaPend') && /troca: entrou com MinamotonoTame na 5ª tentativa/.test(LOG(w8)));
    t('vigia: aguardando troca conta como parada legítima', (S(w8,'trocaPend',{alvo:'MinamotonoTame',n:1,t:Date.now(),ate:Date.now()+1e5}), w8.__uoAuto._paradaLeg()==='aguardando troca')); }
  { const CH=[{nome:'Stornhad',nivel:80,classe:'Warrior'},{nome:'MinamotonoTame',nivel:60,classe:'Archer'},{nome:'Elentari',nivel:50,classe:'Warrior'}];
    const w9=mk({telaChars:CH,cfg:{rotacaoMenorNivel:false}}); w9.recusar=['MinamotonoTame'];
    S(w9,'escolher',true); S(w9,'ativo','Stornhad'); S(w9,'zerados',{Stornhad:Date.now()});
    await w9.__uoAuto._entrar();
    t('recusado com outro personagem COM energia: vai para ele (Elentari), nunca para o Stornhad', JSON.stringify(w9.entrou)==='["MinamotonoTame","Elentari"]' && !J(w9,'trocaPend')); }
  /* descansando com outro livre: chama a troca; respeita 3 min e a janela do boss */
  { const CH=[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'}];
    const w10=mk({nome:'Stornhad',nivel:80,classe:'warrior',chars:CH,energia:'30min',noMundo:true});
    S(w10,'zerados',{Stornhad:Date.now()-20*60e3}); S(w10,'ultimaTroca',Date.now()-4*60e3);
    t('descansando (30 min < 60) com o Minamoto livre', w10.__uoAuto._descansando()===true && JSON.stringify(w10.__uoAuto._outrosDisp())==='["MinamotonoTame"]');
    await w10.__uoAuto._trocar();
    t('troca chamada sem energia zerada (descansando) e marca escolher', /Stornhad descansando \(30 min de energia\) e há outro personagem livre \(MinamotonoTame\): trocando/.test(LOG(w10)) && J(w10,'escolher')===true);
    S(w10,'escolher',false); await w10.__uoAuto._trocar();
    t('nova tentativa antes de 3 min: não troca', N(w10,/trocando de personagem/g)===1 && J(w10,'escolher')===false); }
  { const CH=[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'}];
    const w11=mk({nome:'Stornhad',nivel:80,classe:'warrior',chars:CH,energia:'30min',noMundo:true,hm:'11:59'});
    S(w11,'zerados',{Stornhad:Date.now()-20*60e3}); await w11.__uoAuto._trocar();
    t('janela do boss (hh:58–hh:03): não troca', !/trocando de personagem/.test(LOG(w11)) && !J(w11,'escolher',false)); }
  { const CH=[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'}];
    const w12=mk({nome:'Stornhad',nivel:80,classe:'warrior',chars:CH,energia:'30min',noMundo:true});
    S(w12,'zerados',{Stornhad:Date.now()-20*60e3,MinamotonoTame:Date.now()-30*60e3}); await w12.__uoAuto._trocar();
    t('descansando sem outro personagem livre: não troca', !/trocando de personagem/.test(LOG(w12))); }

  /* ---------- 3) energia mínima sozinho ---------- */
  { const CH=[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'},{nome:'HahmedHasheed',nivel:35,classe:'warrior'}];
    const w13=mk({nome:'Stornhad',nivel:80,classe:'warrior',chars:CH,energia:'20min',noMundo:true});
    S(w13,'zerados',{Stornhad:Date.now()-60*60e3});
    t('com o Minamoto disponível: mínimo 60 (descansa com 20 min)', w13.__uoAuto._energiaMinima('Stornhad')===60 && w13.__uoAuto._descansando()===true);
    S(w13,'semEquip.MinamotonoTame',Date.now());
    t('Minamoto sem equipamento e Hasheed fora da rotação: mínimo sozinho 15', w13.__uoAuto._energiaMinima('Stornhad')===15);
    t('com 20 min e ninguém disponível: volta a caçar (não descansa) e limpa a marca de zerado', w13.__uoAuto._descansando()===false && !J(w13,'zerados',{}).Stornhad && /nenhum outro personagem disponível na rotação: volto a caçar com 20 min/.test(LOG(w13)));
    S(w13,'semEquip.MinamotonoTame',0); S(w13,'pesado.MinamotonoTame',Date.now()); t('Minamoto com a mochila pesada: também conta como indisponível', w13.__uoAuto._energiaMinima('Stornhad')===15);
    S(w13,'pesado.MinamotonoTame',0); S(w13,'zerados',{MinamotonoTame:Date.now()-10*60e3,Stornhad:Date.now()}); t('Minamoto zerado recente: sozinho (15)', w13.__uoAuto._energiaMinima('Stornhad')===15);
    w13.document.querySelector('.chrome-id-energia-tempo').textContent='10min'; t('com 10 min (abaixo de 15): continua descansando', w13.__uoAuto._descansando()===true); }
  { const CH=[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'}];
    const w14=mk({nome:'Stornhad',nivel:80,classe:'warrior',chars:CH,energia:'20min',noMundo:true,hm:'11:50'});
    S(w14,'zerados',{MinamotonoTame:Date.now()-10*60e3});
    t('boss iminente e ele é o personagem do boss: mantém 60 (sem redução extra)', w14.__uoAuto._energiaMinima('Stornhad')===60); }

  /* ---------- 4) vigia: parada legítima não recarrega ---------- */
  { const w15=mk({nome:'MagoMerDin',noMundo:true,energia:'5h10min'});
    w15.__uoAuto._progresso(Date.now()-16*60e3); S(w15,'ultimoReload',0); S(w15,'semEquip.MagoMerDin',Date.now());
    w15.__uoAuto._vigia(true);
    t('sem equipamento há 16 min: "parada legítima (sem equipamento) há 16 min", sem recarregar', /parada legítima \(sem equipamento\) há 16 min: não recarrego/.test(LOG(w15)) && !/recarregando/.test(LOG(w15)));
    w15.__uoAuto._vigia(true); t('log de parada legítima no máx. 1x/30 min', N(w15,/parada legítima/g)===1);
    S(w15,'semEquip.MagoMerDin',0); S(w15,'pausa.MagoMerDin',Date.now()+5*60e3); S(w15,'t.logParadaLeg',0); w15.__uoAuto._vigia(true);
    t('pausa de morte: parada legítima', /parada legítima \(pausa de morte\)/.test(LOG(w15)) && !/recarregando/.test(LOG(w15)));
    S(w15,'pausa.MagoMerDin',0); S(w15,'t.todosBloq',Date.now()); S(w15,'t.logParadaLeg',0); w15.__uoAuto._vigia(true);
    t('todos bloqueados: parada legítima', /parada legítima \(todos os personagens bloqueados\)/.test(LOG(w15)) && !/recarregando/.test(LOG(w15)));
    S(w15,'t.todosBloq',0); S(w15,'consertando.MagoMerDin',Date.now()); S(w15,'t.logParadaLeg',0); w15.__uoAuto._vigia(true);
    t('reparo em andamento: parada legítima', /parada legítima \(reparo em andamento\)/.test(LOG(w15)) && !/recarregando/.test(LOG(w15)));
    S(w15,'consertando.MagoMerDin',0); w15.__uoAuto._vigia(true);
    t('sem motivo conhecido: recarrega ("16 min sem caçar")', /recarregando: 16 min sem caçar/.test(LOG(w15))); }
  { const w16=mk({nome:'Stornhad',nivel:80,classe:'warrior',noMundo:true,energia:'20min',chars:[{nome:'Stornhad',nivel:80,classe:'warrior'},{nome:'MinamotonoTame',nivel:60,classe:'archer'}]});
    S(w16,'zerados',{Stornhad:Date.now()-30*60e3}); w16.__uoAuto._progresso(Date.now()-40*60e3); w16.__uoAuto._vigia(true);
    t('descansando por energia: parada legítima, sem recarregar', /parada legítima \(descansando por energia\) há 40 min/.test(LOG(w16)) && !/recarregando/.test(LOG(w16))); }
  { const w17=mk({nome:'Stornhad',nivel:80,classe:'warrior',noMundo:true,energia:'3h',hm:'12:20'}); w17.__uoAuto._progresso(Date.now()-20*60e3); w17.__uoAuto._vigia(true);
    t('janela do boss: parada legítima', /parada legítima \(janela do boss\)/.test(LOG(w17)) && !/recarregando/.test(LOG(w17))); }
  { const w18=mk({telaChars:[{nome:'Stornhad',nivel:80},{nome:'MinamotonoTame',nivel:60}]});
    S(w18,'trocaPend',{alvo:'MinamotonoTame',n:1,t:Date.now()-12*60e3,ate:Date.now()+60e3});
    for (let i=0;i<2;i++) w18.__uoAuto._vigia(true);
    t('tela de personagens aguardando a troca: o "fora do jogo há 10 min" não dispara', !/recarregando/.test(LOG(w18))); }
  t('vigia continua recarregando por carregamento preso e loop parado (código mantido)', /motivos\.push\('carregamento preso'\)/.test(code) && /motivos\.push\('loop parado'\)/.test(code));

  /* ---------- 5) mortes: família na 2ª morte; sem grupo próprio na família por 60 min ---------- */
  const PARTY='<div class="party-slot-card is-lead"><strong class="friends-nome">[RED] NotDead ★</strong></div><div class="party-slot-card"><strong class="friends-nome">MinamotonoTame</strong></div><button class="party-sair">Leave</button>';
  { const w19=mk({nome:'MinamotonoTame',nivel:60,classe:'archer',noMundo:true,corpoExtra:PARTY});
    w19.__uoAuto._processarMorte('MinamotonoTame','gargoyle');
    t('1ª morte em gargoyle: família ainda não evitada', !(J(w19,'mortes',{}).MinamotonoTame||{}).gargoyle);
    w19.__uoAuto._processarMorte('MinamotonoTame','gargoyle');
    t('2ª morte em gargoyle em 12 h: família evitada por 12 h', (J(w19,'mortes',{}).MinamotonoTame||{}).gargoyle>Date.now()-5e3 && /2 em gargoyle\/12 h → família evitada por 12 h/.test(LOG(w19)));
    t('2 mortes em 10 min no grupo de [RED] NotDead: sai e sem grupo próprio em gargoyle por 60 min', /2 mortes em 10 min no grupo de \[RED\] NotDead: saindo/.test(LOG(w19)) && Math.abs((J(w19,'semProprioFam.MinamotonoTame',{}).gargoyle||0)-Date.now()-60*60e3)<5e3 && /sem grupo próprio em gargoyle por 60 min/.test(LOG(w19)));
  }
  /* melhorCaca (grupo próprio) pula a família marcada; o bestiário precisa estar salvo antes de o script carregar */
  { const fam=(n,rec)=>({card:n,criaturas:[{nome:n,rec,dif:'trivial',papel:'comum',xp:500}]});
    /* v8.4 D2: gargoyle é veto fixo de caçada própria; a marca semProprioFam é testada com 'ogre' (mesmo papel que a gargoyle tinha aqui: a 1ª escolha) */
    const dados={};['ogre','ratman','orc','troll','ettin','lizardman','skeleton','zombie','harpy','headless'].forEach((n,i)=>dados[n]=fam(n,n==='ogre'?50:20+i));
    const op={nome:'MinamotonoTame',nivel:60,classe:'archer',noMundo:true,cfg:{margemSoloFragil:0,fichaJogo:false},pre:x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados}))};
    const wB=mk(op), livre=wB.__uoAuto._melhorCaca(60);
    const wC=mk({...op,pre:x=>{op.pre(x);x.localStorage.setItem('uoAuto.semProprioFam.MinamotonoTame',JSON.stringify({ogre:Date.now()+30*60e3}));}}), marcado=wC.__uoAuto._melhorCaca(60);
    t('sem a marca a caçada própria seria ogre; com a marca escolhe outra família', livre && livre.fam==='ogre' && marcado && marcado.fam!=='ogre');
    const wD=mk({...op,pre:x=>{op.pre(x);x.localStorage.setItem('uoAuto.semProprioFam.MinamotonoTame',JSON.stringify({ogre:Date.now()-1}));}});
    t('marca vencida (60 min): ogre volta a valer', wD.__uoAuto._melhorCaca(60)?.fam==='ogre');
    const dG={...dados,gargoyle:fam('gargoyle',55)}, wG=mk({...op,pre:x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:dG}))});
    t('v8.4 D2: gargoyle (a de rec maior) nunca é a caçada própria, mesmo em modo observação', wG.__uoAuto._melhorCaca(60)?.fam==='ogre'); }
  /* grupo escolhido pelo usuário: família nunca é evitada */
  { const w23=mk({nome:'MinamotonoTame',nivel:60,classe:'archer',noMundo:true,corpoExtra:PARTY});
    S(w23,'grupoUsuario',{lider:'[RED] NotDead',nome:'MinamotonoTame',t:Date.now()});
    w23.__uoAuto._processarMorte('MinamotonoTame','gargoyle'); w23.__uoAuto._processarMorte('MinamotonoTame','gargoyle');
    t('grupo escolhido por você: 2 mortes não evitam a família', !(J(w23,'mortes',{}).MinamotonoTame||{}).gargoyle && /grupo escolhido por você: família não é evitada/.test(LOG(w23))); }
  { const w24=mk({nome:'Elentari',nivel:77,classe:'warrior',noMundo:true});
    w24.__uoAuto._processarMorte('Elentari','dragon'); w24.__uoAuto._processarMorte('Elentari','gargoyle');
    t('mortes em famílias diferentes: nenhuma evitada', Object.keys(J(w24,'mortes',{}).Elentari||{}).length===0 && !L(w24,'semProprioFam.Elentari')); }
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
