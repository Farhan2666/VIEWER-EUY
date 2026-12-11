'use strict';
const ViewerAccount=(()=>{
 const storage='ve:account:session:v1',pkce='ve:account:pkce:v1';
 const params=new URLSearchParams(location.search),overlay=params.get('overlay')==='1',demo=params.get('demo')==='1';
 let session=null,cfg=null,user=null,row=null,refreshing=null;
 try{session=JSON.parse(sessionStorage.getItem(storage))}catch{}
 function save(s){session={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600)};sessionStorage.setItem(storage,JSON.stringify(session));}
 function clear(){session=null;sessionStorage.removeItem(storage);sessionStorage.removeItem(pkce);sessionStorage.removeItem('ve:recovery');}
 async function config(){if(cfg)return cfg;const r=await fetch('/api/account?action=config',{cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Login belum siap');return cfg=d;}
 async function auth(path,body,token,method='POST'){const c=await config();const r=await fetch(c.url+'/auth/v1/'+path,{method,headers:{apikey:c.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{}),redirect:'error',cache:'no-store'});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.msg||d.error_description||'Autentikasi gagal');return d;}
 async function refresh(){if(!session?.refresh_token)throw Error('Silakan login');if(!refreshing){refreshing=auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(save).catch(e=>{clear();throw e}).finally(()=>{refreshing=null});}return refreshing;}
 async function request(action,method='GET',body,privateKey){if(!privateKey){if(!session?.access_token)throw Error('Silakan login');if(session.expires_at<=Date.now()/1000+60)await refresh();}
  const send=()=>fetch('/api/account?action='+encodeURIComponent(action),{method,headers:{Authorization:'Bearer '+(privateKey||session.access_token),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
  let r=await send();if(r.status===401&&!privateKey){await refresh();r=await send();}let d;try{d=await r.json()}catch{d={error:'Layanan tidak merespons'}}if(!r.ok){const e=Error(d.error||'Layanan tidak tersedia');e.status=r.status;throw e;}return d;
 }
 const base64=b=>btoa(String.fromCharCode(...b)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
 async function challenge(kind){const verifier=base64(crypto.getRandomValues(new Uint8Array(48))),challenge=base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));sessionStorage.setItem(pkce,JSON.stringify({verifier,kind}));return {code_challenge:challenge,code_challenge_method:'s256'};}
 async function callback(){const code=params.get('code');if(!code)return false;const pending=JSON.parse(sessionStorage.getItem(pkce)||'null');history.replaceState(null,'',location.pathname);if(!pending?.verifier)throw Error('Buka link email di tab yang sama atau mulai kembali.');sessionStorage.removeItem(pkce);const d=await auth('token?grant_type=pkce',{auth_code:code,code_verifier:pending.verifier});save(d);if(pending.kind==='recovery'){sessionStorage.setItem('ve:recovery','1');return true;}return false;}
 async function logout(){try{if(session)await auth('logout',{},session.access_token)}finally{clear();location.replace('/')}}
 async function bootstrap(){
  if(overlay||demo)return {mode:overlay?'overlay':'demo'};
  const panel=document.getElementById('accountGate'),msg=document.getElementById('accountMessage');
  const wait=(v)=>{for(const b of panel.querySelectorAll('button'))b.disabled=v;};
  const show=(s)=>{msg.textContent=s;};panel.hidden=false;
  let recovery=false;try{recovery=await callback()||sessionStorage.getItem('ve:recovery')==='1';if(session&&!recovery){user=await request('session');row=await request('room');panel.hidden=true;document.querySelector('main').hidden=false;return {mode:'account',user,row};}}
  catch(e){show(e.message);if(e.status===401)clear();}
  const email=document.getElementById('accountEmail'),password=document.getElementById('accountPassword');
  const run=async fn=>{wait(true);try{await fn()}catch(e){show(e.message)}finally{wait(false)}};
  document.getElementById('accountShowPassword').onchange=e=>password.type=e.target.checked?'text':'password';
  const forgot=document.getElementById('accountForgot'),signup=document.getElementById('accountSignup'),form=document.getElementById('accountLogin');
  if(recovery&&session){email.closest('label').hidden=true;email.required=false;signup.hidden=true;forgot.hidden=true;password.autocomplete='new-password';form.querySelector('button[type=submit]').textContent='Simpan password baru';show('Buat password baru minimal 8 karakter.');form.onsubmit=e=>{e.preventDefault();run(async()=>{await auth('user',{password:password.value},session.access_token,'PUT');await logout();});};return {mode:'gate'};}
  forgot.onclick=()=>run(async()=>{if(!email.reportValidity())return;await auth('recover?redirect_to='+encodeURIComponent(location.origin+'/'),{email:email.value.trim(),...await challenge('recovery')});show('Jika email terdaftar, link reset akan dikirim. Buka di tab ini.');});
  document.getElementById('accountLogin').onsubmit=e=>{e.preventDefault();run(async()=>{save(await auth('token?grant_type=password',{email:email.value.trim(),password:password.value}));location.replace('/')})};
  document.getElementById('accountSignup').onclick=()=>run(async()=>{if(!email.reportValidity()||!password.reportValidity())return;const d=await auth('signup?redirect_to='+encodeURIComponent(location.origin+'/'),{email:email.value.trim(),password:password.value,...await challenge('signup')});if(d.access_token){save(d);location.replace('/')}else show('Periksa email untuk konfirmasi akun. Buka link di tab ini atau login kembali setelah konfirmasi.');});
  return {mode:'gate'};
 }
 return {request,logout,ready:bootstrap()};
})();
