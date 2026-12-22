// v7.3: virtudes pós-morte (todas) e periódica; piso de reagente do mago e taxa que não cai com estoque zerado; disjuntor de grupo próprio parado; webhook opcional; log 6000 + diário 30 dias
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=({nome='Stornhad',nivel=80,classe='mage',corpo='',chars=null,pre,quota}={})=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}</div>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  if(quota){const orig=w.Storage.prototype.setItem;const tot=()=>Object.keys(w.localStorage).reduce((a,k)=>a+w.localStorage.getItem(k).length,0);w.Storage.prototype.setItem=function(k,v){const old=(this.getItem(k)||'').length;if(tot()-old+String(v).length>quota)throw new Error('QuotaExceededError');return orig.call(this,k,v);};}
  w.fetches=[];w.fetch=async(url,o)=>{w.fetches.push({url,o});return {ok:true,status:204};};
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const LOG=w=>(J(w,'log',[])||[]).join('\n');
const pesoBar=(a,m)=>`<div role="progressbar" aria-label="Weight" aria-valuenow="${a}" aria-valuemax="${m}"></div>`;
/* painel de virtudes simulado: slot [data-virtude] + .virtude-painel com 'Active — 3h 20min' ou custo e botão Activate */
const painelVirt=(estado,custo=25000)=>`<div class="chrome-id-moeda">${estado.__ouro??200000}</div><div class="gump-frame virtude-gump">VIRTUES<div>${Object.keys(estado).filter(k=>!k.startsWith('__')).map(v=>`<button data-virtude="${v.toLowerCase()}" data-ativa="${estado[v]===true||typeof estado[v]==='number'?'1':'0'}">${v}</button>`).join('')}</div><div class="virtude-painel"></div></div>`;
const ligarVirt=(w,estado,custo=25000)=>{const d=w.document;w.compradas=[];let atual=null;
  const desenhar=()=>{const v=atual,e=estado[v],p=d.querySelector('.virtude-painel');const ativa=e===true||typeof e==='number';const c=typeof custo==='object'?custo[v]:custo;
    p.innerHTML=`${v} ${ativa?`Active — ${typeof e==='number'?e+'min':'3h 20min'}`:`Inactive ${c.toLocaleString('en-US')} gold`} <button class="ativar">${ativa?'Renew':'Activate'}</button>`;};
  d.addEventListener('click',ev=>{const s=ev.target.closest('[data-virtude]');if(s){atual=[...Object.keys(estado)].find(k=>k.toLowerCase()===s.dataset.virtude);desenhar();return;}
    if(ev.target.closest('.ativar')){w.compradas.push(atual);estado[atual]=true;d.querySelector(`[data-virtude="${atual.toLowerCase()}"]`).dataset.ativa='1';desenhar();}});};
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão / regras fixas ---------- */
  t('@version 7.3+ e constante interna igual (v7.4: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.3;})());
  t('@grant continua none', /\/\/ @grant\s+none\n/.test(code) && !/\/\/ @connect/.test(code.slice(0,code.indexOf('==/UserScript=='))) && !/GM_xmlhttpRequest\(/.test(code));
  t('cabeçalho de changelog v7.3 (v7.9: no CHANGELOG.md)', /\/\* v7\.3 \(15\/12\): 1\) virtudes/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const i=code.indexOf('await cuidarVirtudes(nome)'),j=code.indexOf('await tratarPesado(nome)) return; // v7.1'),k=code.indexOf("await cuidarEquipamento(nome)) return;"); /* v7.4: a rotina de equipamento virou cuidarEquipamento */ t('checagem de virtudes roda antes das rotinas que encerram o ciclo (pesado, equipamento)', i>0 && i<j && i<k); }

  /* ---------- 1) virtudes ---------- */
  let est={Compassion:true,Spirituality:false,Honesty:false,Justice:false};
  let w=mk({nome:'Elentari',classe:'warrior',corpo:painelVirt(est)}); ligarVirt(w,est);
  w.__uoAuto._marcarPend(['Compassion','Spirituality'],'morte detectada');
  let p=J(w,'virtPend.Elentari'); t('morte marca C/S pendentes e conferir todas', p && p.todas===true && p.lista.join()==='Compassion,Spirituality' && w.__uoAuto._semProtecao()===true);
  p.prox=Date.now()-1000; w.localStorage.setItem('uoAuto.virtPend.Elentari',JSON.stringify(p));
  let r=await w.__uoAuto._cuidarVirt();
  t('pós-morte: compra na ordem Spirituality, Honesty, Justice (Compassion já ativa)', r==='pendentes' && w.compradas.join()==='Spirituality,Honesty,Justice');
  t('log "virtudes: Spirituality, Honesty, Justice estavam desligadas (motivo: pós-morte)"', /virtudes: Spirituality, Honesty, Justice estavam desligadas \(motivo: pós-morte\)/.test(LOG(w)));
  p=J(w,'virtPend.Elentari'); t('pendência resolvida: protegido e todas conferidas', p.lista.length===0 && p.todas===false && w.__uoAuto._semProtecao()===false && /protegido de novo/.test(LOG(w)));
  t('diário: 3 virtudes reativadas', J(w,'dia.'+(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()).chars.Elentari.virtudes===3);
  r=await w.__uoAuto._cuidarVirt(); t('logo depois: periódica não roda (30 min)', r===null);
  /* Honesty/Justice pendentes não seguram a caçada: ouro só para as de morte (reserva 30000 nas outras) */
  est={Compassion:false,Spirituality:false,Honesty:false,Justice:false,__ouro:60000};
  w=mk({nome:'Elentari',classe:'warrior',corpo:painelVirt(est)}); ligarVirt(w,est);
  w.__uoAuto._marcarPend(['Compassion','Spirituality']); p=J(w,'virtPend.Elentari'); p.prox=0; w.localStorage.setItem('uoAuto.virtPend.Elentari',JSON.stringify(p));
  w.document.querySelector('.chrome-id-moeda').textContent='40000';
  await w.__uoAuto._cuidarVirt(); p=J(w,'virtPend.Elentari');
  t('ouro 40000: compra C e S; H e J ficam por falta de ouro acima da reserva', w.compradas.join()==='Compassion,Spirituality' && /Honesty falhou \(sem ouro/.test(LOG(w)));
  t('H/J sem comprar não deixam a caça conservadora', w.__uoAuto._semProtecao()===false && p.todas===false);
  /* só H/J pendentes (linha do jogo) não seguram a caçada */
  w=mk({nome:'Elentari',classe:'warrior'}); w.__uoAuto._marcarPend(['Honesty','Justice'],'log do jogo');
  p=J(w,'virtPend.Elentari'); t('Honesty/Justice pendentes: conferir todas, sem caça conservadora', p.todas===true && p.lista.length===0 && w.__uoAuto._semProtecao()===false && !/caça conservadora/.test(LOG(w).split('\n').pop()));
  /* periódica */
  est={Compassion:true,Spirituality:true,Honesty:10,Justice:false};
  w=mk({nome:'Elentari',classe:'warrior',corpo:painelVirt(est)}); ligarVirt(w,est);
  w.localStorage.setItem('uoAuto.t.virtudes.Elentari',String(Date.now()-31*60e3));
  r=await w.__uoAuto._cuidarVirt();
  t('periódica após 31 min: compra só a desligada (Justice); Honesty ativa com 10 min não é renovada', r==='periodica' && w.compradas.join()==='Justice');
  t('log "virtudes: Justice estava desligada (motivo: periódica)"', /virtudes: Justice estava desligada \(motivo: periódica\)/.test(LOG(w)));
  w.localStorage.setItem('uoAuto.t.virtudes.Elentari',String(Date.now()-29*60e3)); r=await w.__uoAuto._cuidarVirt(); t('periódica com 29 min: não roda', r===null);
  /* teto de ouro */
  est={Compassion:true,Spirituality:true,Honesty:false,Justice:true};
  w=mk({nome:'Elentari',classe:'warrior',corpo:painelVirt({...est,__ouro:500000})}); ligarVirt(w,est,70000);
  w.localStorage.setItem('uoAuto.t.virtudes.Elentari','0'); await w.__uoAuto._cuidarVirt();
  t('custo acima do teto (70000 > 60000): não compra e registra a falha', w.compradas.length===0 && /Honesty falhou \(custo 70000 acima do teto\)/.test(LOG(w)));

  /* ---------- 2) reagentes do mago ---------- */
  const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  w=mk({nome:'MagoMerDin',nivel:30,corpo:'<button class="hunt-stop">Stop</button>'});
  const cons=(taxa,q,extra={})=>w.localStorage.setItem('uoAuto.consumo.MagoMerDin',JSON.stringify({ult:{t:Date.now()-10*60e3,q},taxa,...extra}));
  cons({blackPearl:40},{blackPearl:0}); w.__uoAuto._consumo({blackPearl:{qtd:0}});
  t('estoque zerado: taxa não cai (40 continua)', J(w,'consumo.MagoMerDin').taxa.blackPearl===40);
  cons({blackPearl:40},{blackPearl:300},{uso:{blackPearl:Date.now()-36e5},pico:{blackPearl:100}});
  for(let i=0;i<15;i++){const h=J(w,'consumo.MagoMerDin');h.ult={t:Date.now()-10*60e3,q:{blackPearl:300}};w.localStorage.setItem('uoAuto.consumo.MagoMerDin',JSON.stringify(h));w.__uoAuto._consumo({blackPearl:{qtd:300}});}
  t('sem uso mas com uso recente (1 h): taxa não cai abaixo de 1/4 do pico (25)', Math.abs(J(w,'consumo.MagoMerDin').taxa.blackPearl-25)<0.01);
  cons({blackPearl:40},{blackPearl:300},{uso:{blackPearl:Date.now()-50*36e5},pico:{blackPearl:100}});
  for(let i=0;i<15;i++){const h=J(w,'consumo.MagoMerDin');h.ult={t:Date.now()-10*60e3,q:{blackPearl:300}};w.localStorage.setItem('uoAuto.consumo.MagoMerDin',JSON.stringify(h));w.__uoAuto._consumo({blackPearl:{qtd:300}});}
  t('uso há mais de 48 h: a taxa decai normalmente', J(w,'consumo.MagoMerDin').taxa.blackPearl<1);
  cons({blackPearl:10},{blackPearl:300}); w.__uoAuto._consumo({blackPearl:{qtd:240}}); { const h=J(w,'consumo.MagoMerDin'); t('gasto medido: atualiza taxa, uso e pico', h.taxa.blackPearl>10 && h.uso.blackPearl>Date.now()-5000 && h.pico.blackPearl>300); }
  w=mk({nome:'MagoMerDin',nivel:30}); w.localStorage.setItem('uoAuto.consumo.MagoMerDin',JSON.stringify({ult:{t:Date.now()-10*60e3,q:{blackPearl:300}},taxa:{blackPearl:40}}));
  w.__uoAuto._consumo({blackPearl:{qtd:300}}); t('fora da caçada: taxa não muda', J(w,'consumo.MagoMerDin').taxa.blackPearl===40);
  /* piso */
  const SUP=(o={})=>Object.fromEntries(['blackPearl','mandrakeRoot','sulfurousAsh','bloodMoss','nightshade','spidersSilk','garlic','ginseng'].map(k=>[k,{qtd:o[k]??500}]));
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(100,380),pre:w=>w.localStorage.setItem('uoAuto.consumo.MagoMerDin',JSON.stringify({ult:null,taxa:{blackPearl:0.001,mandrakeRoot:0,sulfurousAsh:0}}))});
  let sup=SUP({blackPearl:0,mandrakeRoot:0,sulfurousAsh:0});
  r=w.__uoAuto._precisaRepor(sup,true);
  t('mago com Black pearl/Mandrake/Sulfurous ash em 0 e taxa ~0: dispara', r.r===true && r.g==='piso de reagente: Black pearl 0 < 100, Mandrake root 0 < 100, Sulfurous ash 0 < 100');
  let l=w.__uoAuto._compras(sup); t('lista de compras: os três zerados comprados, com ou sem taxa, dentro do peso livre (v8.9)', ['mandrake','sulfurousash','blackpearl'].every(id=>l.find(x=>x.id===id)?.qtd>=200) && l.reduce((a,x)=>a+x.qtd*x.pesoUn,0)<=223);
  r=w.__uoAuto._precisaRepor(sup,true); t('mesmo item não puxa de novo em 30 min (sem loop)', r.r===false);
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(100,380)}); sup=SUP({blackPearl:0}); delete sup.blackPearl;
  r=w.__uoAuto._precisaRepor(sup,true); t('reagente ausente do painel conta como 0', r.r===true && /Black pearl 0 < 100/.test(r.g));
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(100,380)}); r=w.__uoAuto._precisaRepor({...SUP(),spiderSilk:{qtd:0}},true); t('nome com outra grafia (spiderSilk 500 x spidersSilk) é reconhecido', r.r===false && w.__uoAuto._abaixoPiso({...SUP({spidersSilk:0}),}).length===1 && w.__uoAuto._abaixoPiso((()=>{const s=SUP();delete s.spidersSilk;s.spiderSilk={qtd:500};return s;})()).length===0);
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(263,380)}); r=w.__uoAuto._precisaRepor(SUP({blackPearl:0}),true);
  t('v8.9: peso livre 60 de 160: o piso não cai (100)', w.__uoAuto._pisoReag()===100 && /Black pearl 0 < 100/.test(r.g));
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(370,380)}); w.__uoAuto._peso(); r=w.__uoAuto._precisaRepor(SUP({blackPearl:0}),true);
  t('mochila pesada: piso zero, nada de compra', r.r===false && w.__uoAuto._pisoReag()===0 && w.__uoAuto._compras(SUP({blackPearl:0})).length===0);
  w=mk({nome:'Elentari',classe:'warrior',corpo:pesoBar(100,380)}); t('guerreiro: sem piso de reagente', w.__uoAuto._pisoReag()===0 && w.__uoAuto._precisaRepor({...SUP({blackPearl:0}),bandage:{qtd:150}},true).r===false);
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(100,380),pre:w=>w.localStorage.setItem('uoAuto.t.reab',String(Date.now()-5*60e3))}); t('v8.9: reabastecido há 5 min: só volta abaixo da metade do gatilho, e uma vez só (sem loop)', w.__uoAuto._precisaRepor(SUP({blackPearl:60}),true).r===false && w.__uoAuto._precisaRepor(SUP({blackPearl:49}),true).r===true && w.__uoAuto._precisaRepor(SUP({blackPearl:49}),true).r===false);
  /* reabastecer: log com o gatilho do piso e contagem no diário (loja sem o item: falha rápida) */
  const supDom=o=>`<button class="chrome-suprimentos-botao" aria-expanded="true">Sup</button>${Object.entries(o).map(([k,v])=>`<div data-suprimento="${k}" data-qtd="${v}"></div>`).join('')}`;
  w=mk({nome:'MagoMerDin',nivel:30,corpo:pesoBar(100,380)+supDom({blackPearl:0,mandrakeRoot:500,sulfurousAsh:500,bloodMoss:500,nightshade:500,spidersSilk:500,garlic:500,ginseng:500})+'<div data-npc="reagents"></div><div class="city-shop-gump"><div data-loja-item="garlic">g</div></div>'});
  w.__uoAuto.set({reparar:false}); r=w.__uoAuto._motivoReab(SUP({blackPearl:0}),true);
  t('motivo do reabastecimento é o próprio gatilho do piso', r==='piso de reagente: Black pearl 0 < 100');
  w.localStorage.removeItem('uoAuto.pisoGat.MagoMerDin'); await w.__uoAuto._reabastecer(r);
  t('log "reabastecendo (piso de reagente: Black pearl 0 < 100)" e reposição no diário', /reabastecendo \(piso de reagente: Black pearl 0 < 100\)/.test(LOG(w)) && J(w,'dia.'+hoje()).chars.MagoMerDin.reposicoes===1);

  /* ---------- 3) disjuntor de grupo próprio parado ---------- */
  const partyProprio=`<div class="gump-frame party-gump">Party\nGrupo público\n<button class="party-sair">Leave</button><div class="party-slot-card is-lead"><strong class="friends-nome">[SA2] MagoMerDin ★</strong></div>\nslot vazio</div>`;
  const huntJan=`<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><p>Lizardman — Easy. You need reagents to cast spells.</p></div>`;
  const preG=w=>{w.localStorage.setItem('uoAuto.cacaDoScript',JSON.stringify({fam:'Lizardman',nome:'MagoMerDin',t:Date.now()}));w.localStorage.setItem('uoAuto.proprioAberto.MagoMerDin',String(Date.now()));};
  w=mk({nome:'MagoMerDin',nivel:30,corpo:partyProprio+huntJan,pre:preG});
  const parar=async()=>{w.__uoAuto._ocioso(Date.now()-6*60e3);await w.__uoAuto._cuidarCaca();};
  await parar();
  t('1ª falha: "grupo parado... (grupo próprio)" sem ignorar o próprio líder', /grupo parado há 5 min, saindo \(grupo próprio\)/.test(LOG(w)) && !J(w,'liderRuim',{})['[SA2] MagoMerDin']);
  t('1ª falha: diagnóstico com o texto da janela da caçada', /diagnóstico: grupo próprio de MagoMerDin \(Lizardman\) parado; janela da caçada: "Mobs ?Lizardman — Easy\. You need reagents to cast spells\."/.test(LOG(w)) && J(w,'paradoProprio.MagoMerDin').n===1);
  await parar(); t('2ª falha: contador 2, diagnóstico não se repete', J(w,'paradoProprio.MagoMerDin').n===2 && (LOG(w).match(/diagnóstico:/g)||[]).length===1);
  await parar();
  t('3ª falha: ALERTA com o texto da janela', /ALERTA: MagoMerDin: 3 grupos próprios parados seguidos \(Lizardman\), sem XP: evito Lizardman por 1 h, só entro em grupo de outros por 30 min e passo a vez; janela da caçada: "Mobs ?Lizardman/.test(LOG(w)));
  t('3ª falha: família em famFraca e grupo próprio suspenso por 30 min; contador zerado', !!J(w,'famFraca.MagoMerDin',{}).Lizardman && +L(w,'semProprio.MagoMerDin')>Date.now()+29*60e3 && J(w,'paradoProprio.MagoMerDin').n===0);
  r=await w.__uoAuto._abrirProprio(30); t('suspenso: não abre grupo próprio (só grupos de outros)', r===false && /grupo próprio suspenso \(disjuntor/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)));
  t('um personagem só: não troca', L(w,'escolher')!=='true');
  /* zera com caçada boa */
  w=mk({nome:'MagoMerDin',nivel:30,corpo:'<button class="hunt-stop">Stop</button><div data-anel-xp="50"></div>',pre:w=>w.localStorage.setItem('uoAuto.paradoProprio.MagoMerDin',JSON.stringify({n:2,t:Date.now()}))});
  w.__uoAuto._sessXP({nome:'MagoMerDin',inicio:Date.now()-5*60e3,p0:30.1,alvos:{},tam:[]}); t('caçada de 5 min: não zera', w.__uoAuto._cacaBoa()===false && J(w,'paradoProprio.MagoMerDin').n===2);
  w.__uoAuto._sessXP({nome:'MagoMerDin',inicio:Date.now()-11*60e3,p0:30.1,alvos:{},tam:[]}); t('caçada de 11 min com XP: zera o contador', w.__uoAuto._cacaBoa()===true && J(w,'paradoProprio.MagoMerDin').n===0 && /disjuntor de grupo próprio de MagoMerDin zerado \(caçada com XP\)/.test(LOG(w)));
  /* grupo de outro: não conta */
  w=mk({nome:'MagoMerDin',nivel:30,corpo:partyProprio.replace('[SA2] MagoMerDin ★','[ATR] Rion ★')+'<div class="party-slot-card"><strong class="friends-nome">MagoMerDin</strong></div>'+huntJan,pre:preG});
  await parar(); t('grupo de outro parado: líder ignorado, contador do próprio intacto', !!J(w,'liderRuim',{})['[ATR] Rion'] && !L(w,'paradoProprio.MagoMerDin'));
  /* com outro personagem livre: passa a vez */
  w=mk({nome:'MagoMerDin',nivel:30,corpo:partyProprio+huntJan,chars:[{nome:'MagoMerDin',nivel:30,classe:'mage'},{nome:'Elentari',nivel:77,classe:'warrior'}],pre:w=>{preG(w);w.localStorage.setItem('uoAuto.paradoProprio.MagoMerDin',JSON.stringify({n:2,t:Date.now()}));}});
  await parar(); t('3ª falha com outro personagem livre: passa a vez (escolher)', L(w,'escolher')==='true' && /ALERTA: MagoMerDin: 3 grupos próprios/.test(LOG(w)));

  /* ---------- 4) webhook ---------- */
  w=mk({nome:'Stornhad'});
  w.__uoAuto._log('ALERTA: teste desligado'); t('desligado por padrão: nada enviado', w.fetches.length===0 && w.__uoAuto.cfg.webhookUrl==='' && w.__uoAuto._avisarAlerta('ALERTA: x')===false);
  r=await w.__uoAuto.testarWebhook(); t('testarWebhook desligado: devolve o motivo', r.ok===false && /desligado/.test(r.erro));
  const URLD='https://discord.com/api/webhooks/123/abc';
  w.__uoAuto.set({webhookUrl:URLD,webhookTipo:'discord'});
  w.__uoAuto._log('ALERTA: MagoMerDin perdeu XP demais'); await new Promise(r=>setTimeout(r,50));
  t('ALERTA enviado ao Discord (multipart, campo content)', w.fetches.length===1 && w.fetches[0].url===URLD && w.fetches[0].o.method==='POST' && /ALERTA: MagoMerDin perdeu XP demais/.test(w.fetches[0].o.body.get('content')) && w.fetches[0].o.credentials==='omit');
  t('texto enviado é só a linha do log (sem a URL/token)', !String(w.fetches[0].o.body.get('content')).includes('webhooks/123'));
  w.__uoAuto._log('ALERTA: MagoMerDin perdeu XP demais'); await new Promise(r=>setTimeout(r,20)); t('mesmo ALERTA em 30 min: não repete', w.fetches.length===1);
  w.__uoAuto._log('linha comum sem alerta'); await new Promise(r=>setTimeout(r,20)); t('linha sem ALERTA: não envia', w.fetches.length===1);
  for(let i=0;i<30;i++) w.__uoAuto._log('ALERTA: diferente '+i); await new Promise(r=>setTimeout(r,50)); t('no máximo 20 envios por hora', w.fetches.length===20);
  w=mk({nome:'Stornhad'}); w.__uoAuto.set({webhookUrl:'https://api.telegram.org/botTOKEN/sendMessage',webhookTipo:'telegram',webhookChatId:'-100123'});
  r=await w.__uoAuto.testarWebhook(); t('Telegram: chat_id e text no corpo (form), teste devolve ok', r.ok===true && w.fetches[0].o.body.get('chat_id')==='-100123' && /teste do aviso externo \(v \d+\.\d+\)/.test(w.fetches[0].o.body.get('text')) && /webhook: teste enviado/.test(LOG(w)));
  w=mk({nome:'Stornhad'}); w.__uoAuto.set({webhookUrl:'https://exemplo.org/hook',webhookTipo:'generico'}); await w.__uoAuto.testarWebhook();
  t('genérico: texto simples', typeof w.fetches[0].o.body==='string' && /text\/plain/.test(w.fetches[0].o.headers['Content-Type']));
  /* CORS: 1ª tentativa falha, no-cors sai sem confirmação */
  w=mk({nome:'Stornhad',pre:w=>{w.fetch=async(u,o)=>{w.fetches.push({u,o});if(o.mode!=='no-cors')throw new TypeError('Failed to fetch');return {ok:false,status:0,type:'opaque'};};}});
  w.__uoAuto.set({webhookUrl:URLD}); r=await w.__uoAuto.testarWebhook(); t('CORS bloqueia a resposta: reenvia em no-cors (opaco), sem loop', r.ok===true && r.opaco===true && w.fetches.length===2);
  /* falha total: 'webhook falhou' no máx. 1 vez por hora */
  w=mk({nome:'Stornhad',pre:w=>{w.fetch=async(u,o)=>{w.fetches.push(o.mode);throw new TypeError('Refused to connect (CSP)');};}});
  w.__uoAuto.set({webhookUrl:URLD}); w.__uoAuto._log('ALERTA: um'); w.__uoAuto._log('ALERTA: dois'); await new Promise(r=>setTimeout(r,100));
  t('falha: "webhook falhou" registrado uma vez só, sem reenvio em loop', (LOG(w).match(/webhook falhou/g)||[]).length===1 && w.fetches.length===4);
  /* tempo limite */
  w=mk({nome:'Stornhad',pre:w=>{w.fetch=(u,o)=>new Promise((res,rej)=>{o.signal.addEventListener('abort',()=>{const e=new Error('aborted');e.name='AbortError';rej(e);});});}});
  w.__uoAuto.set({webhookUrl:URLD}); const t0=Date.now(); r=await w.__uoAuto._webhook('x',300); t('tempo limite curto: aborta e devolve erro', r.ok===false && /tempo esgotado/.test(r.erro) && Date.now()-t0<2000);
  /* log não espera o webhook */
  w=mk({nome:'Stornhad',pre:w=>{w.fetch=()=>new Promise(()=>{});}}); w.__uoAuto.set({webhookUrl:URLD}); { const t1=Date.now(); w.__uoAuto._log('ALERTA: lento'); t('envio assíncrono: log não bloqueia', Date.now()-t1<200); }
  /* resumo diário (dia anterior, do diário) */
  w=mk({nome:'Stornhad'}); { const d=new Date(); d.setDate(d.getDate()-1); const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    w.localStorage.setItem('uoAuto.dia.'+k,JSON.stringify({dia:k,min:{},eventos:[],alertas:['06:10:00 ALERTA: MagoMerDin: 3 grupos próprios parados'],chars:{Stornhad:{min:300,minManual:20,ganho:85.5,ganhoManual:0,mortes:1,nivelIni:80,nivel:81,virtudes:2,reposicoes:3,alertas:0},MagoMerDin:{min:60,ganho:0,mortes:0,nivelIni:30,nivel:30,alertas:1}}}));
    w.__uoAuto.set({webhookUrl:URLD}); r=w.__uoAuto._resumoDiario(true); await new Promise(r=>setTimeout(r,50)); const txt=String(w.fetches[0]?.o.body.get('content')||'');
    t('resumo diário: por personagem nível, min, XP, mortes, virtudes, reposições, alertas', r===true && new RegExp('resumo diário \\('+k+'\\)').test(txt) && /Stornhad nv 80→81, 320 min caça, \+85\.5% XP, 1 morte\(s\), 2 virtude\(s\) reativada\(s\), 3 reposição\(ões\), 0 alerta\(s\)/.test(txt) && /MagoMerDin nv 30→30/.test(txt) && /alertas do dia \(1\)/.test(txt));
    t('resumo diário marcado (não repete no mesmo dia fora do forçado)', L(w,'webhook.resumoDia')==='"'+hoje()+'"' && w.__uoAuto._resumoDiario(false)===false); }

  /* ---------- 5) log e diário ---------- */
  w=mk({nome:'Stornhad',pre:w=>w.localStorage.setItem('uoAuto.log',JSON.stringify(Array.from({length:5995},(_,i)=>'15/12 06:00:00 linha '+i)))});
  for(let i=0;i<20;i++) w.__uoAuto._log('nova '+i); { const lg=J(w,'log'); t('log guarda até 6000 linhas', lg.length===6000 && lg[5999].endsWith('nova 19') && w.__uoAuto.logs.length===6000); }
  { const big=JSON.stringify(Array.from({length:3000},(_,i)=>'15/12 06:00:00 linha '+i+' '+'y'.repeat(150)));
    w=mk({nome:'Stornhad',quota:big.length+8000,pre:w=>{w.localStorage.setItem('uoAuto.log',big);}}); }
  let erro=null; try{ for(let i=0;i<60;i++) w.__uoAuto._log('pressão '+i+' '+'z'.repeat(150)); }catch(e){erro=e.message}
  { const lg=J(w,'log'); t('armazenamento cheio: corta o log pela metade e segue ('+lg.length+' linhas)', !erro && lg.length<3000 && lg.length>=700 && /pressão 59/.test(lg[lg.length-1])); }
  /* diário: 30 dias e contadores */
  const dk=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  w=mk({nome:'Stornhad',pre:w=>{const ds=[];for(const n of [45,35,31,30,29,10,1]){w.localStorage.setItem('uoAuto.dia.'+dk(n),JSON.stringify({dia:dk(n),min:{},chars:{},eventos:[]}));ds.push(dk(n));} w.localStorage.setItem('uoAuto.dias',JSON.stringify(ds)); w.localStorage.setItem('uoAuto.dia.2020-01-01','{}');}});
  w.__uoAuto._log('ALERTA: Stornhad teste de diário');
  t('diário: guarda os últimos 30 dias e poda o resto', !L(w,'dia.'+dk(45)) && !L(w,'dia.'+dk(35)) && !L(w,'dia.'+dk(31)) && !L(w,'dia.'+dk(30)) && !!L(w,'dia.'+dk(29)) && !!L(w,'dia.'+dk(1)) && !L(w,'dia.2020-01-01') && J(w,'dias').length===4);
  { const d=J(w,'dia.'+hoje()); t('diário: alerta contado por personagem e guardado na lista do dia', d.chars.Stornhad.alertas===1 && /ALERTA: Stornhad teste de diário/.test(d.alertas[0])); }
  w.__uoAuto.simularMorte('gargoyle'); w.__uoAuto._diaContar('Stornhad','reposicoes'); w.__uoAuto._diaContar('Stornhad','virtudes',2);
  { const c=J(w,'dia.'+hoje()).chars.Stornhad; t('diário: mortes, virtudes e reposições por personagem', c.mortes===1 && c.virtudes===2 && c.reposicoes===1); }
  r=w.__uoAuto.resumo(3); t('resumo(3): texto compacto de 3 dias', typeof r==='string' && r.split('\n').filter(x=>/^\d{4}-\d{2}-\d{2}/.test(x)).length===3 && /Stornhad nv \?→\?, 0 min caça, \+0\.0% XP, 1 morte\(s\), 2 virtude\(s\) reativada\(s\), 1 reposição\(ões\), 1 alerta\(s\)/.test(r) && new RegExp(dk(2)+': sem registro').test(r));
  t('resumo() padrão = 3 dias; resumoHoras mantém o antigo', w.__uoAuto.resumo().split('\n').filter(x=>/^\d{4}-/.test(x)).length===3 && typeof w.__uoAuto.resumoHoras==='function');
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
