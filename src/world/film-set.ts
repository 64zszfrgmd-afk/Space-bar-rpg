import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Venue} from '../game/world-data';
import {seededRandom} from './cinematic';

const palettes={
 station:{wall:'#5a5c56',metal:'#354044',trim:'#a19579',wood:'#4f291b',fabric:'#4d302c',light:'#ffd6a0',floor:'#383c3e'},
 ember:{wall:'#776352',metal:'#443a33',trim:'#b68a5b',wood:'#583323',fabric:'#593a32',light:'#ffbd84',floor:'#443932'},
 ocean:{wall:'#436069',metal:'#253e47',trim:'#8caca7',wood:'#304d50',fabric:'#294750',light:'#a8e9db',floor:'#203c45'},
 cloud:{wall:'#858078',metal:'#535661',trim:'#bfb29b',wood:'#715439',fabric:'#4e4a58',light:'#ffe8bc',floor:'#47484c'},
};
export const filmPalette=(venue:Pick<Venue,'theme'>)=>palettes[venue.theme];
type Surface='metal'|'wood'|'fabric'|'ceramic';
/** Seamless original grain with deterministic, non-uniform detail at close distance. */
export function materialGrain(mode:Surface,x:number,y:number,random:number){
 const wave=Math.sin(x*.13+Math.sin(y*.033)*2.2+Math.sin(y*.12)*.35);
 switch(mode){
  case 'wood':return 169+wave*24+Math.sin(x*.41+Math.sin(y*.04))*11+random*12;
  case 'metal':return 186+Math.sin(y*.91)*4+Math.sin(y*.061)*6+random*11;
  case 'fabric':return 166+Math.sin(x*1.6)*Math.sin(y*1.6)*18+random*15;
  default:return 190+Math.sin(x*.09)*Math.cos(y*.11)*4+random*11;
 }
}
function grainTexture(mode:Surface){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!,data=c.createImageData(256,256),random=seededRandom(837+mode.length*17);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,g=materialGrain(mode,x,y,random()-.5);data.data[i]=data.data[i+1]=data.data[i+2]=g;data.data[i+3]=255}
 c.putImageData(data,0,0);const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function makeMat(color:string,roughness:number,metalness:number,map?:THREE.Texture,bump=.015){
 return new THREE.MeshStandardMaterial({color,roughness,metalness,...(map?{map,bumpMap:map,bumpScale:bump}:{})});
}
/** Real-world proportions, assembled hardware and a removable ceiling.
 *  All new solids sit on existing furniture, a wall or above head height. */
