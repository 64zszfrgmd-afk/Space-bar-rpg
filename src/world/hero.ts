import * as THREE from 'three';
import type {GameState,SpeciesId} from '../game/types';
import {SPECIES_IDS} from '../game/types';
import {disposeGroup} from './aliens';
import {validateModel} from './camera';

export type HeroProfile=GameState['hero'];

function ribbon(points:number[][],width:number){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),samples=path.getPoints(16),positions:number[]=[],indices:number[]=[];
 samples.forEach((p,i)=>{
  const t=i/(samples.length-1),tangent=path.getTangent(t).normalize();
  const side=new THREE.Vector3().crossVectors(tangent,Math.abs(tangent.z)>.95?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1)).normalize().applyAxisAngle(tangent,t*Math.PI*.8);
  const normal=new THREE.Vector3().crossVectors(tangent,side).normalize().multiplyScalar(.045),edge=side.multiplyScalar(width*(.35+.65*Math.sin(Math.PI*t))/2);
  for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]])positions.push(...p.clone().addScaledVector(edge,a).addScaledVector(normal,b).toArray());
  if(i<samples.length-1)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;indices.push(a,b,b+4,a,b+4,a+4)}
 });
 indices.push(0,2,1,0,3,2);const end=(samples.length-1)*4;indices.push(end,end+1,end+2,end,end+2,end+3);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

