'use strict';
const x=require('../lib/platform');
const cf=require('../lib/cloudflare-artwork');
const {generate,imageCatalog,imageQuote,renderImage}=require('../lib/concept-provider');
module.exports=async(req,res)=>{
 try{
  if(req.method!=='POST')return x.json(res,405,{error:'Use POST.'});
  const c=x.config();x.csrf(req,c);
  const b=x.parseBody(req,4*1024*1024);
  if(b.operation==='image-models')return x.json(res,200,await imageCatalog(fetch));
  if(b.operation==='cloudflare-status')return x.json(res,200,{configured:Boolean(cf.config())});
  const u=await x.requireUser(req,c);
  if(b.operation==='cloudflare-generate'){
   const account=cf.config();
   if(!account)throw x.err(503,'Cloudflare is not connected to this studio yet.');
   const form=cf.formFor(b);
   await cf.checkFree(fetch,account);
   await x.consume(c,u);
   const {bytes,type}=await cf.render(fetch,account,form);
   res.statusCode=200;
   res.setHeader('Content-Type',type);
   res.setHeader('Content-Length',String(bytes.length));
   res.setHeader('Cache-Control','private, no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   return res.end(bytes);
  }
  if(b.operation==='image-quote'||b.operation==='image-generate'){
   const rendering=b.operation==='image-generate';
   if(rendering&&(typeof b.prompt!=='string'||!b.prompt.trim()||b.prompt.length>1400||!Number.isFinite(b.maxCredits)))
    throw x.err(400,'Check the price and enter a valid art prompt before generating.');
   const key=await x.findKey(c,u,'pollinations');
   const quote=await imageQuote(fetch,key,b.frame,b.preset);
   if(!rendering)return x.json(res,200,quote);
   if(quote.credits!==b.maxCredits)throw x.err(409,'The price changed. Check the price again before generating.');
   const {bytes,type}=await renderImage(fetch,key,b.prompt,quote,b.referenceImage||null);
   res.statusCode=200;
   res.setHeader('Content-Type',type);
   res.setHeader('Content-Length',String(bytes.length));
   res.setHeader('Cache-Control','private, no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   return res.end(bytes);
  }
  if(!x.providers.includes(b.provider))throw x.err(400,'Choose a supported provider.');
  if(['gemini','freellmapi'].includes(b.provider)&&b.freeConfirmed!==true)throw x.err(400,'Confirm the free-tier settings before generating.');
  if(b.provider==='freellmapi'&&!c.gateway)throw x.err(409,'The public site has no managed FreeLLMAPI gateway yet.');
  const key=await x.findKey(c,u,b.provider);
  return x.json(res,200,{pack:await generate({...b,key},fetch,c)});
 }catch(e){return x.fail(res,e);}
};
