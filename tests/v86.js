// v8.6 (SPEC-v8.6.md): R-v86-1 nome inválido; -2 munição só com arco/besta; -3 teto de consumo; -4 pedidos a personagem meu; -5 tela de vitória; -6 retomar agora; -7 resumo por boss; -9 diagnóstico do ticket.
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API85=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'));
const API86=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8'));
const API87=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v87.json'),'utf8')); // v8.7: versões seguintes podem ADICIONAR chaves (em tests/api-v87.json)
/* mesmo harness da tests/v85.js (hm = hora BRT simulada; semDono = o tick desta aba age); w.niveis = cliques em .hunt-nivel */
const mk=({nome='Stornhad',nivel=95,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,ls={},pre=null,energia='10h 0min',semDono=false}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div><span class="chrome-id-energia-tempo">${energia}</span>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',typeof cfg==='string'?cfg:JSON.stringify(cfg));
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
  if(!semDono) w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;w.hm=hm;w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second){const [hh,mm,ss='00']=w.hm.split(':');return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:ss}]};}return d;};
  w.cliques=[];w.niveis=[];const d=w.document;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;w.cliques.push((b.textContent||'').trim());if(b.classList.contains('hunt-nivel'))w.niveis.push(b.dataset.nivel);},true);
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const relogio=w=>{let off=0;const n0=w.Date.now.bind(w.Date);w.Date.now=()=>n0()+off;return ms=>{off+=ms;};}; // avança o relógio do script
const semCom=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
const MIN=60e3;
const entrar='<div class="boss-info"></div><button data-boss-entrar>Enter</button>';
const party=(...ns)=>`<div class="gump-frame party-gump">Party<button class="party-sair">Leave</button>${ns.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const NIV=['trivial','facil','medio','desafiador','dificil','pesadelo','inferno'];
const vivos=at=>`<div class="hunt-niveis-vivos">${NIV.map(n=>`<button class="hunt-nivel${n===at?' chrome-btn-active':''}" aria-pressed="${n===at}" data-nivel="${n}">${n}</button>`).join('')}</div>`;
const caca=at=>`<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-stop">Stop</button>${vivos(at)}</div>`;
const fam={card:'terathandrone',criaturas:[{nome:'Terathan Drone',rec:40,dif:'trivial',papel:'comum',xp:900},{nome:'Terathan Warrior',rec:50,dif:'medio',papel:'forte',xp:2000},{nome:'Terathan Matriarch',rec:60,dif:'dificil',papel:'elite',xp:6000}]};
const painel=(n16,df='4/5',n20=1)=>`<div class="gump-frame boss-gump"><div class="boss-acoes"></div><div class="boss-gauntlet">Server time: 16:01 GMT-3 04:00 1 08:00 5 12:00 1 16:00 ${n16} 20:00 ${n20} 00:00 ${df}</div></div>`;
const selo=w=>w.document.getElementById('uoauto-badge');const vermelho=w=>/170, ?20, ?20/.test(selo(w).style.background);

