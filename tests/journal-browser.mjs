import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {servePages,pagesBase} from './pages-server.mjs';
const base=process.env.SPACEBAR_JOURNAL_BASE||pagesBase,url=process.env.SPACEBAR_JOURNAL_URL;
const host=url?null:await servePages({folder:process.env.SPACEBAR_JOURNAL_FOLDER,base});
const target=url||host.origin+base,prefix=process.env.SPACEBAR_JOURNAL_SAVE_PREFIX||'',key=prefix+'spacebar-restored-v020';
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'comet',visited:['nebula','comet'],inventory:['station-pass','parcel:parcel'],decisions:['docks:open'],quests:{party:'done',syrup:'new'},jobs:{parcel:{status:'active',progress:0},coil:{status:'ready',progress:1}},hero:{name:'Гость',species:'ribbon',color:'#ff8844',accessory:'halo',dance:2}};
await mkdir('test-results/journal',{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const browser=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
  await page.addInitScript(({key,fixture,prefix})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));if(prefix)localStorage.setItem('spacebar-restored-v020','MAIN-PROGRESS')}},{key,fixture,prefix});
  await page.goto(target);await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});
  const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());const tap=async(id)=>{const button=page.locator(`[data-action="${id}"]`);await button.scrollIntoViewIfNeeded();await button.tap()};
  const menu=async()=>{await page.locator('#menu').tap();await tap('journal')};
  await menu();assert.deepEqual(await page.locator('.journal-card').evaluateAll(rows=>rows.map(r=>r.dataset.questId)),['coil','parcel']);
  assert.ok((await page.locator('[data-quest-id="parcel"]').innerText()).includes('Аори'));
  await page.screenshot({path:`test-results/journal/${name}-active.png`});await tap('journal-filter-available');assert.ok(await page.locator('[data-quest-id="syrup"]').count());assert.equal(await page.locator('[data-quest-id="parcel"]').count(),0);
  await tap('journal-filter-done');assert.deepEqual(await page.locator('.journal-card').evaluateAll(rows=>rows.map(r=>r.dataset.questId)),['story','party']);
  await tap('journal-filter-active');await tap('journal-travel-parcel');await page.waitForFunction(()=>window.spaceBar.getSnapshot().world.renderedLocation==='orbit');
  assert.equal((await snap()).state.credits,543);await menu();await tap('journal-approach-parcel');
  await page.waitForFunction(()=>{const s=window.spaceBar.getSnapshot();return !s.navigation&&s.selectedNpc==='aori'&&s.flow.flow.code==='READY_TO_TALK'},undefined,{timeout:60000});
  assert.match((await snap()).interaction,/Поговорить.*Аори/);assert.equal((await snap()).state.jobs.parcel.status,'active');
  // Save/reload and check that navigation didn't auto-claim a reward or discard the object.
  await page.reload();await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});assert.equal((await snap()).state.venue,'orbit');assert.equal((await snap()).state.credits,543);assert.ok((await snap()).state.inventory.includes('parcel:parcel'));assert.equal((await snap()).state.hero.species,'ribbon');
  for(const [width,height] of [[320,568],[568,320]]){await page.setViewportSize({width,height});await menu();const tabs=await page.locator('.journal-tabs button').evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return{w:r.width,h:r.height,x:r.x,y:r.y}}));assert.equal(tabs.length,3);assert.ok(tabs.every(r=>r.w>=44&&r.h>=44&&r.x>=0&&r.x+r.w<=width+1));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await tap('journal-filter-available');await page.screenshot({path:`test-results/journal/${name}-${width}x${height}.png`});await page.locator('#dialog-dismiss').tap()}
  if(prefix)assert.equal(await page.evaluate(()=>localStorage.getItem('spacebar-restored-v020')),'MAIN-PROGRESS');assert.deepEqual(errors,[]);console.log('PASS '+name+': journal filters, real travel/NPC approach, reload, narrow mobile and isolated save');
  }catch(e){await page.screenshot({path:`test-results/journal/${name}-failure.png`}).catch(()=>{});console.error(name,await page.evaluate(()=>({snapshot:window.spaceBar?.getSnapshot(),dialog:document.querySelector('#dialog-title')?.textContent})).catch(()=>null),errors);throw e}
 }finally{await browser.close()}
}}finally{if(host)await host.close()}
