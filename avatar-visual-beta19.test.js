'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),M=require('./motion'),MV=require('./music-visual'),S=require('./sprite-frames');
test('eight stable visual headings and matching fallback rows',()=>{
 const dirs=['right','front-right','front','front-left','left','back-left','back','back-right'];
 for(let i=0;i<8;i++){const q=i*Math.PI/4;A.equal(M.direction8(Math.cos(q),Math.sin(q),'unknown'),dirs[i]);const a=S.choose('walk',dirs[i]);A.equal(S.frame(a,0).count,24);}
 A.equal(M.direction8(.001,.001,'back-left'),'back-left');
 A.equal(M.direction8(1,.43,'right'),'right');
 A.equal(new Set(dirs.map(d=>S.frame(S.choose('walk',d),0).row)).size,8);
});
test('walk has alternating contact, forward travel and clean reused-pose channels',()=>{
 const p={},left=[],right=[];
 for(let i=0;i<64;i++){M.pose('walk',i/64,0,p);left.push(p.strideL);right.push(p.strideR);A.ok(Math.min(p.liftL,p.liftR)<.001);A.ok(Math.abs(p.strideL+p.strideR)<.001);}
 A.ok(Math.max(...left)>4&&Math.min(...left)<-4);A.ok(Math.max(...right)>4);
 M.pose('idle',0,0,p);A.equal(p.strideL,0);A.equal(p.liftL,0);
});
test('all ten choreography loops have bounded elbow motion and finite half beat poses',()=>{
 const b={energy:1,bass:.7},sig=new Set();
 for(let i=0;i<10;i++){
  const data=[];
  for(let j=0;j<=128;j++){const p=MV.pose({},b,i,j/16);A.ok(p.elbowL>=0&&p.elbowL<=.38&&p.elbowR>=0&&p.elbowR<=.38);A.ok(p.liftL>=0&&p.liftR>=0);A.ok(p.bob>=0&&p.bob<=6);data.push([p.armL,p.armR,p.liftL,p.liftR,p.strideL,p.strideR,p.elbowL,p.elbowR]);}
  A.deepEqual(data[0],data[128]);sig.add(JSON.stringify(data));
 }
 A.equal(sig.size,10);
});
test('rear diagonals retain back-facing garment and base outfit IDs',()=>{
 const v={base:15,gender:'female',outfit:30};
 A.deepEqual(S.garmentCell(v,'back-left'),S.garmentCell(v,'back'));
 A.deepEqual(S.garmentCell(v,'back-right'),S.garmentCell(v,'back'));
 for(let i=0;i<30;i++)A.equal(S.garmentCell({base:i,outfit:i},'front-left'),null);
});
