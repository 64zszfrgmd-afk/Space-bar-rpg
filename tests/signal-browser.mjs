import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {servePages} from './pages-server.mjs';
const base=process.env.SPACEBAR_SIGNAL_BASE||'/Space-bar-rpg/test/signal-story/',prefix=process.env.SPACEBAR_SIGNAL_SAVE_PREFIX||'spacebar-test-signal-story:',key=prefix+'spacebar-restored-v020';
const host=await servePages({folder:process.env.SPACEBAR_SIGNAL_FOLDER||'signal-dist',base});
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'nebula',visited:['nebula'],inventory:['station-pass'],decisions:['docks:open'],quests:{party:'done',syrup:'new'},met:['borks'],relations:{borks:{points:2,greetDay:0,treatDay:-1,gift:false}},hero:{name:'Гость',species:'ribbon',color:'#ff8844',accessory:'halo',dance:2},worldTime:0};
await mkdir('test-results/signal',{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const browser=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const sentinels=['spacebar-restored-v020','spacebar-test-quest-journal:spacebar-restored-v020','spacebar-test-living-bars:spacebar-restored-v020'];
 await page.addInitScript(({key,fixture,sentinels})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));for(const k of sentinels)localStorage.setItem(k,'UNCHANGED')}} ,{key,fixture,sentinels});
 await page.goto(host.origin+base);
 const start=()=>page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});await start();
 const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());
 const tap=async(id)=>{const button=page.locator(`[data-action="${id}"]`);await button.scrollIntoViewIfNeeded();await button.tap()};
 const journal=async()=>{await page.locator('#menu').tap();await tap('journal')};
 const approach=async(id)=>{await page.locator('#menu').tap();await tap('residents');await tap('approach-'+id);await page.waitForFunction(id=>{const s=window.spaceBar.getSnapshot();return !s.navigation&&s.selectedNpc===id&&s.flow.flow.code==='READY_TO_TALK'},id,{timeout:60000});await page.locator('#interact').tap()};
 await approach('borks');await tap('smalltalk');await tap('chat-listen');assert.equal((await snap()).state.relations.borks.points,3);await tap('chat-back');await tap('smalltalk');assert.equal(await page.locator('[data-action="chat-listen"]').count(),0);await tap('chat-return');
 await tap('signal-open');await tap('signal-start');await page.locator('#dialog-dismiss').tap();
 for(const [venue,npc,clue] of [['rust','koro','sunset'],['plankton','myxa','shell'],['orbit','qbit','letter']]){
  await journal();await tap('journal-filter-active');await tap('journal-travel-signal');await page.waitForFunction(venue=>window.spaceBar.getSnapshot().world.renderedLocation===venue,venue);
  await journal();await tap('journal-approach-signal');await page.waitForFunction(npc=>{const s=window.spaceBar.getSnapshot();return s.selectedNpc===npc&&s.flow.flow.code==='READY_TO_TALK'},npc,{timeout:60000});await page.locator('#interact').tap();
  await tap('signal-inspect-'+clue);await tap('signal-clue-'+clue);await page.locator('#dialog-dismiss').tap();
  assert.ok((await snap()).state.decisions.includes('signal:clue:'+clue));
 }
 await page.reload();await start();await journal();await tap('journal-filter-active');await tap('journal-travel-signal');await page.waitForFunction(()=>window.spaceBar.getSnapshot().world.renderedLocation==='echo');
 await approach('il');await tap('signal-reveal');await page.screenshot({path:`test-results/signal/${name}-choice.png`});await tap('signal-choice-'+(name==='webkit'?'private':'broadcast'));await tap('signal-finish');
 const after=await snap();assert.equal(after.state.credits,603);assert.ok(after.state.decisions.includes('signal:choice:'+(name==='webkit'?'private':'broadcast')));assert.equal(after.state.quests.party,'done');
 await page.reload();await start();await page.setViewportSize({width:320,height:568});await journal();await tap('journal-filter-done');assert.ok(await page.locator('[data-quest-id="signal"]').count());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal((await snap()).state.credits,603);
 for(const k of sentinels)assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),'UNCHANGED');assert.deepEqual(errors,[]);
 console.log('PASS '+name+': conversation memory, all three clues, journal travel, decision, reward once, reload and separate saves');
 }finally{await browser.close()}
}}finally{await host.close()}
