'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {imageCatalog,imageQuote,renderImage}=require('../lib/concept-provider');
const model='black-forest-labs/flux.1-schnell',key='sk_fixture_image_key_notreal';
const eligible={name:model,category:'image',paid_only:false,community:false,flat_rate:true,pricing:{currency:'pollen',completionImageTokens:'0.002'},supported_endpoints:['/image/{prompt}']};
const meta={valid:true,type:'secret',questPollenOnly:true,pollenBudget:.1};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXQAAAAASUVORK5CYII=','base64');
const fixture=(o={})=>{
 const paths=[], calls=[];
 const fetcher=async(link,opts)=>{
  calls.push([link,opts]);const u=new URL(link);paths.push(u.pathname);assert.equal(u.origin,'https://gen.pollinations.ai');
  if(u.pathname==='/account/key')return Response.json(o.meta??meta);
  if(u.pathname==='/image/models'){assert.equal(opts.headers,undefined);return Response.json([o.model??eligible]);}
  if(u.pathname==='/account/balance')return Response.json({balance:o.balance??0.03});
  assert.ok(u.pathname.startsWith('/image/'));assert.equal(u.searchParams.get('model'),o.model?.name??model);assert.equal(u.searchParams.get('width'),o.width??'576');assert.equal(u.searchParams.get('height'),o.height??'1024');
  assert.equal(opts?.headers.Authorization,'Bearer '+key);assert.ok(!link.includes(key));assert.equal(opts.redirect,'error');
  return new Response(o.bytes??png,{headers:{'Content-Type':o.mime??'image/png'},status:o.status??200});
 };
 return {paths,calls,fetcher};
};
test('quote is read-only; single exact model and fresh seeds for two images',async()=>{
 const {paths,calls,fetcher}=fixture();const q=await imageQuote(fetcher,key);
 assert.deepEqual(q,{model:'FLUX Schnell',preset:'draft',credits:.002,width:576,height:1024});
 assert.deepEqual(paths,['/account/key','/image/models','/account/balance']);
 const a=await renderImage(fetcher,key,'Air Lantern',q),b=await renderImage(fetcher,key,'Air Lantern',q);
 assert.equal(a.type,'image/png');assert.deepEqual(a.bytes,png);assert.deepEqual(b.bytes,png);
 assert.notEqual(new URL(calls[3][0]).searchParams.get('seed'),new URL(calls[4][0]).searchParams.get('seed'));
 assert.equal(paths.length,5);
});
test('reject paid keys, unverified cost, and exhausted budgets without generation',async()=>{
 for(const f of [fixture({meta:{...meta,questPollenOnly:false}}),fixture({model:{...eligible,paid_only:true}}),fixture({model:{...eligible,pricing:{currency:'pollen',completionImageTokens:'0.01'}}}),fixture({model:{...eligible,pricing:{...eligible.pricing,promptTextTokens:'0.01'}}}),fixture({balance:0})]){
  await assert.rejects(imageQuote(f.fetcher,key));
  assert.ok(f.paths.every(p=>!p.startsWith('/image/Air')));
 }
});
test('provider failures are not retried and non-image bodies cannot be returned',async()=>{
 for(const f of [fixture({status:402}),fixture({status:429}),fixture({bytes:'<html>invalid</html>'}),fixture({mime:'image/svg+xml'}),fixture({bytes:Buffer.alloc(3*1024*1024+1)})]){
  await assert.rejects(renderImage(f.fetcher,key,'Air Lantern',{width:576,height:1024}));
  assert.equal(f.paths.length,1);
 }
});

