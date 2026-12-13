'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),G=require('./gift-choreo'),M=require('./motion'),MV=require('./music-visual'),F=require('./tools/gift-pose-tracks.json');
test('ten authored gift timelines reset and preserve planted feet unless airborne',()=>{
 const signatures=new Set();
 for(let i=0;i<10;i++){
  const neutral=G.pose(i,0);A.deepEqual(neutral,G.pose(i,1));const samples=[];
  for(let j=0;j<=216;j++){const p=G.pose(i,j/216),m=M.pose('giftfx'+i,j/60);for(const key of G.keys){A.ok(Number.isFinite(p[key]));A.ok(Number.isFinite(m[key]));A.ok(Math.abs(p[key]-m[key])<.6,key);}A.ok(p.air>=0&&p.air<=8);A.ok(Math.abs(p.strideL)<=6&&Math.abs(p.strideR)<=6);if(p.air<.01)A.ok(Math.min(p.liftL,p.liftR)<.01);if(j%9===0)samples.push(G.keys.map(k=>p[k]));}
  signatures.add(JSON.stringify(samples));const end=M.pose('giftfx'+i,3.6);A.equal(end.air,0);A.equal(end.armL,0);A.equal(end.strideL,0);
  for(const key of F.tracks[i]){const p=G.pose(i,key[0]);F.channels.forEach((k,j)=>A.ok(Math.abs(p[k]-key[j+1])<1e-7));}
 }
 A.equal(signatures.size,10);
});
test('gift timeline and back/front pixel renderer are bounded, balanced and distinct',()=>{
 const sig=new Set();for(let mode=0;mode<10;mode++){A.equal(G.phase(mode,0).opacity,0);A.equal(G.phase(mode,1).opacity,0);
  let depth=0;const ops=[],c={save(){depth++;},restore(){depth--;},translate(...v){A.ok(v.every(Number.isFinite));},scale(...v){A.ok(v.every(Number.isFinite));},fillRect(...v){A.ok(v.every(Number.isFinite));ops.push([this.fillStyle,...v]);}};
  for(const age of [.35,1.2,1.7,2.5,3.4]){const a={x:100,y:100,scale:1,giftVisual:{mode,age},giftPose:M.pose('giftfx'+mode,age)};G.paintBack(c,a,{mode:'balanced'});G.paintFront(c,a,{mode:'balanced'});A.equal(depth,0);}
  A.ok(ops.length>20&&ops.length<30000);sig.add(JSON.stringify(ops));}
 A.equal(sig.size,10);
});
test('dance foot lift and air transfer stays continuous around former discontinuity',()=>{
 for(let i=0;i<10;i++){let prev=null;for(let j=0;j<=512;j++){const p=MV.pose({},{energy:1,bass:.8},i,j/64);if(prev)for(const k of ['legL','legR','air'])A.ok(Math.abs(p[k]-prev[k])<.6,k);prev=p;}}
});
