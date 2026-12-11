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
 function pose(out,b,variant=0){
  if(!b)return out;const q=b.phase*Math.PI*2,amp=clamp(.25+b.energy*.85,.2,1),s=b.locked?Math.sin(q):b.bass*.35,k=b.locked?Math.cos(q):0,hop=b.locked?(1-k)/2:b.bass*.25;
  const choices=[
   [2*s,-2*s,-2-2*s,-2+2*s,3*hop,2*s,-s],
   [s,-s,-4-2*k,-4+2*k,2*hop,3*s,.8*s],
   [3*s,-3*s,-3+2*s,-3-2*s,4*hop,2*k,-s],
   [2*k,-2*k,-1-4*hop,-1-4*hop,6*hop,1.5*s,.5*k],
   [1.5*s,-1.5*s,-4-3*s,-1,2.5*hop,3*s,-.7*s],
   [1.5*k,-1.5*k,-1,-4+3*s,2.5*hop,-3*s,.7*s],
   [3*s,-2*k,-2-2*k,-2+2*k,2*hop,4*s,-s],
   [s,-s,-5*hop,-5*hop,5*hop,1.5*k,.8*s],
   [2*s,-2*s,-2.5-2*s,-2.5-2*s,3*hop,-2*s,s],
   [1.2*s,-1.2*s,-1-2*k,-1+2*k,1.5*hop,2.5*s,-1.4*s]
  ],a=choices[variant%choices.length];for(const [i,k] of ['legL','legR','armL','armR','bob','hip','head'].entries())out[k]=a[i]*amp;out.headScale=1;out.turn=undefined;return out;
 }
 function lights(c,scene,level,smoothed,t,quality='balanced'){
  if(!scene||scene.map.theme!=='rooftop')return;
  const strength=clamp(Number(level)||0,0,60)/60,soft=clamp(smoothed||0,0,1);
  if(strength===0)return;c.save();c.translate(scene.left,scene.top);c.scale(scene.unit,scene.unit);
  const colors=['#8979cd','#65a4be','#c28ab8','#d6ac79'],n=quality==='low'?2:quality==='high'?6:4;
  for(let i=0;i<n;i++){const x=150+i*180/Math.max(1,n-1),sway=Math.sin(t*.65+i)*18;c.globalAlpha=strength*(.06+.07*soft+.025*Math.sin(t*.9+i));c.fillStyle=colors[i%4];c.beginPath();c.moveTo(x,88);c.lineTo(x-33+sway,201);c.lineTo(x+33+sway,201);c.closePath();c.fill();}
  for(let j=0;j<5;j++)for(let i=0;i<10;i++){c.globalAlpha=strength*(.025+.065*soft+.025*(1+Math.sin(t*.8+i*.6+j*.8))/2);c.fillStyle=colors[(i+j)%4];c.fillRect(124+i*23,111+j*18,21,16);}
  c.restore();
 }
 return {sample,style,pose,lights};
}
const ViewerMusicVisual=createMusicVisual();
if(typeof module!=='undefined')module.exports=ViewerMusicVisual;