test('artwork UI keeps both generated versions across refresh and isolates accounts',async()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const source=fs.readFileSync(require('node:path').join(__dirname,'../public/media-artwork.mjs'),'utf8');
 const labels=new Map(),rows=new Map(),values=new Map(),emails=['owner-a','owner-b'];
 function element(){return {value:'',textContent:'',hidden:true,children:[],setAttribute(){},removeAttribute(){},addEventListener(){},
  replaceChildren(...xs){this.children=xs;},append(x){this.children.push(x);}};}
 function makeBrowser(user,url,{priceChanges=false}={}){
  const dom=new Map(),client=[];
  const doc={getElementById(id){if(!dom.has(id))dom.set(id,element());return dom.get(id);},createElement:element};
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const db={transaction:()=>({objectStore(){const tx=this;return {index(){return {getAll(scope){const req={};queueMicrotask(()=>{req.result=[...rows.values()].filter(x=>x.scope===scope);req.onsuccess();});return req;}};},add(v){rows.set(v.id,v);queueMicrotask(()=>tx.oncomplete());}};}})};
  const ctx=vm.createContext({URL,URLSearchParams,Blob,crypto:require('node:crypto').webcrypto,document:doc,
   localStorage:storage,location:{href:url,search:new URL(url).search},history:{replaceState(){}},window:{dispatchEvent(e){labels.set(user,e.detail.name);}},CustomEvent:class{constructor(_,o){this.detail=o.detail;}},
   indexedDB:{open(){const r={};queueMicrotask(()=>{r.result=db;r.onsuccess();});return r;}},
   FileReader:class{readAsDataURL(){queueMicrotask(()=>{this.result='data:image/png;base64,'+png.toString('base64');this.onload();});}},
   createImageBitmap:async()=>({width:576,height:1024,close(){}}),
   fetch:async(_,o)=>{
    if(!o.body)return Response.json({signedIn:true,user:{id:user},keys:[{provider:'pollinations'}]});
    const body=JSON.parse(o.body);client.push(body);
    if(body.operation==='image-models')return Response.json({models:[
     {id:model,preset:'draft',name:'FLUX Schnell',credits:priceChanges&&client.length>1?.003:.002,enabled:true},
     {id:'tongyi-mai/z-image-turbo',preset:'z-image',name:'Z-Image Turbo',credits:.004,enabled:true},
     {id:'openmoss/moss-image',preset:null,name:'MOSS Image',credits:.004,enabled:false,reason:'Renderer not verified in Sketchbook'},
    ],maxCredits:.005});
    if(priceChanges&&body.operation==='image-generate'&&body.maxCredits===.002)return Response.json({error:'The price changed.'},{status:409});
    return new Response(png,{headers:{'Content-Type':'image/png'}});
   }});
  vm.runInContext(source,ctx);
  return {get:id=>doc.getElementById(id),client};
 }
 const flush=()=>new Promise(setImmediate);
 const a=makeBrowser(emails[0],'https://example.test/media.html?concept=air-lantern');
 await flush();assert.equal(labels.get(emails[0]),'Air Lantern');assert.match(a.get('artwork-prompt').value,/amber lantern/i);
 const opts=a.get('artwork-model').children.flatMap(group=>group.children);
 assert.deepEqual(opts.map(x=>[x.value,x.disabled]),[['draft',false],['z-image',false],['',true]]);
 assert.match(a.get('artwork-model-note').textContent,/3 Quest-eligible models listed/);
 assert.match(opts[0].textContent,/0.002 Quest Pollen \/ image/);
 assert.equal(a.get('artwork-generate').disabled,false);
 const toggle=a.get('artwork-enhance'),brief=a.get('artwork-prompt').value;
 const basic=a.get('artwork-prompt-preview').textContent;
 toggle.onclick();
 const polished=a.get('artwork-prompt-preview').textContent;
 assert.equal(a.get('artwork-instructions').open,true);
 assert.equal(a.get('artwork-prompt').value,brief);
 assert.match(polished,/make the working part visibly distinct/);
 assert.deepEqual(a.client.map(x=>x.operation),['image-models']);
 toggle.onclick();assert.equal(a.get('artwork-prompt-preview').textContent,basic);
 toggle.onclick();
 await a.get('artwork-generate').onclick();
 assert.equal(a.client.at(-1).prompt,polished);
 a.get('artwork-model').value='z-image';a.get('artwork-model').onchange();
 await a.get('artwork-generate').onclick();await flush();
 assert.deepEqual(a.client.map(x=>x.operation),['image-models','image-generate','image-generate']);
 assert.deepEqual(a.client.slice(1).map(x=>[x.preset,x.maxCredits]),[['draft',.002],['z-image',.004]]);
 assert.deepEqual(a.get('artwork-versions').children.map(b=>b.textContent),['Version 1','Version 2']);
 const reopen=makeBrowser(emails[0],'https://example.test/media.html?concept=air-lantern');await flush();
 assert.equal(reopen.get('artwork-versions').children.length,2);
 assert.match(reopen.get('artwork-prompt-preview').textContent,/Production polish/);
 assert.equal(reopen.get('artwork-preview').hidden,false);
 reopen.get('artwork-versions').children[0].onclick();assert.match(reopen.get('artwork-status').textContent,/Version 1 selected/);
 const b=makeBrowser(emails[1],'https://example.test/media.html?concept=air-lantern');await flush();
 assert.equal(b.get('artwork-versions').children.length,0);
 assert.doesNotMatch(b.get('artwork-prompt-preview').textContent,/Production polish/);
 const empty=makeBrowser('owner-d','https://example.test/media.html');await flush();
 assert.equal(empty.get('artwork-enhance').disabled,true);
 const changed=makeBrowser('owner-c','https://example.test/media.html?concept=air-lantern',{priceChanges:true});
 await flush();await changed.get('artwork-generate').onclick();
 assert.deepEqual(changed.client.map(x=>x.operation),['image-models','image-generate','image-models']);
 assert.match(changed.get('artwork-status').textContent,/Nothing was charged/);
 await changed.get('artwork-generate').onclick();assert.equal(changed.client.at(-1).maxCredits,.003);

});

