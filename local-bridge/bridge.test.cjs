'use strict';
const test=require('node:test'),A=require('node:assert/strict'),{EventEmitter}=require('node:events'),{createBridge}=require('./bridge.cjs'),E=require('../engine'),L=require('../live'),{projection}=require('../api/room');
const now=1700000000000,user={id:'101',uniqueId:'viewer',followInfo:{followStatus:1}};
function fixture(limit=2000){const sockets=[];class Socket extends EventEmitter{async connect(){this.emit('connected')}async disconnect(){this.emit('disconnected')}}const b=createBridge({makeConnection:()=>{const s=new Socket;sockets.push(s);return s},now:()=>now,limit});return {b,sockets};}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('connector events pass through LIVE normalization and avatar projection',async()=>{const {b,sockets}=fixture(),{generation}=b.start('@streamer');await tick();const s=sockets[0];s.emit('chat',{user,comment:'Halo'});s.emit('like',{user,likeCount:40});s.emit('gift',{user,gift:{id:'3',diamondCount:1000,type:1},groupId:'77',repeatCount:1,repeatEnd:false});s.emit('gift',{user,gift:{id:'3',diamondCount:1000,type:1},groupId:'77',repeatCount:1,repeatEnd:true});const r=b.read(generation);A.equal(r.status,'connected');A.equal(r.events.length,4);A.deepEqual(r.gifts,{raw:2,final:1,preview:1,ignored:0});const state=E.initial();L.apply(E,state,r.events.map(x=>x.event),now);const out=projection(state,now);A.equal(out.viewers['live:streamer:101'].action,'peek');A.equal(out.viewers['live:streamer:101'].bubble,'Halo');A.equal(out.party.tier,'big');A.equal(b.read(generation,4).events.length,0);});
test('old connections cannot inject events after session replacement',async()=>{const {b,sockets}=fixture(),a=b.start('first');await tick();const c=b.start('second');await tick();sockets[0].emit('chat',{user,comment:'old'});sockets[1].emit('chat',{user,comment:'new'});A.equal(b.read(a.generation).status,'replaced');A.equal(b.read(c.generation).events.length,1);A.equal(b.disconnect(a.generation),false);A.equal(b.read(c.generation).status,'connected');});
test('bounded event backlog reports loss instead of pretending complete delivery',async()=>{const {b,sockets}=fixture(2),{generation}=b.start('streamer');await tick();for(let i=0;i<3;i++)sockets[0].emit('chat',{user,comment:String(i)});const r=b.read(generation,0);A.equal(r.dropped,1);A.equal(r.events.length,2);A.equal(r.events[0].seq,2);});

test('mock real connector gift reaches local overlay as priority animation and is not double counted',async()=>{
 const P=require('../party'),MV=require('../music-visual'),{b,sockets}=fixture(),{generation}=b.start('streamer');await tick();
 const s=sockets[0],guest={id:'102',uniqueId:'guest'},d={user:guest,giftId:'9',giftDetails:{giftType:1,diamondCount:5},groupId:'55',repeatCount:3};
 s.emit('gift',{...d,repeatEnd:false});s.emit('gift',{...d,repeatEnd:true});s.emit('gift',{...d,repeatEnd:true});
 const batch=b.read(generation),state=E.initial();A.deepEqual(batch.gifts,{raw:3,final:2,preview:1,ignored:0});
 A.equal(L.apply(E,state,batch.events.map(x=>x.event),now,true),2);
 const id='live:streamer:102',viewer=projection(state,now+500).viewers[id];A.ok(viewer);const gift=P.giftVisual(viewer,now+500);A.ok(gift);A.equal(MV.priority({gift,music:true,announcement:true,party:true}),'gift');
 A.equal(state.viewers[id].giftTotal,15);A.equal(state.viewers[id].giftCount,1);A.equal(L.localSnapshot(state).viewers[id],undefined);
 A.equal(P.giftVisual(viewer,now+3600),null);A.equal(MV.priority({music:true}),'music');
});
test('batched read cursor advances only to last returned event when over 250 queued',async()=>{
 const {b,sockets}=fixture(500),{generation}=b.start('streamer');await tick();
 for(let i=0;i<260;i++)sockets[0].emit('chat',{user,comment:'msg '+i});
 const first=b.read(generation,0);A.equal(first.events.length,250);A.equal(first.cursor,250);
 const second=b.read(generation,first.cursor);A.equal(second.events.length,10);A.equal(second.cursor,260);
});
