import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {servePages} from './pages-server.mjs';
const base='/Space-bar-rpg/test/cinematic-bars/',prefix='spacebar-test-cinematic-bars:',key=prefix+'spacebar-restored-v020';
const host=await servePages({folder:'cinematic-dist',base});
const rooms=[['nebula','station'],['meridian','station'],['rust','ember'],['comet','ember'],['plankton','ocean'],['abyss','ocean'],['orbit','cloud'],['echo','cloud'],['cabin','station']];
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'nebula',visited:['nebula'],inventory:['station-pass'],decisions:['docks:open','signal:started','signal:clue:sunset'],quests:{party:'done',syrup:'new'},hero:{name:'Гость',species:'crystal',color:'#80c5ea',accessory:'none',dance:2},worldTime:0};
await mkdir('test-results/cinematic',{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const b=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 try{
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const sentinels=['spacebar-restored-v020','spacebar-test-living-bars:spacebar-restored-v020','spacebar-test-signal-story:spacebar-restored-v020'];
 await page.addInitScript(({key,fixture,sentinels})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));for(const k of sentinels)localStorage.setItem(k,'UNCHANGED')}},{key,fixture,sentinels});
 await page.goto(host.origin+base);await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});
 const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());const tap=async(id)=>{const button=page.locator(`[data-action="${id}"]`);await button.scrollIntoViewIfNeeded();await button.tap()};
 const report=[],digests=[];
 for(const [id,theme] of rooms){
  if((await snap()).state.venue!==id){await page.locator('#menu').tap();await tap('map');await tap('travel-'+id);await page.waitForFunction(id=>window.spaceBar.getSnapshot().world.renderedLocation===id,id,{timeout:30000})}
  await page.waitForFunction(theme=>{const s=window.spaceBar.getSnapshot();return s.graphics.panorama===theme&&s.graphics.calls>0&&s.graphics.detailMeshes>=7},theme);
  const s=await snap();assert.equal(s.state.credits,543);assert.ok(s.state.decisions.includes('signal:clue:sunset'));
  assert.ok(s.graphics.calls<1200,'draw calls bounded '+JSON.stringify(s.graphics));assert.ok(s.graphics.triangles<600000,'geometry bounded');
  const screenshot=await page.locator('#scene canvas').screenshot({path:`test-results/cinematic/${name}-${id}.png`});digests.push(createHash('sha256').update(screenshot).digest('hex'));report.push({id,...s.graphics});
 }
 assert.equal(new Set(digests).size,9);
 await page.locator('#menu').tap();await tap('settings');await tap('quality-low');assert.equal((await snap()).graphics.quality,'low');assert.ok((await snap()).graphics.pixelRatio<=1);await tap('quality-high');assert.ok((await snap()).graphics.pixelRatio<=2);await page.locator('#dialog-dismiss').tap();
 await page.setViewportSize({width:320,height:568});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:`test-results/cinematic/${name}-compact.png`});
 await page.reload();await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});assert.equal((await snap()).state.credits,543);assert.equal((await snap()).state.hero.species,'crystal');
 for(const k of sentinels)assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),'UNCHANGED');assert.deepEqual(errors,[]);
 await writeFile(`test-results/cinematic/${name}-report.json`,JSON.stringify({report,physicalIPhoneTested:false},null,2));
 console.log('PASS '+name+': nine distinct panoramas, graphics budgets, quality, compact mobile, prior storyline and isolated saves');
 }finally{await b.close()}
}}finally{await host.close()}
