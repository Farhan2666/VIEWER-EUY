'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../engine'),R=require('../raid'),ML=require('../ml-heroes'),A=require('../api/room');
test('All catalog frames resolve to their correct atlas and direction',()=>{assert.equal(ML.ids.length,133);assert.equal(ML.additions.length,119);for(const h of ML.ids)for(const [name,c] of Object.entries(ML.catalog[h].clips))for(const d of c.directions){for(let i=0;i<c.frames;i++){const f=ML.frame(h,name,d,(i+.1)/c.frames);assert(f);assert.equal(f.i,i);assert(f.sx+c.w<=f.page.width);assert(f.sy+c.h<=f.page.height);assert(fs.existsSync(path.resolve(__dirname,'..',f.page.url)));}}});
test('hero selection preserves XP and wardrobe; role maps into raid; local snapshot projects selection',()=>{let s=E.initial(),now=Date.now();s.settings.mlHeroMode=true;s.settings.raidEnabled=true;const v=E.apply(s,{type:'join',id:'demo:miya',username:'miya',roles:['follower']},now).viewer;const old={base:v.base,outfit:v.outfit,xp:v.xp};E.apply(s,{type:'chat',id:v.id,message:'!hero miya'},now+1);assert.equal(v.mlHero,'miya');assert.deepEqual({base:v.base,outfit:v.outfit,xp:v.xp},old);assert(R.spawn(s,'test',now+2,{demo:true}));assert.equal(R.fighter(s.raid,v.id).weapon,'bow');E.apply(s,{type:'chat',id:v.id,message:'!hero kagura'},now+3);assert.equal(v.mlHero,'miya');assert.equal(A.projection(s,now+4).viewers[v.id].mlHero,'miya');assert.equal(A.projection(s,now+4).settings.mlHeroMode,true);assert(A.validate(s));});
test('classic toggle, mage, melee, and legacy raid defaults',()=>{assert.equal(ML.pick({base:4,mlHero:'classic'}),null);assert.equal(ML.role({mlHero:'kagura'}),'magic');assert.equal(ML.role({mlHero:'grock'}),'sword');assert.equal(R.config({}).mlHeroMode,false);const s=E.initial();s.settings.mlHeroMode=true;const v=E.apply(s,{type:'join',id:'demo:x',username:'x'},1).viewer;E.apply(s,{type:'chat',id:v.id,message:'!hero yu zhong'},2);assert.equal(v.mlHero,'yu-zhong');E.apply(s,{type:'chat',id:v.id,message:'!hero auto'},3);assert.equal(v.mlHero,undefined);});
test('renderer invokes native cropped frames and pivot without stretching or mirroring',()=>{global.Image=class{set src(s){const b=fs.readFileSync(path.resolve(__dirname,'..',s));this.naturalWidth=b.readUInt32BE(16);this.naturalHeight=b.readUInt32BE(20);this.onload();}};let calls=[];const ctx={save(){},restore(){},drawImage(...a){calls.push(a)}};for(const id of ML.ids){const h=ML.catalog[id];for(const a of ['idle','walk','attack','hurt','faint']){const clip=h.map[a];ML.drawClip(ctx,id,clip,'back-right',.4);assert(ML.drawClip(ctx,id,clip,'back-right',.4),id+':'+clip);}}assert(calls.length>=5*ML.ids.length);assert(ML.cacheStats().bytes<=128*1024*1024);delete global.Image;});

