// v7.7: sem solo (cfg.semSolo: Stornhad nunca caça sozinho), disjuntor de solo (2 mortes sozinho em 30 min = sem caçada própria por 60 min),
// Spirituality adiada até ter grupo depois de 2 mortes em 30 min, grupo/caçada escolhido pelo usuário intocado, migração do cfg
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
/* opções: hm = hora BRT simulada; corpo = HTML extra; chars = personagens da conta; cfg = config salva (null = nenhuma) */
const mk=({nome='Stornhad',nivel=95,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,pre=null}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div><div class="chrome-id-boss">boss</div>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  if(cfg) w.localStorage.setItem('uoAuto.cfg',JSON.stringify(cfg));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0);
  const DTF=w.Intl.DateTimeFormat;const [hh,mm]=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:'00'}]};return d;};
  w.cliques=[];const d=w.document;
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;w.cliques.push((b.textContent||'').trim());
    if(b.classList.contains('hunt-stop'))b.remove(); if(b.classList.contains('party-sair'))d.querySelector('.party-gump')?.remove();},true);
  if(pre)pre(w);w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
const PROIBIDOS=/^(Mark as spare|Destroy|Sell on the Auction|Sell on the RMT)$/;
const BEST=fams=>JSON.stringify({ts:Date.now(),dados:fams});
const fDrake={card:'drake',criaturas:[{nome:'Drake',rec:75,dif:'facil',papel:'comum',xp:900}]};
const telaCaca='<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><button class="hunt-aba" data-hunt-aba="lfg">LFG</button><div class="hunt-card" data-monstro="drake">Drake</div><button class="hunt-nivel" data-nivel="trivial">T</button><button class="hunt-nivel" data-nivel="facil">F</button><button class="hunt-start">Start</button></div>';
const party=(...nomes)=>`<div class="gump-frame party-gump">Party\n<button class="party-sair">Leave</button>${nomes.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const caçando='<button class="hunt-stop">Stop</button>';
const preBest=w=>w.localStorage.setItem('uoAuto.bestiario',BEST({Drake:fDrake}));
/* v8.4 D2: drake agora é vetado de verdade (veto fixo) em caçada própria; os testes da regra sem solo que só precisavam de 'uma caçada própria possível' usam Troll */
const fTroll={card:'troll',criaturas:[{nome:'Troll',rec:75,dif:'facil',papel:'comum',xp:900}]};
const telaCacaT=telaCaca.replace('data-monstro="drake">Drake','data-monstro="troll">Troll');
const preBestT=w=>w.localStorage.setItem('uoAuto.bestiario',BEST({Troll:fTroll}));
const DOIS=[{nome:'Stornhad',nivel:95,classe:'mage'},{nome:'Elentari',nivel:80,classe:'warrior'}];
/* painel de virtudes simulado (igual ao da v7.3) */
const painelVirt=(estado)=>`<div class="chrome-id-moeda">${estado.__ouro??200000}</div><div class="gump-frame virtude-gump">VIRTUES<div>${Object.keys(estado).filter(k=>!k.startsWith('__')).map(v=>`<button data-virtude="${v.toLowerCase()}" data-ativa="${estado[v]===true?'1':'0'}">${v}</button>`).join('')}</div><div class="virtude-painel"></div></div>`;
const ligarVirt=(w,estado,custo)=>{const d=w.document;w.compradas=[];let atual=null;
  const desenhar=()=>{const v=atual,e=estado[v],p=d.querySelector('.virtude-painel');const ativa=e===true;const c=custo[v]||10000;
    p.innerHTML=`${v} ${ativa?'Active — 3h 20min':`Inactive ${c.toLocaleString('en-US')} gold`} <button class="ativar">${ativa?'Renew':'Activate'}</button>`;};
  d.addEventListener('click',ev=>{const s=ev.target.closest('[data-virtude]');if(s){atual=[...Object.keys(estado)].find(k=>k.toLowerCase()===s.dataset.virtude);desenhar();return;}
    if(ev.target.closest('.ativar')){w.compradas.push(atual);estado[atual]=true;d.querySelector(`[data-virtude="${atual.toLowerCase()}"]`).dataset.ativa='1';desenhar();}});};
const morte=(min,solo=true,grupo=1)=>({t:Date.now()-min*60e3,fam:'Drake',monstro:'drake',xp:'1.000',lider:null,grupo,solo});

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, changelog, padrões, regras fixas ---------- */
  t('@version 7.7+ e constante interna igual (v7.8: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.7;})());
  t('cabeçalho de changelog v7.7 (v7.9: no CHANGELOG.md)', /\/\* v7\.7 \(17\/12\): 1\) sem solo: cfg\.semSolo/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  t('padrões: semSolo [Stornhad], disjSoloMortes 2, disjSoloMin 60, virtudesAdiar [Spirituality]', /semSolo: \['Stornhad'\],/.test(code) && /disjSoloMortes: 2,/.test(code) && /disjSoloMin: 60,/.test(code) && /virtudesAdiar: \['Spirituality'\]/.test(code));
  { const i=code.indexOf('/* v7.7 SEM SOLO'),j=code.indexOf('const abrirGrupoProprio'),tr=code.slice(i,j);
    t('código novo sem venda, descarte, banco ou distribuição de pontos', i>0&&j>i&&!/Mark as spare|Destroy|Sell|Bank|banco|vender|skill|stat\b|atribut/i.test(tr)); }

  /* ---------- 1) migração do cfg ---------- */
  { const w=mk({cfg:{margemGrupo:7}}); t('migração: cfg salvo sem semSolo ganha [Stornhad] e mantém o resto', JSON.stringify(w.__uoAuto.cfg.semSolo)==='["Stornhad"]' && w.__uoAuto.cfg.margemGrupo===7 && JSON.stringify(J(w,'cfg').semSolo)==='["Stornhad"]'); }
  { const w=mk({cfg:{semSolo:[]}}); t('migração não mexe em semSolo [] escolhido pelo usuário', Array.isArray(w.__uoAuto.cfg.semSolo) && w.__uoAuto.cfg.semSolo.length===0); }
  { const w=mk({cfg:{semSolo:['Elentari']}}); t('migração não acrescenta Stornhad a uma lista já salva', JSON.stringify(w.__uoAuto.cfg.semSolo)==='["Elentari"]'); }
  { const w=mk(); t('sem cfg salvo: padrão [Stornhad]', JSON.stringify(w.__uoAuto.cfg.semSolo)==='["Stornhad"]'); }

  /* ---------- 2) Stornhad sem grupo adequado não abre caçada própria ---------- */
  { const w=mk({corpo:telaCaca,pre:preBest});
    const r=await w.__uoAuto._abrirProprio(95);
    t('abrirGrupoProprio: Stornhad não abre caçada própria', r===false && /Stornhad não caça sozinho: não abro caçada própria/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)) && !w.cliques.includes('Start')); }
  { const w=mk({corpo:telaCaca,cfg:{lerSessoes:false},pre:preBest});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('cuidarCaca: nenhum grupo público → não abre a própria', /nenhum grupo público adequado ao nível 95/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)) && !w.cliques.includes('Start'));
    t('sem outro personagem: espera e loga "sem grupo: Stornhad não caça sozinho; aguardando" com ALERTA', /ALERTA: sem grupo: Stornhad não caça sozinho; aguardando/.test(LOG(w)) && +L(w,'semSoloProx.Stornhad')>Date.now()+100e3);
    t('parada legítima para o vigia (não recarrega)', w.__uoAuto._paradaLeg()==='sem grupo (não caça sozinho)');
    const n1=N(w,/nenhum grupo público adequado/g); w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('dentro de 2 min: não procura de novo nem repete o log', N(w,/nenhum grupo público adequado/g)===n1 && N(w,/sem grupo: Stornhad não caça sozinho/g)===1);
    S(w,'semSoloProx.Stornhad',Date.now()-1); w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('2 min depois: reavalia, mas o log fica no máx. 1x/10 min e o ALERTA 1x/h', N(w,/nenhum grupo público adequado/g)===n1+1 && N(w,/sem grupo: Stornhad não caça sozinho/g)===1 && !/abriu grupo público/.test(LOG(w)));
    S(w,'semSoloProx.Stornhad',Date.now()-1); S(w,'t.logSemSolo.Stornhad',Date.now()-11*60e3); w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('10 min depois: log de novo, sem ALERTA (1x/h)', N(w,/sem grupo: Stornhad não caça sozinho/g)===2 && N(w,/ALERTA: sem grupo/g)===1); }

  /* ---------- 3) passa o turno ao outro personagem ---------- */
  { const w=mk({corpo:telaCaca,chars:DOIS,cfg:{lerSessoes:false},pre:preBest});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('sem grupo e Elentari livre: passa a vez (escolher) sem abrir a própria', L(w,'escolher')==='true' && /sem grupo: Stornhad não caça sozinho; passo a vez a outro personagem \(Elentari\)/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w))); }
  { const w=mk({corpo:telaCaca,chars:DOIS,cfg:{lerSessoes:false},pre:w=>{preBest(w);w.localStorage.setItem('uoAuto.zerados',JSON.stringify({Elentari:Date.now()-10*60e3}));}});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('outro personagem sem energia: não troca, espera', L(w,'escolher')!=='true' && /sem grupo: Stornhad não caça sozinho; aguardando \(nenhum outro personagem com energia\)/.test(LOG(w))); }
  { const w=mk({corpo:telaCaca,chars:DOIS,cfg:{lerSessoes:false},pre:w=>{preBest(w);w.localStorage.setItem('uoAuto.ultimaTroca',String(Date.now()-60e3));}});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('troca há 1 min (intervaloTroca 3): espera em vez de trocar', L(w,'escolher')!=='true' && /aguardando \(troca de personagem em 3 min\)/.test(LOG(w))); }

  /* ---------- 4) grupo de 1 → sai e procura ---------- */
  { const w=mk({corpo:caçando+party('Stornhad')});
    const r=await w.__uoAuto._semSoloCaca('Stornhad');
    t('caçando como líder de grupo de 1: sai da caçada e do grupo', r===true && /Stornhad não caça sozinho: caçada com 1 pessoa: saindo para procurar grupo/.test(LOG(w)) && w.cliques.includes('Stop') && w.cliques.includes('Leave')); }
  { const w=mk({corpo:caçando});
    const r=await w.__uoAuto._semSoloCaca('Stornhad'); t('caçando sozinho sem grupo: sai da caçada', r===true && w.cliques.includes('Stop')); }
  { const w=mk({corpo:caçando+party('Stornhad','Kxota','Rion')});
    const r=await w.__uoAuto._semSoloCaca('Stornhad'); t('grupo de 3 que lidero: fica', r===false && !w.cliques.includes('Stop')); }
  { const w=mk({corpo:caçando+party('Rion','Stornhad')});
    const r=await w.__uoAuto._semSoloCaca('Stornhad'); t('grupo de 2 de outro líder: fica', r===false && !w.cliques.includes('Stop')); }
  { const w=mk({corpo:party('Stornhad')+telaCaca,pre:preBest});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('líder de grupo de 1 parado: sai do grupo em vez de reabrir a caçada', /grupo de 1 parado, saindo do grupo para procurar outro/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)) && !/reiniciando a caça/.test(LOG(w))); }

  /* ---------- 5) grupo/caçada escolhido pelo usuário não é mexido ---------- */
  { const w=mk({corpo:caçando+party('Stornhad'),pre:w=>w.localStorage.setItem('uoAuto.grupoUsuario',JSON.stringify({lider:'Stornhad',nome:'Stornhad',t:Date.now(),proprio:true}))});
    const r=await w.__uoAuto._semSoloCaca('Stornhad'); t('caçada sozinha escolhida pelo usuário: não sai', r===false && !w.cliques.includes('Stop') && !w.cliques.includes('Leave')); }
  { const w=mk({corpo:telaCacaT,pre:w=>{preBestT(w);w.localStorage.setItem('uoAuto.grupoUsuario',JSON.stringify({lider:'Stornhad',nome:'Stornhad',t:Date.now(),proprio:true}));}});
    const r=await w.__uoAuto._abrirProprio(95); t('caçada própria escolhida pelo usuário: a regra sem solo não bloqueia (v8.4: Troll; drake é vetado)', r===true && /abriu grupo público: troll/.test(LOG(w))); }
  { const w=mk({corpo:caçando,pre:w=>w.localStorage.setItem('uoAuto.manual',JSON.stringify({nome:'Stornhad',fam:'Drake',ate:Date.now()+36e5}))});
    const r=await w.__uoAuto._semSoloCaca('Stornhad'); t("caçada 'aberta à mão' (manual): não sai", r===false && !w.cliques.includes('Stop')); }
  { const w=mk({corpo:''});
    w.__uoAuto.pausar(); w.document.body.insertAdjacentHTML('beforeend',caçando); w.__uoAuto.retomar();
    const gu=J(w,'grupoUsuario'); const r=await w.__uoAuto._semSoloCaca('Stornhad');
    t('pausou sem caçar, começou a caçada e retomou: caçada é sua (grupoUsuario proprio) e fica', !!gu && gu.proprio===true && gu.nome==='Stornhad' && /caçada própria escolhida por você \(Stornhad\)/.test(LOG(w)) && r===false); }
  { const w=mk({corpo:caçando});
    w.__uoAuto.pausar(); w.__uoAuto.retomar();
    t('pausou já caçando e retomou: não vira escolha do usuário (a do script segue a regra)', !J(w,'grupoUsuario') && await w.__uoAuto._semSoloCaca('Stornhad')===true); }

  /* ---------- 6) fora de semSolo: comportamento antigo ---------- */
  { const w=mk({nome:'MagoMerDin',nivel:95,corpo:telaCacaT,pre:preBestT});
    const r=await w.__uoAuto._abrirProprio(95); t('MagoMerDin (fora de semSolo) continua abrindo caçada própria (v8.4: Troll; drake é vetado)', r===true && /abriu grupo público: troll/.test(LOG(w))); }
  { const w=mk({nome:'MagoMerDin',nivel:95,corpo:telaCaca,pre:preBest});
    const r=await w.__uoAuto._abrirProprio(95); t('v8.4 D2: só drake no bestiário: não abre caçada própria (veto fixo, mesmo em modo observação)', r===false && !/abriu grupo público: drake/.test(LOG(w))); }
  { const w=mk({nome:'MagoMerDin',corpo:caçando+party('MagoMerDin')});
    t('MagoMerDin caçando sozinho: a regra sem solo não age', await w.__uoAuto._semSoloCaca('MagoMerDin')===false && !w.cliques.includes('Stop')); }
  { const w=mk({corpo:telaCacaT,cfg:{semSolo:[]},pre:preBestT});
    t('semSolo [] desliga: Stornhad abre a própria (v8.4: Troll; drake é vetado)', await w.__uoAuto._abrirProprio(95)===true); }

  /* ---------- 7) disjuntor de solo ---------- */
  { const w=mk({nome:'MagoMerDin',nivel:95,corpo:telaCaca,pre:preBest});
    w.__uoAuto._processarMorte('MagoMerDin','drake');
    const h=J(w,'mortes.hist.MagoMerDin',[]);
    t('registro da morte guarda grupo e solo', h.length===1 && h[0].grupo===0 && h[0].solo===true && /; sozinho; pausa/.test(LOG(w)));
    t('1 morte sozinho: sem disjuntor', !L(w,'disjSolo.MagoMerDin') && !/disjuntor de solo/.test(LOG(w)));
    w.__uoAuto._processarMorte('MagoMerDin','drake');
    t('2ª morte sozinho em 30 min: ALERTA do disjuntor', /ALERTA: disjuntor de solo: 2 mortes sozinho em 30 min; sem caçada própria por 60 min \(MagoMerDin/.test(LOG(w)) && Math.abs(+L(w,'disjSolo.MagoMerDin')-Date.now()-60*60e3)<5e3);
    const r=await w.__uoAuto._abrirProprio(95);
    t('disjuntor ligado: não abre caçada própria por 60 min', r===false && /MagoMerDin não caça sozinho \(disjuntor de solo até \d\d:\d\d\): não abro caçada própria/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)));
    w.__uoAuto._processarMorte('MagoMerDin','drake');
    t('3ª morte na mesma hora: disjuntor renovado sem novo ALERTA (1x/h)', N(w,/ALERTA: disjuntor de solo/g)===1 && N(w,/disjuntor de solo: 3 mortes sozinho/g)===1);
    S(w,'disjSolo.MagoMerDin',Date.now()-1);
    t('passados os 60 min: caçada própria liberada de novo (Drake segue evitado pela família)', w.__uoAuto._soloProibido('MagoMerDin')===false); }
  { const w=mk({nome:'MagoMerDin',corpo:party('Kxota','MagoMerDin','Rion')});
    w.__uoAuto._processarMorte('MagoMerDin','drake'); w.__uoAuto._processarMorte('MagoMerDin','drake');
    t('2 mortes em grupo de 3: disjuntor de solo não liga', !L(w,'disjSolo.MagoMerDin') && J(w,'mortes.hist.MagoMerDin',[])[0].grupo===3 && J(w,'mortes.hist.MagoMerDin',[])[0].solo===false); }
  { const w=mk({nome:'MagoMerDin',pre:w=>w.localStorage.setItem('uoAuto.mortes.hist.MagoMerDin',JSON.stringify([morte(40)]))});
    w.__uoAuto._processarMorte('MagoMerDin','drake'); t('morte sozinho de 40 min atrás não conta (janela de 30 min)', !L(w,'disjSolo.MagoMerDin')); }
  { const w=mk({nome:'MagoMerDin',corpo:telaCaca,cfg:{lerSessoes:false},pre:w=>{preBest(w);w.localStorage.setItem('uoAuto.disjSolo.MagoMerDin',String(Date.now()+30*60e3));}});
    w.__uoAuto._ocioso(Date.now()-60e3); await w.__uoAuto._cuidarCaca();
    t('disjuntor = mesmo fluxo do semSolo: espera com o motivo no log', /sem grupo: MagoMerDin não caça sozinho \(disjuntor de solo até \d\d:\d\d\); aguardando/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w))); }

  /* ---------- 8) Spirituality adiada até ter grupo ---------- */
  const CUSTO={Compassion:11875,Spirituality:28500,Honesty:5000,Justice:5000};
  { const est={Compassion:false,Spirituality:false,Honesty:true,Justice:true};
    const w=mk({corpo:painelVirt(est),pre:w=>w.localStorage.setItem('uoAuto.mortes.hist.Stornhad',JSON.stringify([morte(20),morte(2)]))}); ligarVirt(w,est,CUSTO);
    w.__uoAuto._marcarPend(['Compassion','Spirituality'],'morte detectada'); const p=J(w,'virtPend.Stornhad'); p.prox=Date.now()-1; S(w,'virtPend.Stornhad',p);
    await w.__uoAuto._cuidarVirt();
    t('2 mortes em 30 min e sem grupo: compra só a Compassion, Spirituality adiada', w.compradas.join()==='Compassion' && /Spirituality falhou \(adiada \(2 mortes em 30 min e sem grupo: compro ao entrar num grupo; 28500 gp\)\)/.test(LOG(w)));
    t('segue em caça conservadora (Spirituality pendente)', w.__uoAuto._semProtecao()===true && J(w,'virtPend.Stornhad').lista.join()==='Spirituality');
    const p2=J(w,'virtPend.Stornhad'); p2.prox=Date.now()-1; S(w,'virtPend.Stornhad',p2); const n0=w.cliques.length;
    await w.__uoAuto._cuidarVirt();
    t('sem grupo: nem abre o painel; log de adiada', w.compradas.join()==='Compassion' && w.cliques.length===n0 && /virtudes: Spirituality de Stornhad adiada\(s\): 2 mortes em 30 min e sem grupo/.test(LOG(w)));
    w.document.body.insertAdjacentHTML('beforeend',party('Kxota','Stornhad','Rion'));
    const p3=J(w,'virtPend.Stornhad'); p3.prox=Date.now()-1; S(w,'virtPend.Stornhad',p3);
    await w.__uoAuto._cuidarVirt();
    t('entrou num grupo: compra a Spirituality', w.compradas.join()==='Compassion,Spirituality' && w.__uoAuto._semProtecao()===false); }
  { const est={Compassion:false,Spirituality:false,Honesty:true,Justice:true};
    const w=mk({corpo:painelVirt(est),pre:w=>w.localStorage.setItem('uoAuto.mortes.hist.Stornhad',JSON.stringify([morte(2)]))}); ligarVirt(w,est,CUSTO);
    w.__uoAuto._marcarPend(['Compassion','Spirituality'],'morte detectada'); const p=J(w,'virtPend.Stornhad'); p.prox=Date.now()-1; S(w,'virtPend.Stornhad',p);
    await w.__uoAuto._cuidarVirt(); t('1 morte só: compra as duas (regra antiga)', w.compradas.join()==='Compassion,Spirituality'); }
  { const est={Compassion:false,Spirituality:false,Honesty:true,Justice:true};
    const w=mk({hm:'12:20',corpo:painelVirt(est),pre:w=>w.localStorage.setItem('uoAuto.mortes.hist.Stornhad',JSON.stringify([morte(20),morte(2)]))}); ligarVirt(w,est,CUSTO);
    w.__uoAuto._marcarPend(['Compassion','Spirituality'],'morte detectada'); const p=J(w,'virtPend.Stornhad'); p.prox=Date.now()-1; S(w,'virtPend.Stornhad',p);
    await w.__uoAuto._cuidarVirt(); t('janela do boss: nada é adiado', w.compradas.join()==='Compassion,Spirituality'); }

  console.log(`\n${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);})();
