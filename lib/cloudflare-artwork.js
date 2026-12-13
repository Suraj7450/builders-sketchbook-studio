'use strict';
const {err}=require('./platform');
const host='https://api.cloudflare.com/client/v4/accounts/';
const model='@cf/black-forest-labs/flux-2-klein-4b';
const sizes={portrait:[576,1024],landscape:[1024,576],square:[768,768],feed:[768,960]};
const maxReference=2*1024*1024;
const maxResult=4*1024*1024;
const retired=new Set(['cancelled','failed','expired']);
function config(env=process.env){
 const id=env.SKETCHBOOK_CLOUDFLARE_ACCOUNT_ID||'',token=env.SKETCHBOOK_CLOUDFLARE_API_TOKEN||'';
 return /^[a-f0-9]{32}$/i.test(id)&&/^[a-z0-9_-]{20,150}$/i.test(token)?{id,token}:null;
}
function imageType(b){
 if(b.length>=12&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if(b.length>=12&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';
 if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp';
 return null;
}
function formFor({prompt,frame,referenceImage}){
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>1400||!Object.hasOwn(sizes,frame))
  throw err(400,'Enter a valid artwork prompt and format.');
 const [w,h]=sizes[frame],form=new FormData();
 form.set('prompt',prompt.trim()+'\nOriginal unofficial fan concept. No official logos or copied game art.');
 form.set('width',String(w));form.set('height',String(h));
 if(referenceImage!=null){
  const m=typeof referenceImage==='string'&&/^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(referenceImage);
  if(!m||m[3].length>Math.ceil(maxReference/3)*4)throw err(400,'Use a PNG, JPG, or WebP reference under 2 MB.');
  const bytes=Buffer.from(m[3],'base64');
  if(bytes.length>maxReference||imageType(bytes)!==m[1])throw err(400,'Use a valid PNG, JPG, or WebP reference under 2 MB.');
  form.set('input_image_0',new Blob([bytes],{type:m[1]}),'reference.'+m[2]);
 }
 return form;
}
async function readJSON(r,limit){
 if(!r.body||Number(r.headers.get('content-length'))>limit)throw Error('response size');
 const reader=r.body.getReader(),chunks=[];let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;
  if(size>limit){await reader.cancel();throw Error('response size');}
  chunks.push(Buffer.from(value));
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
const headers=c=>({Authorization:'Bearer '+c.token,Accept:'application/json'});
async function checkFree(fetcher,c){
 let data;
 try{
  const r=await fetcher(host+c.id+'/subscriptions',{headers:headers(c),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('subscription unavailable');
  data=await readJSON(r,262144);
 }catch{throw err(503,'Could not verify the Cloudflare Free plan. No generation was sent.');}
 if(data?.success!==true||!Array.isArray(data.result)||Number(data.result_info?.total_count||0)>data.result.length)
  throw err(503,'Could not verify the Cloudflare Free plan. No generation was sent.');
 for(const s of data.result){
  if(retired.has(String(s?.state).toLowerCase()))continue;
  const identity=[s?.rate_plan?.id,s?.rate_plan?.public_name].filter(Boolean).join(' ');
  if(!s||s.price!==0||s.rate_plan?.is_contract===true||/paid|enterprise|contract|unbound|trial|gateway/i.test(identity)||
     (/(workers|neurons)/i.test(identity)&&!/\bfree\b/i.test(identity)))
   throw err(409,'Cloudflare must be on a dedicated Free account. No generation was sent.');
 }
}
async function render(fetcher,c,form){
 let r;
 try{r=await fetcher(host+c.id+'/ai/run/'+model,{method:'POST',body:form,headers:headers(c),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});}
 catch{throw err(502,'Cloudflare timed out or disconnected. No retry was sent.');}
 if(r.status===402||r.status===429)throw err(429,'Cloudflare’s free quota or rate limit was reached. No paid fallback was used.');
 if(r.status===401||r.status===403)throw err(503,'Cloudflare rejected the Free account or API token.');
 if(!r.ok)throw err(r.status===400?400:502,'Cloudflare could not render this artwork. No retry was sent.');
 try{
  const payload=await readJSON(r,Math.ceil(maxResult/3)*4+16384);
  const value=payload?.result?.image;
  if(payload.success!==true||typeof value!=='string'||value.length>Math.ceil(maxResult/3)*4||!(/^[A-Za-z0-9+/]+={0,2}$/.test(value)))throw Error('missing image');
  const bytes=Buffer.from(value,'base64'),type=imageType(bytes);
  if(!type||bytes.length>maxResult)throw Error('invalid image');
  return {bytes,type};
 }catch{throw err(502,'Cloudflare did not return a supported image. No retry was sent.');}
}
module.exports={config,formFor,checkFree,render};
