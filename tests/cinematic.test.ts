import {describe,it,expect} from 'vitest';
import {cinematicProfile,seededRandom} from '../src/world/cinematic';
import {venues} from '../src/game/world-data';
import {createHeroModel,heroGeometry} from '../src/world/hero';
import {freshState} from '../src/game/storage';
import {disposeGroup} from '../src/world/aliens';
describe('cinematic visual assets',()=>{
 it('defines four distinct lighting profiles across nine rooms',()=>{expect(venues).toHaveLength(9);expect(new Set(venues.map(v=>cinematicProfile(v).fog)).size).toBe(4);for(const v of venues)for(const colour of Object.values(cinematicProfile(v)))expect(colour).toMatch(/^#[0-9a-f]{6}$/)});
 it('generates repeatable random values without global state or invalid gradients',()=>{const a=seededRandom(198),b=seededRandom(198),c=seededRandom(199);const vals=Array.from({length:1024},()=>a());expect(vals.every(v=>v>=0&&v<1)).toBe(true);expect(vals).toEqual(Array.from({length:1024},()=>b()));expect(vals).not.toEqual(Array.from({length:1024},()=>c()));});
 it('keeps the new hero geometry deterministic despite the cinematic scene',()=>{for(const [species,signature] of [['human','0267ad61'],['crystal','c3f5a8fc'],['mycelian','0a4fd626'],['orbion','8c9bb986'],['ribbon','cbe51919']] as const){const model=createHeroModel({...freshState().hero,species});expect(heroGeometry(model).signature).toBe(signature);disposeGroup(model)}});
});
