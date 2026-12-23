'use strict';
function createParty(){
 const defaults={partyEnabled:true,partyMinCoins:1,bigPartyMinCoins:1000,partyMaxParticipants:10,confettiEnabled:true,balloonsEnabled:true,spotlightEnabled:true,comboEnabled:true,discoEnabled:false,showTitles:false,familiarityEnabled:false,showGiftGuests:true,giftMode:-1,powerEnabled:true,hostGatherEnabled:true};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function config(s){let a=s||{};return {...defaults,...Object.fromEntries(Object.keys(defaults).filter(k=>typeof defaults[k]==="boolean").map(k=>[k,typeof a[k]==="boolean"?a[k]:defaults[k]])),partyMinCoins:clamp(Math.floor(Number(a.partyMinCoins)||1),1,100000),bigPartyMinCoins:clamp(Math.floor(Number(a.bigPartyMinCoins)||1000),1,100000),partyMaxParticipants:clamp(Math.floor(Number(a.partyMaxParticipants)||10),1,24),giftMode:Number.isInteger(a.giftMode)&&a.giftMode>=0&&a.giftMode<10?a.giftMode:-1}}
 const giftModes=["Rose Bloom","Heart Shower","Happy Jump","Groove Dance","Coin Rain","Star Blessing","Magic Orbit","Pixel Fireworks","Crystal Aura","Royal Finale"],giftDuration=3600,giftGuestDuration=10000;
 function validFx(f){return !!f&&Number.isInteger(f.mode)&&f.mode>=0&&f.mode<giftModes.length&&Number.isFinite(f.at);}
 function giftVisual(v,now){const f=v?.giftFx;return validFx(f)&&now>=f.at&&now-f.at<giftDuration?{mode:f.mode,action:"giftfx"+f.mode,age:(now-f.at)/1000}:null;}
 const powerDurations=Object.freeze({supersaiyan:6400,kamehameha:5400,rasengan:4600,chidori:4600,genkidama:6000,seriouspunch:4400,hollowpurple:5600,redhawk:4800});
 function powerVisual(s,v,now){
  const fx=v?.powerFx;if(s.settings.powerEnabled===false||!fx||!Object.hasOwn(powerDurations,fx.action)||!Number.isFinite(fx.at)||v.hidden||v.departed)return null;
  const age=now-fx.at;if(age<0||age>=powerDurations[fx.action])return null;
  return {action:fx.action,age:age/1000,gold:fx.action==="supersaiyan"||fx.gold===true};
 }
 function giftGuest(s,v,now){const f=v?.giftFx;return s.settings.showGiftGuests!==false&&validFx(f)&&now>=f.at&&now-f.at<giftGuestDuration;}
 function startGift(s,v,e,now){
  const old=v.giftFx,key=typeof e.giftKey==="string"?e.giftKey.slice(0,128):e.eventId||"";
  const forced=Number.isInteger(e.giftMode)&&e.giftMode>=0&&e.giftMode<10;
  const manual=forced?e.giftMode:config(s.settings).giftMode;
  if(!forced&&validFx(old)&&now>=old.at&&(key&&key===old.key&&now-old.at<giftDuration||now-old.at<650))return;
  const mode=manual>=0?manual:validFx(old)?(old.mode+1)%10:Number(e.coins)>=1000?9:0;
  v.giftFx={mode,at:now,key};
 }
 function eligible(s,v,now){return !!(v&&v.active&&!v.hidden&&!v.departed&&now-v.lastSeen<(s.settings.avatarTimeout||180000)&&(v.roles.includes("host")||s.settings.avatar.some(r=>r==="all"||v.roles.includes(r))||giftGuest(s,v,now)))}
 function gift(s,v,coins,now){
  if(coins<=0)return;
  v.giftTotal=(v.giftTotal||0)+coins;v.giftCount=(v.giftCount||0)+1;
  v.combo=now-(v.lastGiftAt??-Infinity)<=10000?Math.min(999,(v.combo||0)+1):1;v.lastGiftAt=now;
  const c=config(s.settings);if(!c.partyEnabled||coins<c.partyMinCoins||!eligible(s,v,now))return;
  const tier=coins>=Math.max(c.bigPartyMinCoins,c.partyMinCoins)?"big":coins>=100?"medium":"small";
  const duration=tier==="big"?10000:tier==="medium"?7000:4500;
  const cap=Math.min(c.partyMaxParticipants,tier==="big"?24:tier==="medium"?8:4);
  const old=s.party;const same=old&&old.hostId===v.id&&old.endsAt>now;const start=same?old.startedAt:now;
  const rank={small:1,medium:2,big:3},finalTier=same&&rank[old.tier]>rank[tier]?old.tier:tier;
  const participants=Object.values(s.viewers).filter(a=>a.id!==v.id&&eligible(s,a,now)).sort((a,b)=>b.lastSeen-a.lastSeen||a.id.localeCompare(b.id)).slice(0,Math.min(c.partyMaxParticipants,finalTier==="big"?24:finalTier==="medium"?8:cap)).map(a=>a.id);
  s.party={hostId:v.id,startedAt:start,endsAt:Math.min(start+18000,Math.max(same?old.endsAt:0,now+duration)),tier:finalTier,coins:same?Math.min(100000000,old.coins+coins):coins,participants,combo:v.combo};
 }
 function active(s,now){const p=s.party;if(!p||p.endsAt<=now||p.startedAt>now||!eligible(s,s.viewers[p.hostId],now))return null;const c=config(s.settings);if(!c.partyEnabled)return null;return {...p,participants:(p.participants||[]).filter(id=>id!==p.hostId&&eligible(s,s.viewers[id],now)).slice(0,c.partyMaxParticipants)}}
 function announcementActive(s,now){
  const a=s.announcement,v=a&&s.viewers[a.hostId];
  return a&&s.settings.hostGatherEnabled!==false&&Number.isFinite(a.startedAt)&&Number.isFinite(a.endsAt)&&a.startedAt<=now&&a.endsAt>now&&v?.roles.includes("host")&&eligible(s,v,now)?a:null;
 }
 function announcementTargets(hostId,ids,w,h,scale,scene,ground){
  const result=new Map(),audience=ids.filter(id=>id!==hostId).sort();
  const cols=Math.max(1,Math.min(8,Math.ceil(Math.sqrt(audience.length*1.7)),Math.floor(w/Math.max(24,34*scale)))),rows=Math.max(1,Math.ceil(audience.length/cols));
  const bottom=ground?ground.floor:h-35,top=ground?ground.walkTop:Math.min(bottom,Math.max(46*scale+6,bottom-Math.min(120,h*.24)));
  const box=scene?{left:scene.left,top:scene.top+scene.height*.17,width:scene.width,height:scene.height*.65}:{left:0,top,width:w,height:Math.max(0,bottom-top)};
  const used=new Set();
  const place=(id,x,y)=>{
   if(scene){let best=null,score=Infinity;for(const n of scene.map.nodes){if(used.has(n.id))continue;const sx=scene.left+n.x*scene.unit,sy=scene.top+n.y*scene.unit,d=(sx-x)**2+(sy-y)**2;if(d<score){score=d;best=n;}}if(best){used.add(best.id);x=scene.left+best.x*scene.unit;y=scene.top+best.y*scene.unit;}}
   result.set(id,{x,y});
  };
  const cx=box.left+box.width/2,cy=box.top;
  place(hostId,cx,cy);
  const dx=Math.min(42*scale,box.width*.8/Math.max(1,cols)),dy=Math.min(48*scale,box.height/Math.max(1,rows));
  audience.forEach((id,i)=>{const row=Math.floor(i/cols),count=Math.min(cols,audience.length-row*cols);place(id,cx+(i%cols-(count-1)/2)*dx,cy+dy*(row+1));});
  return result;
 }
 function target(p,id,ids,w,h,scale,t){
  const pad=Math.min(w/2-1,Math.max(24,30*scale)),bottom=h-40,top=Math.min(bottom,Math.max(52*scale, h*.50)),ry=Math.min(34*scale,Math.max(0,(bottom-top)/2)),cy=bottom-ry,cx=w/2,rx=Math.max(0,Math.min(w/2-pad,Math.max(32,ids.length*6)*scale,110));
  if(id===p.hostId)return {x:cx,y:cy};
  const i=ids.indexOf(id);if(i<0)return null;const a=2*Math.PI*i/Math.max(1,ids.length)+t*.40;
  return {x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};
 }
 function move(p,target,dt,now){const d=Math.hypot(target.x-p.x,target.y-p.y),step=Math.min(d,Math.max(0,dt)*180);if(d>.01){p.x+=(target.x-p.x)*step/d;p.y+=(target.y-p.y)*step/d;}p.tx=p.x;p.ty=p.y;p.until=now+.6;p.walking=false;return p}
 function title(v){return v.level>=50?"Legend":v.level>=30?"Veteran":v.level>=10?"Regular":""}
 function meet(s,v,now){
  if(!config(s.settings).familiarityEnabled||!eligible(s,v,now))return;
  const day=Math.floor(now/86400000);
  for(const a of Object.values(s.viewers).filter(a=>a.id!==v.id&&eligible(s,a,now)).sort((a,b)=>b.lastSeen-a.lastSeen).slice(0,8)){
   for(const [x,y] of [[v,a],[a,v]]){
    const list=Array.isArray(x.familiar)?x.familiar:[],old=list.find(z=>z.id===y.id);
    if(old&&old.day===day)continue;
    x.familiar=[{id:y.id,count:Math.min(50,(old?.count||0)+1),day},...list.filter(z=>z.id!==y.id)].sort((a,b)=>b.count-a.count||b.day-a.day).slice(0,8);
   }
  }
 }
 function familiarNear(v,positions){if(!Array.isArray(v.familiar))return null;for(const a of v.familiar){const p=positions.get(a.id);if(a.count>=2&&p?.ready)return p}return null}

 function particles(age,w,h,seed=0){const colors=["#ff6688","#ffd567","#77d9ff","#a5ef83","#c9a3ff"];const hash=n=>{let x=Math.sin(n*127.1+seed*.00013)*43758.5453;return x-Math.floor(x)};let confetti=[],balloons=[];for(let i=0;i<90;i++){let delay=hash(i+500)*4;if(age<delay)continue;let y=(age-delay)*(.12+hash(i+200)*.13)*h-12;if(y>h+10)continue;confetti.push({x:hash(i)*w+Math.sin(age*2+i)*15,y,angle:age*(1+hash(i+300)*4)+i,size:3+hash(i+100)*5,color:colors[i%5]})}for(let i=0;i<9;i++){let a=age-hash(i+700)*2;if(a<0)continue;let y=h+35-a*(.10+hash(i+800)*.05)*h;if(y<-40)continue;balloons.push({x:(.07+hash(i+600)*.86)*w+Math.sin(a*1.8+i)*9,y,color:colors[i%5]})}return {confetti,balloons}}
 return {defaults,config,eligible,gift,active,announcementActive,announcementTargets,target,move,title,meet,familiarNear,particles,giftModes,giftDuration,giftGuestDuration,giftVisual,giftGuest,startGift,powerVisual,powerDurations};
}
const ViewerParty=createParty();
if(typeof module!=='undefined')module.exports=ViewerParty;
