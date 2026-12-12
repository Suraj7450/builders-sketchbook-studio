'use strict';
const crypto=require('node:crypto');
const x=require('../lib/platform');
async function googleEnabled(c){
 try{
  const r=await x.sb(c,'/auth/v1/settings');
  return r.status===200&&r.data?.external?.google===true;
 }catch{return false;}
}
const emailSignupEnabled=()=>process.env.SKETCHBOOK_EMAIL_SIGNUP_ENABLED==='true';
function makeProof(){
 const verifier=crypto.randomBytes(32).toString('base64url');
 return {verifier,challenge:crypto.createHash('sha256').update(verifier).digest('base64url')};
}
function saveSession(res,session){
 const token=session?.access_token;
 if(typeof token!=='string'||!/^[A-Za-z0-9._-]{24,4096}$/.test(token))return false;
 res.setHeader('Set-Cookie',[x.cookie('verifier',''),x.cookie('session',token,Math.max(1,Math.min(3600,Math.floor(Number(session.expires_in)||3600))))]);
 return true;
}
function loginInput(req,signup){
 const body=x.parseBody(req),email=typeof body.email==='string'?body.email.trim().toLowerCase():'',password=body.password;
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=='string'||password.length<(signup?10:1)||password.length>128)
  throw x.err(400,signup?'Enter a valid email and use a password with 10–128 characters.':'Enter your email address and password.');
 return {email,password};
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
   const {verifier,challenge}=makeProof();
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
   if(r.status!==200||!saveSession(res,r.data))return x.jump(res,'/?signin=failed#settings');
   return x.jump(res,'/#settings');
  }
  if(req.method==='POST'&&(op==='email-login'||op==='email-signup')){
   x.csrf(req,c);
   const signup=op==='email-signup';
   if(signup&&!emailSignupEnabled())throw x.err(503,'Email sign-up is not available yet. Continue with Google or GitHub.');
   const credentials=loginInput(req,signup);
   if(signup){
    const {verifier,challenge}=makeProof();
    const redirect=new URLSearchParams({redirect_to:c.origin+'/api/account?op=callback'});
    const r=await x.sb(c,'/auth/v1/signup?'+redirect,{method:'POST',body:{...credentials,code_challenge:challenge,code_challenge_method:'s256'}});
    if(r.status===429)throw x.err(429,'Too many requests. Wait a bit and try again.');
    if(r.status>=500)throw x.err(502,'Could not send a confirmation email right now.');
    if(r.status>=400){
     if(['user_already_exists','email_exists'].includes(r.data?.error_code))
      return x.json(res,200,{confirmEmail:true});
     throw x.err(400,'Could not create an account. Check your email address and choose a stronger password.');
    }
    // Public registration is confirmation-only. Never create a browser session from sign-up.
    if(r.data?.access_token)throw x.err(503,'Email confirmation is not configured correctly. Use Google or GitHub.');
    res.setHeader('Set-Cookie',x.cookie('verifier',verifier,3600));
    return x.json(res,200,{confirmEmail:true});
   }
   const r=await x.sb(c,'/auth/v1/token?grant_type=password',{method:'POST',body:credentials});
   if(r.status===429)throw x.err(429,'Too many attempts. Wait a bit and try again.');
   if(r.status>=500)throw x.err(502,'Sign-in is temporarily unavailable.');
   if(r.status!==200||!saveSession(res,r.data))throw x.err(401,'Could not sign in. Check your email and password, or confirm your email first.');
   return x.json(res,200,{signedIn:true});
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
   try{u=await x.requireUser(req,c);}catch(e){if(e.status===401)return x.json(res,200,{signedIn:false,googleSignIn:await googleEnabled(c),emailSignup:emailSignupEnabled()});throw e;}
   const keys=await x.sb(c,x.vaultPath(u.id)+'&select=provider,updated_at',{token:u.token});
   if(keys.status!==200||!Array.isArray(keys.data))throw x.err(502,'Could not load saved keys.');
   return x.json(res,200,{signedIn:true,user:{id:u.id,display:u.display},keys:keys.data,gatewayAvailable:!!c.gateway});
  }
  return x.json(res,405,{error:'Unsupported account action.'});
 }catch(e){return x.fail(res,e);}
};
