'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const cf=require('../lib/cloudflare-artwork');
const id='a'.repeat(32),token='placeholder-token-for-tests-only';
const account={id,token};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8gAAAABJRU5ErkJggg==';
const request={prompt:'An original stone tower',frame:'feed'};
test('Cloudflare requires dedicated, valid server settings',()=>{
 assert.equal(cf.config({}),null);
 assert.equal(cf.config({SKETCHBOOK_CLOUDFLARE_ACCOUNT_ID:id+'/',SKETCHBOOK_CLOUDFLARE_API_TOKEN:token}),null);
 assert.deepEqual(cf.config({SKETCHBOOK_CLOUDFLARE_ACCOUNT_ID:id,SKETCHBOOK_CLOUDFLARE_API_TOKEN:token}),account);
});
test('Prompt-only and reference forms respect model fields, dimensions, and image signature',async()=>{
 const plain=cf.formFor(request);
 assert.equal(plain.get('width'),'768');assert.equal(plain.get('height'),'960');assert.equal(plain.get('input_image_0'),null);
 const ref=cf.formFor({...request,referenceImage:'data:image/png;base64,'+png});
 assert.equal(Buffer.from(await ref.get('input_image_0').arrayBuffer()).toString('base64'),png);
 assert.throws(()=>cf.formFor({...request,referenceImage:'https://example.com/remote.png'}),e=>e.status===400);
 assert.throws(()=>cf.formFor({...request,referenceImage:'data:image/jpeg;base64,'+png}),e=>e.status===400);
 assert.throws(()=>cf.formFor({...request,frame:'constructor'}),e=>e.status===400);
});
test('Subscription check denies paid, unknown, or unavailable plans before any render',async()=>{
 const mock=result=>async(url,opts)=>{
  assert.match(url,/\/subscriptions$/);assert.equal(opts.headers.Authorization,'Bearer '+token);
  return Response.json({success:true,result});
 };
 await cf.checkFree(mock([{price:0,rate_plan:{public_name:'Workers Free'}}]),account);
 for(const row of [{price:5,rate_plan:{public_name:'Workers Paid'}},{price:0,rate_plan:{public_name:'Workers Unbound'}},{state:'Pending'}])
  await assert.rejects(cf.checkFree(mock([row]),account),e=>e.status===409);
 await assert.rejects(cf.checkFree(async()=>Response.json({}, {status:403}),account),e=>e.status===503);
 await assert.rejects(cf.checkFree(async()=>Response.json({success:true,result:[],result_info:{total_count:1}}),account),e=>e.status===503);
});
test('Cloudflare uses only the fixed model, decodes the returned image, and never retries',async()=>{
 const {bytes,type}=await cf.render(async(url,opts)=>{
  assert.match(url,/\/ai\/run\/@cf\/black-forest-labs\/flux-2-klein-4b$/);
  assert.equal(opts.method,'POST');assert.equal(opts.redirect,'error');assert.equal(opts.body.get('width'),'768');
  return Response.json({success:true,result:{image:png}});
 },account,cf.formFor(request));
 assert.equal(type,'image/png');assert.equal(bytes.toString('base64'),png);
 let sends=0;
 await assert.rejects(cf.render(async()=>{sends++;return Response.json({}, {status:429});},account,cf.formFor(request)),e=>e.status===429);
 assert.equal(sends,1);
});

test('Cloudflare route does not use an app daily counter and still enforces provider limits',async(t)=>{
 const origin='http://localhost:3000';
 const settings={
  SKETCHBOOK_PUBLIC_ORIGIN:origin,SKETCHBOOK_SUPABASE_URL:'https://example.supabase.co',
  SKETCHBOOK_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',
  SKETCHBOOK_VAULT_KEY_BASE64:Buffer.alloc(32,101).toString('base64'),
  SKETCHBOOK_CLOUDFLARE_ACCOUNT_ID:id,SKETCHBOOK_CLOUDFLARE_API_TOKEN:token,
 };
 for(const [key,value] of Object.entries(settings)){
  const before=process.env[key];
  process.env[key]=value;
  t.after(()=>{if(before===undefined)delete process.env[key];else process.env[key]=before;});
 }
 const api=require('../api/concept');
 const calls=[];
 let blocked=false;
 t.mock.method(globalThis,'fetch',async(url)=>{
  const endpoint=new URL(url).pathname;
  calls.push(endpoint);
  if(endpoint==='/auth/v1/user')return Response.json({id:'00000000-0000-4000-8000-000000000001'});
  if(endpoint.endsWith('/subscriptions'))return Response.json({success:true,result:[{price:0,rate_plan:{public_name:'Workers Free'}}]});
  if(endpoint.endsWith('/ai/run/@cf/black-forest-labs/flux-2-klein-4b'))return blocked
    ? Response.json({}, {status:429})
    : Response.json({success:true,result:{image:png}});
  assert.fail('Unexpected upstream call');
 });
 const invoke=async(cookie)=>{
  const out={setHeader(){},end(body){this.body=body;}};
  await api({method:'POST',headers:{origin,cookie,'content-type':'application/json'},
   body:{operation:'cloudflare-generate',...request}},out);
  return out;
 };
 const cookie='sk_session=local-test-session-not-a-real-token';
 assert.equal((await invoke('')).statusCode,401);
 assert.equal(calls.length,0);
 for(let i=0;i<2;i++){
  const render=await invoke(cookie);
  assert.equal(render.statusCode,200);
  assert.equal(render.body.toString('base64'),png);
 }
 blocked=true;
 const unavailable=await invoke(cookie);
 assert.equal(unavailable.statusCode,429);
 assert.match(JSON.parse(unavailable.body).error,/free quota or rate limit/);
 assert.equal(calls.length,9);
 assert.equal(calls.some(path=>path.includes('/rpc/')),false);
});
