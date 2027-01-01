import {travelAccess,hasPass,docksOpen} from '../game/access';
import {Dialog} from './dialog';
import type {NpcDefinition} from '../game/content';
import {journalEntries,filterJournal,journalStatusLabels,journalNpcName,journalVenueName,type JournalFilter} from '../game/journal';
import {venues,venueById,species,localJobs,worldItems} from '../game/world-data';
import {storyHints,advanceStory,type StoryAction} from '../game/story';
import {acceptJob,claimJob,deliverJob,canTravel,addJobProgress} from '../game/world';
import {socialOffer} from '../game/profile';
import {signalTitle,signalState,signalOpening,signalClues,beginSignal,findSignalClue,signalReveal,decideSignal,signalEnding,type SignalChoice} from '../game/signal';
import {meet} from '../game/social';
import type {GameState,VenueId,Quality} from '../game/types';
import type {HeroProfile} from '../world/hero';
import {HeroEditor} from './hero-editor';
interface Hooks {state:()=>GameState;dialog:Dialog;close:()=>void;menu:()=>void;talk:(n:NpcDefinition)=>void;changed:(message:string)=>void;go:(id:VenueId)=>boolean;approach:(id:NpcDefinition['id'])=>void;hero:(patch:Partial<HeroProfile>)=>boolean;heroPreview:()=>HTMLCanvasElement;quality:()=>void;rhythm:()=>void;onFloor:()=>boolean;dance:()=>boolean}
export class HistoryUI {
 constructor(private h:Hooks){}
 private back(){this.h.dialog.choice('Назад в меню',this.h.menu,false,'menu-back')}
 npc(n:NpcDefinition){
  const s=this.h.state(),d=this.h.dialog;
  d.text(`Настроение собеседника: ${Math.round(s.npcMoods[n.id]??50)}/100`);
  const story=(label:string,action:StoryAction,text:string)=>d.choice(label,()=>{if(advanceStory(s,action)){if(n.id==='lyra')meet(s,'lyra');this.h.changed(text)}this.h.talk(n)},false,'story-'+action);
  if(n.id==='borks'&&s.story===0)story('Куда делся мой корабль?','borks','Боркс: «Ты заключил сделку с цивилизацией складных стульев. Они обещали не складывать корабль. Зип всё видел».');
  if(n.id==='zip'&&s.story===1)story('Ты видел вчерашнюю сделку?','witness','Зип: «Твой пропуск танцевал лучше тебя. А Лира знала, чем всё закончится. Спроси её у окна».');
  if(n.id==='lyra'&&s.story===2)story('Лира? Зип отправил меня к тебе.','lyra','Лира: «Корабль на месте. Исчезла лишь твоя уверенность. Хочешь расшифровать подсказку?»');
  if(n.id==='lyra'&&s.story===3)story('Что означает сделка и где пропуск?','clue','Лира: «Там, где отдыхала твоя спина, отдыхает и пропуск. Или спроси Миру-7: она умеет восстанавливать цифровые копии».');
  if(n.id==='mira'&&s.story===4)d.choice('Восстановить цифровой пропуск',()=>{d.show('Мира-7 · проверка личности','Что не становится меньше, если поделиться с другом?');d.choice('Радость',()=>{advanceStory(s,'digital');this.h.changed('Мира-7: «Ответ принят. Пропуск восстановлен. Идите к выходу за DJ-пультом».');this.h.talk(n)},false,'digital-answer');d.choice('Мой неоплаченный счёт',()=>{this.h.changed('Мира-7: «Хорошая попытка. Попробуем более дружелюбный ответ».');this.h.talk(n)});d.choice('Вернуться к разговору',()=>this.h.talk(n))},false,'digital-pass');
  const signal=signalState(s);
  if(n.id==='borks'&&signal.status==='available')d.choice('Странный чек · '+signalTitle,()=>{d.show(signalTitle,signalOpening);d.choice('Узнать, что происходит',()=>{if(beginSignal(s,n.id))this.h.changed('Глава II началась. Три следа добавлены в журнал.');this.h.talk(n)},false,'signal-start');d.choice('Позже',()=>this.h.talk(n))},false,'signal-open');
  if(signal.status==='active'){const clue=signalClues.find(c=>c.npc===n.id&&!signal.clues.some(found=>found.id===c.id));
   if(clue)d.choice('След сигнала · '+clue.topic,()=>{d.show(clue.topic,clue.line);d.choice('Запомнить след',()=>{if(findSignalClue(s,clue.id,n.id))this.h.changed('След сигнала записан в журнал.');this.h.talk(n)},false,'signal-clue-'+clue.id);d.choice('Вернуться',()=>this.h.talk(n))},false,'signal-inspect-'+clue.id);
  }
  if(n.id==='il'&&signal.status==='ready')d.choice('Сопоставить три следа',()=>{d.show(signalTitle,signalReveal);
   for(const [choice,label] of [['broadcast','Предупредить все бары'],['private','Передать координаты только Борксу']] as [SignalChoice,string][])d.choice(label,()=>{if(decideSignal(s,n.id,choice)){this.h.changed('Глава II завершена · +60 ◈, репутация +3');d.show('Сигнал отправлен',signalEnding[choice]);d.text('Решение сохранено. Продолжение расследования — следующая глава.');d.choice('До встречи',this.h.close,false,'signal-finish')}else this.h.talk(n)},false,'signal-choice-'+choice);
   d.choice('Подумать ещё',()=>this.h.talk(n));
  },false,'signal-reveal');
  for(const job of localJobs){const q=s.jobs[job.id];
   if(job.owner===n.id){
    if(q.status==='new')d.choice(`Задание «${job.name}» · ${job.reward} ◈`,()=>{d.show(job.name,job.description);d.choice('Берусь!',()=>{if(acceptJob(s,job.id))this.h.changed('Задание принято: '+job.name);this.h.talk(n)},s.story!==6,'job-accept-'+job.id);d.choice('Пока не готов',()=>this.h.talk(n))},false,'job-'+job.id);
    else if(q.status==='active')d.text(`${job.name}: ${Math.floor(q.progress)}/${job.target}. ${job.description}`);
    else if(q.status==='ready')d.choice(`Завершить «${job.name}» · +${job.reward} ◈`,()=>{if(claimJob(s,job.id,n.id))this.h.changed('Задание выполнено. Репутация +3!');this.h.talk(n)},false,'job-claim-'+job.id);
   }
   if(job.deliverTo===n.id&&q.status==='active')d.choice('Передать: '+job.name,()=>{if(deliverJob(s,job.id,n.id))this.h.changed('Доставка принята. Вернись к заказчику за наградой.');this.h.talk(n)},false,'job-deliver-'+job.id);
  }
  if(s.met.includes(n.id))for(const kind of ['dance','flirt'] as const)d.choice(kind==='dance'?'Пригласить на танец':'Флиртовать',()=>{const result=socialOffer(s,n.id,kind,n.preference??(n.id==='zip'?'music':'quiet'),n.flirtable);this.h.changed(result.text);this.h.talk(n)},false,'offer-'+kind);
  if(s.buzz>=60)d.choice('Спросить, почему гравитация сегодня косая',()=>{d.show(n.name,'Гравитация: «Я сегодня вообще-то по расписанию». Собеседник тактично предлагает воды.');d.choice('Пожалуй, возьму воды',()=>this.h.talk(n))});
 }
 addMenu(){const d=this.h.dialog,s=this.h.state();d.text(`${s.hero.name} · ${species.find(x=>x.id===s.hero.species)!.name} · репутация ${s.reputation}/100`);d.choice('Карта планет и заведений',()=>this.map(),false,'map');d.choice('Герой: вид, имя и аксессуары',()=>this.appearance(),false,'appearance');d.choice('Журнал заданий и инвентарь',()=>this.journal(),false,'journal');d.choice('Звук и качество графики',()=>this.settings(),false,'settings');d.choice('Ритм-игра · восемь ударов',this.h.rhythm,!this.h.onFloor(), 'rhythm-start');d.text('Для ритм-игры подойди на светящийся танцпол. Онлайн пока не реализован.');}
 map(){const d=this.h.dialog,s=this.h.state();d.show('Карта путешественника',docksOpen(s)?'Доки открыты. Все маршруты бесплатны.':hasPass(s)?'Пропуск есть, осталось предъявить его.':'Пропуска пока нет. '+storyHints[s.story]);
  if(hasPass(s)&&!docksOpen(s))d.choice('Предъявить пропуск и открыть доки',()=>{if(advanceStory(s,'exit'))this.h.changed('Пропуск принят, доки открыты. Награда выдаётся один раз.');this.map()},false,'validate-pass');
  if(!hasPass(s)&&!docksOpen(s)){const helper=(['borks','zip','lyra','lyra','mira'] as const)[Math.min(s.story,4)];d.choice('Подойти к тому, кто поможет с пропуском',()=>this.h.approach(helper),false,'pass-help')}
  for(const v of venues){const access=travelAccess(s,v.id);const b=d.choice(`${s.venue===v.id?'● ':s.visited.includes(v.id)?'✓ ':''}${v.planet} · ${v.name}\n${access.allowed?v.description:'Проверить ограничение: '+access.message}`,()=>{this.h.go(v.id)},false,'travel-'+v.id);b.dataset.locked=String(!access.allowed)}this.back();
 }
 journal(filter?:JournalFilter){
  const d=this.h.dialog,s=this.h.state(),entries=journalEntries(s);
  const active=filterJournal(entries,'active'),available=filterJournal(entries,'available'),done=filterJournal(entries,'done');
  const current=filter??(active.length?'active':available.length?'available':'done');
  d.show('Бортовой журнал',`Текущая локация: ${venueById(s.venue).name} · выполнено ${done.length}/${entries.length}`);d.panel('journal');
  const tabs=document.createElement('nav');tabs.className='journal-tabs';tabs.setAttribute('aria-label','Фильтр заданий');d.element(tabs);
  for(const [id,label,count] of [['active','Активные',active.length],['available','Новые',available.filter(e=>e.status==='available').length],['done','Готовые',done.length]] as const){
   const tab=d.choice(`${label} ${count}`,()=>this.journal(id),false,'journal-filter-'+id);tab.setAttribute('aria-pressed',String(current===id));tabs.append(tab);
  }
  const visible=filterJournal(entries,current);
  if(!visible.length)d.text(current==='active'?'Нет активных заданий. Загляни во вкладку «Новые».':'Здесь пока нет заданий.');
  for(const entry of visible){
   const card=document.createElement('article');card.className='journal-card';card.dataset.questId=entry.id;card.dataset.status=entry.status;
   const header=document.createElement('div');header.className='journal-card-header';const title=document.createElement('h3');title.textContent=entry.title;
   const badge=document.createElement('span');badge.className='journal-badge';badge.textContent=journalStatusLabels[entry.status];header.append(title,badge);card.append(header);
   const meta=document.createElement('p');meta.className='journal-meta';meta.textContent=`${journalVenueName(entry.venue)} · ${entry.status==='done'?'Получено':'Награда'} ${entry.reward} ◈`;card.append(meta);
   const objective=document.createElement('p');objective.textContent=entry.objective;card.append(objective);
   if(entry.progress&&['active','ready'].includes(entry.status)){
    const progress=document.createElement('progress');progress.max=entry.progress.max;progress.value=entry.progress.value;progress.setAttribute('aria-label',entry.title+': '+entry.progress.label);card.append(progress);
    const label=document.createElement('small');label.className='journal-progress';label.textContent=entry.progress.label;card.append(label);
   }
   d.element(card);
   if(entry.status==='done'||entry.status==='locked')continue;
   if(entry.venue!==s.venue){const access=travelAccess(s,entry.venue);const button=d.choice('Перейти в «'+journalVenueName(entry.venue)+'»',()=>this.h.go(entry.venue),!access.allowed,'journal-travel-'+entry.id);card.append(button);if(!access.allowed){const reason=document.createElement('p');reason.textContent=access.message;card.append(reason)}}
   else if(entry.npc){const button=d.choice('Подойти: '+journalNpcName(entry.npc),()=>this.h.approach(entry.npc!),false,'journal-approach-'+entry.id);card.append(button)}
   else if(entry.map){const button=d.choice('Открыть карту и предъявить пропуск',()=>this.map(),false,'journal-map-'+entry.id);card.append(button)}
  }
  const summary=document.createElement('section');summary.className='journal-inventory';const h=document.createElement('h3');h.textContent='Инвентарь и путешествия';summary.append(h);d.element(summary);
  d.text('Инвентарь: '+(s.inventory.map(id=>id==='station-pass'?'Пропуск станции':id.startsWith('parcel:')?'Посылка: '+(localJobs.find(q=>q.id===id.slice(7))?.name??'неизвестная'):worldItems.find(i=>i.id===id)?.name??'Памятная находка').join(', ')||'пусто'));d.text(`Знакомства: ${s.met.length}. Посещено мест: ${s.visited.length}/${venues.length}. Лучший ритм: ${s.rhythm.best}/800.`);this.back();
 }
 appearance(){new HeroEditor(this.h).show()}
 settings(){const d=this.h.dialog,s=this.h.state();d.show('Настройки','Качество меняет разрешение 3D. Музыка включается отдельной кнопкой после нажатия.');
  for(const [id,title] of [['auto','Автоматически'],['low','Экономное'],['balanced','Среднее'],['high','Высокое']] as [Quality,string][])d.choice(`${s.settings.quality===id?'✓ ':''}${title}`,()=>{s.settings.quality=id;this.h.quality();this.h.changed('Настройка графики сохранена.');this.settings()},false,'quality-'+id);
  const volume=d.field('Громкость музыки',String(s.settings.volume),'range');volume.min='0';volume.max='1';volume.step='.05';d.choice('Сохранить громкость',()=>{s.settings.volume=Number(volume.value);this.h.changed('Громкость сохранена.');this.settings()},false,'volume-save');this.back();
 }
 terminal(){const d=this.h.dialog,s=this.h.state();d.show('Звёздный терминал','Что остаётся нашим и становится больше, если отдать это другу?');for(const [answer,correct] of [['Радость',true],['Счёт за парковку',false],['Расстояние до дома',false]] as const)d.choice(answer,()=>{if(correct&&s.venue==='echo'&&addJobProgress(s,'stars',1))this.h.changed('Терминал доволен. Вернись к Илю.');else this.h.changed(correct?'Сначала возьми задание у Иля.':'Звёзды дружно подмигнули: попробуй ещё раз.');this.h.close()},false,correct?'stars-answer':'stars-wrong');d.choice('Отойти',this.h.close)}
}
