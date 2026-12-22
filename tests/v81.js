// v8.1: R1 teleporte validado pelo data-party-onde (sucesso A->B, sem efeito, valor desconhecido 1x, 1 clique/60 s, janela Test build bloqueia);
// R2 veto de caçada própria (Drake/Gargoyle/Juka Mage vetadas; Terathan e Minotaur permitidas; grupo de terceiros e do usuário fora); R6 modo observação só registra;
// R3 aprendizado por morte (por personagem, 12 h); R4 perfis (mago/arqueiro não abrem; guerreiro limitado a nível-5); R5 pausa pós-morte; R7 sentinelas e saude();
// R8 mortes.v2 e resumoMortes(); API antiga intacta (tests/api-v78.json) e nova (tests/api-v81.json).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const FIX=fs.readFileSync(path.join(__dirname,'fixtures','party-cards.html'),'utf8');
const API78=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v78.json'),'utf8'));
const API81=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v81.json'),'utf8'));
const API82=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v82.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v83.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v87.json'),'utf8')))); // v8.2; v8.3: + tests/api-v83.json; v8.4: + tests/api-v84.json
/* cenários do fixture (telas reais lidas em 20/12): A (eu na cidade, líder em outra área), B (eu caçando com o líder), C (VIP), PROMPT (aviso de teleporte) */
const cen=(()=>{const d=new JSDOM(FIX).window.document;const o={};for(const e of d.querySelectorAll('[data-fixture]'))o[e.getAttribute('data-fixture')]=e.outerHTML;return o;})();
const SEMENTE=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','hunts-jogo.json'),'utf8')).vetoCacadaPropriaSemente;

const mk=({nome='MagoMerDin',nivel=68,classe='mage',corpo='',chars=null,hm='10:30',pre=null}={})=>{
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}\n${classe} · x</div>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});
  const w=dom.window;const d=w.document;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});
  Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};
  w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0); // esperas do script instantâneas
  const DTF=w.Intl.DateTimeFormat;const [hh,mm]=hm.split(':');w.Intl.DateTimeFormat=function(l,o){const x=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:hh},{type:'minute',value:mm},{type:'second',value:'00'}]};return x;};
  w.cliques=[];d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)w.cliques.push((b.textContent||'').trim());},true);
  if(pre)pre(w);w.eval(code);return w;};
const J=(w,k,dv=null)=>{try{return JSON.parse(w.localStorage.getItem('uoAuto.'+k))??dv}catch{return dv}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(new RegExp(re.source,'g'))||[]).length;
const TP=w=>w.cliques.filter(x=>x==='Teleport').length;
/* troca o cenário do grupo (A -> B) quando o Teleport é clicado */
const aoTeleport=(w,fn)=>{for(const b of w.document.querySelectorAll('button'))if(b.textContent.trim()==='Teleport')b.addEventListener('click',()=>fn(w));};
const trocarGrupo=(w,html)=>{const g=w.document.querySelector('[data-fixture="A"],[data-fixture="B"],[data-fixture="X"]');const t=w.document.createElement('div');t.innerHTML=html;g.replaceWith(t.firstElementChild);};

/* bestiário mínimo: drake/gargoyle rendem mais (seriam escolhidos), terathan/minotaur permitidos */
const BEST={
  drake:{card:'drake',criaturas:[{nome:'Drake',dif:'trivial',rec:40,xp:900}]},
  gargoyle:{card:'gargoyle',criaturas:[{nome:'Gargoyle',dif:'trivial',rec:40,xp:800}]},
  terathan:{card:'terathandrone',criaturas:[{nome:'Terathan Drone',dif:'trivial',rec:40,xp:500}]},
  minotaur:{card:'minotaur',criaturas:[{nome:'Minotaur',dif:'trivial',rec:40,xp:400}]},
  juka:{card:'jukawarrior',criaturas:[{nome:'Juka Warrior',dif:'trivial',rec:40,xp:300},{nome:'Juka Mage',dif:'facil',rec:42,xp:350}]},
};
const CARDS='<div class="gump-frame"><div data-hunt-abas></div>'+[['drake','Drake','Destard'],['gargoyle','Gargoyle','Khaldun (Gargoyle)'],['terathandrone','Terathan Drone','Khaldun'],['minotaur','Minotaur','Island 2 (Minotaur)'],['jukawarrior','Juka Warrior','Swamp (Juka Warrior)']]
  .map(([c,n,a])=>`<div class="hunt-card" data-monstro="${c}">${n} ★ ${a}</div>`).join('')+'</div>';
