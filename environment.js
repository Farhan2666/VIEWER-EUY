'use strict';
function createEnvironment(){
 const themes=["garden","palm","battlefield","rooftop","mbg","kopdes","sd","village","beach","city","snow"],autoThemes=["garden","palm","battlefield","mbg","kopdes","sd"],modes=["off","ground","light","full"],weathers=["auto","clear","rain","snow","fireflies"],qualities=["auto","low","balanced","high"];
 const defaults={environmentMode:"light",environmentTheme:"garden",environmentAuto:true,environmentInterval:5,environmentWeather:"auto",environmentTime:"auto",environmentShadow:true,renderQuality:"auto",previewEnabled:true};
 const pick=(v,a,d)=>a.includes(v)?v:d;
 function config(s){
  s=s||{};return {environmentMode:pick(s.environmentMode,modes,"light"),environmentTheme:pick(s.environmentTheme,themes,"garden"),environmentAuto:typeof s.environmentAuto==="boolean"?s.environmentAuto:true,environmentInterval:pick(Number(s.environmentInterval),[1,3,5,10,15],5),environmentWeather:pick(s.environmentWeather,weathers,"auto"),environmentTime:pick(s.environmentTime,["auto","day","evening","night"],"auto"),environmentShadow:s.environmentShadow!==false,renderQuality:pick(s.renderQuality,qualities,"auto"),previewEnabled:s.previewEnabled!==false};
 }
 function resolve(s,epoch=Date.now()){
  const c=config(s),slot=Math.floor(Math.max(0,epoch)/(60000*c.environmentInterval));
  const theme=c.environmentAuto?autoThemes[slot%autoThemes.length]:c.environmentTheme;
  const time=c.environmentTime==="auto"?["day","evening","night"][Math.floor(Math.max(0,epoch)/240000)%3]:c.environmentTime;
  return {...c,theme,time,effect:c.environmentWeather==="auto"?(theme==="snow"?"snow":theme==="city"?"fireflies":theme==="garden"&&slot%3===0?"rain":"clear"):c.environmentWeather};
 }
 const profiles={high:{fps:60,pixels:2300000,effects:24},balanced:{fps:45,pixels:1500000,effects:12},low:{fps:30,pixels:850000,effects:6}};
 function profile(quality,level=0,preview=false){
  const mode=quality==="auto"?["high","balanced","low"][Math.max(0,Math.min(2,level))]:pick(quality,["high","balanced","low"],"balanced");
  const p=profiles[mode];return {mode,fps:preview?Math.min(30,p.fps):p.fps,pixels:preview?Math.min(p.pixels,550000):p.pixels,effects:p.effects};
 }
 function frameBudget(b,cost,gap,now){
  if(cost>18||gap>55){b.slow++;b.fast=0;}else if(cost<7&&gap<42){b.fast++;b.slow=Math.max(0,b.slow-1);}else{b.fast=0;b.slow=Math.max(0,b.slow-1);}
  if(b.slow>=12&&b.level<2&&now-b.changed>=1500){b.level++;b.slow=0;b.fast=0;b.changed=now;}
  if(b.fast>=180&&b.level>0&&now-b.changed>=12000){b.level--;b.fast=0;b.slow=0;b.changed=now;}
  return b;
 }
 function bounds(w,h,scale){
  const top=Math.max(0,Math.floor(h-Math.min(h,Math.max(170,100*scale+65)))),floor=h-35;
  return {top,floor,walkTop:Math.min(floor,Math.max(top+8,46*scale+6))};
 }
 function clampPosition(p,b){if(!p||!p.ready)return p;const clamp=y=>Math.max(b.walkTop,Math.min(b.floor,y));p.y=clamp(p.y);p.ty=clamp(p.ty);return p;}
 const colors={
  garden:["#91b875","#527b49","#679653","#bed296","#395640","#b9dce5","#8bb49c","#ffcf72","#477744","#77563c"],
  village:["#c6b18b","#95734e","#ad9068","#e3cfaa","#705540","#e8d9b8","#a9b98a","#eabf73","#6b854c","#795c43"],
  beach:["#f4d79c","#d8b77b","#e7c688","#fff1c3","#aa8c56","#a1e1e9","#5fbcc8","#e88778","#4e9270","#a77e55"],
  city:["#788ba6","#394a63","#4f637e","#a3afc3","#29354a","#202c49","#38486b","#ffd487","#4c7181","#637a91"],
  snow:["#e0edf4","#aec6d6","#c6d9e5","#f7ffff","#819dad","#a8c0dc","#d0e0e7","#f4ce91","#527985","#806c68"]
 };
 colors.mbg=colors.kopdes=colors.sd=colors.village;
 colors.palm=colors.garden;colors.battlefield=colors.village;colors.rooftop=colors.city;
 const hash=n=>{const q=Math.sin(n*127.1+91.7)*43758.5453;return q-Math.floor(q);};
 function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)));}
 function prop(c,p,theme,x,y,i){
  const [top,floor,tile,edge,base,sky,horizon,accent,leaf,trunk]=p;
  if(theme==="city"){rect(c,base,x-3,y-25,7,28);rect(c,edge,x-1,y-23,3,25);rect(c,accent,x-6,y-29,13,7);rect(c,base,x-8,y-31,17,3);}
  else if(theme==="beach"){rect(c,trunk,x-2,y-24,5,26);rect(c,leaf,x-14,y-30,28,6);rect(c,leaf,x-8,y-36,17,7);rect(c,edge,x-5,y-36,4,3);}
  else if(theme==="village"&&i%2===0){rect(c,base,x-11,y-10,22,12);rect(c,tile,x-9,y-7,18,8);rect(c,accent,x-1,y-9,3,11);}
  else{rect(c,trunk,x-3,y-17,6,19);rect(c,leaf,x-12,y-26,24,15);rect(c,leaf,x-7,y-32,15,7);rect(c,theme==="snow"?edge:top,x-9,y-28,18,5);}
 }
 function staticArt(c,w,h,b,s){
  const p=colors[s.theme],[top,floor,tile,edge,base,sky,horizon,accent]=p;
  if(s.environmentMode==="full"){
   rect(c,sky,0,0,w,h);
   for(let i=0;i<Math.min(32,Math.ceil(w/48)+1);i++){const hh=20+hash(i)*46;rect(c,horizon,i*48,b.top-hh,48,hh);}
   if(s.theme==="city")for(let i=0;i<22;i++)rect(c,accent,hash(i+400)*w,hash(i+800)*Math.max(0,b.top-25),3,2);
  }
  rect(c,floor,0,b.top,w,h-b.top);rect(c,top,0,b.top,w,9);rect(c,edge,0,b.top,w,3);rect(c,base,0,h-9,w,9);
  for(let y=b.top+14;y<h-12;y+=28)for(let x=-14+((Math.floor((y-b.top)/28)%2)*14);x<w;x+=28){
   rect(c,tile,x+1,y+1,26,26);if(s.theme==="garden"||s.theme==="snow"||s.theme==="beach")rect(c,top,x+7+hash(x+y)*10,y+7+hash(x+y+1)*11,3,2);else rect(c,edge,x+1,y+1,26,1);
  }
  if(s.environmentMode==="light"||s.environmentMode==="full"){
   const n=Math.min(10,Math.max(2,Math.floor(w/125)));
   for(let i=0;i<n;i++)prop(c,p,s.theme,(i+.5)*w/n,b.top+5,i);
  }
 }
 function renderer(makeCanvas){
  let cache=null,key="";
  return function draw(c,w,h,scale,s,t,perf){
   if(s.environmentMode==="off")return;
   const b=bounds(w,h,scale),k=[w,h,b.top,s.theme,s.environmentMode].join(":");
   if(k!==key){
    const d=Math.max(2,Math.ceil(Math.sqrt(w*h/240000)));cache=makeCanvas();cache.width=Math.max(1,Math.ceil(w/d));cache.height=Math.max(1,Math.ceil(h/d));
    const a=cache.getContext("2d");a.setTransform(cache.width/w,0,0,cache.height/h,0,0);a.imageSmoothingEnabled=false;staticArt(a,w,h,b,s);key=k;
   }
   c.drawImage(cache,0,0,w,h);
   if(s.environmentMode==="ground"||s.effect==="clear")return;
   const top=s.environmentMode==="full"?0:Math.max(0,b.top-12),height=Math.max(1,h-top-9);
   for(let i=0;i<perf.effects;i++){
    const y=top+((hash(i+1200)+t*(s.effect==="rain"?.95:s.effect==="snow"?.14:.045))%1)*height,x=(hash(i+900)*w+Math.sin(t*.7+i)*5+w)%w;
    if(s.effect==="rain")rect(c,"rgba(165,218,245,.6)",x,y,2,8);
    else if(s.effect==="snow")rect(c,"rgba(255,255,255,.85)",x,y,3,3);
    else if(Math.sin(t*2+i)>.05)rect(c,"rgba(255,220,125,.82)",x,y,3,3);
   }
  };
 }
 function shadow(c,x,y,scale,air=0){const k=Math.max(.65,1-(air||0)*.035);c.fillStyle="rgba(12,17,25,.26)";c.beginPath();c.ellipse(x,y-1,12*scale*k,3.5*scale*k,0,0,Math.PI*2);c.fill();}
 return {defaults,config,resolve,profile,frameBudget,bounds,clampPosition,renderer,shadow};
}
const ViewerEnvironment=createEnvironment();
if(typeof module!=='undefined')module.exports=ViewerEnvironment;
