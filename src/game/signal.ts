import type {GameState,NpcId,VenueId} from './types';
export const signalTitle='Глава II · Сигнал без адреса';
const prefix='signal:';
const started=prefix+'started';
export const signalClues=[
 {id:'sunset',npc:'koro',venue:'rust',topic:'Банка с чужим закатом',line:'Коро поворачивает банку к свету. В отражении появляется знакомая стойка Боркса. «Это не мой закат. Внутри записан вечер на станции, хотя я там никогда не был».'},
 {id:'shell',npc:'myxa',venue:'plankton',topic:'Песня, которой никто не пел',line:'Микса прикладывает раковину к уху. «Слышишь? В океане звучат голоса из бара. Раковина повторяет одно и то же: станция теряет память. Кто-то пытается сохранить разговоры».'},
 {id:'letter',npc:'qbit',venue:'orbit',topic:'Письмо без обратного адреса',line:'Кью-Бит показывает конверт. «Штамп завтрашнего дня. Получатель — Последняя остановка. Внутри только координаты обсерватории и слово “Архив”. Я не отправлял его».'},
] as const;
export type SignalClue=typeof signalClues[number]['id'];
export type SignalChoice='broadcast'|'private';
const clueKey=(id:SignalClue)=>prefix+'clue:'+id;
const choiceKey=(id:SignalChoice)=>prefix+'choice:'+id;
const has=(s:GameState,key:string)=>s.decisions.includes(key);
export function signalState(s:GameState){
 const clues=signalClues.filter(c=>has(s,clueKey(c.id)));
 const choice:SignalChoice|undefined=has(s,choiceKey('broadcast'))?'broadcast':has(s,choiceKey('private'))?'private':undefined;
 const status=s.story!==6?'locked':choice?'done':!has(s,started)?'available':clues.length===signalClues.length?'ready':'active';
 return {status,clues,choice,next:signalClues.find(c=>!has(s,clueKey(c.id))) } as const;
}
export function beginSignal(s:GameState,npc:NpcId):boolean{
 if(npc!=='borks'||s.venue!=='nebula'||signalState(s).status!=='available')return false;
 s.decisions.push(started);return true;
}
export function findSignalClue(s:GameState,id:SignalClue,npc:NpcId):boolean{
 const c=signalClues.find(c=>c.id===id);
 if(!c||c.npc!==npc||s.venue!==c.venue||signalState(s).status!=='active'||has(s,clueKey(id)))return false;
 s.decisions.push(clueKey(id));return true;
}
export function decideSignal(s:GameState,npc:NpcId,choice:SignalChoice):boolean{
 if(npc!=='il'||s.venue!=='echo'||signalState(s).status!=='ready'||!['broadcast','private'].includes(choice))return false;
 s.decisions.push(choiceKey(choice));s.credits+=60;s.reputation=Math.min(100,s.reputation+3);return true;
}
export const signalOpening='Боркс на секунду прекращает протирать стойку. «Этой ночью терминал сам выдал чек: за вчера, за сегодня и за завтра. А потом пришло три сообщения от гостей, которых здесь не было. Поговори с Коро на Карамели-9, Миксой на Нереиде и Кью-Битом на Люмене. Что-то не так с памятью станции».';
export const signalReveal='Иль сопоставляет три следа. На звёздном терминале возникает архив станции: он пытается сохранить голоса перед автоматическим сбросом памяти. «Мы успели поймать сигнал. Но обнародовать его — значит предупредить всех, включая тех, кто запустил сброс. Или можно пока передать координаты только Борксу и проверить источник».';
export const signalEnding:Record<SignalChoice,string>={
 broadcast:'Иль отправляет открытый сигнал. На карте вспыхивают точки ответов из разных баров. «Нас услышали. Теперь станция знает, что мы ищем архив».',
 private:'Иль шифрует координаты и передаёт их Борксу. «Пока только мы знаем маршрут. Придётся выяснить, кто назначил сброс, прежде чем тревожить всю станцию».'
};
export function signalObjective(s:GameState):{venue:VenueId;npc?:NpcId;text:string}{
 const q=signalState(s);
 if(q.status==='locked')return {venue:'nebula',text:'Открой доки в первой главе.'};
 if(q.status==='available')return {venue:'nebula',npc:'borks',text:'Боркс получил странный чек. Поговори с ним.'};
 if(q.status==='active'&&q.next)return {venue:q.next.venue,npc:q.next.npc,text:'Собери три следа сигнала в любом порядке. Следующая подсказка: '+q.next.topic+'.'};
 if(q.status==='ready')return {venue:'echo',npc:'il',text:'Все три следа собраны. Найди Иля в «Эхе пульсара» и реши, кому сообщить об архиве.'};
 return {venue:'echo',text:q.choice==='broadcast'?'Ты предупредил заведения открытым сигналом.':'Ты передал координаты Борксу по закрытому каналу.'};
}
