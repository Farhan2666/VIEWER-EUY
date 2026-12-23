'use strict';
const ViewerRaidVisual=(()=>{
 const R=typeof module!=='undefined'?require('./raid'):ViewerRaid,S=typeof module!=='undefined'?require('./sprite-frames'):ViewerSpriteFrames,Art=typeof module!=='undefined'?require('./raid-art'):ViewerRaidArt;
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
 function arrangeLegacy(draw,r,w,h,dt,now){
  if(!r||!draw.length)return;
  const won=r.status==='victory',active=R.live(r);if(!won&&!active)return;
  const top=R.rank(r),rank=new Map(top.map((a,i)=>[a.id,i])),winner=r.winner?.id;
  const actors=draw.filter(a=>!a.giftVisual&&!a.power&&(won||rank.has(a.v.id))).sort((a,b)=>(rank.get(a.v.id)??999)-(rank.get(b.v.id)??999));
  const step=R.counter(r,now),bossX=w*.5,bossY=h*.48;
  const formation=R.formation(actors.length-(won&&actors[0]?.v.id===winner?1:0),w,h,won);
  actors.forEach((a,i)=>{
   const champion=won&&a.v.id===winner,j=won?i-(actors[0]?.v.id===winner?1:0):i,slot=formation[Math.max(0,j)];
   const targetX=champion?w/2:slot.x,targetY=champion?h*.60:slot.y;
   if(!champion)a.scale=Math.min(a.scale,slot.scale);
   const hit=r.participants[a.v.id],recent=hit&&now-hit.lastAt<1050,style=(rank.get(a.v.id)||0)%3,evade=step.active&&!step.impact&&step.phase>.28;
   const pose=won?(champion?'victory':'cheer'):step.impact?'hurt':evade?'dodge':recent?['combo','attack','jump_attack'][style]:'stance';
   a.raidClip=pose;a.raidPhase=won?((now-r.finishedAt)/1500)%1:step.impact?Math.min(.999,(step.phase-.48)/.52):evade?Math.min(.999,(step.phase-.28)/.20):recent?Math.min(.999,(now-hit.lastAt)/1050):((now-r.startedAt)/1800)%1;
   // Presentation-only offsets; keep navigation state and collision positions unchanged.
   const old=a.p.raidPosition??={x:a.x,y:a.y},mix=1-Math.exp(-Math.max(.001,dt)*7);
   old.x+=(targetX-old.x)*mix;old.y+=(targetY-old.y)*mix;
   const dx=bossX-old.x,dy=bossY-old.y,dist=Math.max(1,Math.hypot(dx,dy)),nx=dx/dist,ny=dy/dist,u=a.raidPhase;
   const thrust=pose==='hurt'?-9*Math.sin(Math.PI*u):pose==='dodge'?-6*Math.sin(Math.PI*u):recent&&!won?13*Math.sin(Math.PI*smooth(u)):0;
   a.x=old.x+nx*thrust;a.y=old.y+ny*thrust;a.raidAngle=Math.atan2(dy,dx);
   a.dir=won?'front':Math.abs(dx)<Math.abs(dy)*.45?'back':dx>0?(dy<0?'back-right':'right'):(dy<0?'back-left':'left');a.fixed=true;a.socialBusy=true;
   if(champion)a.scale*=1.35;
  });
 }
 // Leave room for health and two label lines on the local hero overlay.
 // Fall back to the compact layout if the current viewport cannot fit the group.
 const byId=new Intl.Collator(undefined,{numeric:true});
 function heroSlots(actors,w,h){
  if(w<620||h<400)return null;
  const slots=new Map(),cx=w*.5,cy=h*.52,size=Math.min(180,w*.34,h*.48);
  const melee=[],rear=[];
  for(const a of actors){
   (a.fighter.lastTapAt&&a.fighter.weapon==='sword'?melee:rear).push(a);
  }
  const compare=(a,b)=>byId.compare(a.v.id,b.v.id);
  const side=size*.55+24,dy=Math.min(94,Math.floor(h*.156)),cols=Math.ceil(Math.floor(melee.length/2)/3);
  const dx=cols<2?100:Math.min(104,(cx-side-53)/(cols-1));
  const capacity=Math.max(1,Math.floor((w-32)/94));
  const ranks=Math.ceil(rear.length/capacity),bottom=h-Math.min(70,h*.1);
  if(dx<78||bottom-(ranks-1)*dy<cy+dy*(melee.length?1.94:1))return null;
  const scale=Math.min(1,dy/78,dx/94);
  melee.sort(compare);
  if(melee.length%2)slots.set(melee.pop().v.id,{x:cx,y:cy+dy,scale});
  melee.forEach((a,i)=>{
   const column=Math.floor(i/6),row=Math.floor(i/2)%3,sign=i%2?1:-1;
   const lateral=side+column*dx;
   slots.set(a.v.id,{x:cx+sign*lateral,y:cy+dy*[0,-1,1][row],scale});
  });
  rear.sort(compare);
  for(let row=0;row<ranks;row++){
   const from=Math.floor(row*rear.length/ranks),to=Math.floor((row+1)*rear.length/ranks);
   const spacing=Math.min(124,(w-24)/(to-from));
   for(let i=from;i<to;i++)slots.set(rear[i].v.id,{
    x:cx+spacing*(i-(from+to-1)/2),y:bottom-(ranks-row-1)*dy,scale:Math.min(1,dy/78)
   });
  }
  return slots;
 }
 function arenaSlots(actors,w,h){
  const slots=new Map(),size=Math.max(32,Math.min(180,w*.34,h*.48)),cx=w*.5,cy=h*.52,sorted=[...actors].sort((a,b)=>a.v.id.localeCompare(b.v.id));
  const groups={sword:[],bow:[],magic:[],reserve:[]};
  for(const a of sorted)groups[a.fighter.lastTapAt? a.fighter.weapon:'reserve'].push(a);
  for(const [kind,list] of Object.entries(groups)){
   const n=list.length;if(!n)continue;
   if(kind==='sword'){
    const cols=Math.max(1,Math.min(n,Math.floor((w*.76)/25),10)),rows=Math.ceil(n/cols);
    list.forEach((a,i)=>{const row=Math.floor(i/cols),col=i%cols,count=Math.min(cols,n-row*cols),theta=count===1?Math.PI/2:Math.PI*.12+Math.PI*.76*col/(count-1);
     const rx=Math.min(w*.40,size*.44+18+row*18),ry=Math.min(h*.20,Math.max(15,size*.20+12+row*12));
     slots.set(a.v.id,{x:cx+Math.cos(theta)*rx,y:Math.min(h*.75,cy+Math.sin(theta)*ry),scale:Math.max(.22,Math.min(1,(w*.76/cols)/33,rows>1?(h*.22/rows)/29:1))});
    });
   }else{
    const left=kind==='bow'?w*.06:kind==='magic'?w*.54:w*.08,right=kind==='bow'?w*.46:kind==='magic'?w*.94:w*.92,top=kind==='reserve'?h*.90:h*.76,bottom=kind==='reserve'?h*.98:h*.89;
    const cols=Math.max(1,Math.min(n,Math.floor((right-left)/29))),rows=Math.ceil(n/cols),dx=(right-left)/cols,dy=(bottom-top)/rows;
    list.forEach((a,i)=>{const row=Math.floor(i/cols),col=i%cols,count=Math.min(cols,n-row*cols);slots.set(a.v.id,{x:(left+right)/2+(col-(count-1)/2)*dx,y:top+(row+.5)*dy,scale:Math.max(.18,Math.min(1,dx/35,rows>1?dy/27:1))});});
   }
  }
  return slots;
 }
 function heading(dx,dy){return Math.abs(dx)<Math.abs(dy)*.45?(dy<0?'back':'front'):dx>0?(dy<0?'back-right':Math.abs(dy)>Math.abs(dx)*.5?'front-right':'right'):(dy<0?'back-left':Math.abs(dy)>Math.abs(dx)*.5?'front-left':'left');}
 function arrange(draw,r,w,h,dt,now){
  if(!r?.fighters||r.status==='victory')return arrangeLegacy(draw,r,w,h,dt,now);
  if(!R.live(r))return;
  const actors=draw.filter(a=>R.fighter(r,a.v.id)&&!a.giftVisual);
  for(const a of actors)a.fighter=R.fighter(r,a.v.id);
  const slots=(r.mlHeroMode&&heroSlots(actors,w,h))||arenaSlots(actors,w,h),size=Math.max(32,Math.min(180,w*.34,h*.48)),bossX=w*.5,bossY=h*.52,step=R.counter(r,now);
  for(const a of actors){
   const f=a.fighter,p=a.p,slot=slots.get(a.v.id);
   if(p.raidId!==r.id){p.raidId=r.id;p.raidPosition=r.mlHeroMode&&r.demo?{x:slot.x,y:slot.y}:{x:a.x,y:a.y};p.raidSeen=0;p.raidPending=0;p.raidAttackStart=null;p.raidGait=0;}
   const pos=p.raidPosition??={x:a.x,y:a.y},dx=slot.x-pos.x,dy=slot.y-pos.y,d=Math.hypot(dx,dy);
   a.scale=Math.min(a.scale,slot.scale);a.raidWeapon=f.weapon;a.raidHp=f.hp;a.raidTarget={x:bossX,y:bossY-size*.36};
   if(a.power){
    a.x=pos.x;a.y=pos.y;a.dir=bossX>=pos.x?'right':'left';a.fixed=true;a.socialBusy=true;
    continue;
   }
   const down=f.hp<=0,reviving=f.reviveAt>0&&now-f.reviveAt<450;
   if(f.attackAt>p.raidSeen){p.raidSeen=f.attackAt;p.raidPending=f.attackAt;}
   if(down){p.raidAttackStart=null;p.raidPending=0;}
   // A sword fighter runs into melee range before beginning its swing. Bow
   // and magic fighters keep the rear slots; no damage is added by rendering.
   let moved=0;if(!down&&!reviving&&d>1){moved=Math.min(d,Math.max(85,Math.min(230,w*.64))*Math.max(0,dt));pos.x+=dx/d*moved;pos.y+=dy/d*moved;p.raidGait+=moved/Math.max(8,26*a.scale);}
   const ready=d-moved<8,attackDuration=f.weapon==='sword'?760:900;
   if(p.raidAttackStart!=null&&now-p.raidAttackStart>=attackDuration)p.raidAttackStart=null;
   if(!down&&!reviving&&ready&&p.raidAttackStart==null&&p.raidPending&&now-p.raidPending<5000){
    p.raidAttackStart=now;p.raidPending=0;p.raidAttackCount=(p.raidAttackCount||0)+1;
   }
   const attacking=p.raidAttackStart!=null&&!down&&!reviving,age=attacking?Math.max(0,now-p.raidAttackStart):0;
   let clip='stance',u=((now-r.startedAt)/1800)%1;
   if(down){clip='faint';u=Math.min(1,(now-f.downAt)/450);}
   else if(reviving){clip='revive';u=Math.min(1,(now-f.reviveAt)/450);}
   else if(attacking){clip=f.weapon==='bow'?'bow':f.weapon==='magic'?'cast':p.raidAttackCount%3===0?'combo':p.raidAttackCount%3===2?'jump_attack':'attack';u=Math.min(.999,age/attackDuration);}
   else if(f.hitAt>0&&now-f.hitAt<540){clip=f.lastTapAt>0&&f.hitAt-f.lastTapAt<=4500?'dodge':'hurt';u=Math.min(.999,(now-f.hitAt)/540);}
   else if(moved>.02){clip='walk';u=p.raidGait;}
   a.x=pos.x;a.y=pos.y;a.raidClip=clip;a.raidPhase=u;
   const bx=bossX-pos.x,by=bossY-pos.y,dist=Math.max(1,Math.hypot(bx,by));a.raidAngle=Math.atan2(by,bx);
   if(attacking&&f.weapon==='sword'){const thrust=Math.min(14*a.scale,dist*.18)*Math.sin(Math.PI*u);a.x+=bx/dist*thrust;a.y+=by/dist*thrust;}
   a.dir=r.demo&&r.mlHeroMode&&!f.lastTapAt?'front':clip==='walk'?heading(dx,dy):heading(bx,by);a.fixed=true;a.socialBusy=true;
   if(clip==='faint')a.raidTilt=smooth(u)*Math.PI/2;
   if(clip==='revive')a.raidTilt=(1-smooth(u))*Math.PI/2;
  }
 }
 function ranged(c,a,quality){
  if(!a.raidTarget||!['bow','cast'].includes(a.raidClip))return;
  const u=a.raidPhase,s=a.scale,x=a.x,y=a.y-24*s,dx=a.raidTarget.x-x,dy=a.raidTarget.y-y,len=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx),bow=a.raidClip==='bow',release=Number.isFinite(a.mlRelease)?Math.max(.2,Math.min(.72,a.mlRelease)):bow?.43:.40,arrive=Math.max(.78,release+.20);
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  if(!a.mlPainted&&bow){
   // Outlined wooden recurve, gold fittings, string stretches toward the hand.
   c.strokeStyle='#382b3d';c.lineWidth=4;c.beginPath();c.moveTo(6,-12);c.lineTo(13,-8);c.lineTo(16,0);c.lineTo(13,8);c.lineTo(6,12);c.stroke();
   c.strokeStyle='#d3a465';c.lineWidth=2;c.stroke();
   c.strokeStyle='#f2ead0';c.lineWidth=1;c.beginPath();c.moveTo(6,-12);c.lineTo(u<release?2-10*smooth(u/release):6,0);c.lineTo(6,12);c.stroke();
   if(u<release){c.fillStyle='#f7e3b1';c.fillRect(2-10*smooth(u/release),-1,22,2);}
  }else if(!a.mlPainted){
   c.fillStyle='#493656';c.fillRect(8,-12,4,28);c.fillStyle='#bb91e4';c.fillRect(9,-11,2,25);
   c.fillStyle='#e5d3ff';c.fillRect(5,-15,10,7);c.fillStyle='#7950b4';c.fillRect(8,-17,5,12);c.fillStyle='#f9efff';c.fillRect(9,-15,2,3);
   if(u<release){const z=3+6*smooth(u/release);c.fillStyle='#9165d7';c.fillRect(17-z,-z,z*2,z*2);c.fillStyle='#d7b6ff';c.fillRect(20-z/2,-z/2,z,z);c.fillStyle='#ffffff';c.fillRect(20,-1,2,2);}
  }
  c.restore();
  if(u>=release&&u<=arrive){
   const q=(u-release)/(arrive-release),px=x+dx*q,py=y+dy*q-(bow?Math.sin(q*Math.PI)*12*s:0);
   c.save();c.translate(px,py);c.rotate(angle);c.scale(s,s);
   if(bow){c.fillStyle='#49384b';c.fillRect(-19,-2,23,4);c.fillStyle='#e5cc92';c.fillRect(-18,-1,20,2);c.fillStyle='#f0fbff';c.fillRect(2,-2,5,4);c.fillRect(6,-1,3,2);c.fillStyle='#f9f4db';c.fillRect(-21,-3,5,6);}
   else{for(let j=0;j<6;j++){c.fillStyle=['#473175','#7c4dc2','#bc8afb','#d9c6ff','#f4edff','#fff'][j];c.fillRect(-20+j*4,-4+j*.45,7,8-j*.8);}c.fillStyle='#fff';c.fillRect(3,-2,4,4);}
   c.restore();
  }else if(u>arrive){
   const z=(u-arrive)/(1-arrive);c.save();c.globalAlpha=1-z;c.translate(a.raidTarget.x,a.raidTarget.y);
   const n=quality==='low'?6:10;for(let j=0;j<n;j++){const theta=j*Math.PI*2/n,rad=(4+18*z)*s;c.fillStyle=bow?(j%2?'#ffe1a0':'#fff7d8'):(j%2?'#cda8ff':'#f5e9ff');c.fillRect(Math.cos(theta)*rad,Math.sin(theta)*rad,3*s,3*s);}c.restore();
  }
 }
 function health(c,a){
  if(!Number.isFinite(a.raidHp))return;
  const w=Math.max(15,Math.round(26*a.scale)),x=Math.round(a.x-w/2),y=Math.round(a.y-4);
  c.save();c.fillStyle='#302837';c.fillRect(x-1,y-1,w+2,5);c.fillStyle=a.raidHp>40?'#71d197':'#ed927f';c.fillRect(x,y,w*a.raidHp/100,3);
  if(a.raidHp===0){c.fillStyle='#ffe0a0';c.font='bold 9px system-ui';c.textAlign='center';c.fillText('PINGSAN · tap!',a.x,a.y-12);}
  c.restore();
 }
 function paint(c,r,w,h,now,quality,drawWinner){
  if(!r)return;
  const active=R.live(r),won=r.status==='victory',age=Math.max(0,(now-r.finishedAt)/1000),step=R.counter(r,now),size=Math.max(32,Math.min(180,w*.34,h*.48)),x=w*.5,y=h*.52;
  const phase=active?(step.active?step.phase:now-r.lastHitAt<350?(now-r.lastHitAt)/350:((now-r.startedAt)/1600)%1):Math.min(.999,age/1.7);
  const action=active?(step.active?'attack':r.lastHitAt&&now-r.lastHitAt<350?'hurt':'idle'):won?'death':'escape';
  c.save();
  if(active||age<1.7){
   c.fillStyle='rgba(20,15,35,.25)';c.beginPath();c.ellipse(x,y-3,size*.36,size*.09,0,0,Math.PI*2);c.fill();
   Art.boss(c,r.boss,action,phase,x,y,size,typeof document!=='undefined'?()=>document.createElement('canvas'):null);
   Art.attack(c,r.boss,x,y,size,step,quality);
  }
  const bw=Math.min(w-16,420),bx=(w-bw)/2;
  c.fillStyle='rgba(25,21,38,.94)';c.beginPath();c.roundRect(bx,5,bw,active?62:won?66:40,10);c.fill();c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#f4d58b';c.font='bold 12px system-ui';
  if(active){
   c.fillText('WORLD BOSS • '+R.names[r.boss],w/2,16,bw-12);
   c.fillStyle='#493348';c.fillRect(bx+10,26,bw-20,9);c.fillStyle='#db626e';c.fillRect(bx+10,26,(bw-20)*Math.max(0,r.hp/r.maxHp),9);
   c.fillStyle='#f5e9fa';c.font='10px system-ui';const left=Math.ceil(Math.max(0,r.endsAt-now)/1000);c.fillText(r.hp.toLocaleString('id-ID')+' / '+r.maxHp.toLocaleString('id-ID')+' HP • '+left+'s • '+R.rank(r).length+' peserta',w/2,43,bw-10);
   const top=R.rank(r)[0],down=Object.values(r.fighters||{}).filter(f=>f.hp===0).length;c.fillText((top?'TOP @'+top.username+' • '+top.taps.toLocaleString('id-ID')+' tap':'Tap layar untuk menyerang')+(down?' • '+down+' pingsan':''),w/2,55,bw-12);
  }else if(won&&r.winner){
   c.fillText('RAID CLEAR • JUARA',w/2,17,bw-10);c.fillStyle='#fff3ce';c.font='bold 17px system-ui';c.fillText('@'+r.winner.username,w/2,37,bw-12);c.font='11px system-ui';c.fillText(r.winner.taps.toLocaleString('id-ID')+' tap • +'+r.winner.xp+' XP'+(r.demo?' (DEMO)':''),w/2,56,bw-10);
   if(age<8){const n=quality==='low'?20:48;for(let i=0;i<n;i++){const dx=(i*83.17%Math.max(1,w)),dy=(i*19.9+age*(22+i%13))%Math.max(1,h);c.fillStyle=['#f9cd7e','#d8b1ee','#81d9c3','#f39cac'][i%4];c.globalAlpha=.65;c.fillRect(dx,dy,3,5);}c.globalAlpha=1;}
  }else{c.fillText(r.status==='despawned'?'Boss kabur • tidak ada serangan':r.status==='failed'?'Waktu habis • raid gagal':'Raid dihentikan',w/2,23,bw-10);}
  c.restore();
 }
 return {arrange,arenaSlots,paint,slash:Art.slash,ranged,health};
})();

if(typeof module!=='undefined')module.exports=ViewerRaidVisual;