test('four-angle sheet gets only the allowlisted landscape resolution',async()=>{
 const f=fixture();
 const q=await imageQuote(f.fetcher,key,'landscape');
 assert.equal(q.width,1024);assert.equal(q.height,576);
 await assert.rejects(imageQuote(f.fetcher,key,'freeform'),/supported artwork format/);
});

test('detailed artwork uses the exact quoted Klein model and 1536px turnarounds',async()=>{
 const klein='black-forest-labs/flux.2-klein-4b';
 const f=fixture({model:{...eligible,name:klein,pricing:{currency:'pollen',completionImageTokens:'0.005'}},width:'1536',height:'864'});
 const q=await imageQuote(f.fetcher,key,'landscape','detail');
 assert.deepEqual(q,{model:'FLUX.2 Klein 4B',preset:'detail',credits:.005,width:1536,height:864});
 await renderImage(f.fetcher,key,'Air Lantern',q);
 assert.equal(f.paths.length,4);
 await assert.rejects(imageQuote(f.fetcher,key,'portrait','arbitrary-model'),/supported image model/);
 assert.equal(f.paths.length,4);
});

test('transparent PNG matte clears the exterior and preserves grass and interior colors',()=>{
 const source=require('node:fs').readFileSync('public/media-artwork.mjs','utf8');
 const segment=source.slice(source.indexOf('function stripMatte('),source.indexOf('async function transparentPng('));
 const remove=require('node:vm').runInNewContext(segment+';stripMatte');
 const w=7,h=7,out=[255,0,255,255],grass=[14,110,24,255],rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)rgba.set(x>0&&x<6&&y>0&&y<6?grass:out,4*(y*w+x));
 rgba.set(out,4*(3*w+3));
 assert.equal(remove(rgba,w,h),true);
 assert.deepEqual([...rgba.slice(0,4)],[0,0,0,0]);
 assert.deepEqual([...rgba.slice(4*(5*w+3),4*(5*w+4))],grass);
 assert.deepEqual([...rgba.slice(4*(3*w+3),4*(3*w+4))],out);
 const nonKeyed=new Uint8ClampedArray(w*h*4).fill(255);
 assert.equal(remove(nonKeyed,w,h),false);
 assert.equal(nonKeyed[3],255);
});

test('catalog lists every usable text-to-image discovery row on Quest, with exact enablement and no key',async()=>{
 const source={...eligible,input_modalities:['text'],output_modalities:['image']};
 const row=(extra)=>({...source,...extra});
 const calls=[];
 const out=await imageCatalog(async (url,opts)=>{
  calls.push(url);assert.equal(opts.headers,undefined);
  return Response.json([
   source,
   row({name:'tongyi-mai/z-image-turbo',pricing:{currency:'pollen',completionImageTokens:'0.004'}}),
   row({name:'test/over-cap',pricing:{currency:'pollen',completionImageTokens:'0.02'}}),
   row({name:'test/unknown'}),
   row({name:'test/token-price',flat_rate:false}),
   row({name:'community/test/model',community:true}),
   row({name:'test/paid',paid_only:true}),
   row({name:'test/edit-only',input_modalities:['image']}),
   row({name:'test/annotation',output_modalities:['text']}),
   row({name:'test/unsupported',supported_endpoints:['/v1/images/edits']}),
  ]);
 });
 assert.deepEqual(calls,['https://gen.pollinations.ai/image/models']);
 assert.equal(out.models.length,6);
 assert.deepEqual(out.models.filter(x=>x.enabled).map(x=>x.preset),['draft','z-image']);
 const byId=id=>out.models.find(m=>m.id===id);
 assert.match(byId('test/over-cap').reason,/Above/);
 assert.match(byId('test/token-price').reason,/Variable/);
 assert.match(byId('test/unknown').reason,/not verified/);
 assert.match(byId('community/test/model').reason,/Community/);
});

