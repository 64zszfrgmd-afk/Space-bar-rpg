import {describe,it,expect} from 'vitest';
import {freshState,normalizeState} from '../src/game/storage';
import {journalEntries,filterJournal} from '../src/game/journal';
import {acceptJob,claimJob,deliverJob,travel} from '../src/game/world';
import {acceptQuest,checkQuests} from '../src/game/quests';
import {meet} from '../src/game/social';

describe('read-only quest journal',()=>{
 it('shows the story, one available party and eight locked tasks on a fresh save',()=>{
  const s=freshState(),before=structuredClone(s),entries=journalEntries(s);
  expect(entries).toHaveLength(10);expect(filterJournal(entries,'active').map(q=>q.id)).toEqual(['story']);
  expect(entries[0]).toMatchObject({npc:'borks',venue:'nebula',progress:{value:0,max:6}});
  expect(filterJournal(entries,'available').filter(e=>e.status==='available').map(e=>e.id)).toEqual(['party']);
  expect(filterJournal(entries,'done')).toHaveLength(0);expect(s).toEqual(before);
 });
 it('routes the two alternative pass stages without granting access',()=>{
  const s=freshState();s.story=4;expect(journalEntries(s)[0]).toMatchObject({npc:'mira',status:'active'});s.story=5;
  expect(journalEntries(s)[0]).toMatchObject({map:true,status:'active'});expect(s.travelUnlocked).toBe(false);expect(s.credits).toBe(120);
 });
 it('updates party hints and ranks ready quests ahead of active',()=>{
  const s=freshState();acceptQuest(s,'party');const party=()=>journalEntries(s).find(q=>q.id==='party');
  expect(party()?.npc).toBe('zora');meet(s,'zora');expect(party()?.npc).toBe('quik');meet(s,'quik');expect(party()?.npc).toBeUndefined();
  s.partyDance=15;checkQuests(s);expect(filterJournal(journalEntries(s),'active')[0]).toMatchObject({id:'party',status:'ready',npc:'zip'});
 });
 it('tracks the recipient and then quest owner across worlds without touching saves',()=>{
  let s=freshState();s.story=6;s.travelUnlocked=true;travel(s,'comet');acceptJob(s,'parcel');const entry=()=>journalEntries(s).find(q=>q.id==='parcel');
  expect(entry()).toMatchObject({status:'active',venue:'orbit',npc:'aori',progress:{value:0,max:1}});
  expect(deliverJob(s,'parcel','aori')).toBe(false);travel(s,'orbit');expect(deliverJob(s,'parcel','aori')).toBe(true);
  s=normalizeState(JSON.parse(JSON.stringify(s)))!;expect(entry()).toMatchObject({status:'ready',venue:'comet',npc:'paf',progress:{value:1,max:1}});
  expect(s.credits).toBe(120);travel(s,'comet');expect(claimJob(s,'parcel','paf')).toBe(true);expect(filterJournal(journalEntries(s),'done').map(q=>q.id)).toContain('parcel');expect(s.credits).toBe(165);
 });
 it('lists only remaining collection items and unlocks jobs after story',()=>{
  const s=freshState();s.story=6;s.travelUnlocked=true;travel(s,'plankton');acceptJob(s,'shells');s.inventory.push('shell-a');s.jobs.shells.progress=1;
  const entry=journalEntries(s).find(q=>q.id==='shells')!;expect(entry.objective).toContain('альт');expect(entry.objective).toContain('сопрано');expect(entry.objective).not.toContain('бас');
  expect(filterJournal(journalEntries(s),'available').find(q=>q.id==='coil')).toMatchObject({status:'available',npc:'rusk'});
 });
});
