'use strict';
function createRaid(){
 const C=typeof module!=='undefined'?require('./cosmetics'):ViewerCosmetics,ML=typeof module!=='undefined'?require('./ml-heroes'):ViewerMLHeroes;
 const names=Object.freeze(['King Slime','Ancient Golem','Fire Dragon','Skeleton King','Shadow Demon','Celestial Dragon']);
 const defaults={raidEnabled:false,raidAuto:false,raidInterval:30,raidSeconds:150,raidHp:0,raidBoss:1,raidIdle:15,raidQuiet:20,raidReward:500,remakeSprites:true,mlHeroMode:false};
 const bound=(x,a,b,f)=>Number.isFinite(Number(x))&&x!=null?Math.max(a,Math.min(b,Math.floor(Number(x)))):f;
 const config=(s={})=>({raidEnabled:s.raidEnabled===true,raidAuto:s.raidAuto===true,raidInterval:bound(s.raidInterval,5,180,30),raidSeconds:bound(s.raidSeconds,30,300,150),raidHp:bound(s.raidHp,0,100000,0),raidBoss:bound(s.raidBoss,0,5,1),raidIdle:bound(s.raidIdle,5,60,15),raidQuiet:bound(s.raidQuiet,5,90,20),raidReward:bound(s.raidReward,100,2000,500),remakeSprites:s.remakeSprites!==false,mlHeroMode:s.mlHeroMode===true});
 const live=r=>r?.status==='active';
 const visible=(r,now)=>r&&(live(r)?now<r.endsAt+1500:now<r.resultUntil)?r:null;
 const entries=r=>Object.values(r?.participants||{});
 const rank=r=>entries(r).sort((a,b)=>b.taps-a.taps||a.firstAt-b.firstAt||a.id.localeCompare(b.id));
 const has=(r,id)=>!!r&&Object.hasOwn(r.participants||{},id);
 const participantVisible=(s,v,now)=>!!v&&v.active&&!v.hidden&&!v.departed&&!!visible(s.raid,now)&&has(s.raid,v.id);
 // Raid-only health never changes the persistent avatar XP/level or wardrobe.
 const sword=new Set([1,2,3,5,6,9,11,12,13,14]),bow=new Set([0,4,8,10,15,16,18,24,27,29]);
 const weapon=v=>sword.has(Number(v?.base))?'sword':bow.has(Number(v?.base))?'bow':'magic';
 const damage=[50,55,60,50,55,60],impactAt=(r,cycle)=>r.startedAt+5720+cycle*6500;
 const fighter=(r,id)=>r.fighters&&Object.hasOwn(r.fighters,id)?r.fighters[id]:null;
 function addFighter(r,v,now,settings){
  r.fighters??={};if(!v||typeof v.id!=='string'||!v.id||v.id.length>100||['__proto__','constructor','prototype'].includes(v.id))return null;
  if(fighter(r,v.id))return fighter(r,v.id);if(Object.keys(r.fighters).length>=200)return null;
  return r.fighters[v.id]={id:v.id,weapon:r.mlHeroMode?(ML.role(v,settings)||weapon(v)):weapon(v),hp:100,joinedAt:now,lastTapAt:0,attackAt:0,hitAt:0,downAt:0,reviveAt:0};
 }
 function eligible(s,v,now){
  return v&&v.active&&!v.hidden&&!v.departed&&now-v.lastSeen<(s.settings.avatarTimeout||180000)&&(!s.raid?.demo||String(v.id).startsWith('demo:'))&&(has(s.raid,v.id)||v.roles?.includes('host')||v.roles?.some(x=>(s.settings.avatar||[]).includes(x))||(s.settings.avatar||[]).includes('all')||(s.settings.showGiftGuests!==false&&v.giftFx&&now-v.giftFx.at>=0&&now-v.giftFx.at<10000));
 }
 function enroll(s,now){
  const r=s.raid;if(!r.fighters)r.fighters={};let changed=false;
  const cap=Math.max(1,Math.min(100,Number(s.settings.limit)||24)),list=Object.values(s.viewers).filter(v=>eligible(s,v,now)).sort((a,b)=>Number(has(r,b.id))-Number(has(r,a.id))||Number(b.roles.includes('host'))-Number(a.roles.includes('host'))||b.lastSeen-a.lastSeen).slice(0,cap);
  for(const v of list)if(!fighter(r,v.id)&&addFighter(r,v,now,s.settings))changed=true;return changed;
 }
 function counterDamage(s,now){
  const r=s.raid;if(!r||!live(r))return false;
  r.damageCycle??=-1;let changed=enroll(s,now),cycle=Math.max(-1,Math.min(46,Math.floor((now-r.startedAt-5720)/6500)));
  const prev=Number.isInteger(r.damageCycle)?r.damageCycle:-1;
  if(cycle<=prev)return changed;
  // Apply every elapsed impact once, including after a delayed dashboard tick.
  // A newly joined avatar cannot be hit retroactively.
  for(let i=prev+1;i<=cycle;i++){const at=impactAt(r,i);if(at>=r.endsAt)break;
   for(const f of Object.values(r.fighters)){
    const v=s.viewers[f.id];if(!v||v.hidden||v.departed||!v.active||f.joinedAt>at||f.hp<=0)continue;
    const guarded=f.lastTapAt>0&&f.lastTapAt<=at&&at-f.lastTapAt<=4500;
    f.hp=Math.max(0,f.hp-(guarded?8:damage[r.boss]));f.hitAt=at;if(!f.hp)f.downAt=at;changed=true;
   }
   // Advance the damage cursor even when no eligible fighter was hit.
   // Only actual health/enrollment changes should request a new overlay revision.
   r.damageCycle=i;
  }
  return changed;
 }
 const seenByRaid=new WeakMap();
 function spawn(s,id,now=Date.now(),{demo=false}={}){
  if(live(s.raid)||visible(s.raid,now)||typeof id!=='string'||!id||id.length>80)return false;
  const c=config(s.settings);if(!c.raidEnabled)return false;
  const count=Object.values(s.viewers).filter(v=>v.active&&!v.hidden&&!v.departed&&now-v.lastSeen<(s.settings.avatarTimeout||180000)).length;
  const hp=c.raidHp|| (count<20?5000:count<50?10000:count<100?18000:30000);
  s.raid={id,boss:c.raidBoss,status:'active',startedAt:now,endsAt:now+c.raidSeconds*1000,lastHitAt:0,initialIdle:c.raidIdle*1000,quiet:c.raidQuiet*1000,maxHp:Math.max(100,hp),hp:Math.max(100,hp),reward:c.raidReward,participants:{},fighters:{},damageCycle:-1,mlHeroMode:ML.enabledSpriteIds(s.settings).length>0,winner:null,resultUntil:0,finishedAt:0,demo:!!demo};
  enroll(s,now);s.revision++;return true;
 }
 function bonus(r,i,won){return won?Math.round(r.reward*([1,.7,.5][i]??(i<10?.2:.05))):25;}
 function finish(s,status,now){
  const r=s.raid;if(!live(r))return false;
  r.status=status;r.finishedAt=now;r.resultUntil=now+(status==='victory'?10000:4500);
  const list=rank(r),won=status==='victory';r.winner=won&&list.length?{id:list[0].id,username:list[0].username,taps:list[0].taps,xp:bonus(r,0,true)}:null;
  if(status==='victory'||status==='failed')for(const [i,a] of list.entries()){
   const v=s.viewers[a.id];if(!v||v.lastRaidId===r.id)continue;
   const xp=bonus(r,i,won);v.lastRaidId=r.id;a.xp=xp;
   if(r.demo)continue;
   const before=v.level;v.xp=Math.max(0,Number(v.xp)||0)+xp;v.level=Math.floor(Math.sqrt(v.xp/12))+1;
   C.advance(v,before);
   if(v.level>before&&v.level<=50)v.accessory=0;
   // Reward recipients have real earned progress, even if they have not followed yet.
   v.raidRewarded=true;
  }
  s.revision++;return true;
 }
 function tick(s,now=Date.now()){
  const r=s.raid;if(!r)return false;
  if(!live(r)){if(now>=r.resultUntil){s.raid=null;s.revision++;return true;}return false;}
  if(!config(s.settings).raidEnabled)return finish(s,'cancelled',now);
  if(now>=r.endsAt)return finish(s,entries(r).length?'failed':'despawned',now);
  if(!r.lastHitAt&&now-r.startedAt>=r.initialIdle||r.lastHitAt&&now-r.lastHitAt>=r.quiet)return finish(s,'despawned',now);
  if(counterDamage(s,now)){s.revision++;return true;}
  return false;
 }
 function canJoin(s,id){return live(s.raid)&&(has(s.raid,id)||entries(s.raid).length<200);}
 function hit(s,v,e,now=Date.now()){
  const r=s.raid;if(!live(r)||e.type!=='like'||!v||v.hidden||v.departed||(r.demo&&!String(v.id).startsWith('demo:')))return false;
  tick(s,now);if(!live(r)||!canJoin(s,v.id))return false;
  // TikTok likeCount is a packet delta, never room-wide totalLikeCount. Missing IDs cannot be safely deduplicated.
  const eid=typeof e.eventId==='string'&&e.eventId.length<=128?e.eventId:'';
  if(!r.demo&&String(v.id).startsWith('live:')&&!eid)return false;
  if(!r.demo&&!String(v.id).startsWith('live:'))return false;
  let seen=seenByRaid.get(r);if(!seen){seen=new Set();seenByRaid.set(r,seen);}
  const eventKey=eid?v.id+'|'+eid:'';
  if(eventKey){if(seen.has(eventKey)||seen.size>=50000)return false;seen.add(eventKey);}
  const n=bound(e.count,0,10000,0);if(!n)return false;
  if(!has(r,v.id))r.participants[v.id]={id:v.id,username:v.username,taps:0,firstAt:now,lastAt:now,xp:0};
  const f=addFighter(r,v,now,s.settings);
  if(f){
   if(f.hp===0){f.hp=50;f.downAt=0;f.reviveAt=now;}else f.hp=Math.min(100,f.hp+Math.min(12,2+n));
   f.lastTapAt=now;
   // Coalesce rapid packets so animation is not restarted every frame.
   if(!f.attackAt||now-f.attackAt>=900)f.attackAt=now;
  }
  const a=r.participants[v.id];a.username=v.username;a.taps+=n;a.lastAt=now;r.lastHitAt=now;r.hp=Math.max(0,r.hp-n);s.revision++;
  if(r.hp===0)finish(s,'victory',now);return true;
 }
 const powerDamage=Object.freeze({kamehameha:40,rasengan:45,chidori:45,genkidama:65,seriouspunch:60,hollowpurple:55,redhawk:50});
 function powerHit(s,v,{action,gold=false,eventId=''}={},now=Date.now()){
  const r=s.raid,base=Object.hasOwn(powerDamage,action)?powerDamage[action]:0;
  if(!live(r)||!base||!v||v.hidden||v.departed||(r.demo&&!String(v.id).startsWith('demo:')))return false;
  tick(s,now);if(!live(r)||!canJoin(s,v.id))return false;
  if(!r.demo&&!String(v.id).startsWith('live:'))return false;
  const eid=typeof eventId==='string'&&eventId.length<=128?eventId:'';
  let seen=seenByRaid.get(r);if(!seen){seen=new Set();seenByRaid.set(r,seen);}
  const eventKey=eid?v.id+'|'+eid:'';
  if(eventKey){if(seen.has(eventKey)||seen.size>=50000)return false;seen.add(eventKey);}
  const dmg=gold?base*2:base;
  if(!has(r,v.id))r.participants[v.id]={id:v.id,username:v.username,taps:0,firstAt:now,lastAt:now,xp:0};
  const f=addFighter(r,v,now,s.settings);
  if(f){
   if(f.hp===0){f.hp=50;f.downAt=0;f.reviveAt=now;}else f.hp=Math.min(100,f.hp+12);
   f.lastTapAt=now;
   if(!f.attackAt||now-f.attackAt>=900)f.attackAt=now;
  }
  const a=r.participants[v.id];a.username=v.username;a.taps+=dmg;a.lastAt=now;r.lastHitAt=now;r.hp=Math.max(0,r.hp-dmg);s.revision++;
  if(r.hp===0)finish(s,'victory',now);return true;
 }
 function publicView(r,now){if(!visible(r,now))return null;return {...r,participants:Object.fromEntries(entries(r).map(a=>[a.id,{id:a.id,username:a.username,taps:a.taps,firstAt:a.firstAt,lastAt:a.lastAt,xp:a.xp}]))};}
 function valid(r){
  if(r==null)return true;
  if(!r||typeof r.id!=='string'||r.id.length>80||!['active','victory','failed','despawned','cancelled'].includes(r.status)||!Number.isInteger(r.boss)||r.boss<0||r.boss>5||!Number.isFinite(r.startedAt)||!Number.isFinite(r.endsAt)||r.endsAt-r.startedAt<30000||r.endsAt-r.startedAt>300000||!Number.isInteger(r.maxHp)||r.maxHp<100||r.maxHp>100000||!Number.isInteger(r.hp)||r.hp<0||r.hp>r.maxHp||!Number.isFinite(r.reward)||r.reward<100||r.reward>2000||!Number.isFinite(r.lastHitAt)||!Number.isFinite(r.initialIdle)||!Number.isFinite(r.quiet)||!Number.isFinite(r.resultUntil)||!Number.isFinite(r.finishedAt)||!r.participants||Array.isArray(r.participants)||Object.keys(r.participants).length>200)return false;
  if(r.fighters!==undefined){
   if(!r.fighters||typeof r.fighters!=='object'||Array.isArray(r.fighters)||Object.keys(r.fighters).length>200||!Number.isInteger(r.damageCycle)||r.damageCycle< -1||r.damageCycle>46)return false;
   if(!Object.entries(r.fighters).every(([id,f])=>id===f?.id&&id.length<=100&&!['__proto__','constructor','prototype'].includes(id)&&['sword','bow','magic'].includes(f.weapon)&&Number.isInteger(f.hp)&&f.hp>=0&&f.hp<=100&&['joinedAt','lastTapAt','attackAt','hitAt','downAt','reviveAt'].every(k=>Number.isFinite(f[k])&&f[k]>=0)))return false;
  }
  return Object.entries(r.participants).every(([id,a])=>id===a?.id&&id.length<=100&&!['__proto__','constructor','prototype'].includes(id)&&typeof a.username==='string'&&a.username.length<=40&&Number.isSafeInteger(a.taps)&&a.taps>0&&Number.isFinite(a.firstAt)&&Number.isFinite(a.lastAt)&&Number.isFinite(a.xp));
 }
 function formation(count,w,h,won=false){
  const n=Math.max(0,Math.min(100,Math.floor(count)||0));if(!n)return [];
  const left=w*.09,right=w*.91,top=h*(won?.70:.63),bottom=h*.94,cols=Math.max(1,Math.min(n,Math.floor((right-left)/42),Math.ceil(Math.sqrt(n*2.5))));
  const rows=Math.ceil(n/cols),dx=(right-left)/cols,dy=(bottom-top)/Math.max(1,rows);
  return Array.from({length:n},(_,i)=>{const row=Math.floor(i/cols),col=i%cols,used=Math.min(cols,n-row*cols);return {x:w/2+(col-(used-1)/2)*dx,y:top+(row+.5)*dy,scale:Math.max(.12,Math.min(1,dx/42,dy/42))};});
 }
 function counter(r,now){if(!live(r))return {active:false,impact:false,phase:0};const elapsed=now-r.startedAt;if(elapsed<5000)return {active:false,impact:false,phase:0};const t=(elapsed-5000)%6500;return {active:t<1500,impact:t>=720&&t<1500,phase:Math.min(1,t/1500)};}
 return {weapon,fighter,counterDamage,names,defaults,config,live,visible,rank,has,participantVisible,spawn,tick,hit,powerHit,powerDamage,finish,canJoin,publicView,valid,counter,formation};
}
const ViewerRaid=createRaid();if(typeof module!=='undefined')module.exports=ViewerRaid;
