const {JSDOM}=require('jsdom');const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'..','..','uoidle-auto.user.js'),'utf8');
const dom=new JSDOM('<!doctype html><body><div class="chrome-id-boss"></div></body>',{url:'https://uoidle.com/jogar',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window; w.localStorage.setItem('uoAuto.chars',JSON.stringify([{nome:'A',nivel:28,classe:'mage'},{nome:'B',nivel:24,classe:'ranger'},{nome:'C',nivel:1,classe:'warrior'}]));
w.localStorage.setItem('uoAuto.semEquip.A',String(Date.now()));
w.eval(code);
const u=w.__uoAuto; console.log('versao',u.version,Object.keys(u).join(','));
(async()=>{ try{ await u.tick(); console.log('tick ok; boss=',u.bossAlvo()); }catch(e){ console.log('tick erro',e.message);} 
 try{ u.simularMorte('gargoyle'); console.log('morte ok'); }catch(e){ console.log('morte erro',e.message);} 
 console.log(u.logs.slice(-4).map(l=>String(l).slice(0,150)).join('\n'));
 process.exit(0);})();
