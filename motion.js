'use strict';
function createMotion(){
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
 const cycle=(t,fps,n)=>Math.floor(Math.max(0,t)*fps)%n;
 const frames={idle:8,walk:16,dance:24,coins:24,hearts:16,gift:16,peek:24,levelup:16,chat:12,wave:16,jump:16,cheer:24,clap:16,spin:24,sit:8,sleep:8,panic:24};
 function pose(action,t,phase=0){
  let n=frames[action]||8, f=cycle(t+(action==="idle"?phase:0),action==="idle"?6:action==="walk"?16:12,n),q=2*Math.PI*((Math.max(0,t+(action==="idle"?phase:0))*(action==="idle"?6:action==="walk"?16:12))%n)/n,s=Math.sin(q),k=Math.cos(q),p={frame:f,legL:0,legR:0,armL:0,armR:0,bob:0,hip:0,head:0,headScale:1,blink:false};
  if(action==="walk"){Object.assign(p,{legL:3.8*s,legR:-3.8*s,armL:-2.5*s,armR:2.5*s,bob:1.2*Math.abs(s),head:.4*k});}
  else if(action==="dance"||action==="coins"){Object.assign(p,{legL:4*s,legR:-3*k,armL:-4-3*s,armR:-4+3*s,bob:4*Math.abs(Math.sin(2*q)),hip:3*s,head:-1.2*s});}
  else if(action==="hearts"){Object.assign(p,{hip:3.5*s,head:-1.1*s,armL:-1.5-1.4*k,armR:-1.5+1.4*k,legL:1.2*Math.max(0,s),legR:1.2*Math.max(0,-s),bob:.8*Math.abs(s)});}
  else if(action==="gift"){let lift=Math.sin(Math.PI*f/(n-1));Object.assign(p,{armL:-6*lift,armR:-6*lift,bob:2*lift,head:.7*s});}
  else if(action==="peek"){f=Math.min(23,Math.floor(Math.max(0,t)*8));let z=Math.min(1,f/6,(23-f)/6);Object.assign(p,{frame:f,headScale:1+.65*(z*z*(3-2*z)),armL:-2*z,armR:-2*z,bob:z});}
  else if(action==="levelup"){Object.assign(p,{bob:5*Math.abs(s),armL:-4-2*s,armR:-4+2*s,head:s});}
  else if(action==="wave"){Object.assign(p,{armR:-5-3*s,armL:0,bob:.6*Math.abs(s),head:.2*s});}
  else if(action==="jump"){Object.assign(p,{bob:9*Math.abs(s),armL:-3*Math.abs(s),armR:-3*Math.abs(s),legL:1.2*s,legR:-1.2*s});}
  else if(action==="panic"){Object.assign(p,{legL:4*s,legR:-4*s,armL:-6-2*s,armR:-6+2*s,bob:2*Math.abs(s),hip:2*s,head:.4*k});}
  else if(action==="cheer"){Object.assign(p,{bob:7*Math.abs(s),armL:-7-2*k,armR:-7+2*k,hip:1.4*s});}
  else if(action==="clap"){Object.assign(p,{armL:-4-3*Math.abs(s),armR:-4-3*Math.abs(s),bob:1.5*Math.abs(s)});}
  else if(action==="spin"){Object.assign(p,{hip:2*s,bob:3*Math.abs(s),armL:-3,armR:-3,turn:["front","right","back","left"][Math.floor(f/6)%4]});}
  else if(action==="sit"||action==="sleep"){Object.assign(p,{bob:-2,legL:0,legR:0,blink:action==="sleep"||f===0});}
  else if(action==="chat"){Object.assign(p,{bob:.8*Math.abs(s),armR:-2.5*Math.max(0,s),head:.65*s});}
  else{Object.assign(p,{bob:.65*(1+k),head:.25*s,blink:Math.floor((t+phase)*6)%31<2});}
  return p;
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
 function crowdCost(x,y,neighbors,area,targets=true){
  let cost=0;const metric=(a,b)=>Math.hypot((x-a)/area.rx,(y-b)/area.ry);
  for(const n of neighbors){if(!n?.ready)continue;const d=metric(n.x,n.y);cost+=Math.max(0,1-d)**2*3;
   if(targets&&n.walking&&Number.isFinite(n.tx)&&Number.isFinite(n.ty))cost+=Math.max(0,1-metric(n.tx,n.ty))**2*2;}
  return cost;
 }
 function chooseSpot(p,area,neighbors,random=Math.random,spawn=false){
  const {left,right,top,floor,rx,ry}=area;let best=null,score=Infinity;
  const consider=(x,y)=>{x=clamp(x,left,right);y=clamp(y,top,floor);
   const travel=spawn?0:Math.hypot(x-p.x,y-p.y);
   const value=crowdCost(x,y,neighbors,area)+(!spawn?travel/Math.max(1,rx)*.12+Math.max(0,.35-travel/rx)*.7:0);
   if(value<score){score=value;best={x,y}}};
  // Nearby alternatives first; wider alternatives only when the area is crowded.
  if(!spawn)for(let ring=1;ring<=3;ring++)for(let j=0;j<8;j++){const theta=(j+random()*.30)*Math.PI/4;consider(p.x+Math.cos(theta)*rx*ring*.75,p.y+Math.sin(theta)*ry*ring*.75);}
  for(let i=0;i<12;i++)consider(left+random()*(right-left),top+random()*(floor-top));
  for(let y=0;y<3;y++)for(let x=0;x<5;x++)consider(left+(right-left)*(x+.5)/5,top+(floor-top)*(y+.5)/3);
  return best;
 }
 function advance(p,dt,now,w,h,scale,paused=false,random=Math.random,crowd=null){
  const pad=Math.min(w/2-1,Math.max(18,26*scale)),floor=h-35,top=Math.max(46*scale+6,floor-Math.min(120,h*.24));
  const span=Math.min(w-2*pad,Math.max(115,w*.48)),left=(w-span)/2,right=(w+span)/2;
  const use=!!crowd&&spaceValue(crowd.spacing)>0,neighbors=crowd?.neighbors||[],area=use?crowdArea(w,h,scale,crowd.count,crowd.spacing):null;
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
   const crowded=crowdCost(p.x,p.y,neighbors,area,false)>.55;
   if(crowded){p.crowdedSince??=now;if(now-p.crowdedSince>.65&&now>=(p.replanAt||0))p.until=Math.min(p.until,now);}
   else p.crowdedSince=null;
  }
  if(now>=p.until&&stopped){
   const spot=use?chooseSpot(p,area,neighbors,random):{x:left+random()*Math.max(0,right-left),y:Math.min(top,floor)+random()*Math.max(0,floor-top)};
   p.tx=spot.x;p.ty=spot.y;p.until=Infinity;p.replanAt=now+2.2;p.crowdedSince=null;
   if(Math.hypot(p.tx-p.x,p.ty-p.y)<2)p.until=now+1+random()*2;
  }
  let dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);
  if(d<2){p.walking=false;if(!Number.isFinite(p.until))p.until=now+1+random()*3;return p;}
  const speed=clamp(d*3,12,48)*Math.max(.7,Math.min(scale,1.5)),step=Math.min(d,dt*speed);
  p.x+=dx/d*step;p.y+=dy/d*step;p.gait=(p.gait||0)+step/Math.max(8,22*scale);p.dir=direction(dx,dy,p.dir);p.walking=true;return p;
 }
 const overlaps=(a,b,gap=0)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
 function placeBubble(item,occupied,w,h,gap=6){
  if(item.w>w-8||item.h>h-8)return null;
  const maxX=w-item.w-4,maxY=h-item.h-4,limit=Math.min(maxY,item.anchorY-item.h-8);
  if(limit<4)return null;
  const x0=clamp(item.anchorX-item.w/2,4,maxX),y0=clamp(limit,4,maxY);
  const candidates=[];if(item.previous&&item.previous.y<=limit)candidates.push([item.previous.x,item.previous.y]);
  for(let y=y0;y>=4;y-=item.h+gap+2){for(let dx of [0,-item.w-gap,item.w+gap,-2*(item.w+gap),2*(item.w+gap)])candidates.push([clamp(x0+dx,4,maxX),y]);}
  for(let y=4;y<=limit;y+=item.h+gap+2)for(let x=4;x<=maxX;x+=item.w+gap+2)candidates.push([x,y]);
  for(let [x,y] of candidates){x=clamp(x,4,maxX);y=clamp(y,4,maxY);let box={x,y,w:item.w,h:item.h};if(y<=limit&&!occupied.some(b=>overlaps(box,b,gap)))return box;}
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
 function separate(items,w,h,scale,spacing=55){
 const gap=(24+spaceValue(spacing)*.16)*scale,height=48*scale+30,pad=Math.min(w/2,Math.max(18,gap/2)),top=Math.min(h-35,46*scale+6),bottom=h-35;
 for(let pass=0;pass<5;pass++)for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
 const a=items[i],b=items[j],dx=b.x-a.x,dy=b.y-a.y,ox=gap-Math.abs(dx),oy=height-Math.abs(dy);
 if(ox<=0||oy<=0)continue;
 if(ox/gap<=oy/height||bottom-top<height){const sign=dx<0?-1:1,step=ox*.51;a.x=clamp(a.x-sign*step,pad,w-pad);b.x=clamp(b.x+sign*step,pad,w-pad);}
 else{const sign=dy<0?-1:1,step=oy*.51;a.y=clamp(a.y-sign*step,top,bottom);b.y=clamp(b.y+sign*step,top,bottom);}
 }return items;
 }
 function direction(dx,dy,old="front"){if(Math.abs(dx)<.25&&Math.abs(dy)<.25)return old;if(Math.abs(dx)>Math.abs(dy)*1.25)return dx<0?"left":"right";return dy<0?"back":"front";}
 return {separate,moods,mood,pose,reactionAge,frames,layout,direction,clamp,advance,spaceValue,crowdArea,crowdCost,chooseSpot,placeBubble,overlaps};
}
const ViewerMotion=createMotion();
if(typeof module!=='undefined')module.exports=ViewerMotion;
