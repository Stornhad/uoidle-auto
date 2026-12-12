// v7.0: teleporte ao líder lê a posição (x, y); clique sem efeito não conta como entrada; grupo escolhido pelo usuário não é abandonado pelo disjuntor
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
/* muda: o clique em Teleport muda a coordenada? (true / false / função n -> bool) */
const mk=(muda)=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">80</div>\nMinamotonoTame</div>
  <div class="chat">[Global] Fulano: me encontra em x 2 y 3</div>
  <div class="gump-frame party-gump">Party 2/6<div class="party-slot-card is-lead"><strong>★ Aldren</strong></div><div class="party-slot-card"><strong>MinamotonoTame</strong></div><button class="party-sair">Leave</button></div>
  <div class="gump-frame" role="dialog">Aldren is in another area. Teleport to the same instance?<button id="tp">Teleport</button></div>
  <div class="hud"><span class="coords">x 72 y 127</span></div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.__tp=0;w.__saiu=0;w.console.log=()=>{};w.eval(code);const d=w.document;
  d.getElementById('tp').addEventListener('click',()=>{w.__tp++;const m=typeof muda==='function'?muda(w.__tp):muda;if(m)d.querySelector('.coords').textContent=`x ${100+w.__tp} y ${200+w.__tp}`;});
  d.querySelector('.party-sair').addEventListener('click',()=>{w.__saiu++;d.querySelector('.party-gump').remove();});
  return w;};
const usuario=w=>w.localStorage.setItem('uoAuto.grupoUsuario',JSON.stringify({lider:'Aldren',nome:'MinamotonoTame',t:Date.now()}));
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k); const LOG=w=>L(w,'log')||''; const ULT=w=>{const a=JSON.parse(L(w,'log')||'[]');return String(a[a.length-1]||'');};
  /* 1) grupo escolhido pelo usuário, clique sem efeito 3x */
  let w=mk(false); usuario(w);
  await w.__uoAuto._prompts();
  t('1º clique sem efeito: registra a posição', w.__tp===1 && /teleporte para o líder sem efeito \(posição 72,127 antes e depois; 1 seguido\(s\)\)/.test(LOG(w)));
  t('lê o elemento da coordenada, não a linha de chat', !/posição 2,3/.test(LOG(w)));
  await w.__uoAuto._prompts(); await w.__uoAuto._prompts();
  t('3 cliques sem efeito', w.__tp===3 && /3 seguido\(s\)/.test(LOG(w)));
  t('grupo do usuário: não sai do grupo', w.__saiu===0 && !!w.document.querySelector('.party-sair'));
  t('grupo do usuário: líder não vai para liderRuim', !L(w,'liderRuim') || !JSON.parse(L(w,'liderRuim')).Aldren);
  const pausa=+L(w,'t.tpPausa'); t('t.tpPausa ~5 min à frente', pausa-Date.now()>4.5*60e3 && pausa-Date.now()<=5*60e3);
  t('ALERTA de grupo mantido', /ALERTA: MinamotonoTame 3 teleportes seguidos sem efeito para o líder Aldren: grupo escolhido por você, mantenho e espero 5 min/.test(LOG(w)));
  t('não loga diagnóstico errado de caçada encerrada', !/a caçada encerra logo depois de entrar/.test(LOG(w)));
  await w.__uoAuto._prompts(); t('em pausa: não clica de novo', w.__tp===3);
  w.localStorage.setItem('uoAuto.t.tpPausa',String(Date.now()-1)); await w.__uoAuto._prompts();
  t('pausa vencida: volta a tentar, contagem recomeça', w.__tp===4 && /sem efeito \(posição 72,127 antes e depois; 1 seguido/.test(ULT(w)));
  /* 2) grupo que não é do usuário: comportamento antigo (sai e ignora o líder) */
  w=mk(false);
  await w.__uoAuto._prompts(); await w.__uoAuto._prompts(); await w.__uoAuto._prompts();
  t('grupo comum: 3 sem efeito -> sai do grupo', w.__tp===3 && w.__saiu===1);
  t('grupo comum: Aldren em liderRuim', !!JSON.parse(L(w,'liderRuim')||'{}').Aldren);
  t('grupo comum: ultimoGrupo zerado e ALERTA de saída', L(w,'ultimoGrupo')==='{}' && /3 teleportes seguidos sem efeito para o líder Aldren: saindo do grupo e ignorando Aldren por 1 h/.test(LOG(w)));
  t('grupo comum: não cria t.tpPausa', !L(w,'t.tpPausa'));
  /* 3) teleportes que mudam a posição: contam no disjuntor (4 em 4 min) */
  w=mk(true);
  await w.__uoAuto._prompts();
  t('teleporte com efeito: loga posição antes -> depois', /teleportou para o líder \(posição 72,127 -> 101,201\)/.test(LOG(w)));
  await w.__uoAuto._prompts(); await w.__uoAuto._prompts(); await w.__uoAuto._prompts();
  t('4 teleportes com efeito, sem disjuntor ainda', w.__tp===4 && w.__saiu===0);
  await w.__uoAuto._prompts();
  t('5ª chamada: disjuntor (4 em 4 min) sai do grupo sem clicar', w.__tp===4 && w.__saiu===1 && /voltou ao líder Aldren 4 vezes em 4 min/.test(LOG(w)) && !!JSON.parse(L(w,'liderRuim')||'{}').Aldren);
  /* 3b) mesmo ciclo real com grupo do usuário: espera 5 min, não sai */
  w=mk(true); usuario(w);
  for(let i=0;i<5;i++) await w.__uoAuto._prompts();
  t('grupo do usuário + 4 entradas reais: não sai, pausa 5 min', w.__tp===4 && w.__saiu===0 && +L(w,'t.tpPausa')>Date.now()+4.5*60e3 && !L(w,'liderRuim'));
  /* 3c) sem efeito intercalado com efeito: contador de "seguidos" zera */
  w=mk(n=>n===2);
  for(let i=0;i<4;i++) await w.__uoAuto._prompts();
  t('sem efeito, com efeito, sem efeito x2: não sai (contador zera)', w.__tp===4 && w.__saiu===0 && /2 seguido\(s\)/.test(LOG(w)) && !/3 seguido/.test(LOG(w)));
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
