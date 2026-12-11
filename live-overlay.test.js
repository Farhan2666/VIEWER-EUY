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

test('LIVE commands reach the overlay even when chat and likes arrive between commands',()=>{
 const s=E.initial(),user={...u,followInfo:{followStatus:1}};
 emit(s,'WebcastChatMessage',{comment:'!dance'},t,user);
 emit(s,'WebcastChatMessage',{comment:'!sit'},t+100,user);
 emit(s,'WebcastLikeMessage',{likeCount:1},t+200,user);
 emit(s,'WebcastChatMessage',{comment:'Halo'},t+300,user);
 const v=projection(s,t+400).viewers[id];
 A.equal(v.action,'sit');A.equal(v.actionAt,t+100);A.equal(v.bubble,'Halo');
 emit(s,'WebcastChatMessage',{comment:'!wave'},t+500,user);
 A.equal(projection(s,t+500).viewers[id].action,'wave');
 emit(s,'WebcastChatMessage',{comment:'Halo lagi'},t+4600,user);
 A.equal(projection(s,t+4600).viewers[id].action,'chat');
});

test('LIVE !outfit 1 selects the first unlocked outfit for any base avatar',()=>{
 const s=E.initial(),user={...u,followInfo:{followStatus:1}};
 emit(s,'WebcastChatMessage',{comment:'!cewek'},t,user);
 const v=s.viewers[id];v.xp=980;v.level=E.level(v.xp);v.outfit=30;
 emit(s,'WebcastChatMessage',{comment:'!outfit 1'},t+100,user);
 A.equal(projection(s,t+100).viewers[id].outfit,v.base);A.ok(v.base>=15);
});

test('local mode only saves positively identified followers and drops explicitly unfollowed progress',()=>{
 const s=E.initial();
 const chat=(user,now=t)=>L.apply(E,s,L.normalize({type:'chat',data:{user,comment:'Halo'}},host,now),now,true);
 chat(u);A.equal(Object.keys(s.viewers).length,0);
 chat({...u,followInfo:{followStatus:1}},t+1);A.ok(s.viewers[id].roles.includes('follower'));
 chat(u,t+2);A.ok(L.localSnapshot(s).viewers[id]);
 chat({...u,followInfo:{followStatus:0}},t+3);A.equal(s.viewers[id],undefined);
 const follow={type:'follow',data:{user:u}};
 L.apply(E,s,L.normalize(follow,host,t+4),t+4,true);
 A.ok(L.localSnapshot(s).viewers[id]);
});

test('guest avatars remain temporary and bounded when local permissions allow them to appear',()=>{
 const s=E.initial();s.settings.avatar=['all'];s.settings.bubble=['all'];s.settings.limit=30;
 const people=Array.from({length:29},(_,i)=>({type:'chat',data:{user:{id:String(200+i),uniqueId:'guest'+i},comment:'Hello'}}));
 const follower={type:'chat',data:{user:{...u,followInfo:{followStatus:1}},comment:'Halo'}};
 L.apply(E,s,L.normalize([follower,...people],host,t),t,true);
 const guestId='live:streamer:228';
 A.equal(Object.keys(s.viewers).length,25);
 A.ok(projection(s,t).viewers[guestId]);
 s.viewers[id].familiar=[{id:guestId,count:2,day:1}];
 const saved=L.localSnapshot(s);
 A.deepEqual(Object.keys(saved.viewers),[id]);
 A.deepEqual(saved.viewers[id].familiar,[]);
 A.equal(s.viewers[id].familiar.length,1);
 A.equal(validate(saved),true);
 L.apply(E,s,[],t+180000,true);
 A.deepEqual(Object.keys(s.viewers),[id]);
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
