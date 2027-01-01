import {describe,it,expect} from 'vitest';
import {freshState,normalizeState} from '../src/game/storage';
import {beginSignal,decideSignal,findSignalClue,signalClues,signalState} from '../src/game/signal';
import {journalEntries} from '../src/game/journal';
import {npcDefinitions} from '../src/game/content';
import {conversation,replyToResident} from '../src/game/conversation';
import {meet} from '../src/game/social';
const unlocked=()=>{const s=freshState();s.story=6;s.travelUnlocked=true;s.inventory.push('station-pass');return s};
describe('chapter II',()=>{
 it('is locked before docks; refuses wrong NPC and wrong location',()=>{
  const s=freshState();expect(beginSignal(s,'borks')).toBe(false);expect(signalState(s).status).toBe('locked');
  s.story=6;s.travelUnlocked=true;expect(beginSignal(s,'zip')).toBe(false);s.venue='rust';expect(beginSignal(s,'borks')).toBe(false);expect(s.decisions).toEqual([]);
 });
 for(const choice of ['broadcast','private'] as const)it('collects evidence in any order, records '+choice+' once, preserving prior progress',()=>{
  let s=unlocked();s.quests.party='done';s.credits=321;s.decisions.push('docks:open','pass:digital');
  expect(beginSignal(s,'borks')).toBe(true);expect(beginSignal(s,'borks')).toBe(false);
  expect(journalEntries(s).find(q=>q.id==='signal')).toMatchObject({status:'active',npc:'koro',progress:{value:0,max:3}});
  expect(decideSignal(s,'il',choice)).toBe(false);expect(findSignalClue(s,'sunset','koro')).toBe(false);
  for(const c of [...signalClues].reverse()){
    s.venue=c.venue;expect(findSignalClue(s,c.id,c.npc)).toBe(true);expect(findSignalClue(s,c.id,c.npc)).toBe(false);
    s=normalizeState(JSON.parse(JSON.stringify(s)))!;
  }
  expect(signalState(s).status).toBe('ready');expect(journalEntries(s).find(q=>q.id==='signal')).toMatchObject({status:'ready',npc:'il',venue:'echo'});
  s.venue='echo';expect(decideSignal(s,'oro',choice)).toBe(false);expect(decideSignal(s,'il',choice)).toBe(true);expect(decideSignal(s,'il',choice==='private'?'broadcast':'private')).toBe(false);
  s=normalizeState(JSON.parse(JSON.stringify(s)))!;expect(signalState(s)).toMatchObject({status:'done',choice});expect(s.credits).toBe(381);expect(s.reputation).toBe(3);expect(s.quests.party).toBe('done');expect(s.decisions).toContain('pass:digital');
 });
 it('the journal is read-only and points to a missing clue',()=>{const s=unlocked();beginSignal(s,'borks');s.venue='rust';findSignalClue(s,'sunset','koro');const before=structuredClone(s);expect(journalEntries(s).find(q=>q.id==='signal')).toMatchObject({npc:'myxa',venue:'plankton',progress:{value:1,max:3}});expect(s).toEqual(before)});
});
describe('resident conversations',()=>{
 it('all 23 residents have original topics',()=>{const s=unlocked();const chats=npcDefinitions.map(n=>conversation(s,n));expect(chats).toHaveLength(23);expect(new Set(chats.map(c=>c.topic)).size).toBe(23);expect(new Set(chats.map(c=>c.line)).size).toBe(23)});
 it('remembers a conversation across reload and limits effects to once a day',()=>{
  let s=unlocked();const b=npcDefinitions.find(n=>n.id==='borks')!;expect(replyToResident(s,b,'listen').changed).toBe(false);meet(s,b.id);
  const credits=s.credits;expect(replyToResident(s,b,'listen').changed).toBe(true);expect(s.relations.borks.points).toBe(2);expect(s.credits).toBe(credits);
  s=normalizeState(JSON.parse(JSON.stringify(s)))!;expect(conversation(s,b).used).toBe(true);expect(replyToResident(s,b,'joke').changed).toBe(false);
  s.worldTime=480;expect(conversation(s,b).line).toContain('выслушал');expect(replyToResident(s,b,'joke').changed).toBe(true);expect(s.relations.borks.points).toBe(2);expect(s.decisions.filter(d=>d.startsWith('chat:borks:'))).toHaveLength(1);
 });
 it('respects location and preferences',()=>{const s=unlocked(),zip=npcDefinitions.find(n=>n.id==='zip')!;meet(s,zip.id);s.venue='rust';expect(replyToResident(s,zip,'joke').changed).toBe(false);s.venue='nebula';expect(replyToResident(s,zip,'joke').changed).toBe(true);expect(s.relations.zip.points).toBe(2)});
});
