import * as THREE from 'three';
import type {Activity} from '../game/ambience';
export function createBorks(){
  const group=new THREE.Group(),skin=new THREE.MeshStandardMaterial({color:'#729783',roughness:.59}),dark=new THREE.MeshStandardMaterial({color:'#292b2a',roughness:.86}),gold=new THREE.MeshStandardMaterial({color:'#aa8860',roughness:.40,metalness:.65}),white=new THREE.MeshStandardMaterial({color:'#fff5dc'});
  const sphere=(r:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=group)=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh};
  const body=sphere(.48,skin,0,1.05,0);body.scale.set(.92,1.42,.82);const apron=new THREE.Mesh(new THREE.BoxGeometry(.62,.66,.18),dark);apron.position.set(0,.96,.35);group.add(apron);sphere(.06,gold,0,1.22,.46);for(const side of [-1,1]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.075,.53,.08),dark);strap.position.set(side*.24,1.38,.29);strap.rotation.z=side*.12;group.add(strap);}const head=sphere(.39,skin,0,1.85,0);head.scale.set(1.08,.91,.91);
  for(const side of [-1,1]){sphere(.14,skin,side*.16,1.94,.27).scale.set(1.1,.64,.58);const eye=sphere(.092,white,side*.16,1.94,.32);eye.scale.set(1,.77,.56);sphere(.058,gold,side*.16,1.94,.366).scale.set(1,1,.52);sphere(.033,dark,side*.16,1.94,.392).scale.set(1,1,.56);sphere(.13,skin,side*.35,1.89,0).scale.set(1.30,.62,.54);const foot=sphere(.18,dark,side*.2,.16,.09);foot.scale.set(1,1,1.5)}
  const mouth=new THREE.Mesh(new THREE.TorusGeometry(.105,.016,8,24,Math.PI),dark);mouth.rotation.z=Math.PI;mouth.position.set(0,1.77,.32);group.add(mouth);
  const arms:THREE.Group[]=[];
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const pivot=new THREE.Group();pivot.name=`borks-arm-${side}-${row}`;pivot.position.set(side*.38,1.5-row*.29,0);pivot.rotation.z=side*(.55+row*.22);
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.42,3,8),skin);arm.position.set(side*.3,0,0);arm.rotation.z=Math.PI/2;pivot.add(arm);sphere(.10,skin,side*.60,0,.04,pivot).scale.set(1.1,.72,.85);for(let j=0;j<3;j++)sphere(.043,skin,side*(.67+j*.025),.035-j*.034,.05,pivot).scale.set(1.25,.63,.85);group.add(pivot);arms.push(pivot);
  }
  // A tray and a shaker, held by two of the six independently animated arms.
  const tray=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.035,16),gold);tray.position.set(-.6,.03,.04);arms[0].add(tray);
  const shaker=new THREE.Mesh(new THREE.CylinderGeometry(.07,.11,.26,12),white);shaker.position.set(.61,.12,.04);arms[3].add(shaker);
  return {mesh:group,arms,animate:(time:number,talking:boolean,activity:Activity='serving')=>{group.position.y=0;arms.forEach((arm,i)=>{const side=i<3?-1:1,row=i%3;const mixing=activity==='mixing'&&i===3,cleaning=activity==='cleaning'&&i===1,serving=activity==='serving'&&i===0;const rate=talking?3:mixing?6:cleaning?2.8:1.4;const amplitude=talking?.22:mixing?.36:cleaning?.30:serving?.16:.08;arm.rotation.z=side*(.55+row*.22)+Math.sin(time*rate+i)*amplitude;arm.rotation.x=(serving?-.25:cleaning?-.4:0)+Math.sin(time*rate+i)*amplitude})}};
}
