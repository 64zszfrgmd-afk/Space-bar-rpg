type Point={x:number;y:number};
/** Canvas-only gesture routing. A multi-touch sequence can never become an NPC tap. */
export class CameraGesture {
 private points=new Map<number,Point>();
 private start:Point|null=null;
 private multi=false;
 private moved=false;
 get count(){return this.points.size}
 begin(id:number,x:number,y:number){
  if(this.points.has(id))return false;
  if(!this.points.size){this.start={x,y};this.multi=false;this.moved=false}
  this.points.set(id,{x,y});if(this.points.size>1)this.multi=true;return true;
 }
 move(id:number,x:number,y:number){
  const old=this.points.get(id);if(!old)return null;
  const pair=[...this.points.keys()].slice(0,2);
  const gap=()=>{const a=this.points.get(pair[0])!,b=this.points.get(pair[1])!;return Math.hypot(a.x-b.x,a.y-b.y)};
  const before=pair.length===2?gap():0;this.points.set(id,{x,y});
  if(this.points.size===1){
   if(this.start&&Math.hypot(x-this.start.x,y-this.start.y)>=10)this.moved=true;
   return this.multi?null:{dx:x-old.x,dy:y-old.y,zoom:0};
  }
  if(!pair.includes(id))return null;
  const after=gap();
  return {dx:0,dy:0,zoom:before>=8&&after>=8?Math.log(after/before):0};
 }
 end(id:number,x:number,y:number,cancel=false){
  if(!this.points.has(id))return false;
  const tap=!cancel&&!this.multi&&!this.moved&&this.points.size===1&&!!this.start&&Math.hypot(x-this.start.x,y-this.start.y)<10;
  this.points.delete(id);if(this.points.size===0)this.reset();return tap;
 }
 reset(){this.points.clear();this.start=null;this.multi=false;this.moved=false}
}
export const MIN_ZOOM=.68,MAX_ZOOM=2.5;
export class SmoothZoom{
 target=1;current=1;
 adjust(logDelta:number){if(Number.isFinite(logDelta))this.target=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,this.target*Math.exp(Math.max(-2,Math.min(2,logDelta)))))}
 tick(dt:number){this.current+=(this.target-this.current)*(1-Math.exp(-Math.max(0,dt)*12));return this.current}
}
export function cameraFov(base:number,scale:number){return Math.max(29,Math.min(105,Math.atan(Math.tan(base*Math.PI/360)/scale)*360/Math.PI))}
