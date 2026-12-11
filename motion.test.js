'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('./motion');
test('Indonesian and emoji expression mapping',()=>{for(const [s,m] of [['sedih 😢','sad'],['marah 😡','angry'],['wow','surprised'],['love ❤️','love'],['wkwk 😂','laugh'],['ngantuk','sleepy'],['senang','happy'],['halo','neutral']])assert.equal(M.mood(s),m)});
test('motion tracks expose twice as many keyframes at the same cycle speed',()=>{
 for(const [action,n,rate] of [['walk',32,32],['dance',48,24],['hearts',32,24],['gift',32,24],['chat',24,24]]){
  assert.equal(M.frames[action],n);
  for(let i=0;i<n;i++)assert.equal(M.pose(action,(i+.1)/rate).frame,i);
  assert.equal(M.pose(action,(n+.1)/rate).frame,0);
 }
});
test('poses interpolate between keyframes and reset reused pose state on action changes',()=>{
 const left=M.pose('walk',3/32),right=M.pose('walk',4/32),out={};
 assert.equal(M.pose('walk',3.5/32,0,out),out);
 assert.ok(Math.abs(out.legL-(left.legL+right.legL)/2)<1e-10);
 assert.equal(M.pose('spin',.5,0,out).turn,'right');
 assert.equal(M.pose('walk',0,0,out).turn,undefined);
 assert.equal(M.pose('peek',4).headScale,1);
});
test('overlap correction moves gently and does not push a reacting avatar',()=>{
 const center={x:160,y:195,fixed:true},walking={x:162,y:195};
 M.separate([center,walking],320,270,1,55,1/60);
 assert.deepEqual(center,{x:160,y:195,fixed:true});
 assert.ok(walking.x>162&&walking.x<166);
});
test('an idle avatar occasionally chooses a wider walk without stepping outside the area',()=>{
 const area=M.crowdArea(900,480,1,8,55),p={x:450,y:420},random=()=>.4;
 const nearby=M.chooseSpot(p,area,[],random),roam=M.chooseSpot(p,area,[],random,false,true);
 assert.ok(Math.hypot(roam.x-p.x,roam.y-p.y)>Math.hypot(nearby.x-p.x,nearby.y-p.y)*2);
 assert.ok(roam.x>=area.left&&roam.x<=area.right&&roam.y>=area.top&&roam.y<=area.floor);
});
test('nearby idle avatars briefly socialize and yield immediately to a live reaction',()=>{
 const social=M.idleSocial(()=>0),a={x:120,y:220,p:{x:120,y:220,walking:false}},b={x:165,y:223,p:{x:165,y:223,walking:false}},far={x:300,y:220,p:{walking:false}};
 assert.deepEqual(social([a,far],0,1,null),null);
 assert.equal(social([a,b],2,1,null).second,b);
 assert.equal(social([a,b],3,1,null).age,1);
 assert.ok(a.p.socialUntil>3);
 b.fixed=true;
 assert.equal(social([a,b],3.1,1,null),null);
 assert.equal(a.p.socialUntil,0);
 b.fixed=false;
 assert.equal(social([a,b],3.2,1,null),null);
 assert.equal(social([a,b],9,1,{}),null);
});
test('four directional movement',()=>{assert.equal(M.direction(10,0),'right');assert.equal(M.direction(-10,0),'left');assert.equal(M.direction(0,10),'front');assert.equal(M.direction(0,-10),'back')});
test('bubbles alone avoid overlap across viewport sizes',()=>{for(const w of [320,480,720,1080,1920])for(const h of [270,480,1080,1920])for(const n of [1,8,30,100]){const boxes=[];for(let i=0;i<n;i++){let b=M.placeBubble({anchorX:w*.45+(i%7)*3,anchorY:h*.72,w:Math.min(150,w-16),h:25+(i%3)*15},boxes,w,h,6);if(b){assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w&&b.y+b.h<=h);assert.ok(!boxes.some(a=>M.overlaps(a,b,6)));boxes.push(b)}}assert.ok(boxes.length>0);}});
test('wandering stays in bounds and remains still during reaction',()=>{let p={};for(let i=0;i<600;i++){M.advance(p,.016,i*.016,480,270,1,false,()=>.71);assert.ok(p.x>=0&&p.x<=480&&p.y>=0&&p.y<=270)}let x=p.x,y=p.y;M.advance(p,.016,10,480,270,1,true,()=>.1);assert.equal(p.x,x);assert.equal(p.y,y);assert.equal(p.walking,false)});
test('resize clamps target and prevents endless edge walking',()=>{let p={ready:true,x:800,y:500,tx:1000,ty:600,until:Infinity,dir:'right'};M.advance(p,.016,1,320,270,1,false,()=>.5);assert.ok(p.tx<=320&&p.ty<=270);for(let i=0;i<500;i++)M.advance(p,.016,1+i*.016,320,270,1,true,()=>.5);assert.equal(p.walking,false)});
test('avatars may occupy the same position',()=>{const a={},b={};M.advance(a,.016,0,480,270,1,false,()=>.5);M.advance(b,.016,0,480,270,1,false,()=>.5);assert.equal(a.x,b.x);assert.equal(a.y,b.y)});

