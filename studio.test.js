const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const live=require('./live'),room=require('./api/room'),engine=require('./engine');
test('Studio layout survives LIVE, projection and snapshot without changing XP',()=>{
 const s=engine.initial(),r=[15,5,75,60];s.settings.studioBox=r;
 const v=engine.apply(s,{id:'demo:1',type:'join',username:'Sample',roles:['follower']}).viewer;v.xp=777;
 assert.deepEqual(live.settings(s.settings).studioBox,r);
 assert.deepEqual(room.projection(s).settings.studioBox,r);
 assert.equal(live.localSnapshot(s).viewers[v.id].xp,777);
});
test('Layout rejects invalid and offscreen rectangles',()=>{
 const ctx={};vm.runInNewContext(fs.readFileSync('studio.js','utf8'),ctx);
 for(const r of [null,[0,0,0,0],[80,90,50,30],[1,NaN,20,40]])assert.deepEqual([...ctx.studioRect({studioBox:r})],[0,0,100,100]);
});
