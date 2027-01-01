import {describe,it,expect} from 'vitest';
import {activityFor,roomMood} from '../src/game/ambience';
import {npcDefinitions} from '../src/game/content';
import {venues} from '../src/game/world-data';
describe('Living venues',()=>{
 it('cycles bartender tasks without changing saved game data or NPC coordinates',()=>{
  const n=npcDefinitions.find(n=>n.id==='borks')!;const before=JSON.stringify(n);
  expect(new Set([0,12,24,36].map(t=>activityFor(n,t))).size).toBe(3);
  expect(activityFor(n,12,true)).toBe('talking');expect(JSON.stringify(n)).toBe(before);
 });
 it('keeps activity role-specific and deterministic',()=>{
  const n=npcDefinitions.find(n=>n.id==='lyra')!;
  expect([0,12,24].map(t=>activityFor(n,t))).toContain('watching');
  for(const n of npcDefinitions)expect(activityFor(n,45)).toBe(activityFor(n,45));
 });
 it('changes venue atmosphere with time, bounds intensity and respects quiet cabin',()=>{
  for(const v of venues){const a=roomMood(v,0),b=roomMood(v,40);expect(a.pulse).toBeGreaterThan(0);expect(a.pulse).toBeLessThanOrEqual(1);if(v.kind==='cabin')expect(a).toEqual(b);else expect(a.label).not.toBe(b.label)}
 });
});
