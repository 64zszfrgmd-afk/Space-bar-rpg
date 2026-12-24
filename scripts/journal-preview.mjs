import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {baseline,hash,hashes,download,safeName} from './production-pages.mjs';
const previous='test/hero-editor-tabs/published-files.json';
const previousHash='668028f3a6b4f48993f4f766ced0f83f75df03a3aa81962ec1f3ed27e4b017ba';
const preview='test/quest-journal/',folder='journal-pages',manifest=preview+'published-files.json';
const head=()=>process.env.JOURNAL_SOURCE_HEAD||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
async function frozen(){
 const data=await download(baseline.url+previous);assert.equal(hash(data),previousHash,'Editor preview changed; capture a new complete baseline');
 const files=JSON.parse(data).files;assert.equal(Object.keys(files).length,305);for(const [name,digest] of Object.entries(baseline.files))assert.equal(files[name],digest,name);
 return {...files,[previous]:previousHash};
}
async function eachFile(files,fn){const all=Object.entries(files);let i=0;await Promise.all(Array.from({length:8},async()=>{while(i<all.length){const [name,digest]=all[i++];safeName(name);const bytes=await download(baseline.url+name);assert.equal(hash(bytes),digest,name);await fn(name,bytes)}}))}
async function assemble(){
 assert.ok(!existsSync(folder),'Fresh journal preview directory required');const files=await frozen();
 await mkdir(folder,{recursive:true});await eachFile(files,async(name,bytes)=>{const target=resolve(folder,name);await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes)});
 assert.deepEqual(await hashes(folder),files);const target=resolve(folder,preview);await mkdir(target,{recursive:true});await cp('journal-dist',target,{recursive:true});
 const index=resolve(target,'index.html'),html=await readFile(index,'utf8');assert.ok(html.includes('<head>'));
 const bootstrap="try{const key='spacebar-test-quest-journal:spacebar-restored-v020';if(localStorage.getItem(key)===null){for(const source of ['spacebar-test-hero-editor:spacebar-restored-v020','spacebar-test-0213:spacebar-restored-v020']){const raw=localStorage.getItem(source);if(!raw)continue;try{const s=JSON.parse(raw);if(typeof s.credits==='number'&&Number.isFinite(s.credits)&&s.credits>=0){localStorage.setItem(key,raw);break}}catch{}}}}catch{}";
 await writeFile(index,html.replace('<head>','<head><script>'+bootstrap+'</script>'));
 await writeFile(resolve(target,'preview-build.json'),JSON.stringify({version:'0.21.3',feature:'quest-journal',targetRelease:'0.22',sourceHead:head(),base:'/Space-bar-rpg/'+preview,savePrefix:'spacebar-test-quest-journal:',mainCommit:baseline.mainCommit},null,2)+'\n');
 const staged=await hashes(folder);for(const [name,digest] of Object.entries(files))assert.equal(staged[name],digest,name);
 await writeFile(resolve(folder,manifest),JSON.stringify({sourceHead:head(),files:staged},null,2)+'\n');console.log('Prepared separate journal preview; all 306 previous files byte-identical');
}
async function guard(){
 const r=await fetch('https://api.github.com/repos/64zszfrgmd-afk/Space-bar-rpg/branches/main',{headers:process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{},signal:AbortSignal.timeout(25000)});assert.equal(r.status,200);assert.equal((await r.json()).commit.sha,baseline.mainCommit,'Production main changed');
 const b=await fetch('https://api.github.com/repos/64zszfrgmd-afk/Space-bar-rpg/branches/feature%2Fv0.22-quest-log',{headers:process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{},signal:AbortSignal.timeout(25000)});assert.equal(b.status,200);assert.equal((await b.json()).commit.sha,head(),'Newer journal branch commit exists');
 const existing=await fetch(baseline.url+manifest,{signal:AbortSignal.timeout(25000)});assert.equal(existing.status,404,'A journal preview is already published; preserve it and capture a new baseline before another publication');
 const files=await frozen(),staged=await hashes(folder);for(const [name,digest] of Object.entries(files))assert.equal(staged[name],digest,name);
 await eachFile(files,async()=>{});console.log('Publication guard passed; all 306 previously published files still match');
}
async function verify(){const files=await hashes(folder);for(let i=0;i<8;i++){try{await eachFile(files,async()=>{});console.log('Live hashes verified: '+Object.keys(files).length+' files');return}catch(e){if(i===7)throw e;await new Promise(r=>setTimeout(r,5000))}}}
const commands={assemble,guard,verify};assert.ok(Object.hasOwn(commands,process.argv[2]));await commands[process.argv[2]]();
