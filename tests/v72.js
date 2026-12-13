// v7.2: poções do loot desligadas (qualquer 'Take ... potion'); reagentes ficam ligados
const path=require('path');const src=require('fs').readFileSync(path.join(__dirname,'v71.js'),'utf8');
const pre=src.slice(0,src.indexOf('(async()=>'));
eval(pre+`
(async()=>{let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'OK  ':'FALHA ')+n)};
  const itens=[['Bandages',8,true],["Spider's silk",8,true],['Cure potion',9,true],['Greater Heal Potion',2,true],['Black pearl',0.25,true]];
  let w=mk({classe:'mage',nome:'Stornhad',corpo:secao({itens})}); await w.__uoAuto._loot(true);
  const off=t2=>w.document.querySelector('[title="Take '+t2+'"] [role=switch]').getAttribute('aria-checked')==='false';
  t('mago: poções desligadas', off('Cure potion')&&off('Greater Heal Potion'));
  t('mago: Bandages desligada', off('Bandages'));
  t('reagentes continuam ligados', !off("Spider's silk")&&!off('Black pearl'));
  w=mk({classe:'warrior',nome:'Elentari',corpo:secao({itens})}); w.__uoAuto.set({lootPocoes:false}); await w.__uoAuto._loot(true);
  const off2=t2=>w.document.querySelector('[title="Take '+t2+'"] [role=switch]').getAttribute('aria-checked')==='false';
  t('lootPocoes:false mantém poções', !off2('Cure potion'));
  console.log('\\n'+ok+' ok, '+bad+' falhas');process.exit(bad?1:0);})();`);
