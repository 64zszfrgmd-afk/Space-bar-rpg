import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {baseline,hash,hashes,download,safeName} from './production-pages.mjs';
const previous='test/galactic-cinema/published-files.json';
const previousHash='745b2bdf896110a57b8bb3863abae24f82d329a0f57588a9248f6d9692ab024a';
const preview='test/living-heroes/',folder='heroes-pages',manifest=preview+'published-files.json';
const head=()=>process.env.HEROES_SOURCE_HEAD||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
async function frozen(){
 const data=await download(baseline.url+previous);assert.equal(hash(data),previousHash,'Galactic preview changed; capture a new complete baseline');
 const files=JSON.parse(data).files;assert.equal(Object.keys(files).length,431);for(const [name,digest] of Object.entries(baseline.files))assert.equal(files[name],digest,name);
 return {...files,[previous]:previousHash};
}
async function eachFile(files,fn){const all=Object.entries(files);let i=0;await Promise.all(Array.from({length:8},async()=>{while(i<all.length){const [name,digest]=all[i++];safeName(name);const bytes=await download(baseline.url+name);assert.equal(hash(bytes),digest,name);await fn(name,bytes)}}))}
async function assemble(){
 assert.ok(!existsSync(folder),'Fresh living-heroes preview directory required');const files=await frozen();
 await mkdir(folder,{recursive:true});await eachFile(files,async(name,bytes)=>{const target=resolve(folder,name);await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes)});
 assert.deepEqual(await hashes(folder),files);const target=resolve(folder,preview);await mkdir(target,{recursive:true});await cp('heroes-dist',target,{recursive:true});
 const index=resolve(target,'index.html'),html=await readFile(index,'utf8');assert.ok(html.includes('<head>'));
 const bootstrap="try{const key='spacebar-test-living-heroes:spacebar-restored-v020';if(localStorage.getItem(key)===null){for(const source of ['spacebar-test-galactic-cinema:spacebar-restored-v020','spacebar-test-immersive-camera:spacebar-restored-v020','spacebar-test-cinematic-bars:spacebar-restored-v020','spacebar-test-signal-story:spacebar-restored-v020','spacebar-test-living-bars:spacebar-restored-v020','spacebar-test-quest-journal:spacebar-restored-v020','spacebar-test-hero-editor:spacebar-restored-v020','spacebar-test-0213:spacebar-restored-v020']){const raw=localStorage.getItem(source);if(!raw)continue;try{const s=JSON.parse(raw);if(typeof s.credits==='number'&&Number.isFinite(s.credits)&&s.credits>=0){localStorage.setItem(key,raw);break}}catch{}}}}catch{}";
 await writeFile(index,html.replace('<head>','<head><script>'+bootstrap+'</script>'));
 await writeFile(resolve(target,'preview-build.json'),JSON.stringify({version:'0.21.3',feature:'living-heroes',targetRelease:'0.28',sourceHead:head(),base:'/Space-bar-rpg/'+preview,savePrefix:'spacebar-test-living-heroes:',mainCommit:baseline.mainCommit},null,2)+'\n');
 if(existsSync('test-results/living-heroes/chromium-report.json')&&existsSync('test-results/living-heroes/webkit-report.json')){
  const report=resolve(target,'heroes-report');await cp('test-results/living-heroes',report,{recursive:true});
  const names=[['human','Путешественник'],['crystal','Кристаллид'],['mycelian','Мицелиец'],['orbion','Орбион'],['ribbon','Лентокрыл']];
  await writeFile(resolve(report,'index.html'),'<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Space Bar RPG 0.28</title><style>body{background:#121b20;color:#ede8d9;font:16px system-ui;padding:18px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}figure{margin:0;background:#222d32;padding:12px;border-radius:12px}img{width:100%;border-radius:8px}a{color:#8de0d7}</style><h1>0.28 · Живые герои</h1><p>Пять моделей в редакторе и в игровом мире. Автоматические снимки смартфонного размера; реальный iPhone отдельно не проверен.</p><a href="../">Открыть игру</a>'+['chromium','webkit'].map(engine=>'<h2>'+engine+'</h2><section>'+names.map(([id,label])=>'<figure><h3>'+label+'</h3><img src="'+engine+'-'+id+'-studio.png" loading="lazy" alt="'+label+' в редакторе"><img src="'+engine+'-'+id+'-world.png" loading="lazy" alt="'+label+' в баре"></figure>').join('')+'</section>').join(''));
 }
 const staged=await hashes(folder);for(const [name,digest] of Object.entries(files))assert.equal(staged[name],digest,name);
 await writeFile(resolve(folder,manifest),JSON.stringify({sourceHead:head(),files:staged},null,2)+'\n');console.log('Prepared separate living-heroes preview; all 432 previous files byte-identical');
}
async function guard(){
 const r=await fetch('https://api.github.com/repos/64zszfrgmd-afk/Space-bar-rpg/branches/main',{headers:process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{},signal:AbortSignal.timeout(25000)});assert.equal(r.status,200);assert.equal((await r.json()).commit.sha,baseline.mainCommit,'Production main changed');
 const b=await fetch('https://api.github.com/repos/64zszfrgmd-afk/Space-bar-rpg/branches/feature%2Fv0.28-living-heroes',{headers:process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{},signal:AbortSignal.timeout(25000)});assert.equal(b.status,200);assert.equal((await b.json()).commit.sha,head(),'Newer living-heroes branch commit exists');
 const existing=await fetch(baseline.url+manifest,{signal:AbortSignal.timeout(25000)});assert.equal(existing.status,404,'A living-heroes preview is already published; preserve it and capture a new baseline before another publication');
 const files=await frozen(),staged=await hashes(folder);for(const [name,digest] of Object.entries(files))assert.equal(staged[name],digest,name);
 await eachFile(files,async()=>{});console.log('Publication guard passed; all 432 previously published files still match');
}
async function verify(){const files=await hashes(folder);for(let i=0;i<8;i++){try{await eachFile(files,async()=>{});console.log('Live hashes verified: '+Object.keys(files).length+' files');return}catch(e){if(i===7)throw e;await new Promise(r=>setTimeout(r,5000))}}}
const commands={assemble,guard,verify};assert.ok(Object.hasOwn(commands,process.argv[2]));await commands[process.argv[2]]();
