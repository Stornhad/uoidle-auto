// v8.7 (SPEC-v8.7.md): R-v87-1 Valor; -2 lugar e dano; -3 personagem do boss por desempenho; -4 energia (só registro); -5 alerta com o lugar; -6 penalidade (só registro); -7 ehMeu com tag; -8 auditoria.
// UOAUTO_SRC=<arquivo> roda os mesmos testes sobre outra cópia do script (usado nas mutações).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(process.env.UOAUTO_SRC||path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API86=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8'));
const API87=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v87.json'),'utf8'));
const API90=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8')); // v9.0: versões seguintes podem ADICIONAR chaves
/* mesmo harness da tests/v86.js (hm = hora BRT simulada; semDono = o tick desta aba age); w.niveis = cliques em .hunt-nivel */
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

/* painel de virtudes simulado (o da tests/v73.js): clicar num slot desenha o painel; Activate/Renew compra */
const virt=(est,ouro=200000)=>`<div class="chrome-id-moeda">${ouro}</div><div class="gump-frame virtude-gump">VIRTUES<div>${Object.keys(est).map(v=>`<button data-virtude="${v.toLowerCase()}" data-ativa="${est[v]?'1':'0'}">${v}</button>`).join('')}</div><div class="virtude-painel"></div></div>`;
const ligar=(w,est,custo=5000)=>{const d=w.document;w.compradas=[];let at=null;const des=()=>{const e=est[at];d.querySelector('.virtude-painel').innerHTML=`${at} ${e?`Active — ${typeof e==='number'?e+'min':'3h 20min'}`:`Inactive ${custo.toLocaleString('en-US')} gold`} <button class="ativar">${e?'Renew':'Activate'}</button>`;};
  d.addEventListener('click',ev=>{const s=ev.target.closest('[data-virtude]');if(s){at=Object.keys(est).find(k=>k.toLowerCase()===s.dataset.virtude);des();return;}
    if(ev.target.closest('.ativar')){w.compradas.push(at);est[at]=true;d.querySelector(`[data-virtude="${at.toLowerCase()}"]`).dataset.ativa='1';des();}});return w;};