const comBest=(extra)=>w=>{w.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:BEST}));if(extra)extra(w);};

(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão, API e regras fixas ---------- */
  /* v8.2: aceita versões seguintes (mesmo padrão do tests/v79.js) */
  t('@version 8.1+ e constante interna igual', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=8.1;})());
  t('CHANGELOG com v8.1 (v8.2: versões novas antes)', /^## v8\.1 \(20\/12\)/m.test(fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  { const w=mk();const u=w.__uoAuto,keys=Object.keys(u);
    t('__uoAuto.version 8.1+', +u.version>=8.1);
    t('API antiga intacta (todas as chaves de tests/api-v78.json)', API78.every(k=>keys.includes(k)));
    t('API contém tests/api-v81.json (chaves novas: resumoMortes, saude...; v8.2: as seguintes estão em tests/api-v82.json)', API81.every(k=>keys.includes(k)) && keys.every(k=>API81.includes(k)||API82.includes(k)) && ['resumoMortes','saude'].every(k=>typeof u[k]==='function'));
    t('padrões: modoObservacao, tpValidar, vetoCacadaPropria.ativo, vetoAprendeMorte, perfisAtivo, sentinelas ligados; pausaPosMorteMin 2', u.cfg.modoObservacao===true&&u.cfg.tpValidar===true&&u.cfg.vetoCacadaPropria.ativo===true&&u.cfg.vetoAprendeMorte===true&&u.cfg.perfisAtivo===true&&u.cfg.sentinelas===true&&u.cfg.pausaPosMorteMin===2);
    const sem=[...SEMENTE.dragoes,...SEMENTE.lancadores,...SEMENTE.gargoyles];
    t('semente do veto = fixture (dragões + lançadores + gargoyles), sem Terathan', sem.every(x=>u.cfg.vetoCacadaPropria.familias.includes(x)) && !u.cfg.vetoCacadaPropria.familias.some(x=>/terathan/i.test(x)));
    u.stop(); }
  { const i=code.indexOf('const ONDE_CONHECIDOS'),j=code.indexOf('const emPausa = ');const a=code.indexOf('===== v8.1 REGRAS DE CAÇADA PRÓPRIA'),b=code.indexOf('/* caçada própria/sozinha que VOCÊ escolheu');
    const sem=x=>x.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
    t('trechos novos sem venda/descarte/banco/pontos', i>0&&a>0 && ![code.slice(i,j),code.slice(a,b)].some(tr=>/Mark as spare|Destroy|Sell on|Bank|banco\(|ponto/i.test(sem(tr))));
    t("o script nunca clica em 'Test build', 'Restart session', 'Stop test' (nenhum seletor de clique com esses textos)", !/(Test build|Restart session|Stop test)[^\n]*\.click\(/i.test(code) && !/btnTxt\([^)]*(Test build|Restart session|Stop test)/i.test(code)); }

  /* ---------- R1) teleporte validado ---------- */
  { const w=mk({corpo:cen.A+cen.PROMPT});aoTeleport(w,w=>trocarGrupo(w,cen.B));
    const o=w.__uoAuto._lerOnde();t('cenário A: líder "outra", eu "cidade"', o.lider==='outra'&&o.eu==='cidade');
    await w.__uoAuto._prompts();
    t('A -> B depois do clique: teleporte confirmado e contado como entrada', TP(w)===1 && /teleportou para o líder \(confirmado: líder outra, eu cidade -> líder comigo, eu caca\)/.test(LOG(w)) && !/sem efeito/.test(LOG(w)));
    t('cenário B: líder "comigo", eu "caca"', (o2=>o2.lider==='comigo'&&o2.eu==='caca')(w.__uoAuto._lerOnde())); }
  { const w=mk({corpo:cen.A+cen.PROMPT});
    await w.__uoAuto._prompts();
    t('sem mudança depois do clique: "sem efeito" (1 seguido), não conta como entrada', TP(w)===1 && /teleporte para o líder sem efeito \(líder outra, eu cidade depois de 8 s; 1 seguido\(s\)\)/.test(LOG(w)) && !/teleportou para o líder/.test(LOG(w)));
    await w.__uoAuto._prompts();
    t('limite: 2ª chamada em menos de 60 s não clica', TP(w)===1);
    S(w,'t.tpClique.MagoMerDin',Date.now()-61e3);await w.__uoAuto._prompts();
    t('passados 60 s: clica de novo (2 seguidos)', TP(w)===2 && /2 seguido\(s\)/.test(LOG(w)));
    S(w,'t.tpClique.MagoMerDin',Date.now()-61e3);await w.__uoAuto._prompts();
    t('3 sem efeito em grupo de terceiros: disjuntor existente (sai e ignora o líder)', TP(w)===3 && /3 teleportes seguidos sem efeito para o líder/.test(LOG(w))); }
  { const w=mk({corpo:cen.A+cen.PROMPT,pre:w=>S(w,'grupoUsuario',{lider:'[DIE]SirTamoldir',nome:'MagoMerDin',t:Date.now()})});
    for(let i=0;i<3;i++){S(w,'t.tpClique.MagoMerDin',0);await w.__uoAuto._prompts();}
    t('grupo escolhido pelo usuário: 3 sem efeito não abandona (espera 5 min)', TP(w)===3 && /grupo escolhido por você, mantenho e espero 5 min/.test(LOG(w)) && J(w,'t.tpPausa',0)>Date.now()+4*60e3); }
  { const X=cen.A.replace('data-fixture="A"','data-fixture="X"').replace('is-longe" data-party-onde="outra">Island 2</span><span class="party-dps-linha">','is-longe" data-party-onde="longe">Island 2</span><span class="party-dps-linha">');
    const w=mk({corpo:cen.A+cen.PROMPT});aoTeleport(w,w=>trocarGrupo(w,X));
    await w.__uoAuto._prompts();
    t('valor desconhecido (longe): "não confirmado" = sem efeito', /sem efeito \(não confirmado: líder longe/.test(LOG(w)) && !/teleportou/.test(LOG(w)));
    S(w,'t.tpClique.MagoMerDin',0);await w.__uoAuto._prompts();await w.__uoAuto._sentinelas();
    t('valor novo de party-onde registrado UMA vez', N(w,/valor novo de party-onde: longe/)===1); }
  { const TB='<div class="gump-frame"><div class="gump-frame-header"><span class="gump-frame-title">Test build</span></div><div class="gump-frame-body">SirTamoldir is in another area. Teleport to the same instance?<button>Teleport</button><button>Stay</button><button>Restart session</button><button>Stop test</button><button class="gump-frame-close">x</button></div></div>';
    const w=mk({corpo:cen.A+TB});
    t('janela Test build detectada', w.__uoAuto._testBuild()===true);
    await w.__uoAuto._prompts();await w.__uoAuto._prompts();
    t('janela Test build aberta: não clica em nada (Teleport, Restart session, Stop test, fechar)', w.cliques.length===0);
    t("log 'janela Test build aberta: aguardando' 1x/30 min", N(w,/janela Test build aberta: aguardando/)===1);
    w.__uoAuto._fecharJanelas(new Set());
    t('a janela Test build não é fechada pelo script', !!w.document.querySelector('.gump-frame-title') && w.cliques.length===0); }
  { const w=mk({corpo:cen.A+'<div class="gump-frame"><button>Test build</button></div>'});
    t("o BOTÃO 'Test build' em outra janela não conta como janela de teste aberta", w.__uoAuto._testBuild()===false); }

  /* ---------- R2/R6) veto de caçada própria ---------- */
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:comBest()});const u=w.__uoAuto;
    t('Drake vetada (família dragoes)', /dragoes: drake/.test((u._motivoVeto('drake','drake','facil')||{}).msg||''));
    t('Gargoyle vetada (família gargoyles)', /gargoyles: gargoyle/.test((u._motivoVeto('gargoyle','gargoyle','facil')||{}).msg||''));
    t('Juka Mage (nasce na Juka Warrior a partir do fácil, lido no "?") vetada (lancadores)', (S(w,'mobsCard',{jukawarrior:[{nome:'Juka Warrior',dif:'trivial'},{nome:'Juka Mage',dif:'facil'}]}),/lancadores: mage/.test((u._motivoVeto('juka','jukawarrior','facil')||{}).msg||'')));
    t('Juka Warrior no trivial (sem Juka Mage) permitida', u._motivoVeto('juka','jukawarrior','trivial')===null);
    t('Terathan e Minotaur permitidas', u._motivoVeto('terathan','terathandrone','facil')===null && u._motivoVeto('minotaur','minotaur','facil')===null);
    /* v8.4 D2: o veto fixo (dragões, lançadores, gargoyles) age também em modo observação; antes: 'escolha antiga mantida (drake)' e só '[obs] teria vetado' */
    t('modo observação: veto fixo age (v8.4): melhorCaca pula Drake e Gargoyle -> Terathan', u._melhorCaca(80).card==='terathandrone');
    t('modo observação: _regrasAbrir não bloqueia (há caçada permitida)', await u._regrasAbrir(80)===true);
    t("modo observação: registra o veto de verdade 'veto: não abro caçada própria de drake (família dragoes: drake)' (v8.4), sem '[obs] teria vetado drake'", /veto: não abro caçada própria de drake \(família dragoes: drake\)/.test(LOG(w)) && !/\[obs\] teria vetado drake/.test(LOG(w)));
    await u._regrasAbrir(80);t('veto registrado no máx. 1x/10 min por motivo', N(w,/veto: não abro caçada própria de drake/)===1);
    t('modo observação: escolha sem regras (_melhorCacaSemRegras) ainda seria drake (só para comparação/registro)', u._melhorCacaSemRegras(80).card==='drake');
    u.set({modoObservacao:false});
    t('regras agindo: melhorCaca pula Drake e Gargoyle -> Terathan', u._melhorCaca(80).card==='terathandrone');
    t('regras agindo: _regrasAbrir segue (há caçada permitida) e registra o veto', await u._regrasAbrir(80)===true && /veto: não abro caçada própria de drake \(família dragoes: drake\)/.test(LOG(w)));
    u.set({vetoCacadaPropria:{ativo:false}});t('vetoCacadaPropria.ativo=false desliga o veto', u._melhorCaca(80).card==='drake');
    u.set({vetoCacadaPropria:{ativo:true,familias:['drake','gargoyle','terathan']}});t('lista ajustável por __uoAuto.set', u._melhorCaca(80).card==='minotaur');
    u.stop(); }
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:comBest(w=>{const c=JSON.parse(w.localStorage.getItem('uoAuto.cfg')||'{}');c.modoObservacao=false;w.localStorage.setItem('uoAuto.cfg',JSON.stringify(c));S(w,'grupoUsuario',{lider:'Elentari',nome:'Elentari',t:Date.now(),proprio:true});})});
    t('caçada própria escolhida pelo usuário: regras não se aplicam (sem log de veto)', await w.__uoAuto._regrasAbrir(80)===true && !/veto|\[obs\]/.test(LOG(w))); w.__uoAuto.stop(); }
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:comBest(w=>{const c={modoObservacao:false,cacaFixa:{monstro:'Drake',dif:'facil'}};w.localStorage.setItem('uoAuto.cfg',JSON.stringify(c));})});
    t('caçada fixa (cfg.cacaFixa) é do usuário: Drake mantida', w.__uoAuto._melhorCaca(80).card==='drake' && await w.__uoAuto._regrasAbrir(80)===true); w.__uoAuto.stop(); }
  t('grupo de terceiros não passa pelo veto (escolha de grupo público não chama motivoVeto)', (()=>{const i=code.indexOf('const escolherGrupoTodas = '),j=code.indexOf('\n  };',i);return i>0&&!/motivoVeto|barrada|regrasAntesDeAbrir/.test(code.slice(i,j));})());
  { /* R2 (b): janela da caçada escolhida mostra as criaturas que nascem antes de confirmar */
    const HUNT='<div class="gump-frame hunt-gump"><div data-hunt-abas><button class="hunt-aba" data-hunt-aba="mobs">New hunt</button></div><div id="lista">'+CARDS.replace('<div class="gump-frame"><div data-hunt-abas></div>','').replace(/<\/div>$/,'')+'</div><div id="spawn"></div><button data-passo-trocar="1">Change</button>'+
      ['trivial','facil'].map(d=>`<button class="hunt-nivel" data-nivel="${d}">${d}</button>`).join('')+'</div>';
    const SP={drake:'Drake ×3 Wyvern ×1',gargoyle:'Gargoyle ×2',terathandrone:'Terathan Drone ×3 Terathan Matriarch ×1 Ogre Mage ×1',minotaur:'Minotaur ×3',jukawarrior:'Juka Warrior ×2 Juka Mage ×1'};
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:HUNT,pre:comBest(w=>{w.localStorage.setItem('uoAuto.cfg',JSON.stringify({modoObservacao:false}));
      w.document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.hunt-card');if(c)w.document.getElementById('spawn').textContent=SP[c.dataset.monstro]||'';},true);})});
    t('lista de criaturas da janela lida ("Juka Warrior ×2 Juka Mage ×1")', (w.document.getElementById('spawn').textContent=SP.jukawarrior, JSON.stringify(w.__uoAuto._lerSpawn())==='["Juka Warrior","Juka Mage"]'));
    w.document.getElementById('spawn').textContent='';
    const r=await w.__uoAuto._abrirProprio(80);
    t('agindo: Terathan escolhida, mas a janela mostra Ogre Mage nascendo: veto antes de confirmar', /veto: não abro caçada própria de terathandrone\/facil \(família lancadores: Ogre Mage nasce na caçada\)/.test(LOG(w)));
    t('…marca a caçada por 12 h e abre a próxima permitida (Minotaur)', r===true && (J(w,'vetoSpawn.Elentari',{}).terathandrone||{}).ate>Date.now()+11*36e5 && /abriu grupo público: minotaur \/ facil/.test(LOG(w)) && !/abriu grupo público: (drake|gargoyle|terathandrone)/.test(LOG(w)));
    w.__uoAuto.stop(); }

  /* ---------- R3) aprendizado por morte ---------- */
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:comBest(w=>w.localStorage.setItem('uoAuto.cfg',JSON.stringify({modoObservacao:false})))});const u=w.__uoAuto;
    u._processarMorte('Elentari','Minotaur');
    t("morte sozinho (caçada própria): 'veto aprendido: Elentari morreu para minotaur; sem caçada própria de minotaur por 12 h'", /veto aprendido: Elentari morreu para minotaur; sem caçada própria de minotaur por 12 h/.test(LOG(w)));
    const vf=J(w,'vetoFam.Elentari',{});t('vetoFam.Elentari ~12 h', vf.minotaur>Date.now()+11.9*36e5 && vf.minotaur<=Date.now()+12*36e5);
    t('vale para Elentari', /aprendido|minotaur/.test((u._motivoVeto('minotaur','minotaur','facil','Elentari')||{}).msg||''));
    t('não vale para outro personagem (Stornhad)', u._motivoVeto('minotaur','minotaur','facil','Stornhad')===null);
    const vf2=J(w,'vetoFam.Elentari');vf2.minotaur=Date.now()-1;S(w,'vetoFam.Elentari',vf2);
    t('passadas 12 h: volta a valer', u._motivoVeto('minotaur','minotaur','facil','Elentari')===null); u.stop(); }
  { const GRP=cen.B.replace(/<span class="party-tag-guilda"[^>]*>[^<]*<\/span>/g,'').replace('MagoMerDin','Elentari');
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:GRP,pre:w=>w.localStorage.setItem('uoAuto.cfg',JSON.stringify({modoObservacao:false}))});
    w.__uoAuto._processarMorte('Elentari','Minotaur');
    t('morte em grupo de terceiros (SirTamoldir): não aprende veto', !J(w,'vetoFam.Elentari') && !/veto aprendido/.test(LOG(w)));
    const v2=J(w,'mortes.v2',[]);t('mortes.v2: propria=false, lider e tamGrupo do grupo', v2.length===1 && v2[0].propria===false && v2[0].lider==='SirTamoldir' && v2[0].tamGrupo===6 && v2[0].area==='Island 2'); w.__uoAuto.stop(); }
  { const GRP=cen.B.replace(/<span class="party-tag-guilda"[^>]*>[^<]*<\/span>/g,'').replace('MagoMerDin','Elentari');
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:GRP,pre:w=>{w.localStorage.setItem('uoAuto.cfg',JSON.stringify({modoObservacao:false}));S(w,'grupoUsuario',{lider:'SirTamoldir',nome:'Elentari',t:Date.now()});}});
    w.__uoAuto._processarMorte('Elentari','Minotaur');
    t('morte em grupo escolhido pelo usuário: não aprende veto, grupoUsuario=true no registro', !J(w,'vetoFam.Elentari') && J(w,'mortes.v2',[])[0].grupoUsuario===true); w.__uoAuto.stop(); }
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior'});
    w.__uoAuto._processarMorte('Elentari','Minotaur');
    t('modo observação: só [obs] teria aprendido, sem gravar', /\[obs\] teria aprendido veto: Elentari morreu para minotaur/.test(LOG(w)) && !J(w,'vetoFam.Elentari')); w.__uoAuto.stop(); }

  /* ---------- R4) perfis ---------- */
  { const chars=[{nome:'MagoMerDin',nivel:68,classe:'mage'},{nome:'ZeArq',nivel:50,classe:'ranger'},{nome:'Elentari',nivel:80,classe:'warrior'},{nome:'Stornhad',nivel:100,classe:'mage'}];
    const w=mk({chars});const u=w.__uoAuto;
    t('perfil inferido: mago e arqueiro sem caçada própria; guerreiro = tank com caçada', !u._perfil('MagoMerDin').podeSolo && u._perfil('ZeArq').papel==='arqueiro' && !u._perfil('ZeArq').podeSolo && u._perfil('Elentari').papel==='tank' && u._perfil('Elentari').podeSolo);
    t('modo observação: mago ainda pode abrir (soloProibido=false)', u._soloProibido('MagoMerDin')===false && u._soloProibido('ZeArq')===false);
    t('Stornhad continua em semSolo (sempre)', u._soloProibido('Stornhad')===true);
    await u._regrasAbrir(68);t("modo observação: '[obs] teria esperado: MagoMerDin (perfil mago)'", /\[obs\] teria esperado: MagoMerDin \(perfil mago\) não abre caçada própria/.test(LOG(w)));
    u.set({modoObservacao:false});
    t('regras agindo: mago e arqueiro nunca abrem caçada própria (fluxo semSolo)', u._soloProibido('MagoMerDin')===true && u._soloProibido('ZeArq')===true && u._soloProibido('Elentari')===false);
    t('abrirGrupoProprio do mago: recusa com o motivo do perfil', await u._abrirProprio(68)===false && /MagoMerDin não caça sozinho \(perfil mago: sem caçada própria\): não abro caçada própria/.test(LOG(w)));
    u.set({perfis:{MagoMerDin:{podeSolo:true}}});t('perfil configurado (podeSolo: true) vale sobre a classe', u._soloProibido('MagoMerDin')===false);
    u.set({perfis:{},perfisAtivo:false});t('perfisAtivo=false desliga', u._soloProibido('ZeArq')===false);
    u.stop(); }
  { const B2={...BEST,minotaur:{card:'minotaur',criaturas:[{nome:'Minotaur',dif:'trivial',rec:76,xp:2000}]}};
    const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:w=>{w.localStorage.setItem('uoAuto.bestiario',JSON.stringify({ts:Date.now(),dados:B2}));}});const u=w.__uoAuto;
    t('guerreiro, escolha antiga: Minotaur rec 76 (<= teto 77)', u._melhorCacaSemRegras(80).card==='minotaur');
    u.set({modoObservacao:false,vetoCacadaPropria:{ativo:false}});
    t('guerreiro sozinho com regras: rec 76 > 80-5 pulada', u._melhorCaca(80).card!=='minotaur' && u._melhorCaca(80).rec<=75);
    u.stop(); }

  /* ---------- R5) pausa pós-morte ---------- */
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior',corpo:CARDS,pre:comBest()});const u=w.__uoAuto;
    S(w,'t.ultimaMorte.Elentari',Date.now()-30e3);
    t('modo observação: segue e registra [obs] teria esperado', await u._regrasAbrir(80)===true && /\[obs\] teria esperado: Elentari morreu há 1 min: sem nova caçada própria por 2 min|\[obs\] teria esperado: Elentari morreu há 0 min: sem nova caçada própria por 2 min/.test(LOG(w)));
    u.set({modoObservacao:false});
    t('agindo: morte há 30 s = sem nova caçada própria (2 min)', await u._regrasAbrir(80)===false && /pausa pós-morte: Elentari morreu há/.test(LOG(w)));
    S(w,'t.ultimaMorte.Elentari',Date.now()-130e3);t('passados 2 min (não 10): pode abrir', await u._regrasAbrir(80)===true);
    S(w,'t.ultimaMorte.Elentari',Date.now()-30e3);u.set({pausaPosMorteMin:0});t('pausaPosMorteMin 0 desliga', await u._regrasAbrir(80)===true);
    u.stop(); }

  /* ---------- R7) sentinelas e saude() ---------- */
  { const SEM=cen.A.replace(/<span class="party-onde[^>]*>[^<]*<\/span>/g,'');
    const w=mk({corpo:SEM+'<div class="chrome-id-energia-tempo">11h 31min</div>'});const u=w.__uoAuto;
    u._sentinelas();let s=u.saude();const k='cartões do grupo (data-party-onde)';
    t('cartões sem data-party-onde: sentinela falhando, sem ALERTA antes de 3 min', s.itens[k].ok===false && !/ALERTA: leitura/.test(LOG(w)));
    const st=J(w,'sentinelas');st[k].falhaDesde=Date.now()-4*60e3;S(w,'sentinelas',st);u._sentinelas();
    t("3+ min seguidos: 'ALERTA: leitura cartões do grupo (data-party-onde) falhou'", N(w,/ALERTA: leitura cartões do grupo \(data-party-onde\) falhou há 4 min/)===1);
    u._sentinelas();t('ALERTA no máx. 1x/h por item', N(w,/ALERTA: leitura cartões do grupo/)===1);
    s=u.saude();t('saude(): estado de cada sentinela (energia ok, lista HUNT não se aplica)', /falhando/.test(s.itens[k].estado) && s.itens.energia.ok===true && s.itens['lista de monstros da janela HUNT'].aplicavel===false);
    u.stop(); }
  { const w=mk({corpo:cen.A});w.__uoAuto._sentinelas();const s=w.__uoAuto.saude();
    t('fixture A: cartões e energia ([data-party-energia]) ok', s.itens['cartões do grupo (data-party-onde)'].ok===true && s.itens.energia.ok===true && s.sentinelasLigadas===true); w.__uoAuto.stop(); }
  { const w=mk({corpo:'<div class="gump-frame"><div data-hunt-abas><button class="hunt-aba is-on" data-hunt-aba="mobs">New hunt</button></div></div>'});w.__uoAuto._sentinelas();
    t('janela HUNT aberta na aba NEW HUNT sem lista de monstros: sentinela falhando', w.__uoAuto.saude().itens['lista de monstros da janela HUNT'].ok===false); w.__uoAuto.stop(); }
  t('tick chama as sentinelas no máx. 1x/min', /cfg\.sentinelas !== false && Date\.now\(\) - ultSentinela >= 60e3/.test(code));

  /* ---------- R8) mortes.v2 e resumoMortes ---------- */
  { const w=mk({nome:'Elentari',nivel:80,classe:'warrior'});const u=w.__uoAuto;
    u._processarMorte('Elentari','Drake');const r=J(w,'mortes.v2',[])[0]||{};
    t('mortes.v2 com {t, nome, familia, area, tamGrupo, propria, nivel, difRec, virtudesAtivas, lider, grupoUsuario}', ['t','nome','familia','area','tamGrupo','propria','nivel','difRec','virtudesAtivas','lider','grupoUsuario'].every(k=>k in r) && r.nome==='Elentari' && r.familia==='drake' && r.propria===true && r.nivel===80 && r.xp===1000);
    const agora=Date.now(),reg=(nome,familia,propria,xp,h=1)=>({t:agora-h*36e5,nome,familia,area:'',tamGrupo:propria?1:5,propria,nivel:60,difRec:null,virtudesAtivas:true,lider:null,grupoUsuario:false,xp});
    S(w,'mortes.v2',[...Array(205)].map(()=>reg('X','rat',true,1,100)).concat([reg('Elentari','drake',true,5000),reg('Elentari','drake',true,5000),reg('MagoMerDin','gargoyle',false,3000),reg('Elentari','juka',true,2000)]));
    u._processarMorte('Elentari','Juka Mage');
    t('mortes.v2 limitado a 200', J(w,'mortes.v2',[]).length===200);
    const txt=u.resumoMortes(3);
    t('resumoMortes(3): total, por personagem, por família, % própria x terceiros, perda de XP', /mortes \(3 dias\): 4 \|/.test(txt) && /por personagem: Elentari 3, MagoMerDin 1/.test(txt) && /por família: drake 2/.test(txt) && /caçada própria 75% \(3\) x terceiros\/grupo 25% \(1\)/.test(txt) && /perda de XP somada: 15\.000/.test(txt));
    t('resumoMortes sem mortes no período', /nenhuma/.test(mk().__uoAuto.resumoMortes(3))); u.stop(); }

  console.log(`${ok} ok, ${bad} falha(s)`);process.exit(bad?1:0);
})();
