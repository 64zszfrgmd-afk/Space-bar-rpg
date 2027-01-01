import type {NpcDefinition} from './content';
import type {Venue} from './world-data';

export type Activity = 'serving'|'cleaning'|'mixing'|'dancing'|'watching'|'checking'|'resting'|'talking'|'listening';
export const activityText:Record<Activity,string> = {
 serving:'принимает заказы',cleaning:'протирает стойку',mixing:'готовит напитки',
 dancing:'двигается в такт',watching:'наблюдает за видом',checking:'сверяется с терминалом',
 resting:'отдыхает',talking:'разговаривает с тобой',listening:'прислушивается к залу'
};
const mod=(n:number,m:number)=>((n%m)+m)%m;
const phase=(id:string)=>[...id].reduce((sum,c)=>sum+c.charCodeAt(0),0);
export function activityFor(n:Pick<NpcDefinition,'id'|'vendor'|'preference'>,worldTime:number,talking=false):Activity{
 if(talking)return 'talking';
 const tick=Math.floor((Math.max(0,Number.isFinite(worldTime)?worldTime:0)+phase(n.id)%17)/12);
 if(n.id==='borks'||n.id==='bip'||n.vendor)return (['serving','mixing','cleaning'] as const)[mod(tick,3)];
 if(n.id==='zip'||n.preference==='music')return tick%3===2?'listening':'dancing';
 if(n.preference==='stars')return tick%3===2?'resting':'watching';
 if(n.preference==='logic')return tick%3===1?'listening':'checking';
 return tick%3===1?'listening':'resting';
}
export function roomMood(venue:Pick<Venue,'kind'|'theme'>,time:number){
 const t=Math.max(0,Number.isFinite(time)?time:0);
 if(venue.kind==='cabin')return {label:'Тихий режим',pulse:0.35,colour:'#f3c48b'};
 if(venue.kind==='club'){
  const peak=Math.floor(t/28)%2===0;
  return {label:peak?'Танцпол в разгаре':'Перерыв между сетами',pulse:peak?.95:.48,colour:venue.theme==='ocean'?'#64d2ff':'#d7a2ff'};
 }
 const busy=Math.floor(t/36)%2===0;
 return {label:busy?'Вечерняя смена':'Спокойный час',pulse:busy?.58:.32,colour:venue.theme==='ocean'?'#83e6e5':venue.theme==='cloud'?'#f6deb3':'#ffc28b'};
}
