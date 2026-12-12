'use strict';
function createSpriteFrames(){
 const groups={move:{idle:16,walk_front:24,walk_left:24,walk_right:24,walk_back:24,sit:16,sleep:16,wave:20,chat:16,jump:24,clap:20,spin:24,panic:20},battle:{stance:16,attack:24,combo:24,jump_attack:24,hurt:16,victory:24,cheer:24,power:24,beam:24},dance:Object.fromEntries(Array.from({length:10},(_,i)=>['dance'+i,24])),gift:Object.fromEntries(Array.from({length:10},(_,i)=>['gift'+i,24]))};
 const bossActions={idle:16,attack:24,hurt:16,death:24,escape:16};
 const lookup=(actions,a)=>{const row=Object.keys(actions).indexOf(a);return row<0?null:{row,count:actions[a]};};
 const locationFor=a=>{for(const [group,actions] of Object.entries(groups)){const x=lookup(actions,a);if(x)return {group,...x};}return null;};
 const choose=(a,dir='front',dance=0)=>/^giftfx[0-9]$/.test(a)?'gift'+a.slice(-1):a==='walk'?'walk_'+(['front','back','left','right'].includes(dir)?dir:'front'):a==='dance'?'dance'+(Number.isInteger(dance)?Math.max(0,Math.min(9,dance)):0):['gift','coins','peek','levelup','hearts'].includes(a)?'gift'+({gift:0,coins:4,peek:9,levelup:5,hearts:1}[a]):a==='supersaiyan'?'power':a==='kamehameha'?'beam':a==='joke'?'cheer':locationFor(a)?a:'idle';
 const cycle=(phase,count)=>Math.min(count-1,Math.floor(((Number.isFinite(phase)?phase:0)%1+1)%1*count));
 const frame=(a,phase)=>{const l=locationFor(a);return l?{...l,index:cycle(phase,l.count)}:null;};
 const cache=new Map(),failed=new Set(),max=34;
 let inflight=0;
 function sheet(url){
  if(failed.has(url)||typeof Image==='undefined')return null;
  if(cache.has(url)){const item=cache.get(url);cache.delete(url);cache.set(url,item);return item.ready?item.image:null;}
  if(inflight>=4)return null;
  while(cache.size>=max){const old=[...cache].find(([,v])=>v.ready);if(!old)return null;cache.delete(old[0]);}
  const image=new Image(),item={image,ready:false};cache.set(url,item);inflight++;
  image.onload=()=>{item.ready=true;inflight--;};image.onerror=()=>{cache.delete(url);failed.add(url);inflight--;};image.src=url;return null;
 }
 const roster=()=>sheet('assets/roster-30.png');
 function drawRoster(ctx,id){const im=roster();if(!im||im.naturalWidth!==720||im.naturalHeight!==112)return false;ctx.drawImage(im,id%15*48,Math.floor(id/15)*56,48,56,-19,-44,38,44);return true;}
 function draw(ctx,id,action,phase,flip=false){
  const f=frame(action,phase);if(!f||!Number.isInteger(id)||id<0||id>29)return false;
  const im=sheet('sprites/'+String(id).padStart(2,'0')+'-'+f.group+'.png');
  if(!im||im.naturalWidth!==1728||im.naturalHeight!==Object.keys(groups[f.group]).length*76)return false;
  ctx.save();if(flip)ctx.scale(-1,1);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,f.index*72,f.row*76,72,76,-28,-53,56,59);ctx.restore();return true;
 }
 function boss(ctx,id,action,phase,x,y,size){const f=lookup(bossActions,action);if(!f)return false;const im=sheet('sprites/boss-'+id+'.png');if(!im||im.naturalWidth!==2688||im.naturalHeight!==560)return false;ctx.drawImage(im,cycle(phase,f.count)*112,f.row*112,112,112,x-size/2,y-size,size,size);return true;}
 return {groups,bossActions,choose,frame,cycle,draw,drawRoster,boss};
}
const ViewerSpriteFrames=createSpriteFrames();if(typeof module!=='undefined')module.exports=ViewerSpriteFrames;
