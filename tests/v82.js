// v8.2: R10 exceção 'Terathan easy' (mago/arqueiro sem grupo abre caçada própria PÚBLICA só de Terathan easy; não para guerreiro; veto aprendido, disjuntor de solo,
// pausa pós-morte, nível e spawn vetado impedem; modo observação só registra; 1 pessoa não é tirada em 10 min e é depois; Stornhad (semSolo) coberto; prioridade do suporte);
// R11 virtudes confirmadas depois de 'sem grupo' por falta de proteção = reavalia já; API (tests/api-v81.json intacta + tests/api-v82.json).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const API81=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v81.json'),'utf8'));
const API82=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v82.json'),'utf8'));
const API83=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v83.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8')))); // v8.3: versões seguintes podem ADICIONAR chaves; v8.4: + tests/api-v84.json
/* mesmo harness da tests/v77.js: hm = hora BRT simulada; corpo = HTML extra; chars = personagens; cfg = config salva */
const mk=({nome='MagoMerDin',nivel=68,classe='mage',chars=null,hm='10:30',corpo='',cfg=null,pre=null}={})=>{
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
/* bestiário: Drake rende mais (caçada antiga escolheria), Terathan Drone rec 55 no fácil */
const BESTD={drake:{card:'drake',criaturas:[{nome:'Drake',dif:'trivial',rec:50,xp:900}]},terathan:{card:'terathandrone',criaturas:[{nome:'Terathan Drone',dif:'trivial',rec:55,xp:500}]}};
const preBest=(b=BESTD)=>w=>w.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:b}));
/* janela HUNT: abas, cards ('Monstro ★ Área'), dificuldades, botão de caçada pública e Start; #spawn = criaturas que nascem (preenchido ao clicar no card, se SP) */
const tela=`<div class="gump-frame hunt-gump" data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><button class="hunt-aba" data-hunt-aba="lfg">LFG</button>
  <div class="hunt-card" data-monstro="drake">Drake ★ Destard</div><div class="hunt-card" data-monstro="terathandrone">Terathan Drone ★ Khaldun</div><div id="spawn"></div>
  <button class="hunt-nivel" data-nivel="trivial">T</button><button class="hunt-nivel" data-nivel="facil">F</button><button class="pub">Public</button><button class="hunt-start">Start</button></div>`;
const comSpawn=SP=>w=>w.document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.hunt-card');if(c)w.document.getElementById('spawn').textContent=SP[c.dataset.monstro]||'';},true);
const AGIR={modoObservacao:false,lerSessoes:false};
const party=(...nomes)=>`<div class="gump-frame party-gump">Party\n<button class="party-sair">Leave</button>${nomes.map((n,i)=>`<div class="party-slot-card${i===0?' is-lead':''}"><strong class="friends-nome">${n}${i===0?' ★':''}</strong></div>`).join('')}</div>`;
const caçando='<button class="hunt-stop">Stop</button>';
const ciclo=async w=>{w.__uoAuto._ocioso(Date.now()-60e3);await w.__uoAuto._cuidarCaca();};
/* painel de virtudes simulado (igual ao da tests/v77.js) */
const painelVirt=(estado)=>`<div class="chrome-id-moeda">${estado.__ouro??200000}</div><div class="gump-frame virtude-gump">VIRTUES<div>${Object.keys(estado).filter(k=>!k.startsWith('__')).map(v=>`<button data-virtude="${v.toLowerCase()}" data-ativa="${estado[v]===true?'1':'0'}">${v}</button>`).join('')}</div><div class="virtude-painel"></div></div>`;
const ligarVirt=(w,estado,custo)=>{const d=w.document;w.compradas=[];let atual=null;
  const desenhar=()=>{const v=atual,e=estado[v],p=d.querySelector('.virtude-painel');const ativa=e===true;const c=custo[v]||10000;
    p.innerHTML=`${v} ${ativa?'Active — 3h 20min':`Inactive ${c.toLocaleString('en-US')} gold`} <button class="ativar">${ativa?'Renew':'Activate'}</button>`;};
  d.addEventListener('click',ev=>{const s=ev.target.closest('[data-virtude]');if(s){atual=[...Object.keys(estado)].find(k=>k.toLowerCase()===s.dataset.virtude);desenhar();return;}
    if(ev.target.closest('.ativar')){w.compradas.push(atual);estado[atual]=true;d.querySelector(`[data-virtude="${atual.toLowerCase()}"]`).dataset.ativa='1';desenhar();}});};
