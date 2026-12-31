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
function studioContext(){
 const ctx={};vm.runInNewContext(fs.readFileSync('studio.js','utf8'),ctx);
 return ctx;
}
test('update compares numeric revisions, legacy manifests and the installed marker',()=>{
 const {studioVersion,studioNewer}=studioContext();
 const v=n=>({version:'0.9.0-beta.22.'+n,beta:22,revision:n});
 assert(studioNewer(v(2),v(1)));
 assert(studioNewer(v(10),v(2)));
 assert(!studioNewer(v(2),v(10)));
 assert(!studioNewer(v(1),v(1)));
 assert(studioNewer(v(1),{beta:22}));
 assert(!studioNewer({beta:22},v(2)));
 assert.throws(()=>studioVersion({...v(2),beta:21}));
 assert.throws(()=>studioVersion({...v(2),revision:1}));
 assert.throws(()=>studioVersion({beta:23,version:'x'}));
 const current=require('./version.json');
 assert.equal(current.version,fs.readFileSync('windows/Paket/version.txt','utf8').trim());
 const label='Beta '+current.beta+(current.revision?'.'+current.revision:'');
 const html=fs.readFileSync('index.html','utf8');
 assert(html.includes('<title>Viewer Euy • '+label+'</title>'));
 assert(html.includes('PIXEL LIVE WORLD · '+label.toUpperCase()+'</small>'));
 assert(studioNewer(current,v(2)));
});
test('saved anime packs are checked immediately and survive changing ML',()=>{
 const ctx=studioContext(),ML=require('./ml-heroes');
 let els={},selected={classic:true,ml:false,naruto:true,jjk:true};
 const list={replaceChildren(){els={}},append(label){els[label.box.id]=label.box}};
 ctx.document={createElement:()=>({append(cb){this.box=cb}})};
 const change=()=>{selected.ml=true;for(const el of Object.values(els))selected[el.id.slice(5)]=el.checked};
 ctx.studioBuildPacks(id=>id==='animePackList'?list:els[id],ML,{avatarPacks:selected},change);
 for(const pack of ML.packs.filter(p=>!['ml','classic'].includes(p.id))){
  const el=els['pack_'+pack.id];assert.equal(el.checked,pack.ready&&!!selected[pack.id]);
  assert.equal(el.disabled,!pack.ready);
 }
 change();
 assert(selected.naruto&&selected.jjk&&selected.ml);
});
test('viewer manager limits DOM rows and searches editable offline history',()=>{
 const {studioViewerPage}=studioContext(),s=engine.initial();s.archive={};
 for(let i=0;i<55;i++)engine.apply(s,{type:'join',id:'demo:'+i,username:'viewer'+i,roles:[]});
 engine.apply(s,{type:'join',id:'live:host:3',username:'guest',roles:[]});
 const id='live:host:2';
 s.archive[id]={...s.viewers['demo:1'],id,active:false,username:'Sunda',roles:['follower']};
 const page=(q='',n=0)=>studioViewerPage(s,q,n,live.keepLocalViewer);
 assert.equal(page().rows.length,50);assert.equal(page('',500).rows.length,6);
 assert.equal(page('guest').total,0);
 assert.equal(page(' suNDA ',1).rows[0].id,id);
 assert(engine.setLevel(s,id,73));assert.equal(page().rows[0].level,73);
 assert.equal(s.viewers[id],undefined);assert.equal(s.archive[id].active,false);
});
