'use strict';
const ViewerRaidVisual=(()=>{
 const R=typeof module!=='undefined'?require('./raid'):ViewerRaid,S=typeof module!=='undefined'?require('./sprite-frames'):ViewerSpriteFrames,Art=typeof module!=='undefined'?require('./raid-art'):ViewerRaidArt;
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
 function arrange(draw,r,w,h,dt,now){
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
   const top=R.rank(r)[0];c.fillText(top?'TOP @'+top.username+' • '+top.taps.toLocaleString('id-ID')+' tap':'Tap layar untuk menyerang',w/2,55,bw-12);
  }else if(won&&r.winner){
   c.fillText('RAID CLEAR • JUARA',w/2,17,bw-10);c.fillStyle='#fff3ce';c.font='bold 17px system-ui';c.fillText('@'+r.winner.username,w/2,37,bw-12);c.font='11px system-ui';c.fillText(r.winner.taps.toLocaleString('id-ID')+' tap • +'+r.winner.xp+' XP'+(r.demo?' (DEMO)':''),w/2,56,bw-10);
   if(age<8){const n=quality==='low'?20:48;for(let i=0;i<n;i++){const dx=(i*83.17%Math.max(1,w)),dy=(i*19.9+age*(22+i%13))%Math.max(1,h);c.fillStyle=['#f9cd7e','#d8b1ee','#81d9c3','#f39cac'][i%4];c.globalAlpha=.65;c.fillRect(dx,dy,3,5);}c.globalAlpha=1;}
  }else{c.fillText(r.status==='despawned'?'Boss kabur • tidak ada serangan':r.status==='failed'?'Waktu habis • raid gagal':'Raid dihentikan',w/2,23,bw-10);}
  c.restore();
 }
 return {arrange,paint,slash:Art.slash};
})();

if(typeof module!=='undefined')module.exports=ViewerRaidVisual;
