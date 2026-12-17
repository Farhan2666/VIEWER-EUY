'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),W=require('./living-world'),V=require('./environment'),E=require('./engine'),L=require('./live'),{projection}=require('./api/room');
test('seven worlds and obstacle-free connected waypoint routes',()=>{
 A.deepEqual(W.themes,['garden','palm','battlefield','rooftop','mbg','kopdes','sd']);A.ok(W.maps.garden.props.some(p=>p.type==='fountain'&&p.x===240));A.ok(W.maps.palm.props.filter(p=>p.type==='palm').length>=10);
 A.deepEqual(W.maps.battlefield.props.filter(p=>p.type==='base').map(p=>p.team),['blue','red']);
 for(const map of Object.values(W.maps)){
  A.ok(map.nodes.length>300);const start=map.nodes[0];
  // Check every waypoint, not only the representative routes below.
  const reachable=new Set([start.id]),queue=[start.id];
  for(let i=0;i<queue.length;i++)for(const next of map.edges.get(queue[i]))if(!reachable.has(next)){reachable.add(next);queue.push(next);}
  A.equal(reachable.size,map.nodes.length,map.theme+' contains isolated walkable waypoints');
  for(const n of map.nodes.filter((_,i)=>i%31===0)){const path=W.route(map,start,n);A.ok(path.length>0,map.theme+' unreachable '+n.id);let prev=start;for(const point of path){A.ok(W.segment(map,prev,point));prev=point;}A.equal(path.at(-1).id,n.id);}
  for(const p of map.props)if(p.x>13&&p.x<467&&p.y>35&&p.y<256)A.equal(map.walkable(p.x,p.y),false);
 }
 A.equal(W.maps.battlefield.walkable(240,205),false);A.equal(W.maps.battlefield.walkable(100,205),true);
});
test('roaming and map switches preserve identity and avoid obstacles',()=>{
 let seed=12;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const crowd=Array.from({length:16},(_,i)=>({ready:false,id:'follower'+i,pose:{}}));
 for(const theme of W.themes){const s=W.scene(960,540,{theme,environmentMode:'full'});
  for(let i=0;i<600;i++)for(const p of crowd){const before=p.id;W.advance(p,1/30,i/30,s,1.35,i%180>=170,crowd,rand);const q=W.toMap(s,p.x,p.y);A.ok(s.map.walkable(q.x,q.y));A.equal(p.id,before);}
 }
});
test('separation cannot push an avatar into the fountain or across water',()=>{
 const s=W.scene(480,270,{theme:'garden',environmentMode:'full'}),p={x:240,y:135,ready:true};
 W.constrain(p,s,200,135);A.equal(p.x,200);A.equal(p.y,135);
 const b=W.scene(480,270,{theme:'battlefield',environmentMode:'full'}),r={x:240,y:230};W.constrain(r,b,240,180);A.equal(r.y,180);
});
test('classic modes and overlay settings remain compatible',()=>{
 A.equal(W.scene(720,270,{theme:'beach',environmentMode:'full'}),null);A.equal(W.scene(720,270,{theme:'palm',environmentMode:'ground'}),null);
 const s=E.initial();s.settings={...s.settings,environmentTheme:'battlefield',environmentAuto:false,environmentTime:'night'};
 A.equal(V.resolve(s.settings,0).theme,'battlefield');A.equal(V.resolve(s.settings,0).time,'night');
 A.equal(L.settings(s.settings).environmentTheme,'battlefield');A.equal(projection(s).settings.environmentTime,'night');
});
test('renderer caches ground and depth sprites',()=>{
 let count=0,composites=0;
 const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},ellipse(){},save(){},restore(){},translate(){},scale(){},rect(){},clip(){},drawImage(){composites++;}};
 const r=W.createRenderer(()=>{count++;return {getContext:()=>ctx};}),e=V.resolve({environmentTheme:'palm',environmentAuto:false,environmentMode:'full',environmentTime:'night'},0),s=W.scene(960,540,e),perf=V.profile('low');
 r.base(ctx,s,0,perf,960,540);const created=count;A.equal(created,1);
 let cursor=r.props(ctx,s,270,0,0);A.ok(cursor>0&&cursor<s.map.props.length);cursor=r.props(ctx,s,Infinity,cursor,0);A.equal(cursor,s.map.props.length);r.finish(ctx,s,e,0,perf);
 r.base(ctx,s,1,perf,960,540);A.equal(count,created);A.ok(composites>=s.map.props.length);
});
test('phone full garden never requires a full HD surface, including after map switches',()=>{
 const fake={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},ellipse(){},save(){},restore(){},translate(){},scale(){},rect(){},clip(){},drawImage(){}};
 const buffers=[];
 const r=W.createRenderer(()=>{const b={getContext:()=>fake};buffers.push(b);return b;});
 for(const theme of [...W.themes,'garden']){
  const s=W.scene(360,300,{theme,environmentMode:'full'});
  r.base(fake,s,0,{mobile:true,mode:'high',effects:4},360,300);
  A.equal(r.props(fake,s,Infinity,0,0),s.map.props.length);
  A.equal(buffers.filter(b=>b.width>1).length,1);
  A.ok(buffers.at(-1).width*buffers.at(-1).height<300000);
 }
});
test('unavailable 2D canvas falls back to immediate garden drawing',()=>{
 let draws=0;
 const c={fillRect(){draws++},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},ellipse(){},save(){},restore(){},translate(){},scale(){},rect(){},clip(){}};
 const r=W.createRenderer(()=>({getContext:()=>null}));
 const s=W.scene(960,540,{theme:'garden',environmentMode:'full'});
 r.base(c,s,1,{effects:1},960,540);
 A.equal(r.props(c,s,Infinity,0,1),s.map.props.length);A.ok(draws>20);
});
