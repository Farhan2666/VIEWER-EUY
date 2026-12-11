// Provisioning substitutes the SHA-256 digest of a random 256-bit bridge token.
// The raw bridge token is only stored in Vercel server environment.
const EXPECTED = "__BRIDGE_SHA256__";
const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function allowed(req:Request){
 const token=req.headers.get("x-viewer-euy-bridge")||"";
 if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-f0-9]{64}$/.test(EXPECTED))return false;
 const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));
 let diff=0;for(let i=0;i<32;i++)diff|=digest[i]^parseInt(EXPECTED.slice(i*2,i*2+2),16);
 return diff===0;
}
Deno.serve(async(req:Request)=>{
 if(!await allowed(req))return reply(401,{error:"Unauthorized"});
 if(!["GET","POST"].includes(req.method))return reply(405,{error:"Method not allowed"});
 try{
  const base=Deno.env.get("SUPABASE_URL");
  const key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!base||!key)return reply(503,{error:"Storage unavailable"});
  const headers:Record<string,string>={apikey:key,"Content-Type":"application/json",Accept:"application/json"};
  if(key.split(".").length===3)headers.Authorization="Bearer "+key;
  const endpoint=base+"/rest/v1/viewer_euy_room?id=eq.main";
  if(req.method==="GET"){
   const r=await fetch(endpoint+"&select=version,state&limit=1",{headers,signal:AbortSignal.timeout(4500),redirect:"error"});
   if(!r.ok)return reply(503,{error:"Storage unavailable"});
   const rows=await r.json();if(!Array.isArray(rows)||rows.length!==1)return reply(503,{error:"Room not initialized"});
   return reply(200,rows[0]);
  }
  const raw=await req.text();if(raw.length>1000000)return reply(413,{error:"Snapshot too large"});
  let body;try{body=JSON.parse(raw)}catch{return reply(400,{error:"Invalid JSON"})}
  if(!body||!Number.isSafeInteger(body.version)||body.version<0||body.version>=Number.MAX_SAFE_INTEGER||!body.state||typeof body.state!=="object"||Array.isArray(body.state))return reply(400,{error:"Invalid snapshot"});
  headers.Prefer="return=representation";
  const r=await fetch(endpoint+"&version=eq."+body.version+"&select=version",{method:"PATCH",headers,body:JSON.stringify({version:body.version+1,state:body.state,updated_at:new Date().toISOString()}),signal:AbortSignal.timeout(4500),redirect:"error"});
  if(!r.ok)return reply(503,{error:"Storage unavailable"});
  const rows=await r.json();if(!Array.isArray(rows)||rows.length>1)return reply(503,{error:"Storage unavailable"});
  if(!rows.length)return reply(409,{error:"Version conflict"});
  return reply(200,{version:rows[0].version});
 }catch{return reply(503,{error:"Storage unavailable"})}
});
