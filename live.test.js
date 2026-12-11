'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),L=require('./live'),E=require('./engine');
const t=1700000000000,host='streamer',u={id:'1234567890123456789',uniqueId:'viewer',nickname:'Viewer',followInfo:{followStatus:1}};
const evt=(type,data)=>({type,data:{user:u,...data}});
test('bundle chat, like, member, follow and share normalize to engine events',()=>{let a=L.normalize({messages:[evt('WebcastChatMessage',{comment:'Halo',common:{msgId:'1'}}),evt('WebcastLikeMessage',{count:20}),evt('WebcastMemberMessage',{}),evt('WebcastSocialMessage',{action:1}),evt('WebcastSocialMessage',{action:3})]},host,t);A.equal(a.map(e=>e.type).join(','),'chat,like,join,follow,share');A.equal(a[0].id,'live:streamer:1234567890123456789');A.equal(a[0].roles[0],'follower');A.equal(a[0].message,'Halo');A.equal(a[1].count,20);});
test('only completed streak counted, group dedup and big party',()=>{let s=E.initial();s.settings.avatar=['all'];let d={gift:{diamondCount:500,type:1,id:'2'},groupId:'777',repeatCount:2,giftId:'2'};const pre=L.normalize(evt('WebcastGiftMessage',{...d,repeatEnd:0}),host,t);A.equal(pre[0].type,'gift-preview');A.equal(L.apply(E,s,pre,t),1);A.equal(s.viewers[pre[0].id].xp,0);let a=L.normalize(evt('WebcastGiftMessage',{...d,repeatEnd:1,common:{msgId:'a'}}),host,t);A.equal(a[0].coins,1000);A.equal(L.apply(E,s,a,t),1);A.equal(s.party.tier,'big');let b=L.normalize(evt('WebcastGiftMessage',{...d,repeatEnd:1,common:{msgId:'b'}}),host,t);A.equal(L.apply(E,s,b,t+1),0);A.equal(s.viewers[a[0].id].giftTotal,1000);});
test('missing roles are preserved but explicit role changes apply',()=>{let s=E.initial(),a=L.normalize(evt('WebcastChatMessage',{comment:'Hi',common:{msgId:'1'}}),host,t);L.apply(E,s,a,t);let b=L.normalize({type:'chat',data:{user:{id:u.id,uniqueId:'viewer',isModerator:false},comment:'Hi again',msgId:'2'}},host,t);L.apply(E,s,b,t+1);A.ok(s.viewers[a[0].id].roles.includes('follower'));let c=L.normalize({type:'chat',data:{user:{id:u.id,uniqueId:'viewer',followRole:0},comment:'Hi',msgId:'3'}},host,t);L.apply(E,s,c,t+2);A.equal(s.viewers[a[0].id].roles.includes('follower'),false);});
test('ignores history, old frames, unknown types, unidentified gifts and unverified watch',()=>{let a=L.normalize({messages:[{type:'constructor',data:{user:u}},evt('WebcastChatMessage',{comment:'old',common:{createTime:t-121000}}),{...evt('WebcastChatMessage',{comment:'history'}),isHistory:true},evt('WebcastGiftMessage',{diamondCount:100}),evt('watch',{verified:true}),evt('roomUser',{})]},host,t);A.equal(a.length,0);});
test('private link settings exclude secrets and bound ranges',()=>{let s=L.settings({scale:100,limit:999,avatarSpacing:-10,avatar:['all','evil'],jwt:'secret',adminKey:'secret',ttsEnabled:true});A.equal(s.scale,2);A.equal(s.limit,100);A.equal(s.avatarSpacing,0);A.equal(s.avatar.join(','),'all');A.equal(s.jwt,undefined);A.equal(s.adminKey,undefined);A.equal(s.ttsEnabled,undefined);});
function mockConnection(){
 const sockets=[],statuses=[],events=[],timers=new Map();
 class Socket {
  constructor(url){this.url=url;this.closed=false;sockets.push(this);}
  close(){this.closed=true;this.onclose({code:1000});}
  chat(){this.onmessage({data:JSON.stringify(evt('WebcastChatMessage',{comment:'hello'}))});}
 }
 const session=L.connect({
  host,jwt:'test-token-only-123456789',onEvents:batch=>events.push(...batch),
  onStatus:status=>statuses.push(status),WebSocketImpl:Socket,
  schedule:(callback,ms)=>{const id=Symbol();timers.set(id,{callback,ms});return id;},
  cancel:id=>timers.delete(id)
 });
 function tick(expectedMs){
  A.equal(timers.size,1);
  const [[id,{callback,ms}]]=timers;
  A.equal(ms,expectedMs);
  timers.delete(id);
  callback();
 }
 return {sockets,statuses,events,timers,session,tick};
}
test('open socket can wait quietly, offline retries, and invalid auth stops retries',()=>{
 const {sockets,statuses,timers,events,session,tick}=mockConnection();
 const first=sockets[0];
 A.equal(new URL(first.url).origin,'wss://ws.eulerstream.com');
 first.onopen();
 A.equal(statuses.at(-1).status,'socket-open');
 A.equal(timers.size,0);
 A.equal(events.length,0);
 first.chat();
 A.equal(events.length,1);
 first.onclose({code:4404});
 tick(30000);
 A.equal(sockets.length,2);
 sockets[1].onclose({code:4401});
 A.equal(statuses.at(-1).status,'closed');
 A.equal(timers.size,0);
 session.stop();
 A.equal(statuses.at(-1).status,'stopped');
});
test('stalled handshakes retry with backoff and late socket callbacks are ignored',()=>{
 const {sockets,statuses,timers,events,tick}=mockConnection();
 const first=sockets[0];
 tick(15000);
 A.equal(first.closed,true);
 A.equal(statuses.at(-1).status,'retry');
 A.equal(statuses.at(-1).reason,'open-timeout');
 tick(2000);
 first.onopen();
 first.chat();
 first.onclose({code:4401});
 A.equal(events.length,0);
 A.equal(statuses.at(-1).status,'connecting');
 tick(15000);
 tick(4000);
 A.equal(sockets.length,3);
 const current=sockets[2];
 current.onopen();
 A.equal(timers.size,0);
 current.chat();
 A.equal(events.length,1);
 current.onclose({code:1006});
 tick(2000);
});
test('stopping cancels the pending handshake or scheduled reconnect',()=>{
 for(const retrying of [false,true]){
  const {sockets,statuses,timers,session}=mockConnection();
  if(retrying)sockets[0].onclose({code:1006});
  const [{callback}]=timers.values();
  session.stop();
  A.equal(timers.size,0);
  callback();
  A.equal(sockets.length,1);
  A.equal(statuses.at(-1).status,'stopped');
 }
});
