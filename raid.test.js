'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),E=require('./engine'),R=require('./raid'),L=require('./live'),S=require('./sprite-frames'),{projection,validate}=require('./api/room');
const t=1700000000000;
const setup=(hp=100)=>{const s=E.initial();s.settings={...s.settings,raidEnabled:true,raidHp:hp};A.ok(R.spawn(s,'raid-1',t));return s;};
const tap=(s,id,n,at=t+1000,eventId=id+':'+at)=>L.apply(E,s,L.normalize({type:'like',data:{user:{id,uniqueId:'v'+id},likeCount:n,msgId:eventId}},'streamer',at),at,true);
test('tap-only victory, ranking, durable rewards for guest and deduplication',()=>{
 const s=setup();tap(s,'101',60);tap(s,'101',60);A.equal(s.raid.hp,40);tap(s,'102',40,t+2000);
 A.equal(s.raid.status,'victory');A.equal(s.raid.winner.username,'v101');A.equal(s.raid.winner.xp,500);
 const a=s.viewers['live:streamer:101'],b=s.viewers['live:streamer:102'];A.equal(a.xp,503);A.equal(b.xp,352);A.ok(a.raidRewarded);A.equal(L.localSnapshot(s).viewers[a.id].xp,503);A.equal(R.finish(s,'victory',t+2500),false);A.equal(a.xp,503);
 A.ok(validate(s));A.equal(projection(s,t+2500).raid.winner.id,a.id);A.ok(projection(s,t+2500).viewers[a.id]);
});
test('no-hit despawn, inactivity, timeout, cancel and no duplicate boss',()=>{
 const s=setup();A.equal(R.spawn(s,'x',t+1),false);A.equal(R.tick(s,t+14999),false);A.ok(R.tick(s,t+15000));A.equal(s.raid.status,'despawned');A.equal(s.raid.winner,null);
 const q=setup(500);tap(q,'101',1);R.tick(q,t+20999);A.equal(q.raid.status,'active');A.ok(R.tick(q,t+21000));A.equal(q.raid.status,'despawned');A.equal(q.viewers['live:streamer:101'].raidRewarded,undefined);
 const f=setup(1000);for(let i=1;i<=15;i++)tap(f,'101',1,t+i*9000);tap(f,'101',1,t+149000);const before=f.viewers['live:streamer:101'].xp;A.ok(R.tick(f,t+150000));A.equal(f.raid.status,'failed');A.equal(f.viewers['live:streamer:101'].xp,before+25);
 const c=setup();A.ok(R.finish(c,'cancelled',t+2000));A.equal(c.raid.status,'cancelled');
});
test('unidentified packets, total-like counts, gifts and demo events cannot damage real raid',()=>{
 const s=setup();const e={type:'like',data:{user:{id:'101',uniqueId:'v101',followInfo:{followStatus:1}},totalLikeCount:999}};A.equal(L.normalize(e,'streamer',t).length,0);
 e.data.likeCount=100;L.apply(E,s,L.normalize(e,'streamer',t),t,true);A.equal(s.raid.hp,100);
 E.apply(s,{id:'demo:fake',username:'fake',type:'like',count:100,roles:['follower']},t+1000);A.equal(s.raid.hp,100);
 L.apply(E,s,L.normalize({type:'gift',data:{user:e.data.user,giftId:'1',giftType:2,diamondCount:1000,msgId:'gift1'}},'streamer',t),t,true);A.equal(s.raid.hp,100);
});
test('demo is isolated, counterattack phases and 1044 sprite frames per avatar',()=>{
 const s=E.initial();s.settings.raidEnabled=true;s.settings.raidHp=100;R.spawn(s,'demo',t,{demo:true});
 E.apply(s,{id:'demo:x',username:'x',type:'like',roles:['follower'],count:100},t+1000);A.equal(s.raid.status,'victory');A.equal(s.viewers['demo:x'].raidRewarded,undefined);
 const q=setup();A.equal(R.counter(q.raid,t+5000).active,true);A.equal(R.counter(q.raid,t+5800).impact,true);A.equal(R.counter(q.raid,t+7000).active,false);
 A.equal(Object.values(S.groups).flatMap(Object.values).reduce((a,b)=>a+b,0),1044);for(let i=0;i<10;i++)A.equal(S.frame('dance'+i,.5).count,24);A.equal(S.choose('walk','back'),'walk_back');A.equal(S.choose('giftfx9'),'gift9');
});
test('kamehameha damages raid boss, ssj doubles damage, cooldown and demo isolation hold',()=>{
 const RV=require('./raid-visual');
 const s=setup(120);
 const chat=(id,comment,at,msgId)=>L.apply(E,s,L.normalize({type:'chat',data:{user:{id,uniqueId:'v'+id,followInfo:{followStatus:1}},comment,msgId}},'streamer',at),at,true);
 chat('101','!kamehameha',t+1000,'k1');
 A.equal(s.raid.hp,80);A.equal(s.raid.participants['live:streamer:101'].taps,40);A.ok(R.fighter(s.raid,'live:streamer:101'));
 chat('101','!kameha',t+3000,'k2');A.equal(s.raid.hp,80);
 E.apply(s,{id:'demo:fake',username:'fake',type:'chat',message:'!kamehameha',roles:['follower']},t+3500);A.equal(s.raid.hp,80);
 const actor={v:s.viewers['live:streamer:101'],p:{},x:120,y:340,scale:1,dir:'right',power:{action:'kamehameha',age:2,gold:false}};
 RV.arrange([actor],s.raid,800,450,.016,t+2000);
 A.ok(actor.raidTarget&&Number.isFinite(actor.raidTarget.x)&&Number.isFinite(actor.raidTarget.y));A.equal(actor.raidClip,undefined);
 chat('102','!ssj',t+4000,'s1');A.equal(s.raid.hp,80);
 chat('102','!kamehameha',t+6000,'k3');
 A.equal(s.raid.hp,0);A.equal(s.raid.status,'victory');A.equal(s.raid.participants['live:streamer:102'].taps,80);A.equal(s.raid.winner.id,'live:streamer:102');A.ok(validate(s));
});