test('Old catalog order, all 119 additions, clip maps and all 10 raid groups',()=>{
 const original='sun grock miya kagura atlas belerick zilong yu-zhong terizla chou alucard johnson franco tigreal'.split(' ');
 const added=ML.ids.filter(id=>!original.includes(id));
 assert.equal(added.length,119);
 assert.deepEqual(ML.ids,[...original,...added]);
 assert.deepEqual(ML.additions,added);
 assert.deepEqual(ML.catalog,require('../assets/ml-heroes/catalog.json'));
 const mlGroups=ML.groups.filter(g=>g.members.every(id=>ML.ids.includes(id)));
 assert.equal(mlGroups.length,10);
 assert.deepEqual(mlGroups.flatMap(g=>g.members).sort(),[...ML.ids].sort());
 assert.deepEqual(ML.groups.flatMap(g=>g.members).sort(),[...ML.ids,...ML.animeIds].sort());
 for(const id of ML.ids){
  const hero=ML.catalog[id];
  assert(ML.groups[ML.groupFor(id)].members.includes(id));
  assert(ML.previewURL(id).endsWith('mlGroup='+ML.groupFor(id)));
  for(const [key,value] of Object.entries(hero.map))assert(hero.clips[value],id+':'+key);
  for(const key of ['idle','walk','attack','combo','jump_attack','faint','revive','victory'])assert(hero.map[key]);
  for(const a of Object.values(hero.clips)){
   assert.deepEqual(a.directions,['S','SE','E','NE','N','NW','W','SW']);
   assert(a.fps>0&&a.frames>0);
   assert(a.pages.every(p=>/^assets\/ml-heroes\/[a-z-]+\/[a-z0-9_-]+\.png$/.test(p.url)));
  }
 }
 assert(ML.catalog.diggie.clips.egg_walk&&ML.catalog.edith.clips.pilot_walk);
 assert.equal(added.filter(id=>ML.catalog[id].version==='0.4').length,10);
 assert.equal(added.filter(id=>ML.catalog[id].original).length,13);
});
test('Every hero and design alias works through chat, saved local progress, projection and combat',()=>{
 const os=require('node:os'),{createProgressStore}=require('../local-bridge/progress.cjs');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'viewer-ml-'));
 try{
  const db=createProgressStore(path.join(tmp,'progress.json'),A.validate);
  const s=E.initial(),t=Date.now();
  Object.assign(s.settings,{mlHeroMode:true,raidEnabled:true,limit:100});
  for(const [i,id] of ML.ids.entries()){
   const v=E.apply(s,{type:'join',id:'demo:'+id,username:id,roles:['follower']},t).viewer;
   E.setLevel(s,v.id,35);
   const before=[v.base,v.xp,v.level,v.outfit];
   for(const label of [id,ML.catalog[id].name,ML.catalog[id].design].filter(Boolean)){
    E.apply(s,{type:'chat',id:v.id,message:'!Hero '+label.toUpperCase()},t+100+i);
    assert.equal(v.mlHero,id);assert.equal(ML.pick(v),id);
   }
   assert.deepEqual([v.base,v.xp,v.level,v.outfit],before);
  }
  db.save({version:1,state:require('../live').localSnapshot(s)});
  const saved=db.load().state;
  assert(A.validate(saved));
  assert(R.spawn(saved,'test-all',t+500,{demo:true}));
  const projected=A.projection(saved,t+510);
  assert.equal(Object.keys(projected.viewers).length,100);
  for(const id of ML.ids){
   const user='demo:'+id;
   assert.equal(saved.viewers[user].mlHero,id);
   if(projected.viewers[user]){assert.equal(projected.viewers[user].mlHero,id);assert.equal(R.fighter(projected.raid,user).weapon,ML.catalog[id].role);}
   E.apply(saved,{type:'chat',id:user,message:'!hero classic'},t+550);
   assert.equal(saved.viewers[user].mlHero,id);
  }
  assert(A.validate(saved));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('Automatic allocation reaches all heroes and stays consistent on the overlay',()=>{
 const found=new Set();
 for(let i=0;i<10000;i++){
  const id='live:test:viewer'+i;
  const chosen=ML.pick({id,base:i%30});
  assert.equal(chosen,ML.pick({id,base:(i+1)%30}));found.add(chosen);
 }
 assert.deepEqual(found,new Set(ML.ids));
 const s=E.initial(),t=Date.now();s.settings.mlHeroMode=true;
 const v=E.apply(s,{id:'demo:test',username:'test',roles:['follower'],type:'join'},t).viewer;
 const message=(txt,i)=>E.apply(s,{type:'chat',id:v.id,message:'!hero '+txt},t+i);
 assert.equal(ML.pick(v),ML.pick(A.projection(s,t).viewers[v.id]));
 for(const label of ["chang'e",'Chang’e','Chang e','change'])assert.equal(ML.resolve(label),'change');
 assert.equal(ML.resolve('yu zhong'),'yu-zhong');assert.equal(ML.resolve('Basalt Warden'),'gatotkaca');
 message('Ling',1);message('constructor',2);message('__proto__',3);message('hero-lain',4);
 assert.equal(v.mlHero,'ling');
 message('classic',5);assert.equal(ML.pick(v),null);
 message('auto',6);assert.equal(v.mlHero,undefined);
 s.settings.mlHeroMode=false;message('Miya',7);assert.equal(v.mlHero,undefined);
});
test('Raid simulation assigns the correct hero and resolves attack sequences for every group',()=>{
 const RV=require('../raid-visual');
 for(const group of ML.groups){
  const s=E.initial(),now=Date.now();
  Object.assign(s.settings,{mlHeroMode:true,raidEnabled:true,raidHp:4200});
  const actors=group.members.map((id,i)=>{
   const v=E.apply(s,{type:'join',id:'demo:raid'+i,username:id,roles:['follower']},now).viewer;
   v.mlHero=id;
   return {v,p:{},x:160+i*54,y:500,scale:1};
  });
  assert(R.spawn(s,'demo-raid',now,{demo:true}));
  const played=new Set();
  for(let step=0;step<195;step++){
   const t=now+step*40;
   if(step>=50&&step%25===0)for(const a of actors)E.apply(s,{type:'like',id:a.v.id,count:6,eventId:'hit'+step},t);
   R.tick(s,t);RV.arrange(actors,s.raid,1280,720,.04,t);
   for(const a of actors){
    const p=ML.plan(a.v,a.raidClip,a.raidPhase,t/1000,a.p.raidAttackCount);
    assert.equal(p.id,a.v.mlHero);
    assert(ML.frame(p.id,p.clip,a.dir,p.phase));
    if(['attack','combo','jump_attack','bow','cast'].includes(a.raidClip))played.add(p.id);
   }
  }
  assert.deepEqual(played,new Set(group.members));
 }
});

require('node:test')('Hosted overlay preserves ML mode through direct settings and cloud projection',()=>{const L=require('../live');const E=require('../engine');const A=require('../api/room');const s=E.initial();s.settings.mlHeroMode=true;assert.equal(L.settings(s.settings).mlHeroMode,true);assert.equal(A.projection(s).settings.mlHeroMode,true);assert.equal(L.settings({mlHeroMode:'yes'}).mlHeroMode,undefined);});
test('Shorthand !<hero> command works for single, spaced, punctuated names without colliding with existing commands',()=>{
 const s=E.initial(),t=Date.now();
 Object.assign(s.settings,{mlHeroMode:true,raidEnabled:true});
 const v=E.apply(s,{type:'join',id:'demo:short',username:'short',roles:['follower']},t).viewer;
 E.apply(s,{type:'chat',id:v.id,message:'!nana'},t+1);assert.equal(v.mlHero,'nana');assert.equal(v.bubble,'Nana');
 E.apply(s,{type:'chat',id:v.id,message:'! hero miya'},t+1.5);assert.equal(v.mlHero,'miya');assert.equal(v.bubble,'Miya');
 E.apply(s,{type:'chat',id:v.id,message:'! Luo Yi'},t+2);assert.equal(v.mlHero,'luo-yi');assert.equal(v.bubble,'Luo Yi');
 E.apply(s,{type:'chat',id:v.id,message:'!x.borg!'},t+3);assert.equal(v.mlHero,'x-borg');
 E.apply(s,{type:'chat',id:v.id,message:'!yi sun-shin'},t+4);assert.equal(v.mlHero,'yi-sun-shin');
 E.apply(s,{type:'chat',id:v.id,message:'!yss'},t+4.1);assert.equal(v.mlHero,'yi-sun-shin');
 E.apply(s,{type:'chat',id:v.id,message:'!gatot'},t+4.2);assert.equal(v.mlHero,'gatotkaca');
 E.apply(s,{type:'chat',id:v.id,message:'!lapu'},t+4.3);assert.equal(v.mlHero,'lapu-lapu');
 E.apply(s,{type:'chat',id:v.id,message:'!popol & kupa'},t+4.4);assert.equal(v.mlHero,'popol-and-kupa');
 E.apply(s,{type:'chat',id:v.id,message:'!popol'},t+4.5);assert.equal(v.mlHero,'popol-and-kupa');
 E.apply(s,{type:'chat',id:v.id,message:'!classic'},t+4.6);assert.equal(v.mlHero,'classic');assert.equal(ML.pick(v),null);
 E.apply(s,{type:'chat',id:v.id,message:'!auto'},t+4.7);assert.equal(v.mlHero,undefined);
 E.apply(s,{type:'chat',id:v.id,message:'!popol and kupa'},t+5);assert.equal(v.mlHero,'popol-and-kupa');
 E.apply(s,{type:'chat',id:v.id,message:'!play lagu random'},t+6);assert.equal(v.mlHero,'popol-and-kupa');
 E.apply(s,{type:'chat',id:v.id,message:'! dance'},t+7);assert.equal(v.action,'dance');assert.equal(v.mlHero,'popol-and-kupa');
 assert(R.spawn(s,'raid-lock',t+8,{demo:true}));
 E.apply(s,{type:'chat',id:v.id,message:'!zhuxin'},t+9);assert.equal(v.mlHero,'popol-and-kupa');assert.equal(v.bubble,'Ganti hero setelah raid selesai');
 s.raid=null;s.settings.mlHeroMode=false;
 E.apply(s,{type:'chat',id:v.id,message:'!nana'},t+10);assert.equal(v.mlHero,'popol-and-kupa');
 assert.equal(Object.keys(A.projection(s,t+10+s.settings.avatarTimeout).viewers).length,0);
});
test('Mixed avatar packs combine Standard avatars and ML heroes and allow switching via commands',()=>{
 const L=require('../live');
 const s=E.initial(),t=Date.now();
 s.settings.avatarPacks={classic:true,ml:true};s.settings.mlHeroMode=true;
 let classicCount=0,mlCount=0;
 for(let i=0;i<40;i++){
  const v=E.apply(s,{type:'join',id:'demo:mix'+i,username:'mix'+i,roles:['follower']},t).viewer;
  if(ML.pickFor(v,s.settings))mlCount++;else classicCount++;
 }
 assert.ok(classicCount>0&&mlCount>0,'expected both classic and ML avatars in mixed mode');
 const u=s.viewers['demo:mix0'];u.xp=250;
 E.apply(s,{type:'chat',id:u.id,message:'!nana'},t+1);
 assert.equal(u.mlHero,'nana');assert.equal(ML.pickFor(u,s.settings),'nana');
 E.apply(s,{type:'chat',id:u.id,message:'!standar'},t+2);
 assert.equal(u.mlHero,'classic');assert.equal(ML.pickFor(u,s.settings),null);
 E.apply(s,{type:'chat',id:u.id,message:'!avatar 17'},t+3);
 assert.equal(u.mlHero,'classic');assert.equal(u.base,16);assert.equal(u.gender,'female');assert.equal(u.xp,250);
 E.apply(s,{type:'chat',id:u.id,message:'!avatar ling'},t+4);
 assert.equal(u.mlHero,'ling');assert.equal(ML.pickFor(u,s.settings),'ling');
 E.apply(s,{type:'chat',id:u.id,message:'!avatar auto'},t+5);
 assert.equal(u.mlHero,undefined);
 assert.deepEqual(L.settings(s.settings).avatarPacks,ML.packConfig(s.settings));
 assert.deepEqual(A.projection(s,t+6).settings.avatarPacks,ML.packConfig(s.settings));
 assert.ok(A.validate(s));
});
