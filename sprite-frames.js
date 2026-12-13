'use strict';
function createSpriteFrames(){
 const C=typeof module!=='undefined'?require('./cosmetics'):ViewerCosmetics,Art=typeof module!=='undefined'?require('./wardrobe-art'):ViewerWardrobeArt;
 const groups={move:{idle:16,walk_front:24,walk_left:24,walk_right:24,walk_back:24,sit:16,sleep:16,wave:20,chat:16,jump:24,clap:20,spin:24,panic:20,walk_front_right:24,walk_front_left:24,walk_back_right:24,walk_back_left:24},battle:{stance:16,attack:24,combo:24,jump_attack:24,hurt:16,victory:24,cheer:24,power:24,beam:24},dance:Object.fromEntries(Array.from({length:10},(_,i)=>['dance'+i,24])),gift:Object.fromEntries(Array.from({length:10},(_,i)=>['gift'+i,24]))};
 const bossActions={idle:16,attack:24,hurt:16,death:24,escape:16};
 const lookup=(actions,a)=>{const row=Object.keys(actions).indexOf(a);return row<0?null:{row,count:actions[a]};};
 const locationFor=a=>{for(const [group,actions] of Object.entries(groups)){const x=lookup(actions,a);if(x)return {group,...x};}return null;};
 const choose=(a,dir='front',dance=0)=>/^giftfx[0-9]$/.test(a)?'gift'+a.slice(-1):a==='walk'?'walk_'+(['front','back','left','right','front-right','front-left','back-right','back-left'].includes(dir)?dir.replace('-','_'):'front'):a==='dance'?'dance'+(Number.isInteger(dance)?Math.max(0,Math.min(9,dance)):0):['gift','coins','peek','levelup','hearts'].includes(a)?'gift'+({gift:0,coins:4,peek:9,levelup:5,hearts:1}[a]):a==='supersaiyan'?'power':a==='kamehameha'?'beam':a==='joke'?'cheer':locationFor(a)?a:'idle';
 const cycle=(phase,count)=>Math.min(count-1,Math.floor(((Number.isFinite(phase)?phase:0)%1+1)%1*count));
 const frame=(a,phase)=>{const l=locationFor(a);return l?{...l,index:cycle(phase,l.count)}:null;};
 const cache=new Map(),failed=new Set(),max=9,rigTiles=new Map(),maxRig=96;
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
 const wardrobeURL='assets/wardrobe-v17.png',wardrobe=()=>sheet(wardrobeURL);
 const rearFacing=dir=>dir==='back'||dir==='back-left'||dir==='back-right';
 function garmentCell(v,dir){const id=v.outfit??v.base,col=[30,31,32,33,34,60].indexOf(id);if(col<0)return null;return {x:col*48,y:((v.gender==='female'?2:0)+(rearFacing(dir)?1:0))*56};}
 function galleryReady(){const r=roster(),a=wardrobe();return !!(r||failed.has('assets/roster-30.png'))&&!!(a||failed.has(wardrobeURL));}
 function drawRoster(ctx,id){const im=roster();if(!im||im.naturalWidth!==720||im.naturalHeight!==112)return false;ctx.drawImage(im,id%15*48,Math.floor(id/15)*56,48,56,-19,-44,38,44);return true;}
 function draw(ctx,id,action,phase,flip=false){
  const f=frame(action,phase);if(!f||!Number.isInteger(id)||id<0||id>29)return false;
  const im=sheet('sprites/'+String(id).padStart(2,'0')+'-'+f.group+'.png');
  if(!im||im.naturalWidth!==1728||im.naturalHeight!==Object.keys(groups[f.group]).length*76)return false;
  ctx.save();if(flip)ctx.scale(-1,1);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,f.index*72,f.row*76,72,76,-28,-53,56,59);ctx.restore();return true;
 }
 // One shared, bounded high-resolution rig for base characters and every earned outfit.
 // Source is the existing 48x56 roster, not a new hand-drawn directional art pack.
 function rigTile(v,dir,W){
  const im=roster();if(!im||typeof document==='undefined'||!Number.isInteger(v.base)||v.base<0||v.base>29)return null;
  dir=rearFacing(dir)?'back':'front';const cell=garmentCell(v,dir),outfit=cell?wardrobe():null,newArt=!!(outfit&&outfit.naturalWidth===288&&outfit.naturalHeight===224);
  const key=[v.base,v.outfit??v.base,v.style||0,v.gender,dir==='back',newArt].join(':');
  if(rigTiles.has(key)){const t=rigTiles.get(key);rigTiles.delete(key);rigTiles.set(key,t);return t;}
  const t=document.createElement('canvas');t.width=48;t.height=56;const c=t.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;
  c.drawImage(im,v.base%15*48,Math.floor(v.base/15)*56,48,56,0,0,48,56);
  // The original roster is not edited. Transparent new garment art starts below y=30.
  if(!Art.garment(c,v,dir)){if(cell&&newArt)c.drawImage(outfit,cell.x,cell.y,48,56,0,0,48,56);else W.rigOutfit(c,v);}
  if(dir==='back'){
   const pixels=c.getImageData(0,0,48,56),d=pixels.data,colors=[];
   for(let y=5;y<18;y++)for(let x=15;x<33;x++){const i=(y*48+x)*4;if(d[i+3]>200&&Math.max(d[i],d[i+1],d[i+2])<185)colors.push([d[i],d[i+1],d[i+2]]);}
   colors.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const shade=colors[Math.floor(colors.length/2)]||[66,53,64];
   for(let y=15;y<31;y++)for(let x=10;x<38;x++){const i=(y*48+x)*4;if(d[i+3]>0&&d[i]>125&&d[i]>d[i+1]*1.08&&d[i+1]>d[i+2]*1.04){for(let j=0;j<3;j++)d[i+j]=shade[j];}}
   c.putImageData(pixels,0,0);
  }
  rigTiles.set(key,t);while(rigTiles.size>maxRig)rigTiles.delete(rigTiles.keys().next().value);return t;
 }
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,Number(x)||0));
 function battlePose(action,phase){
  const u=clamp(phase,0,1),strike=Math.sin(Math.PI*u),wind=Math.sin(Math.PI*Math.min(1,u*3)),recoil=Math.sin(Math.PI*u)*6;
  if(action==='attack'||action==='combo'||action==='jump_attack')return {legL:-2*strike,legR:0,strideL:-3*strike,strideR:5*strike,armL:3*wind,armR:-10*strike,bob:1+2*strike,hip:4*strike,head:1,air:action==='jump_attack'?6*strike:0};
  if(action==='hurt')return {legL:-2,legR:-2,strideL:-3,strideR:3,armL:-4*strike,armR:-5*strike,bob:2*strike,hip:-recoil,head:-2*strike,air:0};
  if(action==='victory'||action==='cheer')return {legL:-3*strike,legR:-3*strike,armL:-8*strike,armR:-8*strike,bob:3*strike,hip:0,air:3*strike};
  return {legL:0,legR:0,armL:-2,armR:-2,hip:0,bob:.6*strike};
 }
 function drawRig(ctx,v,p={},dir='front',mood='neutral',action='idle',phase=0,W){
  const t=rigTile(v,dir,W);if(!t)return false;
  const hip=clamp(p.hip,-7,7)*.8,bob=clamp(p.bob,-4,8)*.75,air=clamp(p.air,0,8),side=dir==='left'||dir==='right',diagonal=dir.includes('-'),rear=rearFacing(dir),left=dir==='left'||dir.endsWith('-left'),faceDir=rear?'back':side?dir:'front';
  const stride=action==='dance'?1:side?.9:diagonal?.72:.36,fl=clamp(p.strideL,-10,10)*stride,fr=clamp(p.strideR,-10,10)*stride;
  const depth=action==='walk'&&!side?(diagonal?.2:.32):0,depthSign=rear?-1:1;
  const ll=clamp(Number.isFinite(p.liftL)?p.liftL:-p.legL,0,8)*.85,lr=clamp(Number.isFinite(p.liftR)?p.liftR:-p.legR,0,8)*.85,sit=clamp(p.sittingBlend,0,1)*5;
  const part=(x,y,w,h,dx=x,dy=y)=>ctx.drawImage(t,x,y,w,h,Math.round(dx),Math.round(dy),w,h);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.scale(left?-.8:.8,.8);if(side||diagonal)ctx.scale(side?.89:.95,1);ctx.translate(-24,-54-air);
  // Overlapping thigh/hem region follows the hips, while the planted shoe stays at
  // a stable foot anchor. The small vertical compensation prevents detached legs.
  function leg(x,travel,lift,raw){
   const top=40-Math.round(bob)+Math.round(sit*.45),bottom=56-Math.round(lift+sit*.65)+Math.round(raw*depth*depthSign);
   const height=Math.max(10,bottom-top);
   ctx.drawImage(t,x,40,24,16,Math.round(x+travel+hip*.18),top,24,height);
  }
  leg(0,fl,ll,clamp(p.strideL,-10,10));leg(24,fr,lr,clamp(p.strideR,-10,10));
  const gear=Art.gear(v);Art.aura(ctx,gear.aura,phase);if(gear.back)Art.back(ctx,gear.back,hip,bob,phase);else if(!C.current(v)&&!Object.hasOwn(v.gear||{},'back'))W.rigCape(ctx,v,hip,bob,action,phase,faceDir);
  // Upper and lower arm overlap at the elbow. No duplicate whole-sprite arm
  // silhouettes; the torso covers the shoulder seams and the near hand follows the wrist.
  function arm(x,width,pivot,sign,value,elbow){
   ctx.save();ctx.translate(pivot+hip,32-bob+sit);ctx.rotate(clamp(sign*(Number(value)||0)*.13,-1.35,1.35));
   part(x,29,width,10,x-pivot,-3);
   ctx.translate(0,6);ctx.rotate(sign*clamp(elbow,-.2,.38));
   part(x,35,width,11,x-pivot,-3);
   if(sign===1&&gear.hand){ctx.translate(0,-6);Art.hand(ctx,gear.hand);}
   ctx.restore();
  }
  arm(0,17,15,-1,p.armL,p.elbowL);
  part(14,29,20,18,14+hip,29-bob+sit);
  arm(31,17,33,1,p.armR,p.elbowR);
  // Upper neck and full original head keep the character's facial identity.
  const hx=24+hip+clamp(p.head,-5,5)*.6+(diagonal?1:0),hy=29-bob+sit;
  ctx.save();ctx.translate(hx,hy);ctx.rotate(clamp(p.head,-5,5)*.04);const z=Math.max(1,Math.min(1.55,Number(p.headScale)||1));ctx.scale(z,z);part(0,0,48,31,-24,-29);
  const acc=C.current(v)||v.gear?0:W.selectedAccessory(v),kind=acc?Math.floor((acc-1)/5):-1;Art.head(ctx,gear.head);Art.face(ctx,gear.face,faceDir);
  if(acc&&![0,2,7].includes(kind)){ctx.save();ctx.translate(0,-29);ctx.scale(1.45,1.1);W.accessory(ctx,acc,0,0,rear);ctx.restore();}
  if(!rear&&(p.talk||mood==='happy'||mood==='laugh'||mood==='angry'||mood==='sad')){
   ctx.fillStyle=mood==='angry'?'#c47169':'#a35f62';
   if(p.talk||mood==='laugh')ctx.fillRect(-1,-3,3,2);else if(mood==='sad')ctx.fillRect(-1,-3,2,1);else ctx.fillRect(-1,-3,3,1);
  }
  ctx.restore();
  Art.neck(ctx,gear.neck,hip,bob-sit);Art.pet(ctx,gear.pet,phase);
  if(acc&&[0,2,7].includes(kind)){ctx.save();ctx.translate(24+hip,7-bob+sit);ctx.scale(1.45,1.1);W.accessory(ctx,acc,0,0,rear);ctx.restore();}
  if(['attack','combo','jump_attack'].includes(action)&&phase>.14&&phase<.9){const q=(phase-.14)/.76,angle=-1.6+q*2.65,hx=36+hip,hy=37-bob;ctx.save();ctx.translate(hx,hy);ctx.rotate(angle);ctx.fillStyle='#3c3349';ctx.fillRect(-2,-2,4,5);ctx.fillStyle='#65526e';ctx.fillRect(-4,-4,8,2);ctx.fillStyle='#d9e7ef';ctx.fillRect(-1,-21,3,17);ctx.fillStyle='#ffffff';ctx.fillRect(0,-22,1,17);ctx.restore();}
  ctx.restore();return true;
 }
 function boss(ctx,id,action,phase,x,y,size){const f=lookup(bossActions,action);if(!f)return false;const im=sheet('sprites/boss-'+id+'.png');if(!im||im.naturalWidth!==2688||im.naturalHeight!==560)return false;ctx.drawImage(im,cycle(phase,f.count)*112,f.row*112,112,112,x-size/2,y-size,size,size);return true;}
 return {groups,bossActions,choose,frame,cycle,draw,drawRoster,drawRig,battlePose,boss,garmentCell,galleryReady};
}
const ViewerSpriteFrames=createSpriteFrames();if(typeof module!=='undefined')module.exports=ViewerSpriteFrames;
