import * as THREE from 'three';
import type {Venue} from '../game/world-data';
import type {NpcDefinition} from '../game/content';
import {activityFor,roomMood} from '../game/ambience';

// Details live in each venue's disposable group. Keep every added solid on a wall,
// above head height, or on existing furniture, never in the walking graph.
export function decorateRoom(room:THREE.Group,venue:Venue) {
 const detail=new THREE.Group();detail.name='living-room-details';room.add(detail);
 const material=(color:string,metalness=0,roughness=.7,emissive?:string)=>new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:.8}:{})});
 const metal=material('#353d4e',.72,.4),trim=material('#75808c',.7,.3),dark=material('#121721',.25,.75),warm=material('#d9b78a',.4,.35),glass=material(venue.accent,.16,.2),soft=material('#394052',.08,.95);
 const glow=material(venue.accent,.2,.4,venue.accent);
 const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,12);
 const boxes=new Map<THREE.Material,THREE.Matrix4[]>(),cyls=new Map<THREE.Material,THREE.Matrix4[]>();
 const dummy=new THREE.Object3D();
 const instance=(list:Map<THREE.Material,THREE.Matrix4[]>,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,rot=0)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,rot,0);dummy.updateMatrix();
  if(!list.has(m))list.set(m,[]);list.get(m)!.push(dummy.matrix.clone());
 };
 const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,rot=0)=>instance(boxes,m,x,y,z,w,h,d,rot);
 const cyl=(m:THREE.Material,x:number,y:number,z:number,r:number,h:number)=>instance(cyls,m,x,y,z,r,h,r);
 // A fine, original procedural surface grain makes the floor feel textured rather than flat plastic.
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d')!;
 const pixels=ctx.createImageData(128,128);let seed=54;
 for(let i=0;i<pixels.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const grey=182+(seed>>>26);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=grey;pixels.data[i+3]=255}
 ctx.putImageData(pixels,0,0);
 ctx.strokeStyle='#666b72';ctx.lineWidth=1;ctx.strokeRect(1,1,126,126);
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(11,9.5);tex.colorSpace=THREE.SRGBColorSpace;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(21.95,18.95),new THREE.MeshStandardMaterial({color:venue.theme==='ocean'?'#2f535e':venue.theme==='ember'?'#5b4340':'#414553',map:tex,roughness:.61,metalness:.23}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.name='textured-floor';detail.add(floor);
 // Ribbed bulkheads, recessed panels, vents and service lights on existing wall faces.
 for(const side of [-1,1]){
  const x=side*10.73;
  for(const z of [-7.5,-4.5,-1.5,1.5,4.5,7.5]){
   box(metal,x,2.7,z,.06,5.1,.07);
   box(dark,x-side*.025,3.55,z+.65,.06,.74,1.15);
   for(let i=0;i<5;i++)box(trim,x-side*.065,3.28+i*.135,z+.65,.045,.025,.92);
   box(glow,x-side*.04,4.45,z+.64,.045,.05,.9);
   for(const y of [.45,4.95])box(warm,x-side*.045,y,z,.07,.12,.12);
  }
  box(metal,x,5.55,0,.13,.28,18.4);
  box(trim,x-side*.08,1.65,0,.035,.075,18.2);
 }
 // Window frames remain flush; no large surfaces block the open-front overview camera.
 const viewport=venue.id==='nebula'?{x:4,w:9}:{x:3.6,w:10};
 for(const x of [viewport.x-viewport.w*.5,viewport.x,viewport.x+viewport.w*.5]){
  box(metal,x,3.3,-8.94,.105,3.8,.17);box(trim,x,3.3,-8.84,.025,3.6,.04)
 }
 for(const y of [1.32,5.27])box(metal,viewport.x,y,-8.98,viewport.w+.22,.13,.16);
 // Real counter hardware: coasters, glasses, small payment terminals, trays.
 const cup=(x:number,y:number,z:number)=>{
  cyl(dark,x,y+.012,z,.15,.025);cyl(glass,x,y+.14,z,.105,.24);
  cyl(warm,x,y+.03,z,.11,.035);cyl(trim,x,y+.255,z,.108,.018);
 };
 const table=(x:number,z:number,y:number)=>{
  cup(x-.32,y,z+.17);cup(x+.32,y,z-.19);
  box(soft,x,y+.015,z,.26,.03,.23,.3);box(trim,x+.02,y+.041,z,.13,.012,.12,.3);
 };
 if(venue.kind==='cabin'){
  box(dark,-6,1.11,-2,.48,.045,.36);box(glow,-6,1.3,-2.14,.48,.29,.045);
  box(soft,5.5,.9,3.65,2.2,.04,1.4);
 }else if(venue.kind==='club'){
  for(const z of [-4.7,-2.8,-.9])cup(8.15,1.465,z);
  box(dark,8.4,1.55,-5.2,.5,.2,.36);box(glow,8.4,1.663,-5.2,.37,.018,.25);
  for(const [x,z] of [[-6,3.5],[6,5]])table(x,z,1.08);
  for(const x of [.2,1.8])box(trim,x,.98,6.5,.28,.05,.23);
 }else{
  const original=venue.id==='nebula',counterX=original?-5.2:-6,cz=original?-5.4:-6.2;
  for(const dx of [-2.2,0,2.2])cup(counterX+dx,1.48,cz+.25);
  box(dark,counterX+2.6,1.62,cz-.25,.45,.28,.35);box(glow,counterX+2.6,1.77,cz-.25,.34,.018,.27);
  for(const [x,z] of (original?[[-6,3.5],[6,-3],[7,5]]:[[-6,3.5],[6,5]]))table(x,z,original?1.14:1.08);
 }
 // Flush floor-level light at the door; a physical exit frame stays unchanged.
 box(metal,0,.025,8.58,2.18,.03,.15);for(const x of [-.75,-.25,.25,.75])box(glow,x,.052,8.58,.23,.01,.09);
 for(const [list,geo] of [[boxes,boxGeo],[cyls,cylGeo]] as const)for(const [m,matrices] of list){
   const mesh=new THREE.InstancedMesh(geo,m,matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();detail.add(mesh);
 }
 // Material animation is local to the current venue, so previous rooms can be disposed normally.
 detail.userData.update=(time:number)=>{
  const mood=roomMood(venue,time);glow.emissiveIntensity=.45+mood.pulse*.55+Math.sin(time*.85)*.045;
 };
 return detail;
}
export function updateRoomDetails(group:THREE.Group,time:number){
 const d=group.getObjectByName('living-room-details');if(d) d.userData.update(time);
}
type Actor=NpcDefinition & {mesh:THREE.Group};
const poses=new WeakMap<THREE.Group,{yaw:number;left:THREE.Object3D|undefined;right:THREE.Object3D|undefined;leftZ:number;rightZ:number;phase:number}>();
export function animateResident(n:Actor,worldTime:number,animationTime:number,dt:number,player:THREE.Vector3,talking:boolean){
 let pose=poses.get(n.mesh);
 if(!pose){
  const left=n.mesh.getObjectByName('arm-left'),right=n.mesh.getObjectByName('arm-right');
  pose={yaw:n.mesh.rotation.y,left,right,leftZ:left?.rotation.z??0,rightZ:right?.rotation.z??0,phase:[...n.id].reduce((a,c)=>a+c.charCodeAt(0),0)*.41};poses.set(n.mesh,pose);
 }
 const activity=activityFor(n,worldTime,talking),t=animationTime+pose.phase;
 const near=Math.hypot(player.x-n.x,player.z-n.z)<n.reach+.5;
 const desired=near||talking?Math.atan2(player.x-n.x,player.z-n.z):pose.yaw+Math.sin(t*.36)*.16;
 const delta=Math.atan2(Math.sin(desired-n.mesh.rotation.y),Math.cos(desired-n.mesh.rotation.y));
 const approach=1-Math.exp(-Math.max(0,dt)*5);n.mesh.rotation.y+=delta*approach;
 // Only a levitating species floats. Feet of standing patrons remain planted.
 const dance=activity==='dancing',serving=activity==='serving'||activity==='mixing'||activity==='cleaning';
 n.mesh.position.y=n.species==='orbion'?.025+Math.sin(t*1.6)*.025:dance?Math.abs(Math.sin(t*4))*.035:0;
 n.mesh.rotation.z=(dance?Math.sin(t*4)*.07:Math.sin(t*1.2)*.013);
 const swing=dance?.36:serving?.24:talking?.22:activity==='checking'?.15:.05;
 for(const [i,arm] of [pose.left,pose.right].entries())if(arm){
  const reach=serving?-.32:activity==='checking'?-.22:talking?-.15:0;
  arm.rotation.x=reach+Math.sin(t*(dance?4:1.9)+i*2.3)*swing;
  arm.rotation.z=(i===0?pose.leftZ:pose.rightZ)+(i===0?-1:1)*Math.sin(t*1.4)*swing*.3;
 }
}

// Soft floor-contact decals approximate local ambient occlusion without enabling
// expensive realtime shadow maps on older mobile GPUs. One shared texture.
let contactTexture:THREE.CanvasTexture|undefined;
export function makeContactShadow(x:number,z:number,width=1.12,depth=.75){
 if(!contactTexture){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d')!,g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'rgba(0,0,0,.58)');g.addColorStop(.55,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);contactTexture=new THREE.CanvasTexture(canvas);
 }
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,opacity:.78,polygonOffset:true,polygonOffsetFactor:-1}));
 shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.012,z);shadow.name='contact-shadow';return shadow;
}
