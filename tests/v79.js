// v7.9: limpeza sem mudança de comportamento — versão 7.9, API window.__uoAuto com as mesmas chaves da v7.8, bloco ==UserScript== válido, CHANGELOG.md
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','uoidle-auto.user.js'),'utf8');
const chg=fs.readFileSync(path.join(__dirname,'..','CHANGELOG.md'),'utf8');
const API78=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v78.json'),'utf8')); // capturada da v7.8 (Object.keys(window.__uoAuto))
let ok=0,f=0;const t=(n,c)=>{if(c){ok++;console.log('OK  '+n);}else{f++;console.log('FAIL '+n);}};
/* 1) versão */
t('@version 7.9+ (v8.0: aceita versões seguintes)', (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1];return !!a&&+a>=7.9;})());
t("constante interna igual à @version (v8.0: aceita versões seguintes)", (()=>{const a=(code.match(/^\/\/ @version\s+(\d+\.\d+)$/m)||[])[1],b=(code.match(/GM_info\?\.script\?\.version\) \|\| '(\d+\.\d+)';/)||[])[1];return !!a&&a===b;})());
/* 2) bloco ==UserScript== */
const m=code.match(/^\/\/ ==UserScript==\n([\s\S]*?)\n\/\/ ==\/UserScript==\n/);
t('bloco ==UserScript== no início do arquivo', !!m && code.startsWith('// ==UserScript=='));
const meta={};if(m)for(const l of m[1].split('\n')){const x=l.match(/^\/\/ @(\S+)\s+(.*)$/);t('linha de metadado válida: '+l.slice(0,40),!!x);if(x)(meta[x[1]]=meta[x[1]]||[]).push(x[2].trim());}
t('@name, @namespace, @version, @description, @match, @run-at, @grant presentes', ['name','namespace','version','description','match','run-at','grant'].every(k=>meta[k]&&meta[k][0]));
t('@match do jogo e @grant none (inalterados)', meta.match&&meta.match[0]==='https://uoidle.com/jogar*' && meta.grant&&meta.grant[0]==='none' && meta['run-at'][0]==='document-idle');
t('sem @updateURL/@downloadURL', !meta.updateURL && !meta.downloadURL);
/* 3) API igual à da v7.8 */
const dom=new JSDOM('<body></body>',{url:'https://uoidle.com/jogar',runScripts:'outside-only',virtualConsole:new VirtualConsole()});
dom.window.console.log=()=>{};dom.window.console.warn=()=>{};dom.window.eval(code);
const u=dom.window.__uoAuto, keys=Object.keys(u).sort();
t('__uoAuto.version 7.9+ (v8.0: aceita versões seguintes)', +u.version>=7.9);
const falta=API78.filter(k=>!keys.includes(k)), novas=keys.filter(k=>!API78.includes(k));
t('API expõe todas as '+API78.length+' chaves da v7.8'+(falta.length?' (faltam: '+falta.join(', ')+')':''), falta.length===0);
const API81=JSON.parse(fs.readFileSync(path.join(__dirname,'api-v81.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v82.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v83.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v84.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v85.json'),'utf8'))).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v86.json'),'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname,'api-v90.json'),'utf8')))); /* v8.4: ou tests/api-v84.json */ /* v8.3: ou tests/api-v83.json */ // v8.1: a spec permite ADICIONAR chaves; as novas têm de estar em tests/api-v81.json (v8.2: ou tests/api-v82.json)
t('API sem chaves novas fora de tests/api-v81.json/api-v82.json/api-v83.json (v8.1+)'+(novas.filter(k=>!API81.includes(k)).length?' ('+novas.filter(k=>!API81.includes(k)).join(', ')+')':''), novas.every(k=>API81.includes(k)));
t('funções do console continuam funções', ['set','pausar','retomar','resumo','resumoHoras','testarWebhook','tick','simularMorte','lerMortes','lerEquipamento','start','stop','trocar','_melhorCaca'].every(k=>typeof u[k]==='function'));
try{u.stop();}catch{}
/* 4) cabeçalho curto e CHANGELOG */
t('cabeçalho: link para o CHANGELOG.md e 3 metas', /CHANGELOG\.md/.test(code.slice(0,4000)) && /Metas: 1\)[\s\S]*2\)[\s\S]*3\)/.test(code.slice(0,4000)));
t('histórico longo saiu do script', !/\/\* v7\.[1-8](?: \(\d+\/12\))?: /.test(code.slice(0,6000)));
t('CHANGELOG com v7.9…v7.1 em ordem (v8.0: versões novas antes)', (()=>{const v=[...chg.matchAll(/^## (v[\d.]+)/gm)].map(x=>x[1]);return v.join(',').endsWith('v7.9,v7.8,v7.7,v7.6,v7.5,v7.4,v7.3,v7.1') && v.every((x,i)=>i===0||+v[i-1].slice(1)>+x.slice(1));})());
t('regras fixas no cabeçalho', /nunca vende, joga fora ou destrói itens; sem banco automático; nunca distribui pontos/.test(code));
console.log(`${ok} ok, ${f} falhas`);process.exit(f?1:0);