const PADRAO86=['Compassion','Spirituality','Honesty','Justice'];

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, CHANGELOG ---------- */
  t('@version 8.7+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.7;})());
  t('CHANGELOG com o bloco v8.7', /^## v8\.7 \(22\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk(),ks=Object.keys(w.__uoAuto);t('API da v8.6 intacta e igual a tests/api-v87.json', API86.every(k=>ks.includes(k)) && API87.every(k=>ks.includes(k)) && ks.every(k=>API90.includes(k))); w.__uoAuto.stop(); }

  /* ---------- 1) Valor ---------- */
  const todas=()=>({Valor:false,Justice:false,Honesty:false,Spirituality:false,Compassion:false});
  const compra=async(o={},est=todas(),ouro=200000,custo=5000,modo='periodica')=>{const w=ligar(mk({...EL,...o,corpo:virt(est,ouro)}),est,custo);w.r=await w.__uoAuto._virt(modo);return w;};
  { const w=await compra();t('1 elegível: compra na ordem Compassion, Spirituality, Honesty, Justice, Valor', w.compradas.join()==='Compassion,Spirituality,Honesty,Justice,Valor' && w.r.ok.includes('Valor')); w.__uoAuto.stop(); }
  for(const [q,o] of [['cfg.boss desligado',{cfg:{boss:false}}],['nível abaixo de nivelMinBoss',{nivel:24}],['fora da rotação',{cfg:{mig5918:true,foraRotacao:['Elentari']}}],['nivelMinBoss maior',{cfg:{nivelMinBoss:98}}]]){
    const w=await compra(o);t(`1 ${q}: ignora o Valor (sem compra, sem falha no log), as outras seguem`, w.compradas.join()==='Compassion,Spirituality,Honesty,Justice' && !('Valor' in w.r.falha) && !w.r.desligadas.includes('Valor') && !/Valor/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=await compra({nivel:25});t('1 nível igual ao mínimo: compra', w.compradas.includes('Valor')); w.__uoAuto.stop(); }
  const soValor=()=>({Compassion:true,Spirituality:true,Honesty:true,Justice:true,Valor:false});
  { const w=await compra({},soValor(),34000);t('1 sem ouro acima da reserva: não compra e não segura a caçada', w.compradas.length===0 && /sem ouro/.test(w.r.falha.Valor) && w.r.semOuro===0 && w.__uoAuto._semProtecao()===false); w.__uoAuto.stop(); }
  { const w=await compra({},soValor(),500000,70000);t('1 custo acima de virtudesOuroMax: não compra', w.compradas.length===0 && /acima do teto/.test(w.r.falha.Valor)); w.__uoAuto.stop(); }
  { const est=soValor();est.Compassion=false;const w=ligar(mk({...EL,corpo:virt(est,20000)}),est);const u=w.__uoAuto;u._marcarPend(['Compassion']);const p=J(w,'virtPend.Elentari');p.prox=0;S(w,'virtPend.Elentari',p);await u._cuidarVirt();
    t('1 depois da morte: Compassion comprada, Valor sem ouro: protegido do mesmo jeito', w.compradas.join()==='Compassion' && u._semProtecao()===false && /protegido de novo/.test(LOG(w))); u.stop(); }
  { const est={Compassion:true,Spirituality:true,Honesty:true,Justice:true};const w=await compra({},est);await w.__uoAuto._virt('periodica');
    t('1 painel sem Valor: 1 registro, sem falha, segue', N(w,/virtude Valor não encontrada no painel/g)===1 && !('Valor' in w.r.falha)); w.__uoAuto.stop(); }
  { const w=await compra({},{...soValor(),Valor:10});const a=w.compradas.length;const w2=await compra({},{...soValor(),Valor:10},200000,5000,false);
    t('1 renovação igual às de 24 h: periódica não renova ativa; checagem completa renova com menos de 35 min', a===0 && w2.compradas.join()==='Valor'); w.__uoAuto.stop();w2.__uoAuto.stop(); }
  for(const [q,l,quer] of [['padrão antiga',PADRAO86,[...PADRAO86,'Valor'].join()],['personalizada',['Compassion','Honesty'],'Compassion,Honesty']]){const w=mk({cfg:{virtudesNomes:l}});t(`1 lista salva ${q}: ${quer}`, w.__uoAuto.cfg.virtudesNomes.join()===quer && J(w,'cfg').virtudesNomes.join()===quer); w.__uoAuto.stop();}
  { const w=mk({cfg:{mig87:true,virtudesNomes:PADRAO86}});t('1 você tirou o Valor depois da migração: não volta', w.__uoAuto.cfg.virtudesNomes.join()===PADRAO86.join()); w.__uoAuto.stop(); }

  /* ---------- 2) lugar e dano ---------- */
  { const w=mk(),f=x=>JSON.stringify(w.__uoAuto._lerLugar(x));
    for(const [tx,q] of [['Victory! Your place: #7 of 40 Your damage: 12,345 Damage by player 1 Foo 99',{pos:7,total:40,dano:12345}],['Your place:#12 of 40Your damage:5120Bob 1',{pos:12,total:40,dano:5120}],['Your place: #1 of 1',{pos:1,total:1,dano:null}],
      ['Seu lugar: #3 de 22 Seu dano: 1.234.567',{pos:3,total:22,dano:1234567}],['Sua posição: 3º de 22 Seu dano: 1.2K',{pos:3,total:22,dano:1200}],['Your damage: 1234 rank 7',null],['Your place: #50 of 40',null],['Your place: #0 of 40',null],['Your place: ? of ?',null],['',null],[null,null]])
      t(`2 texto "${String(tx).slice(0,40)}": ${JSON.stringify(q)}`, f(tx)===JSON.stringify(q)); w.__uoAuto.stop(); }
  const vit=tx=>`<div class="gump-frame v"><div>${tx}</div><button data-boss-vitoria-ok>OK</button></div>`;const BOA='Victory! Your place: #7 of 40 Your damage: 12,345';
  { const w=mk({...EL,hm:'08:03',corpo:vit(BOA)});const u=w.__uoAuto;await u._prompts();const e=u.bossLugares('Elentari');
    t('2 tela de vitória: grava {t,h,pos,total,dano} e fecha', e.length===1 && e[0].h===8 && e[0].pos===7 && e[0].total===40 && e[0].dano===12345 && e[0].t>0 && w.cliques.includes('OK') && J(w,'bossLugar.Elentari').length===1);
    await u._prompts();t('2 a mesma tela lida de novo não duplica', u.bossLugares('Elentari').length===1);
    t('2 bossLugares() devolve todos', JSON.stringify(Object.keys(u.bossLugares()))==='["Elentari"]' && u.bossLugares('Ninguem').length===0); u.stop(); }
  { const w=mk({...EL,hm:'08:03',corpo:vit('Victory! nada')});await w.__uoAuto._prompts();t('2 texto que não casa: não registra e fecha do mesmo jeito', w.__uoAuto.bossLugares('Elentari').length===0 && w.cliques.join()==='OK'); w.__uoAuto.stop(); }
  { const ls={'bossLugar.Elentari':[...Array(20)].map((_,i)=>({t:Date.now()-(21-i)*4*36e5,h:4,pos:i+1,total:40,dano:1}))};const w=mk({...EL,hm:'08:03',corpo:vit(BOA),ls});await w.__uoAuto._prompts();const e=w.__uoAuto.bossLugares('Elentari');
    t('2 guarda só os últimos 20', e.length===20 && e[0].pos===2 && e[19].pos===7); w.__uoAuto.stop(); }
  { const w=mk({ls:{'bossLugar.in world':[1],'bossLugar.a?':[1],'bossLugar.Elentari':[]}});t('2 limpeza de nomes inválidos inclui bossLugar', L(w,'bossLugar.in world')==null && L(w,'bossLugar.a?')==null && L(w,'bossLugar.Elentari')!=null); w.__uoAuto.stop(); }

  /* ---------- 3) personagem do boss por desempenho ---------- */
  const agora=Date.now(),lug=(n,pc,total=100)=>[...Array(n)].map((_,i)=>({t:agora-(n-i)*4*36e5,h:4,pos:pc,total,dano:1}));
  const AB=[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'Elentari',nivel:90,classe:'warrior'}];
  const esc=(st,el,o={})=>{const w=mk({hm:'15:50',chars:AB,...o,ls:{'bossLugar.Stornhad':st,'bossLugar.Elentari':el,...(o.ls||{})}});const u=w.__uoAuto;w.a=u.bossAlvo();u.bossAlvo();w.b=u._candidatoTickets();w.n=N(w,/boss: escolhi /g);w.l=LOG(w);u.stop();return w;};
  { const w=esc(lug(5,70),lug(5,20));t('3 5 amostras e diferença grande: vai a Elentari nas duas funções; 1 registro por boss', w.a==='Elentari' && w.b==='Elentari' && w.n===1 && /boss: escolhi Elentari por desempenho \(média #20% contra Stornhad 70%\)/.test(w.l) && !/fora do boss por regra/.test(w.l)); }
  for(const [q,st,el,o,quer] of [['0 amostras',[],[],{},'Stornhad'],['2 amostras',lug(2,70),lug(2,20),{},'Stornhad'],['só a Elentari com amostras',lug(2,70),lug(5,20),{},'Stornhad'],['3 amostras',lug(3,70),lug(3,20),{},'Elentari'],['empate',lug(5,40),lug(5,40),{},'Stornhad'],['diferença 0,14',lug(5,40),lug(5,26),{},'Stornhad'],['diferença 0,15',lug(5,40),lug(5,25),{},'Elentari'],
    ['o de maior nível é o melhor',lug(5,20),lug(5,70),{},'Stornhad'],['só as últimas 6 contam',[...lug(6,90),...lug(6,20)],[...lug(6,1),...lug(6,30)],{},'Stornhad'],['personagemGauntlet Stornhad',lug(5,70),lug(5,20),{cfg:{personagemGauntlet:'Stornhad'}},'Stornhad'],['personagemGauntlet fora dos elegíveis: regra de nível',lug(5,70),lug(5,20),{cfg:{personagemGauntlet:'Outro'}},'Stornhad'],
    ['bossPorDesempenho: false',lug(5,70),lug(5,20),{cfg:{bossPorDesempenho:false}},'Stornhad'],['Elentari zerada',lug(5,70),lug(5,20),{ls:{zerados:{Elentari:agora}}},'Stornhad']]){
    const w=esc(st,el,o);t(`3 ${q}: ${quer}`, w.a===quer && w.b===quer && w.n===(quer==='Elentari'?1:0)); }
  { const tk=(a,b)=>({tickets:{Stornhad:{df:a,t:agora},Elentari:{df:b,t:agora}}});const x=esc(lug(5,70),lug(5,20),{hm:'23:50',ls:tk(5,4)}),y=esc(lug(5,70),lug(5,20),{hm:'23:50',ls:tk(5,5)});t('3 Dark Father: só entre os 5/5', x.a==='Stornhad' && y.a==='Elentari'); }

  /* ---------- 4) energia: só registro ---------- */
  const rec=Object.fromEntries(['t.workersCheck','t.coleta','t.correio','t.diaria.Stornhad','t.guilda.Stornhad','t.mortesLog','t.reparoAgendado.Stornhad','t.prey.Stornhad','t.juntarMeus','t.juntar','t.juntarAmigos','t.equip.Stornhad','t.equipProx.Stornhad'].map(k=>[k,Date.now()]));
  const calmo={reabastecer:false,manterVirtudes:false,checarEquipamento:false,reparar:false};const EN=/boss 16:00: energia de /g;
  { const w=mk({hm:'15:54',semDono:true,pre:best,ls:{...rec,tickets:{Stornhad:{df:4,t:Date.now()}}},cfg:calmo,energia:'0h 40min'});const u=w.__uoAuto;await u.tick();const a=N(w,EN);w.hm='15:55';await u.tick();await u.tick();w.hm='15:57';await u.tick();
    t('4 às :55 (não às :54): 1 linha por boss com barra, nível e tickets', a===0 && N(w,EN)===1 && /boss 16:00: energia de Stornhad 40 min \(barra\), nível 95, tickets 4\/5/.test(LOG(w))); u.stop(); }
  { const w=mk({hm:'14:55',semDono:true,pre:best,ls:rec,cfg:calmo});await w.__uoAuto.tick();t('4 fora de hora de boss: nada', !/energia de Stornhad \d+ min \(/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:00',energia:'???',ls:{energiaChars:{Stornhad:{min:30,t:Date.now()}}},corpo:painel(0)+entrar.replace('data-boss-entrar','data-boss-entrar disabled')});await w.__uoAuto._cuidarBoss();await w.__uoAuto._cuidarBoss();
    t('4 Entrar desligado: 1 registro; barra ilegível = estimada; não clica nem conta tentativa', N(w,EN)===1 && /energia de Stornhad 30 min \(estimada\)/.test(LOG(w)) && !w.cliques.includes('Enter') && w.__uoAuto._estadoBoss().tentBoss===0); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:00',corpo:painel(0)+entrar+'<div data-boss-aviso>You need energy</div>'});await w.__uoAuto._cuidarBoss();t('4 aviso do jogo: registra', N(w,EN)===1); w.__uoAuto.stop(); }
  { const w=mk({hm:'16:00',energia:'2h 0min',corpo:painel(0)+entrar,cfg:{reentrarSemVirtude:true}});const u=w.__uoAuto,av=relogio(w);await u._cuidarBoss();w.document.querySelector('.chrome-id-energia-tempo').textContent='1h 0min';av(5e3);await u._cuidarBoss();
    t('4 novo clique em Entrar: vale a energia de antes do 1º', w.cliques.filter(x=>x==='Enter').length===2 && J(w,'energiaBoss.Stornhad').min===120); u.stop(); }
  for(const [e,quer] of [['0h 5min',undefined],['0h 6min','Stornhad']]){const w=mk({hm:'15:50',energia:e});t(`4 limite de energia não mudou: ${e} -> ${quer||'ninguém'}`, w.__uoAuto.bossAlvo()===quer); w.__uoAuto.stop();}
  { const s=semCom(code);t('4 nenhuma decisão lê energiaBoss', !/energiaBoss|energiaDoBoss/.test(s.slice(s.indexOf('const bossSemEnergia'),s.indexOf('const avisoTicketsBoss'))) && (s.match(/'energiaBoss\.'/g)||[]).length===2); }

  /* ---------- 2/4/5) resumo e alerta depois do boss ---------- */
  const luta=async(tx,hm='16:01',ls={},p=painel(0))=>{const w=mk({hm,corpo:p+entrar,semDono:true,pre:best,energia:'2h 0min',ls:{...rec,...ls},cfg:calmo});const u=w.__uoAuto;w.av=relogio(w);const d=w.document;
    await u._cuidarBoss();d.querySelector('[data-boss-entrar]').outerHTML='<div data-boss-sair>x</div>';await u._cuidarBoss();d.querySelector('.chrome-id-energia-tempo').textContent='1h 0min';w.av(3*MIN);d.querySelector('[data-boss-sair]').remove();
    if(tx){d.body.insertAdjacentHTML('beforeend',vit(tx));d.querySelector('.v [data-boss-vitoria-ok]').addEventListener('click',()=>d.querySelector('.v').remove());}
    w.av(25e3);await u.tick();w.res=(LOG(w).match(/boss \d\d:00: entrou .*/)||[''])[0];w.av(181e3);await u._conferirTicket();w.al=(LOG(w).match(/ALERTA: entrou no boss.*/)||[''])[0];u.stop();return w;};
  { const w=await luta('Victory! Your place: #21 of 40 Your damage: 5,000');
    t('2 resumo com lugar, dano e ticket esperado: talvez (21 de 40, dentro do top 50)', w.res.includes('ticket ?, lugar #21/40, dano 5000, ticket esperado: talvez (metade de cima'));
    t('4 resumo com a energia lida antes de entrar (não a de depois)', w.res.endsWith(', energia 120 min (barra)'));
    t('5 alerta com a regra, o lugar e a energia', w.al.includes('(regra do jogo: só a metade de cima em dano recebe; seu lugar: #21 de 40) | energia antes de entrar: 120 min (barra)')); }
  { const w=await luta('Victory! Your place: #20 of 40');t('2 lugar = M/2: ticket esperado sim; sem dano no texto', w.res.includes('lugar #20/40, ticket esperado: sim')); }
  { const w=await luta('Victory!',undefined,{'bossLugar.Stornhad':[{t:Date.now()-24*36e5,h:16,pos:3,total:9,dano:1}]});t('5 sem lugar lido (e o de ontem não vale): "lugar não lido"', !/lugar/.test(w.res) && w.al.includes('(regra do jogo: só a metade de cima em dano recebe; lugar não lido)')); }
  { const w=await luta('Victory! Your place: #2 of 40','00:01',{tickets:{Stornhad:{df:5,t:Date.now()}}},painel(1,'5/5'));t('2 Dark Father: lugar sem "ticket esperado"', /boss 00:00: .*lugar #2\/40/.test(w.res) && !/ticket esperado/.test(w.res)); }
  { const w=mk({corpo:painel(0)});w.__uoAuto._lerTickets();t('5 linha informativa com a regra certa', /faltam 1 \(16:00\); o ticket vai para a metade de cima em dano\./.test(LOG(w)) && !/dá o ticket/.test(code)); w.__uoAuto.stop(); }

  /* ---------- 6) penalidade: só registro ---------- */
  const comPen=(c,tx,attr)=>c.replace('<button class="pedir">',`<small ${attr?`data-lfg-pen="${attr}"`:''}>${tx}</small><button class="pedir">`);
  const pega=async(cards,o={})=>{const w=mk({nome:'ZERO',nivel:60,classe:'warrior',corpo:lfg(...cards),pre:best,...o});w.g=await w.__uoAuto._escolherTodas(60);return w;};
  { const w=mk();const f=w.__uoAuto._penTexto;t('6 leitura do texto', f('−35% XP & ouro')===35 && f('-7 % XP')===7 && f('+25% XP')===0 && f('Custos −5% ouro')===0 && f('')===0 && f(null)===0); w.__uoAuto.stop(); }
  { const a=await pega([card('Rion',3)]),b=await pega([comPen(card('Rion',3),'−35% XP & ouro')]);
    t('6 só no texto: registra e não muda o valor nem a escolha', a.g.lider==='Rion' && b.g.lider==='Rion' && a.g.xph>0 && a.g.xph===b.g.xph && b.g.pen===0 && N(b,/penalidade de nível no grupo de Rion: −35%/g)===1 && !/penalidade/.test(LOG(a)));
    const av=relogio(b);await b.__uoAuto._escolherTodas(60);const n1=N(b,/penalidade de nível/g);av(61*MIN);await b.__uoAuto._escolherTodas(60);t('6 1x/h por grupo', n1===1 && N(b,/penalidade de nível/g)===2);
    const c=await pega([comPen(card('Rion',3),'−35% XP & ouro','35')]);t('6 atributo do card: o desconto da v5.9.26 continua', Math.abs(c.g.xph-a.g.xph*0.65)<1e-6*a.g.xph && /grupo de Rion: −35%/.test(LOG(c))); for(const w of [a,b,c])w.__uoAuto.stop(); }
  { const w=await pega([comPen(card('Rion',3),'−60% XP & ouro')],{ls:{grupoUsuario:{lider:'Rion',nome:'ZERO',t:Date.now()}}});t('6 grupo escolhido por você: continua escolhido', w.g?.lider==='Rion'); w.__uoAuto.stop(); }

  /* ---------- 7) ehMeu com tag ---------- */
  { const w=mk({ls:{}});const f=w.__uoAuto._ehMeu;t('7 com e sem tag, ★ e caixa', ['Elentari','[SA] Elentari','[SA]Elentari','[sa] elentari ★',' Elentari '].every(f) && !['[SA] Rion','Elentari2','[Elentari]','',null].some(f)); w.__uoAuto.stop(); }
  { const w=mk({nome:'ZERO',nivel:95,classe:'warrior',corpo:lfg(card('[SA] Elentari',2)),pre:best});const g=await w.__uoAuto._escolherTodas(95);t('7 card com tag vale como personagem meu', !!g && g.meu===true); w.__uoAuto.stop(); }
  { const w=mk({nome:'ZERO',nivel:95,classe:'warrior',corpo:caca('facil')+party('[SA] Elentari','ZERO'),pre:best});for(let i=0;i<3;i++)w.__uoAuto._processarMorte('ZERO','Terathan Drone','[SA] Elentari');
    t('7 regras de morte: líder meu com tag não é ignorado', !Object.keys(J(w,'liderRuim',{})).length); w.__uoAuto.stop(); }

  /* ---------- 8) auditoria ---------- */
  { // elegivelBoss contra a regra antiga (copiada da v8.6), em todas as combinações de filtro
    const H=36e5,op=[[null,'zerados',4*H,2*H],[null,'parado',4*H,2*H],[null,'semEquip',3*H,H],[null,'faltaEquip',13*H,11*H]];let dif=0,n=0,sim=0;
    for(const logado of [true,false])for(const energia of ['0h 5min','0h 6min','???'])for(const nivel of [24,25])for(const fora of [false,true])for(let m=0;m<81;m++){
      if(!logado&&energia!=='???')continue;const c={nome:'Elentari',nivel,classe:'warrior'};const ls={};let k=m;const v={};
      for(const [,nm,velho,novo] of op){const x=k%3;k=(k-x)/3;v[nm]=x===0?0:Date.now()-(x===1?velho:novo);if(!x)continue;if(nm==='zerados')ls.zerados={Elentari:v[nm]};else ls[nm+'.Elentari']=v[nm];}
      const w=esc.w||(esc.w={});const key=[logado,energia,fora].join();const W=w[key]||(w[key]=mk({nome:logado?'Elentari':'Stornhad',nivel:90,energia,chars:[c],cfg:{mig5918:true,foraRotacao:fora?['Elentari']:[]}}));
      for(const q of ['zerados','parado.Elentari','semEquip.Elentari','faltaEquip.Elentari'])W.localStorage.removeItem('uoAuto.'+q);for(const[q,z]of Object.entries(ls))S(W,q,z);
      const semEnergia=logado?({'0h 5min':5,'0h 6min':6}[energia]??Infinity)<=5:v.zerados>Date.now()-60*60e3*3;
      const antiga=!fora&&!semEnergia&&!(v.parado>Date.now()-3*H)&&!(v.semEquip>Date.now()-2*H||v.faltaEquip>Date.now()-12*H)&&nivel>=25;
      n++;if(antiga)sim++;if(W.__uoAuto._elegivelBoss(c)!==antiga)dif++; }
    for(const W of Object.values(esc.w))W.__uoAuto.stop();
    t(`8 elegivelBoss igual à regra antiga em ${n} combinações (${sim} elegíveis)`, dif===0 && sim>0 && sim<n); }
  { const w=mk();t('8 elegivelBoss com entrada vazia', w.__uoAuto._elegivelBoss(null)===false && w.__uoAuto._elegivelBoss({nivel:99})===false); w.__uoAuto.stop(); }
  { const w=mk({nivel:104,corpo:caca('facil')+party('Stornhad'),ls:{cacaDoScript:{fam:'TERATHANS',nome:'Stornhad',t:agora,dif:'facil'}},pre:best});const r=w.__uoAuto._vetoDif();
    t('8 veto de dificuldade: só o registro, nenhum clique, difAoVivo forçado a false', r===true && w.niveis.length===0 && w.cliques.length===0 && N(w,/veto: não mudo a dificuldade com a caçada em andamento \(era facil\)/g)===1 && w.__uoAuto.cfg.difAoVivo===false); w.__uoAuto.stop();
    const x=mk({nivel:104,corpo:caca('facil')+party('Rion','Stornhad'),ls:{cacaDoScript:{fam:'TERATHANS',nome:'Stornhad',t:agora}},pre:best});t('8 …no grupo de outro líder: nada', x.__uoAuto._vetoDif()===false && !/veto:/.test(LOG(x))); x.__uoAuto.stop(); }
  { const s=semCom(code),v=s.slice(s.indexOf('const vetarDifAoVivo'),s.indexOf('const tick = async'));t('8 veto sem cálculo e sem clique; 1 só clique de dificuldade no código (abertura)', v.length>0 && !/recEfetivo|click/.test(v) && (s.match(/hunt-nivel\[data-nivel=/g)||[]).length===1); }
  { const w=mk();t('8 chaves mortas removidas; as demais e a observação ficam', !['loot','armaDoPersonagem','difMaxDuoProprio'].some(k=>k in w.__uoAuto.cfg) && w.__uoAuto.cfg.modoObservacao===true && w.__uoAuto.cfg.liderRuimMeuMin===20 && /\? 3000 :/.test(code)); w.__uoAuto.stop(); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
