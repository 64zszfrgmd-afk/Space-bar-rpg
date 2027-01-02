import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {servePages} from './pages-server.mjs';
const base=process.env.SPACEBAR_GALACTIC_BASE||'/Space-bar-rpg/test/galactic-cinema/',prefix=process.env.SPACEBAR_GALACTIC_SAVE_PREFIX||'spacebar-test-galactic-cinema:',key=prefix+'spacebar-restored-v020';
const host=await servePages({folder:process.env.SPACEBAR_GALACTIC_FOLDER||'galactic-dist',base});
const rooms=[['nebula','station'],['meridian','station'],['rust','ember'],['comet','ember'],['plankton','ocean'],['abyss','ocean'],['orbit','cloud'],['echo','cloud'],['cabin','station']];
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'nebula',visited:['nebula'],inventory:['station-pass'],decisions:['docks:open','signal:started','signal:clue:sunset'],quests:{party:'done',syrup:'new'},hero:{name:'Гость',species:'crystal',color:'#80c5ea',accessory:'none',dance:2},worldTime:0};
await mkdir('test-results/galactic',{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const b=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 try{
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const sentinels=['spacebar-restored-v020','spacebar-test-living-bars:spacebar-restored-v020','spacebar-test-signal-story:spacebar-restored-v020','spacebar-test-cinematic-bars:spacebar-restored-v020','spacebar-test-immersive-camera:spacebar-restored-v020'];
 await page.addInitScript(({key,fixture,sentinels})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));for(const k of sentinels)localStorage.setItem(k,'UNCHANGED')}},{key,fixture,sentinels});
 await page.goto(host.origin+base);await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});
 const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());const tap=async(id)=>{const button=page.locator(`[data-action="${id}"]`);await button.scrollIntoViewIfNeeded();await button.tap()};
 const report=[],digests=[];
 await page.waitForFunction(()=>{const s=window.spaceBar.getSnapshot();return s.graphics.photographicPanorama&&s.graphics.ceilingVisible&&s.graphics.filmMeshes>=5&&!s.world.overview},undefined,{timeout:30000});
 const arrival=await snap();assert.ok(arrival.camera.height<4.4,'camera starts inside the room instead of overhead');
 await page.locator('#scene canvas').screenshot({path:`test-results/galactic/${name}-nebula-interior.png`});
 await page.locator('#menu').tap();await tap('room-overview');
 await page.waitForFunction(()=>{const s=window.spaceBar.getSnapshot();return s.world.overview&&!s.graphics.ceilingVisible});
 const initial=await snap(),cdp=name==='chromium'?await page.context().newCDPSession(page):null;
 // Chromium uses actual multi-touch protocol events. WebKit does not expose
 // multi-touch through Playwright; use synthetic DOM pointer sequences with
 // a capture shim. Mobile WebKit has no mouse wheel so use pinch in all camera modes.
 const pair=async(type,points)=>{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y}))})}else{await page.evaluate(({type,points})=>{const canvas=document.querySelector('#scene canvas');if(type==='touchStart'){const captured=new Set();canvas.setPointerCapture=id=>captured.add(id);canvas.hasPointerCapture=id=>captured.has(id);canvas.releasePointerCapture=id=>captured.delete(id)}for(const [id,x,y] of points)canvas.dispatchEvent(new PointerEvent(type==='touchStart'?'pointerdown':type==='touchMove'?'pointermove':'pointerup',{pointerId:id,pointerType:'touch',clientX:x,clientY:y,button:0,bubbles:true,cancelable:true}));if(type==='touchEnd'){delete canvas.setPointerCapture;delete canvas.hasPointerCapture;delete canvas.releasePointerCapture}}, {type,points})}};
 const near=[[1,135,375],[2,255,375]],far=[[1,75,375],[2,315,375]];
 assert.ok(await page.evaluate(points=>points.every(([,x,y])=>document.elementFromPoint(x,y)?.matches('#scene canvas')),near));
 await pair('touchStart',near);await pair('touchMove',far);
 await page.waitForFunction(()=>window.spaceBar.getSnapshot().camera.zoomTarget>1.8,undefined,{timeout:10000});
 await page.waitForFunction(()=>window.spaceBar.getSnapshot().camera.zoom>1.6,undefined,{timeout:10000});
 const close=await snap();assert.ok(close.camera.fov<initial.camera.fov-10);assert.equal(close.world.overview,true);assert.equal(close.camera.yaw,initial.camera.yaw);
 await page.locator('#scene canvas').screenshot({path:`test-results/galactic/${name}-zoom-near.png`});
 await pair('touchMove',near);await pair('touchEnd',cdp?[]:near);
 await page.waitForFunction(()=>Math.abs(window.spaceBar.getSnapshot().camera.zoom-1)<.06,undefined,{timeout:10000});
 const after=await snap();assert.equal(after.selectedNpc,initial.selectedNpc);assert.equal(after.paused,false);assert.equal(after.navigation,null);assert.deepEqual(after.player,initial.player);
 assert.ok(await page.evaluate(()=>!window.visualViewport||Math.abs(window.visualViewport.scale-1)<.01),'page remains unzoomed');
 if(cdp)await cdp.detach();
 // First-person and third-person zoom. Chromium also exercises native
 // wheel events; WebKit mobile uses the same two-pointer input path.
 const zoomIn=async()=>{if(name==='chromium'){await page.mouse.move(195,375);await page.mouse.wheel(0,-300)}else{await pair('touchStart',near);await pair('touchMove',far);await pair('touchEnd',far)}};
 const zoomOut=async()=>{if(name==='chromium'){await page.mouse.wheel(0,300)}else{await pair('touchStart',far);await pair('touchMove',near);await pair('touchEnd',near)}};

 await page.locator('#camera').tap();assert.equal((await snap()).firstPerson,true);
 await zoomIn();
 await page.waitForFunction(()=>window.spaceBar.getSnapshot().camera.zoom>1.4,undefined,{timeout:10000});
 const fp=await snap();assert.ok(fp.camera.fov<53);assert.equal(fp.firstPerson,true);
 await zoomOut();await page.waitForFunction(()=>Math.abs(window.spaceBar.getSnapshot().camera.zoom-1)<.06,undefined,{timeout:10000});
 await page.locator('#camera').tap();assert.equal((await snap()).firstPerson,false);
 await zoomIn();await page.waitForFunction(()=>window.spaceBar.getSnapshot().camera.zoom>1.4,undefined,{timeout:10000});
 assert.ok((await snap()).camera.fov<60);
 await zoomOut();await page.waitForFunction(()=>Math.abs(window.spaceBar.getSnapshot().camera.zoom-1)<.06,undefined,{timeout:10000});
 await page.locator('#menu').tap();await tap('room-overview');await page.waitForFunction(()=>!window.spaceBar.getSnapshot().graphics.ceilingVisible);
 await page.locator('#scene canvas').screenshot({path:`test-results/galactic/${name}-overview.png`});
 await page.locator('#camera').tap();await page.locator('#camera').tap();

 for(const [id,theme] of rooms){
  if((await snap()).state.venue!==id){await page.locator('#menu').tap();await tap('map');await tap('travel-'+id);await page.waitForFunction(id=>window.spaceBar.getSnapshot().world.renderedLocation===id,id,{timeout:30000})}
  await page.waitForFunction(theme=>{const s=window.spaceBar.getSnapshot();return s.graphics.panorama===theme&&s.graphics.calls>0&&s.graphics.detailMeshes>=7&&s.graphics.immersiveMeshes>=5&&s.graphics.reflections&&s.graphics.photographicPanorama&&s.graphics.filmMeshes>=5&&s.graphics.ceilingVisible&&!s.world.overview},theme);
  const s=await snap();assert.equal(s.state.credits,543);assert.ok(s.state.decisions.includes('signal:clue:sunset'));
  assert.ok(s.graphics.calls<1200,'draw calls bounded '+JSON.stringify(s.graphics));assert.ok(s.graphics.triangles<600000,'geometry bounded');
  assert.ok(s.camera.height<5.2);
  await page.locator('#camera').tap();await page.waitForFunction(()=>{const v=window.spaceBar.getSnapshot();return v.firstPerson&&v.graphics.ceilingVisible&&v.camera.height<3.3});
  const screenshot=await page.locator('#scene canvas').screenshot({path:`test-results/galactic/${name}-${id}.png`});digests.push(createHash('sha256').update(screenshot).digest('hex'));report.push({id,...s.graphics});await page.locator('#camera').tap();assert.equal((await snap()).firstPerson,false);
 }
 assert.equal(new Set(digests).size,9);
 await page.locator('#menu').tap();await tap('settings');await tap('quality-low');assert.equal((await snap()).graphics.quality,'low');assert.ok((await snap()).graphics.pixelRatio<=1);assert.equal((await snap()).graphics.shadows,false);await tap('quality-high');assert.ok((await snap()).graphics.pixelRatio<=2);assert.equal((await snap()).graphics.shadows,true);await page.locator('#dialog-dismiss').tap();
 await page.setViewportSize({width:320,height:568});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:`test-results/galactic/${name}-compact.png`});
 await page.reload();await page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});assert.equal((await snap()).state.credits,543);assert.equal((await snap()).state.hero.species,'crystal');
 for(const k of sentinels)assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),'UNCHANGED');assert.deepEqual(errors,[]);
 await writeFile(`test-results/galactic/${name}-report.json`,JSON.stringify({report,physicalIPhoneTested:false,multitouch:name==='chromium'?'native CDP':'synthetic PointerEvent capture shim',wheel:name==='chromium'?'native':'not supported in mobile WebKit'},null,2));
 console.log('PASS '+name+': pinch in/out, camera modes, nine photographic interiors, graphics budgets, quality and isolated saves');
 }finally{await b.close()}
}}finally{await host.close()}