const nomeNaTela=(w,n)=>{const p=w.document.querySelector('.chrome-portrait-wrap').parentElement;p.childNodes[1].nodeValue=`\n${n}\nwarrior · x`;};
const mochila=(a,m)=>`<div role="progressbar" aria-label="Weight" aria-valuenow="${a}" aria-valuemax="${m}"></div>`;
const EL={nome:'Elentari',nivel:97,classe:'warrior'};
const best=x=>x.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:{TERATHANS:fam,...Object.fromEntries([...Array(10)].map((_,i)=>['F'+i,{card:null,criaturas:[]}]))}}));
const card=(l,n,nv=97)=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-head"><strong>${l}</strong></div><div class="hunt-lfg-card-classe"><small>${nv}</small></div><span class="hunt-lfg-vagas">${n}/6</span><span class="hunt-lfg-regras"><img src="/hunt/dif4.png"></span><div class="hunt-lfg-card-arte" data-tip="Terathan Drone"></div><button class="pedir">Ask</button></div>`;
const lfg=(...cs)=>`<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="lfg">LFG</button>${cs.join('')}</div>`;

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.6+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.6;})());
  t('CHANGELOG com o bloco v8.6', /^## v8\.6 \(22\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk(),ks=Object.keys(w.__uoAuto);t('API da v8.5 intacta e igual a tests/api-v86.json', API85.every(k=>ks.includes(k)) && API86.every(k=>ks.includes(k)) && ks.every(k=>API87.includes(k))); w.__uoAuto.stop(); }

  /* ---------- 1) nome inválido ---------- */
  for(const n of ['in world','Placing Elentari in the world...','Colocando X no mundo','Reading the map','Lendo o mapa','ab','a'.repeat(21),'Foo Bar']){
    const w=mk({...EL,corpo:caca('facil')});nomeNaTela(w,n);const u=w.__uoAuto,av=relogio(w),antes=Object.keys(w.localStorage).filter(k=>/^uoAuto\.(consumo|arma|equip|tickets)/.test(k)).length;
    u._consumo({arrow:{qtd:1000}});av(4*MIN);u._consumo({arrow:{qtd:900}});u._lerTickets();
    t(`1 nome "${n.slice(0,24)}" não vale e não grava nada`, u._nome()==='' && Object.keys(w.localStorage).filter(k=>/^uoAuto\.(consumo|arma|equip|tickets)/.test(k)).length===antes && !Object.keys(w.localStorage).some(k=>k.startsWith('uoAuto.')&&k.endsWith('.')));
    const n1=N(w,/ignorando nome inválido \("/g);av(61*MIN);u._nome();t('1 …log 1x/hora', n1===1 && N(w,/ignorando nome inválido \("[^\n]+"\): carregando/g)===2); u.stop(); }
  for(const n of ['Elentari','ZERO','Zé9','Yuri KC']){const w=mk({...EL,nome:n});t(`1 nome real "${n}" vale`, w.__uoAuto._nome()===n && !/nome inválido/.test(LOG(w))); w.__uoAuto.stop();}
  { const w=mk({...EL,nome:'Sir Novo',chars:[{nome:'Sir Novo',nivel:9,classe:'mage'}]});t('1 nome com espaço da tela de personagens vale', w.__uoAuto._nome()==='Sir Novo'); w.__uoAuto.stop(); }
  { const w=mk({...EL,ls:{'consumo.in world':{taxa:{arrow:9}},'mortes.hist.in world':[1],'t.equip.in world':5,'virtMorte.Compassion.in world':5,'arma.':'x','consumo.Elentari':{taxa:{}},'consumo.Yuri KC':{taxa:{}},'equip.Outro-Nome X':{t:1},'falhaItem.nightshade':5}});
    const tem=k=>L(w,k)!=null;
    t('1 na carga apaga só as chaves de nome inválido', !['consumo.in world','mortes.hist.in world','t.equip.in world','virtMorte.Compassion.in world','arma.'].some(tem) && ['consumo.Elentari','consumo.Yuri KC','equip.Outro-Nome X','falhaItem.nightshade','chars','cfg'].every(tem));
    t('1 …e registra quantas', /nomes inválidos: 5 chave\(s\) removida\(s\)/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk(EL);t('1 sem chave inválida: nenhum log de limpeza', !/nomes inválidos/.test(LOG(w))); w.__uoAuto.stop(); }

  /* ---------- 2) munição ---------- */
  for(const [arma,arrow,bolt] of [['Composite Bow',true,false],['Arco longo',true,false],['Heavy Crossbow',false,true],['Besta pesada',false,true],['Axe of the Heavens',false,false],['Katana / Shield',false,false],['Gnarled staff',false,false],['',false,false]]){
    const w=mk({...EL,corpo:mochila(50,500),ls:{...(arma?{'arma.Elentari':arma}:{}),'consumo.Elentari':{ult:null,taxa:{arrow:700,bolt:700}}}});const u=w.__uoAuto;
    const cs=u._compras({arrow:{qtd:100},bolt:{qtd:100}}).map(x=>x.k), rA=u._precisaRepor({arrow:{qtd:40,pouco:true},bolt:{qtd:9999},bandage:{qtd:150}},true).r, rB=u._precisaRepor({bolt:{qtd:40,pouco:true},arrow:{qtd:9999},bandage:{qtd:150}},true).r;
    t(`2 arma "${arma||'desconhecida'}": arrow ${arrow?'sim':'não'}, bolt ${bolt?'sim':'não'} (inútil, compra e aviso do jogo)`, u._municaoInutil('arrow')===!arrow && u._municaoInutil('bolt')===!bolt && cs.includes('arrow')===arrow && cs.includes('bolt')===bolt && rA===arrow && rB===bolt); u.stop(); }
  { const w=mk({...EL,ls:{'arma.Elentari':'Axe of the Heavens'}});t('2 outros itens não são munição', !w.__uoAuto._municaoInutil('bandage') && !w.__uoAuto._municaoInutil('garlic')); w.__uoAuto.stop(); }
  { const w=mk({...EL,corpo:mochila(50,500),ls:{'arma.Elentari':'Crossbow','consumo.Elentari':{ult:null,taxa:{arrow:400}}}});const c=w.__uoAuto._compras({arrow:{qtd:0},bolt:{qtd:0}}).filter(x=>/arrow|bolt/.test(x.k));t('2 trocou arco por besta: compra bolts sem consumo medido deles (v5.9.18; v8.9: até a meta 1000)', c.length===1 && c[0].k==='bolt' && c[0].qtd===1000); w.__uoAuto.stop(); }

  /* ---------- 3) teto de consumo ---------- */
  const mede=(k,q0,q1,min,ls={})=>{const w=mk({...EL,corpo:caca('facil'),ls:{'arma.Elentari':'Bow',...ls}});const u=w.__uoAuto,av=relogio(w);u._consumo({[k]:{qtd:q0}});av(min*MIN);if(w.antes2)w.antes2();u._consumo({[k]:{qtd:q1}});w.c=J(w,'consumo.Elentari');u.stop();return w;};
  for(const [k,teto] of [['arrow',3000],['bolt',3000],['healPotion',600],['bandage',600],['spidersSilk',1500],['outroItem',2000]]){
    const a=mede(k,1e4,1e4-Math.round(teto*1.1/2),30),b=mede(k,1e4,1e4-Math.round(teto*0.9/2),30);
    t(`3 ${k}: acima de ${teto}/h descarta (sem taxa nem pico) e registra; abaixo grava`, a.c.taxa[k]===undefined && a.c.pico[k]===undefined && new RegExp(`consumo absurdo descartado: ${k} \\d+/h`).test(LOG(a)) && b.c.taxa[k]>0 && b.c.pico[k]>0 && !/absurdo/.test(LOG(b))); }
  { const a=mede('arrow',200,10,5),b=mede('arrow',200,10,12),c=mede('arrow',200,30,5);
    t('3 queda de 95% em 5 min: descarta; em 12 min ou queda de 85%: grava', a.c.taxa.arrow===undefined && /absurdo/.test(LOG(a)) && b.c.taxa.arrow>0 && c.c.taxa.arrow>0); }
  { const w=mk({...EL,corpo:caca('facil')});const u=w.__uoAuto,av=relogio(w);u._consumo({arrow:{qtd:200}});av(2*MIN);S(w,'t.loja',w.Date.now());av(3*MIN);u._consumo({arrow:{qtd:10}});t('3 …com compra/reparo registrado no meio: grava', J(w,'consumo.Elentari').taxa.arrow>0); u.stop(); }
  { const w=mk({...EL,corpo:caca('facil')});const u=w.__uoAuto,av=relogio(w);for(let i=0;i<4;i++){u._consumo({arrow:{qtd:9000}});av(5*MIN);u._consumo({arrow:{qtd:5000}});av(5*MIN);}const a=N(w,/absurdo/g);av(61*MIN);u._consumo({arrow:{qtd:9000}});av(5*MIN);u._consumo({arrow:{qtd:5000}});t('3 log 1x/hora por item', a===1 && N(w,/absurdo/g)===2); u.stop(); }
  { const w=mk({...EL,corpo:mochila(0,9000)+caca('facil'),ls:{'arma.Elentari':'Bow','consumo.Elentari':{ult:null,uso:{arrow:Date.now()},pico:{arrow:21747},taxa:{arrow:8145,healPotion:5000}}}});const u=w.__uoAuto;
    const c=Object.fromEntries(u._compras({arrow:{qtd:0},healPotion:{qtd:0}}).map(x=>[x.k,x.qtd]));
    t('3 taxa absurda já gravada: limitada ao teto; a compra fica na meta fixa (v8.9)', c.arrow===1000 && c.healPotion===15 && u._taxas().arrow===3000);
    u._consumo({arrow:{qtd:500}});t('3 …e o registro é corrigido na próxima leitura', J(w,'consumo.Elentari').taxa.arrow===3000 && J(w,'consumo.Elentari').pico.arrow===3000); u.stop(); }

  /* ---------- 4) pedidos a personagem meu ---------- */
  const g=(cards,ls={},o={})=>{const w=mk({nome:'ZERO',nivel:95,classe:'warrior',corpo:lfg(...cards),ls,pre:best,...o});w.av=relogio(w);w.pega=async()=>(await w.__uoAuto._escolherTodas(95))?.lider||null;return w;};
  const ag=Date.now();
  { const w=g([card('Elentari',2)]);t('4 sem recusa: pede ao meu personagem', await w.pega()==='Elentari'); w.__uoAuto.stop(); }
  { const w=g([card('Elentari',2)],{liderRuim:{Elentari:ag-19*MIN}});const a=await w.pega();w.av(2*MIN);t('4 liderRuim há 19 min: ignora; aos 21 min volta a pedir', a===null && await w.pega()==='Elentari'); w.__uoAuto.stop(); }
  { const w=g([card('Elentari',2)],{liderRuim:{Elentari:ag-9*MIN}},{cfg:{liderRuimMeuMin:5}});t('4 cfg.liderRuimMeuMin vale', await w.pega()==='Elentari'); w.__uoAuto.stop(); }
  { const w=g([card('Rion',3)],{liderRuim:{Rion:ag-30*MIN}});w.pega=async()=>(await w.__uoAuto._escolherTodas(60))?.lider||null;const a=await w.pega();w.av(31*MIN);t('4 líder de fora: continua 1 h', a===null && await w.pega()==='Rion'); w.__uoAuto.stop(); }
  for(const [q,ls] of [['usuario',{grupoUsuario:{lider:'[SA] Elentari',nome:'ZERO',t:ag}}],['herdado',{herdarGrupo:{lider:'Elentari',usuario:true,t:ag}}]]){
    const w=g([card('Elentari',1)],{...ls,liderRuim:{Elentari:ag},liderRuimMeu:{Elentari:{ate:ag+36e5,rec:[]}},meuSozinho:{Elentari:{desde:ag-14*MIN,ult:ag}}});t(`4 líder ${q}: nunca é ignorado`, await w.pega()==='Elentari' && w.__uoAuto._meuIgnorado('Elentari')===false); w.__uoAuto.stop(); }
  { const w=g([card('Rion',3)],{grupoUsuario:{lider:'Rion',nome:'ZERO',t:ag},liderRuim:{Rion:ag}});t('4 líder de fora escolhido por você: também não é ignorado', await w.pega()==='Rion'); w.__uoAuto.stop(); }
  /* ciclo completo: pede, não aceita, espera */
  const recusa=async w=>{const u=w.__uoAuto;u._ocioso(w.Date.now()-MIN);const n0=N(w,/pediu grupo de Elentari/g);await u._cuidarCaca();const pediu=N(w,/pediu grupo de Elentari/g)>n0;w.av(61e3);await u._cuidarCaca();return pediu;};
  const base={cfg:{lerSessoes:false,semSolo:['ZERO'],focarMissoes:false,fallbackTerathan:{ativo:false},trocarPersonagem:false}};
  { const w=g([card('Elentari',2)],{},base);const r=[];
    r.push(await recusa(w));const ate=()=>Math.round((J(w,'liderRuimMeu').Elentari.ate-w.Date.now())/MIN),a1=ate();w.av(21*MIN);S(w,'semSoloProx.ZERO',0);
    r.push(await recusa(w));const a2=ate();w.av(21*MIN);S(w,'semSoloProx.ZERO',0);r.push(await recusa(w));const a3=ate();
    t('4 não aceite: 20 min, 20 min e 40 min no 3º seguido em 1 h', r.every(Boolean) && a1===20 && a2===20 && a3===40 && N(w,/Elentari não aceitou \(ignorado por 20 min\)/g)===2 && N(w,/Elentari não aceitou \(ignorado por 40 min\)/g)===1);
    w.av(25*MIN);const x=await w.pega();w.av(16*MIN);t('4 …aos 25 min ainda ignorado; aos 41 pede de novo', x===null && await w.pega()==='Elentari'); w.__uoAuto.stop(); }
  { const w=g([card('Elentari',2)],{liderRuimMeu:{Elentari:{ate:0,rec:[ag-30*MIN,ag-25*MIN]}}},base);const u=w.__uoAuto;u._ocioso(w.Date.now()-MIN);await u._cuidarCaca();
    w.document.body.insertAdjacentHTML('beforeend',party('[SA] Elentari','ZERO'));await u._cuidarCaca();
    t('4 aceitou: zera a sequência e não vira "não aceitou"', !J(w,'liderRuimMeu').Elentari && !/não aceitou/.test(LOG(w)));
    w.av(6*MIN);u._ocioso(w.Date.now()-6*MIN);await u._cuidarCaca();w.document.querySelector('.party-gump').remove();
    t('4 grupo parado há 5 min de personagem meu (com tag): 20 min sem pedir', /grupo parado há 5 min, saindo \(\[SA\] Elentari ignorado por 20 min\)/.test(LOG(w)) && u._meuIgnorado('Elentari')===true && await w.pega()===null); u.stop(); }
  { const w=g([card('Elentari',1)]);const a=await w.pega();w.av(6*MIN);const b=await w.pega();w.av(5*MIN);const c=await w.pega();
    t('4 grupo 1/6 meu: pede até 10 min; aos 11 min sem ninguém entrar para', a==='Elentari' && b==='Elentari' && c===null && /grupo de Elentari \(meu personagem\) está 1\/6 há 11 min sem ninguém entrar: não peço por 20 min/.test(LOG(w)));
    w.av(21*MIN);t('4 …20 min depois volta a pedir', await w.pega()==='Elentari'); w.__uoAuto.stop(); }
  { const w=g([card('Elentari',1)]);await w.pega();w.av(6*MIN);w.document.querySelector('.hunt-lfg-vagas').textContent='2/6';await w.pega();w.document.querySelector('.hunt-lfg-vagas').textContent='1/6';w.av(5*MIN);
    t('4 …alguém entrou no meio: o relógio recomeça', await w.pega()==='Elentari'); w.__uoAuto.stop(); }

  /* ---------- 5) tela de vitória ---------- */
  const vit=(tx,cls='gump-frame')=>`<div class="${cls} v"><div>${tx}</div><button data-boss-vitoria-ok>OK</button></div>`;
  { const longo='Victory!  Your damage 1234\n rank 7 ticket '+'x'.repeat(2000);const w=mk({...EL,hm:'08:03',corpo:vit(longo)});let noClique=null;w.document.querySelector('[data-boss-vitoria-ok]').addEventListener('click',()=>{noClique=/tela de vitória: Victory!/.test(LOG(w));});
    await w.__uoAuto._prompts();const l=J(w,'log').filter(x=>/tela de vitória/.test(x)),b=w.__uoAuto.bossVitoria();
    t('5 lê antes de clicar; log ≤ 400, espaços compactados; depois fecha', noClique===true && l.length===2 && /boss: tela de vitória: Victory! Your damage 1234 rank 7 ticket x+$/.test(l[0]) && l[0].split('tela de vitória: ')[1].length===400 && /tela de vitória fechada/.test(l[1]) && w.cliques.join()==='OK');
    t('5 texto completo (≤ 1500) e hora em bossVitoria.<nome>', b.texto.length===1500 && b.t>0 && J(w,'bossVitoria.Elentari').texto===b.texto); w.__uoAuto.stop(); }
  { const w=mk({...EL,corpo:vit('')});await w.__uoAuto._prompts();t('5 sem texto: registra e fecha do mesmo jeito', /boss: tela de vitória sem texto lido/.test(LOG(w)) && w.cliques.join()==='OK' && !w.__uoAuto.bossVitoria()); w.__uoAuto.stop(); }

  /* ---------- 6) retomar agora ---------- */
  { const w=mk({hm:'15:55',ls:{pausado:true,pausaEstado:{t:Date.now()-5*MIN,nome:'Stornhad'}},semDono:true});const u=w.__uoAuto;for(let i=0;i<5;i++)await u.tick();u._amostra();const b=()=>w.document.getElementById('uoauto-retomar');
    t("6 selo vermelho com 'retomar agora'; sozinho nunca retoma", !!b() && b().textContent==='retomar agora' && vermelho(w) && J(w,'pausado')===true && !/retomado/.test(LOG(w)));
    b().click();t('6 clique: retoma 1 vez (não pausa de novo) e o botão some', J(w,'pausado')===false && N(w,/retomado pelo usuário/g)===1 && N(w,/pausado pelo usuário/g)===0 && !b() && !vermelho(w)); u.stop(); }
  { const w=mk({hm:'10:30',ls:{pausado:true},semDono:true});await w.__uoAuto.tick();t('6 fora de hh:50–hh:05: sem o botão', !w.document.getElementById('uoauto-retomar')); w.__uoAuto.stop(); }

  /* ---------- 7) resumo por boss; 8) diagnóstico ---------- */
  const rec=Object.fromEntries(['t.workersCheck','t.coleta','t.correio','t.diaria.Stornhad','t.guilda.Stornhad','t.mortesLog','t.reparoAgendado.Stornhad','t.prey.Stornhad','t.juntarMeus','t.juntar','t.juntarAmigos','t.equip.Stornhad','t.equipProx.Stornhad'].map(k=>[k,Date.now()]));
  const arena=(w,v)=>{const d=w.document;d.querySelector('[data-boss-entrar]')?.remove();d.querySelector('[data-boss-sair]')?.remove();if(v)d.body.insertAdjacentHTML('beforeend',v);};
  const SAIR='<div data-boss-sair>x</div>',ENT='<button data-boss-entrar>Enter</button>';
  const luta=async(mortes,o={})=>{const w=mk({hm:o.hm||'16:01',corpo:painel(0)+entrar,semDono:true,pre:best,ls:{...rec,...(o.ls||{})},cfg:{reabastecer:false,manterVirtudes:true,reentrarSemVirtude:true,checarEquipamento:false,reparar:false,cacaFixa:null}});const u=w.__uoAuto;w.av=relogio(w);
    await u._cuidarBoss();arena(w,SAIR);await u._cuidarBoss();
    for(let i=0;i<mortes;i++){w.av(MIN);arena(w,ENT);await u._cuidarBoss();w.av(3e3);await u._cuidarBoss();arena(w,SAIR);await u._cuidarBoss();w.av(20e3);await u._cuidarBoss();}
    w.av(MIN);if(o.vit){w.document.body.insertAdjacentHTML('beforeend',vit('Victory! damage 77 rank 9'));}
    arena(w,'');w.av(25e3);if(o.vit)w.document.querySelector('.v [data-boss-vitoria-ok]').addEventListener('click',()=>w.document.querySelector('.v').remove());
    await u.tick();return w;};
  { const w=await luta(0);t('7 sem morte: 1 linha de resumo depois de "boss terminou"', /boss terminou\n[^\n]*boss 16:00: entrou sim, mortes 0, reentradas 0, ticket \?/.test(LOG(w)) && N(w,/boss 16:00: entrou/g)===1); w.__uoAuto.stop(); }
  { const w=await luta(2,{vit:true});const u=w.__uoAuto;const n=(LOG(w).match(/entrando de novo/g)||[]).length;
    t('7 duas mortes, 4 cliques em Entrar: mortes 2, reentradas 2', n===4 && LOG(w).includes('boss 16:00: entrou sim, mortes 2, reentradas 2, ticket ?'));
    w.av(181e3);await u._conferirTicket();const al=J(w,'log').find(x=>/ALERTA: entrou no boss das 16:00/.test(x))||'';
    t('8 alerta com o painel de agora, o de antes e a tela de vitória', /\(painel: [^)]*16:00 0[^)]*\) \| painel antes de entrar: [^|]*04:00 1 08:00 5[^|]* \| tela de vitória: Victory! damage 77 rank 9/.test(al));
    t('7 complemento: ticket não subiu', N(w,/boss 16:00: ticket não subiu/g)===1);
    S(w,'t.correioResgatado',w.Date.now());w.document.querySelector('.boss-gump').outerHTML=painel(1);w.av(91e3);await u._conferirTicket();
    t('7 complemento: ticket recebido', N(w,/boss 16:00: ticket recebido/g)===1); u.stop(); }
  { const w=await luta(0,{ls:{'bossVitoria.Stornhad':{t:Date.now()-4*36e5,texto:'velha'}}});w.av(181e3);await w.__uoAuto._conferirTicket();t('8 tela de vitória de outro boss não entra no alerta', /ALERTA: entrou no boss/.test(LOG(w)) && !/velha/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=await luta(0,{hm:'19:59:31'});t('7 entrada às 19:59:31: resumo das 20:00', /boss 20:00: entrou sim/.test(LOG(w))); w.__uoAuto.stop(); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
