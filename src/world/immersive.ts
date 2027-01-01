import * as THREE from 'three';
import type {Venue} from '../game/world-data';
import {seededRandom,cinematicProfile} from './cinematic';

// A small, original equirectangular lighting map: large soft window and
// ceiling sources give metal/glass plausible specular reflection at low cost.
export function studioLightMap(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
 const c=canvas.getContext('2d')!;const background=c.createLinearGradient(0,0,0,128);
 background.addColorStop(0,'#586579');background.addColorStop(.45,'#292e39');background.addColorStop(1,'#101217');c.fillStyle=background;c.fillRect(0,0,256,128);
 for(const [x,y,w,h,color] of [[12,35,64,24,'#bcdcf7'],[148,12,38,15,'#ffe7bf'],[204,47,24,20,'#d6e9e7']] as const){
  c.shadowColor=color;c.shadowBlur=8;c.fillStyle=color;c.fillRect(x,y,w,h);
 }
 const tex=new THREE.CanvasTexture(canvas);tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function surfaceGrain(venue:Venue){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d')!,pixels=c.createImageData(256,256),rnd=seededRandom([...venue.id].reduce((s,ch)=>s+ch.charCodeAt(0),742));
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,coarse=Math.sin(x*.13+Math.sin(y*.07)*.65)*4+Math.sin(y*.21)*2;
  const g=Math.max(0,Math.min(255,188+coarse+(rnd()-.5)*30));pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=g;pixels.data[i+3]=255;
 }
 c.putImageData(pixels,0,0);
 // Faded scratches and a bevel at each tile edge, with periodic edges.
 for(let i=0;i<44;i++){const x=rnd()*256,y=rnd()*256;c.strokeStyle=i%2?'#dedede58':'#56565635';c.lineWidth=.65;c.beginPath();c.moveTo(x,y);c.lineTo(x+(rnd()-.5)*28,y+(rnd()-.5)*4);c.stroke()}
 c.strokeStyle='#60666a';c.lineWidth=2;c.strokeRect(1,1,254,254);c.strokeStyle='#d0d0d074';c.lineWidth=1;c.strokeRect(3,3,250,250);
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(11,9.5);tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function immersiveDetails(room:THREE.Group,venue:Venue){
 const group=new THREE.Group();group.name='immersive-details';room.add(group);
 const grade=cinematicProfile(venue);
 const floor=room.getObjectByName('textured-floor') as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshStandardMaterial>|undefined;
 if(floor){floor.material.map?.dispose();const grain=surfaceGrain(venue);floor.material.map=grain;floor.material.bumpMap=grain;floor.material.bumpScale=.017;floor.material.roughness=.73;floor.material.metalness=.18;floor.material.color.set(grade.floor);floor.material.needsUpdate=true}
 const steel=new THREE.MeshStandardMaterial({color:'#606b76',metalness:.82,roughness:.29});
 const dark=new THREE.MeshStandardMaterial({color:'#202631',metalness:.38,roughness:.62});
 const rubber=new THREE.MeshStandardMaterial({color:'#161a21',roughness:.93});
 const glass=new THREE.MeshStandardMaterial({color:'#85b7b6',roughness:.12,metalness:.22});
 const glow=new THREE.MeshStandardMaterial({color:grade.lamp,emissive:grade.lamp,emissiveIntensity:1.65,roughness:.38});
 const paper=new THREE.MeshStandardMaterial({color:'#dfd4bc',roughness:.85});
 const batches=new Map<THREE.BufferGeometry,Map<THREE.Material,THREE.Matrix4[]>>(),dummy=new THREE.Object3D();
 const cube=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,12);
 const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  if(!batches.has(geo))batches.set(geo,new Map());const list=batches.get(geo)!;if(!list.has(mat))list.set(mat,[]);list.get(mat)!.push(dummy.matrix.clone());
 };
 const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,m,x,y,z,w,h,d);
 const ring=(m:THREE.Material,x:number,y:number,z:number,r:number,h:number)=>add(cyl,m,x,y,z,r,h,r);
 // Set screws, inset panel joints, kick plates, and recessed strip lamps.
 for(const side of [-1,1])for(const z of [-6,-2,2,6]){
  for(const dz of [-.92,.92])for(const y of [1.92,3.06])box(steel,side*10.72,y,z+dz,.025,.065,.065);
  box(dark,side*10.65,.36,z,.055,.36,2.26);box(steel,side*10.62,.53,z,.032,.035,2.2);
  box(glow,side*10.66,4.01,z,.026,.025,1.34);
 }
 // Bottle caps, necks and printed-label bands sized to the existing bar stock.
 if(venue.kind!=='cabin'){
  if(venue.kind==='club'){
   for(let i=0;i<9;i++){const z=-5.5+i*.6;ring(glass,9.8,2.18,z,.041,.13);ring(steel,9.8,2.25,z,.052,.04);box(paper,9.708,1.9,z,.012,.12,.12)}
  }else{
   const original=venue.id==='nebula';
   for(let row=0;row<2;row++)for(let i=0;i<(original?12:8);i++){
    const x=original?-8.5+i*.56:-8.5+i*.7,y=original?2.48+row*1.1:2.55+row*.9,z=original?-8.65:-8.8;
    if(!original)ring(glass,x,y+.26,z,.043,.13);
    ring(steel,x,y+(original?.36:.34),z,.052,.036);box(paper,x,y,z+(original?.121:.09),.13,.14,.012);
   }
  }
  const tables=venue.id==='nebula'?[[-6,3.5],[6,-3],[7,5]]:[[-6,3.5],[6,5]];
  for(const [x,z] of tables){const y=venue.id==='nebula'?1.05:1;ring(steel,x,y-.11,z,venue.id==='nebula'?1.005:.905,.035);ring(rubber,x,.065,z,.27,.07)}
 }else{
  for(const x of [4.15,6.85])box(paper,x,.87,4,.025,.012,1.8);
  for(const z of [3.0,4.95])box(paper,5.5,.87,z,2.65,.012,.025);
 }
 // Flush glass sheen over the panorama. The angle-dependent Fresnel finish
 // uses one shader, no reflection camera/render pass and no extra light.
 const glassMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new THREE.Color(grade.sky)}},
  vertexShader:'varying vec2 vUv; varying vec3 viewDirection; void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.0);viewDirection=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 vUv; varying vec3 viewDirection; uniform vec3 tint; void main(){float f=pow(1.0-clamp(abs(normalize(viewDirection).z),0.0,1.0),3.0);float strip=exp(-pow((vUv.y-vUv.x*.48-.19)*34.0,2.0));gl_FragColor=vec4(tint,0.025+f*0.20+strip*0.09);}'});
 const window=new THREE.Mesh(new THREE.PlaneGeometry(venue.id==='nebula'?9:10,3.7),glassMat);window.position.set(venue.id==='nebula'?4:3.6,3.3,-9.04);window.name='window-sheen';group.add(window);
 for(const [geometry,materials] of batches)for(const [material,matrices] of materials){const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}
 return group;
}
