import {CameraGesture} from './camera-gesture';
export class Input {
  keys=new Set<string>(); side=0; forward=0; running=false;
  private captures=new Map<HTMLElement,number>();
  constructor(canvas:HTMLElement,joy:HTMLElement,stick:HTMLElement,run:HTMLElement,blocked:()=>boolean,look:(dx:number,dy:number)=>void,action:(code:string)=>void,tap?:(x:number,y:number)=>void,zoom?:(delta:number)=>void){
    const gesture=new CameraGesture(),canvasIds=new Set<number>();
    const release=(element:HTMLElement)=>{const id=this.captures.get(element);this.captures.delete(element);if(id!==undefined&&element.hasPointerCapture(id))element.releasePointerCapture(id);if(element===joy){this.side=0;this.forward=0;stick.style.transform=''}if(element===run){this.running=false;run.classList.remove('active')}};
    this.reset=()=>{gesture.reset();for(const id of canvasIds){if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}canvasIds.clear();this.keys.clear();for(const element of [...this.captures.keys()])release(element)};
    addEventListener('keydown',e=>{if(blocked()){if(e.code==='Escape')action(e.code);return}if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();this.keys.add(e.code);if(!e.repeat)action(e.code)});
    addEventListener('keyup',e=>this.keys.delete(e.code));
    const attach=(element:HTMLElement,update:(e:PointerEvent,first:boolean)=>void)=>{
      element.addEventListener('pointerdown',e=>{if(blocked()||this.captures.has(element)||e.button>0)return;e.preventDefault();this.captures.set(element,e.pointerId);element.setPointerCapture(e.pointerId);update(e,true)});
      element.addEventListener('pointermove',e=>{if(this.captures.get(element)===e.pointerId)update(e,false)});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,event=>{if(this.captures.get(element)===(event as PointerEvent).pointerId)release(element)});
    };
    attach(joy,e=>{const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/40,z=(e.clientY-r.top-r.height/2)/40,len=Math.max(1,Math.hypot(x,z));this.side=x/len;this.forward=z/len;stick.style.transform=`translate(${this.side*33}px,${this.forward*33}px)`});
    canvas.addEventListener('pointerdown',e=>{
      if(blocked()||e.button!==0||!gesture.begin(e.pointerId,e.clientX,e.clientY))return;
      e.preventDefault();canvasIds.add(e.pointerId);canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(blocked()||!canvasIds.has(e.pointerId))return;
      const change=gesture.move(e.pointerId,e.clientX,e.clientY);if(!change)return;
      if(change.zoom)zoom?.(change.zoom);else if(change.dx||change.dy)look(change.dx,change.dy);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,event=>{
      const e=event as PointerEvent;if(!canvasIds.delete(e.pointerId))return;
      const isTap=gesture.end(e.pointerId,e.clientX,e.clientY,name!=='pointerup');
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(isTap&&!blocked())tap?.(e.clientX,e.clientY);
    });
    canvas.addEventListener('wheel',e=>{if(blocked())return;e.preventDefault();const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);zoom?.(-pixels*.002)}, {passive:false});
    // Safari's proprietary gesture events must not scale the page instead of the scene.
    for(const name of ['gesturestart','gesturechange','gestureend'])canvas.addEventListener(name,e=>e.preventDefault(),{passive:false});
    attach(run,()=>{this.running=true;run.classList.add('active')});
    addEventListener('blur',()=>this.reset());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset()});addEventListener('pagehide',()=>this.reset());
  }
  reset:()=>void=()=>{};
  axes(){return {side:this.side+(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0),forward:this.forward+(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0)-(this.keys.has('KeyW')||this.keys.has('ArrowUp')?1:0),running:this.running||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')}}
}