test('balanced spacing reduces close-pair crowding without rigid slots',()=>{function simulate(spacing,count,w,h){let seed=42;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};const ps=Array.from({length:count},()=>({ready:true,x:w/2,y:h-65,tx:w/2,ty:h-65,until:0,dir:'front'})),area=M.crowdArea(w,h,1.35,count,55);let close=0,frames=0;for(let i=0;i<600;i++){for(const p of ps){M.advance(p,.033,i*.033,w,h,1.35,false,rng,{neighbors:ps.filter(x=>x!==p),count,spacing});assert.ok(Number.isFinite(p.x)&&p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);}if(i>180&&i%10===0){for(let a=0;a<count;a++)for(let b=a+1;b<count;b++)if(Math.hypot((ps[a].x-ps[b].x)/area.rx,(ps[a].y-ps[b].y)/area.ry)<.55)close++;frames++;}}return close/frames;}for(const [n,w,h] of [[8,480,300],[24,480,300],[8,320,270]])assert.ok(simulate(55,n,w,h)<simulate(0,n,w,h)*.65);});
test('spacing is optional and paused reactions are not pushed by neighbors',()=>{assert.equal(M.spaceValue(undefined),55);assert.equal(M.spaceValue(0),0);assert.equal(M.spaceValue(120),100);const p={ready:true,x:220,y:240,tx:220,ty:240,until:0,dir:'front'},other={...p};for(let i=0;i<100;i++)M.advance(p,.016,i*.016,480,300,1,true,()=>.5,{neighbors:[other],count:2,spacing:55});assert.equal(p.x,220);assert.equal(p.y,240);assert.equal(p.walking,false);});
test('dense idle layout adapts spacing and keeps targets inside compact area',()=>{let sparse=M.crowdArea(480,300,1.35,8,55),dense=M.crowdArea(480,300,1.35,100,55);assert.ok(dense.rx<sparse.rx);let p={x:240,y:240};let neighbors=Array.from({length:15},()=>({ready:true,x:240,y:240}));let spot=M.chooseSpot(p,dense,neighbors,()=>.5);assert.ok(spot.x>=dense.left&&spot.x<=dense.right&&spot.y>=dense.top&&spot.y<=dense.floor);assert.ok(M.crowdCost(spot.x,spot.y,neighbors,dense)<M.crowdCost(p.x,p.y,neighbors,dense));});

// Local beta 3: presentation regressions.
test('chat spam coalesces and does not pause walking; commands interrupt then queue',()=>{let p={},v={action:'chat',actionAt:10000};assert.equal(M.visualReaction(v,p,10000).age,0);v.actionAt=10300;assert.ok(Math.abs(M.visualReaction(v,p,10300).age-.3)<1e-8);assert.equal(M.visualReaction(v,p,10400).blocksWalk,false);v={action:'jump',actionAt:10450};assert.equal(M.visualReaction(v,p,10450).action,'jump');v={action:'wave',actionAt:10500};assert.equal(M.visualReaction(v,p,10500).action,'jump');assert.equal(M.visualReaction(v,p,11500).action,'wave');assert.equal(M.visualReaction(v,p,13000),null);});
test('visual pose transition is continuous and walk survives chat',()=>{const p={};M.blendPose(p,{armL:0,legL:0,headScale:1},'idle',1/60);let v=M.blendPose(p,{armL:-6,legL:4,headScale:1,gesture:true},'walk',1/60,true);assert.ok(v.armL<0&&v.armL>-6&&v.strideL>0);const walk=M.pose('walk',.2),chat=M.pose('chat',.2);M.locomotionPose(chat,walk,'chat');assert.equal(chat.legL,walk.legL);assert.equal(chat.legR,walk.legR);for(let i=0;i<120;i++){v=M.blendPose(p,M.pose('idle',i/60),'idle',1/60);assert.ok(Number.isFinite(v.armL)&&Number.isFinite(v.headScale));}assert.ok(Math.abs(v.strideL)<.001);});
test('reaction backlog is bounded and old snapshots do not replay',()=>{const p={};for(let i=0;i<20;i++)M.visualReaction({action:['jump','wave','dance','clap','spin'][i%5],actionAt:10000+i*20},p,10000+i*20);assert.ok(p.visualReaction.queue.length<=3);assert.equal(M.visualReaction({action:'chat',actionAt:10000},p,30000),null);});
