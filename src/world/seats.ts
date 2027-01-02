import * as THREE from 'three';
import type {Seat} from '../game/types';
export function createSeating(scene:THREE.Object3D,obstacles:{x:number;z:number;w:number;d:number}[]):Seat[]{
  const seats:Seat[]=Array.from({length:4},(_,i)=>({id:`stool-${i+1}`,name:`Барный стул ${i+1}`,x:-8+i*1.9,z:-3.7,height:.88,yaw:0,exits:[{x:-8+i*1.9,z:-2.5}]}));
  const upholstery=new THREE.MeshStandardMaterial({color:'#bd639a',roughness:.9}),trim=new THREE.MeshStandardMaterial({color:'#6f4b87'});
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,material=upholstery)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);scene.add(m)};
  for(const [index,x] of [-5.2,6.4].entries()){
    const z=7.6;box(3.9,.38,1.45,x,.3,z,trim);box(3.9,1,.23,x,.8,z+.62);for(const side of [-1,1])box(.22,.65,1.45,x+side*1.84,.58,z);
    obstacles.push({x,z,w:3.9,d:1.45});for(let i=0;i<3;i++){const sx=x+(i-1)*1.12;box(1.06,.2,1.05,sx,.48,z-.06);seats.push({id:`sofa-${index+1}-${i+1}`,name:`Диван ${index+1} · место ${i+1}`,x:sx,z:z-.12,height:.58,yaw:0,exits:[{x:sx,z:6.3},{x:x-2.5,z},{x:x+2.5,z}]})}
  }
  return seats;
}
export function posePlayer(player:THREE.Group,seated:Seat|null,time:number,moving:boolean,dancing:boolean,style=0){
  dancing=dancing&&!seated&&!moving;
  player.scale.y=seated?.78:1;
  const hip=player.children[0]?.userData.hipHeight??.625;
  player.position.y=seated?seated.height-hip*.78:dancing?Math.abs(Math.sin(time*7))*.17:moving?Math.sin(time*12)*.035:0;
  player.rotation.z=dancing?Math.sin(time*7)*.15:0;
  for(const [i,name] of ['leg-left','leg-right'].entries()){
    const leg=player.getObjectByName(name)!,rest=leg.userData.heroRest as number[]|undefined;
    if(rest)leg.position.set(rest[0],rest[1],rest[2]+(seated?.12:0));
    else{leg.position.y=seated?.65:.3;leg.position.z=seated?.24:0}
    leg.rotation.x=seated?(rest?-Math.PI/2:Math.PI/2):moving?Math.sin(time*12+i*Math.PI)*.45:dancing?Math.sin(time*7+i)*.4:0;
  }
  for(const [i,name] of ['arm-left','arm-right'].entries()){
    const arm=player.getObjectByName(name)!;arm.rotation.x=seated?-.35:dancing?Math.sin(time*7+i)*.7:moving?Math.sin(time*12+i*Math.PI)*.35:0;
    const restZ=arm.userData.restZ??(arm.userData.restZ=arm.rotation.z);
    arm.rotation.z=restZ+(dancing&&style===2?Math.sin(time*5+i)*.25:0);
  }
  if(dancing&&style===1){player.position.y=Math.abs(Math.sin(time*8))*.08;player.rotation.z=Math.sin(time*8)*.07;for(const [i,name] of ['leg-left','leg-right'].entries())player.getObjectByName(name)!.rotation.x=Math.sin(time*8+i*Math.PI)*.65}
  if(dancing&&style===2){player.position.y=.02;player.rotation.z=Math.sin(time*5)*.1;for(const [i,name] of ['arm-left','arm-right'].entries())player.getObjectByName(name)!.rotation.x=-1.2+Math.sin(time*5+i)*.4}
  if(seated)player.rotation.y=seated.yaw+Math.PI;
  player.traverse(node=>{
    if(typeof node.userData.knee==='number'){
      const phase=node.userData.knee<0?0:Math.PI;
      node.rotation.x=seated?Math.PI/2:moving?Math.max(0,Math.sin(time*12+phase+.55))*.62:dancing?Math.max(0,Math.sin(time*(style===1?8:7)+phase))*.36:.025;
    }
    if(typeof node.userData.elbow==='number'){
      const phase=node.userData.elbow<0?0:Math.PI;
      node.rotation.x=seated?-.65:moving?-.22-.16*Math.max(0,Math.sin(time*12+phase)):dancing?-.45-.24*Math.sin(time*6+phase):-.16;
    }
    if(node.userData.headMotion){node.rotation.y=seated?.05:Math.sin(time*(moving?3:1.15))*.055;node.rotation.x=moving?.025:Math.sin(time*1.9)*.022}
    if(node.name==='hero-torso'){node.scale.set(1,1+Math.sin(time*2.25)*.008,1+Math.sin(time*2.25)*.017)}
    if(node.userData.blink){const blink=Math.abs((time+1.2)%4.7-2.35);node.scale.y=.12+.88*Math.min(1,blink/.075)}
    if(typeof node.userData.tentacle==='number'){
      const phase=node.userData.tentacle;
      node.rotation.x=seated?-.9:dancing&&style===1?Math.sin(time*8+phase*Math.PI)*.45:dancing&&style===2?-.55+Math.sin(time*5-phase*.9)*.65:Math.sin(time*(dancing?7:3)+phase)*.2;
      node.rotation.z=dancing&&style===2?Math.sin(time*5-phase*.9)*.25:0;
    }
    if(typeof node.userData.flap==='number'){
      const side=node.userData.flap;
      node.rotation.z=dancing&&style===1?Math.sin(time*8+side*Math.PI/2)*side*.18:dancing&&style===2?Math.sin(time*5+side*.8)*side*.62:Math.sin(time*(dancing?7:moving?9:2))*side*(dancing?.35:.15);
      node.rotation.x=dancing&&style===1?Math.sin(time*8+side*Math.PI/2)*.2:0;
      node.rotation.y=dancing&&style===2?Math.sin(time*5-side*.8)*.3:0;
    }
  });
}
