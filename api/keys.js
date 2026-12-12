'use strict';
const x=require('../lib/platform');
module.exports=async(req,res)=>{
 try{
  if(!['POST','DELETE'].includes(req.method))return x.json(res,405,{error:'Use POST or DELETE.'});
  const c=x.config();x.csrf(req,c);
  const u=await x.requireUser(req,c),b=x.parseBody(req);
  if(!x.providers.includes(b.provider))throw x.err(400,'Choose a supported provider.');
  if(req.method==='DELETE'){
   const r=await x.sb(c,x.vaultPath(u.id,b.provider),{token:u.token,method:'DELETE',prefer:'return=minimal'});
   if(r.status!==204)throw x.err(502,'Could not remove this key.');
   return x.json(res,200,{removed:true});
  }
  if(!x.validKey(b.provider,b.key))throw x.err(400,'The key format does not match this provider.');
  if(b.provider==='freellmapi'&&!c.gateway)throw x.err(409,'This public site does not have a managed FreeLLMAPI gateway yet.');
  const row={user_id:u.id,provider:b.provider,sealed_key:x.encrypt(c,u.id,b.provider,b.key),updated_at:new Date().toISOString()};
  const r=await x.sb(c,'/rest/v1/sketchbook_provider_keys?on_conflict=user_id,provider',{token:u.token,method:'POST',body:row,prefer:'resolution=merge-duplicates,return=minimal'});
  if(r.status!==201&&r.status!==204)throw x.err(502,'Could not save this key.');
  return x.json(res,200,{saved:true});
 }catch(e){return x.fail(res,e);}
};
