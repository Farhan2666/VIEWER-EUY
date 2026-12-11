'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),P=require('./party'),E=require('./engine'),L=require('./live'),M=require('./motion'),{projection,validate}=require('./api/room');
const t=1700000000000,host='streamer',user={id:'101',displayId:'viewer'},id='live:streamer:101';
const event=(d)=>({type:'gift',data:{user,...d}});
function emit(s,d,at=t){return L.apply(E,s,L.normalize(event(d),host,at),at,true);}
test('ten finite distinct eased gift tracks start and end at neutral',()=>{
 A.equal(P.giftModes.length,10);const signatures=new Set();
 for(let i=0;i<10;i++){const action='giftfx'+i;A.equal(M.frames[action],60);
  const signature=[];for(let j=0;j<=216;j++){const p=M.pose(action,j/60);for(const k of ['armL','armR','legL','legR','hip','bob','head','headScale'])A.ok(Number.isFinite(p[k]));if(j%18===0)signature.push([p.armL,p.armR,p.bob,p.hip,p.headScale]);}
  signatures.add(JSON.stringify(signature));for(const at of [0,3.6]){const p=M.pose(action,at);A.ok(Math.abs(p.armL)<1e-8&&Math.abs(p.bob)<1e-8&&Math.abs(p.headScale-1)<1e-8);}
 }A.equal(signatures.size,10);
});
test('streak previews render for unidentified follower, final counts once, local guest is not persisted',()=>{
 const s=E.initial(),gift={giftId:'2',gift:{type:1},giftDetails:{diamondCount:5},groupId:'7',repeatCount:2};
 A.equal(emit(s,{...gift,repeatEnd:false}),1);let v=s.viewers[id];A.equal(v.xp,0);A.equal(v.giftTotal,undefined);
 A.ok(P.giftVisual(v,t));A.ok(projection(s,t).viewers[id].giftFx);
 A.equal(emit(s,{...gift,repeatEnd:false},t+20),0);
 A.equal(emit(s,{...gift,repeatEnd:true},t+100),1);A.equal(v.giftTotal,10);A.equal(v.giftCount,1);
 A.equal(emit(s,{...gift,repeatEnd:true},t+200),0);A.equal(v.giftTotal,10);A.equal(v.giftFx.at,t);
 A.equal(L.localSnapshot(s).viewers[id],undefined);A.equal(projection(s,t+11000).viewers[id],undefined);A.ok(validate(s));
});
test('non-streak type beyond 2 and 3 accepts default false repeatEnd and separate message IDs',()=>{
 const s=E.initial(),d={giftId:'8',giftDetails:{giftType:4,diamondCount:7},repeatEnd:false,groupId:'5'};
 A.equal(emit(s,{...d,msgId:'21'}),1);A.equal(emit(s,{...d,msgId:'22'},t+1000),1);A.equal(s.viewers[id].giftTotal,14);A.equal(s.viewers[id].giftCount,2);
});
test('unknown amount or missing stable identity shows animation only, no invented XP',()=>{
 const s=E.initial();A.equal(emit(s,{giftId:'9',gift:{type:2},msgId:'6'}),1);
 A.equal(s.viewers[id].xp,0);A.equal(s.viewers[id].giftTotal,undefined);
 A.equal(emit(s,{giftId:'9',gift:{type:2,diamondCount:10}},t+4000),1);A.equal(s.viewers[id].giftTotal,undefined);
});
test('all manual modes project and expire; explicit hide and guest opt-out respected',()=>{
 const s=E.initial();for(let i=0;i<10;i++){const now=t+i*4000;E.apply(s,{id:'demo:test',type:'gift-preview',username:'test',roles:['follower'],giftMode:i},now);
 const v=projection(s,now).viewers['demo:test'];A.equal(P.giftVisual(v,now).mode,i);A.equal(P.giftVisual(v,now+3600),null);}
 const g=E.initial();g.settings.showGiftGuests=false;A.equal(emit(g,{giftId:'1',gift:{type:2,diamondCount:1},msgId:'1'}),0);A.equal(g.viewers[id],undefined);
});
