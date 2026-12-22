// v7.1: filtro de loot (comida de caçada, couro; mago também bandagem), trava de mochila pesada, caçada própria sem XP não se repete, cópia duplicada do script
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const codeAntigo=(()=>{try{return require('child_process').execSync('git show 8b16d90:uoidle-auto.user.js',{cwd:require('path').join(__dirname,'..'),encoding:'utf8'});}catch{return null;}})();
/* seção real do painel da caçada (lida do jogo em 12/12) */
const linha=(id,item,pct,on)=>`<label for="${id}" class="bot-toggle-row${on?' is-on':''}" title="Take ${item}"><span class="bot-toggle-label"><span class="art">·</span>${item} <small>${pct}%</small></span> <button class="bot-toggle${on?' is-on':''}" role="switch" aria-checked="${on?'true':'false'}" id="${id}">${on?'ON':'OFF'}</button></label>`;
const secao=({aberta=true,itens=[['Bandages',7,true],['Hunt food',30,true],['Leather',12,true]]}={})=>`<div class="hunt-painel"><div class="hunt-abas-ativo"><button class="hunt-ativo-toggle is-on">Hunt</button><button class="hunt-ativo-toggle">Session</button><button class="hunt-ativo-toggle">Hunting bot</button></div>
  <section class="hunt-loot-filtro hunt-expansivel${aberta?' is-aberta':''}" data-hunt-loot-filtro="true"><button class="hunt-expansivel-cabeca" aria-expanded="${aberta}"><span class="hunt-loot-filtro-titulo-inline">Take loot</span><small class="hunt-loot-filtro-resumo">${itens.filter(x=>x[2]).length}/${itens.length}</small></button>
  <div class="hunt-expansivel-corpo">${aberta?`<div class="hunt-prefs-onoff hunt-loot-filtro-lista">${itens.map((x,i)=>linha('_r_6t'+i+'_',x[0],x[1],x[2])).join('')}</div>`:''}<p>In a party: what you turn off goes to whoever in the party wants it.</p></div></section></div>`;
const pesoBar=(a,m)=>`<div role="progressbar" aria-label="Weight" aria-valuenow="${a}" aria-valuemax="${m}"></div>`;
const mk=({nome='Stornhad',classe='mage',corpo='',chars=null,itens,pre}={})=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">80</div>\n${nome}</div>${corpo}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel:80,classe}]));if(pre)pre(w);w.eval(code);ligar(w,itens);return w;};
/* liga os interruptores/cabeçalho do jogo simulado */
const ligar=(w,itens)=>{const d=w.document;w.cliques=[];
  d.querySelectorAll('[role=switch]').forEach(b=>b.addEventListener('click',()=>{w.cliques.push(b.closest('label').title);const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));b.textContent=on?'ON':'OFF';b.classList.toggle('is-on',on);b.closest('label').classList.toggle('is-on',on);}));
  const cab=d.querySelector('.hunt-expansivel-cabeca');if(cab)cab.addEventListener('click',()=>{w.abriu=(w.abriu||0)+1;const s=cab.closest('section');s.classList.add('is-aberta');cab.setAttribute('aria-expanded','true');
    if(!s.querySelector('.hunt-loot-filtro-lista')){s.querySelector('.hunt-expansivel-corpo').insertAdjacentHTML('afterbegin',`<div class="hunt-prefs-onoff hunt-loot-filtro-lista">${(itens||[['Bandages',7,true],['Hunt food',30,true],['Leather',12,true]]).map((x,i)=>linha('_r_9t'+i+'_',x[0],x[1],x[2])).join('')}</div>`);ligar2(w);}});};
