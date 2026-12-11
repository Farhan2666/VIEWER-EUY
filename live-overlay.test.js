'use strict';
const {test}=require('node:test'),A=require('node:assert/strict');
const E=require('./engine'),L=require('./live'),M=require('./motion'),P=require('./party'),{projection,validate}=require('./api/room');
const t=1700000000000,host='streamer',u={id:'101',uniqueId:'viewer'};
const id='live:streamer:101';
function emit(s,type,data={},now=t,user=u){const events=L.normalize({type,data:{user,...data}},host,now);A.equal(events.length,1);return L.apply(E,s,events,now);}
test('real-shaped follow unlocks avatar; chat and tap reach the overlay with independent permissions',()=>{
 const s=E.initial();
 emit(s,'WebcastChatMessage',{comment:'Halo'},t);
 A.equal(Object.keys(projection(s,t).viewers).length,0);
 emit(s,'WebcastSocialMessage',{action:1},t+1);
 emit(s,'WebcastChatMessage',{comment:'Halo streamer'},t+21000);
 let v=projection(s,t+21000).viewers[id];A.equal(v.bubble,'Halo streamer');A.equal(v.action,'chat');A.ok(M.frames[v.action]>0);
 emit(s,'WebcastLikeMessage',{likeCount:40},t+22000);
 v=projection(s,t+22000).viewers[id];A.equal(v.action,'hearts');A.ok(M.pose(v.action,.2).hip!==0);
 s.settings.bubble=['moderator'];A.equal(projection(s,t+22001).viewers[id].bubble,'');
 A.equal(validate(s),true);
});
test('completed gift reaches party and survives subsequent chat/taps without duplicate XP',()=>{
 const s=E.initial();s.settings.avatar=['all'];s.settings.bubble=['all'];
 emit(s,'WebcastMemberMessage',{},t);emit(s,'WebcastMemberMessage',{},t,{id:'102',uniqueId:'friend'});
 const gift={gift:{diamondCount:500,type:1,id:'2'},giftId:'2',groupId:'77',repeatCount:2,repeatEnd:1};
 A.equal(emit(s,'WebcastGiftMessage',gift,t+1000),1);
 const xp=s.viewers[id].xp;A.equal(emit(s,'WebcastGiftMessage',gift,t+1001),0);A.equal(s.viewers[id].xp,xp);
 emit(s,'WebcastLikeMessage',{likeCount:20},t+1100);
 emit(s,'WebcastChatMessage',{comment:'Terima kasih!'},t+1200);
 const out=projection(s,t+3500),v=out.viewers[id];
 A.equal(v.action,'peek');A.equal(v.actionAt,t+1000);A.equal(v.bubble,'Terima kasih!');A.equal(out.party.tier,'big');A.ok(out.party.participants.includes('live:streamer:102'));A.ok(P.active(out,t+3500));A.ok(M.pose('peek',1).headScale>1);
 A.equal(validate(s),true);
});
test('milestone outfit and level-up animation survive subsequent joins',()=>{
 const s=E.initial();s.settings.avatar=['all'];emit(s,'WebcastMemberMessage',{},t);const v=s.viewers[id];v.xp=970;v.level=E.level(970);
 emit(s,'WebcastChatMessage',{comment:'Halo'},t+100);
 emit(s,'WebcastMemberMessage',{},t+200);
 const out=projection(s,t+300).viewers[id];A.equal(out.level,10);A.equal(out.outfit,30);A.equal(out.action,'levelup');A.ok(M.pose(out.action,.25).bob>0);
});
test('external overlay starts a fresh action once and skips stale events',()=>{
 const p={},v={action:'peek',actionAt:t};
 A.equal(M.reactionAge(v,p,t+3000,true),0);A.equal(M.reactionAge(v,p,t+4000,true),1);A.ok(M.pose('peek',1).headScale>1);
 A.equal(M.reactionAge(v,p,t+8000,true),5);A.equal(M.reactionAge(v,{},t+8000,true),8);
 A.equal(M.reactionAge(v,{},t+3000,false),3);
 A.equal(M.reactionAge({action:'hearts',actionAt:t+8000},p,t+8500,true),0);
});

test('decoded event wrappers, explicit non-join actions and historical frames are filtered',()=>{
 const s=E.initial(),user={id:'101',uniqueId:'viewer',followInfo:{followStatus:1}};
 const batch={messages:[
  {method:'WebcastChatMessage',decodedData:{user,comment:'Halo',common:{msgId:'new'}}},
  {type:'WebcastMemberMessage',data:{user,action:2}},
  {type:'WebcastChatMessage',data:{decodedData:{user,comment:'history',isHistory:true}}}
 ]};
 const events=L.normalize(batch,host,t);A.equal(events.length,1);A.equal(events[0].message,'Halo');A.equal(L.apply(E,s,events,t),1);A.equal(projection(s,t).viewers[id].bubble,'Halo');
});
test('duplicate replay does not revert explicit follower role or trigger pixel animation twice',()=>{
 const s=E.initial();const follower={...u,followInfo:{followStatus:1}},unfollowed={...u,followInfo:{followStatus:0}};
 const first={type:'WebcastChatMessage',data:{user:follower,comment:'Hi',common:{msgId:'old'}}};
 A.equal(L.apply(E,s,L.normalize(first,host,t),t),1);
 emit(s,'WebcastChatMessage',{comment:'Next',common:{msgId:'next'}},t+100,unfollowed);
 const before=s.revision;
 A.equal(L.apply(E,s,L.normalize(first,host,t+200),t+200),0);
 A.equal(s.revision,before);A.equal(s.viewers[id].roles.includes('follower'),false);A.equal(Object.keys(projection(s,t+200).viewers).length,0);
});
