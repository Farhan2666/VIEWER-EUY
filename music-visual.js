'use strict';
function createMusicVisual(){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function sample(frame,now=Date.now()){
  if(!frame?.playing)return null;
  const b=frame.beat;if(!b||!Number.isFinite(b.at)||now-b.at>1500||now<b.at-1000)return null;
  const energy=clamp(Number(b.energy)||0,0,1),bass=clamp(Number(b.bass)||0,0,1),period=clamp(Number(b.period)||500,300,1000),elapsed=Math.max(0,now-b.lastBeatAt),locked=b.confidence>=.25&&elapsed<period*3;
  if(energy<.025)return null;
  return {energy,bass,locked,phase:locked?(elapsed%period)/period:0,period,bpm:locked?Math.round(60000/period):null};
 }
 function style(id){let h=0;for(const c of String(id))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h%10;}
 // Eight-beat cycles, with half-beat steps and smooth interpolation.
 const danceNames=Object.freeze(['Side Shuffle','Disco Point','Robot Pop','Hip Hop Bounce','Double Step','Arm Wave','Heel Toe','Club Jump','Cross Groove','Freestyle']);
 const channels=['legL','legR','armL','armR','bob','hip','head'];
 // Each key is a one-beat pose: feet, arms, lift, hip and head; loop endpoints interpolate.
 const tracks=[
  [[-3,0,-5,-1,1,-3,-.7],[0,-1,-1,-4,0,0,0],[0,-3,-1,-5,1,3,.7],[-1,0,-4,-1,0,0,0],[-3,0,-5,-2,2,-3,-.8],[0,-2,-2,-5,0,1,.4],[0,-3,-2,-5,2,3,.8],[-2,0,-5,-2,0,-1,-.4]],
  [[0,-1,-9,-1,1,-2,-1],[-2,0,-6,-2,1,0,0],[0,-1,-1,-9,1,2,1],[0,-2,-2,-6,1,0,0],[-1,0,-9,-2,2,-3,-1],[-2,0,-7,-1,0,-1,0],[0,-1,-2,-9,2,3,1],[0,-2,-1,-7,0,1,0]],
  [[0,0,-4,-4,0,0,0],[-2,0,-8,-1,.5,-2,-1],[0,0,-4,-4,0,0,0],[0,-2,-1,-8,.5,2,1],[0,0,-6,-6,0,0,0],[-1,0,-2,-8,0,-2,.8],[0,0,-6,-6,0,0,0],[0,-1,-8,-2,0,2,-.8]],
  [[-2,0,-4,-2,1,-2,-.7],[0,-1,-7,-3,3,1,.4],[0,-2,-2,-4,1,2,.7],[-1,0,-3,-7,3,-1,-.4],[-2,-2,-6,-6,4,0,0],[0,0,-2,-2,0,0,0],[-2,-2,-7,-7,3.5,0,0],[0,0,-2,-2,0,0,0]],
  [[-3,0,-2,-5,1,-2,-.3],[-1,0,-3,-4,.5,-1,0],[0,-3,-5,-2,1,2,.3],[0,-1,-4,-3,.5,1,0],[-3,0,-5,-2,1,-3,-.7],[-2,0,-4,-3,.5,-1,0],[0,-3,-2,-5,1,3,.7],[0,-2,-3,-4,.5,1,0]],
  [[0,-1,-7,-1,.5,-2,-1],[-1,0,-5,-4,.7,-1,-.5],[0,-1,-2,-7,.5,2,1],[-1,0,-1,-9,.7,3,1],[-1,0,-3,-6,.5,1,.5],[0,-1,-6,-3,.7,-1,-.5],[-1,0,-9,-1,.5,-3,-1],[0,0,-5,-4,.3,-1,0]],
  [[-4,0,-3,-2,.5,-1,-.4],[0,-1,-2,-4,0,1,.4],[-1,0,-3,-2,.5,0,0],[0,-4,-2,-3,.5,1,.4],[0,-1,-4,-2,0,-1,-.4],[-1,0,-2,-3,.5,0,0],[-3,0,-4,-4,1,-2,0],[0,-3,-3,-3,1,2,0]],
  [[0,0,-2,-2,0,0,0],[-3,-3,-8,-8,6,0,.5],[0,0,-3,-3,0,0,0],[-2,-2,-6,-6,4,1,-.5],[0,0,-2,-2,0,0,0],[-3,-3,-8,-8,6,-1,.5],[0,0,-3,-3,0,0,0],[-2,-2,-6,-6,4,0,-.5]],
  [[-2,0,-6,-2,1,3,.6],[0,-2,-3,-6,1,-2,-.6],[-2,0,-5,-3,2,2,.8],[0,-2,-2,-6,1,-3,-.8],[-2,-2,-6,-6,2,0,0],[0,0,-2,-2,0,0,0],[0,-2,-6,-3,1,2,.6],[-2,0,-3,-6,1,-2,-.6]],
  [[-2,0,-7,-1,1,-2,-.8],[0,-2,-2,-6,2,2,.8],[-3,0,-5,-3,1,-2,0],[-1,-1,-8,-8,4,0,0],[0,-3,-2,-7,1,2,1],[-2,0,-6,-2,2,-2,-1],[0,-2,-4,-4,1,1,.4],[0,0,-2,-2,0,0,0]]
 ];
 // Grounded footwork: left/right horizontal travel and independent foot lift.
 const footwork=[
 [[-5,3,0,0],[-5,8,0,4],[-2,8,3,0],[3,5,0,4],[5,-3,0,0],[8,-5,4,0],[8,-2,0,3],[5,3,4,0]],
 [[-5,4,0,0],[-8,3,4,0],[-3,5,0,0],[2,8,0,4],[4,-5,0,0],[3,-8,0,4],[5,-3,0,0],[8,2,4,0]],
 [[-4,4,0,0],[-4,7,0,3],[-4,4,0,0],[-7,4,3,0],[-4,4,0,0],[-4,7,0,3],[-4,4,0,0],[-7,4,3,0]],
 [[-6,6,0,0],[-4,2,3,0],[-6,6,0,0],[-2,4,0,3],[-8,8,0,0],[-3,3,4,4],[-8,8,0,0],[-3,3,3,3]],
 [[-5,5,0,0],[-8,5,4,0],[-8,2,0,4],[-4,2,3,0],[5,-5,0,0],[5,-8,0,4],[2,-8,4,0],[2,-4,0,3]],
 [[-4,4,0,0],[-6,4,3,0],[-5,7,0,3],[-3,4,0,0],[-4,4,0,0],[-4,6,0,3],[-7,5,3,0],[-4,3,0,0]],
 [[-6,4,0,0],[-2,7,4,0],[-7,4,0,3],[-4,4,0,0],[-4,6,0,0],[-7,2,0,4],[-4,7,3,0],[-4,4,0,0]],
 [[-6,6,0,0],[-3,3,4,4],[-7,7,0,0],[-3,3,3,3],[-6,6,0,0],[-3,3,4,4],[-7,7,0,0],[-3,3,3,3]],
 [[-6,5,0,0],[1,6,4,0],[-5,6,0,0],[-6,-1,0,4],[-7,7,0,0],[-3,3,3,3],[-7,7,0,0],[-4,4,0,0]],
 [[-5,5,0,0],[-7,3,4,0],[-2,7,0,4],[-3,3,4,4],[-7,7,0,0],[2,6,4,0],[-6,-2,0,4],[-4,4,0,0]]
 ];
 // Authored off-beat accents: each style adds a distinct preparation or follow-through
 // between the existing eight main poses, without changing the eight-beat loop.
 const accents=[
  [[-1,.5,.3,-.8,-.3],[.5,-1,.4,.8,.3],[-1.2,.2,.3,-.6,-.4],[.2,-1.2,.3,.6,.4]],
  [[-1.2,.5,.15,-.4,-.3],[-.4,-.4,.15,0,0],[.5,-1.2,.15,.4,.3],[-.4,-.4,.15,0,0]],
  [[.8,-.8,0,-.25,-.2],[-.8,.8,0,.25,.2],[.8,.8,.1,0,0],[-.6,-.6,0,0,0]],
  [[-1,-.4,.65,-.4,-.2],[-.4,-1,.65,.4,.2],[-.8,-.8,.6,0,.25],[.6,.6,.15,0,-.2]],
  [[-.3,-1,.25,-.6,-.3],[-.6,-.3,.35,-.3,-.15],[-1,-.3,.25,.6,.3],[-.3,-.6,.35,.3,.15]],
  [[-1.1,.4,.15,-.4,-.3],[-.7,-.7,.2,0,0],[.4,-1.1,.15,.4,.3],[-.3,-.8,.2,.2,.15]],
  [[-.4,.4,.2,-.35,-.15],[.4,-.4,.2,.35,.15],[-.7,.2,.2,-.25,-.15],[.2,-.7,.2,.25,.15]],
  [[.6,.6,.4,0,-.2],[-.6,-.6,.3,0,.2],[.8,.8,.4,0,-.2],[-.8,-.8,.3,0,.2]],
  [[-1,.4,.35,.55,.25],[.4,-1,.35,-.55,-.25],[-.8,.3,.3,.4,.2],[.3,-.8,.3,-.4,-.2]],
  [[-1.1,.2,.4,-.4,-.3],[.2,-1.1,.5,.4,.3],[-.7,-.7,.55,0,.2],[.5,.5,.2,0,-.2]]
 ];
 function clubPlan(id,index,count,beat){
  if(!Number.isFinite(beat)||index<0||count<1)return null;
  const cycle=Math.floor(Math.max(0,beat)/32),slot=(index+cycle*7)%count;
  if(slot>=Math.min(18,count))return null;
  const offset=style(id)%4,within=((beat%32)+32)%32;
  const mode=within<5+offset?'approach':within<23+offset?'dance':'social';
  return {mode,x:142+(slot%6)*39,y:123+Math.floor(slot/6)*34,beat:beat+offset,dir:((Math.floor((beat+offset)/4)+slot)%4===1?'left':(Math.floor((beat+offset)/4)+slot)%4===3?'right':'front')};
 }
 function clock(previous,b,dt){
  if(!b)return null;
  const phase=Number.isFinite(b.phase)?b.phase:0;
  if(!Number.isFinite(previous))return phase;
  const period=clamp(Number(b.period)||500,300,1000),step=clamp(Number(dt)||0,0,.1)*1000/period;
  let next=previous+step;
  if(b.locked){const target=Math.round(next-phase)+phase;next+=clamp(target-next,-.35,.35)*Math.min(1,Math.max(0,dt)*7);}
  return Math.max(previous,next);
 }
 function variant(id,mode,position){return Number.isInteger(mode)&&mode>=0&&mode<10?mode:(style(id)+Math.floor(Math.max(0,position||0)/16))%10;}
 function pose(out,b,variant=0,position){
  if(!b)return out;
  variant=Number.isInteger(variant)&&variant>=0&&variant<10?variant:0;const track=tracks[variant],phase=Number.isFinite(position)?position:Number(b.phase)||0;
  const at=((phase%8)+8)%8,index=Math.floor(at),u=at-index;
  // Smoothstep avoids jerky joint movement at beat boundaries.
  const mix=u*u*(3-2*u),a=track[index],z=track[(index+1)%8],amp=clamp(.42+(Number(b.energy)||0)*.58,.42,1);
  for(let i=0;i<channels.length;i++)out[channels[i]]=(a[i]+(z[i]-a[i])*mix)*amp;
  // Add a gentle beat pulse without altering the track's silhouette.
  const mid=Math.sin(u*Math.PI)**2,accent=accents[variant][index%4];
  for(let i=0;i<5;i++){const channel=['armL','armR','bob','hip','head'][i];out[channel]+=accent[i]*mid*amp;}
  out.bob=clamp(out.bob+mid*(Number(b.bass)||0)*.35,0,6);
  out.elbowL=clamp(.12-out.armL*.026+.08*mid,0,.38);
  out.elbowR=clamp(.12-out.armR*.026+.08*mid,0,.38);
  const feet=footwork[Number.isInteger(variant)&&variant>=0&&variant<10?variant:0],f=feet[index],g=feet[(index+1)%8],step=f.map((n,i)=>n+(g[i]-n)*mix);
  out.strideL=step[0]*amp;out.strideR=step[1]*amp;
  // Except for jump accents, keep one foot grounded; add a small passing lift
  // to the travelling foot rather than sliding both feet at once.
  let liftL=step[2],liftR=step[3];const dxL=Math.abs(g[0]-f[0]),dxR=Math.abs(g[1]-f[1]);
  if(variant!==0&&variant!==7&&dxL+dxR>2){
   if(dxL>dxR)liftL=Math.max(liftL,mid*2.5);else liftR=Math.max(liftR,mid*2.5);
  }
  // Smoothly transfer the contact constraint; never abruptly switch both feet airborne.
  const jump=variant===7?1:variant===3?clamp((Math.min(liftL,liftR)-1.2)/2,0,1):0;
  const contact=Math.min(liftL,liftR)*(1-jump);liftL-=contact;liftR-=contact;
  out.liftL=liftL*amp;out.liftR=liftR*amp;out.legL=-out.liftL;out.legR=-out.liftR;
  out.air=jump*Math.min(4,out.bob*.65);
  out.headScale=1;out.turn=undefined;return out;
 }
 function priority({gift,announcement,power,party,music,visual}={}){return gift?'gift':announcement?'announcement':power?'power':party?'party':music&&(!visual||visual==='dance')?'music':'normal';}
 function preview(now,mode){const period=500;return {playing:true,settings:{dance:true,danceMode:mode,autoClub:true,lights:25},beat:{at:now,energy:.7,bass:.6,period,lastBeatAt:now-now%period,confidence:1}};}
 function lights(c,scene,level,smoothed,t,quality='balanced'){
  if(!scene||scene.map.theme!=='rooftop')return;
  const strength=clamp(Number(level)||0,0,60)/60,soft=clamp(smoothed||0,0,1);
  if(strength===0)return;c.save();c.translate(scene.left,scene.top);c.scale(scene.unit,scene.unit);
  const colors=['#8979cd','#65a4be','#c28ab8','#d6ac79'],n=quality==='low'?2:quality==='high'?6:4;
  for(let i=0;i<n;i++){const x=150+i*180/Math.max(1,n-1),sway=Math.sin(t*.65+i)*18;c.globalAlpha=strength*(.06+.07*soft+.025*Math.sin(t*.9+i));c.fillStyle=colors[i%4];c.beginPath();c.moveTo(x,88);c.lineTo(x-33+sway,201);c.lineTo(x+33+sway,201);c.closePath();c.fill();}
  for(let j=0;j<5;j++)for(let i=0;i<10;i++){c.globalAlpha=strength*(.025+.065*soft+.025*(1+Math.sin(t*.8+i*.6+j*.8))/2);c.fillStyle=colors[(i+j)%4];c.fillRect(124+i*23,111+j*18,21,16);}
  c.restore();
 }
 return {sample,style,pose,lights,danceNames,clock,variant,priority,preview,clubPlan};
}
const ViewerMusicVisual=createMusicVisual();
if(typeof module!=='undefined')module.exports=ViewerMusicVisual;
