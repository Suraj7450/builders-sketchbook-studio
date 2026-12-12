'use strict';
const x=require('../lib/platform');
const {generate}=require('../lib/concept-provider');
module.exports=async(req,res)=>{
 try{
  if(req.method!=='POST')return x.json(res,405,{error:'Use POST.'});
  const c=x.config();x.csrf(req,c);
  const u=await x.requireUser(req,c),b=x.parseBody(req);
  if(!x.providers.includes(b.provider))throw x.err(400,'Choose a supported provider.');
  if(['gemini','freellmapi'].includes(b.provider)&&b.freeConfirmed!==true)throw x.err(400,'Confirm the free-tier settings before generating.');
  if(b.provider==='freellmapi'&&!c.gateway)throw x.err(409,'The public site has no managed FreeLLMAPI gateway yet.');
  const key=await x.findKey(c,u,b.provider);
  await x.consume(c,u);
  return x.json(res,200,{pack:await generate({...b,key},fetch,c)});
 }catch(e){return x.fail(res,e);}
};
