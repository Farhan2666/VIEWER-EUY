'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const E=require('./engine'),L=require('./live'),P=require('./party'),LW=require('./living-world'),{projection,validate}=require('./api/room'),{createProgressStore}=require('./local-bridge/progress.cjs');
const t=1700000000000,host='streamer',hid='live:streamer:100',vid='live:streamer:101';
function chat(s,user,comment,now=t){return L.apply(E,s,L.normalize({type:'chat',data:{user,comment}},host,now),now,true);}
test('host does not need to follow self; host chat opens and expires announcement in projection',()=>{
 const s=E.initial();s.settings.limit=2;chat(s,{id:'101',uniqueId:'viewer',followInfo:{followStatus:1}},'Hi');
 chat(s,{id:'100',uniqueId:'STREAMER',followInfo:{followStatus:0}},'Listen',t+1);
 A.ok(s.viewers[hid].roles.includes('host'));A.equal(s.viewers[hid].bubble,'Listen');A.equal(P.announcementActive(s,t+2).hostId,hid);A.ok(L.localSnapshot(s).viewers[hid]);A.ok(validate(s));
 const out=projection(s,t+2);A.equal(out.announcement.hostId,hid);A.deepEqual(out.viewers[hid].roles,['host']);A.ok(out.viewers[vid]);A.equal(P.announcementActive(s,t+12002),null);
 chat(s,{id:'100',uniqueId:'streamer'},'!dance',t+13000);A.equal(P.announcementActive(s,t+13001),null);
});
test('manual level changes XP and survives next event and local snapshot',()=>{
 const s=E.initial();chat(s,{id:'101',uniqueId:'viewer',followInfo:{followStatus:1}},'Hi');A.ok(E.setLevel(s,vid,42));A.equal(s.viewers[vid].xp,12*41**2);
 chat(s,{id:'101',uniqueId:'viewer',followInfo:{followStatus:0}},'Hi',t+21000);A.equal(s.viewers[vid].level,42);A.equal(L.localSnapshot(s).viewers[vid].level,42);
 A.ok(E.setLevel(s,vid,3));A.equal(s.viewers[vid].level,3);A.equal(E.setLevel(s,vid,0),false);A.equal(E.setLevel(s,vid,1.5),false);
});
test('announcement formation provides unique walkable destinations on each map',()=>{
 const ids=[hid,...Array.from({length:24},(_,i)=>'viewer'+i)];
 for(const theme of LW.themes){const scene=LW.scene(1280,720,{theme,environmentMode:'full'}),targets=P.announcementTargets(hid,ids,1280,720,1,scene,null);
 A.equal(targets.size,25);A.equal(new Set([...targets.values()].map(p=>p.x+':'+p.y)).size,25);
 for(const p of targets.values()){const q=LW.toMap(scene,p.x,p.y);A.ok(scene.map.walkable(q.x,q.y));}}
});
test('disk persistence survives process restart and recovers backup without replacing corrupt originals',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewer-progress-')),file=path.join(dir,'progress.json');
 try{const s=E.initial();chat(s,{id:'101',uniqueId:'viewer',followInfo:{followStatus:1}},'Hi');E.setLevel(s,vid,42);
 let p=createProgressStore(file,validate);A.equal(p.load(),null);p.save({version:1,state:s});
 p=createProgressStore(file,validate);A.equal(p.load().state.viewers[vid].level,42);
 E.setLevel(s,vid,43);p.save({version:2,state:s});A.equal(createProgressStore(file,validate).load().state.viewers[vid].level,43);
 fs.writeFileSync(file,'broken');A.equal(createProgressStore(file,validate).load().state.viewers[vid].level,42);
 fs.writeFileSync(file+'.bak','broken');A.throws(()=>createProgressStore(file,validate).load());A.equal(fs.readFileSync(file,'utf8'),'broken');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
