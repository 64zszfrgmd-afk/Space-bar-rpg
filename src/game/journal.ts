import {npcDefinitions,questDefinitions} from './content';
import {progressQuest} from './quests';
import {storyHints} from './story';
import {signalTitle,signalState,signalObjective} from './signal';
import {localJobs,venueById,worldItems} from './world-data';
import type {GameState,NpcId,VenueId} from './types';

export type JournalStatus='active'|'available'|'ready'|'done'|'locked';
export type JournalFilter='active'|'available'|'done';
export interface JournalEntry {
 id:string; title:string; status:JournalStatus; venue:VenueId; objective:string;
 progress?:{value:number;max:number;label:string}; reward:number; npc?:NpcId; map?:boolean;
}
export const journalStatusLabels:Record<JournalStatus,string>={active:'В процессе',available:'Можно взять',ready:'Награда ждёт',done:'Выполнено',locked:'Закрыто'};
const npcVenue=(id:NpcId):VenueId=>npcDefinitions.find(n=>n.id===id)?.venue??'nebula';
export const journalNpcName=(id:NpcId)=>npcDefinitions.find(n=>n.id===id)?.name.split(' · ')[0]??id;
export const journalVenueName=(id:VenueId)=>venueById(id).name;
const status=(s:string):JournalStatus=>s==='new'?'available':s as JournalStatus;

/** Read-only projection of existing save data. Navigation does not accept or complete quests. */
export function journalEntries(s:GameState):JournalEntry[]{
 const storyDone=s.story===6;
 const story:JournalEntry={id:'story',title:'Куда делся мой корабль?',status:storyDone?'done':'active',venue:'nebula',
  objective:storyHints[s.story],progress:{value:s.story,max:6,label:`Этап ${s.story}/6`},reward:40,
  ...(storyDone?{}:s.story===5?{map:true}:{npc: (['borks','zip','lyra','lyra','mira'] as const)[s.story]})};
 const partyState=s.quests.party,partyNext:NpcId|undefined=partyState==='new'||partyState==='ready'?'zip':partyState==='active'?(!s.met.includes('zora')?'zora':!s.met.includes('quik')?'quik':undefined):undefined;
 const party:JournalEntry={id:'party',title:questDefinitions.party.name,status:status(partyState),venue:'nebula',reward:questDefinitions.party.reward,
  objective:partyState==='new'?questDefinitions.party.brief:partyState==='ready'?'Вернись к Зипу за наградой.':partyState==='done'?'Поручение Зипа завершено.':progressQuest(s,'party')+(partyNext?'':' · Потанцуй на светящемся танцполе.'),
  ...(partyNext?{npc:partyNext}:{})};
 const syrupState=s.quests.syrup,syrupLocked=syrupState==='new'&&partyState!=='done';
 const syrup:JournalEntry={id:'syrup',title:questDefinitions.syrup.name,status:syrupLocked?'locked':status(syrupState),venue:'nebula',reward:questDefinitions.syrup.reward,
  objective:syrupLocked?'Сначала выполни «Разогрей вечеринку».':syrupState==='new'?questDefinitions.syrup.brief:syrupState==='done'?'Сироп передан, награда получена.':syrupState==='ready'?'Вернись к Зипу за наградой.':progressQuest(s,'syrup'),
  ...(syrupLocked||syrupState==='done'?{}:syrupState==='new'||syrupState==='ready'||s.syrupStage===2?{npc:'zip' as const}:s.syrupStage===1?{npc:'borks' as const}:{})};
 const jobs=localJobs.map((q):JournalEntry=>{
  const saved=s.jobs[q.id],locked=saved.status==='new'&&!storyDone;
  const recipient=saved.status==='active'&&q.kind==='delivery'?q.deliverTo:undefined;
  const npc=locked||saved.status==='done'?undefined:saved.status==='new'||saved.status==='ready'?q.owner:recipient;
  const venue=recipient?npcVenue(recipient):q.venue;
  const units=q.kind==='rhythm'?' очков':q.kind==='rest'?' с':'';
  const remaining=q.kind==='collect'&&saved.status==='active'?worldItems.filter(i=>i.job===q.id&&!s.inventory.includes(i.id)).map(i=>i.name):[];
  const objective=locked?'Откроется после завершения истории с пропуском.':saved.status==='ready'?`Вернись к ${journalNpcName(q.owner)} за наградой.`:saved.status==='done'?'Задание завершено, награда получена.':saved.status==='new'?q.description:recipient?`Передай посылку: ${journalNpcName(recipient)}. Затем вернись за наградой в «${venueById(q.venue).name}».`:q.description+(remaining.length?' Осталось: '+remaining.join(', ')+'.':'');
  return {id:q.id,title:q.name,status:locked?'locked':status(saved.status),venue,objective,reward:q.reward,npc,progress:{value:Math.min(q.target,Math.max(0,Math.floor(saved.progress))),max:q.target,label:`${Math.floor(saved.progress)}/${q.target}${units}`}};
 });
 const q=signalState(s),objective=signalObjective(s);
 const signal:JournalEntry={id:'signal',title:signalTitle,status:q.status,venue:objective.venue,npc:objective.npc,objective:objective.text,reward:60,progress:{value:q.clues.length,max:3,label:'Следы сигнала: '+q.clues.length+'/3'}};
 return [story,signal,party,syrup,...jobs];
}
export function filterJournal(entries:JournalEntry[],filter:JournalFilter):JournalEntry[]{
 const allowed:Record<JournalFilter,JournalStatus[]>={active:['ready','active'],available:['available','locked'],done:['done']};
 return entries.filter(e=>allowed[filter].includes(e.status)).sort((a,b)=>allowed[filter].indexOf(a.status)-allowed[filter].indexOf(b.status));
}
