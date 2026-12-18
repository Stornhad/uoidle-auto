// v7.4: equipamento depois da morte (espera a devolução, sem ALERTA nem passar a vez), falta real com reconferência de 10 min, ALERTA no máx. 1x/h por peça e snapshot de diagnóstico
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const ARMA={camada:'1',nome:'Shadow iron broadsword',dur:131,max:296}, PEITO={camada:'13',nome:'Shadow iron platemail tunic',dur:500,max:516};
const OUTRAS=['Dull copper order shield','Ring of the Elements','Orcish Visage','Heart of the Lion','Leggings of Bane'];
const CHEIO=()=>[ARMA,PEITO,...OUTRAS.map((n,i)=>({camada:String([2,9,6,10,4][i]),nome:n,dur:100,max:100}))];
/* boneco simulado: [data-paperdoll-janela] com [data-drop-layer]; o tooltip (.item-tooltip) aparece no mouseover da arte. w.pecas é o que está no corpo. */
const mk=({nome='Elentari',nivel=77,classe='warrior',chars=null,mochila=[],pecas=CHEIO()}={})=>{
  const slots=mochila.map(n=>`<div class="container-slot container-slot-filled"><span class="art-stack" role="img" aria-label="${n}"></span></div>`).join('');
  const dom=new JSDOM(`<body><div><div class="chrome-portrait-wrap">${nivel}</div>\n${nome}</div><div class="gump-frame" data-paperdoll-janela></div>${mochila.length?`<div class="gump-frame inventory-gump">Backpack ${slots}</div>`:''}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  w.console.log=()=>{};w.console.warn=()=>{};w.localStorage.setItem('uoAuto.chars',JSON.stringify(chars||[{nome,nivel,classe}]));
  w.localStorage.setItem('uoAuto.dono',JSON.stringify({id:'outra',t:Date.now()+1e9})); // o ciclo de fundo não age durante o teste
  const st=w.setTimeout;w.setTimeout=(f)=>st(f,0); // esperas instantâneas
  const DTF=w.Intl.DateTimeFormat;w.Intl.DateTimeFormat=function(l,o){const d=new DTF(l,o);if(o&&o.timeZone==='America/Sao_Paulo'&&o.second)return {formatToParts:()=>[{type:'hour',value:'10'},{type:'minute',value:'30'},{type:'second',value:'00'}]};return d;}; // fora da janela do boss
  w.pecas=pecas;const d=w.document;
  w.desenhar=()=>{const p=d.querySelector('[data-paperdoll-janela]');p.innerHTML=['1','2','13','4','6','9','10','22'].map(c=>{const it=w.pecas.find(x=>x.camada===c);return `<div data-drop-layer="${c}">${it?`<img data-tip="${it.nome}\nDurability ${it.dur} / ${it.max}">`:''}</div>`;}).join('');};
  w.desenhar();
  d.addEventListener('mouseover',e=>{const tip=e.target.getAttribute&&e.target.getAttribute('data-tip');if(!tip)return;let t=d.querySelector('.item-tooltip');if(!t){t=d.createElement('div');t.className='item-tooltip';d.body.appendChild(t);}t.textContent=tip;});
  d.addEventListener('mouseout',()=>{d.querySelector('.item-tooltip')?.remove();});
  w.eval(code);return w;};
const L=(w,k)=>w.localStorage.getItem('uoAuto.'+k);const J=(w,k,d=null)=>{try{return JSON.parse(L(w,k))??d}catch{return d}};const S=(w,k,v)=>w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));
const LOG=w=>(J(w,'log',[])||[]).join('\n');const N=(w,re)=>(LOG(w).match(re)||[]).length;
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  /* ---------- 0) versão / regras fixas ---------- */
  t('@version 7.4+ e constante interna igual (v7.5: aceita versões seguintes)', (()=>{const a=(code.match(/\/\/ @version\s+(\d+\.\d+)\n/)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return a&&a===b&&+a>=7.4;})());
  t('cabeçalho de changelog v7.4 (v7.9: no CHANGELOG.md)', /\/\* v7\.4 \(15\/12\): 1\) equipamento depois da morte/.test(code+'\n'+fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8')));
  t('padrões novos: equipAposMorteMin 8 e equipRecheckMin 10', /equipAposMorteMin: 8,/.test(code) && /equipRecheckMin: 10,/.test(code));
  t('nenhum texto "volto em ~2 h" para falta de equipamento', !/sem equipamento: passo a vez a outro personagem \(volto em ~2 h\)/.test(code));
  { const i=code.indexOf('const faltaReal'),j=code.indexOf('const cuidarEquipamento'),trecho=code.slice(i,code.indexOf('/* v5.7: trava simples'));
    t('rotinas novas de equipamento sem compra/venda/descarte', i>0 && j>0 && !/comprar|vender|Sell|Buy|Destroy|Drop|repararTudo/.test(trecho.replace(/Sem compra, venda/,''))); }

  /* ---------- 1) morte recente: sem ALERTA e sem passar a vez ---------- */
  const CH2=[{nome:'Elentari',nivel:77,classe:'warrior'},{nome:'MagoMerDin',nivel:57,classe:'mage'}];
  let w=mk({chars:CH2,pecas:[ARMA]});
  S(w,'t.ultimaMorte.Elentari',Date.now()-27e3); S(w,'mortes.recente',Date.now()-27e3); S(w,'t.equip.Elentari',Date.now()-60e3);
  let r=await w.__uoAuto._cuidarEquip('Elentari');
  t('27 s depois da morte, sem peito: aguardando (sem ALERTA)', r==='aguardando' && N(w,/ALERTA/g)===0);
  t('log "equipamento: aguardando devolução pós-morte (27s desde a morte…)"', /equipamento: aguardando devolução pós-morte \(2[78]s desde a morte/.test(LOG(w)));
  t('não passa a vez nem marca semEquip', !/passo a vez/.test(LOG(w)) && !J(w,'escolher',false) && !(J(w,'semEquip.Elentari',0)>0));
  t('próxima leitura em ~60 s', Math.abs(J(w,'t.equipProx.Elentari')-Date.now()-60e3)<3e3);
  t('não tenta vestir da mochila durante a espera', !/vestir Elentari/.test(LOG(w)));
  r=await w.__uoAuto._cuidarEquip('Elentari'); t('antes dos 60 s: segura a caçada sem reler', r==='aguardando' && N(w,/equip Elentari:/g)===0);
  S(w,'t.equipProx.Elentari',Date.now()-1); r=await w.__uoAuto._cuidarEquip('Elentari');
  t('releitura com a falta ainda dentro da janela: log de espera só uma vez', r==='aguardando' && N(w,/aguardando devolução pós-morte/g)===1 && N(w,/ALERTA/g)===0);
  /* fantasma: mesma espera */
  { const w2=mk({pecas:[]}); w2.document.body.insertAdjacentHTML('beforeend','<div class="gump-frame hunt-death-gump">You are a ghost. Back to town in 60s</div>');
    S(w2,'t.ultimaMorte.Elentari',Date.now()-5e3); const r2=await w2.__uoAuto._verificarEquip();
    t('ainda fantasma: aguardando, sem ler o boneco e sem ALERTA', r2==='aguardando' && /ainda fantasma/.test(LOG(w2)) && N(w2,/ALERTA/g)===0); }
  /* mortes.hist também conta como morte recente */
  { const w3=mk({pecas:[ARMA]}); S(w3,'mortes.hist.Elentari',[{t:Date.now()-90e3,fam:'x'}]);
    t('morte só no histórico (90 s): aguardando', await w3.__uoAuto._verificarEquip()==='aguardando'); }

  /* ---------- 2) peças voltam durante a espera ---------- */
  w.pecas=CHEIO(); w.desenhar(); S(w,'t.equipProx.Elentari',Date.now()-1);
  r=await w.__uoAuto._cuidarEquip('Elentari');
  t('peças voltaram: segue normalmente (null), sem ALERTA nem passar a vez', r===null && N(w,/ALERTA/g)===0 && !/passo a vez/.test(LOG(w)));
  t('log "voltou sozinho depois da morte" e estado limpo', /equipamento de Elentari voltou sozinho depois da morte/.test(LOG(w)) && !J(w,'equipEspera.Elentari',0) && !J(w,'t.equipProx.Elentari',0));
  t('lista boa salva para a v6.9', (J(w,'equipBom.Elentari',[])||[]).length===7);

  /* ---------- 3) falta real depois de N min, reconferência de 10 min ---------- */
  w=mk({chars:CH2,pecas:[ARMA],mochila:['shirt','Leather gloves','Bandage','Ring of the Elements']});
  S(w,'equipBom.Elentari',CHEIO().map(x=>x.nome));
  S(w,'t.ultimaMorte.Elentari',Date.now()-9*60e3); S(w,'mortes.recente',Date.now()-9*60e3); S(w,'t.equip.Elentari',Date.now()-8.9*60e3); S(w,'equipEspera.Elentari',Date.now()-9*60e3); S(w,'t.equipProx.Elentari',Date.now()-1);
  r=await w.__uoAuto._cuidarEquip('Elentari');
  t('9 min depois da morte e ainda faltando: falta real', r==='falta' && /ALERTA: Elentari está sem armadura do peito/.test(LOG(w)));
  t('tenta vestir da mochila (só a peça conhecida que está lá: Ring of the Elements)', /vestir Elentari: /.test(LOG(w)) && /não achei na mochila: .*Shadow iron platemail tunic/.test(LOG(w)));
  t('log "equipamento: ainda faltando (armadura do peito: …) após 0 min; próxima conferência em 10 min"', /equipamento: ainda faltando \(armadura do peito: Shadow iron platemail tunic.*\) após 0 min; próxima conferência em 10 min/.test(LOG(w)));
  t('passa a vez com o texto novo (reconferido em ~10 min)', /Elentari sem equipamento: passo a vez a outro personagem \(pode voltar a ser escolhido e reconferido em ~10 min\)/.test(LOG(w)) && J(w,'escolher')===true);
  t('próxima conferência marcada para 10 min', Math.abs(J(w,'t.equipProx.Elentari')-Date.now()-10*60e3)<5e3);
  t('escolha de personagem: bloqueado por 10 min (não 2 h)', w.__uoAuto._semEquipAtivo('Elentari')===true && (S(w,'semEquip.Elentari',Date.now()-11*60e3), w.__uoAuto._semEquipAtivo('Elentari')===false));
  S(w,'semEquip.Elentari',Date.now());
  r=await w.__uoAuto._cuidarEquip('Elentari'); t('antes dos 10 min: não relê, segura a caçada', r==='falta' && N(w,/equip Elentari:/g)===1);
  /* reconferência 10 min depois: ainda faltando */
  { const ep=J(w,'faltaEp.Elentari'); ep.desde-=10*60e3; S(w,'faltaEp.Elentari',ep); }
  S(w,'t.equipProx.Elentari',Date.now()-1); S(w,'t.vestir.Elentari',Date.now()-10*60e3);
  r=await w.__uoAuto._cuidarEquip('Elentari');
  t('reconferência: ainda faltando após 10 min, tenta vestir de novo', r==='falta' && /ainda faltando \(armadura do peito.*\) após 10 min; próxima conferência em 10 min/.test(LOG(w)) && N(w,/vestir Elentari: \d+ peça/g)===2); // v7.6: conta só o resumo (há também uma linha por peça)

  /* ---------- 4) rate limit do ALERTA (1x/h por personagem e peça) ---------- */
  t('segunda conferência na mesma hora: ALERTA não repete', N(w,/ALERTA: Elentari/g)===1);
  { const al=J(w,'alertaEquip.Elentari'); al['armadura do peito']=Date.now()-61*60e3; S(w,'alertaEquip.Elentari',al); }
  S(w,'t.equipProx.Elentari',Date.now()-1); await w.__uoAuto._cuidarEquip('Elentari');
  t('depois de 1 h: ALERTA de novo', N(w,/ALERTA: Elentari/g)===2);
  /* peça nova (arma) no mesmo episódio: alerta só dela */
  w.pecas=[]; w.desenhar(); S(w,'t.equipProx.Elentari',Date.now()-1); await w.__uoAuto._cuidarEquip('Elentari');
  t('arma some na mesma hora: ALERTA só da arma', /ALERTA: Elentari está sem arma \(confirmado/.test(LOG(w)) && N(w,/ALERTA: Elentari/g)===3);
  /* webhook: as linhas ALERTA seguem para o aviso externo (v7.3) */
  { const w4=mk({pecas:[ARMA]}); w4.fetches=[]; w4.fetch=async(u,o)=>{w4.fetches.push({u,o});return {ok:true,status:204};};
    w4.__uoAuto.set({webhookUrl:'https://discord.com/api/webhooks/1/x'}); S(w4,'t.equip.Elentari',0);
    await w4.__uoAuto._cuidarEquip('Elentari'); await new Promise(r=>setTimeout(r,20));
    t('ALERTA de falta real vai para o webhook', w4.fetches.length===1 && /ALERTA: Elentari está sem armadura do peito/.test(String(w4.fetches[0].o.body.get('content'))));
    S(w4,'t.equipProx.Elentari',Date.now()-1); await w4.__uoAuto._cuidarEquip('Elentari'); await new Promise(r=>setTimeout(r,20));
    t('reconferência na mesma hora: sem novo envio', w4.fetches.length===1); }

  /* ---------- 5) snapshot de diagnóstico ---------- */
  let sn=J(w,'snapEquip.Elentari');
  t('snapshot salvo em uoAuto.snapEquip.Elentari', sn && sn.nome==='Elentari' && /^\d+\.\d+$/.test(sn.versao) && Array.isArray(sn.corpo));
  t('snapshot: corpo, mochila aberta e peças de equipamento da mochila', sn.corpo.some(x=>/Shadow iron broadsword/.test(x)) && sn.mochilaAberta===true && sn.mochilaEquip.includes('Leather gloves') && !sn.mochilaEquip.includes('Bandage'));
  t('snapshot: peças conhecidas em nenhum dos dois', sn.nemCorpoNemMochila.includes('Shadow iron platemail tunic') && sn.nemCorpoNemMochila.includes('Orcish Visage'));
  t('snapshot uma vez por episódio (3 conferências, 1 diagnóstico)', N(w,/diagnóstico equipamento Elentari/g)===1);
  /* novo episódio dentro de 30 min: sem snapshot; depois de 30 min: snapshot */
  w.pecas=CHEIO(); w.desenhar(); S(w,'t.equipProx.Elentari',Date.now()-1); r=await w.__uoAuto._cuidarEquip('Elentari');
  t('peças repostas: episódio encerrado, semEquip limpo', r===null && /equipamento de Elentari completo de novo/.test(LOG(w)) && !J(w,'faltaEp.Elentari') && J(w,'semEquip.Elentari')===0);
  w.pecas=[ARMA]; w.desenhar(); S(w,'t.equip.Elentari',0); S(w,'t.vestir.Elentari',0);
  await w.__uoAuto._cuidarEquip('Elentari');
  t('novo episódio 0 min depois do último snapshot: sem snapshot (limite de 30 min)', N(w,/diagnóstico equipamento Elentari/g)===1);
  S(w,'t.snapEquip.Elentari',Date.now()-31*60e3); S(w,'t.equipProx.Elentari',Date.now()-1); await w.__uoAuto._cuidarEquip('Elentari');
  t('mesmo episódio, limite vencido: tira o snapshot', N(w,/diagnóstico equipamento Elentari/g)===2);
  /* mochila que não abre: registra 'não abriu' */
  { const w5=mk({nome:'MagoMerDin',nivel:57,classe:'mage',pecas:[{camada:'1',nome:'Gnarled staff',dur:20,max:40}]});
    S(w5,'equipBom.MagoMerDin',['Gnarled staff','Tall straw hat','Leather tunic','Leather leggings','Leather gorget','Leather sleeves','Leather gloves']); S(w5,'t.equip.MagoMerDin',0);
    const r5=await w5.__uoAuto._cuidarEquip('MagoMerDin'); const s5=J(w5,'snapEquip.MagoMerDin');
    t('MagoMerDin sem morte: falta real direta (sem espera)', r5==='falta' && !/aguardando devolução/.test(LOG(w5)) && /ALERTA: MagoMerDin está sem armadura do peito/.test(LOG(w5)));
    t('mochila não abriu: snapshot registra (mochilaAberta=false)', s5 && s5.mochilaAberta===false && s5.nemCorpoNemMochila===null && /mochila não abriu/.test(LOG(w5)));
    t('um personagem só: não sai do personagem', !/passo a vez/.test(LOG(w5))); }

  /* ---------- 6) sem morte e equipamento completo: nada muda ---------- */
  { const w6=mk(); S(w6,'t.equip.Elentari',0); const r6=await w6.__uoAuto._cuidarEquip('Elentari');
    t('equipamento completo: ok, sem logs novos de v7.4', r6===null && !/aguardando|ainda faltando|ALERTA|diagnóstico/.test(LOG(w6))); }
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
