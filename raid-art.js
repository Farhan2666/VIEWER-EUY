'use strict';
function createRaidArt(){
 const colors=[
 ['#183942','#286f69','#55b99b','#b0edbe','#ffec99'],
 ['#292838','#5d5b6c','#8f92a1','#c7c6bc','#ffd47b'],
 ['#4b222c','#a13a36','#ec7750','#ffc486','#fff0a2'],
 ['#332b49','#6c688b','#b4b4c3','#efe4cb','#b9f39c'],
 ['#241d42','#62448a','#a36fca','#e4b2ff','#ff98c7'],
 ['#3f3653','#9a734d','#dbb96c','#fff0b2','#96efff']
 ];
 const cache=new Map(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number(x)||0)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 function line(c,x,y,u,v,color,w=1){x=Math.round(x);y=Math.round(y);u=Math.round(u);v=Math.round(v);const dx=Math.abs(u-x),dy=-Math.abs(v-y),sx=x<u?1:-1,sy=y<v?1:-1;let e=dx+dy;for(let k=0;k<220;k++){r(c,x-Math.floor(w/2),y-Math.floor(w/2),w,w,color);if(x===u&&y===v)break;const z=2*e;if(z>=dy){e+=dy;x+=sx;}if(z<=dx){e+=dx;y+=sy;}}}
 function poly(c,p,color,edge){for(let y=Math.floor(Math.min(...p.map(q=>q[1])));y<=Math.ceil(Math.max(...p.map(q=>q[1])));y++){let xs=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[d,e]=p[i];if((b<=y&&e>y)||(e<=y&&b>y))xs.push(a+(y-b)*(d-a)/(e-b));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const x=Math.ceil(xs[i]),w=Math.floor(xs[i+1])-x+1;if(w>0)r(c,x,y,w,1,color);}}if(edge)for(let i=0;i<p.length;i++)line(c,...p[i],...p[(i+1)%p.length],edge);}
 function gem(c,x,y,w,h,p){poly(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],p[2],p[0]);poly(c,[[x,y-h],[x+2,y],[x-w,y]],p[3]);r(c,x,y-3,2,2,p[4]);}
 function plate(c,x,y,w,h,p){poly(c,[[x+4,y],[x+w-4,y],[x+w,y+4],[x+w-3,y+h-3],[x+w-7,y+h],[x+4,y+h],[x,y+h-5],[x,y+4]],p[1],p[0]);poly(c,[[x+4,y+2],[x+w-5,y+2],[x+w-8,y+7],[x+3,y+h-5],[x+2,y+5]],p[2]);r(c,x+5,y+3,Math.max(2,w-12),2,p[3]);}
 function eyes(c,y,p,dx=0){for(const x of [44+dx,65+dx]){r(c,x-2,y-2,10,8,p[0]);r(c,x,y,6,3,p[4]);r(c,x+1,y,2,1,'#ffffff');}}
 function phase(action,u){u=clamp(u);const wind=action==='attack'?smooth(u/.35)*(1-smooth((u-.35)/.18)):0,hit=action==='attack'?smooth((u-.32)/.16)*(1-smooth((u-.52)/.37)):0;return {wind,hit,bob:action==='idle'?Math.sin(u*Math.PI*2)*1.5:action==='attack'?-4*wind+5*hit:0,recoil:action==='hurt'?Math.sin(u*Math.PI*3)*3*(1-u):0,fade:action==='death'||action==='escape'?1-smooth(u):1};}
 function drawFrame(c,id,action,u){
  const p=colors[id]||colors[0],z=phase(action,u),d=Math.round(z.bob),x=Math.round(z.recoil),P=(a,col,edge=p[0])=>poly(c,a.map(([a,b])=>[a+x,b+d]),col,edge),R=(a,b,w,h,col)=>r(c,a+x,b+d,w,h,col),G=(a,b,w,h)=>gem(c,a+x,b+d,w,h,p);
  c.save();c.globalAlpha=z.fade;
  // A different silhouette and attack mechanics for each boss.
  if(id===0){
   const squash=Math.round(z.wind*8-z.hit*7);
   P([[12,91],[13,67],[25,49+squash],[40,39+squash],[70,39+squash],[88,51+squash],[99,70],[97,92],[82,102],[28,102]],p[1]);
   P([[19,85],[25,60+squash],[44,47+squash],[66,47+squash],[84,61+squash],[91,83],[79,96],[32,96]],p[2]);
   P([[26,63+squash],[43,49+squash],[63,49+squash],[76,58+squash],[52,55+squash],[36,65+squash]],p[3]);
   for(let i=0;i<12;i++){const a=26+(i*13)%57,b=72+(i*7)%18;R(a,b,3,2,i%3?p[1]:p[3]);}
   P([[34,39+squash],[30,21+squash],[45,29+squash],[55,13+squash],[66,29+squash],[80,20+squash],[78,39+squash]],'#dca750');P([[36,31+squash],[55,18+squash],[75,31+squash],[73,37+squash],[39,37+squash]],'#ffe497');G(55,31+squash,4,5);eyes(c,66+d,p,x);R(51,82,12,3,p[0]);R(54,82,6,1,p[3]);
  }else if(id===1||id===3){
   const lift=Math.round(20*z.wind+10*z.hit),skel=id===3;
   for(const side of [-1,1]){const a=side<0?25:66;plate(c,a+x,78+d,22,21,p);plate(c,a-3+x,96+d,26,9,p);}
   plate(c,32+x,39+d,48,44,p);G(56,62,9,12);
   for(const side of [-1,1]){const a=side<0?11:78;plate(c,a+x,44+d-lift,23,24,p);plate(c,a-1+x,65+d-lift,25,24,p);for(let k=0;k<3;k++)R(a+3+k*6,78-lift,3,7,p[0]);}
   plate(c,36+x,17+d,40,30,p);eyes(c,31+d,p,x);
   if(skel){P([[36,19],[33,6],[47,13],[56,3],[65,13],[80,5],[76,19]],'#d5a250');G(56,13,4,6);R(46,42,20,4,p[0]);for(let i=0;i<5;i++)R(47+i*4,43,2,3,p[3]);for(let i=0;i<3;i++)R(41,50+i*7,30,2,p[3]);}
   else{for(const [a,b,e,f] of [[39,43,51,52],[72,48,65,57],[44,76,54,68],[29,90,39,82]]){line(c,a+x,b+d,e+x,f+d,p[0]);line(c,a+x+1,b+d,e+x+1,f+d,p[4]);}}
  }else{
   const wing=Math.round(12*z.wind-10*z.hit+Math.sin(u*Math.PI*2)*3),cel=id===5,demon=id===4;
   for(const side of [-1,1]){
    const X=a=>56+side*a;
    P([[X(12),50],[X(40),21-wing],[X(51),15-wing],[X(48),59],[X(38),81],[X(17),76]],p[1]);
    P([[X(18),52],[X(44),25-wing],[X(43),58],[X(34),67],[X(25),63]],p[2]);
    for(let j=0;j<4;j++){const a=X(25+j*5);line(c,a+x,50+d-j*6-wing/2,X(15)+x,68+d,p[0],1);R(a-1,45-j*5-wing/2,3,2,p[3]);}
   }
   P([[42,49],[71,48],[82,72],[76,94],[64,102],[36,99],[28,78]],p[1]);P([[45,54],[66,55],[73,73],[63,92],[47,91],[39,76]],p[2]);
   for(let i=0;i<4;i++){R(45+i%2*3,63+i*7,22-i*3,3,p[3]);}
   P([[34,27],[44,15],[66,15],[78,27],[79,43],[66,55],[43,53],[32,41]],p[2]);
   P([[34,30],[25,8],[37,12],[49,24]],p[3]);P([[66,23],[84,7],[82,25],[75,32]],p[3]);
   eyes(c,34+d,p,x);P([[43,44],[67,44],[64,51],[48,51]],p[0]);for(let k=0;k<4;k++)R(47+k*5,44,2,3,p[3]);
   if(demon){P([[28,68],[16,63],[12,86],[30,89]],p[2]);P([[82,67],[96,63],[101,86],[80,89]],p[2]);G(56,25,4,6);G(56,68,6,8);}
   else {P([[73,88],[87,90],[100,77],[106,84],[96,103],[73,103]],p[2]);for(let i=0;i<4;i++)R(80+i*5,93-i*2,3,3,p[3]);}
   if(cel){for(let j=0;j<5;j++)G(39+j*8,18-Math.abs(2-j)*2,3,5);G(56,59,6,8);}
  }
  if(action==='hurt'){for(let i=0;i<5;i++){const a=24+i*16,b=22+(i%3)*23;r(c,a,b,4,2,p[4]);r(c,a+1,b-2,2,6,p[4]);}}
  c.restore();
 }
 function boss(c,id,action,u,x,y,size,makeCanvas){
  const count=action==='idle'||action==='hurt'?16:24,index=Math.min(count-1,Math.floor(clamp(u,0,.999999)*count)),key=id+':'+action+':'+index;
  // Frames are cached lazily; max 120 small transparent 112x112 canvases.
  let im=cache.get(key);
  if(!im&&makeCanvas){im=makeCanvas();im.width=112;im.height=112;drawFrame(im.getContext('2d'),id,action,index/(count-1));cache.set(key,im);if(cache.size>120)cache.delete(cache.keys().next().value);}
  c.save();c.imageSmoothingEnabled=false;
  if(im)c.drawImage(im,x-size/2,y-size,size,size);else{c.translate(x-size/2,y-size);c.scale(size/112,size/112);drawFrame(c,id,action,clamp(u));}
  c.restore();return true;
 }
 function slash(c,a,now,quality){
  const clip=a.raidClip,u=a.raidPhase;if(!['attack','combo','jump_attack'].includes(clip))return;
  const hit=clip==='combo'?(u<.49?.32:.66):clip==='jump_attack'?.52:.39,delta=u-hit;if(delta<-.10||delta>.25)return;
  const f=1-clamp(Math.abs(delta)/.25),s=a.scale,dir=a.raidAngle??0;
  c.save();c.translate(a.x,a.y-20*s);c.rotate(dir);c.scale(s,s);c.globalAlpha=f;
  for(let i=0;i<9;i++){const ang=-1.0+i*.22,rad=15+delta*23,xx=9+Math.cos(ang)*rad,yy=Math.sin(ang)*rad;r(c,xx,yy,3,3,i%2?'#b6d7ec':'#f5ffff');if(i%2===0)r(c,xx-2,yy+2,3,1,'#6b9ecb');}
  for(let i=0;i<(quality==='low'?3:7);i++){const ang=i*Math.PI*2/7,rad=5+Math.max(0,delta)*55;r(c,24+Math.cos(ang)*rad,Math.sin(ang)*rad,2,2,i%2?'#ffd984':'#fff0bb');}c.restore();
 }
 function attack(c,id,x,y,size,step,quality){
  if(!step.active)return;const u=step.phase,p=colors[id]||colors[0],z=phase('attack',u),s=size/112;
  c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=.35+.5*z.hit;
  const rad=18+40*smooth((u-.35)/.5),n=quality==='low'?20:36;
  for(let i=0;i<n;i++){const q=i*Math.PI*2/n,xx=Math.cos(q)*rad,yy=Math.sin(q)*rad*.38;r(c,xx,yy,3,2,p[4]);}
  if(z.hit>0){c.globalAlpha=z.hit;for(let i=0;i<(quality==='low'?6:12);i++){const q=i*Math.PI*2/12,xx=Math.cos(q)*rad,yy=Math.sin(q)*rad*.4;
   if(id===1){poly(c,[[xx-3,yy],[xx+1,yy-10*z.hit],[xx+5,yy],[xx,yy+3]],p[2],p[0]);}
   else if(id===2){poly(c,[[xx-3,yy],[xx+1,yy-13*z.hit],[xx+5,yy]],'#f38a42','#9d4036');r(c,xx,yy-3,2,3,'#fff4a2');}
   else if(id===3){line(c,xx-4,yy-3,xx+4,yy+2,p[3],2);r(c,xx-5,yy-4,3,3,p[4]);}
   else if(id===4||id===5)gem(c,xx,yy-5,3,5,p);
   else{r(c,xx,yy-5,4,3,p[2]);r(c,xx+1,yy-6,2,1,p[3]);}
  }}c.restore();
 }
 return {boss,phase,slash,attack,drawFrame};
}
const ViewerRaidArt=createRaidArt();if(typeof module!=='undefined')module.exports=ViewerRaidArt;