/* card da lista de grupos públicos (mesmos seletores do infoCard) */
const cardLfg=(lider,monstro,di,n,lim=6,classe='mage',nv=68)=>`<div class="hunt-lfg-card"><div class="hunt-lfg-card-head"><strong>${lider}</strong></div><span class="hunt-lfg-vagas">${n}/${lim}</span>
  <div class="hunt-lfg-regras"><img src="/hunt/dif${di}.png"></div><div class="hunt-lfg-card-arte" data-tip="${monstro}"></div><div class="hunt-lfg-card-classe"><small>${nv}</small></div><span data-classe-icone="${classe}"></span><button>Join</button></div>`;

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API, padrões, regras fixas ---------- */
  t('@version 8.2+ e constante interna igual (v8.3: aceita versões seguintes)', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b&&+a>=8.2;})());
  t('CHANGELOG com v8.2 (v8.3: versões novas antes)', /^## v8\.2 \(20\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk();const u=w.__uoAuto,keys=Object.keys(u);
    t('__uoAuto.version 8.2+', +u.version>=8.2);
    t('API da v8.1 intacta (todas as chaves de tests/api-v81.json)', API81.every(k=>keys.includes(k)));
    t('API contém tests/api-v82.json (nova: _fallbackTerathan; v8.3: as seguintes em tests/api-v83.json)', API82.every(k=>keys.includes(k)) && keys.every(k=>API82.includes(k)||API83.includes(k)) && typeof u._fallbackTerathan==='function');
    const f=u.cfg.fallbackTerathan;
    t('padrão cfg.fallbackTerathan = { ativo, [mago, arqueiro], easy, terathan, 10 min } e reavaliaAoProteger true', f.ativo===true&&f.personagens.join()==='mago,arqueiro'&&f.dif==='easy'&&f.familia==='terathan'&&f.esperaSuporteMin===10&&u.cfg.reavaliaAoProteger===true&&u.cfg.modoObservacao===true);
    t("'easy' = dificuldade 'facil' do script", u._fallbackTerathan().dif==='facil'); u.stop(); }
  { const i=code.indexOf('/* ===== v8.2 FALLBACK'),j=code.indexOf('/* v7.7 DISJUNTOR DE SOLO');const sem=x=>x.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
    t('trecho novo sem venda/descarte/banco/pontos', i>0&&j>i&&!/Mark as spare|Destroy|Sell on|Bank|banco\(|ponto|skill|stat\b/i.test(sem(code.slice(i,j)))); }
  t('cuidarCaca: fallback no lugar do semGrupoSemSolo (depois do "nenhum grupo público adequado")', /nenhum grupo público adequado ao nível ' \+ nivel\);[\s\S]{0,400}if \(semSoloCc\) \{ falhas = 0; if \(await fallbackTerathan\(nivel, nomeCc\)\) \{ ociosoDesde = null; return; \} await semGrupoSemSolo\(nomeCc\); return; \}/.test(code));

  /* ---------- 1) mago sem solo e sem grupo: abre Terathan easy público ---------- */
  { const w=mk({corpo:tela,cfg:AGIR,pre:preBest()});
    t('regras agindo: mago não caça sozinho', w.__uoAuto._soloProibido('MagoMerDin')===true);
    await ciclo(w);
    t('nenhum grupo -> "fallback: sem grupo adequado; abro Terathan easy público (Terathan Drone ★ Khaldun, rec 55)"', /nenhum grupo público adequado ao nível 68/.test(LOG(w)) && /fallback: sem grupo adequado; abro Terathan easy público \(Terathan Drone ★ Khaldun, rec 55\)/.test(LOG(w)));
    t('abriu a caçada PÚBLICA de Terathan no fácil (clicou Public e Start), não Drake', /abriu grupo público: terathandrone \/ facil/.test(LOG(w)) && w.cliques.includes('Public') && w.cliques.includes('Start') && !/abriu grupo público: drake/.test(LOG(w)));
    t('cacaDoScript marcada como fallback; não passou a vez nem esperou', J(w,'cacaDoScript',{}).fallback===true && J(w,'cacaDoScript',{}).nome==='MagoMerDin' && !/sem grupo: MagoMerDin não caça sozinho/.test(LOG(w)));
    const d=w.__uoAuto._fallbackTerathan();t('_fallbackTerathan(): diagnóstico (elegível, agindo, caçada aberta esperando o suporte)', d.elegivel===true && d.agindo===true && d.cacaAberta && d.cacaAberta.esperando===true && d.avaliacao.alvo.card==='terathandrone'); }
  { const w=mk({corpo:tela,cfg:{...AGIR,fallbackTerathan:{personagens:['mago']}},chars:[{nome:'ZeArq',nivel:68,classe:'ranger'}],nome:'ZeArq',classe:'ranger',pre:preBest()});
    await ciclo(w);t('arqueiro fora de personagens (cfg ajustável): não abre, fluxo antigo (espera)', !/abriu grupo público/.test(LOG(w)) && /sem grupo: ZeArq não caça sozinho/.test(LOG(w))); }
  { const w=mk({corpo:tela,cfg:AGIR,chars:[{nome:'ZeArq',nivel:68,classe:'ranger'}],nome:'ZeArq',classe:'ranger',pre:preBest()});
    await ciclo(w);t('arqueiro (padrão): abre Terathan easy', /abriu grupo público: terathandrone \/ facil/.test(LOG(w))); }

  /* ---------- 2) guerreiro: não abre ---------- */
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:tela,cfg:{...AGIR,semSolo:['Elentari']},pre:preBest()});
    await ciclo(w);
    t('guerreiro em semSolo sem grupo: não abre o fallback (fluxo antigo: espera)', !/abriu grupo público/.test(LOG(w)) && !/fallback:/.test(LOG(w)) && /sem grupo: Elentari não caça sozinho/.test(LOG(w)));
    t('guerreiro: _fallbackTerathan não elegível', w.__uoAuto._fallbackTerathan().elegivel===false); }

  /* ---------- 3) veto aprendido, disjuntor, pausa pós-morte, nível ---------- */
  { const w=mk({corpo:tela,cfg:AGIR,pre:w=>{preBest()(w);S(w,'vetoFam.MagoMerDin',{terathan:Date.now()+36e5});}});
    await ciclo(w);
    t('veto aprendido (morreu para terathan em caçada própria): não abre, segue o fluxo antigo', !/abriu grupo público/.test(LOG(w)) && /fallback: não abro Terathan easy para MagoMerDin \(veto: terathandrone/.test(LOG(w)) && /sem grupo: MagoMerDin não caça sozinho/.test(LOG(w))); }
  { const w=mk({corpo:tela,cfg:AGIR,pre:w=>{preBest()(w);S(w,'disjSolo.MagoMerDin',Date.now()+30*60e3);}});
    await ciclo(w);
    t('disjuntor de solo ligado (2 mortes sozinho em 30 min): sem fallback', !/abriu grupo público/.test(LOG(w)) && /fallback: não abro Terathan easy para MagoMerDin \(disjuntor de solo até/.test(LOG(w))); }
  { const w=mk({corpo:tela,cfg:AGIR,pre:w=>{preBest()(w);S(w,'t.ultimaMorte.MagoMerDin',Date.now()-30e3);}});
    await ciclo(w);
    t('pausa pós-morte (R5): sem fallback', !/abriu grupo público/.test(LOG(w)) && /fallback: não abro Terathan easy para MagoMerDin \(pausa pós-morte/.test(LOG(w)));
    S(w,'t.ultimaMorte.MagoMerDin',Date.now()-130e3);t('passada a pausa: elegível de novo', !!w.__uoAuto._fallbackTerathan().avaliacao.alvo); }
  { const w=mk({corpo:tela,cfg:AGIR,pre:preBest({...BESTD,terathan:{card:'terathandrone',criaturas:[{nome:'Terathan Drone',dif:'trivial',rec:74,xp:500}]}})});
    await ciclo(w);
    t('easy exige nível > personagem + 5 (rec 74, nível 68): não abre', !/abriu grupo público/.test(LOG(w)) && /rec 74 > nível 68 \+ 5/.test(LOG(w))); }
  { const w=mk({corpo:tela,cfg:AGIR,pre:preBest({drake:BESTD.drake})});
    t('sem família Terathan no bestiário: motivo claro', /nenhuma família terathan/.test(w.__uoAuto._fallbackTerathan().avaliacao.motivo)); }
  { const w=mk({corpo:tela,cfg:{...AGIR,fallbackTerathan:{ativo:false}},pre:preBest()});
    await ciclo(w);t('cfg.fallbackTerathan.ativo=false: fluxo antigo, sem log de fallback', !/abriu grupo público|fallback/.test(LOG(w)) && /sem grupo: MagoMerDin não caça sozinho/.test(LOG(w))); }

  /* ---------- 4) spawn vetado na janela ---------- */
  { const w=mk({corpo:tela,cfg:AGIR,pre:w=>{preBest()(w);comSpawn({terathandrone:'Terathan Drone ×3 Ogre Mage ×1'})(w);}});
    await ciclo(w);
    t('janela mostra Ogre Mage nascendo: não confirma (sem Public/Start)', !/abriu grupo público/.test(LOG(w)) && !w.cliques.includes('Public') && !w.cliques.includes('Start') && /fallback: terathandrone\/facil mostra Ogre Mage nascendo: não abro; sigo o fluxo antigo/.test(LOG(w)));
    t('…segue o fluxo antigo (espera) e marca a caçada por 12 h (não tenta de novo)', /sem grupo: MagoMerDin não caça sozinho/.test(LOG(w)) && (J(w,'vetoSpawn.MagoMerDin',{}).terathandrone||{}).ate>Date.now()+11*36e5 && !w.__uoAuto._fallbackTerathan().avaliacao.alvo); }
  { const w=mk({corpo:tela,cfg:AGIR,pre:w=>{preBest()(w);comSpawn({terathandrone:'Terathan Drone ×3 Terathan Warrior ×1'})(w);}});
    await ciclo(w);t('spawn sem termo vetado: abre', /abriu grupo público: terathandrone \/ facil/.test(LOG(w))); }

  /* ---------- 5) modo observação ---------- */
  { const w=mk({nome:'Stornhad',nivel:95,corpo:tela,cfg:{lerSessoes:false},pre:preBest()});
    await ciclo(w);
    t("modo observação (Stornhad, semSolo): só '[obs] teria aberto Terathan easy (fallback)'", /\[obs\] teria aberto Terathan easy \(fallback\): Stornhad, Terathan Drone ★ Khaldun \/ facil \(rec 55\)/.test(LOG(w)) && !/abriu grupo público/.test(LOG(w)) && !/fallback: sem grupo adequado/.test(LOG(w)));
    t('…e mantém o fluxo antigo (espera)', /sem grupo: Stornhad não caça sozinho/.test(LOG(w)));
    S(w,'semSoloProx.Stornhad',Date.now()-1);await ciclo(w);t('[obs] no máx. 1x/10 min', N(w,/\[obs\] teria aberto Terathan easy/g)===1); }
  { const w=mk({corpo:tela,cfg:{lerSessoes:false},pre:preBest()});
    await ciclo(w);
    t('modo observação (mago por perfil): registra [obs] teria aberto e segue o fluxo antigo da v8.1 (caçada própria normal)', /\[obs\] teria aberto Terathan easy \(fallback\): MagoMerDin/.test(LOG(w)) && !/fallback: sem grupo adequado/.test(LOG(w)) && J(w,'cacaDoScript',{}).fallback!==true); }

  /* ---------- 6) Stornhad (semSolo, mago) agindo ---------- */
  { const w=mk({nome:'Stornhad',nivel:95,corpo:tela,cfg:AGIR,pre:preBest()});
    await ciclo(w);
    t('Stornhad em semSolo, regras agindo: abre Terathan easy público', /fallback: sem grupo adequado; abro Terathan easy público/.test(LOG(w)) && /abriu grupo público: terathandrone \/ facil/.test(LOG(w)) && J(w,'cacaDoScript',{}).nome==='Stornhad'); }

  /* ---------- 7) 1 pessoa: não expulsa em 10 min, expulsa depois ---------- */
  { const cs=min=>({fam:'terathan',nome:'MagoMerDin',t:Date.now()-min*60e3,dif:'facil',rec:55,proprio:true,fallback:true,card:'terathandrone'});
    { const w=mk({corpo:caçando+party('MagoMerDin'),cfg:AGIR,pre:w=>S(w,'cacaDoScript',cs(2))});
      const r=await w.__uoAuto._semSoloCaca('MagoMerDin');t('caçada de fallback há 2 min com 1 pessoa: não sai (espera o suporte)', r===false && !w.cliques.includes('Stop') && !w.cliques.includes('Leave')); }
    { const w=mk({corpo:caçando+party('MagoMerDin'),cfg:AGIR,pre:w=>S(w,'cacaDoScript',cs(9.5))});
      t('9,5 min: ainda espera', await w.__uoAuto._semSoloCaca('MagoMerDin')===false); }
    { const w=mk({corpo:caçando+party('MagoMerDin'),cfg:AGIR,pre:w=>S(w,'cacaDoScript',cs(11))});
      const r=await w.__uoAuto._semSoloCaca('MagoMerDin');
      t('11 min sozinho: fluxo antigo (sai da caçada e do grupo para procurar grupo)', r===true && w.cliques.includes('Stop') && w.cliques.includes('Leave') && /MagoMerDin não caça sozinho \(perfil mago: sem caçada própria\): caçada com 1 pessoa: saindo para procurar grupo \(fallback Terathan: ninguém entrou em 10 min\)/.test(LOG(w))); }
    { const w=mk({corpo:caçando+party('MagoMerDin','ZeMarreta'),cfg:AGIR,pre:w=>S(w,'cacaDoScript',cs(30))});
      t('entrou o suporte (2 no grupo): segue normalmente', await w.__uoAuto._semSoloCaca('MagoMerDin')===false && !w.cliques.includes('Stop')); }
    { const w=mk({corpo:caçando+party('MagoMerDin'),cfg:AGIR,pre:w=>S(w,'cacaDoScript',{...cs(2),fallback:false})});
      t('caçada própria comum (não fallback) com 1 pessoa: sai como antes', await w.__uoAuto._semSoloCaca('MagoMerDin')===true); } }

  /* ---------- 8) suporte (ZeMarreta/ZERO): grupo de fallback do mago é prioridade ---------- */
  { const lista=`<div class="gump-frame hunt-gump" data-hunt-abas="1">${cardLfg('MagoMerDin','Terathan Drone',2,1)}${cardLfg('Estranho','Drake',2,4,6,'warrior',70)}</div>`;
    const B={...BESTD,drake:{card:'drake',criaturas:[{nome:'Drake',dif:'trivial',rec:50,xp:5000}]}};
    const w=mk({nome:'ZeMarreta',nivel:60,classe:'warrior',corpo:lista,cfg:{lerSessoes:false},pre:preBest(B)});const u=w.__uoAuto;
    const cs=[...w.document.querySelectorAll('.hunt-lfg-card')].map(c=>u._infoCard(c));
    t('infoCard: grupo do mago sozinho em Terathan easy = fbMeu para ZeMarreta; grupo de estranho não', cs[0].fbMeu===true && cs[0].dif==='facil' && !cs[1].fbMeu);
    const g=await u._escolherTodas(60);
    t('ZeMarreta escolhe o grupo de fallback do mago (mesmo com Drake de estranho rendendo mais)', g && g.lider==='MagoMerDin');
    t('_grupoFallback: com 2 no grupo não é mais fallback; outra família também não', !u._grupoFallback({...cs[0],n:2}) && !u._grupoFallback({...cs[0],monstro:'Drake',fam:'drake'}));
    u.stop(); }
  { const w=mk({nome:'Elentari',nivel:60,classe:'warrior',corpo:`<div class="gump-frame hunt-gump" data-hunt-abas="1">${cardLfg('MagoMerDin','Terathan Drone',2,1)}</div>`,cfg:{lerSessoes:false},pre:preBest()});
    t('quem não está em fallbackTerathan.suporte (Elentari) não ganha a prioridade', w.__uoAuto._infoCard(w.document.querySelector('.hunt-lfg-card')).fbMeu===false); w.__uoAuto.stop(); }
  t('juntar meus personagens: grupo de fallback não compara XP/penalidade; grupo escolhido por você continua absoluto', /if \(alvo && grupoDoUsuario\(\)\) vale = false;[\s\S]{0,300}if \(im && im\.fbMeu && !noBoss\)/.test(code));

  /* ---------- 9) R11: proteção confirmada depois de 'sem grupo' por falta de proteção ---------- */
  { const w=mk({nome:'Stornhad',nivel:95,corpo:tela,cfg:{lerSessoes:false,fallbackTerathan:{ativo:false}},pre:preBest()});
    w.__uoAuto._marcarPend(['Compassion'],'morte detectada'); t('pendência ativa (semProtecao)', w.__uoAuto._semProtecao()===true);
    await ciclo(w);
    t("'nenhum grupo' com a proteção pendente: marca a causa e espera 2 min", /nenhum grupo público adequado/.test(LOG(w)) && +L(w,'semGrupoProtecao.Stornhad')>Date.now()-5e3 && +L(w,'semSoloProx.Stornhad')>Date.now()+100e3); }
  { const CUSTO={Compassion:11875,Spirituality:28500,Honesty:5000,Justice:5000};const est={Compassion:false,Spirituality:false,Honesty:true,Justice:true};
    const w=mk({nome:'Stornhad',nivel:95,corpo:painelVirt(est),pre:w=>{S(w,'semGrupoProtecao.Stornhad',Date.now()-10e3);S(w,'semSoloProx.Stornhad',Date.now()+110e3);}});ligarVirt(w,est,CUSTO);
    w.__uoAuto._marcarPend(['Compassion','Spirituality'],'morte detectada');const p=J(w,'virtPend.Stornhad');p.prox=Date.now()-1;S(w,'virtPend.Stornhad',p);
    await w.__uoAuto._cuidarVirt();
    t("virtudes confirmadas (~10 s depois): 'protegido: reavalio os grupos agora' e zera a espera dos 2 min", w.__uoAuto._semProtecao()===false && /protegido de novo/.test(LOG(w)) && /protegido: reavalio os grupos agora/.test(LOG(w)) && +L(w,'semSoloProx.Stornhad')===0 && +L(w,'semGrupoProtecao.Stornhad')===0); }
  { const w=mk({nome:'Stornhad',nivel:95,pre:w=>{S(w,'semGrupoProtecao.Stornhad',0);S(w,'semSoloProx.Stornhad',Date.now()+110e3);}});
    t("'sem grupo' sem relação com a proteção: não mexe na espera", w.__uoAuto._protegidoDeNovo('Stornhad')===false && +L(w,'semSoloProx.Stornhad')>Date.now()+100e3 && !/protegido: reavalio/.test(LOG(w))); }
  { const w=mk({nome:'Stornhad',nivel:95,cfg:{reavaliaAoProteger:false},pre:w=>{S(w,'semGrupoProtecao.Stornhad',Date.now());S(w,'semSoloProx.Stornhad',Date.now()+110e3);}});
    t('reavaliaAoProteger=false desliga', w.__uoAuto._protegidoDeNovo('Stornhad')===false && +L(w,'semSoloProx.Stornhad')>Date.now()+100e3); }
  { const w=mk({nome:'Stornhad',nivel:95,pre:w=>{S(w,'semGrupoProtecao.Stornhad',Date.now()-31*60e3);S(w,'semSoloProx.Stornhad',Date.now()+110e3);}});
    t("marca de 'sem grupo' antiga (> 30 min): ignora", w.__uoAuto._protegidoDeNovo('Stornhad')===false); }
  { const w=mk({nome:'Stornhad',nivel:95,corpo:tela,cfg:{lerSessoes:false,fallbackTerathan:{ativo:false}},pre:preBest()});
    await ciclo(w);const n1=N(w,/nenhum grupo público adequado/g);w.__uoAuto._ocioso(Date.now());
    S(w,'semGrupoProtecao.Stornhad',Date.now());w.__uoAuto._protegidoDeNovo('Stornhad');await w.__uoAuto._cuidarCaca();
    t('próximo ciclo depois de protegido: procura grupos de novo (sem esperar 2 min nem os 20 s de ocioso)', N(w,/nenhum grupo público adequado/g)===n1+1); }
  t('R11 não mexe no filtro de segurança (sem virtudes: só amigo/guilda/meu com 3+)', /\.filter\(x => !semProtecao\(\) \|\| \(x\.amigo && x\.n >= 3\)\)/.test(code));

  console.log(`${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);
})();
