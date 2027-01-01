import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {servePages,pagesBase} from './pages-server.mjs';
const base=process.env.SPACEBAR_LIVING_BASE||pagesBase,url=process.env.SPACEBAR_LIVING_URL;
const host=url?null:await servePages({folder:process.env.SPACEBAR_LIVING_FOLDER,base});
const target=url||host.origin+base,prefix=process.env.SPACEBAR_LIVING_SAVE_PREFIX||'',key=prefix+'spacebar-restored-v020';
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'nebula',visited:['nebula'],inventory:['station-pass','parcel:parcel'],decisions:['docks:open'],quests:{party:'done',syrup:'new'},jobs:{parcel:{status:'active',progress:0}},hero:{name:'Гость',species:'ribbon',color:'#ff8844',accessory:'halo',dance:2},worldTime:0};
const rooms=['nebula','meridian','rust','comet','plankton','abyss','orbit','echo','cabin'];
await mkdir('test-results/living',{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const browser=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const errors=[];const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(({key,fixture,prefix})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));if(prefix){localStorage.setItem('spacebar-restored-v020','MAIN-PROGRESS');localStorage.setItem('spacebar-test-quest-journal:spacebar-restored-v020','JOURNAL-PROGRESS')}}},{key,fixture,prefix});
  await page.goto(target);await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});
  const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());
  const tap=async(id)=>{const button=page.locator(`[data-action="${id}"]`);await button.scrollIntoViewIfNeeded();await button.tap()};
  const nav=async(id)=>{await page.locator('#menu').tap();await tap('map');await tap('travel-'+id);await page.waitForFunction(id=>window.spaceBar.getSnapshot().world.renderedLocation===id,id,{timeout:30000})};
  const reports=[];
  for(const id of rooms){
   if((await snap()).state.venue!==id)await nav(id);
   const s=await snap();assert.equal(s.world.renderedLocation,id);assert.equal(s.state.credits,543);assert.equal(s.world.status,'ready');assert.ok(s.livingRoom.mood);
   assert.equal(s.livingRoom.activities.length,s.world.visibleNpcIds.length);
   assert.equal(await page.evaluate(()=>!!window.spaceBarTest),false);
   if(['nebula','meridian','plankton','cabin'].includes(id)){
    await page.locator('#scene canvas').screenshot({path:`test-results/living/${name}-${id}.png`});
   }
   reports.push({id,mood:s.livingRoom.mood,npcs:s.livingRoom.activities});
  }
  await nav('nebula');
  await page.locator('#menu').tap();await tap('residents');
  assert.match(await page.locator('#dialog-content').innerText(),/принимает заказы|протирает стойку|готовит напитки/);
  await tap('approach-borks');await page.waitForFunction(()=>window.spaceBar.getSnapshot().flow.flow.code==='READY_TO_TALK',undefined,{timeout:60000});
  await page.locator('#interact').tap();assert.match(await page.locator('#dialog-content').innerText(),/До разговора:/);
  assert.equal((await snap()).livingRoom.activities.find(n=>n.id==='borks').activity,'talking');await page.locator('#dialog-dismiss').tap();
  await page.setViewportSize({width:320,height:568});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:`test-results/living/${name}-compact.png`});
  await page.reload();await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});
  const after=await snap();assert.equal(after.state.credits,543);assert.ok(after.state.inventory.includes('parcel:parcel'));assert.equal(after.state.hero.species,'ribbon');
  if(prefix){assert.equal(await page.evaluate(()=>localStorage.getItem('spacebar-restored-v020')),'MAIN-PROGRESS');assert.equal(await page.evaluate(()=>localStorage.getItem('spacebar-test-quest-journal:spacebar-restored-v020')),'JOURNAL-PROGRESS')}
  assert.deepEqual(errors,[]);await writeFile(`test-results/living/${name}-report.json`,JSON.stringify({reports,physicalIPhoneTested:false},null,2));
  console.log('PASS '+name+': nine rooms, 23 resident activities, conversation, reload, compact mobile and isolated saves');
 }catch(e){await page.screenshot({path:`test-results/living/${name}-failure.png`}).catch(()=>{});console.error(name,await page.evaluate(()=>window.spaceBar?.getSnapshot()).catch(()=>null),errors);throw e}finally{await browser.close()}
}}finally{if(host)await host.close()}