export function buildFilmSet(room:THREE.Group,venue:Venue){
 const p=filmPalette(venue),set=new THREE.Group(),overhead=new THREE.Group();set.name='film-set';overhead.name='film-ceiling';set.add(overhead);room.add(set);
 const steel=makeMat(p.metal,.44,.67,grainTexture('metal')),wall=makeMat(p.wall,.72,.24,grainTexture('ceramic')),
 brass=makeMat(p.trim,.31,.69),wood=makeMat(p.wood,.52,.05,grainTexture('wood'),.02),
 leather=makeMat(p.fabric,.83,.04,grainTexture('fabric'),.016),black=makeMat('#202529',.82,.16),rubber=makeMat('#252322',.96,0);
 const light=new THREE.MeshStandardMaterial({color:p.light,emissive:p.light,emissiveIntensity:2.2,roughness:.35});
 const accent=new THREE.MeshStandardMaterial({color:venue.accent,emissive:venue.accent,emissiveIntensity:.62,roughness:.3,metalness:.3});
 // Transform primitive furniture into rounded upholstered and machined pieces.
 for(const object of [...room.children]){
  if(!(object instanceof THREE.Mesh)||object.material instanceof Array||!(object.material instanceof THREE.MeshStandardMaterial))continue;
  const {x,y,z}=object.position,g=object.geometry;
  if(g instanceof THREE.BoxGeometry){
   const {width:w,height:h,depth:d}=g.parameters;
   const wallPanel=h>5.5&&(w>20||d>17);
   const counter=venue.kind!=='cabin'&&(venue.kind==='club'?x>7&&z<0&&Math.abs(z+3)<.4:x< -3&&z< -4.7&&Math.abs(x-(venue.id==='nebula'?-5.2:-6))<.4);
   const sofa=z>6.7&&y<1.2&&w<4.1&&d<1.6&&w>.12&&d>.12&&h>.12;
   if(wallPanel){object.material=wall;continue}
   if(counter&&w>1.2&&d>1.1&&h>.12){object.castShadow=true;object.receiveShadow=true;object.material=y>1.2?wood:steel;object.geometry=new RoundedBoxGeometry(w,h,d,2,Math.min(.10,w*.2,h*.27,d*.2));g.dispose();continue}
   if(sofa){object.castShadow=true;object.receiveShadow=true;object.material=leather;object.geometry=new RoundedBoxGeometry(w,h,d,3,Math.min(.12,w*.28,h*.32,d*.28));g.dispose();continue}
   if(venue.kind==='cabin'&&x>3&&z>1&&h>.1&&d>.15&&y<1.2){object.material=y<.5?steel:leather;object.geometry=new RoundedBoxGeometry(w,h,d,2,Math.min(.12,w*.2,h*.3,d*.2));g.dispose()}
  }else if(g instanceof THREE.CylinderGeometry){
   const {radiusTop,height}=g.parameters;
   if(radiusTop>.75&&height<.25&&y>.9){object.castShadow=true;object.receiveShadow=true;object.material=wood;}
   else if(radiusTop>.25&&radiusTop<.46&&height<.25&&y>.6&&y<1)object.material=leather;
   else if(radiusTop<.21&&height>.55&&y<.65)object.material=steel;
  }
 }
 const floor=room.getObjectByName('textured-floor') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>|undefined;
 if(floor){floor.receiveShadow=true;floor.material.color.set(p.floor);floor.material.roughness=.66;floor.material.metalness=.2}
 // Keep tiny geometric detail cheap by batching repeated parts, with ceiling
 // in its own group so the explicit room overview is never obscured.
 const batches=new Map<THREE.Group,Map<THREE.BufferGeometry,Map<THREE.Material,THREE.Matrix4[]>>>(),dummy=new THREE.Object3D();
 const cube=new THREE.BoxGeometry(1,1,1),rounded=new RoundedBoxGeometry(1,1,1,2,.075),cylinder=new THREE.CylinderGeometry(1,1,1,20),sphere=new THREE.SphereGeometry(1,16,10),ring=new THREE.TorusGeometry(1,.065,8,32);
 const add=(parent:THREE.Group,geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
  if(!batches.has(parent))batches.set(parent,new Map());const geometries=batches.get(parent)!;if(!geometries.has(geo))geometries.set(geo,new Map());const mats=geometries.get(geo)!;if(!mats.has(m))mats.set(m,[]);mats.get(m)!.push(dummy.matrix.clone());
 };
 const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,parent=set)=>add(parent,rounded,m,x,y,z,w,h,d);
 const cyl=(m:THREE.Material,x:number,y:number,z:number,r:number,h:number,parent=set,rx=0,rz=0)=>add(parent,cylinder,m,x,y,z,r,h,r,rx,0,rz);
 // Deep bulkhead frames and three-dimensional window shutters.
 const wx=venue.id==='nebula'?4:3.6,ww=venue.id==='nebula'?9:10;
 for(const x of [wx-ww/2-.06,wx+ww/2+.06]){box(steel,x,3.3,-8.8,.29,4.15,.42);box(brass,x,3.3,-8.54,.08,3.7,.10)}
 for(const y of [1.25,5.33]){box(steel,wx,y,-8.79,ww+.5,.24,.5);box(brass,wx,y,-8.48,ww+.24,.055,.10)}
 box(black,wx,1.05,-8.9,ww+.25,.22,.35);
 for(let i=0;i<7;i++)box(accent,wx-ww/2+.5+i*(ww-1)/6,1.04,-8.69,.24,.055,.05);
 for(const side of [-1,1]){
  for(const z of [-7.8,-3.9,0,3.9,7.8]){
   box(steel,side*10.67,2.93,z,.28,5.75,.24);box(brass,side*10.47,2.93,z,.07,4.8,.10);
   box(black,side*10.68,.74,z+.96,.22,.68,1.4);for(let j=0;j<5;j++)box(steel,side*10.52,.50+j*.11,z+.96,.07,.036,1.2);
  }
  for(const y of [1.7,4.92]){cyl(steel,side*10.43,y,0,.10,18.2,set,Math.PI/2);for(const z of [-7,-3,1,5,8])cyl(brass,side*10.43,y,z,.14,.14,set,Math.PI/2)}
 }
 // Backbar framed equipment, a practical work bench, brass taps and rack lighting.
 if(venue.kind!=='cabin'){
  const club=venue.kind==='club',cx=venue.id==='nebula'?-5.2:-6,cz=venue.id==='nebula'?-5.4:-6.2;
  if(!club){
   const len=venue.id==='nebula'?8:6.6;
   for(let i=0;i<Math.floor(len/.45);i++)box(i%4===0?brass:steel,cx-len/2+.24+i*.45,.65,cz+.765,.035,1.12,.035);
   box(black,cx,.115,cz+.78,len,.18,.12);box(brass,cx,.24,cz+.91,len,.065,.065);
   for(const dx of [-2.5,-1.9,1.2,1.8]){cyl(brass,cx+dx,1.58,cz-.38,.047,.40);box(black,cx+dx,1.82,cz-.30,.075,.18,.075);box(brass,cx+dx,1.72,cz-.22,.08,.07,.30)}
   for(const y of [2.14,3.26])box(light,cx,y,-8.25,len-.6,.045,.08);
   for(const dx of [-3.2,3.2])box(steel,cx+dx,2.85,-8.94,.15,2.6,.48);
  }else{
   for(let i=0;i<13;i++)box(i%4===0?brass:steel,7.77,.65,-5.8+i*.45,.035,1.12,.035);
   box(brass,7.65,.24,-3,.065,.065,6);box(light,9.85,2.18,-3,.06,.055,5.8);
  }
 }
 // Low-set overhead ribbing, pipe brackets, luminaires and a real ceiling.
 add(overhead,cube,black,0,5.94,0,21.5,.18,18.7);
 for(const z of [-7.8,-3.9,0,3.9,7.8]){
  box(steel,0,5.62,z,21.5,.32,.38,overhead);
  box(brass,0,5.40,z,21.2,.07,.12,overhead);
 }
 for(const x of [-7.3,0,7.3]){
  box(steel,x,5.70,0,.22,.24,18.5,overhead);
  for(const z of [-6,0,6]){
   cyl(black,x,5.12,z,.035,1.25,overhead);
   add(overhead,sphere,steel,x,4.44,z,.43,.22,.43);
   cyl(light,x,4.29,z,.32,.045,overhead);
   add(overhead,ring,brass,x,4.28,z,.39,.39,.39,Math.PI/2);
  }
 }
 // Venue-specific structural signatures instead of nine recoloured boxes.
 if(venue.theme==='ember'){
  for(const x of [-9.5,-8.6]){cyl(brass,x,5.18,0,.16,17.8,overhead,Math.PI/2);for(const z of [-6,-2,2,6])cyl(steel,x,5.18,z,.22,.18,overhead,Math.PI/2)}
 }else if(venue.theme==='ocean'){
  for(const z of [-6,0,6])for(const side of [-1,1]){add(overhead,ring,steel,side*4.5,5.15,z,.80,.80,.80,Math.PI/2);add(overhead,ring,accent,side*4.5,5.12,z,.73,.73,.73,Math.PI/2)}
 }else if(venue.theme==='cloud'){
  for(const z of [-5,3]){box(brass,0,5.12,z,13,.18,.36,overhead);for(const x of [-5,-2.5,0,2.5,5])add(overhead,sphere,light,x,4.94,z,.45,.12,.45)}
 }else{
  for(const x of [-3,3])box(accent,x,5.46,0,.045,.035,16.5,overhead);
 }
 // An original safety/service placard on a recessed plate, no film logos.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d')!;
 c.fillStyle='#2d3438';c.fillRect(0,0,512,256);c.fillStyle='#c3aa7b';c.fillRect(12,12,488,8);c.fillRect(12,236,488,8);c.font='bold 30px sans-serif';c.textAlign='center';c.fillText('TRANSIT / '+venue.id.toUpperCase(),256,62);c.font='22px monospace';c.fillText('GRAVITY: PROBABLY ON',256,116);c.fillText('OXYGEN: INCLUDED',256,153);c.fillText('TOWELS: AT YOUR OWN RISK',256,190);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.05),new THREE.MeshStandardMaterial({map:tex,roughness:.75,emissive:'#242015',emissiveIntensity:.25}));sign.position.set(-1.9,4.2,-9.03);set.add(sign);
 for(const [parent,geometries] of batches)for(const [geometry,mats] of geometries)for(const [m,matrices] of mats){const mesh=new THREE.InstancedMesh(geometry,m,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh)}
 return set;
}
export function showFilmCeiling(room:THREE.Group|undefined,show:boolean){const ceiling=room?.getObjectByName('film-ceiling');if(ceiling)ceiling.visible=show}
