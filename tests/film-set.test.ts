import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {interiorCameraPose} from '../src/world/camera';
import {filmPalette,materialGrain} from '../src/world/film-set';
import {venues} from '../src/game/world-data';
import {alien,disposeGroup} from '../src/world/aliens';
import {createBorks} from '../src/world/borks';
import {SPECIES_IDS} from '../src/game/types';
describe('galactic film set',()=>{
 it('keeps the normal camera inside the room at all zooms and yaw angles',()=>{
  for(const x of [-10,0,10])for(const z of [-8,0,8])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const zoom of [.68,1,2.5]){const p=interiorCameraPose(new THREE.Vector3(x,0,z),yaw,.05,zoom);expect(p.position.x).toBeGreaterThanOrEqual(-10.35);expect(p.position.x).toBeLessThanOrEqual(10.35);expect(p.position.z).toBeGreaterThanOrEqual(-8.65);expect(p.position.z).toBeLessThanOrEqual(8.65);expect(p.position.y).toBeGreaterThanOrEqual(1.8);expect(p.position.y).toBeLessThanOrEqual(5.05);expect(p.target.y).toBeLessThan(1.8);expect(p.position.distanceTo(p.target)).toBeGreaterThan(.3)}
 });
 it('uses four different material palettes and bounded surface tones',()=>{
  expect(new Set(venues.map(v=>filmPalette(v).wall)).size).toBe(4);
  for(const mode of ['wood','metal','fabric','ceramic'] as const){const tones=Array.from({length:100},(_,i)=>materialGrain(mode,i*2.56,i,.4));expect(tones.every(v=>Number.isFinite(v)&&v>0&&v<255)).toBe(true);expect(new Set(tones).size).toBeGreaterThan(10)}
 });
 it('keeps articulated resident roots, five distinct species and six bartender arms',()=>{
  const sizes=new Set<string>();for(const species of SPECIES_IDS){const model=alien(species,'#a0afa0');const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());sizes.add(size.toArray().map(v=>v.toFixed(2)).join(','));expect(size.y).toBeGreaterThan(1.65);expect(size.y).toBeLessThan(2.7);for(const n of ['arm-left','arm-right','leg-left','leg-right'])expect(model.getObjectByName(n)).toBeTruthy();disposeGroup(model)}expect(sizes.size).toBe(5);
  const b=createBorks();expect(b.arms).toHaveLength(6);const before=b.arms[3].rotation.z;b.animate(.37,true,'mixing');expect(b.arms[3].rotation.z).not.toBe(before);disposeGroup(b.mesh)
 });
});
