// v5.9.18: reentrada no boss depois de morrer, morte no Doom sem pausa, tickets do Dark Father, solo só até fácil, Hasheed fora da rotação
const {JSDOM}=require('jsdom');const fs=require('fs');const code=fs.readFileSync(require('path').join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const mk=(html,ls={},hhmm='12:05')=>{
  const dom=new JSDOM(`<body>${html}</body>`,{url:'https://uoidle.com/jogar',runScripts:'outside-only'});const w=dom.window;
  const [h,m]=hhmm.split(':').map(Number);const fixo=Date.UTC(2026,11,6,h+3,m,10);const D0=w.Date;
  class D extends D0{constructor(...a){super(...(a.length?a:[fixo]))}static now(){return fixo}}w.Date=D;
  Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
  for(const[k,v]of Object.entries(ls))w.localStorage.setItem('uoAuto.'+k,JSON.stringify(v));w.console.log=()=>{};w.eval(code);return w;};
const eu=n=>`<div><div class="chrome-portrait-wrap">54</div>\n${n}</div><span class="chrome-id-energia-tempo">10h 0min</span>`;
const logs=w=>JSON.parse(w.localStorage.getItem('uoAuto.log')||'[]').join('\n');
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  // 1. morreu no boss: fora da arena, botão Entrar de volta -> entra de novo (não declara fim)
  let w=mk(eu('Stornhad')+'<div class="boss-info"></div><button data-boss-entrar>Enter</button>',{},'12:05');
  w.__uoAuto._setNoBoss(true); let r=await w.__uoAuto._cuidarBoss();
  t('v5.9.22: morreu no boss sem confirmar Spirituality: não reentra', r===false && w.__uoAuto._estadoBoss().reentradas===0 && /não entro de novo/.test(logs(w)));
  w=mk(eu('Stornhad')+'<div class="boss-info"></div><button data-boss-entrar>Enter</button>',{cfg:{reentrarSemVirtude:true}},'12:05');
  w.__uoAuto._setNoBoss(true); r=await w.__uoAuto._cuidarBoss();
  t('morte no boss com reentrarSemVirtude: entra de novo', r===true && w.__uoAuto._estadoBoss().reentradas===1 && /entrando de novo/.test(logs(w)));
  // 2. janela de morte aberta (sem Entrar ainda) logo depois de sair da arena: espera, não acaba
  w=mk(eu('Stornhad')+'<div class="boss-info"></div>',{},'12:05'); w.__uoAuto._setNoBoss(true);
  t('janela de morte aberta: segura o boss', (await w.__uoAuto._cuidarBoss())===true);
  // 3. morte para boss do Doom não gera pausa nem conta
  w=mk(eu('Stornhad'),{},'12:05'); w.__uoAuto._morte('Stornhad','Dark Father');
  t('morte no Doom sem pausa', !w.localStorage.getItem('uoAuto.pausa.Stornhad') && /morte no Doom/.test(logs(w)));
  // 4. Dark Father (v8.3: boss das 00:00, não das 16h) às 23:57: só vai quem tem 5/5 tickets
  const chars=[{nome:'Stornhad',nivel:54,classe:'mage'},{nome:'MinamotonoTame',nivel:50,classe:'ranger'},{nome:'Juggernaut',nivel:48,classe:'warrior'}];
  w=mk(eu('Stornhad'),{chars,tickets:{Stornhad:{df:3},MinamotonoTame:{df:5}}},'23:57');
  t('DF (00h): Stornhad 3/5 fica, vai Minamoto 5/5', w.__uoAuto.bossAlvo()==='MinamotonoTame');
  w=mk(eu('Stornhad'),{chars,tickets:{Stornhad:{df:3}}},'23:57');
  t('DF (00h): ninguém com 5/5 = ninguém sai', w.__uoAuto.bossAlvo()==null);
  w=mk(eu('Stornhad'),{chars,tickets:{Stornhad:{df:3},MinamotonoTame:{df:5}}},'15:57');
  t('v8.3: boss das 16h não é o DF: ignora tickets, vai Stornhad (maior nível)', w.__uoAuto.bossAlvo()==='Stornhad');
  w=mk(eu('Stornhad'),{chars,tickets:{Stornhad:{df:3}}},'19:57');
  t('boss comum ignora tickets: vai Stornhad', w.__uoAuto.bossAlvo()==='Stornhad');
  // 5. Hasheed fora da rotação/boss
  const cf=[{nome:'Elentari',nivel:60,classe:'warrior'},{nome:'HahmedHasheed',nivel:70,classe:'ranger'}];
  w=mk(eu('Elentari'),{chars:cf},'19:57');
  t('Hasheed fora do boss mesmo com nível maior', w.__uoAuto.bossAlvo()==='Elentari');
  // 6. solo até fácil
  t('solo só até fácil', JSON.stringify(w.__uoAuto._difsSolo())==='["trivial","facil"]');
  // 7. leitura de tickets
  w=mk(eu('Stornhad')+'<div class="boss-gauntlet-ticket boss-gauntlet-ticket-df" data-boss-df-tickets="4">4/5</div>',{},'10:00'); w.__uoAuto._lerTickets();
  t('lê tickets do Dark Father', JSON.parse(w.localStorage.getItem('uoAuto.tickets')).Stornhad.df===4);
  console.log(`\n${ok} ok, ${bad} falhas`);process.exit(bad?1:0);})();
