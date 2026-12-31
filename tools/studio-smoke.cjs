'use strict';
// Exercise the real browser UI and loopback server with an isolated fake stream.
const {chromium}=require('playwright-core');
const {EventEmitter,once}=require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {createServer}=require('../local-bridge/server.cjs'),E=require('../engine');
async function smoke(){
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'viewer-euy-ui-'));
 const file=path.join(dataDir,'progress.json'),s=E.initial(),errors=[];
 s.settings.avatarPacks={classic:true,ml:false,naruto:true,jjk:true};
 fs.writeFileSync(file,JSON.stringify({version:1,state:s}));
 let stream,browser;
 class Stream extends EventEmitter {
  async connect(){stream=this;this.emit('connected');}
  async disconnect(){this.emit('disconnected');}
 }
 const server=createServer({dataDir,TikTokLiveConnection:Stream,listenPort:0});
 try{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const root='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,channel:'msedge'});
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  await context.route('https://**/*',r=>r.abort());
  context.on('page',p=>p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);}));
  const page=await context.newPage();
  await page.goto(root);
  await page.locator('#heading').waitFor();
  assert.match(await page.locator('#heading').textContent(),/Dashboard/);
  for(const id of ['naruto','jjk'])assert(await page.locator('#pack_'+id).isChecked());
  const saved=()=>page.waitForResponse(r=>r.url()===root+'/local/room'&&r.request().method()==='POST'&&r.ok());
  const updated=saved();
  await page.locator('#mlHeroMode').evaluate(el=>el.click());
  await updated;
  const packs=JSON.parse(fs.readFileSync(file)).state.settings.avatarPacks;
  assert(packs.naruto&&packs.jjk&&packs.ml);
  await page.locator('#liveHost').fill('studio');
  await page.locator('#liveConnect').click();
  await page.waitForFunction(()=>document.querySelector('#liveStatus').textContent.includes('terhubung'));
  const user={id:'7',uniqueId:'user7',followInfo:{followStatus:1}};
  stream.emit('chat',{user,comment:'halo',common:{msgId:'100'}});
  const waitForChat=message=>page.waitForFunction(async text=>{
   const room=await (await fetch('/local/room')).json();
   return room.state?.viewers?.['live:studio:7']?.bubble===text;
  },message,{polling:200});
  await waitForChat('halo');
  const other=await context.newPage();
  await other.setViewportSize({width:390,height:844});await other.goto(root);
  await other.locator('#monitorPreview').waitFor({state:'visible'});
  assert(await other.locator('main').isHidden());
  stream.emit('chat',{user,comment:'lanjut',common:{msgId:'101'}});
  await waitForChat('lanjut');
  assert.match(await page.locator('#heading').textContent(),/Dashboard/);
  await other.close();
  await page.locator('aside button[title="Penonton"]').click();
  await page.locator('input[aria-label="Level user7"]').waitFor();
  page.on('dialog',d=>d.accept());
  const exit=page.waitForResponse(r=>r.url()===root+'/local/shutdown'&&r.ok());
  await page.evaluate(()=>{
   const level=document.querySelector('input[aria-label="Level user7"]');
   level.value='73';level.nextElementSibling.click();
   document.querySelector('#stopServer').click();
  });
  await exit;
  const savedUser=JSON.parse(fs.readFileSync(file)).state.viewers['live:studio:7'];
  assert.equal(savedUser.level,73);assert.equal(savedUser.active,false);
  assert.deepEqual(errors,[]);
  console.log('Passed Edge dashboard, pack persistence, LIVE mock, mobile monitor, same-tick shutdown.');
 }finally{
  if(browser)await browser.close();
  if(server.listening){server.close();server.closeAllConnections();await once(server,'close');}
  fs.rmSync(dataDir,{recursive:true,force:true});
 }
}
smoke().catch(e=>{console.error(e);process.exitCode=1;});
