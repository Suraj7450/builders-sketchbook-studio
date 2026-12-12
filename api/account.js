'use strict';
const crypto=require('node:crypto');
const x=require('../lib/platform');
async function googleEnabled(c){
 try{
  const r=await x.sb(c,'/auth/v1/settings');
  return r.status===200&&r.data?.external?.google===true;
 }catch{return false;}
}
module.exports=async(req,res)=>{
 try{
  const c=x.config();
  const query=new URL(req.url,c.origin).searchParams;
  const op=query.get('op');
  if(req.method==='GET'&&op==='login'){
   const provider=query.get('provider')??'github';
   if(!['github','google'].includes(provider))return x.json(res,400,{error:'Unsupported sign-in provider.'});
   if(provider==='google'&&!await googleEnabled(c))return x.jump(res,'/?signin=unavailable#settings');
   const verifier=crypto.randomBytes(32).toString('base64url');
   const challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
   const params=new URLSearchParams({provider,redirect_to:c.origin+'/api/account?op=callback',code_challenge:challenge,code_challenge_method:'s256'});
   res.setHeader('Set-Cookie',x.cookie('verifier',verifier,600));
   return x.jump(res,c.base+'/auth/v1/authorize?'+params);
  }
  if(req.method==='GET'&&op==='callback'){
   const verifier=x.getCookie(req,'verifier'),code=query.get('code')||'';
   res.setHeader('Set-Cookie',x.cookie('verifier',''));
   if(!/^[A-Za-z0-9_-]{43}$/.test(verifier)||!/^[A-Za-z0-9_-]{16,150}$/.test(code))
    return x.jump(res,'/?signin=failed#settings');
   const r=await x.sb(c,'/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:verifier}});
   const token=r.data?.access_token;
   if(r.status!==200||typeof token!=='string'||!/^[A-Za-z0-9._-]{24,4096}$/.test(token))
    return x.jump(res,'/?signin=failed#settings');
   res.setHeader('Set-Cookie',[x.cookie('verifier',''),x.cookie('session',token,Math.max(1,Math.min(3600,Math.floor(Number(r.data.expires_in)||3600))))]);
   return x.jump(res,'/#settings');
  }
  if(req.method==='POST'&&op==='logout'){
   x.csrf(req,c);
   res.setHeader('Set-Cookie',[x.cookie('session',''),x.cookie('verifier','')]);
   // Local session is cleared even if upstream sign-out is unavailable.
   try{const u=await x.requireUser(req,c);await x.sb(c,'/auth/v1/logout?scope=local',{method:'POST',token:u.token});}catch{}
   return x.json(res,200,{signedIn:false});
  }
  if(req.method==='GET'&&!op){
   let u;
   try{u=await x.requireUser(req,c);}catch(e){if(e.status===401)return x.json(res,200,{signedIn:false,googleSignIn:await googleEnabled(c)});throw e;}
   const keys=await x.sb(c,x.vaultPath(u.id)+'&select=provider,updated_at',{token:u.token});
   if(keys.status!==200||!Array.isArray(keys.data))throw x.err(502,'Could not load saved keys.');
   return x.json(res,200,{signedIn:true,user:{id:u.id,display:u.display},keys:keys.data,gatewayAvailable:!!c.gateway});
  }
  return x.json(res,405,{error:'Unsupported account action.'});
 }catch(e){return x.fail(res,e);}
};
