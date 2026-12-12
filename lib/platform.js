'use strict';
const crypto=require('node:crypto');
const providers=['openrouter','pollinations','gemini','freellmapi'];
const patterns={
 openrouter:/^sk-or-[-A-Za-z0-9_.]{10,244}$/,
 pollinations:/^sk_[-A-Za-z0-9_.]{12,250}$/,
 gemini:/^AIza[-A-Za-z0-9_]{20,250}$/,
 freellmapi:/^freellmapi-[-A-Za-z0-9_.]{10,244}$/
};
function err(status,message){return Object.assign(new Error(message),{status,publicMessage:message});}
function config(env=process.env){
 let base,origin;try{base=new URL(env.SKETCHBOOK_SUPABASE_URL);origin=new URL(env.SKETCHBOOK_PUBLIC_ORIGIN);}catch{throw err(503,'Public accounts are not configured yet.');}
 if(base.protocol!=='https:'||!/^[-a-z0-9]+\.supabase\.co$/.test(base.hostname)||base.href!==base.origin+'/'||origin.protocol!=='https:'||origin.href!==origin.origin+'/')throw err(503,'Public accounts are not configured yet.');
 const pub=env.SKETCHBOOK_SUPABASE_PUBLISHABLE_KEY,priv=env.SKETCHBOOK_SUPABASE_SERVER_KEY;
 const raw=env.SKETCHBOOK_VAULT_KEY_BASE64||'',key=Buffer.from(raw,'base64');
 if(typeof pub!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(pub)
  ||typeof priv!=='string'||!/^sb_secret_[A-Za-z0-9_-]+$/.test(priv)
  ||key.length!==32||key.toString('base64')!==raw)throw err(503,'Public accounts are not configured yet.');
 let gateway=null;
 if(env.SKETCHBOOK_TRUSTED_GATEWAY_URL){
  try{const u=new URL(env.SKETCHBOOK_TRUSTED_GATEWAY_URL);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/v1/chat/completions')gateway=u.href;}catch{}
 }
 return {base:base.origin,origin:origin.origin,pub,priv,key,gateway};
}
function protect(res){res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');}
function json(res,status,body){protect(res);res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(JSON.stringify(body));}
function fail(res,e){return json(res,e?.status||502,{error:e?.publicMessage||'Sketchbook could not complete the request.'});}
function jump(res,path){protect(res);res.statusCode=303;res.setHeader('Location',path);return res.end();}
function cookie(name,value,max=0){return '__Host-sk_'+name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+max;}
function getCookie(req,name){
 const prefix='__Host-sk_'+name+'=';
 const item=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(prefix));
 try{return item?decodeURIComponent(item.slice(prefix.length)):'';}catch{return '';}
}
function csrf(req,c){
 if(req.headers.origin!==c.origin||req.headers['sec-fetch-site']==='cross-site')throw err(403,'This action must come from Sketchbook.');
}
function parseBody(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw err(415,'Expected JSON.');
 if(Number(req.headers['content-length'])>8192)throw err(413,'Request too large.');
 let b=req.body;
 try{if(typeof b==='string'){if(b.length>8192)throw Error();b=JSON.parse(b);}if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>8192)throw Error();}
 catch{throw err(400,'Invalid request.');}
 return b;
}
async function sb(c,path,{token,admin=false,method='GET',body,prefer}={}){
 const k=admin?c.priv:c.pub,h={apikey:k,Accept:'application/json'};
 if(token||admin)h.Authorization='Bearer '+(token||k);
 if(body!==undefined)h['Content-Type']='application/json';
 if(prefer)h.Prefer=prefer;
 let r;try{r=await fetch(c.base+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});}catch{throw err(502,'Account service is unavailable.');}
 let data;try{data=r.status===204?null:await r.json();}catch{data=null;}
 if(admin&&!r.ok){
  const code=typeof data?.code==='string'&&/^[A-Za-z0-9_]{1,70}$/.test(data.code)?data.code:'none';
  const kind=typeof data?.message==='string'&&/invalid api key/i.test(data.message)?'invalid_key':typeof data?.message==='string'&&/permission denied/i.test(data.message)?'permission':typeof data?.message==='string'&&/JWT/i.test(data.message)?'jwt':'other';
  console.warn('Sketchbook database request failed',r.status,code,kind);
 }
 return {status:r.status,data};

}
async function requireUser(req,c){
 const token=getCookie(req,'session');
 if(!/^[A-Za-z0-9._-]{24,4096}$/.test(token))throw err(401,'Sign in to continue.');
 const r=await sb(c,'/auth/v1/user',{token});
 if(r.status>=500)throw err(502,'Account service is unavailable.');
 if(r.status!==200||!r.data||r.data.is_anonymous===true||!/^[0-9a-f-]{36}$/i.test(r.data.id||''))throw err(401,'Your session expired. Sign in again.');
 let display=String(r.data.user_metadata?.preferred_username||r.data.user_metadata?.user_name||r.data.email||'Signed in').slice(0,120);
 return {token,id:r.data.id,display};
}
const vaultPath=(uid,provider)=>'/rest/v1/sketchbook_provider_keys?user_id=eq.'+encodeURIComponent(uid)+(provider?'&provider=eq.'+encodeURIComponent(provider):'');
function encrypt(c,id,p,value){
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',c.key,iv);
 cipher.setAAD(Buffer.from('sketchbook.v1:'+id+':'+p));
 const data=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
 return ['v1',iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),data.toString('base64url')].join('.');
}
function decrypt(c,id,p,value){
 try{const [v,ivs,tags,data,...rest]=String(value).split('.');if(v!=='v1'||rest.length||data.length>620)throw Error();
  const iv=Buffer.from(ivs,'base64url'),tag=Buffer.from(tags,'base64url');if(iv.length!==12||tag.length!==16)throw Error();
  const cipher=crypto.createDecipheriv('aes-256-gcm',c.key,iv,{authTagLength:16});
  cipher.setAAD(Buffer.from('sketchbook.v1:'+id+':'+p));cipher.setAuthTag(tag);
  const out=Buffer.concat([cipher.update(Buffer.from(data,'base64url')),cipher.final()]).toString('utf8');
  if(!validKey(p,out))throw Error();return out;
 }catch{throw err(409,'Enter and save this provider key again.');}
}
function validKey(p,v){return providers.includes(p)&&typeof v==='string'&&v.length<=256&&patterns[p].test(v);}
async function findKey(c,u,p){
 const v=await sb(c,vaultPath(u.id,p)+'&select=sealed_key',{admin:true});
 if(v.status!==200||!Array.isArray(v.data))throw err(502,'Could not check your key vault.');
 if(!v.data.length)throw err(400,'Save your own API key for this provider first.');
 return decrypt(c,u.id,p,v.data[0].sealed_key);
}
async function consume(c,u){
 const r=await sb(c,'/rest/v1/rpc/sketchbook_take_generation',{admin:true,method:'POST',body:{account:u.id}});
 if(r.status!==200||typeof r.data!=='boolean')throw err(503,'Generation limits could not be checked.');
 if(!r.data)throw err(429,'This account has reached its daily generation limit.');
}
module.exports={config,json,fail,jump,cookie,getCookie,csrf,parseBody,sb,requireUser,vaultPath,encrypt,decrypt,validKey,findKey,consume,providers,err};
