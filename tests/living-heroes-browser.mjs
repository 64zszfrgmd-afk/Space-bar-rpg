import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {servePages} from './pages-server.mjs';
const base='/Space-bar-rpg/test/living-heroes/',prefix='spacebar-test-living-heroes:',key=prefix+'spacebar-restored-v020';
const host=await servePages({folder:'heroes-dist',base}),out='test-results/living-heroes';
const ids=['human','crystal','mycelian','orbion','ribbon'];
const signatures=['0267ad61','c3f5a8fc','0a4fd626','8c9bb986','cbe51919'];
const fixture={schema:2,version:'0.21.3',credits:543,story:6,travelUnlocked:true,venue:'nebula',visited:['nebula'],inventory:['station-pass'],decisions:['docks:open','signal:started','signal:clue:sunset'],quests:{party:'done',syrup:'new'},hero:{name:'Гость',species:'crystal',color:'#80c5ea',accessory:'none',dance:2},worldTime:0};
await mkdir(out,{recursive:true});
try{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(!(process.env.SPACEBAR_BROWSERS||'chromium,webkit').split(',').includes(name))continue;
 const browser=await engine.launch({headless:true,...(name==='chromium'?{...(existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[],heroes=[];page.on('pageerror',e=>errors.push(e.message));
  const sentinels=['spacebar-restored-v020','spacebar-test-galactic-cinema:spacebar-restored-v020','spacebar-test-immersive-camera:spacebar-restored-v020'];
  await page.addInitScript(({key,fixture,sentinels})=>{if(!localStorage.getItem(key)){for(const k of sentinels)localStorage.setItem(k,'UNCHANGED');localStorage.setItem(key,JSON.stringify(fixture))}},{key,fixture,sentinels});
  await page.goto(host.origin+base);const ready=()=>page.locator('#startup[hidden]').waitFor({state:'attached',timeout:30000});await ready();
  const snap=()=>page.evaluate(()=>window.spaceBar.getSnapshot());
  const tap=async id=>{const b=page.locator(id.startsWith('#')?id:'[data-action="'+id+'"]');await b.scrollIntoViewIfNeeded();await b.tap()};
  const editor=async()=>{await tap('#menu');await tap('appearance')};
  assert.equal((await snap()).avatar.renderedSpecies,'crystal');
  for(const [i,id] of ids.entries()){
   await editor();await tap('species-'+id);
   const s=await snap();assert.equal(s.avatar.renderedSpecies,id);assert.equal(s.avatar.avatarBuildStatus,'ready');assert.equal(s.heroModel.signature,signatures[i]);assert.equal(s.heroModel.modelCount,1);
   assert.ok(s.avatar.avatarFrame.pixels>300,'real main-scene avatar visible');assert.ok(s.heroModel.triangles<40000);assert.equal(s.state.credits,543);
   const preview=page.locator('#hero-preview'),meta=await preview.evaluate(c=>({id:c.dataset.species,signature:c.dataset.geometry,pixels:Number(c.dataset.pixels),width:c.width}));
   assert.equal(meta.id,id);assert.equal(meta.signature,signatures[i]);assert.ok(meta.pixels>3000);assert.equal(meta.width,448);
   const screenshot=await preview.screenshot({path:out+'/'+name+'-'+id+'-studio.png'});
   await tap('#dialog-dismiss');
   assert.ok((await snap()).heroModel.visible);
   await page.locator('#scene canvas').screenshot({path:out+'/'+name+'-'+id+'-world.png'});
   const before=await snap();await page.keyboard.down('d');
   try{await page.waitForFunction(x=>Math.abs(window.spaceBar.getSnapshot().player.x-x)>.10,before.player.x,{timeout:8000});
    await page.waitForFunction(rot=>Math.abs(window.spaceBar.getSnapshot().heroModel.pose['leg-left'].rotation[0]-rot)>.09,before.heroModel.pose['leg-left'].rotation[0],{timeout:8000});
    const moving=await snap();if(i<3)assert.notDeepEqual(moving.heroModel.jointPose,before.heroModel.jointPose);
   }finally{await page.keyboard.up('d')}
   // Return to a known safe position and check the new body after actual scene travel.
   await tap('#menu');await tap('map');await tap('travel-rust');await page.waitForFunction(()=>window.spaceBar.getSnapshot().world.renderedLocation==='rust');await tap('#menu');await tap('map');await tap('travel-nebula');await page.waitForFunction(()=>window.spaceBar.getSnapshot().world.renderedLocation==='nebula');
   assert.equal((await snap()).heroModel.signature,signatures[i]);assert.equal((await snap()).state.hero.species,id);
   heroes.push({species:id,geometry:s.heroModel.signature,previewPixels:meta.pixels,screenshotHash:createHash('sha256').update(screenshot).digest('hex')});
  }
  assert.equal(new Set(heroes.map(h=>h.screenshotHash)).size,5);await page.reload();await ready();
  assert.equal((await snap()).state.hero.species,'ribbon');assert.equal((await snap()).state.credits,543);assert.ok((await snap()).state.decisions.includes('signal:clue:sunset'));
  for(const k of sentinels)assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),'UNCHANGED');
  assert.deepEqual(errors,[]);await writeFile(out+'/'+name+'-report.json',JSON.stringify({heroes,physicalIPhoneTested:false},null,2));
  console.log('PASS '+name+': five actual playable hero models, editor studio, walk, travel, saved progress');
 }finally{await browser.close()}
}}finally{await host.close()}