// Original, practical-costume-inspired playable characters. Geometry and rig
// are authored here, so every face and limb changes with the actual 3D pose.
export function createHeroModel(profile:HeroProfile):THREE.Group{
 if(!SPECIES_IDS.includes(profile.species))throw Error('Неизвестный вид героя: '+profile.species);
 const model=new THREE.Group();model.name='hero-model';model.userData.heroSpecies=profile.species;
 const kind=profile.species,organic=kind==='human'||kind==='crystal'||kind==='mycelian';
 const hip=kind==='orbion'?.83:kind==='ribbon'?.76:kind==='mycelian'?.68:.91;
 const shoulder=kind==='orbion'?1.38:kind==='ribbon'?1.71:kind==='mycelian'?1.27:1.49;
 const width=kind==='orbion'?.48:kind==='ribbon'?.24:kind==='mycelian'?.25:.27;
 model.userData.hipHeight=hip;
 model.userData.eyeHeight=({human:1.77,crystal:1.86,mycelian:1.52,orbion:1.59,ribbon:2.11} satisfies Record<SpeciesId,number>)[kind];
 const tint=new THREE.Color(profile.color),mat=(color:THREE.ColorRepresentation,roughness=.7,metalness=.02)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const skin=mat(tint,kind==='crystal'?.29:.55,kind==='crystal'?.25:.03);
 const shadowSkin=mat(tint.clone().multiplyScalar(.56),.52),highlightSkin=mat(tint.clone().lerp(new THREE.Color('#e0d8cf'),.24),.57);
 const suit=mat(tint.clone().lerp(new THREE.Color('#34454a'),.85),.83),trousers=mat('#32383f',.86),dark=mat('#20282c',.69),trim=mat('#a39572',.39,.56);
 const rubber=mat('#181b20',.86),ivory=mat('#d8cec2',.5),iris=mat(kind==='human'?'#6c8658':tint.clone().lerp(new THREE.Color('#aead61'),.48),.20),pupil=mat('#091014',.14),glint=mat('#e8f5fb',.18);
 const glow=new THREE.MeshStandardMaterial({color:'#a9d4c4',emissive:'#438f88',emissiveIntensity:.32,roughness:.45,side:THREE.DoubleSide});
 const fabric=mat(kind==='mycelian'?'#725847':kind==='ribbon'?'#465a66':'#4d5353',.97);
 const mesh=(geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=model)=>{
  // Fine, stable surface mottling from real vertices. Broader skin and
  // cloth meshes receive subtle pigment variation; metallic/eye details don't.
  if(m===skin||m===shadowSkin||m===suit||m===fabric||m===trousers){
   const pos=geo.getAttribute('position'),colors=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++){
    const px=pos.getX(i)+x,py=pos.getY(i)+y,pz=pos.getZ(i)+z;
    const value=.92+.045*Math.sin(px*31+py*17-pz*19)*Math.sin(pz*43+py*27)+.025*Math.sin(py*73+px*17);
    colors.set([value,value,value],i*3);
   }
   geo.setAttribute('color',new THREE.BufferAttribute(colors,3));(m as THREE.MeshStandardMaterial).vertexColors=true;
  }
  geo.computeBoundingBox();const size=geo.boundingBox!.getSize(new THREE.Vector3());
  const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=size.length()>.23;o.receiveShadow=true;parent.add(o);return o;
 };
 const ball=(r:number,m:THREE.Material,x:number,y:number,z:number,scale:[number,number,number]=[1,1,1],parent:THREE.Object3D=model)=>mesh(new THREE.SphereGeometry(r,20,14).scale(...scale),m,x,y,z,parent);
 const capsule=(r:number,length:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=model,scale:[number,number,number]=[1,1,1])=>mesh(new THREE.CapsuleGeometry(r,length,5,12).scale(...scale),m,x,y,z,parent);
 const tube=(points:number[][],r:number,m:THREE.Material,parent:THREE.Object3D=model)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),14,r,8,false),m,0,0,0,parent);
 const contour=(points:number[][],m:THREE.Material,x:number,y:number,z:number,depth:number,parent:THREE.Object3D=model)=>mesh(new THREE.LatheGeometry(points.map(([radius,height])=>new THREE.Vector2(radius,height)),20).scale(1,1,depth),m,x,y,z,parent);
 const ring=(r:number,thickness:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=model)=>{const o=mesh(new THREE.TorusGeometry(r,thickness,8,32),m,x,y,z,parent);o.rotation.x=Math.PI/2;return o};
 const joint=(name:string,x:number,y:number,z=0,parent:THREE.Object3D=model)=>{
  const limb=new THREE.Group();limb.name=name;limb.position.set(x,y,z);limb.userData.heroRest=[x,y,z];parent.add(limb);return limb;
 };
 const eye=(x:number,y:number,z:number,r:number,parent:THREE.Object3D)=>{
  ball(r,shadowSkin,x,y,z-.008,[1.26,.79,.47],parent);
  const blinking=joint('eye',x,y,z,parent);blinking.userData.blink=true;
  ball(r,ivory,0,0,0,[1,.72,.54],blinking);ball(r*.58,iris,0,0,r*.47,[1,1,.65],blinking);
  ball(r*.30,pupil,0,0,r*.75,[1,1,.53],blinking);ball(r*.12,glint,-r*.13,r*.15,r*.89,[1,1,.4],blinking);
 };
 const torso=joint('hero-torso',0,0,0);
 if(organic){
  // Travelers wear boots, fitted cloth trousers, jacket and a utility belt.
  const upper=hip+.08,top=shoulder+.04;
  contour([[0,upper-.09],[width*.70,upper-.07],[width*.83,upper+.12],[width*.94,top-.22],[width,top-.085],[width*.88,top],[width*.46,top+.08],[0,top+.08]],suit,0,0,0,.76,torso);
  ball(width*.84,trousers,0,hip+.015,0,[1,.62,.80],torso);
  ring(width*.83,.029,trim,0,hip+.10,0,torso).scale.y=.81;
  ring(width*.49,.034,dark,0,top+.075,0,torso);
  tube([[0,upper+.03,width*.61],[0,upper+.22,width*.71],[0,top-.08,width*.74]],.012,trim,torso);
  for(const side of [-1,1]){
   tube([[side*width*.40,upper+.15,width*.66],[side*width*.73,upper+.23,width*.56],[side*width*.76,upper+.34,width*.55]],.012,dark,torso);
   ball(.055,trim,side*width*.55,top-.15,width*.72,[1,.72,.22],torso);
  }
  ball(.077,dark,0,hip+.105,width*.67,[1,.65,.28],torso);ball(.037,glow,0,hip+.105,width*.70,[1,.64,.30],torso);
  const pack=ball(width*.70,fabric,0,(hip+shoulder)/2,-width*.77,[1,1.25,.57],torso);pack.name='travel-pack';
  for(const side of [-1,1])tube([[side*width*.57,top,-width*.35],[side*width*.71,top-.13,width*.36],[side*width*.66,upper+.10,width*.54]],.025,dark,torso);
 }else if(kind==='orbion'){
  ball(.58,skin,0,1.34,0,[.98,1.13,.92],torso);
  ball(.57,suit,0,1.07,0,[1,.50,.94],torso);ring(.59,.035,trim,0,1.22,0,torso).rotation.x=Math.PI/2+.16;
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ball(.065,trim,Math.sin(a)*.50,1.15,Math.cos(a)*.48,[1,.7,1],torso)}
 }else{
  capsule(.18,.68,suit,0,1.26,0,torso,[1,1.12,.68]);ball(.21,fabric,0,1.37,-.15,[.8,1.64,.56],torso);
  ring(.175,.034,trim,0,1.67,0,torso);ring(.18,.03,dark,0,.87,0,torso);
  tube([[0,.92,.125],[0,1.25,.16],[0,1.59,.14]],.013,trim,torso);
 }
 const head=joint('hero-head',0,kind==='human'?1.74:kind==='crystal'?1.82:kind==='mycelian'?1.56:kind==='ribbon'?2.08:1.54,0,torso);head.userData.headMotion=true;
 if(kind==='human'){
  capsule(.084,.11,skin,0,-.24,0,head);
  ball(.225,skin,0,.025,0,[.82,1.14,.87],head);
  ball(.145,skin,0,-.10,.039,[.98,.72,.94],head);
  for(const side of [-1,1]){
   ball(.064,highlightSkin,side*.081,-.033,.151,[1,.75,.57],head);
   ball(.057,skin,side*.181,-.025,-.006,[.51,1.22,.76],head);
   eye(side*.076,.035,.166,.043,head);
   tube([[side*.035,.101,.175],[side*.081,.109,.164],[side*.123,.091,.143]],.010,dark,head);
  }
  ball(.045,skin,0,-.027,.185,[.66,1.24,1.08],head);
  tube([[-.052,-.108,.154],[0,-.115,.175],[.052,-.108,.154]],.008,shadowSkin,head);
  ball(.184,dark,0,.142,-.044,[1.04,.61,1.03],head);
  ball(.170,dark,0,.039,-.106,[1.09,1.06,.46],head);
  for(let i=-2;i<=2;i++)tube([[i*.048,.185,.08],[i*.042,.222,.01],[i*.056,.145,-.12]],.016,fabric,head);
 }else if(kind==='crystal'){
  // Mineral skin: a coherent rounded mantle and embedded gemstone ridges,
  // not disconnected octahedra. The angular minerals remain species-specific.
  capsule(.096,.08,shadowSkin,0,-.24,0,head);
  contour([[0,-.25],[.10,-.22],[.19,-.13],[.22,.02],[.21,.15],[.16,.23],[.07,.25],[0,.24]],skin,0,0,0,.87,head);
  for(const side of [-1,1]){
   ball(.115,shadowSkin,side*.127,-.044,.115,[.77,.85,.64],head);eye(side*.091,.018,.17,.055,head);
   const gem=mesh(new THREE.IcosahedronGeometry(.11,1).scale(.55,1.25,.48),highlightSkin,side*.177,.132,-.02,head);gem.rotation.z=-side*.32;
   tube([[side*.16,.13,.095],[side*.18,.025,.13],[side*.112,-.13,.14]],.012,highlightSkin,head);
  }
  const crest=mesh(new THREE.IcosahedronGeometry(.115,1).scale(.52,1.27,.40),glow,0,.18,.115,head);crest.rotation.x=-.24;
  tube([[-.075,-.105,.143],[0,-.12,.158],[.075,-.105,.143]],.012,shadowSkin,head);
 }else if(kind==='mycelian'){
  ball(.20,skin,0,.035,0,[.83,1.12,.79],head);
  contour([[0,.21],[.26,.16],[.46,.12],[.54,.15],[.52,.24],[.44,.38],[.29,.47],[.10,.50],[0,.49]],skin,0,0,0,.87,head);
  ball(.49,ivory,0,.145,0,[1,.075,.87],head);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const ca=Math.cos(a),sa=Math.sin(a);tube([[ca*.11,.12,sa*.11],[ca*.29,.113,sa*.25],[ca*.47,.143,sa*.40]],.009,shadowSkin,head)}
  for(let i=0;i<8;i++){const a=i*2.4;ball(.037,highlightSkin,Math.cos(a)*.32,.34+Math.sin(i)*.024,Math.sin(a)*.27,[1,.35,1],head)}
  for(const side of [-1,1]){eye(side*.085,-.018,.15,.052,head);ball(.045,shadowSkin,side*.13,-.073,.116,[1,.58,.58],head)}
  tube([[-.05,-.105,.139],[0,-.12,.158],[.05,-.105,.139]],.008,shadowSkin,head);
 }else if(kind==='orbion'){
  for(const x of [-.20,0,.20])eye(x,x===0?.16:.06,.48-(Math.abs(x)*.20),.088,head);
  tube([[-.16,-.18,.46],[0,-.20,.50],[.16,-.18,.46]],.022,shadowSkin,head);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(.06,highlightSkin,Math.sin(a)*.43,.11,Math.cos(a)*.43,[1,1,.75],head)}
 }else{
  capsule(.15,.30,skin,0,-.03,0,head,[1,1,.83]);ball(.17,shadowSkin,0,-.17,.035,[.93,.65,.78],head);
  for(const side of [-1,1]){eye(side*.09,-.045,.132,.044,head);eye(side*.075,.087,.123,.039,head);
   tube([[side*.12,.10,.10],[side*.20,.24,.02],[side*.26,.31,-.06]],.015,highlightSkin,head);ball(.031,glow,side*.26,.31,-.06,[1,1,1],head)}
  tube([[-.047,-.135,.14],[0,-.147,.16],[.047,-.135,.14]],.009,shadowSkin,head);
 }
 for(const side of [-1,1]){
  const suffix=side<0?'left':'right';
  const leg=joint('leg-'+suffix,side*(kind==='orbion'?.26:kind==='ribbon'?.13:kind==='mycelian'?.12:.145),hip);
  const arm=joint('arm-'+suffix,side*(width+.045),shoulder);
  arm.rotation.z=side*.12;arm.userData.restZ=arm.rotation.z;
  if(organic){
   const thigh=hip*.47,shin=hip*.48,r=kind==='mycelian'?.082:.105;
   capsule(r,thigh-r*.6,trousers,0,-thigh*.47,0,leg,[1,1,.98]);
   const knee=joint('knee-'+suffix,0,-thigh,0,leg);knee.userData.knee=side;
   ball(r*.93,trousers,0,0,0,[1,1,1],knee);capsule(r*.78,shin-.10,trousers,0,-shin*.43,0,knee);
   ball(r*1.06,rubber,0,-shin+.035,.072,[1,.62,1.80],knee);ball(r*1.10,dark,0,-shin+.074,.047,[1,.89,1.53],knee);
   ring(r*.83,.017,trim,0,-shin+.14,0,knee);
   const l=kind==='mycelian'?.216:.27;ball(.113,suit,0,-.04,0,[1,1.1,1],arm);capsule(.084,l-.075,suit,0,-l*.50,0,arm);
   const elbow=joint('elbow-'+suffix,0,-l,0,arm);elbow.userData.elbow=side;
   capsule(.071,l-.07,fabric,0,-l*.40,0,elbow);ring(.073,.017,trim,0,-l*.78,0,elbow);
   ball(.071,skin,0,-l-.020,.018,[.76,1.25,.63],elbow);
   for(let i=0;i<3;i++)ball(.021,skin,(i-1)*.029,-l-.097,.023,[.85,1.55,.75],elbow);
   ball(.029,skin,side*.064,-l-.005,.033,[.82,1.19,.83],elbow);
  }else if(kind==='orbion'){
   tube([[0,0,0],[side*.23,-.25,.12],[side*.41,-.58,.26],[side*.36,-.72,.37]],.083,skin,leg);
   tube([[0,0,0],[side*.24,-.10,-.04],[side*.43,-.30,.02],[side*.35,-.50,.16]],.080,skin,arm);
   ball(.083,highlightSkin,side*.35,-.50,.16,[1,.65,1],arm);
  }else{
   tube([[0,0,0],[side*.07,-.23,.07],[side*.13,-.48,-.045],[side*.12,-.69,.11]],.056,skin,leg);
   ball(.073,dark,side*.12,-.69,.14,[.85,.5,1.68],leg);
   tube([[0,0,0],[side*.22,-.14,.08],[side*.28,-.39,-.11],[side*.17,-.59,.09]],.059,skin,arm);
   ball(.074,skin,side*.17,-.59,.09,[.63,1.23,.6],arm);
   const fin=joint('ribbon-fin-'+suffix,side*.15,1.82,-.13);fin.userData.flap=side;
   mesh(ribbon([[0,0,0],[side*.47,.19,-.30],[side*.93,-.26,-.65],[side*.65,-.95,-.42]],.55),skin,0,0,0,fin);
   tube([[0,0,0],[side*.47,.19,-.30],[side*.93,-.26,-.65],[side*.65,-.95,-.42]],.024,highlightSkin,fin);
  }
 }
 if(kind==='orbion')for(let i=0;i<4;i++){
  const a=i*Math.PI/2+Math.PI/4,limb=joint('orbit-tentacle-'+i,Math.cos(a)*.36,.91,Math.sin(a)*.36);limb.userData.tentacle=i;
  tube([[0,0,0],[Math.cos(a)*.23,-.19,Math.sin(a)*.23],[Math.cos(a)*.39,-.43,Math.sin(a)*.39],[Math.cos(a)*.32,-.67,Math.sin(a)*.38]],.090,skin,limb);
  for(let j=0;j<3;j++)ball(.031,highlightSkin,Math.cos(a)*(.16+j*.09),-.16-j*.13,Math.sin(a)*(.16+j*.09)+.041,[.8,.8,.45],limb);
 }
 if(profile.accessory!=='none'){
  const top=new THREE.Box3().setFromObject(model).max.y-head.getWorldPosition(new THREE.Vector3()).y;
  if(profile.accessory==='halo')ring(.31,.027,glow,0,top+.09,0,head);
  else{ring(.33,.038,trim,0,top+.02,0,head);contour([[0,top-.01],[.28,top-.01],[.25,top+.04],[.21,top+.22],[.16,top+.26],[0,top+.27]],fabric,0,0,0,.86,head);ring(.24,.025,dark,0,top+.045,0,head)}
 }
 return model;
}

