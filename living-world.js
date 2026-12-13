'use strict';
// Original Viewer Euy pixel scenery. Coordinates, obstacle footprints and depth anchors
// share one logical map; the existing avatar atlas and progression are untouched.
function createLivingWorld(){
 const Motion=typeof module!=='undefined'?require('./motion'):ViewerMotion;
 const WIDTH=480,HEIGHT=270,STEP=10,COLS=48,ROWS=27;
 const themes=['garden','palm','battlefield','rooftop'];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const noise=n=>{const v=Math.sin(n*127.1+91.7)*43758.5453;return v-Math.floor(v);};
 const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)));};
 const poly=(c,color,points)=>{c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fill();};
 const ellipse=(c,x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 const stroke=(c,color,width,pts)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.stroke();};
 const prop=(type,x,y,rx,ry,extra={})=>({type,x,y,rx,ry,...extra});
 const pond=(x,y,w,h)=>({x,y,w,h});
 function makeMap(theme){
  let props=[],water=[],bridges=[],paths=[],grass='#557f48',dark='#436a41',light='#6b9350';
  const add=(type,x,y,rx,ry,extra)=>props.push(prop(type,x,y,rx,ry,extra));
  const path=(x,y,w,h)=>paths.push({x,y,w,h});
  if(theme==='garden'){
   path(176,0,128,270);path(0,82,480,106);path(102,52,276,167);
   add('fountain',240,135,25,19);
   for(const [x,y] of [[40,64],[91,44],[384,47],[444,75],[38,225],[101,239],[385,239],[448,218]])add('tree',x,y,10,7);
   for(const [x,y] of [[146,69],[334,69],[145,202],[335,202]])add('bench',x,y,16,7);
   for(const [x,y] of [[166,50],[314,50],[166,222],[314,222],[74,104],[406,104]])add('lamp',x,y,4,4);
   for(const [x,y] of [[115,82],[365,82],[110,199],[370,199],[38,163],[442,163],[205,72],[275,196]])add('flowers',x,y,12,6);
   water=[pond(0,0,52,27),pond(428,243,52,27)];
  }else if(theme==='palm'){
   grass='#4e7841';dark='#3a623b';light='#72964a';
   path(194,0,92,270);path(0,112,480,49);path(122,68,236,144);
   for(const [x,y] of [[32,55],[88,76],[150,39],[329,38],[391,69],[451,49],[37,104],[435,109],[52,223],[111,245],[367,240],[433,229],[29,267],[463,267]])add('palm',x,y,9,6);
   add('fountain',240,130,21,16);
   for(const [x,y] of [[178,88],[304,88],[172,183],[307,183]])add('bench',x,y,15,7);
   for(const [x,y] of [[153,102],[327,102],[153,191],[327,191]])add('lamp',x,y,4,4);
   for(const [x,y] of [[121,62],[359,62],[117,192],[359,192],[91,105],[399,163],[202,101],[278,168]])add('flowers',x,y,12,6);
   water=[pond(0,172,84,28),pond(396,172,84,28)];
   bridges=[{x:54,y:166,w:30,h:40},{x:396,y:166,w:30,h:40}];
  }else if(theme==='rooftop'){
   grass='#34334c';dark='#29283c';light='#414059';
   add('dj',240,83,26,11);add('speaker',153,83,9,8);add('speaker',327,83,9,8);
   for(const [x,y] of [[54,106],[426,106],[54,199],[426,199]])add('lounge',x,y,18,10);
   for(const [x,y] of [[91,73],[389,73],[91,234],[389,234]])add('planter',x,y,11,8);
   for(const [x,y] of [[110,153],[370,153],[110,216],[370,216]])add('lamp',x,y,4,4);
  }else{
   grass='#4b6947';dark='#344d3b';light='#658050';
   path(24,31,130,78);path(65,75,350,40);path(205,0,70,190);path(45,139,390,40);path(325,167,128,103);path(79,156,44,114);
   water=[pond(0,190,480,28)];
   bridges=[{x:75,y:184,w:48,h:40},{x:355,y:184,w:48,h:40}];
   add('base',76,75,29,19,{team:'blue'});add('base',410,255,29,18,{team:'red'});
   for(const [x,y,team] of [[159,66,'blue'],[101,159,'blue'],[333,84,'red'],[331,175,'red']])add('tower',x,y,10,8,{team});
   for(const [x,y] of [[34,145],[42,249],[151,249],[447,75],[405,33],[298,41],[183,132],[291,126]])add('ruin',x,y,11,7);
   for(const [x,y] of [[40,48],[185,49],[464,57],[455,164],[195,263],[293,257],[22,265]])add('tree',x,y,10,7);
   for(const [x,y] of [[135,125],[344,132],[174,173],[294,171]])add('flowers',x,y,13,6);
   add('lamp',213,157,4,4);add('lamp',267,157,4,4);
  }
  props.sort((a,b)=>a.y-b.y);
  const map={theme,props,water,bridges,paths,grass,dark,light};
  map.walkable=(x,y)=>{
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<13||x>WIDTH-13||y<35||y>HEIGHT-14)return false;
   const onBridge=bridges.some(r=>x>=r.x+4&&x<=r.x+r.w-4&&y>=r.y-3&&y<=r.y+r.h+3);
   if(!onBridge&&water.some(r=>x>r.x-4&&x<r.x+r.w+4&&y>r.y-4&&y<r.y+r.h+4))return false;
   return !props.some(p=>((x-p.x)/(p.rx+5))**2+((y-p.y)/(p.ry+4))**2<1);
  };
  const nodes=[],valid=new Uint8Array(COLS*ROWS);
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const x=i*STEP+5,y=j*STEP+5,id=j*COLS+i;if(map.walkable(x,y)){nodes.push({id,x,y});valid[id]=1;}}
  const nodeById=new Map(nodes.map(n=>[n.id,n]));
  map.nodes=nodes;map.valid=valid;map.nodeById=nodeById;
  map.edges=new Map(nodes.map(p=>[p.id,[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>{const x=p.id%COLS+dx,y=Math.floor(p.id/COLS)+dy;return x>=0&&x<COLS&&y>=0&&y<ROWS?nodeById.get(y*COLS+x):null;}).filter(n=>n&&segment(map,p,n)).map(n=>n.id)]));
  return map;
 }
 const maps=Object.fromEntries(themes.map(t=>[t,makeMap(t)]));
 function scene(w,h,s){
  const map=maps[s.theme];if(!map||!['light','full'].includes(s.environmentMode)||w<50||h<85)return null;
  const unit=Math.min(w/WIDTH,h/HEIGHT),width=WIDTH*unit,height=HEIGHT*unit;
  return {map,unit,left:(w-width)/2,top:s.environmentMode==='light'?h-height:(h-height)/2,width,height,key:[map.theme,w,h,s.environmentMode].join(':'),full:s.environmentMode==='full'};
 }
 const toMap=(s,x,y)=>({x:(x-s.left)/s.unit,y:(y-s.top)/s.unit});
 const toScreen=(s,x,y)=>({x:s.left+x*s.unit,y:s.top+y*s.unit});
 function nearest(map,x,y){let best=null,d=Infinity;for(const n of map.nodes){const q=(x-n.x)**2+(y-n.y)**2;if(q<d){d=q;best=n;}}return best;}
 function segment(map,a,b){
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2));
  for(let i=0;i<=n;i++){const t=i/n;if(!map.walkable(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}return true;
 }
 function route(map,start,goal){
  const a=nearest(map,start.x,start.y),b=nearest(map,goal.x,goal.y);if(!a||!b)return [];
  if(a.id===b.id)return [a];
  const parent=new Int32Array(COLS*ROWS);parent.fill(-1);parent[a.id]=a.id;
  const queue=[a.id];for(let k=0;k<queue.length;k++){
   const id=queue[k];if(id===b.id)break;
   for(const next of map.edges.get(id)){if(parent[next]!==-1)continue;parent[next]=id;queue.push(next);}
  }
  if(parent[b.id]===-1)return [];
  const result=[];for(let id=b.id;;id=parent[id]){result.push(map.nodeById.get(id));if(id===a.id)break;}result.reverse();
  // Skip collinear and safely visible waypoints to avoid robotic grid walking.
  const smooth=[];let anchor=start;
  for(let i=0;i<result.length;){let j=i;while(j+1<result.length&&segment(map,anchor,result[j+1]))j++;smooth.push(result[j]);anchor=result[j];i=j+1;}
  return smooth;
 }
 function constrain(p,s,oldX,oldY){
  const dest=toMap(s,p.x,p.y),old=toMap(s,oldX,oldY);
  if(s.map.walkable(dest.x,dest.y)&&(!s.map.walkable(old.x,old.y)||segment(s.map,old,dest)))return;
  if(s.map.walkable(old.x,old.y)){p.x=oldX;p.y=oldY;return;}
  const n=nearest(s.map,dest.x,dest.y)||s.map.nodes[0];Object.assign(p,toScreen(s,n.x,n.y));p.worldRoute=[];p.worldUntil=0;
 }
 function pickSpot(s,p,neighbors,random,spawn=false){
  let best=null,score=Infinity;const map=s.map,current=toMap(s,p.x,p.y);
  for(let i=0;i<24;i++){
   const n=map.nodes[Math.min(map.nodes.length-1,Math.floor(random()*map.nodes.length))];
   const screen=toScreen(s,n.x,n.y);let cost=spawn?0:Math.abs(Math.hypot(n.x-current.x,n.y-current.y)-65)*.025;
   for(const q of neighbors||[])if(q!==p&&q.ready){const d=Math.hypot(q.x-screen.x,q.y-screen.y)/s.unit;cost+=Math.max(0,36-d)*.16;}
   if(cost<score){score=cost;best=n;}
  }
  return best||map.nodes[0];
 }
 function init(p,s,now,neighbors,random){
  if(p.worldKey===s.key&&p.ready)return;
  let n;if(p.ready&&Number.isFinite(p.x)&&Number.isFinite(p.y)){const q=toMap(s,p.x,p.y);n=nearest(s.map,q.x,q.y);}
  else n=pickSpot(s,p,neighbors,random,true);
  Object.assign(p,toScreen(s,n.x,n.y));p.tx=p.x;p.ty=p.y;p.ready=true;p.dir=p.dir||'front';p.walking=false;
  p.worldKey=s.key;p.worldRoute=[];p.worldUntil=now+.25+random()*1.5;p.worldPartyGoal=null;p.worldPartyGoalAt=0;p.walkSpeed=0;p.avoidSide=0;p.worldBlockedAt=null;
 }
 function walk(p,dt,s,scale,neighbors=[],now=0){
  const r=p.worldRoute;if(!r?.length){p.walking=false;return;}
  const n=r[0],q=toScreen(s,n.x,n.y),dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
  if(d<.6){r.shift();p.walking=false;return;}
  const speed=38*s.unit;p.walkSpeed+=(speed-p.walkSpeed)*Math.min(1,dt*9);
  const step=Math.min(d,Math.max(0,dt)*p.walkSpeed),ox=p.x,oy=p.y;
  const origin=toMap(s,ox,oy),valid=(x,y)=>{const dest=toMap(s,x,y);return s.map.walkable(dest.x,dest.y)&&segment(s.map,origin,dest);};
  const next=Motion.avoidStep(p,q,step,neighbors,Math.max(6,Math.min(16*s.unit,18*scale)),valid);
  p.x=next.x;p.y=next.y;constrain(p,s,ox,oy);p.tx=q.x;p.ty=q.y;
  const mx=p.x-ox,my=p.y-oy,moved=Math.hypot(mx,my);
  if(moved<.001){p.worldBlockedAt??=now;p.walking=false;if(now-p.worldBlockedAt>1.8){p.worldRoute=[];p.worldUntil=now+.3;p.worldPartyGoal=null;p.worldBlockedAt=null;}return;}
  p.worldBlockedAt=null;p.gait=(p.gait||0)+moved/Math.max(4,26*scale);
  p.dir=Motion.direction(mx,my,p.dir);p.walking=true;
 }
 function advance(p,dt,now,s,scale,paused,neighbors,random=Math.random){
  init(p,s,now,neighbors,random);p.worldPartyGoal=null;
  if(paused){p.worldRoute=[];p.worldUntil=now+.5;p.until=now+.5;p.tx=p.x;p.ty=p.y;p.walking=false;p.walkSpeed=0;return p;}
  if(!p.worldRoute.length&&now>=p.worldUntil){
   const goal=pickSpot(s,p,neighbors,random),start=toMap(s,p.x,p.y);p.worldRoute=route(s.map,start,goal);p.worldUntil=now+2+random()*3;
  }
  walk(p,dt,s,scale,neighbors,now);
  if(!p.worldRoute.length){p.tx=p.x;p.ty=p.y;p.until=now+2;}
  return p;
 }
 function toward(p,target,dt,now,s,scale,neighbors=[]){
  const q=toMap(s,target.x,target.y),n=nearest(s.map,q.x,q.y);
  if(n&&p.worldPartyGoal!==n.id&&now>=p.worldPartyGoalAt){p.worldRoute=route(s.map,toMap(s,p.x,p.y),n);p.worldPartyGoal=n.id;p.worldPartyGoalAt=now+.5;}
  walk(p,dt,s,scale,neighbors,now);p.walking=false;p.until=now+.6;return p;
 }
 function terrain(c,m){
  if(m.theme==='rooftop'){
   box(c,0,0,WIDTH,HEIGHT,'#151c33');
   for(let i=0;i<20;i++){const x=i*25,y=10+noise(i+91)*23,w=18+noise(i+7)*13;box(c,x,y,w,70-y,'#283149');for(let yy=y+6;yy<62;yy+=7)for(let xx=x+4;xx<x+w-2;xx+=6)if(noise(xx+yy*19)>.48)box(c,xx,yy,2,3,noise(xx+yy)>.6?'#c7a46a':'#617c9e');}
   box(c,10,37,460,224,'#26263b');box(c,15,42,450,214,'#37364d');
   for(let y=45;y<255;y+=12)for(let x=17;x<463;x+=12){box(c,x,y,11,11,noise(x+y*7)>.5?'#3e3d55':'#38374f');}
   box(c,10,35,460,5,'#666b85');box(c,10,257,460,5,'#666b85');box(c,10,36,4,224,'#666b85');box(c,466,36,4,224,'#666b85');
   box(c,118,103,244,105,'#242438');box(c,122,107,236,97,'#4a4465');
   for(let j=0;j<5;j++)for(let i=0;i<10;i++){const x=124+i*23,y=111+j*18;box(c,x,y,21,16,['#5a5078','#4b5677','#60506f'][(i+j)%3]);box(c,x+1,y+1,19,1,'#9280b6');box(c,x+1,y+14,19,1,'#302c48');box(c,x+10,y+7,2,2,'#776c99');}
   for(let i=0;i<38;i++){box(c,120+i*6,105,4,1,i%2?'#c897e6':'#85bfdb');box(c,120+i*6,206,4,1,i%2?'#c897e6':'#85bfdb');}
   box(c,180,56,120,31,'#26283e');box(c,182,57,116,3,'#7e7d9d');box(c,186,90,108,5,'#615778');
   for(let i=0;i<20;i++){box(c,20+i*23,39,3,3,i%2?'#e7c48b':'#9b91c0');box(c,20+i*23,254,3,2,'#a7a2c3');}
   return;
  }
  box(c,0,0,WIDTH,HEIGHT,m.grass);
  for(let y=0;y<HEIGHT;y+=6)for(let x=0;x<WIDTH;x+=6){
   const n=noise(x*73+y*13),coarse=noise(Math.floor(x/24)*91+Math.floor(y/18)*71);
   // Fine clustered vegetation instead of a uniform checkerboard.
   if(coarse<.3&&n<.48)box(c,x,y,6,6,m.dark);else if(coarse>.65&&n>.42)box(c,x,y,6,6,m.light);
   if(n>.67){const gx=x+1+Math.floor(noise(x+y*21)*3),gy=y+2;box(c,gx,gy,2,3,m.dark);box(c,gx-1,gy+1,1,2,m.light);box(c,gx+2,gy-1,1,3,m.light);}
   if(n>.9){box(c,x+2,y+2,1,2,'#a5b66a');box(c,x+4,y+4,2,1,'#93a65c');}
   if(n<.035){box(c,x+1,y+3,3,2,'#747c63');box(c,x+1,y+2,2,1,'#a6a68b');}
   if(m.theme==='garden'&&n>.965){box(c,x+2,y+1,1,4,'#386943');box(c,x+1,y,3,2,'#f6cb87');box(c,x+2,y,1,1,'#fff2c1');}
   if(m.theme==='palm'&&n>.94){box(c,x+1,y+3,4,2,'#597b3a');box(c,x+2,y+2,2,3,'#829e4e');}
  }
  for(const r of m.paths){
   box(c,r.x-2,r.y-2,r.w+4,r.h+4,m.dark);box(c,r.x,r.y,r.w,r.h,m.theme==='palm'?'#b4945c':'#ac997d');
  }
  for(let y=0;y<HEIGHT;y+=8)for(let x=0;x<WIDTH;x+=12){
   const xx=x+((y/8)%2)*6,n=noise(x*11+y*71);if(m.paths.some(r=>xx>=r.x+2&&xx+10<=r.x+r.w-2&&y>=r.y+2&&y+6<=r.y+r.h-2)){
    if(m.theme==='palm'){if(n>.48)box(c,xx+2,y+3,2+(n>.8?2:0),1,'#9d7e4e');}
    else {const stone=m.theme==='battlefield'?['#827b73','#9b9383','#b7aa93']:['#a48f79','#bca88c','#d1bc9b'];box(c,xx,y,11,7,'#8b7c68');box(c,xx+1,y+1,9,5,stone[n>.68?2:n<.24?0:1]);box(c,xx+2,y+1,7,1,'#d6c3a2');box(c,xx+2,y+5,7,1,'#94826c');if(n>.87){box(c,xx+5,y+3,2,1,'#897f69');box(c,xx+6,y+4,1,1,'#897f69');}}
   }
  }
  for(const r of m.water){
   box(c,r.x,r.y-3,r.w,r.h+6,'#687c67');box(c,r.x,r.y,r.w,r.h,'#25556b');
   box(c,r.x,r.y+2,r.w,Math.max(1,r.h-4),'#347f91');
   for(let y=r.y+3;y<r.y+r.h-3;y+=4)for(let x=r.x+2;x<r.x+r.w-2;x+=5){const q=noise(x*31+y*53);if(q>.5)box(c,x,y,Math.min(4,r.x+r.w-x),2,q>.83?'#438f9f':'#3d8392');else if(q<.2)box(c,x,y,3,2,'#2c6e86');}
   for(let x=r.x;x<r.x+r.w;x+=8){box(c,x,r.y-1,6,2,'#8e9e81');box(c,x+2,r.y+1,3,1,'#a5bd9a');}
   for(let i=0;i<Math.floor(r.w/9);i++){const x=r.x+noise(i+17)*r.w,y=r.y+3+noise(i+54)*(r.h-7);box(c,x,y,Math.min(7,r.x+r.w-x),1,'#56a6aa');}
  }
  for(const r of m.bridges){
   box(c,r.x,r.y,r.w,r.h,'#624632');box(c,r.x+2,r.y,r.w-4,r.h,'#bb9864');
   for(let y=r.y+2;y<r.y+r.h;y+=5){box(c,r.x+3,y,r.w-6,1,'#75563c');box(c,r.x+3,y+1,r.w-6,1,'#d0ad77');}
   for(const x of [r.x,r.x+r.w-3]){box(c,x,r.y,3,r.h,'#79583d');for(let y=r.y;y<r.y+r.h;y+=13)box(c,x-1,y,5,5,'#d1ad78');}
  }
  // Map-specific decorative details stay inside existing non-walkable footprints
  // or are flat ground decals, so navigation and prop depth remain valid.
  if(m.theme==='garden'){
   for(const x of [160,320])for(const y of [92,178]){ellipse(c,x,y,13,8,'#8b7f6b');ellipse(c,x,y,10,6,'#d4bf9b');ellipse(c,x,y,6,3,'#a18d77');box(c,x-1,y-4,2,8,'#e4d3ad');box(c,x-5,y-1,10,2,'#e4d3ad');}
   for(const r of m.paths)for(let x=r.x+8;x<r.x+r.w-8;x+=12){if(r.y>0)box(c,x,r.y+1,7,2,'#dfc99f');}
  }
  if(m.theme==='palm'){for(const r of m.paths)for(let k=0;k<20;k++){const x=r.x+5+noise(k+r.x)*Math.max(0,r.w-10),y=r.y+5+noise(k+r.y+8)*Math.max(0,r.h-10);box(c,x,y,3,1,'#c1a16a');box(c,x+1,y+1,2,1,'#967847');}}
  if(m.theme==='battlefield'){
   for(const [x,y] of [[165,99],[313,99],[166,156],[312,155]]){poly(c,'#9c8563',[[x,y-7],[x+9,y],[x,y+7],[x-9,y]]);poly(c,'#6c6b68',[[x,y-5],[x+6,y],[x,y+5],[x-6,y]]);box(c,x-1,y-2,3,4,'#ddba72');}
   ellipse(c,240,120,29,19,'#706a62');ellipse(c,240,120,26,16,'#c2ac87');ellipse(c,240,120,22,13,'#a29175');
   stroke(c,'#f4ca79',2,[[240,109],[255,120],[240,131],[225,120],[240,109]]);stroke(c,'#e5bb72',1,[[233,120],[240,115],[247,120],[240,125],[233,120]]);
  }
 }
 function sprite(c,p){
  const x=48,y=58;const shadow=()=>ellipse(c,x,y+1,Math.max(5,p.rx+3),Math.max(3,p.ry*.55),'rgba(20,37,25,.32)');
  shadow();
  if(p.type==='dj'){
   box(c,x-29,y-23,58,26,'#202035');box(c,x-28,y-25,56,9,'#66607f');box(c,x-25,y-14,50,11,'#49415e');box(c,x-24,y-3,48,3,'#8072aa');
   for(const dx of [-16,16]){ellipse(c,x+dx,y-21,8,5,'#242338');ellipse(c,x+dx,y-21,3,2,'#b9a6db');}
   box(c,x-5,y-24,10,7,'#312e45');for(let i=0;i<5;i++)box(c,x-4+i*2,y-22,1,2,'#9cc4bc');
  }else if(p.type==='speaker'){
   box(c,x-9,y-29,18,29,'#222239');box(c,x-7,y-27,14,25,'#44445d');for(const dy of [-20,-8]){ellipse(c,x,y+dy,5,5,'#222338');ellipse(c,x,y+dy,2,2,'#777494');}
  }else if(p.type==='lounge'){
   box(c,x-19,y-17,38,17,'#25273c');box(c,x-17,y-15,34,7,'#736284');box(c,x-16,y-7,32,7,'#927da3');box(c,x-19,y-11,4,12,'#544660');box(c,x+15,y-11,4,12,'#544660');
  }else if(p.type==='planter'){
   box(c,x-11,y-11,22,12,'#64516b');box(c,x-9,y-12,18,3,'#91809d');for(const dx of [-7,0,7]){ellipse(c,x+dx,y-16,7,8,'#3d775f');ellipse(c,x+dx-1,y-18,4,5,'#6f9c79');}
  }else if(p.type==='tree'){
   box(c,x-4,y-27,9,27,'#654735');box(c,x-2,y-26,3,24,'#a3794b');
   for(const [dx,dy,rx,ry] of [[0,-37,17,16],[-13,-29,13,12],[14,-29,13,12],[0,-22,19,11]]){
    ellipse(c,x+dx,y+dy,rx,ry,'#244e36');ellipse(c,x+dx-1,y+dy-3,rx-2,ry-2,'#3f7742');ellipse(c,x+dx-4,y+dy-6,rx*.6,ry*.5,'#669a4d');
   }
   // Hand-shaped leaf clusters and branch highlights in the cached tree sprite.
   for(let i=0;i<42;i++){const a=noise(i+3)*6.28,rr=noise(i+23)*18,px=x+Math.cos(a)*rr,py=y-32+Math.sin(a)*rr*.78;box(c,px,py,3,2,i%4===0?'#b0c66b':i%3?'#82a855':'#315e39');box(c,px+1,py-1,2,1,i%3?'#94b55f':'#4f8047');}
   box(c,x-2,y-17,2,11,'#c29761');box(c,x+2,y-10,2,6,'#4a382d');
  }else if(p.type==='palm'){
   // Oil palm: stout patterned trunk, arching pinnate fronds, clustered orange fruit.
   box(c,x-5,y-39,10,39,'#58412d');box(c,x-3,y-38,5,38,'#9b7750');
   for(let j=0;j<9;j++){const yy=y-j*4;poly(c,'#654a34',[[x-5,yy-3],[x,yy-1],[x+5,yy-3],[x+5,yy-1],[x,yy+1],[x-5,yy-1]]);box(c,x-3,yy-3,2,2,'#bd9360');}
   const cy=y-39;ellipse(c,x,cy,10,7,'#36582d');
   for(let f=0;f<9;f++){
    const a=f*Math.PI*2/9-.2,dx=Math.cos(a),dy=Math.sin(a)*.55,reach=24+(f%3)*3;
    const pts=[];for(let j=0;j<=8;j++){const t=j/8;pts.push([x+dx*reach*t,cy+dy*reach*t-9*Math.sin(Math.PI*t)+9*t*t]);}
    stroke(c,'#244b2b',4,pts);stroke(c,f%2?'#6e9d3b':'#8cb04b',2,pts);
    for(let j=2;j<=7;j++){
     const [px,py]=pts[j],leaf=(1-j/9)*9+2,ax=-dy*.8,ay=dx*.5;
     for(const side of [-1,1]){
      const tip=[px+ax*leaf*side-dx*4,py+ay*leaf*side+4];
      poly(c,side<0?'#4c7a32':'#8aaf42',[[px,py],[px+dx*2,py-1],tip,[px-dx*3,py+2]]);
     }
    }
   }
   for(let i=0;i<20;i++){const xx=x+(noise(i+5)-.5)*14,yy=cy+3+noise(i+49)*10;box(c,xx,yy,3,3,i%3===0?'#f2aa36':i%3===1?'#bd502b':'#84372d');}
  }else if(p.type==='fountain'){
   ellipse(c,x,y-3,p.rx+3,p.ry,'#4c5856');ellipse(c,x,y-7,p.rx+3,p.ry,'#c0bcaa');ellipse(c,x,y-8,p.rx-1,p.ry-4,'#317d98');ellipse(c,x,y-10,p.rx-3,p.ry-6,'#50b6c1');
   for(let i=0;i<14;i++){const a=i*Math.PI*2/14;box(c,x+Math.cos(a)*(p.rx+1)-2,y-7+Math.sin(a)*(p.ry-1),4,2,'#e0d9c2');}
   box(c,x-5,y-34,10,25,'#8e9085');box(c,x-2,y-33,4,23,'#c1c0ae');ellipse(c,x,y-32,15,6,'#6b7775');ellipse(c,x,y-35,15,6,'#d4d0bb');ellipse(c,x,y-36,11,3,'#67c5d0');
   box(c,x-2,y-45,4,10,'#e4e9d8');box(c,x-5,y-43,10,3,'#c2d8d5');
   for(let k=0;k<20;k++){const a=k*Math.PI/10,xx=x+Math.cos(a)*(p.rx+1),yy=y-5+Math.sin(a)*(p.ry-1);if(Math.sin(a)>.05){box(c,xx-2,yy,4,3,'#aaa99c');box(c,xx-1,yy,2,1,'#e6ddc4');}}
   for(const dx of [-7,7]){box(c,x+dx-1,y-30,2,13,'#789b9e');box(c,x+dx,y-29,1,7,'#dcf0de');}
  }else if(p.type==='bench'){
   for(const dx of [-12,10]){box(c,x+dx,y-7,3,9,'#45494a');box(c,x+dx,y-16,3,8,'#45494a');}
   box(c,x-15,y-17,30,7,'#79543a');box(c,x-14,y-17,28,2,'#d1a36b');box(c,x-15,y-9,30,5,'#a97c4d');box(c,x-14,y-9,28,1,'#e3b47a');
  }else if(p.type==='lamp'){
   box(c,x-3,y-5,6,5,'#575b52');box(c,x-1,y-30,3,25,'#615c4c');box(c,x,y-29,1,23,'#aba289');
   box(c,x-5,y-37,10,11,'#4c4638');box(c,x-3,y-35,6,7,'#f5d77a');box(c,x-1,y-34,2,5,'#fff2b0');box(c,x-6,y-38,12,3,'#605844');
  }else if(p.type==='flowers'){
   ellipse(c,x,y-2,13,7,'#3f6637');for(let i=0;i<13;i++){const xx=x+(noise(i+23)-.5)*23,yy=y-2+(noise(i+55)-.5)*10;box(c,xx,yy,3,3,['#f2a7a7','#f2c85d','#dcd9ed','#dd7191'][i%4]);box(c,xx+1,yy+1,1,1,'#fff0a2');}
  }else if(p.type==='ruin'){
   box(c,x-12,y-7,24,8,'#5d625d');box(c,x-10,y-15,19,10,'#85877c');box(c,x-10,y-16,12,3,'#b0ad96');box(c,x-12,y-7,23,2,'#a19f91');box(c,x-11,y-17,7,3,'#719455');
  }else if(p.type==='tower'||p.type==='base'){
   const big=p.type==='base',r=big?27:12,hi=big?44:33,col=p.team==='blue'?'#62d6ec':'#f16e80',edge=p.team==='blue'?'#287baf':'#a63e53';
   ellipse(c,x,y,r,p.ry,'#5b5e5d');ellipse(c,x,y-4,r,p.ry,'#b1a28a');ellipse(c,x,y-5,r-4,p.ry-4,edge);ellipse(c,x,y-7,r-7,Math.max(3,p.ry-7),'#797b72');
   box(c,x-(big?10:6),y-hi+13,big?20:12,hi-18,'#827969');box(c,x-4,y-hi+12,4,hi-18,'#bdb49a');
   const rr=big?14:9;poly(c,edge,[[x,y-hi-13],[x+rr,y-hi+3],[x,y-hi+16],[x-rr,y-hi+3]]);
   poly(c,col,[[x,y-hi-13],[x+rr,y-hi+3],[x,y-hi+9],[x-rr/2,y-hi+2]]);
   poly(c,'#f1f7e8',[[x,y-hi-10],[x+rr/3,y-hi+2],[x,y-hi+6],[x-rr/4,y-hi+1]]);
  }
 }
 function createRenderer(makeCanvas){
  const cache=new Map();
  function get(m){
   if(cache.has(m.theme))return cache.get(m.theme);
   const ground=makeCanvas();ground.width=WIDTH;ground.height=HEIGHT;const gc=ground.getContext('2d');gc.imageSmoothingEnabled=false;terrain(gc,m);
   const sprites=m.props.map(p=>{const im=makeCanvas();im.width=96;im.height=84;const c=im.getContext('2d');c.imageSmoothingEnabled=false;sprite(c,p);return im;});
   const item={ground,sprites};cache.set(m.theme,item);return item;
  }
  function base(c,s,t,perf,w,h){
   const m=s.map,a=get(m);if(s.full)box(c,0,0,w,h,m.theme==='rooftop'?'#151c33':'#263c30');
   c.save();c.imageSmoothingEnabled=false;c.drawImage(a.ground,s.left,s.top,s.width,s.height);
   c.translate(s.left,s.top);c.scale(s.unit,s.unit);
   // A handful of subtle animated ground details; expensive terrain is cached.
   if(m.theme==='rooftop'){for(let i=0;i<16;i++){const k=(i+Math.floor(t*3))%4;box(c,24+i*27,40,4,2,['#bdb5d9','#e7bb8e','#789fca','#ac91cf'][k]);}}
   for(let i=0;i<Math.min(perf.effects,12);i++)for(const r of m.water){
    const x=r.x+(noise(i+6)+t*.032)%1*r.w,y=r.y+4+noise(i+17)*(r.h-8);
    if(!m.bridges.some(b=>x>=b.x-2&&x<=b.x+b.w+2&&y>=b.y&&y<=b.y+b.h))box(c,x,y,Math.min(4,r.x+r.w-x),1,'#8bc7bf');
   }
   c.restore();
  }
  function props(c,s,depth,cursor,t){
   const {sprites}=get(s.map);c.save();c.translate(s.left,s.top);c.scale(s.unit,s.unit);c.imageSmoothingEnabled=false;
   while(cursor<s.map.props.length&&s.top+s.map.props[cursor].y*s.unit<=depth){
    const p=s.map.props[cursor],image=sprites[cursor];
    if(p.type==='palm'||p.type==='tree'){
     const sway=Math.sin(t*1.6+p.x*.08)*(p.type==='palm'?1.2:.6);
     c.drawImage(image,0,0,96,38,p.x-48+Math.round(sway),p.y-58,96,38);
     c.drawImage(image,0,38,96,46,p.x-48,p.y-20,96,46);
    }else c.drawImage(image,p.x-48,p.y-58);
    if(p.type==='fountain'){
     for(let i=0;i<8;i++){const phase=(t*.95+i/8)%1,dx=(i%2?1:-1)*(2+phase*11),dy=-43+phase*29;box(c,p.x+dx,p.y+dy,1+(i%3===0?1:0),3,'#d0f5ed');}
     const r=4+(t*8)%10;stroke(c,'#b2e1dc',1,[[p.x-r,p.y-5],[p.x-r/2,p.y-3],[p.x+r/2,p.y-3],[p.x+r,p.y-5]]);
    }
    if(p.type==='tower'||p.type==='base'){
     const y=p.y-(p.type==='base'?44:33)-8;box(c,p.x-1,y+Math.sin(t*2)*3,2,2,'#fff9d7');
    }
    cursor++;
   }
   c.restore();return cursor;
  }
  function finish(c,s,environment,t,perf){
   if(s.map.theme==='rooftop')return;
   c.save();c.beginPath();c.rect(s.left,s.top,s.width,s.height);c.clip();c.translate(s.left,s.top);c.scale(s.unit,s.unit);
   const night=environment.time==='night',evening=environment.time==='evening';
   if(night||evening){box(c,0,0,WIDTH,HEIGHT,night?'rgba(21,35,76,.43)':'rgba(126,65,41,.14)');
    for(const p of s.map.props)if(p.type==='lamp'){ellipse(c,p.x,p.y-33,11,10,'rgba(255,191,65,.14)');ellipse(c,p.x,p.y-33,6,6,'rgba(255,217,116,.18)');box(c,p.x-2,p.y-35,4,6,'#ffe9a0');}
   }
   for(let i=0;i<perf.effects;i++){
    const x=(noise(i+130)*WIDTH+Math.sin(t*.7+i)*8+WIDTH)%WIDTH,y=(noise(i+200)*HEIGHT+t*(environment.effect==='rain'?110:environment.effect==='snow'?14:4))%HEIGHT;
    if(environment.effect==='rain')box(c,x,y,1,6,'rgba(180,220,241,.65)');
    else if(environment.effect==='snow')box(c,x,y,2,2,'#eef7f0');
    else if(environment.effect==='fireflies'||night){if(Math.sin(t*2+i)>.4)box(c,x,y,2,2,'#f5db83');}
    else if(i<4){box(c,x,y,2,1,'#b9c77b');}
   }
   c.restore();
  }
  return {base,props,finish};
 }
 return {WIDTH,HEIGHT,themes,maps,scene,toMap,toScreen,nearest,segment,route,constrain,enter:init,advance,toward,createRenderer};
}
const ViewerWorld=createLivingWorld();
if(typeof module!=='undefined')module.exports=ViewerWorld;
