'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),V=require('./environment'),E=require('./engine'),L=require('./live'),{projection,validate}=require('./api/room');
test('manual theme persists and automatic theme rotates across time slots',()=>{
 const manual={environmentAuto:false,environmentTheme:'city'};
 A.equal(V.resolve(manual,0).theme,'city');A.equal(V.resolve(manual,900000).theme,'city');
 const auto={environmentAuto:true,environmentInterval:1};
 A.deepEqual(Array.from({length:3},(_,i)=>V.resolve(auto,i*60000).theme),['garden','palm','battlefield']);
 A.deepEqual([3,4,5,6].map(i=>V.resolve(auto,i*60000).theme),['mbg','kopdes','sd','garden']);
});
test('configuration is bounded, weather override independent of automatic theme',()=>{
 const c=V.config({environmentMode:'bad',environmentInterval:0,renderQuality:'bad',environmentTheme:'invalid'});
 A.equal(c.environmentMode,'light');A.equal(c.environmentInterval,5);A.equal(c.renderQuality,'auto');A.equal(c.environmentTheme,'garden');
 A.equal(V.resolve({environmentAuto:false,environmentTheme:'snow',environmentWeather:'clear'},0).effect,'clear');
 A.equal(V.resolve({environmentAuto:false,environmentTheme:'snow'},0).effect,'snow');
});
test('dashboard environment settings survive projection and private overlay links',()=>{
 const s=E.initial();
 Object.assign(s.settings,{environmentMode:'ground',environmentAuto:false,environmentTheme:'palm',environmentWeather:'rain',environmentTime:'night',renderQuality:'low',environmentShadow:false,previewEnabled:false});
 A.equal(validate(s),true);
 for(const c of [projection(s).settings,L.settings(s.settings)]){
  A.equal(c.environmentMode,'ground');A.equal(c.environmentAuto,false);A.equal(c.environmentTheme,'palm');A.equal(c.environmentWeather,'rain');A.equal(c.environmentTime,'night');A.equal(c.renderQuality,'low');A.equal(c.environmentShadow,false);A.equal(c.previewEnabled,false);
 }
});
test('platform clamps walking positions and destinations at supported sizes',()=>{
 for(const w of [320,720,1920])for(const h of [100,270,1080,1920])for(const scale of [.45,1,2.7]){
  const b=V.bounds(w,h,scale),p={ready:true,y:0,ty:h+10};V.clampPosition(p,b);
  A.ok(p.y>=b.top&&p.ty<=b.floor&&p.y<=p.ty);
 }
});
test('adaptive budget degrades under load and recovers only after sustained healthy rendering',()=>{
 A.equal(V.profile('high',0,true).fps,30);A.ok(V.profile('low').pixels<V.profile('high').pixels);
 let b={level:0,slow:0,fast:0,changed:0};
 for(let i=0;i<60;i++)V.frameBudget(b,22,60,1500+i*60);
 A.equal(b.level,2);A.equal(V.profile('auto',b.level).fps,30);
 for(let i=0;i<1000;i++)V.frameBudget(b,3,33,6000+i*33);
 A.equal(b.level,0);
});
test('static pixel world caches artwork and transparent mode never draws',()=>{
 let created=0,painted=0,composited=0;
 const fake=()=>({fillRect(){painted++;},setTransform(){},drawImage(){composited++;}});
 const draw=V.renderer(()=>{created++;return {getContext:fake};}),ctx=fake(),scene=V.resolve({environmentAuto:false,environmentTheme:'garden',environmentWeather:'clear'},0),p=V.profile('low');
 draw(ctx,720,1080,1,scene,0,p);const first=painted;
 draw(ctx,720,1080,1,scene,1,p);A.equal(created,1);A.equal(painted,first);A.equal(composited,2);
 draw(ctx,720,1080,1,{...scene,environmentMode:'off'},2,p);A.equal(created,1);A.equal(composited,2);
 draw(ctx,720,1080,1,{...scene,theme:'city'},3,p);A.equal(created,2);
});
test('weather drawing is bounded by the chosen quality profile',()=>{
 let painted=0;const fake=()=>({fillRect(){painted++;},setTransform(){},drawImage(){}});
 const draw=V.renderer(()=>({getContext:fake})),ctx=fake(),s=V.resolve({environmentAuto:false,environmentWeather:'rain'},0),p=V.profile('low');
 draw(ctx,720,1080,1,s,0,p);const before=painted;draw(ctx,720,1080,1,s,1,p);A.equal(painted-before,p.effects);
});
