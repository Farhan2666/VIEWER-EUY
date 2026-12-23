'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),P=require('./party'),E=require('./engine'),M=require('./motion'),L=require('./live'),{projection,validate}=require('./api/room');
const t=1700000000000,host='streamer',user={id:'101',uniqueId:'viewer',followInfo:{followStatus:1}},id='live:streamer:101';
const chat=(s,comment,at)=>L.apply(E,s,L.normalize({type:'chat',data:{user,comment}},host,at),at,true);
test('LIVE aliases, independent visual state, cooldown and no extra gift or XP',()=>{
 const s=E.initial();chat(s,'!ssj',t);const v=s.viewers[id];A.equal(v.xp,0);A.equal(v.powerFx.action,'supersaiyan');A.ok(P.powerVisual(s,v,t+1000).gold);
 chat(s,'Halo',t+200);A.equal(v.powerFx.at,t);
 chat(s,'!supersaiyan',t+1000);A.equal(v.powerFx.at,t);
 chat(s,'!kamehameha',t+2200);A.equal(v.powerFx.action,'kamehameha');A.equal(v.powerFx.gold,true);A.equal(v.giftTotal,undefined);
 const out=projection(s,t+2400);A.equal(out.viewers[id].powerFx.action,'kamehameha');A.equal(P.powerVisual(out,out.viewers[id],t+2400).gold,true);A.ok(validate(s));
 chat(s,'!normal',t+2500);A.equal(P.powerVisual(s,v,t+2500),null);A.equal(projection(s,t+2500).viewers[id].powerFx,undefined);
});
test('visual commands respect permission, disabled setting, hide and leave',()=>{
 const s=E.initial(),v=E.apply(s,{type:'chat',message:'!ssj',id:'demo:a',username:'a',roles:[]},t).viewer;A.equal(v.powerFx,undefined);
 s.settings.powerEnabled=false;E.apply(s,{type:'chat',message:'!ssj',id:v.id,roles:['follower']},t+1);A.equal(v.powerFx,undefined);
 s.settings.powerEnabled=true;E.apply(s,{type:'chat',message:'!supersaiya',id:v.id,roles:['follower']},t+2);A.ok(P.powerVisual(s,v,t+3));
 E.apply(s,{type:'chat',message:'!hide',id:v.id},t+3);A.equal(P.powerVisual(s,v,t+4),null);
 E.apply(s,{type:'chat',message:'!show',id:v.id},t+4);E.apply(s,{type:'chat',message:'!kameha',id:v.id},t+2500);A.ok(P.powerVisual(s,v,t+2501));
 E.apply(s,{type:'leave',id:v.id},t+2501);A.equal(v.powerFx,undefined);
});
test('power tracks have smooth finite poses, neutral endpoints, charge then beam and bounded duration',()=>{
 A.equal(M.frames.supersaiyan,129);A.equal(M.frames.kamehameha,109);
 for(const action of ['supersaiyan','kamehameha']){
  const duration=P.powerDurations[action]/1000;
  let prev=null;for(let i=0;i<=duration*60;i++){
   const p=M.pose(action,i/60);for(const k of ['armL','armR','legL','legR','hip','bob','head','headScale']){A.ok(Number.isFinite(p[k]));if(prev)A.ok(Math.abs(p[k]-prev[k])<2);}
   prev=p;
  }
  for(const at of [0,duration]){const p=M.pose(action,at);A.ok(Math.abs(p.armL)<1e-8&&Math.abs(p.bob)<1e-8&&Math.abs(p.headScale-1)<1e-8);}
  const v={powerFx:{action,at:t}};A.equal(P.powerVisual(E.initial(),v,t+P.powerDurations[action]),null);
 }
 A.ok(M.powerPhase('supersaiyan',2.1).gold>0);A.equal(M.powerPhase('supersaiyan',6.4).aura,0);
 A.ok(M.powerPhase('kamehameha',1.5).orb>0);A.equal(M.powerPhase('kamehameha',1.5).beam,0);A.ok(M.powerPhase('kamehameha',2.7).beam>.9);A.equal(M.powerPhase('kamehameha',5.4).beam,0);
});
test('a real gift remains independently visible during transformation',()=>{
 const s=E.initial();chat(s,'!ssj',t);
 const gift={type:'gift',data:{user,giftId:'2',gift:{type:2,diamondCount:1},msgId:'g'}};
 A.equal(L.apply(E,s,L.normalize(gift,host,t+1000),t+1000,true),1);const v=projection(s,t+1100).viewers[id];
 A.ok(P.giftVisual(v,t+1100));A.ok(P.powerVisual(s,v,t+1100));A.equal(s.viewers[id].giftTotal,1);
});
test('all new anime skills have finite smooth poses, aliases, raid damage and SSJ 2x buff',()=>{
 const R=require('./raid');
 const skills=[
  ['!rasengan','rasengan',45],['!chidori','chidori',45],['!genkidama','genkidama',65],
  ['!seriouspunch','seriouspunch',60],['!hollowpurple','hollowpurple',55],['!redhawk','redhawk',50]
 ];
 for(const [,action] of skills){
  const duration=P.powerDurations[action]/1000;
  A.ok(M.frames[action]>0);
  let prev=null;
  for(let i=0;i<=duration*60;i++){
   const p=M.pose(action,i/60);
   for(const k of ['armL','armR','legL','legR','hip','bob','head','headScale']){
    A.ok(Number.isFinite(p[k]),action+':'+k);
    if(prev)A.ok(Math.abs(p[k]-prev[k])<2,action+':jump:'+k);
   }
   prev=p;
  }
  for(const at of [0,duration]){
   const p=M.pose(action,at);
   A.ok(Math.abs(p.armL)<1e-8&&Math.abs(p.bob)<1e-8&&Math.abs(p.headScale-1)<1e-8,action+':neutral:'+at);
  }
  const v={powerFx:{action,at:t}};
  A.ok(P.powerVisual(E.initial(),v,t+1000));
  A.equal(P.powerVisual(E.initial(),v,t+P.powerDurations[action]),null);
 }
 const s=E.initial();s.settings.raidEnabled=true;s.settings.raidHp=2000;
 A.ok(R.spawn(s,'anime-raid',t));
 let cur=t+1000,expectedHp=2000;
 for(const [cmd,action,dmg] of skills){
  L.apply(E,s,L.normalize({type:'chat',data:{user,comment:cmd,msgId:'m:'+action}},host,cur),cur,true);
  A.equal(s.viewers[id].powerFx.action,action);
  expectedHp-=dmg;
  A.equal(s.raid.hp,expectedHp,action);
  cur+=2500;
 }
 // With SSJ active, damage doubles
 L.apply(E,s,L.normalize({type:'chat',data:{user,comment:'!ssj',msgId:'m:ssj'}},host,cur),cur,true);
 cur+=2500;
 L.apply(E,s,L.normalize({type:'chat',data:{user,comment:'!spiritbomb',msgId:'m:gd2'}},host,cur),cur,true);
 A.equal(s.viewers[id].powerFx.action,'genkidama');A.equal(s.viewers[id].powerFx.gold,true);
 A.equal(s.raid.hp,expectedHp-130);A.ok(validate(s));
});
