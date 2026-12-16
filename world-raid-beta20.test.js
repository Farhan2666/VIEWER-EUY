'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),M=require('./motion'),W=require('./living-world'),S=require('./sprite-frames'),Art=require('./raid-art'),R=require('./raid'),RV=require('./raid-visual');
test('head-on steering passes on opposite sides without changing destinations',()=>{
 const p={x:60,y:100,ready:true,tx:180,ty:100,walking:true},q={x:180,y:100,ready:true,tx:60,ty:100,walking:true};
 let closest=Infinity,side=false;for(let i=0;i<180;i++){for(const a of [p,q]){const target={x:a.tx,y:a.ty},v=M.avoidStep(a,target,1.8,[p,q],16,(x,y)=>x>=15&&x<=225&&y>=60&&y<=140);a.x=v.x;a.y=v.y;}closest=Math.min(closest,Math.hypot(p.x-q.x,p.y-q.y));if(Math.abs(p.y-q.y)>12)side=true;}
 A.ok(side);A.ok(closest>=10);A.ok(p.x>140&&q.x<100);A.equal(p.tx,180);A.equal(q.tx,60);
});
test('steering never crosses a blocked map segment',()=>{
 const s=W.scene(480,270,{theme:'garden',environmentMode:'full'}),p={x:200,y:135,ready:true},q={x:212,y:135,ready:true};const o={x:p.x,y:p.y};const v=M.avoidStep(p,{x:280,y:135},3,[p,q],12,(x,y)=>W.segment(s.map,o,{x,y}));A.ok(W.segment(s.map,o,v));A.ok(s.map.walkable(v.x,v.y));
});
test('seven distinct authored combat tracks remain finite and return to stance',()=>{
 const signatures=new Set();for(const clip of ['attack','combo','jump_attack','hurt','dodge','victory','cheer']){
 const a=S.battlePose(clip,0),b=S.battlePose(clip,1);A.deepEqual(a,b);const samples=[];for(let j=0;j<=120;j++){const p=S.battlePose(clip,j/120);A.ok(Object.entries(p).filter(([k])=>k!=='blink').every(([,v])=>Number.isFinite(v)));A.ok(p.air>=0&&p.air<=8);if(p.air===0)A.ok(Math.min(p.liftL,p.liftR)<1e-6);if(j%10===0)samples.push(p);}signatures.add(JSON.stringify(samples));}A.equal(signatures.size,7);
});
test('six original runtime bosses and attack effects render distinct pixel silhouettes',()=>{
 const sig=new Set();for(let id=0;id<6;id++){let stack=0;const ops=[],c={save(){stack++;},restore(){stack--;},translate(){},rotate(){},scale(){},fillRect(...a){A.ok(a.every(Number.isFinite));ops.push([this.fillStyle,...a]);}};
 Art.boss(c,id,'attack',.46,100,130,96,null);Art.attack(c,id,100,130,96,{active:true,phase:.52,impact:true},'balanced');A.equal(stack,0);A.ok(ops.length>100&&ops.length<30000);sig.add(JSON.stringify(ops));}
 A.equal(sig.size,6);
});
test('raid presentation chooses real attack variants and preserves authoritative state',()=>{
 const now=1700000000000,r={status:'active',startedAt:now-2000,lastHitAt:now-500,participants:Object.fromEntries([0,1,2].map(i=>['v'+i,{id:'v'+i,username:'v'+i,taps:50-i,firstAt:now-1000,lastAt:now-500}]))};
 const draw=[0,1,2].map(i=>({v:{id:'v'+i},p:{},x:120+i*60,y:200,scale:1})),before=JSON.stringify(r);
 RV.arrange(draw,r,480,270,1/60,now);A.deepEqual(draw.map(a=>a.raidClip),['combo','attack','jump_attack']);A.equal(JSON.stringify(r),before);
});
