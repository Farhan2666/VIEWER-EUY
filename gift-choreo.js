'use strict';
// Original, editable pose timelines and pixel glyph artwork. 3.6 seconds, one shot.
// Pose channels are shared by all 30 identities, outfits and renderer quality modes.
function createGiftChoreo(){
 const names=Object.freeze(["Rose Bloom","Heart Shower","Happy Jump","Groove Dance","Coin Rain","Star Blessing","Magic Orbit","Pixel Fireworks","Crystal Aura","Royal Finale"]);
 const keys=['armL','armR','elbowL','elbowR','strideL','strideR','liftL','liftR','bob','hip','head','air','headScale'];
 const tracks=[[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,1,3,0.12,0.3,-1,1,0,0,-1.5,-1,-0.8,0,1],[0.28,-2,4,0.15,0.34,-2,1,0,1,0,-1,-1,0,1],[0.43,-3,-9,0.14,0.18,-2,3,0,2,1.8,1,1.8,0,1],[0.59,-5,-5,0.25,0.25,-2,2,0,0,1.1,0,0.6,0,1],[0.78,-1,2,0.1,0.16,0,1,0,0,0.2,0,-0.2,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.14,3,3,0.26,0.26,-1,1,0,0,-1.6,0,-1.1,0,1],[0.29,4,4,0.35,0.35,-1,1,0,0,-0.5,0,-0.5,0,1],[0.42,-7,-7,0.24,0.24,-3,3,0,0,2.8,0,1.2,1.7,1],[0.57,-5,-6,0.18,0.28,-2,2,0,1,1.5,1,0.8,0,1],[0.76,2,2,0.26,0.26,0,0,0,0,0.3,0,-0.4,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,3,3,0.18,0.18,-2,2,0,0,-3.1,0,-1.4,0,1],[0.28,-9,-9,0.2,0.2,-3,3,2,2,5,0,0.7,7,1],[0.42,-7,-6,0.24,0.18,-2,2,1,1,3.5,0.4,1.3,4,1],[0.54,2,2,0.25,0.25,-3,3,0,0,-2.7,0,-1.2,0,1],[0.7,-4,-6,0.2,0.25,-1,1,0,1,1,0,0.8,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.12,2,-3,0.28,0.25,-3,1,0,2,-1,-2,-0.7,0,1],[0.25,-8,1,0.2,0.35,-6,3,0,3,1.4,-2,-1,0,1],[0.38,-1,-8,0.32,0.18,-2,6,3,0,1.3,2,1,0,1],[0.52,-7,-3,0.2,0.24,-5,2,0,3,1.5,-2,-1,0,1],[0.65,-3,-8,0.26,0.18,-1,5,3,0,2,2,1,0,1],[0.8,-5,-5,0.22,0.22,-2,2,0,0,0.8,0,0.2,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,2,3,0.2,0.28,-1,1,0,0,-1,-1,-0.7,0,1],[0.28,-2,-8,0.2,0.24,-2,2,0,1,1.3,1,1.6,0,1],[0.46,-8,3,0.16,0.34,-3,3,1,0,2.1,-1,-1.4,0,1],[0.62,3,-7,0.34,0.2,-2,2,0,1,1,1,0.9,0,1],[0.78,2,2,0.28,0.28,0,0,0,0,-0.3,0,-0.5,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.14,3,3,0.26,0.26,-2,2,0,0,-1.8,0,-1,0,1],[0.31,-9,-9,0.22,0.22,-3,3,0,0,1.6,0,1.2,0,1],[0.48,-7,-7,0.18,0.18,-2,2,1,1,3,0,1,2.8,1],[0.65,-4,-4,0.24,0.24,-2,2,0,0,1.4,0,0.5,0,1],[0.8,-1,-1,0.1,0.1,0,0,0,0,0.3,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,3,4,0.3,0.34,-2,2,0,0,-2.2,-1,-1.1,0,1],[0.27,-3,4,0.24,0.35,-3,2,0,1,-0.2,-2,-1.6,0,1],[0.44,-8,-2,0.15,0.26,-4,3,0,0,2,-1,1.2,0,1],[0.59,-2,-8,0.28,0.15,-2,4,1,0,1.8,2,-1,0,1],[0.75,3,2,0.3,0.25,-1,1,0,0,-0.4,0,-0.4,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,3,3,0.28,0.28,-3,3,0,0,-2.7,0,-1.3,0,1],[0.28,-9,-9,0.2,0.2,-3,3,1,1,4.5,0,1,6,1],[0.43,-7,-8,0.2,0.2,-4,4,0,0,2,0,0.8,3,1],[0.56,1,2,0.2,0.24,-3,3,0,0,-2.2,0,-0.8,0,1],[0.7,-6,-7,0.22,0.2,-2,2,0,1,1.7,1,0.8,0,1],[0.83,-2,-2,0.16,0.16,0,0,0,0,0.4,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.13,3,3,0.32,0.32,-2,2,0,0,-2.4,0,-1.2,0,1],[0.29,4,4,0.36,0.36,-4,4,0,0,-2,0,-1.3,0,1],[0.44,-8,-8,0.18,0.18,-4,4,0,0,2.8,0,1.1,1,1.08],[0.61,-6,-6,0.22,0.22,-3,3,0,0,2.1,0,0.7,0,1.04],[0.8,-2,-2,0.12,0.12,-1,1,0,0,0.2,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]],[[0,0,0,0,0,0,0,0,0,0,0,0,0,1],[0.14,3,3,0.32,0.32,-3,3,0,0,-2.8,0,-1.4,0,1],[0.3,-7,-8,0.24,0.2,-4,4,1,1,4,0,0.7,5,1],[0.46,-9,-9,0.16,0.16,-4,4,1,1,4.7,0,1.4,5.5,1.1],[0.62,-6,-7,0.22,0.22,-3,3,0,0,1.6,0,0.5,0,1.05],[0.76,-2,-5,0.22,0.28,-2,2,0,0,0.6,1,0.6,0,1],[0.87,0,-2,0.08,0.16,0,0,0,0,0.2,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,0,0,0,1]]];
 const cues=[0.43,0.42,0.54,0.38,0.46,0.48,0.44,0.34,0.44,0.46];
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const mode=i=>Number.isInteger(i)&&i>=0&&i<10?i:0;
 function pose(i,u,out={}){
  i=mode(i);u=clamp(Number(u)||0);const track=tracks[i];
  let j=1;while(j<track.length-1&&u>track[j][0])j++;
  const a=track[j-1],b=track[j],z=smooth((u-a[0])/(b[0]-a[0]));
  for(let k=0;k<keys.length;k++)out[keys[k]]=a[k+1]+(b[k+1]-a[k+1])*z;
  // A crossfade between two grounded steps must not lift both feet.
  // Ease the constraint out only once the body actually leaves the floor.
  const contact=Math.min(out.liftL,out.liftR)*(1-smooth((out.air-.01)/.79));
  out.liftL=Math.max(0,out.liftL-contact);out.liftR=Math.max(0,out.liftR-contact);
  out.legL=-out.liftL;out.legR=-out.liftR;return out;
 }
 function phase(i,u){
  i=mode(i);u=clamp(Number(u)||0);const cue=cues[i],rise=smooth((u-.07)/.20),end=1-smooth((u-.76)/.24);
  return {u,cue,charge:rise*(1-smooth((u-cue+.13)/.17)),impact:smooth((u-cue+.07)/.10)*(1-smooth((u-cue-.03)/.20)),release:smooth((u-cue+.04)/.16)*end,opacity:rise*end};
 }
 // Hand-authored transparent pixel shapes: outlines, midtones, highlights and facets.
 // A canvas cache avoids re-painting the per-pixel rectangles for each avatar.
 const art={
  rose:['..11211..','.1334331.','134443331','123333321','.1233321.','..12121..','...515...','..5656...','....5....','...65....'],
  heart:['.112.211.','134414431','344444443','344444443','234444432','.2344432.','..23432..','...232...','....1....'],
  star:['....1....','...121...','...141...','112444211','.2344432.','..34443..','..43134..','.21...12.','.1.....1.'],
  coin:['..111..','.12321.','1234321','1244321','1244321','1234321','.12321.','..111..'],
  crystal:['...1...','..141..','.14421.','1434321','1434321','1434321','.14321.','..121..','...1...'],
  crown:['1.......1','21..1..12','231232132','234343432','123444321','.2222222.','.3444443.','.1111111.'],
  note:['...111','...144','...143','...14.','...14.','.1114.','13444.','1232..','.11...'],
  spark:['..1..','..2..','12421','..2..','..1..']
 };
 const palettes={
  rose:['','#81354d','#b84a68','#f17c9c','#ffd5df','#3e825e','#8dd5a0'],
  heart:['','#8e2859','#d54378','#ff83b1','#ffe5ee'],
  star:['','#9c653e','#e7ad52','#ffe58d','#fff9d8'],
  coin:['','#8f502c','#d99b36','#ffdb72','#fff5b6'],
  crystal:['','#25597d','#3eb4cc','#82e3e8','#e4ffff'],
  crown:['','#905d35','#e3a744','#ffd97f','#fff7c9'],
  note:['','#5e438e','#9d6ad1','#dd96ff','#ffe4ff'],
  spark:['','#9d6c56','#f9cc82','#ffebbf','#fffdf4']
 };
 const sprites=new Map();
 function glyph(c,name,x,y,size=1){
  const data=art[name],colors=palettes[name];if(!data)return;const w=data[0].length,h=data.length;
  const paint=(g,dx,dy,s)=>{for(let j=0;j<h;j++)for(let i=0;i<data[j].length;i++){const n=Number(data[j][i]);if(!n)continue;g.fillStyle=colors[n];g.fillRect(Math.round(dx+i*s),Math.round(dy+j*s),s,s);}};
  const dx=Math.round(x-w*size/2),dy=Math.round(y-h*size/2);
  if(typeof document!=='undefined'){
   let im=sprites.get(name);if(!im){im=document.createElement('canvas');im.width=w;im.height=h;const g=im.getContext('2d');paint(g,0,0,1);sprites.set(name,im);}
   c.imageSmoothingEnabled=false;c.drawImage(im,dx,dy,w*size,h*size);
  }else paint(c,dx,dy,size);
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
 const colors=['#f47d9f','#ff76ac','#b8edff','#c899ff','#ffcf61','#ffe5a0','#ab92ff','#ffb080','#77e0e5','#ffcf70'];
 function ring(c,x,y,rx,ry,u,color,front){
  const n=32;for(let i=0;i<n;i++){const q=i*Math.PI*2/n,sy=Math.sin(q);if(front?sy<0:sy>=0)continue;
   const k=1+(i%5===0?1:0);rect(c,x+Math.cos(q)*rx,y+sy*ry,k+1,k,color);if(i%8===0)glyph(c,'spark',x+Math.cos(q)*rx,y+sy*ry,1);}
 }
 function render(c,a,perf,front){
  const fx=a.giftVisual;if(!fx)return;const i=mode(fx.mode),z=phase(i,fx.age/3.6);if(z.opacity<=0)return;
  const p=a.giftPose||pose(i,z.u),s=clamp(Number(a.scale)||1,.35,2.5),u=z.u,main=colors[i],quality=perf?.mode||'balanced',n=quality==='low'?5:quality==='high'?11:8;
  const bodyY=-19-(p.air||0)*.8-(p.bob||0)*.65,bodyX=(p.hip||0)*.6,release=z.release;
  c.save();c.translate(a.x,a.y);c.scale(s,s);c.imageSmoothingEnabled=false;
  if(!front){
   // Grounded effects sit behind the feet; the face is never painted over.
   c.globalAlpha=z.opacity*.48;ring(c,0,-1,20+12*release,5+2*release,u,main,false);
   if(i===8||i===9||i===6){
    c.globalAlpha=z.opacity*.45;for(let k=0;k<n;k++){
     const q=k*Math.PI*2/n+u*3;const x=Math.cos(q)*(21+5*release),y=-8-Math.abs(Math.sin(q))*30*release;
     if(i===8)glyph(c,'crystal',x,y,1);else rect(c,x,y,2,3,main);
    }
   }
   if(i===0){c.globalAlpha=release*.85;for(let k=0;k<5;k++){const q=k*Math.PI*2/5;glyph(c,'rose',Math.cos(q)*(13+6*release),-3+Math.sin(q)*5,1);}}
   if(i===9){c.globalAlpha=z.impact*.35;for(let k=-2;k<=2;k++){const x=k*10;rect(c,x-1,-55+Math.abs(k)*5,3,35,'#ffcf70');}}
   if(i===5){c.globalAlpha=z.opacity*.7;glyph(c,'star',0,-49-7*release,2);}
   if(i===7){c.globalAlpha=z.release*.85;for(let k=0;k<3;k++){const cx=(k-1)*28,cy=-42-(k%2)*12;for(let j=0;j<8;j++){const q=j*Math.PI/4,rad=5+15*clamp((u-z.cue)*2.4,0,1);rect(c,cx+Math.cos(q)*rad,cy+Math.sin(q)*rad,2,2,j%2?main:'#fff0b8');}}}
  }else{
   c.globalAlpha=z.opacity*.8;ring(c,0,-1,20+12*release,5+2*release,u,main,true);
   // Primary emblem follows body/hand motion and appears on the authored impact cue.
   c.globalAlpha=Math.max(z.charge*.75,z.release);
   if(i===0){glyph(c,'rose',bodyX+17,bodyY-6,1+Math.round(z.impact));}
   if(i===1){glyph(c,'heart',bodyX,bodyY,1+Math.round(z.impact));}
   if(i===4){glyph(c,'coin',bodyX+(p.armR<p.armL?15:-15),bodyY-5,1+Math.round(z.impact));}
   if(i===6){glyph(c,'crystal',bodyX+(p.armR<p.armL?17:-17),bodyY,1+Math.round(z.impact));}
   if(i===8){glyph(c,'crystal',bodyX+23,bodyY+2,1+Math.round(z.impact));glyph(c,'crystal',bodyX-23,bodyY+2,1);}
   if(i===9){glyph(c,'crown',bodyX,-49-(p.air||0)*.8-(p.bob||0)*.65,2);}
   if(i===6||i===8||i===9){c.globalAlpha=release*.82;ring(c,bodyX,bodyY+7,25+5*release,7,u,main,true);}
   // Per-mode moving sprites, not an identical shower with recolored squares.
   for(let j=0;j<n;j++){
    const off=j/n,q=off*Math.PI*2+u*(i===6?7:2),v=clamp((u-z.cue+.03)*1.75+off*.28,0,1);
    let x=Math.cos(q)*(14+20*v),y=bodyY+Math.sin(q)*9-24*v,name='spark',size=1;
    if(i===0){name='rose';x=Math.cos(q)*(18+22*v);y=bodyY-9-23*v+Math.sin(q)*8;}
    else if(i===1){name=j%3?'heart':'spark';x=Math.cos(q)*(18+17*v);y=bodyY-22*v+Math.sin(q)*9;}
    else if(i===2){x=Math.cos(q)*(10+30*v);y=-4-7*Math.sin(v*Math.PI);}
    else if(i===3){name=j%2?'note':'star';x=Math.cos(q)*(22+7*v);y=bodyY-12*v+Math.sin(q)*11;}
    else if(i===4){name='coin';x=(off-.5)*66;y=-60+58*v;}
    else if(i===5){name='star';x=Math.cos(q)*(25+8*v);y=-52+40*v;}
    else if(i===6){name=j%3?'spark':'crystal';x=Math.cos(q)*29;y=bodyY+Math.sin(q)*13;}
    else if(i===7){x=Math.cos(q)*(13+36*v);y=-30+Math.sin(q)*(9+21*v)-10;}
    else if(i===8){name=j%2?'crystal':'spark';x=Math.cos(q)*(26+4*v);y=-5-36*v;}
    else {name=j%3?'star':'coin';x=Math.cos(q)*(18+29*v);y=bodyY+Math.sin(q)*(10+20*v)-12;}
    // Keep primary orbit and particles outside the upper face rectangle.
    if(Math.abs(x)<14&&y<-27&&y>-46)x=x<0?-17:17;
    c.globalAlpha=release*(1-.60*v);glyph(c,name,x,y,size);
   }
  }
  c.restore();
 }
 return {names,keys,pose,phase,paintBack:(c,a,p)=>render(c,a,p,false),paintFront:(c,a,p)=>render(c,a,p,true)};
}
const ViewerGiftChoreo=createGiftChoreo();if(typeof module!=='undefined')module.exports=ViewerGiftChoreo;
