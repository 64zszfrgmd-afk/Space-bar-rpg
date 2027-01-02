import * as THREE from 'three';
import type {SpeciesId} from '../game/types';
/** Original practical-makeup style residents: layered soft anatomy,
 *  reflective eyes, collars and work clothes. The animated limb names
 *  and interaction roots stay the same as earlier releases. */
export function alien(species:SpeciesId,color:string,accessory:'none'|'halo'|'hat'='none',kind=0):THREE.Group{
 const g=new THREE.Group(),tint=new THREE.Color(color),skin=new THREE.MeshStandardMaterial({color:tint.clone().multiplyScalar(.72),roughness:species==='crystal'?.28:.56,metalness:species==='crystal'?.32:.025}),dark=new THREE.MeshStandardMaterial({color:'#20282b',roughness:.68,metalness:.13}),cloth=new THREE.MeshStandardMaterial({color:tint.clone().lerp(new THREE.Color('#303b42'),.76),roughness:.91}),trim=new THREE.MeshStandardMaterial({color:'#837869',roughness:.44,metalness:.48}),light=new THREE.MeshStandardMaterial({color:'#c7bfaa',roughness:.44}),iris=new THREE.MeshStandardMaterial({color:tint.clone().lerp(new THREE.Color('#806e42'),.48),roughness:.18}),pupil=new THREE.MeshStandardMaterial({color:'#101214',roughness:.10}),glow=new THREE.MeshStandardMaterial({color:'#9bd0cb',emissive:'#438c96',emissiveIntensity:.35});
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=g)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh};
 const ball=(r:number,m:THREE.Material,x:number,y:number,z:number,scale:[number,number,number]=[1,1,1],parent:THREE.Object3D=g)=>add(new THREE.SphereGeometry(r,20,14).scale(...scale),m,x,y,z,parent);
 const capsule=(r:number,length:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=g)=>add(new THREE.CapsuleGeometry(r,length,4,12),m,x,y,z,parent);
 const eye=(x:number,y:number,z:number,r=.067)=>{ball(r,skin,x,y,z-.022,[1.32,.87,.62]);ball(r,light,x,y,z,[1,.77,.53]);ball(r*.57,iris,x,y,z+r*.45,[1,1,.55]);ball(r*.29,pupil,x,y,z+r*.73,[1,1,.62])};
 const band=(r:number,h:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=g)=>add(new THREE.CylinderGeometry(r,r,h,20),m,x,y,z,parent);
 const line=(points:number[][],r:number,m:THREE.Material,parent:THREE.Object3D=g)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),16,r,8,false),m,0,0,0,parent);
 // Jointed arms use the existing gesture pivot names; trousers and sleeves
 // actually travel with each limb rather than floating at the root.
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.name=side<0?'leg-left':'leg-right';leg.position.set(side*.15,.39,0);g.add(leg);
  capsule(.095,.39,cloth,0,0,0,leg);ball(.13,dark,0,-.25,.066,[.91,.68,1.55],leg);band(.102,.055,trim,0,-.16,0,leg);
  const arm=new THREE.Group();arm.name=side<0?'arm-left':'arm-right';arm.position.set(side*.36,1.22,0);arm.rotation.z=side*.13;g.add(arm);
  capsule(.087,.28,cloth,0,-.14,0,arm);band(.092,.05,trim,0,-.30,0,arm);ball(.105,skin,0,-.38,.03,[.65,1.35,.68],arm);
  if(species==='orbion')leg.visible=false;
 }
 if(species==='crystal'){
  add(new THREE.IcosahedronGeometry(.43,1).scale(.8,1.22,.66),skin,0,1.1,0);
  add(new THREE.IcosahedronGeometry(.28,1).scale(.85,1.18,.82),skin,0,1.77,0);
  for(const side of [-1,1]){const shard=add(new THREE.ConeGeometry(.115,.38,5),skin,side*.26,1.97,0);shard.rotation.z=-side*.39;ball(.15,cloth,side*.30,1.29,0,[.85,1,.8])}
  for(const x of [-.116,0,.116])eye(x,1.79,.21,.052);
  band(.255,.13,trim,0,.78,0);
 }else if(species==='mycelian'){
  capsule(.24,.47,cloth,0,1.05,0);ball(.24,skin,0,1.64,0,[.78,1,.82]);const cap=ball(.50,skin,0,1.90,0,[1,.36,.84]);
  ball(.43,light,0,1.82,0,[1,.12,.83]);
  for(const side of [-1,1]){eye(side*.10,1.64,.173,.056);line([[side*.20,1.92,0],[side*.30,2.11,.035],[side*.35,2.16,.1]],.018,skin);ball(.037,glow,side*.35,2.16,.1)}
  for(let i=0;i<8;i++)ball(.035,light,Math.sin(i*2.4)*.34,1.98,Math.cos(i*2.4)*.29,[1,.28,1]);
  band(.258,.07,trim,0,1.37,0);
 }else if(species==='orbion'){
  ball(.47,skin,0,1.37,0,[1,1.12,.89]);ball(.45,cloth,0,1.20,0,[1,.65,.91]);
  const ring=add(new THREE.TorusGeometry(.56,.047,10,48),trim,0,1.22,0);ring.rotation.x=Math.PI/2+.18;ring.name='orbit-ring';
  for(const x of [-.18,0,.18])eye(x,1.56+(x===0?.12:0),.365,.077);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const limb=new THREE.Group();limb.position.set(Math.sin(a)*.26,.91,Math.cos(a)*.24);limb.name='tentacle-'+i;g.add(limb);line([[0,0,0],[Math.sin(a)*.16,-.28,Math.cos(a)*.12],[Math.sin(a)*.30,-.46,Math.cos(a)*.23]],.068,skin,limb)}
 }else if(species==='ribbon'){
  capsule(.17,.68,cloth,0,1.2,0);ball(.25,skin,0,1.86,0,[.72,1.28,.72]);
  for(const side of [-1,1]){for(const y of [1.80,1.94])eye(side*.082,y,.158,.044);
   const fin=add(new THREE.SphereGeometry(.38,16,12).scale(.44,1.8,.12),skin,side*.35,1.42,-.1);fin.rotation.z=side*.55;fin.name='fin-'+side;
   line([[side*.32,1.79,-.08],[side*.52,1.54,-.22],[side*.6,1.10,-.16]],.025,trim);
  }
  band(.19,.09,trim,0,1.60,0);line([[-.12,2.04,-.02],[0,2.20,-.055],[.13,2.04,-.02]],.027,skin);
 }else{
  capsule(.255,.35,cloth,0,1.05,0);ball(.18,cloth,0,.73,0,[1.28,.62,1]);
  band(.16,.09,trim,0,1.43,0);capsule(.095,.10,skin,0,1.45,0);
  ball(.24,skin,0,1.71,0,[kind===2?1.12:.88,1.26,.86]);
  ball(.16,skin,0,1.56,.042,[.84,.64,.85]);ball(.052,skin,0,1.70,.21,[.78,1.1,1.22]);
  for(const side of [-1,1]){eye(side*.085,1.76,.182,.052);ball(.081,skin,side*.20,1.73,0,[.52,1.2,.65]);ball(.056,skin,side*.095,1.82,.169,[1.3,.36,.68])}
  line([[-.072,1.60,.177],[0,1.59,.198],[.072,1.60,.177]],.012,dark);
  if(kind===1){for(const side of [-1,1]){line([[side*.11,1.96,0],[side*.16,2.10,.02],[side*.19,2.13,.08]],.022,trim);ball(.035,glow,side*.19,2.13,.08)}}
  if(kind===3){ball(.225,dark,0,1.94,-.02,[1,.31,1]);band(.23,.035,trim,0,1.90,0)}
 }
 // Wearable fittings, identity badge and utility belt belong to the wardrobe.
 if(species!=='orbion'){ball(.085,trim,.11,1.23,.22,[.72,.78,.20]);ball(.035,glow,.11,1.23,.248,[1,1,.24]);band(species==='ribbon'?.182:.245,.075,dark,0,.79,0)}
 if(accessory==='halo'){const halo=add(new THREE.TorusGeometry(.36,.035,8,40),glow,0,2.5,0);halo.rotation.x=Math.PI/2}
 if(accessory==='hat'){band(.38,.06,trim,0,2.34,0);band(.25,.30,cloth,0,2.5,0)}
 return g;
}
export function disposeGroup(root:THREE.Object3D,protectedMaterials:THREE.Material[]=[]){
 const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(node=>{if(node instanceof THREE.InstancedMesh)node.dispose();if(node instanceof THREE.Mesh){geometry.add(node.geometry);for(const m of Array.isArray(node.material)?node.material:[node.material])if(!protectedMaterials.includes(m))materials.add(m)}});
 for(const m of materials){const map=(m as THREE.MeshStandardMaterial).map;if(map)textures.add(map);m.dispose()}for(const t of textures)t.dispose();for(const g of geometry)g.dispose();root.removeFromParent();
}
