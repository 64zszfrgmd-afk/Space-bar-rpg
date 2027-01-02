import * as THREE from 'three';
import type {Venue} from '../game/world-data';
import atlasUrl from '../assets/galactic-vistas.webp?url';
const seedFor=(s:string)=>[...s].reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,12345)>>>0;
export function seededRandom(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
type Profile={background:string;fog:string;sky:string;ground:string;key:string;rim:string;lamp:string;floor:string;panel:string};
const profiles:Record<Venue['theme'],Profile>={
 station:{background:'#0b1020',fog:'#182333',sky:'#b8d1ef',ground:'#442c40',key:'#ffe0b0',rim:'#7d9fdd',lamp:'#ffc785',floor:'#404652',panel:'#424b5b'},
 ember:{background:'#17151c',fog:'#302026',sky:'#e0b9a1',ground:'#594031',key:'#ffd5a0',rim:'#e48376',lamp:'#ffbd7b',floor:'#52433f',panel:'#56433e'},
 ocean:{background:'#071b26',fog:'#123846',sky:'#78c8d8',ground:'#153039',key:'#d8f5f0',rim:'#338ac8',lamp:'#8ff1de',floor:'#304d55',panel:'#265460'},
 cloud:{background:'#151b2e',fog:'#252c47',sky:'#c8c6eb',ground:'#403948',key:'#ffe2b9',rim:'#a7abe9',lamp:'#ffde9b',floor:'#504c5f',panel:'#57556b'},
};
export const cinematicProfile=(venue:Pick<Venue,'theme'>)=>profiles[venue.theme];
const W=1024,H=400;
function gradient(c:CanvasRenderingContext2D,stops:[number,string][]){const g=c.createLinearGradient(0,0,0,H);stops.forEach(([t,s])=>g.addColorStop(t,s));c.fillStyle=g;c.fillRect(0,0,W,H)}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,colour:string){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
const circle=(c:CanvasRenderingContext2D,x:number,y:number,r:number,fill:string|CanvasGradient)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()};
// Hand-painted, seeded, original window scenes. No external textures, network or postprocessing.
export function paintPanorama(c:CanvasRenderingContext2D,venue:Venue){
 const random=seededRandom(seedFor(venue.id)),r=(a:number,b:number)=>a+(b-a)*random();
 if(venue.theme==='station'){
  gradient(c,[[0,'#050b1b'],[.52,'#18213f'],[1,'#070a19']]);
  for(let i=0;i<34;i++)glow(c,r(-100,W+100),r(20,H),r(35,190),i%3===0?'rgba(112,96,173,.14)':'rgba(42,101,154,.12)');
  for(let i=0;i<430;i++){const x=r(0,W),y=r(0,H),size=r(.35,1.4);c.fillStyle=i%6===0?'#ecd5b5':i%5===0?'#9ac5ec':'#e7ecfb';c.globalAlpha=r(.25,.85);c.fillRect(x,y,size,size)}c.globalAlpha=1;
  const x=venue.id==='meridian'?690:627,y=174,rad=114;
  glow(c,x,y,rad*1.95,'rgba(133,159,233,.28)');
  c.save();c.translate(x,y);c.rotate(-.28);c.strokeStyle='#a6a0c18c';c.lineWidth=27;c.beginPath();c.ellipse(0,0,198,39,0,Math.PI,Math.PI*2);c.stroke();c.strokeStyle='#e5d6bc88';c.lineWidth=3;c.beginPath();c.ellipse(0,0,215,46,0,Math.PI,Math.PI*2);c.stroke();c.restore();
  const planet=c.createLinearGradient(x-rad,y-rad,x+rad,y+rad);planet.addColorStop(0,'#ece0bc');planet.addColorStop(.4,'#a685a5');planet.addColorStop(.7,'#43405e');planet.addColorStop(1,'#131a30');circle(c,x,y,rad,planet);
  c.save();c.beginPath();c.arc(x,y,rad,0,Math.PI*2);c.clip();
  for(let i=0;i<15;i++){c.strokeStyle=i%3?'rgba(241,206,189,.12)':'rgba(44,31,74,.23)';c.lineWidth=r(3,12);c.beginPath();c.ellipse(x-18,y-95+i*15,rad*1.25,8, -.29,0,Math.PI*2);c.stroke()}c.restore();
  c.save();c.translate(x,y);c.rotate(-.28);for(let i=0;i<7;i++){c.strokeStyle=i%2?'#b9a6aa99':'#e1c7a86f';c.lineWidth=2+i*.65;c.beginPath();c.ellipse(0,0,177+i*6,35+i*2,0,0,Math.PI);c.stroke()}c.restore();
 }else if(venue.theme==='ember'){
  gradient(c,[[0,'#221d37'],[.43,'#805350'],[.76,'#d1a06c'],[1,'#463033']]);const sunX=venue.id==='comet'?740:610;
  glow(c,sunX,147,154,'rgba(255,193,116,.65)');circle(c,sunX,147,69,'#ffe2aa');
  for(let layer=0;layer<7;layer++){c.beginPath();c.moveTo(0,H);const base=223+layer*21;for(let x=0;x<=W+10;x+=12){const y=base+Math.sin(x*.011+layer*1.7)*r(9,15)+Math.cos(x*.021+layer)*9;c.lineTo(x,y)}c.lineTo(W,H);c.closePath();c.fillStyle=['#98635c','#a96f5a','#89554d','#734640','#633b39','#4c3033','#32252f'][layer];c.fill()}
  for(let i=0;i<100;i++){c.strokeStyle='rgba(239,181,113,.09)';let y=r(275,399),x=r(0,W);c.beginPath();c.moveTo(x,y);c.lineTo(x+r(8,90),y-r(0,3));c.stroke()}
 }else if(venue.theme==='ocean'){
  gradient(c,[[0,'#247b90'],[.25,'#135268'],[.64,'#092f49'],[1,'#071b30']]);
  for(let i=0;i<11;i++){c.beginPath();let x=r(-100,W),width=r(25,95);c.moveTo(x,0);c.lineTo(x+width,0);c.lineTo(x+220+width,H);c.lineTo(x+160,H);c.closePath();c.fillStyle='rgba(139,238,222,.032)';c.fill()}
  for(let i=0;i<140;i++){c.globalAlpha=r(.03,.3);circle(c,r(0,W),r(10,H),r(.6,2.4),'#a2eadd')}c.globalAlpha=1;
  for(let i=0;i<28;i++){const x=r(0,W),y=r(70,220),s=r(5,14);c.save();c.translate(x,y);c.fillStyle='#122e43ba';c.beginPath();c.ellipse(0,0,s,s*.36,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(-s*.7,0);c.lineTo(-s*1.65,-s*.6);c.lineTo(-s*1.65,s*.6);c.fill();c.restore()}
  for(let i=0;i<36;i++){const x=r(0,W),base=r(346,420),len=r(25,110);c.strokeStyle=i%3?'#315c70':'#507f86';c.lineWidth=r(1.8,5);c.beginPath();c.moveTo(x,base);c.quadraticCurveTo(x+r(-50,50),base-len*.7,x+r(-25,25),base-len);c.stroke();if(i%3===0)glow(c,x,base-len,17,'rgba(77,220,211,.17)')}
 }else{
  gradient(c,[[0,'#303858'],[.53,'#8c92b7'],[.79,'#dfc9bf'],[1,'#596079']]);glow(c,venue.id==='echo'?810:550,125,190,'rgba(255,222,166,.48)');
  for(let layer=0;layer<3;layer++)for(let i=0;i<19;i++){const x=i*64+r(-25,25),y=210+layer*62+r(-24,34);c.save();c.translate(x,y);c.scale(1,.44);glow(c,0,0,r(80,180),layer===0?'rgba(202,206,230,.72)':layer===1?'rgba(225,210,208,.68)':'rgba(150,161,194,.65)');c.restore()}
  for(let i=0;i<3;i++){const x=190+i*290,y=171+(i%2)*47,w=48+i*9;c.fillStyle='#7b8896';c.beginPath();c.ellipse(x,y,w,9,0,0,Math.PI*2);c.fill();c.fillStyle='#4c5268';c.beginPath();c.moveTo(x-w,y);c.lineTo(x-10,y+54);c.lineTo(x+w*.7,y+12);c.lineTo(x+w,y);c.fill();glow(c,x,y-5,35,'rgba(240,215,154,.13)')}
 }
 // Subtle glass edge shading (a single texture, not extra translucent panes).
 const edge=c.createLinearGradient(0,0,0,H);edge.addColorStop(0,'#07132365');edge.addColorStop(.16,'#07132300');edge.addColorStop(.84,'#07132300');edge.addColorStop(1,'#07132385');c.fillStyle=edge;c.fillRect(0,0,W,H);
}
let photoAtlas:Promise<HTMLImageElement>|null=null;
function loadPhotoAtlas(){
 if(!photoAtlas)photoAtlas=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Не удалось открыть панораму'));img.src=atlasUrl});
 return photoAtlas;
}
// The same 3D window remains interactive and depth-correct. Sample the
// interior of the generated panorama quadrants, not their baked frames.
const crops:Record<Venue['theme'],[number,number,number,number]>={station:[68,88,680,270],ember:[832,109,680,270],ocean:[55,607,680,270],cloud:[851,616,680,270]};
export function createPanorama(venue:Venue,x:number,width:number){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d')!;paintPanorama(ctx,venue);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,3.7),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}));
 mesh.position.set(x,3.3,-9.12);mesh.name='cinematic-panorama';mesh.userData.theme=venue.theme;mesh.userData.photographic=false;
 let disposed=false;tex.addEventListener('dispose',()=>{disposed=true});
 void loadPhotoAtlas().then(img=>{if(disposed)return;const [sx,sy,sw,sh]=crops[venue.theme];ctx.drawImage(img,sx,sy,sw,sh,0,0,W,H);tex.needsUpdate=true;mesh.userData.photographic=true}).catch(()=>{/* Procedural fallback remains valid offline. */});
 return mesh;
}
// Fake ambient occlusion/light pools avoid shadow-map render passes on mobile.
export function cinematicDetails(room:THREE.Group,venue:Venue){
 const group=new THREE.Group();group.name='cinematic-details';const p=cinematicProfile(venue);room.add(group);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!,g=ctx.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(.55,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);const texture=new THREE.CanvasTexture(canvas);
 const pool=new THREE.MeshBasicMaterial({color:p.lamp,map:texture,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const shadow=new THREE.MeshBasicMaterial({color:'#000000',map:texture,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const decal=(x:number,z:number,w:number,d:number,mat:THREE.Material,y:number)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);group.add(m)};
 for(const [x,z,w,d] of venue.kind==='cabin'?[[5.5,3.4,4.4,4.8],[-6,-2,4,2.2]]:venue.kind==='club'?[[8.5,-3,2.7,7.3],[-6,3.5,3,3],[6,5,3,3]]:venue.id==='nebula'?[[-5.2,-5.4,10,3],[-6,3.5,3,3],[6,-3,3,3],[7,5,3,3]]:[[-6,-6.2,8.3,3.2],[-6,3.5,3,3],[6,5,3,3]])decal(x,z,w,d,shadow,.009);
 for(const [x,z] of [[-7,-1],[6,2]])decal(x,z,7,6,pool,.017);
 // Recessed panel finish and a narrow rim on the architectural wall, outside navigation.
 const metal=new THREE.MeshStandardMaterial({color:p.panel,roughness:.49,metalness:.45}),trim=new THREE.MeshStandardMaterial({color:'#8c96a1',roughness:.24,metalness:.65}),lamp=new THREE.MeshStandardMaterial({color:p.lamp,emissive:p.lamp,emissiveIntensity:1.7,roughness:.35});
 const batches=new Map<THREE.Material,THREE.Matrix4[]>(),dummy=new THREE.Object3D();
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();if(!batches.has(m))batches.set(m,[]);batches.get(m)!.push(dummy.matrix.clone())};
 for(const side of [-1,1])for(const z of [-6,-2,2,6]){box(side*10.79,2.5,z,.07,1.4,2.25,metal);box(side*10.73,3.18,z,.025,.035,2.05,trim);box(side*10.70,3.95,z,.035,.07,1.35,lamp)}
 for(const [material,matrices] of batches){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}
 return group;
}
