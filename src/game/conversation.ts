import type {GameState,NpcId} from './types';
import type {NpcDefinition} from './content';
import {bound} from './types';
import {addFriendship,currentDay} from './social';
import {activityFor} from './ambience';
export type Reply='listen'|'joke'|'share';
const topics:Record<NpcId,[string,string]> = {
 bip:['старые рецепты','На старом меню осталось пятно от первой туманности. Не отмываю: это память.'],
 zora:['путешествия','Сегодня я трижды пересчитала маршрут. Иногда легче найти звезду, чем место, куда хочется вернуться.'],
 quik:['растения','Кактус снова повернулся к колонке. Думаю, у него появилась любимая песня.'],
 plukh:['отпуск','Первый вечер без дворца. Даже не знаю, что делать с таким количеством свободного времени.'],
 borks:['вечернюю смену','Шесть рук помогают при наплыве гостей, но слушать всё равно приходится одним сердцем.'],
 zip:['танцпол','Знаешь, иногда лучший танец — тот, в котором никто не смотрит на ноги.'],
 lyra:['дальние звёзды','На моей карте всё больше знакомых мест. Может, это и есть путешествие?'],
 grog:['корабли','На стоянке попросили назвать габариты корабля. Я назвал настроение капитана. Не приняли.'],
 mira:['чувства','Пытаюсь понять, почему гости вспоминают хороший вечер чаще, чем его стоимость.'],
 tick:['музыку','Я подбираю следующую паузу. Иногда тишина важнее самого удачного бита.'],
 vella:['гравитацию','Здесь притяжение слабое, а желание остаться — сильное. Прекрасный научный парадокс.'],
 rusk:['буксир','Сегодня корпус скрипнул от ветра. Я знаю каждый такой звук с тех пор, когда он ещё летал.'],
 koro:['закаты','У дюн есть цвет, который можно увидеть только несколько секунд. Я берегу эти секунды.'],
 zhu:['смену','До конца смены осталось три заказа и один неразрешимый спор с автоматом.'],
 paf:['курьерские истории','Однажды письмо ждало получателя сто лет. А получатель всё это время ждал письмо.'],
 nai:['океан','За стеклом сейчас проходит стая. Обычно гости её не замечают, а жаль.'],
 myxa:['кораллы','Один коралл сегодня светился не так, как обычно. У него, наверное, тоже бывают разные дни.'],
 om:['тишину','Послушай промежуток между двумя звуками. Вот там у меня любимое место.'],
 yul:['эхо','У эха великолепная память на ошибки. Оно повторяет их точнее, чем успехи.'],
 aori:['чай','Чай получается нежнее, если не торопить воду. С гостями похожая история.'],
 qbit:['письма','Я люблю доставлять не посылки, а момент, когда человек узнаёт знакомый почерк.'],
 il:['созвездия','Звезда кажется одинокой только с нашего расстояния. Вблизи у неё целая система.'],
 oro:['пространство','Распрямил сегодня одну складку карты. За ней оказался старый маршрут к другу.'],
};
const marker=(id:NpcId)=>'chat:'+id+':';
function memory(s:GameState,id:NpcId){const entry=s.decisions.find(d=>d.startsWith(marker(id)));if(!entry)return null;const [day,reply]=entry.slice(marker(id).length).split(':');return {day:Number(day),reply:reply as Reply}}
export function conversation(s:GameState,n:Pick<NpcDefinition,'id'|'vendor'|'preference'>){
 const [topic,line]=topics[n.id],previous=memory(s,n.id),today=currentDay(s),activity=activityFor(n,s.worldTime),busy=activity==='serving'||activity==='mixing',mood=s.npcMoods[n.id]??50;
 const context=previous?.day===today?'Мы сегодня уже поговорили.':previous?(previous.reply==='listen'?'Помню, ты тогда внимательно выслушал.':previous.reply==='joke'?'Вспомнил нашу прошлую шутку.':'Помню, ты поделился своей историей.'):'';
 const intro=busy?'Дай минутку, закончу заказ.':mood<35?'Сегодня непростой день.':mood>=75?'Как приятно тебя видеть!':'';
 return {topic,line:[context,intro,line].filter(Boolean).join(' '),used:previous?.day===today};
}
export function replyToResident(s:GameState,n:NpcDefinition,reply:Reply):{text:string;changed:boolean}{
 if(!s.met.includes(n.id)||s.venue!==(n.venue??'nebula')||conversation(s,n).used)return {text:'Давай оставим немного новостей на следующий день.',changed:false};
 const preference=n.preference??'quiet',match=reply==='listen'||reply==='joke'&&preference==='music'||reply==='share'&&(preference==='stars'||preference==='logic');
 s.decisions=s.decisions.filter(d=>!d.startsWith(marker(n.id)));s.decisions.push(marker(n.id)+currentDay(s)+':'+reply);
 if(match){addFriendship(s,n.id,1);s.npcMoods[n.id]=bound((s.npcMoods[n.id]??50)+3);s.mood=bound(s.mood+2)}
 return {changed:true,text:match?(reply==='listen'?'Спасибо, что выслушал. Не каждый гость находит для этого время.':reply==='joke'?'Ха! Вот это в моём духе. Теперь вечер точно удался.':'Интересная история. Похоже, мы смотрим на мир немного похоже.'):'У нас немного разные взгляды, но я рад разговору.'};
}
