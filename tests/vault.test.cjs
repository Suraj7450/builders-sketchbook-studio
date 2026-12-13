const {test}=require('node:test');
const assert=require('node:assert/strict');
const accountApi=require('../api/account');
const keysApi=require('../api/keys');
const conceptApi=require('../api/concept');
const platform=require('../lib/platform');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const origin='https://sketchbook-public-test.vercel.app';
const key='sk-or-test-only-0123456789abcdef';
const tokenA='faketokenalpha0123456789.with.parts', tokenB='faketokenbeta0123456789.with.parts';
Object.assign(process.env,{
 SKETCHBOOK_PUBLIC_ORIGIN:origin,SKETCHBOOK_SUPABASE_URL:'https://example.supabase.co',
 SKETCHBOOK_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',
 SKETCHBOOK_VAULT_KEY_BASE64:Buffer.alloc(32,101).toString('base64')
});
async function invoke(api,{method='GET',token,body,url='/',headers,extraCookies=''}={}){
 const request={method,url,body,headers:{origin,'content-type':'application/json',cookie:token?('__Host-sk_session='+token+extraCookies):extraCookies,...headers}};
 const out={headers:{}};
 const response={setHeader(k,v){out.headers[k]=v;},end(s){out.code=this.statusCode;if(s)out.body=JSON.parse(s);}};
 await api(request,response);return out;
}
const r=(body,status=200)=>new Response(status===204?null:JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
test('vault encryption is randomized and bound to account and provider',()=>{
 const c=platform.config();
 const encrypted=platform.encrypt(c,A,'openrouter',key);
 assert(!encrypted.includes(key));
 assert.notEqual(encrypted,platform.encrypt(c,A,'openrouter',key));
 assert.equal(platform.decrypt(c,A,'openrouter',encrypted),key);
 assert.throws(()=>platform.decrypt(c,B,'openrouter',encrypted),/save this provider key again/);
 assert.throws(()=>platform.decrypt(c,A,'pollinations',encrypted),/save this provider key again/);
});
test('account, vault, and generation enforce verified ownership and never return keys',async()=>{
 const prior=globalThis.fetch, vault=new Map(), seen=[];let missingExtras=false;
 globalThis.fetch=async(url,opts)=>{
  const path=new URL(url);seen.push([url,opts]);
  if(path.pathname==='/auth/v1/user'){
   const auth=opts.headers.Authorization;
   if(auth==='Bearer '+tokenA)return r({id:A,user_metadata:{user_name:'alpha'}});
   if(auth==='Bearer '+tokenB)return r({id:B,user_metadata:{user_name:'beta'}});
   return r({},401);
  }
  if(path.pathname==='/rest/v1/sketchbook_provider_keys'){
   assert.equal(opts.headers.apikey,'sb_publishable_test');
   assert(opts.headers.Authorization==='Bearer '+tokenA||opts.headers.Authorization==='Bearer '+tokenB);
   if(opts.method==='POST'){
    const row=JSON.parse(opts.body);vault.set(row.user_id+'/'+row.provider,row);return r(null,201);
   }
   const id=path.searchParams.get('user_id').slice(3);
   const p=path.searchParams.get('provider')?.slice(3);
   if(opts.method==='DELETE'){vault.delete(id+'/'+p);return r(null,204);}
   return r([...vault.values()].filter(z=>z.user_id===id&&(!p||z.provider===p)).map(z=>Object.fromEntries(path.searchParams.get('select').split(',').map(k=>[k,z[k]]))));
  }
  if(url==='https://openrouter.ai/api/v1/models')return r({data:[{id:'openrouter/free',pricing:{prompt:'0',completion:'0'}}]});
  if(url==='https://openrouter.ai/api/v1/chat/completions'){
   assert.equal(opts.headers.Authorization,'Bearer '+key);
   assert(!opts.body.includes(key));
   const fields=['name','mechanic','tradeoff','visual','script','storyboard','imagePrompt','youtube','instagram','whatsapp'];
   return r({choices:[{message:{content:JSON.stringify({category:'Troop',theme:'Moonvale',...Object.fromEntries((missingExtras?fields.slice(0,3):fields).map(z=>[z,'Original '+z]))})}}]});
  }
  throw new Error('Unexpected fetch: '+url);
 };
 try{
  assert.equal((await invoke(conceptApi,{method:'POST',body:{provider:'openrouter'}})).code,401);
  assert.equal(seen.length,0);
  assert.equal((await invoke(keysApi,{method:'POST',token:tokenA,headers:{origin:'https://other.example'},body:{provider:'openrouter',key}})).code,403);
  assert.equal(seen.length,0);
  assert.equal((await invoke(keysApi,{method:'POST',token:tokenA,body:{provider:'openrouter',key,user_id:B}})).code,200);
  assert(vault.has(A+'/openrouter'));assert(!vault.has(B+'/openrouter'));assert(!JSON.stringify(vault.get(A+'/openrouter')).includes(key));
  const statusA=await invoke(accountApi,{token:tokenA});
  assert.deepEqual(statusA.body.keys.map(z=>z.provider),['openrouter']);assert(!JSON.stringify(statusA.body).includes('sealed_key'));
  assert.deepEqual((await invoke(accountApi,{token:tokenB})).body.keys,[]);
  assert.equal((await invoke(conceptApi,{method:'POST',token:tokenB,body:{provider:'openrouter',user_id:A,key}})).code,400);
  assert.equal((await invoke(conceptApi,{method:'POST',token:tokenA,body:{provider:'openrouter',key:'ignored'}})).code,200);
  missingExtras=true;
  const partial=await invoke(conceptApi,{method:'POST',token:tokenA,body:{provider:'openrouter'}});
  assert.equal(partial.code,200);assert.equal(partial.body.pack.partial,true);
  assert.deepEqual(partial.body.pack.sections.map(row=>row[0]),['Concept']);
  assert.equal(seen.filter(([url])=>url.endsWith('/chat/completions')).length,2);
  assert.equal(seen.some(([url])=>url.includes('sketchbook_take_generation')),false);
  assert.equal((await invoke(keysApi,{method:'DELETE',token:tokenB,body:{provider:'openrouter',user_id:A}})).code,200);assert(vault.has(A+'/openrouter'));
  assert.equal((await invoke(keysApi,{method:'DELETE',token:tokenA,body:{provider:'openrouter'}})).code,200);assert(!vault.has(A+'/openrouter'));
 }finally{globalThis.fetch=prior;}
});
test('OAuth uses a temporary secure PKCE cookie and refuses missing verifier',async()=>{
 const login=await invoke(accountApi,{url:'/api/account?op=login'});
 assert.equal(login.code,303);
 const u=new URL(login.headers.Location);
 assert.equal(u.origin,'https://example.supabase.co');
 assert.equal(u.searchParams.get('code_challenge_method'),'s256');
 assert.match(login.headers['Set-Cookie'],/^__Host-sk_verifier=.+HttpOnly; Secure; SameSite=Lax/);
 const noVerifier=await invoke(accountApi,{url:'/api/account?op=callback&code=never_token_without_verifier'});
 assert.equal(noVerifier.headers.Location,'/?signin=failed#settings');
});
test('Google sign-in is opt-in and rejects unlisted providers',async()=>{
 const prior=globalThis.fetch;let enabled=false;
 globalThis.fetch=async(url)=>{
  assert.equal(url,'https://example.supabase.co/auth/v1/settings');
  return r({external:{github:true,google:enabled}});
 };
 try{
  assert.equal((await invoke(accountApi,{url:'/api/account'})).body.googleSignIn,false);
  assert.equal((await invoke(accountApi,{url:'/api/account?op=login&provider=google'})).headers.Location,'/?signin=unavailable#settings');
  assert.equal((await invoke(accountApi,{url:'/api/account?op=login&provider=facebook'})).code,400);
  enabled=true;
  assert.equal((await invoke(accountApi,{url:'/api/account'})).body.googleSignIn,true);
  const out=await invoke(accountApi,{url:'/api/account?op=login&provider=google'});
  const u=new URL(out.headers.Location);
  assert.equal(u.searchParams.get('provider'),'google');
  assert.equal(u.searchParams.get('redirect_to'),origin+'/api/account?op=callback');
  assert.match(out.headers['Set-Cookie'],/^__Host-sk_verifier=.+HttpOnly; Secure; SameSite=Lax/);
 }finally{globalThis.fetch=prior;}
});

test('FreeLLMAPI recovers wrapped, multiline and interrupted packs without retrying',async()=>{
 const {generateLocalPack}=await import('../public/local-gateway.mjs');
 const chain='auto:sketchbook-free', secret='freellmapi-example123456';
 async function run(content){
  let calls=0;
  const pack=await generateLocalPack('http://localhost:31415',secret,{chain,freeConfirmed:true},async url=>{
   calls++;
   return Response.json(url.endsWith('/models')?{data:[{id:chain}]}:{choices:[{message:{content}}]});
  });
  assert.equal(calls,2);
  return pack;
 }
 const core={name:'Runner',mechanic:'Boost',tradeoff:'Short',category:'troop',theme:'moonvale'}; const prefix=JSON.stringify(core).slice(0,-1);
 const pack=await run([{text:'<think>reason</think> Here:\n'+prefix+',"script":"one\ntwo",} Done'}]);
 assert.equal(pack.sections[1][1],'one\ntwo');
 assert.equal((await run(prefix+',"script":"cut')).partial,true);
 assert.equal((await run({...core,script:['a','b']})).sections[1][1],'a\nb');
 await assert.rejects(run('unrelated text'),/no usable concept/);
 await assert.rejects(run({...core,visual:secret}),/usable concept/);
});