const ligar2=w=>w.document.querySelectorAll('.hunt-loot-filtro-lista [role=switch]').forEach(b=>{if(b.__l)return;b.__l=1;b.addEventListener('click',()=>{w.cliques.push(b.closest('label').title);const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));});});
const sw=(w,item)=>w.document.querySelector(`label[title="Take ${item}"] [role=switch]`)?.getAttribute('aria-checked');
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const LOG=w=>L(w,'log')||'';
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 1) filtro de loot ---------- */
  let w=mk({nome:'Elentari',classe:'warrior',corpo:secao()});
  t('guerreiro: alvos = Hunt food, Leather', JSON.stringify(w.__uoAuto._lootAlvos())==='["Hunt food","Leather","*potion"]');
  let r=await w.__uoAuto._loot();
  t('guerreiro: desliga Hunt food e Leather', JSON.stringify(r)==='["Hunt food","Leather"]' && sw(w,'Hunt food')==='false' && sw(w,'Leather')==='false');
  t('guerreiro: Bandages fica ligada', sw(w,'Bandages')==='true' && !w.cliques.includes('Take Bandages'));
  t('log "loot: desliguei Hunt food, Leather (Elentari)"', /loot: desliguei Hunt food, Leather \(Elentari\)/.test(LOG(w)));
  r=await w.__uoAuto._loot(); t('limite de 5 min: segunda chamada não faz nada', r===null && w.cliques.length===2);
  w.localStorage.setItem('uoAuto.t.loot.Elentari','0'); const nlog=JSON.parse(LOG(w)).length;
  r=await w.__uoAuto._loot(); t('depois de 5 min: já desligados não são clicados nem registrados', Array.isArray(r) && r.length===0 && w.cliques.length===2 && JSON.parse(LOG(w)).length===nlog);
  w=mk({corpo:secao()});
  t('mago: alvos incluem Bandages', JSON.stringify(w.__uoAuto._lootAlvos())==='["Hunt food","Leather","Bandages","*potion"]');
  r=await w.__uoAuto._loot(); t('mago: desliga também Bandages', r.length===3 && ['Bandages','Hunt food','Leather'].every(x=>sw(w,x)==='false') && /loot: desliguei Bandages, Hunt food, Leather \(Stornhad\)/.test(LOG(w)));
  w=mk({classe:'warrior',nome:'Elentari',corpo:secao({itens:[['Bandages',7,true],['Hunt food',30,false],['Leather',12,true],['Gold',100,true]]})});
  r=await w.__uoAuto._loot(); t('item já desligado não é clicado; item fora da lista fica', JSON.stringify(w.cliques)==='["Take Leather"]' && sw(w,'Gold')==='true' && sw(w,'Hunt food')==='false');
  w=mk({classe:'warrior',nome:'Elentari',corpo:secao({aberta:false})});
  t('seção recolhida: sem interruptores no DOM', !w.document.querySelector('[role=switch]'));
  r=await w.__uoAuto._loot(); t('seção recolhida: abre o cabeçalho e desliga', w.abriu===1 && JSON.stringify(r)==='["Hunt food","Leather"]' && sw(w,'Hunt food')==='false' && sw(w,'Bandages')==='true');
  w=mk({classe:'warrior',nome:'Elentari',corpo:secao()}); w.__uoAuto.set({lootDesligar:[]});
  r=await w.__uoAuto._loot(); t('cfg lootDesligar: [] desliga o recurso (mesmo para mago? guerreiro aqui)', r===null && w.cliques.length===0);
  w=mk({corpo:secao()}); w.__uoAuto.set({lootDesligar:[]});
  r=await w.__uoAuto._loot(); t('cfg lootDesligar: [] no mago: Bandages também fica', r===null && w.cliques.length===0 && sw(w,'Bandages')==='true');
  w=mk({classe:'warrior',nome:'Elentari',corpo:'<div>sem painel</div>'});
  r=await w.__uoAuto._loot(); t('sem painel da caçada: não faz nada nem marca o relógio', r===null && !L(w,'t.loot.Elentari'));
  /* outra aba do painel ativa: passa para Hunt e volta */
  w=mk({classe:'warrior',nome:'Elentari',corpo:'<div class="hunt-abas-ativo"><button class="hunt-ativo-toggle" id="ah">Hunt</button><button class="hunt-ativo-toggle is-on" id="as">Session</button></div><div id="conteudo"></div>'});
  { const d=w.document; d.getElementById('ah').addEventListener('click',()=>{d.getElementById('ah').classList.add('is-on');d.getElementById('as').classList.remove('is-on');d.getElementById('conteudo').innerHTML=secao().replace(/<div class="hunt-abas-ativo">.*?<\/div>/s,'');ligar2b(w);});
    d.getElementById('as').addEventListener('click',()=>{d.getElementById('as').classList.add('is-on');d.getElementById('ah').classList.remove('is-on');d.getElementById('conteudo').innerHTML='';}); }
  function ligar2b(w){w.document.querySelectorAll('#conteudo [role=switch]').forEach(b=>b.addEventListener('click',()=>{w.cliques.push(b.closest('label').title);b.setAttribute('aria-checked','false');}));}
  r=await w.__uoAuto._loot(); t('aba Session ativa: vai à aba Hunt, desliga e volta para Session', JSON.stringify(r)==='["Hunt food","Leather"]' && w.document.getElementById('as').classList.contains('is-on'));
  /* ---------- 2) trava de mochila pesada ---------- */
  w=mk({corpo:pesoBar(384,380)});
  let st=w.__uoAuto._peso(); t('384/380: pesado', st.pesado===true && +L(w,'pesado.Stornhad')>Date.now()-5000);
  t('ALERTA no log', /ALERTA: Stornhad com a mochila pesada \(384\/380\): não abro caçada até liberar peso/.test(LOG(w)));
  w.__uoAuto._peso(); t('ALERTA não se repete (30 min)', (LOG(w).match(/mochila pesada \(384/g)||[]).length===1);
  r=await w.__uoAuto._pesoGuard(); t('um personagem só: fica parado (badge), não troca', r===true && !L(w,'escolher') && /mochila pesada/.test(w.document.getElementById('uoauto-badge')?.textContent||''));
  t('restock pulado com pesado', JSON.stringify(w.__uoAuto._compras({garlic:{qtd:0}}))==='[]');
  w.document.querySelector('[role=progressbar]').setAttribute('aria-valuenow','350');
  st=w.__uoAuto._peso(); t('92%: ainda pesado (marca vale até cair de 90%)', st.pesado===true);
  w.document.querySelector('[role=progressbar]').setAttribute('aria-valuenow','300');
  st=w.__uoAuto._peso(); t('300/380 (<90%): marca apagada e log', st.pesado===false && !w.__uoAuto._pesado() && /Stornhad: mochila liberada \(300\/380\)/.test(LOG(w)));
  w=mk({corpo:pesoBar(300,380)}); st=w.__uoAuto._peso(); t('300/380 sem marca: não dispara', st.pesado===false && !L(w,'pesado.Stornhad') && !/ALERTA/.test(LOG(w)));
  w=mk({corpo:pesoBar(361,380)}); st=w.__uoAuto._peso(); t('361/380 (95%): dispara', st.pesado===true);
  w=mk({corpo:'<div class="gump-frame hunt-gump"><p class="hunt-erro">Mochila cheia ou pesada demais</p></div>'});
  st=w.__uoAuto._peso(); t('texto do jogo (sem barra de peso): dispara', st.pesado===true && st.msg===true && /aviso do jogo na tela/.test(LOG(w)));
  w=mk({corpo:'<div class="gump-frame hunt-gump"><span>Your backpack is too heavy</span></div>'}); t('texto em inglês: dispara', w.__uoAuto._peso().pesado===true);
  w=mk({corpo:'<div class="chat-linhas"><span>[Global] Fulano: mochila cheia ou pesada demais kkk</span></div>'}); t('texto no chat: ignorado', w.__uoAuto._peso().pesado===false);
  w=mk({corpo:pesoBar(200,380)+'<p>Mochila cheia ou pesada demais</p>'}); t('texto velho com peso já abaixo de 90%: ignorado', w.__uoAuto._peso().pesado===false);
  /* restock sem pesado funciona (prova que o [] acima é da trava) */
  w=mk({corpo:pesoBar(100,380),pre:w=>w.localStorage.setItem('uoAuto.consumo.Stornhad',JSON.stringify({ult:null,taxa:{garlic:10}}))});
  const REAG8=['blackPearl','mandrakeRoot','sulfurousAsh','bloodMoss','nightshade','spidersSilk','garlic','ginseng'];
  let l=w.__uoAuto._compras({garlic:{qtd:0}}); t('sem trava: compra os 8 reagentes do mago dentro do peso livre (v8.9)', REAG8.every(k=>l.some(x=>x.k===k&&x.qtd>=150)) && l.reduce((a,x)=>a+x.qtd*x.pesoUn,0)<=223);
  w.localStorage.setItem('uoAuto.pesado.Stornhad',String(Date.now())); t('com pesado.<nome> marcado: nada de compras', w.__uoAuto._compras({garlic:{qtd:0}}).length===0);
  w.localStorage.setItem('uoAuto.pesado.Stornhad',String(Date.now()-31*60e3)); t('marca com 31 min: vencida, volta a comprar', w.__uoAuto._compras({garlic:{qtd:0}}).some(x=>x.id==='garlic'));
  /* meta fixa com a mochila quase cheia: limitado pelo peso livre (folga 15%) */
  w=mk({corpo:pesoBar(318,380),pre:w=>w.localStorage.setItem('uoAuto.consumo.Stornhad',JSON.stringify({ult:null,taxa:{garlic:10,ginseng:10}}))});
  { const tem=Object.fromEntries(['blackPearl','mandrakeRoot','sulfurousAsh','bloodMoss','nightshade','spidersSilk'].map(k=>[k,{qtd:2000}])); l=w.__uoAuto._compras({...tem,garlic:{qtd:0},ginseng:{qtd:0}}); } t('a compra não passa do peso livre (323-318=5 -> 25 de cada)', l.length===2 && l.every(x=>x.qtd===25));
  w=mk({corpo:pesoBar(330,380),pre:w=>w.localStorage.setItem('uoAuto.consumo.Stornhad',JSON.stringify({ult:null,taxa:{garlic:10}}))});
  t('acima de 85%: nenhuma compra de reagente', w.__uoAuto._compras({garlic:{qtd:0}}).length===0);
  /* rotação: personagem pesado fica fora da escolha */
  /* tela de personagens: o ciclo de fundo não é o dono (não entra sozinho durante o teste) */
  const telaChars=ww=>{const d=ww.document; d.querySelector('.chrome-portrait-wrap').parentElement.remove(); ww.entrou=[]; d.querySelectorAll('.char-enter').forEach(b=>b.addEventListener('click',()=>ww.entrou.push(b.textContent.split('\n')[0]))); ww.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9}));};
  w=mk({nome:'X',corpo:'<button class="char-enter">Stornhad\nMage\nLevel 80\nEnter</button><button class="char-enter">Elentari\nWarrior\nLevel 77\nEnter</button>',pre:w=>{w.localStorage.setItem('uoAuto.escolher','true');w.localStorage.setItem('uoAuto.ativo','"Elentari"');w.localStorage.setItem('uoAuto.pesado.Stornhad',String(Date.now()));w.localStorage.setItem('uoAuto.zerados',JSON.stringify({Elentari:Date.now()}));telaChars(w);}});
  await w.__uoAuto._entrar(); t('rotação: Stornhad pesado e Elentari (ativa) zerada: não escolhe o Stornhad', JSON.stringify(w.entrou)==='["Elentari"]');
  w=mk({nome:'X',corpo:'<button class="char-enter">Stornhad\nMage\nLevel 80\nEnter</button><button class="char-enter">Elentari\nWarrior\nLevel 77\nEnter</button><button class="char-enter">ZERO\nWarrior\nLevel 40\nEnter</button>',pre:w=>{w.localStorage.setItem('uoAuto.escolher','true');w.localStorage.setItem('uoAuto.ativo','"Elentari"');w.localStorage.setItem('uoAuto.pesado.Stornhad',String(Date.now()));telaChars(w);}});
  w.__uoAuto.set({rotacaoMenorNivel:false}); await w.__uoAuto._entrar(); t('rotação: pula o Stornhad pesado (maior nível) e entra com ZERO', JSON.stringify(w.entrou)==='["ZERO"]');
  /* 2 personagens com outro livre: passa a vez */
  w=mk({corpo:pesoBar(384,380),chars:[{nome:'Stornhad',nivel:80,classe:'mage'},{nome:'Elentari',nivel:77,classe:'warrior'}]});
  r=await w.__uoAuto._pesoGuard(); t('outro personagem livre: passa a vez (escolher=true)', r===true && L(w,'escolher')==='true' && /Stornhad com a mochila pesada \(384\/380\): passo a vez/.test(LOG(w)));
  /* ---------- 3) caçada própria sem XP ---------- */
  const H=(fam,ganho,min,grupo=1,ago=0)=>({nome:'Stornhad',nivel:80,fam,grupo,min,ganho,ts:Date.now()-ago});
  w=mk();
  const ali={fam:'Ratman',card:'ratman',dif:'facil',rec:35};
  t('sem medição: não é inútil', w.__uoAuto._cacaInutil(ali,80)===null);
  w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0,15)]));
  t('última medição 0,0%/h: inútil', /0\.0%\/h/.test(w.__uoAuto._cacaInutil(ali,80)||''));
  w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0.2,15,1,40*60e3),H('Ratman',0.2,15)]));
  t('rec 35 nível 80, 2 últimas a 0,8%/h: inútil', /muito abaixo do nível 80/.test(w.__uoAuto._cacaInutil(ali,80)||''));
  t('mesmas medições com rec 60: não é inútil', w.__uoAuto._cacaInutil({...ali,rec:60},80)===null);
  w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0.2,15,1,40*60e3),H('Ratman',2,15)]));
  t('rec baixo mas última a 8%/h: não é inútil', w.__uoAuto._cacaInutil(ali,80)===null);
  w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0,15,4)]));
  t('medição em grupo de 4 não conta', w.__uoAuto._cacaInutil(ali,80)===null);
  t('caçada fixa nunca é inútil', w.__uoAuto._cacaInutil({...ali,fixa:true},80)===null);
  /* integração: abrirGrupoProprio troca de caçada / não reabre a do piso */
  const BEST=fams=>JSON.stringify({ts:Date.now(),dados:fams});
  const fRat={card:'ratman',criaturas:[{nome:'Ratman',rec:35,dif:'trivial',papel:'comum',xp:400}]}, fEt={card:'ettin',criaturas:[{nome:'Ettin',rec:40,dif:'trivial',papel:'comum',xp:50}]};
  const telaCaca='<div data-hunt-abas="1"><button class="hunt-aba" data-hunt-aba="mobs">Mobs</button><div class="hunt-card" data-monstro="ratman">Ratman</div><div class="hunt-card" data-monstro="ettin">Ettin</div><button class="hunt-nivel" data-nivel="trivial">T</button><button class="hunt-nivel" data-nivel="facil">F</button><button class="hunt-start">Start</button></div>';
  w=mk({corpo:telaCaca,pre:w=>{w.localStorage.setItem('uoAuto.cfg',JSON.stringify({semSolo:[]})); /* v7.7: Stornhad está em semSolo por padrão */ w.localStorage.setItem('uoAuto.bestiario',BEST({Ratman:fRat,Ettin:fEt}));}});
  t('sem histórico: melhorCaca escolhe Ratman (mais XP)', w.__uoAuto._melhorCaca(80)?.fam==='Ratman');
  w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0,15)]));
  r=await w.__uoAuto._abrirProprio(80);
  t('Ratman a 0%/h: evita por 1 h e abre Ettin', r===true && /caçada própria ratman\/\w+ sem XP \(rendeu 0\.0%\/h/.test(LOG(w)) && /abriu grupo público: ettin/.test(LOG(w)) && !/abriu grupo público: ratman/.test(LOG(w)) && !!JSON.parse(L(w,'famFraca.Stornhad')||'{}').Ratman);
  w=mk({corpo:telaCaca,pre:w=>{w.localStorage.setItem('uoAuto.cfg',JSON.stringify({semSolo:[]})); /* v7.7: Stornhad está em semSolo por padrão */ w.localStorage.setItem('uoAuto.bestiario',BEST({Ratman:fRat}));w.localStorage.setItem('uoAuto.xp.hist',JSON.stringify([H('Ratman',0,15)]));}});
  r=await w.__uoAuto._abrirProprio(80);
  t('só sobra a do piso (Ratman, 0%/h): não abre e registra uma vez', r===false && !/abriu grupo público/.test(LOG(w)) && /nenhuma caçada própria que renda XP no nível 80: não reabro ratman/.test(LOG(w)));
  r=await w.__uoAuto._abrirProprio(80); t('segunda vez: sem log repetido', r===false && (LOG(w).match(/nenhuma caçada própria que renda XP/g)||[]).length===1);
  /* ---------- 4) cópia duplicada do script ---------- */
  const comVersao=v=>code.replace(/\|\| '\d+\.\d+';/,"|| '"+v+"';");
  const mkVazio=()=>{const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">80</div>\nStornhad</div></body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
    Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});w.console.log=()=>{};w.console.warn=()=>{};return w;};
  const ativos=w=>(LOG(w).match(/ ativo"/g)||[]).length;
  w=mkVazio(); w.eval(comVersao('7.1')); w.eval(comVersao('7.0'));
  t('nova (7.1) e depois antiga (7.0 com a regra): a antiga não inicia', w.__uoAuto.version==='7.1' && ativos(w)===1 && /outra cópia do script já está ativa \(v 7\.1\): esta cópia \(v 7\.0\) não inicia — remova a duplicada no Tampermonkey/.test(LOG(w)));
  w=mkVazio(); w.eval(comVersao('7.1')); w.eval(comVersao('7.1'));
  t('mesma versão duas vezes: a segunda não inicia', w.__uoAuto.version==='7.1' && ativos(w)===1 && /outra cópia do script já está ativa \(v 7\.1\): esta cópia \(v 7\.1\) não inicia/.test(LOG(w)));
  w=mkVazio(); w.eval(comVersao('7.0')); const velha=w.__uoAuto; w.eval(comVersao('7.1'));
  t('antiga (7.0) e depois nova (7.1): a nova substitui', w.__uoAuto.version==='7.1' && w.__uoAuto!==velha && ativos(w)===2);
  { let rodou=false; const tk=velha.tick; try{ await tk(); rodou=true; }catch{} t('cópia substituída: tick sai sem fazer nada', rodou && !/erro:/.test(LOG(w))); }
  if (codeAntigo) { w=mkVazio(); w.eval(comVersao('7.1')); const nova=w.__uoAuto; w.eval(codeAntigo);
    t('v7.0 real (sem a regra) carregada depois: a 7.1 continua ativa', w.__uoAuto===nova && w.__uoAuto.version==='7.1' && /cópia antiga do script \(v 6\.3\) tentou assumir: mantenho a v 7\.1/.test(LOG(w))); }
  else t('git show da v7.0 indisponível (pulado)', true);
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
