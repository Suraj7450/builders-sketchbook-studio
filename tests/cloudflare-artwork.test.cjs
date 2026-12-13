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