// Hash vertex/index bytes, not labels, colors or time-dependent pose transforms.
export function heroGeometry(model:THREE.Object3D){
 let hash=2166136261,meshes=0,vertices=0,triangles=0;
 const bytes=(array:ArrayBufferView)=>{const a=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);for(const b of a){hash^=b;hash=Math.imul(hash,16777619)}};
 const visit=(node:THREE.Object3D)=>{if(!node.visible)return;if(node instanceof THREE.Mesh){meshes++;const position=node.geometry.getAttribute('position');vertices+=position.count;triangles+=(node.geometry.index?.count??position.count)/3;bytes(position.array);if(node.geometry.index)bytes(node.geometry.index.array)}for(const child of node.children)visit(child)};
 visit(model);return {species:model.userData.heroSpecies as SpeciesId,signature:(hash>>>0).toString(16).padStart(8,'0'),meshes,vertices,triangles};
}

export function replaceHero(state:GameState,player:THREE.Group,patch:Partial<HeroProfile>={},prepare?:(model:THREE.Group)=>void,protectedMaterials:THREE.Material[]=[],present?:(model:THREE.Group)=>void){
 const profile={...state.hero,...patch},candidate=createHeroModel(profile);
 try{validateModel(candidate);prepare?.(candidate)}catch(error){disposeGroup(candidate);throw error}
 const previous=[...player.children],position=player.position.clone(),rotation=player.rotation.clone(),scale=player.scale.clone();
 for(const child of previous)child.removeFromParent();player.add(candidate);
 try{present?.(candidate)}catch(error){disposeGroup(candidate);for(const child of previous)player.add(child);player.position.copy(position);player.rotation.copy(rotation);player.scale.copy(scale);throw error}
 for(const child of previous)disposeGroup(child,protectedMaterials);
 state.hero=profile;return candidate;
}
