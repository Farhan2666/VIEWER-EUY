'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter,once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createServer}=require('./server.cjs'),{createBridge}=require('./bridge.cjs');
const E=require('../engine'),L=require('../live'),S=require('../room-sync');
const {validate,projection}=require('../api/room'),{createProgressStore}=require('./progress.cjs');

const at=Date.now(),uid='live:studio:7';
const event=(id=7,extra={})=>({type:'join',id:'live:studio:'+id,username:'user'+id,roles:['follower'],...extra});
class FakeConnection extends EventEmitter{
 async connect(){this.emit('connected');}
 async disconnect(){this.emit('disconnected');}
}
function directory(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ve23-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return dir;
}
async function bridge(t){
 const dataDir=directory(t);
 let stream;
 const server=createServer({listenPort:0,dataDir,TikTokLiveConnection:class extends FakeConnection{constructor(){super();stream=this;}}});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 t.after(async()=>{if(server.listening){server.close();server.closeAllConnections();await once(server,'close');}});
 async function send(id,url,body,expected=200,origin=base){
  const headers={'Content-Type':'application/json','X-Viewer-Local':'1',Origin:origin};
  if(id)headers['X-Viewer-Session']=id;
  const r=await fetch(base+url,{method:body===undefined?'GET':'POST',headers,
   body:typeof body==='string'?body:JSON.stringify(body)});
  const d=await r.json();assert.equal(r.status,expected,url+' '+(d.error||''));
  return d;
 }
 return {send,stream:()=>stream,read:()=>JSON.parse(fs.readFileSync(path.join(dataDir,'progress.json'),'utf8'))};
}
test('a second dashboard cannot change LIVE, version, music or projected avatars',async t=>{
 const b=await bridge(t),a=randomUUID(),other=randomUUID();
 const claim=await b.send(a,'/local/session',{op:'claim'});
 assert.equal(claim.version,0);
 const {generation}=await b.send(a,'/local/connect',{username:'studio'});
 const s=E.initial();L.apply(E,s,[event()],at,true);
 const save=S.writer({read:()=>s,initial:claim,post:body=>b.send(a,'/local/room',body)});
 t.after(()=>save.close());
 save.dirty();await save.drain();
 const before=await b.send(null,'/local/room');
 assert.ok(before.state.viewers[uid]);
 await b.send(other,'/local/session',{op:'claim'},423);
 for(const url of ['room','shutdown','connect','disconnect','music/pair'])await b.send(other,'/local/'+url,{},423);
 await b.send(other,'/local/session',{op:'takeover'},403,'https://example.invalid');
 const after=await b.send(null,'/local/room');
 assert.equal(after.version,before.version);assert.deepEqual(after.state,before.state);
 b.stream().emit('chat',{user:{id:'7',uniqueId:'user7'},comment:'Hai'});
 const data=await b.send(a,'/local/events?generation='+generation);
 assert.equal(data.status,'connected');assert.equal(data.events.length,1);
 L.apply(E,s,data.events.map(x=>x.event),at+100,true);save.dirty();
 assert.equal(await save.drain(),2);
 assert.equal((await b.send(null,'/local/room')).state.viewers[uid].bubble,'Hai');
 assert.equal((await b.send(null,'/local/events?generation='+generation)).status,'connected');
 const result=await b.send(other,'/local/session',{op:'takeover'});
 assert.equal(result.version,2);
 await b.send(a,'/local/room',{state:s,version:2},423);
 await b.send(a,'/local/session',{op:'release'});
 await b.send(other,'/local/session',{op:'renew'});
});
test('unattended ownership expires, while heartbeat preserves the active writer',()=>{
 let clock=0;const lease=S.lease({now:()=>clock,ttl:60});assert(lease.claim('a'));
 clock=50;assert(lease.touch('a'));clock=100;assert(!lease.claim('b'));
 clock=111;assert(lease.claim('b'));assert(!lease.release('a'));assert(!lease.touch('a'));
});
test('large rooms send compact changes and retain their full in-memory event cache',async t=>{
 const b=await bridge(t),id=randomUUID(),s=E.initial();
 const initial=await b.send(id,'/local/session',{op:'claim'});
 for(let i=1;i<=300;i++){
  const v=E.apply(s,event(i),at).viewer;
  v.eventIds=Array.from({length:128},(_,j)=>'chat:'+(7800100000000000000n+BigInt(i*1000+j)));
 }
 const raw=JSON.stringify({version:0,state:s});
 assert.ok(Buffer.byteLength(raw)>1e6);
 let payload='';
 const w=S.writer({initial,read:()=>s,post:body=>{payload=body;return b.send(id,'/local/room',body);}});
 t.after(()=>w.close());w.dirty();await w.drain();
 assert.ok(Buffer.byteLength(payload)<350000);assert.equal(s.viewers[uid].eventIds.length,128);
 E.setLevel(s,uid,73);w.dirty();await w.drain();
 assert.deepEqual(Object.keys(JSON.parse(payload).patch.viewers.rows),[uid]);
 assert.ok(Buffer.byteLength(payload)<10000);
 assert.equal(b.read().state.viewers[uid].level,73);
 assert.equal(Object.keys(b.read().state.viewers).length,300);
 await b.send(id,'/local/room',{version:2,state:s});
 assert.equal(b.read().state.viewers[uid].eventIds.length,4);
 await b.send(id,'/local/room',' '.repeat(8*1024*1024+1),413);
 assert.equal((await b.send(null,'/local/room')).version,3);
});
test('shutdown drains an in-flight save and the latest edit before it can exit',async t=>{
 const b=await bridge(t),id=randomUUID(),s=E.initial();E.apply(s,event(),at);
 const initial=await b.send(id,'/local/session',{op:'claim'});
 let release,signal;const started=new Promise(r=>signal=r);
 const w=S.writer({initial,read:()=>s,post:async body=>{
  if(!release){signal();await new Promise(resolve=>release=resolve);}
  return b.send(id,'/local/room',body);
 }});
 t.after(()=>w.close());w.dirty();const first=w.flush();await started;
 E.setLevel(s,uid,73);w.dirty();const final=w.drain();release();await first;
 const version=await final;assert.equal(version,2);assert(!w.pending);
 await b.send(id,'/local/shutdown',{version:1},409);
 await b.send(id,'/local/shutdown',{version});
 assert.equal(b.read().state.viewers[uid].level,73);
});
test('lost response retries the same commit once, then saves newer edits',async t=>{
 const b=await bridge(t),id=randomUUID(),s=E.initial();E.apply(s,event(),at);
 const initial=await b.send(id,'/local/session',{op:'claim'});let sent=[];
 const w=S.writer({initial,read:()=>s,post:async body=>{
  sent.push(body);const result=await b.send(id,'/local/room',body);
  if(sent.length===1)throw Error('no response');
  return result;
 }});
 t.after(()=>w.close());w.dirty();
 await assert.rejects(w.drain(),/no response/);assert(w.pending);
 E.setLevel(s,uid,42);w.dirty();
 assert.equal(await w.drain(),2);assert.equal(sent[0],sent[1]);
 assert.equal(b.read().state.viewers[uid].level,42);
});
test('archive admits new followers, host and gifts, and restores XP after restart',async t=>{
 const s=E.initial();
 for(let i=0;i<1000;i++){const v=E.apply(s,event(i),at-100000+i).viewer;v.active=false;}
 E.setLevel(s,'live:studio:0',79);
 const id=randomUUID(),b=await bridge(t),initial=await b.send(id,'/local/session',{op:'claim'});
 const w=S.writer({initial,read:()=>s,post:body=>b.send(id,'/local/room',body)});
 t.after(()=>w.close());
 w.dirty();await w.drain();
 assert.equal(L.apply(E,s,[event(1001),event(1002,{roles:['host']}),event(1003,{type:'gift',coins:51,eventId:'gift:314'})],at,true),3);
 assert.equal(Object.keys(s.viewers).length,1000);assert.equal(Object.keys(s.archive).length,3);
 assert.equal(s.viewers['live:studio:1003'].giftTotal,51);assert(!validate(s));assert(validate(s,true));
 assert(!('archive' in projection(s,at)));w.dirty();await w.drain();
 const reload=b.read().state;assert.equal(reload.archive['live:studio:0'].level,79);
 assert.equal(L.apply(E,reload,[event(0)],at+20,true),1);
 assert.equal(reload.viewers['live:studio:0'].level,79);assert.equal(reload.archive['live:studio:0'],undefined);
 assert(validate(reload,true));
});
test('every successful save keeps a recoverable previous revision on disk',t=>{
 const f=path.join(directory(t),'progress.json'),p=createProgressStore(f,validate);
 const state=E.initial();
 for(let version=1;version<=50;version++){state.revision=version;p.save({version,state});}
 assert.equal(JSON.parse(fs.readFileSync(f+'.bak')).version,49);
 fs.writeFileSync(f,'broken');const recovered=createProgressStore(f,validate);
 assert.equal(recovered.load().state.revision,49);
 recovered.save({version:50,state});assert.equal(JSON.parse(fs.readFileSync(f+'.bak')).version,49);
});
test('replaying a gift after 128 likes, transport and restart awards it only once',()=>{
 const s=E.initial(),user={id:'7',uniqueId:'user7',followInfo:{followStatus:1}};
 const frame={type:'gift',data:{user,giftId:'77',repeatCount:3,repeatEnd:true,groupId:'33',giftDetails:{giftType:1,diamondCount:5},common:{msgId:'200',createTime:at}}};
 const send=(state,frame,ts)=>L.apply(E,state,L.normalize(frame,'studio',ts),ts,true);
 assert.equal(send(s,frame,at),1);assert.equal(send(s,frame,at+1),0);
 for(let i=1;i<=128;i++)send(s,{type:'like',data:{user,likeCount:1,common:{msgId:String(200+i),createTime:at+500*i}}},at+i*500);
 const reload=JSON.parse(JSON.stringify(S.compact(L.localSnapshot(s),at+64000)));
 assert.equal(send(reload,frame,at+65000),0);assert.equal(reload.viewers[uid].giftTotal,15);
 assert.equal(reload.viewers[uid].giftCount,1);
 assert(!S.compact(reload,at+182000).viewers[uid].giftReceipts);
});
test('social events and large bursts survive batching, ring overrun reports exact loss',async()=>{
 const user={id:'7',uniqueId:'test'};
 const packets=Array.from({length:300},()=>({type:'social',data:{user,action:1}}));
 assert.equal(L.normalize(packets,'studio',at).filter(e=>e.type==='follow').length,300);
 const stream=new FakeConnection(),b=createBridge({makeConnection:()=>stream});
 const {generation}=b.start('studio');await new Promise(r=>setImmediate(r));
 for(let i=0;i<2001;i++)stream.emit('chat',{user,comment:'msg '+i});
 let r,cursor=0,total=0;
 do{r=b.read(generation,cursor);total+=r.events.length;cursor=r.cursor;assert(!r.dropped);}while(r.more);
 assert.equal(total,2001);assert.equal(cursor,2001);b.disconnect();
});
test('evicted guest gifts cannot replay and guest IDs stay out of saved data',()=>{
 const s=E.initial();s.settings.avatar=['all'];
 const gift=event(7,{roles:[],type:'gift',eventId:'gift:777',coins:5});
 assert.equal(L.apply(E,s,[gift],at,true),1);
 for(let i=100;i<124;i++)L.apply(E,s,[event(i,{roles:[]})],at+i,true);
 assert.equal(Object.keys(s.viewers).length,24);assert(!s.viewers[uid]);
 assert.equal(L.apply(E,s,[gift],at+300,true),0);
 assert(!JSON.stringify(L.localSnapshot(s)).includes('gift:777'));
 assert.equal(L.apply(E,s,[event(7)],at+400,true),1);
 assert.equal(L.apply(E,s,[gift],at+500,true),0);
 assert.equal(L.apply(E,s,[{...gift,eventId:'gift:778'}],at+600,true),1);
 assert.equal(s.viewers[uid].giftTotal,5);
});
test('small ring exposes exact cursor gaps and social unfollows are not new followers',async()=>{
 const user={id:'7',uniqueId:'test'};
 assert.equal(L.normalize({type:'social',data:{user,action:'unfollow'}},'studio',at).length,0);
 const stream=new FakeConnection(),b=createBridge({makeConnection:()=>stream,limit:3});
 const {generation}=b.start('studio');await new Promise(r=>setImmediate(r));
 for(let i=0;i<10;i++)stream.emit('chat',{user,comment:'msg '+i});
 const page=b.read(generation,2);
 assert.equal(page.dropped,5);assert.deepEqual(page.events.map(e=>e.seq),[8,9,10]);
 assert.equal(b.read(generation,page.cursor).dropped,0);b.disconnect();
});
test('invalid pairing headers are rejected without throwing',t=>{
 const m=require('./music.cjs').createMusic({file:path.join(directory(t),'m.json')});
 const token=m.pair();assert(m.authorized(token));assert(!m.authorized('é'.repeat(64)));
});
test('rejected snapshots and disk outages keep the session writable until the last edit commits',async t=>{
 const s=E.initial();E.apply(s,event(),at);
 const b=await bridge(t),id=randomUUID(),initial=await b.send(id,'/local/session',{op:'claim'});
 const {generation}=await b.send(id,'/local/connect',{username:'studio'});
 const attempts=[],errors=[];
 const w=S.writer({initial,read:()=>s,onError:e=>errors.push(e.status),post:async body=>{
  attempts.push(JSON.parse(body));
  if(attempts.length===1)throw Object.assign(Error('too large'),{status:413});
  if(attempts.length===2)throw Object.assign(Error('disk unavailable'),{status:503});
  return b.send(id,'/local/room',body);
 }});
 t.after(()=>w.close());
 w.dirty();await assert.rejects(w.drain(),{status:413});assert(w.pending);
 E.setLevel(s,uid,17);w.dirty();await assert.rejects(w.drain(),{status:503});
 assert(w.pending);assert.equal((await b.send(id,'/local/events?generation='+generation)).status,'connected');
 E.setLevel(s,uid,73);w.dirty();assert.equal(await w.drain(),2);
 assert(!w.pending);assert.deepEqual(errors,[413,503]);
 assert.notEqual(attempts[0].id,attempts[1].id);
 assert.deepEqual(attempts[1],attempts[2]);assert.equal(b.read().state.viewers[uid].level,73);
});
