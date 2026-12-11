'use strict';
const test=require('node:test'),A=require('node:assert/strict'),{createHandler}=require('./api/account');
const user='12345678-1234-1234-1234-123456789abc',access='fake-session-token-for-unit-test',env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
function fixture(options={}){
 const calls=[];const row={username:'',version:4,state:options.state===null?null:{viewers:{},settings:{avatar:['all'],bubble:['all'],scale:1,limit:24},revision:0,atlas:''}};
 const respond=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
 const handler=createHandler({env:{...env,...options.env},fetchImpl:async(url,opt)=>{
  calls.push({url,opt});
  if(url.endsWith('/auth/v1/user'))return respond({id:user,email:'test@example.invalid',email_confirmed_at:options.unverified?null:'2026-12-11T00:00:00Z'});
  if(url.includes('/rpc/viewer_euy_overlay_read'))return respond(null);
  if(url.includes('/rpc/viewer_euy_reserve_live'))return respond(false);
  if(url.includes('viewer_euy_accounts')&&opt.method==='GET')return respond([row]);
  if(url.includes('viewer_euy_accounts')&&opt.method==='PATCH')return respond(options.conflict?[]:[{user_id:user,version:5}]);
  throw Error('Unexpected upstream request');
 }});
 async function request(action,method='GET',body,token=access){let status;return handler({method,query:{action},body,headers:{authorization:'Bearer '+token}},{setHeader(){},status(s){status=s;return this},json(data){return {status,data}}});}
 return {request,calls};
}
test('configuration exposes publishable key only',async()=>{const f=fixture({env:{EULER_API_KEY:'secret'}});const r=await f.request('config');A.equal(r.status,200);A.deepEqual(r.data,{url:env.SUPABASE_URL,key:env.SUPABASE_PUBLISHABLE_KEY});});
test('missing and unverified sessions are rejected',async()=>{const a=fixture(),b=fixture({unverified:true});A.equal((await a.request('room','GET',undefined,'')).status,401);A.equal(a.calls.length,0);A.equal((await b.request('room')).status,401);A.equal(b.calls.length,1);});
test('room reads always use the verified account id',async()=>{const f=fixture();const r=await f.request('room');A.equal(r.status,200);A.equal(r.data.version,4);A.ok(f.calls[1].url.includes('user_id=eq.'+user));});
test('malformed and stale snapshots cannot overwrite cloud data',async()=>{const f=fixture();A.equal((await f.request('room','POST','{')).status,400);A.equal((await f.request('room','POST',{version:3,state:{viewers:{},settings:{avatar:['all'],bubble:['all'],scale:1,limit:24},revision:0,atlas:''}})).status,409);A.ok(!f.calls.some(c=>c.opt.method==='PATCH'));});
test('missing overlay snapshot and invalid overlay links fail closed',async()=>{const f=fixture({state:null});A.equal((await f.request('link','POST',{})).status,409);A.equal((await f.request('overlay','GET',undefined,'bad')).status,401);A.equal((await f.request('overlay','GET',undefined,'0'.repeat(64))).status,404);});
test('LIVE requires configured provider and explicit account-host authorization',async()=>{const f=fixture(),g=fixture({env:{EULER_API_KEY:'test',EULER_ACCOUNT_ID:'123'}}),h=fixture({env:{EULER_API_KEY:'test',EULER_ACCOUNT_ID:'123',VIEWER_EUY_LIVE_ACCOUNTS:user+':streamer'}});A.equal((await f.request('connect','POST',{username:'@streamer'})).status,503);A.equal((await g.request('connect','POST',{username:'streamer'})).status,403);A.equal((await h.request('connect','POST',{username:'streamer'})).status,429);A.ok(!h.calls.some(c=>c.url.includes('eulerstream.com')));});
