'use strict';
function createMotion(){
 const Gift=typeof module!=='undefined'?require('./gift-choreo'):ViewerGiftChoreo;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const moods=["neutral","happy","sad","angry","surprised","love","laugh","sleepy"];
 function mood(text){
  const s=String(text||"").toLowerCase();
  if(/(?:😢|😭|😔|😞|🥺|☹|🙁|💔|:\(|\b(?:sad|sedih|nangis|galau|kecewa|menangis)\b)/u.test(s))return "sad";
  if(/(?:😡|😠|🤬|\b(?:marah|kesal|geram|ngeselin)\b)/u.test(s))return "angry";
  if(/(?:😱|😮|😲|🤯|\b(?:kaget|astaga|wow|anjay)\b)/u.test(s))return "surprised";
  if(/(?:❤️|❤|💕|😍|🥰|😘|\b(?:love|sayang|cinta)\b)/u.test(s))return "love";
  if(/(?:😂|🤣|😆|\b(?:wkwk+|haha+|ngakak|lol)\b)/u.test(s))return "laugh";
  if(/(?:😴|🥱|\b(?:ngantuk|tidur|sleepy)\b)/u.test(s))return "sleepy";
  if(/(?:😀|😃|😄|😊|😁|🥳|\b(?:senang|happy|mantap|keren|gg|yeay)\b)/u.test(s))return "happy";
  return "neutral";
 }
 const frames={idle:16,walk:32,dance:48,coins:48,hearts:32,gift:32,peek:48,levelup:32,chat:24,wave:32,jump:32,cheer:48,clap:32,spin:48,sit:16,sleep:16,panic:48,joke:32};
 for(let i=0;i<10;i++)frames["giftfx"+i]=60;
 const isGiftFx=a=>typeof a==="string"&&/^giftfx[0-9]$/.test(a);
 frames.supersaiyan=129;frames.kamehameha=109;frames.rasengan=93;frames.chidori=93;frames.genkidama=121;frames.seriouspunch=89;frames.hollowpurple=113;frames.redhawk=97;
 const powerNames=new Set(["supersaiyan","kamehameha","rasengan","chidori","genkidama","seriouspunch","hollowpurple","redhawk"]);
 const isPower=a=>powerNames.has(a);
 const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
 function powerPhase(action,t){
  t=Math.max(0,t);
  if(action==="supersaiyan"){
   const charge=smooth(0,1.65,t),burst=smooth(1.35,1.85,t)*(1-smooth(2.05,2.8,t)),fade=1-smooth(5.2,6.4,t);
   return {charge,burst,fade,aura:charge*fade,beam:0,orb:0,travel:0,gold:Math.round(4*smooth(1.35,2.1,t)*fade)/4};
  }
  if(action==="kamehameha"){
   const charge=smooth(.2,2.05,t),fire=smooth(2.05,2.35,t),fade=1-smooth(4.1,5.4,t),beam=fire*fade,orb=charge*(1-fire)*fade;
   return {charge,burst:fire*(1-smooth(2.4,3,t)),fade,aura:charge*fade,beam,orb,travel:fire,gold:fade};
  }
  if(action==="genkidama"){
   const charge=smooth(.15,2.85,t),fire=smooth(2.85,3.35,t),travel=smooth(2.9,4.3,t),fade=1-smooth(4.7,6.0,t);
   return {charge,burst:smooth(4.0,4.35,t)*fade,fade,aura:charge*fade,beam:fire*fade,orb:charge*(1-fire*.4)*fade,travel,gold:fade};
  }
  if(action==="hollowpurple"){
   const charge=smooth(.15,2.25,t),fire=smooth(2.25,2.6,t),travel=smooth(2.3,3.9,t),fade=1-smooth(4.3,5.6,t);
   return {charge,burst:fire*(1-smooth(2.65,3.3,t)),fade,aura:charge*fade,beam:fire*fade,orb:charge*(1-fire*.35)*fade,travel,gold:fade};
  }
  if(action==="seriouspunch"){
   const charge=smooth(.1,1.35,t),fire=smooth(1.35,1.58,t),travel=smooth(1.38,2.7,t),fade=1-smooth(3.2,4.4,t);
   return {charge,burst:fire*(1-smooth(1.75,2.45,t)),fade,aura:charge*fade,beam:fire*fade,orb:charge*(1-fire)*fade,travel,gold:fade};
  }
  if(action==="redhawk"){
   const charge=smooth(.15,1.55,t),fire=smooth(1.55,1.82,t),travel=smooth(1.6,3.1,t),fade=1-smooth(3.6,4.8,t);
   return {charge,burst:fire*(1-smooth(2.0,2.7,t)),fade,aura:charge*fade,beam:fire*fade,orb:charge*(1-fire*.4)*fade,travel,gold:fade};
  }
  // rasengan & chidori
  const charge=smooth(.15,1.5,t),fire=smooth(1.5,1.8,t),travel=smooth(1.55,3.0,t),fade=1-smooth(3.4,4.6,t);
  return {charge,burst:fire*(1-smooth(1.9,2.55,t)),fade,aura:charge*fade,beam:fire*fade,orb:charge*(1-fire*.3)*fade,travel,gold:fade};
 }
 const fps=action=>isPower(action)?20:isGiftFx(action)?59/3.6:action==="idle"?12:action==="walk"?32:action==="peek"?16:24;
 const poseChannels=["legL","legR","armL","armR","bob","hip","head","headScale","strideL","strideR","liftL","liftR","elbowL","elbowR","air"];
 const directions=["front","right","back","left"];
 const noNeighbors=[];
 function keyframe(action,f,n){
  const q=2*Math.PI*f/n,s=Math.sin(q),k=Math.cos(q),p={legL:0,legR:0,armL:0,armR:0,bob:0,hip:0,head:0,headScale:1,blink:false};
  if(isPower(action)){
   const t=f/20,z=powerPhase(action,t),a=z.aura,ready=z.charge*z.fade,pulse=Math.sin(t*7);
   if(action==="supersaiyan"){
    const brace=(1-smooth(1.3,1.9,t))*a,raise=smooth(1.35,2.05,t)*z.fade;
    Object.assign(p,{legL:1.6*a,legR:-1.6*a,armL:-2*brace-5.7*raise,armR:-2*brace-5.7*raise,bob:-2*brace+(2.8+.6*pulse)*raise+4*z.burst,hip:.32*pulse*a,head:-.9*brace+.5*raise});
   }else if(action==="genkidama"){
    const hold=ready*(1-z.beam),throwDown=z.beam;
    Object.assign(p,{legL:1.2*ready,legR:-1.2*ready,armL:-7.5*hold+1.5*throwDown,armR:-7.5*hold+1.5*throwDown,bob:(1.6+.5*pulse)*hold-1.5*throwDown+3*z.burst,hip:.4*pulse*hold+2.8*throwDown,head:-1.1*hold+.9*throwDown});
   }else if(action==="seriouspunch"){
    const wind=ready*(1-z.beam),strike=z.beam;
    Object.assign(p,{legL:2.6*ready,legR:-2.4*ready,armL:-2.2*wind-1.5*strike,armR:4.5*wind-7.2*strike,bob:-2.2*wind+2.5*z.burst,hip:-3.2*wind+5.2*strike,head:-.6*wind+1.1*strike});
   }else if(action==="hollowpurple"){
    const spread=ready*(1-z.beam),flick=z.beam;
    Object.assign(p,{legL:1.4*ready,legR:-1.4*ready,armL:-5.2*spread-1.8*flick,armR:-5.2*spread-6.2*flick,bob:(1.2+.4*pulse)*spread+2*z.burst,hip:-.6*spread+2.4*flick,head:-.5*spread+.6*flick});
   }else if(action==="redhawk"){
    const pull=ready*(1-z.beam),rocket=z.beam;
    Object.assign(p,{legL:2.4*ready,legR:-2.1*ready,armL:-3.2*pull+1.2*rocket,armR:5.0*pull-7.4*rocket,bob:-2.0*pull+2.8*z.burst,hip:-3.0*pull+5.0*rocket,head:-.9*pull+1.0*rocket});
   }else if(action==="rasengan"||action==="chidori"){
    const spin=ready*(1-z.beam),lunge=z.beam;
    Object.assign(p,{legL:2.3*ready,legR:-2.0*ready,armL:-3.8*spin+1.4*lunge,armR:-2.4*spin-6.6*lunge,bob:-2.4*spin+2.2*z.burst,hip:-1.8*spin+4.5*lunge,head:-.8*spin+.9*lunge});
   }else{
    Object.assign(p,{legL:2.1*ready,legR:-1.7*ready,armL:-6.4*ready+2.1*z.beam,armR:-3.5*ready-3.3*z.beam,bob:-1.8*ready+2.6*z.burst,hip:-2.1*ready+4.1*z.beam,head:-.8*ready+.8*z.beam});
   }
  }
  else if(isGiftFx(action)){Gift.pose(Number(action.slice(-1)),f/(n-1),p);}
  else if(action==="walk"){
   // Separate swing travel, foot lift and weight transfer. One contact foot stays down.
   const liftL=3.5*Math.max(0,s),liftR=3.5*Math.max(0,-s);
   Object.assign(p,{legL:-liftL,legR:-liftR,strideL:-4.8*k,strideR:4.8*k,liftL,liftR,armL:2.8*k,armR:-2.8*k,bob:.8+.8*Math.cos(2*q+.3),hip:.7*s,head:.55*Math.sin(q-.55),elbowL:.14+.12*Math.max(0,k),elbowR:.14+.12*Math.max(0,-k)});
  }
  else if(action==="dance"||action==="coins"){Object.assign(p,{legL:4*s,legR:-3*k,armL:-4-3*s,armR:-4+3*s,bob:4*Math.abs(Math.sin(2*q)),hip:3*s,head:-1.2*s});}
  else if(action==="hearts"){Object.assign(p,{hip:3.5*s,head:-1.1*s,armL:-1.5-1.4*k,armR:-1.5+1.4*k,legL:1.2*Math.max(0,s),legR:1.2*Math.max(0,-s),bob:.8*Math.abs(s)});}
  else if(action==="gift"){let lift=Math.sin(Math.PI*f/n);Object.assign(p,{armL:-6*lift,armR:-6*lift,bob:2*lift,head:.7*s});}
  else if(action==="peek"){let z=Math.min(1,f/12,(n-1-f)/12);Object.assign(p,{headScale:1+.65*(z*z*(3-2*z)),armL:-2*z,armR:-2*z,bob:z});}
  else if(action==="levelup"){Object.assign(p,{bob:5*Math.abs(s),armL:-4-2*s,armR:-4+2*s,head:s});}
  else if(action==="wave"){Object.assign(p,{armR:-5-3*s,armL:0,bob:.6*Math.abs(s),head:.2*s});}
  else if(action==="jump"){Object.assign(p,{bob:9*Math.abs(s),armL:-3*Math.abs(s),armR:-3*Math.abs(s),legL:1.2*s,legR:-1.2*s});}
  else if(action==="panic"){Object.assign(p,{legL:4*s,legR:-4*s,armL:-6-2*s,armR:-6+2*s,bob:2*Math.abs(s),hip:2*s,head:.4*k});}
  else if(action==="cheer"){Object.assign(p,{bob:7*Math.abs(s),armL:-7-2*k,armR:-7+2*k,hip:1.4*s});}
  else if(action==="clap"){Object.assign(p,{armL:-4-3*Math.abs(s),armR:-4-3*Math.abs(s),bob:1.5*Math.abs(s)});}
  else if(action==="spin"){Object.assign(p,{hip:2*s,bob:3*Math.abs(s),armL:-3,armR:-3,turn:directions[Math.floor(f/(n/4))]});}
  else if(action==="sit"||action==="sleep"){Object.assign(p,{bob:-2+.25*s,blink:action==="sleep"||f<2});}
  else if(action==="chat"){Object.assign(p,{bob:.8*Math.abs(s),armR:-2.5*Math.max(0,s),head:.65*s});}
  else if(action==="joke"){const chuckle=Math.max(0,Math.sin(3*q));Object.assign(p,{bob:.6+2.1*chuckle,hip:1.15*s,armL:-2.2-2*chuckle,armR:-3.4-.8*k,head:.45*s,blink:chuckle>.85});}
  else{Object.assign(p,{bob:.48*(1+k),head:.42*Math.sin(q-.4),hip:.28*s,armL:.35*s,armR:-.35*s});}
  p.strideL??=0;p.strideR??=0;p.air??=0;
  p.liftL??=Math.max(0,-p.legL);p.liftR??=Math.max(0,-p.legR);
  p.elbowL??=clamp(-p.armL*.035,-.18,.35);p.elbowR??=clamp(-p.armR*.035,-.18,.35);
  return p;
 }
 const sequences=Object.fromEntries(Object.entries(frames).map(([action,n])=>[action,Array.from({length:n},(_,i)=>keyframe(action,i,n))]));
 function pose(action,t,phase=0,out={}){
  if(!Object.hasOwn(sequences,action))action="idle";
  const sequence=sequences[action],n=sequence.length,idle=action==="idle";
  const time=Math.max(0,t+(idle?phase:0)),sample=time*fps(action);
  const at=action==="peek"||isGiftFx(action)||isPower(action)?Math.min(n-1,sample):sample%n,index=Math.floor(at),mix=at-index;
  const a=sequence[index],b=sequence[(index+1)%n];
  if(isGiftFx(action))Gift.pose(Number(action.slice(-1)),Math.min(1,time/3.6),out);
  else for(const channel of poseChannels)out[channel]=a[channel]+(b[channel]-a[channel])*mix;
  out.frame=index;out.blink=idle?Math.floor(time*6)%31<2:a.blink;out.turn=a.turn;if(!isGiftFx(action))delete out.air;
  return out;
 }
 // Start a recent reaction once on the external overlay, without replaying each poll.
 function reactionAge(v,p,epoch,remote=false){
  const at=Number(v.actionAt)||0,age=Math.max(0,(epoch-at)/1000);
  if(!remote)return age;
  if(p.reactionStamp!==at||p.reactionAction!==v.action){
   p.reactionStamp=at;p.reactionAction=v.action;
   p.reactionStart=at>0&&age<=5?epoch:at;
  }
  return Math.max(0,(epoch-(p.reactionStart||0))/1000);
 }
 // Presentation-only state: never changes XP, viewer identity, or connector events.
function visualReaction(v,p,epoch){
 const specs={chat:[1.25,1,false],hearts:[1.15,1,false],wave:[1.35,2,false],gift:[1.7,3,true],dance:[2.7,3,true],coins:[2.7,4,true],peek:[3,5,true],levelup:[2,3,true],jump:[1,3,true],cheer:[1.7,3,true],clap:[1.5,2,true],spin:[2,3,true],sit:[2.1,2,true],sleep:[2.7,2,true],panic:[1.6,3,true]};
 const r=p.visualReaction??={stamp:-1,seen:null,current:null,queue:[]};
 const stamp=Number(v.actionAt)||0,action=v.action,info=Object.hasOwn(specs,action)?specs[action]:null;
 const begin=e=>({...e,start:epoch,end:epoch+e.duration*1000});
 if(r.current&&epoch>=r.current.end)r.current=null;
 r.queue=r.queue.filter(e=>epoch-e.stamp<=4000);
 if(stamp!==r.stamp||action!==r.seen){
  r.stamp=stamp;r.seen=action;
  if(info&&stamp>0&&epoch-stamp<=5000){
   const next={action,stamp,duration:info[0],priority:info[1],blocksWalk:info[2]};
   if(!r.current&&r.queue.length===0)r.current=begin(next);
   else if(r.current&&next.priority>r.current.priority)r.current=begin(next);
   else if(next.priority>1&&r.current?.action!==action&&!r.queue.some(e=>e.action===action)){
    r.queue.push(next);r.queue.sort((a,b)=>b.priority-a.priority||a.stamp-b.stamp);r.queue.length=Math.min(3,r.queue.length);
   }
  }
 }
 if(!r.current&&r.queue.length)r.current=begin(r.queue.shift());
 return r.current?{action:r.current.action,age:Math.max(0,(epoch-r.current.start)/1000),blocksWalk:r.current.blocksWalk}:null;
}
function locomotionPose(target,walk,action){
 if(walk){
  target.legL=walk.legL;target.legR=walk.legR;target.strideL=walk.strideL;target.strideR=walk.strideR;target.liftL=walk.liftL;target.liftR=walk.liftR;
  target.bob=walk.bob+target.bob*.25;target.hip=walk.hip;
  if(action!=="wave")target.armL=walk.armL+target.armL*.65;else target.armL=walk.armL;
  if(action!=="wave"&&action!=="chat")target.armR=walk.armR+target.armR*.65;
 }
 return target;
}
function blendPose(p,target,action,dt,walking=false){
 const out=p.renderedPose??={};
 const channels=["legL","legR","armL","armR","bob","hip","head","headScale","strideL","strideR","liftL","liftR","elbowL","elbowR","air","sittingBlend"];
 const stride=walking||action==="walk";
 const desired={...target,strideL:(action==="dance"||isGiftFx(action)||stride)&&Number.isFinite(target.strideL)?target.strideL:stride?(target.legL||0)*.58:0,strideR:(action==="dance"||isGiftFx(action)||stride)&&Number.isFinite(target.strideR)?target.strideR:stride?(target.legR||0)*.58:0,liftL:Number.isFinite(target.liftL)?target.liftL:Math.max(0,-(target.legL||0)),liftR:Number.isFinite(target.liftR)?target.liftR:Math.max(0,-(target.legR||0)),air:(action==="dance"||isGiftFx(action))&&Number.isFinite(target.air)?target.air:(isGiftFx(action)||isPower(action)||["jump","cheer","levelup","dance","coins"].includes(action))?Math.max(0,target.bob||0):0,sittingBlend:target.sitting?1:0};
 const blend=1-Math.exp(-Math.max(0,Math.min(.1,dt))*(p.renderAction===action?27:15));
 for(const channel of channels){const fallback=channel==="headScale"?1:0;const value=Number.isFinite(desired[channel])?desired[channel]:fallback;out[channel]=Number.isFinite(out[channel])?out[channel]+(value-out[channel])*blend:value;}
 p.renderAction=action;out.frame=target.frame;out.turn=target.turn;out.blink=!!target.blink;out.talk=!!target.talk;
 out.gesture=!!target.gesture||Math.abs(out.armL)>.2||Math.abs(out.armR)>.2;out.sitting=out.sittingBlend>.5;
 return out;
}
 function spaceValue(value){return clamp(Number.isFinite(Number(value))&&value!=null?Number(value):55,0,100)}
 function crowdArea(w,h,scale,count=1,spacing=55){
  const pad=Math.min(w/2-1,Math.max(18,26*scale)),floor=h-35;
  const available=Math.max(0,w-2*pad),span=Math.min(available,Math.max(115,Math.min(w*.78,110+Math.max(1,count)*24*scale)));
  const depth=Math.min(Math.max(40,h*.30),Math.max(55,Math.min(145,35+count*4*scale)));
  const top=Math.min(floor,Math.max(46*scale+6,floor-depth));
  const r=(20+spaceValue(spacing)*.27)*scale;
  const density=Math.min(1,Math.sqrt(Math.max(1,span*(floor-top))/(Math.max(1,count)*r*r*.85)));
  return {left:(w-span)/2,right:(w+span)/2,top,floor,pad,rx:Math.max(8,r*density),ry:Math.max(6,r*.65*density)};
 }
 function proximity(dx,dy,rx,ry){
  if(Math.abs(dx)>=rx||Math.abs(dy)>=ry)return 0;
  const x=dx/rx,y=dy/ry,d=x*x+y*y;
  return d<1?(1-Math.sqrt(d))**2:0;
 }
 function crowdCost(x,y,neighbors,area,targets=true,self=null){
  let cost=0;const {rx,ry}=area;
  for(const n of neighbors){if(!n?.ready||n===self)continue;
   cost+=proximity(x-n.x,y-n.y,rx,ry)*3;
   if(targets&&n.walking&&Number.isFinite(n.tx)&&Number.isFinite(n.ty))cost+=proximity(x-n.tx,y-n.ty,rx,ry)*2;}
  return cost;
 }
 function chooseSpot(p,area,neighbors,random=Math.random,spawn=false,roam=false){
  const {left,right,top,floor,rx,ry}=area;let best=null,score=Infinity;
  const consider=(x,y)=>{x=clamp(x,left,right);y=clamp(y,top,floor);
   const travel=spawn?0:Math.hypot(x-p.x,y-p.y);
   const distance=travel/Math.max(1,rx);
   const travelCost=spawn?0:roam?Math.abs(distance-3.2)*.27:distance*.12+Math.max(0,.35-distance)*.7;
   const value=crowdCost(x,y,neighbors,area,true,p)+travelCost;
   if(value<score){score=value;best={x,y}}};
  // Nearby alternatives first; wider alternatives only when the area is crowded.
  if(!spawn)for(let ring=1;ring<=3;ring++)for(let j=0;j<8;j++){const theta=(j+random()*.30)*Math.PI/4;consider(p.x+Math.cos(theta)*rx*ring*.75,p.y+Math.sin(theta)*ry*ring*.75);}
  for(let i=0;i<12;i++)consider(left+random()*(right-left),top+random()*(floor-top));
  for(let y=0;y<3;y++)for(let x=0;x<5;x++)consider(left+(right-left)*(x+.5)/5,top+(floor-top)*(y+.5)/3);
  return best;
 }
 // Predictive local steering. Keep the route; prefer passing on the right relative
 // to each actor's heading so head-on encounters do not oscillate left/right.
 function avoidStep(p,target,step,neighbors,radius,valid=()=>true){
  const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
  if(!Number.isFinite(d)||d<.001||step<=0)return {x:p.x,y:p.y,blocked:true};
  step=Math.min(step,d);radius=Math.max(4,radius||12);
  const ux=dx/d,uy=dy/d,near=[],look=Math.min(d,radius*2.5);
  for(const n of neighbors||[]){
   if(n===p||!n.ready||!Number.isFinite(n.x)||!Number.isFinite(n.y))continue;
   const ox=n.x-p.x,oy=n.y-p.y,dist=Math.hypot(ox,oy);
   if(dist>radius*3.4+step)continue;
   const ahead=ox*ux+oy*uy,side=ox*(-uy)+oy*ux;
   // Only nearby bodies or predicted intersections need avoidance.
   const nvx=n.walking&&Number.isFinite(n.tx)?n.tx-n.x:0,nvy=n.walking&&Number.isFinite(n.ty)?n.ty-n.y:0;
   const nd=Math.hypot(nvx,nvy),lead=nd>0?Math.min(nd,look*.5):0;
   const px=n.x+(nd?nvx/nd*lead:0),py=n.y+(nd?nvy/nd*lead:0);
   near.push({n,dist,ahead,side,px,py});
  }
  const risk=near.some(z=>z.dist<radius*1.1||(z.ahead>0&&z.ahead<look+radius&&Math.abs(z.side)<radius*1.12));
  if(!risk&&valid(p.x+ux*step,p.y+uy*step)){p.avoidSide=0;return {x:p.x+ux*step,y:p.y+uy*step,blocked:false};}
  // A preferred side is sticky during the encounter. A blocked wall may
  // override it, but a new random route is not selected every frame.
  const pref=p.avoidSide||1;
  let best=null,bestCost=Infinity;
  for(const angle of [0,.38*pref,.75*pref,1.15*pref,1.6*pref,-.55*pref,-1.0*pref,-1.6*pref,2.15*pref,-2.15*pref]){
   const cs=Math.cos(angle),sn=Math.sin(angle),vx=ux*cs-uy*sn,vy=uy*cs+ux*sn;
   const x=p.x+vx*step,y=p.y+vy*step;if(!valid(x,y))continue;
   const hx=p.x+vx*look,hy=p.y+vy*look;
   let cost=(1-cs)*1.3+(angle*pref<0?.42:0),blocked=false;
   for(const z of near){
    const after=Math.hypot(x-z.n.x,y-z.n.y),pred=Math.min(Math.hypot(hx-z.n.x,hy-z.n.y),Math.hypot(hx-z.px,hy-z.py));
    // Do not make an existing overlap worse; let overlapped spawns separate.
    if(after<radius*.74&&after<z.dist-.001){blocked=true;break;}
    cost+=Math.max(0,radius-after)*.25+Math.max(0,radius*1.35-pred)*.23;
    if(z.ahead>0&&z.ahead<look+radius&&Math.abs(z.side)<radius&&angle===0)cost+=2.4;
   }
   if(!blocked&&cost<bestCost){best={x,y,blocked:false,angle};bestCost=cost;}
  }
  if(best){if(Math.abs(best.angle)>.2)p.avoidSide=Math.sign(best.angle);return best;}
  return {x:p.x,y:p.y,blocked:true};
 }
 function advance(p,dt,now,w,h,scale,paused=false,random=Math.random,crowd=null){
  const pad=Math.min(w/2-1,Math.max(18,26*scale)),floor=h-35,top=Math.max(46*scale+6,floor-Math.min(120,h*.24));
  const span=Math.min(w-2*pad,Math.max(115,w*.48)),left=(w-span)/2,right=(w+span)/2;
  const use=!!crowd&&spaceValue(crowd.spacing)>0,neighbors=crowd?.neighbors??noNeighbors,area=use?(crowd.area??crowdArea(w,h,scale,crowd.count,crowd.spacing)):null;
  const upper=use?area.top:Math.min(top,floor),lower=floor;
  if(!p.ready){
   const spot=use&&!paused?chooseSpot(p,area,neighbors,random,true):null;
   p.x=spot?spot.x:clamp(w/2+(random()-.5)*span*.6,pad,w-pad);p.y=spot?spot.y:clamp(floor-random()*Math.max(0,floor-top),Math.min(top,floor),floor);
   p.tx=p.x;p.ty=p.y;p.until=now+.35+random();p.ready=true;p.dir="front";p.walking=false;
  }
  p.x=clamp(p.x,pad,w-pad);p.y=clamp(p.y,use?Math.min(floor,46*scale+6):upper,lower);p.tx=clamp(p.tx,pad,w-pad);p.ty=clamp(p.ty,use&&paused?Math.min(floor,46*scale+6):upper,lower);
  if(paused){p.walking=false;p.until=now+.45;p.tx=p.x;p.ty=p.y;p.crowdedSince=null;return p;}
  const stopped=Math.hypot(p.tx-p.x,p.ty-p.y)<2;
  if(use&&stopped){
   if(now>=(p.crowdCheckAt??0)){
    p.crowdCheckAt=now+.1;
    if(crowdCost(p.x,p.y,neighbors,area,false,p)>.55)p.crowdedSince??=now;
    else p.crowdedSince=null;
   }
   if(p.crowdedSince!=null&&now-p.crowdedSince>.65&&now>=(p.replanAt||0))p.until=Math.min(p.until,now);
  }
  if(now>=p.until&&stopped){
   const roam=(p.wanderTurns??0)%3===2;
   p.wanderTurns=(p.wanderTurns??0)+1;
   const spot=use?chooseSpot(p,area,neighbors,random,false,roam):{x:left+random()*Math.max(0,right-left),y:Math.min(top,floor)+random()*Math.max(0,floor-top)};
   p.tx=spot.x;p.ty=spot.y;p.until=Infinity;p.replanAt=now+2.2;p.crowdedSince=null;
   if(Math.hypot(p.tx-p.x,p.ty-p.y)<2)p.until=now+1+random()*2;
  }
  let dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);
  if(d<2){p.walking=false;if(!Number.isFinite(p.until))p.until=now+1+random()*3;return p;}
  p.crowdedSince=null;p.crowdCheckAt=now;
  const speed=Math.min(48,Math.sqrt(2*78*Math.max(0,d-1)))*Math.max(.7,Math.min(scale,1.5));
  p.walkSpeed=(p.walking?p.walkSpeed??speed:0);p.walkSpeed+=(speed-p.walkSpeed)*Math.min(1,dt*9);
  const step=Math.min(d,dt*p.walkSpeed);
  const ox=p.x,oy=p.y,q=use?avoidStep(p,{x:p.tx,y:p.ty},step,neighbors,Math.max(6,Math.min(area.rx,24*scale)),(x,y)=>x>=pad&&x<=w-pad&&y>=upper&&y<=lower):{x:p.x+dx/d*step,y:p.y+dy/d*step};
  p.x=q.x;p.y=q.y;const moved=Math.hypot(p.x-ox,p.y-oy);
  p.walking=moved>.001;p.gait=(p.gait||0)+moved/Math.max(8,26*scale);p.dir=direction(p.x-ox,p.y-oy,p.dir);
  if(q.blocked){p.avoidSince??=now;if(now-p.avoidSince>1.5){p.tx=p.x;p.ty=p.y;p.until=now+.45;p.avoidSince=null;}}else p.avoidSince=null;
  return p;
 }
 function idleSocial(random=Math.random){
  let pair=null,nextAt=0;
  const idle=item=>item&&!item.fixed&&!item.socialBusy&&!item.p.walking;
  return function scene(items,now,scale,party){
   if(pair){
    const first=items.find(item=>item.p===pair.first),second=items.find(item=>item.p===pair.second);
    if(!party&&now<pair.ends&&idle(first)&&idle(second))return {first,second,age:now-pair.starts};
    pair.first.socialUntil=pair.second.socialUntil=0;
    pair=null;nextAt=now+4+random()*5;
   }
   if(party||items.length<2||now<nextAt)return null;
   nextAt=now+1.5+random()*1.5;
   if(random()>.55)return null;
   const offset=Math.floor(random()*items.length),min=18*scale,max=82*scale;
   for(let i=0;i<Math.min(12,items.length);i++){
    const first=items[(offset+i)%items.length];if(!idle(first))continue;
    let second=null,nearest=max*max;
    for(const item of items){
     if(item===first||!idle(item))continue;
     const dx=item.x-first.x,dy=item.y-first.y,distance=dx*dx+dy*dy;
     if(Math.abs(dy)<28*scale&&distance>=min*min&&distance<nearest){nearest=distance;second=item;}
    }
    if(!second)continue;
    const ends=now+2.25;
    for(const item of [first,second]){const p=item.p;p.tx=p.x;p.ty=p.y;p.socialUntil=ends;}
    pair={first:first.p,second:second.p,starts:now,ends};return {first,second,age:0};
   }
   return null;
  };
 }
 const overlaps=(a,b,gap=0)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
 function placeBubble(item,occupied,w,h,gap=6){
  if(item.w>w-8||item.h>h-8)return null;
  const maxX=w-item.w-4,maxY=h-item.h-4,limit=Math.min(maxY,item.anchorY-item.h-8);
  if(limit<4)return null;
  const x0=clamp(item.anchorX-item.w/2,4,maxX),y0=clamp(limit,4,maxY);
  const box={x:0,y:0,w:item.w,h:item.h},column=item.w+gap,row=item.h+gap+2;
  const fits=(x,y)=>{box.x=clamp(x,4,maxX);box.y=clamp(y,4,maxY);if(box.y>limit)return false;
   for(const other of occupied)if(overlaps(box,other,gap))return false;return true;};
  if(item.previous&&item.previous.y<=limit&&fits(item.previous.x,item.previous.y))return box;
  for(let y=y0;y>=4;y-=row){if(fits(x0,y)||fits(x0-column,y)||fits(x0+column,y)||fits(x0-2*column,y)||fits(x0+2*column,y))return box;}
  for(let y=4;y<=limit;y+=row)for(let x=4;x<=maxX;x+=column+2)if(fits(x,y))return box;
  return null;
 }
 function layout(w,h,count,requested=1,space=12,maxRows=3){
  if(w<56||h<100||count<1)return {slots:[],scale:1,capacity:0,cols:0,rows:0};
  const scale=clamp(Number(requested)||1,.5,2);
  const s=clamp(Math.min(scale*1.35,w/105,h/135),.45,2.7);
  const cw=Math.max(92,Math.ceil(48*s+space+22)),ch=Math.ceil(68*s+65);
  const cols=Math.max(1,Math.floor(w/cw)),rows=Math.max(1,Math.min(maxRows,Math.floor(h/ch)));
  const capacity=cols*rows,n=Math.min(count,capacity),usedRows=Math.ceil(n/cols),cellW=w/cols,cellH=Math.min(ch,h/usedRows);
  const slots=[];
  for(let i=0;i<n;i++){const row=Math.floor(i/cols),col=i%cols;const left=col*cellW,top=h-(row+1)*cellH;slots.push({i,row,col,left,top,w:cellW,h:cellH,x:left+cellW/2,y:top+cellH-32});}
  return {slots,scale:s,capacity,cols,rows:usedRows};
 }
 function separate(items,w,h,scale,spacing=55,dt=1/60){
 const gap=(24+spaceValue(spacing)*.16)*scale,height=48*scale+30,pad=Math.min(w/2,Math.max(18,gap/2)),top=Math.min(h-35,46*scale+6),bottom=h-35;
 const strength=Math.min(1,dt*8)*.51;
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
 const a=items[i],b=items[j],dx=b.x-a.x,ox=gap-Math.abs(dx);
 if(ox<=0||(a.fixed&&b.fixed))continue;
 const dy=b.y-a.y,oy=height-Math.abs(dy);if(oy<=0)continue;
 if(ox/gap<=oy/height||bottom-top<height){const step=(dx<0?-1:1)*ox*strength;if(!a.fixed)a.x=clamp(a.x-step,pad,w-pad);if(!b.fixed)b.x=clamp(b.x+step,pad,w-pad);}
 else{const step=(dy<0?-1:1)*oy*strength;if(!a.fixed)a.y=clamp(a.y-step,top,bottom);if(!b.fixed)b.y=clamp(b.y+step,top,bottom);}
 }return items;
 }
 const heading8=["right","front-right","front","front-left","left","back-left","back","back-right"];
 function direction8(dx,dy,old="front"){
  if(Math.hypot(dx,dy)<.05)return heading8.includes(old)?old:"front";
  const angle=Math.atan2(dy,dx),step=Math.PI/4,oldIndex=heading8.indexOf(old);
  if(oldIndex>=0){const delta=Math.atan2(Math.sin(angle-oldIndex*step),Math.cos(angle-oldIndex*step));if(Math.abs(delta)<step*.64)return old;}
  return heading8[(Math.round(angle/step)+8)%8];
 }
 function direction(dx,dy,old="front"){if(Math.abs(dx)<.25&&Math.abs(dy)<.25)return old;if(Math.abs(dx)>Math.abs(dy)*(["left","right"].includes(old)?0.95:1.38))return dx<0?"left":"right";return dy<0?"back":"front";}
 return {avoidStep,separate,moods,mood,pose,powerPhase,reactionAge,visualReaction,locomotionPose,blendPose,frames,layout,direction,direction8,clamp,advance,idleSocial,spaceValue,crowdArea,crowdCost,chooseSpot,placeBubble,overlaps};
}
const ViewerMotion=createMotion();
if(typeof module!=='undefined')module.exports=ViewerMotion;