test('Z-Image Turbo is quoted and dispatched at the checked flat rate and selected dimensions',async()=>{
 const z='tongyi-mai/z-image-turbo';
 const f=fixture({model:{...eligible,name:z,pricing:{currency:'pollen',completionImageTokens:'0.004'}},width:'864',height:'1536'});
 const q=await imageQuote(f.fetcher,key,'portrait','z-image');
 assert.deepEqual(q,{model:'Z-Image Turbo',preset:'z-image',credits:.004,width:864,height:1536});
 await renderImage(f.fetcher,key,'Air Lantern',q);
 assert.equal(f.paths.length,4);
});

test('concept-first render instructions retain identifying features, category and playable cue',()=>{
 const source=require('node:fs').readFileSync('public/media-artwork.mjs','utf8');
 const vm=require('node:vm');
 const compose=vm.runInNewContext(source.slice(source.indexOf('function promptPart('),source.indexOf('function renderPrompt('))+';gamePrompt');
 const lantern={id:'air-lantern',name:'Air Lantern',category:'Merged defense',mechanic:'A Balloon passing nearby lights its wick.'};
 const brief='Amber lantern in a timber A-frame with maroon pods and four ochre fabric sails on a grass tile.';
 const asset=compose(brief,lantern,'launch','village',true);
 assert.ok(asset.startsWith('Design Air Lantern, one original merged defense. Preserve this design: Amber lantern'));
 assert.match(asset,/maroon pods and four ochre fabric sails/);
 assert.match(asset,/Gameplay cue, not a scene: A Balloon passing nearby/);
 assert.match(asset,/all four corners fit/i);assert.match(asset,/35°/);assert.match(asset,/#FF00FF/);
 const long=compose('Broad brass frame and a welded stone plinth. '.repeat(24),{...lantern,name:'A'.repeat(90),mechanic:'A long mechanic description. '.repeat(18)},'turnaround','rear',true);
 assert.ok(long.length<=1400);assert.match(long,/2×2 production sheet/);assert.match(long,/#FF00FF/);
 const troop=compose('A cloth courier with a copper bell',{name:'Bell Runner',category:'Troop',mechanic:'Rallies an ally.'},'launch','front',false);
 assert.match(troop,/one original troop/);assert.match(troop,/head to toes/);assert.match(troop,/Front orthographic/);assert.match(troop,/warm ivory/);assert.doesNotMatch(troop,/stone rim/);
 const spell=compose('Corked crystal vessel',{name:'Sleep Spell',category:'Spell'},'launch','village',false);
 assert.match(spell,/single object at inventory scale/);
});


test('enhancement is optional, keeps long briefs intact relative to base and preserves the required layout and background',()=>{
 const source=require('node:fs').readFileSync('public/media-artwork.mjs','utf8');
 const compose=require('node:vm').runInNewContext(source.slice(source.indexOf('function promptPart('),source.indexOf('function renderPrompt('))+';gamePrompt');
 for(const [category,pattern] of [['Troop',/Separate limbs/],['Spell',/dominant shape/],['Building',/roof, body and footprint/]]){
  const entry={name:'Custom concept',category,mechanic:'Triggers after a short delay.'};
  const p=compose('Painted oak, violet cloth and copper',entry,'turnaround','rear',true,true);
  assert.match(p,pattern);
  assert.match(p,/Painted oak, violet cloth and copper/);
  assert.match(p,/four angles aligned to one baseline/);
  assert.match(p,/#FF00FF/);
  const long='Painted oak, violet cloth and copper. '.repeat(50);
  const enhanced=compose(long,entry,'turnaround','rear',true,true);
  const base=compose(long,entry,'turnaround','rear',true);
  assert.ok(enhanced.length<=1400);
  assert.equal(enhanced.replace(/Production polish: .*?(?=No lettering)/,''),base);
 }
});
