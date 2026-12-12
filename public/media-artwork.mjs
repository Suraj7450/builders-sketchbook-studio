const $=id=>document.getElementById(id);
const sample={id:'air-lantern',name:'Air Lantern',category:'Merged defense',theme:'Emberworks',mechanic:'A lone Balloon entering its range lights the fuse. A short delay gives attackers a chance to move away.',tradeoff:'Bait it with a single Balloon; avoid bunching air troops inside its radius.',prompt:'One glowing amber lantern beneath a timber windmill A-frame, with twin rounded maroon pods, four ochre fabric sails, wrought-iron chains, brass bolts, climbing ivy, and one complete square grassy stone foundation.'};
const ids={prompt:$('artwork-prompt'),quote:$('artwork-quote'),generate:$('artwork-generate'),status:$('artwork-status'),price:$('artwork-price'),image:$('artwork-image')};
const formats={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
let owner='',haveKey=false,active='',subject='',category='',versions=[],selected=null,quote=null,busy=false,storageOK=false,loading=false,viewToken=0,dbPromise;
const scope=()=>owner+':'+active;
const storeKey=key=>'sketchbook-public-'+owner+':'+key;
const message=text=>{ids.status.textContent=text;};
const artworkType=$('artwork-format'),artworkView=$('artwork-view'),modelControl=$('artwork-model'),background=$('artwork-bg');
const modelNames=new Map([['detail','FLUX.2 Klein 4B'],['draft','FLUX Schnell']]);
const modelNote=$('artwork-model-note');
const preset=()=>modelControl?.value||'draft';
const dimensions=()=>artworkType.value==='turnaround'?'landscape':'portrait';
function gamePrompt(brief,kind,style,angle,transparent=false){
 const name=String(kind||'').toLowerCase();
 const structure=/building|defen[sc]e|decoration|structure/.test(name)||(!name&&/\b(building|tower|defen[sc]e|hut|trap)\b/i.test(brief));
 const presentation=structure?'Show the whole building and all four edges of its square grass-and-earth footprint, with stone footing and contact shadows.':'Show one complete asset. For a character include head, hands, equipment and feet, fully visible, with clear space around the silhouette.';
 const view={village:'Elevated three-quarter orthographic village camera at 35 degrees.',front:'Level front orthographic camera.',side:'Level right-side orthographic camera.',rear:'Level rear orthographic camera.'}[angle]||'Elevated three-quarter orthographic village camera.';
 const rule=style==='turnaround'?'Landscape 2×2 game production turnaround: village view, front, right side, rear. Use the exact same design, proportions, colors, gear and footprint across all views. Whole asset in every cell at the same scale. '+(transparent?'Even blank gutters, no dividers or text.':'Clean dividers, no text.'):view+' One centered asset with generous margins. No other troops, structures, scenery, captions, borders or UI.';
 const matte=transparent?'Place the complete asset on one flat, solid pure chroma magenta (#FF00FF) background for extraction. The empty background is uniformly magenta to every frame edge and between views. No gradient, horizon, cast shadow on the backdrop, or magenta on the subject. Keep contact shadows on the grass tile itself. ':'Opaque neutral studio background. ';
 return (matte+'Original stylized 3D village strategy game art. Chunky sculpted shapes, beveled edges, hand-painted materials, warm upper-left daylight, soft cool fill, ambient occlusion and restrained colors. '+presentation+' '+rule+' Design brief: '+brief.trim().slice(0,520)+' Treat other actors or events in the brief as context only; show the main asset by itself.').slice(0,1400);
}
for(const control of [artworkType,artworkView,modelControl].filter(Boolean))control.onchange=()=>{
 if(control!==artworkView){quote=null;ids.price.textContent='';if(owner&&haveKey)message('Check the credit cost for your selection.');}
 sync();
};

function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
function sync(){
 ids.quote.disabled=busy||!owner||!haveKey||!active||!storageOK||!modelNames.has(preset());
 ids.generate.disabled=ids.quote.disabled||!quote||!ids.prompt.value.trim();
 ids.generate.textContent=busy==='render'?'Generating…':versions.some(v=>v.kind==='generated')?'Regenerate image':'Generate image';
 ids.prompt.disabled=!!busy;artworkType.disabled=!!busy;if(modelControl)modelControl.disabled=!!busy;if(background)background.disabled=!!busy;artworkView.disabled=!!busy||dimensions()==='landscape';$('artwork-sample').disabled=!!busy||loading;
 $('artwork-upload-label').disabled=!!busy||!active||!storageOK;
 $('artwork-upload-label').hidden=!owner||!active;
 $('artwork-config').hidden=!!owner&&haveKey;
 $('artwork-config').textContent=owner?'Set up Pollinations':'Sign in from the Workbench';
}
async function request(body){
 const r=await fetch('/api/concept',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!r.ok){let e;try{e=await r.json();}catch{}throw Error(e?.error||'Image request failed. No automatic retry was sent.');}
 return r;
}
async function loadModelCatalog(){
 if(!modelControl)return;
 try{
  const {models,maxCredits}=await (await request({operation:'image-models'})).json();
  if(!Array.isArray(models)||!Number.isFinite(maxCredits))throw Error();
  // Do not replace model options under an in-flight quote or render.
  if(busy)return;
  const chosen=preset(),available=document.createElement('optgroup'),reference=document.createElement('optgroup');
  available.label='Available for generation';reference.label='Quest catalog · not enabled here';
  modelNames.clear();
  for(const m of models){
   if(!m||typeof m.name!=='string')continue;
   const enabled=m.enabled===true&&typeof m.preset==='string';
   const option=document.createElement('option');
   option.value=enabled?m.preset:'';
   option.textContent=m.name+(Number.isFinite(m.credits)?' · '+m.credits+' Pollen':'')+(!enabled&&m.reason?' · '+m.reason:'');
   option.disabled=!enabled;
   if(enabled){available.append(option);modelNames.set(m.preset,m.name);}
   else reference.append(option);
  }
  modelControl.replaceChildren(available,reference);
  if(modelNames.has(chosen))modelControl.value=chosen;
  else if(modelNames.has('detail'))modelControl.value='detail';
  else if(modelNames.size)modelControl.value=modelNames.keys().next().value;
  if(modelControl.value!==chosen){quote=null;ids.price.textContent='';}
  if(modelNote)modelNote.textContent=models.length+' Quest-eligible models listed. '+modelNames.size+' available here; '+maxCredits+' max Pollen per image.';
  sync();
 }catch{
  if(modelNote)modelNote.textContent='Live model catalog unavailable. Shown defaults still need a fresh quote.';
 }
}
function openDb(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('sketchbook-artwork-v1',1);
  req.onupgradeneeded=()=>{const store=req.result.createObjectStore('versions',{keyPath:'id'});store.createIndex('scope','scope');};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Artwork storage is busy.'));
 });
 return dbPromise;
}
async function listVersions(key){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const req=db.transaction('versions').objectStore('versions').index('scope').getAll(key);
  req.onsuccess=()=>resolve(req.result.sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id)));
  req.onerror=()=>reject(req.error);
 });
}
async function saveVersion(record){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('versions','readwrite');
  tx.objectStore('versions').add(record);
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Could not save the image.'));
  tx.onerror=()=>reject(tx.error||Error('Could not save the image.'));
 });
}
async function display(v){
 selected=v;const stamp=++viewToken;
 $('artwork-preview').hidden=!v;$('artwork-empty').hidden=!!v;$('artwork-download').hidden=!v;
 ids.image.removeAttribute('src');
 if(v){
  const reader=new FileReader();
  reader.onload=()=>{if(stamp===viewToken)ids.image.src=reader.result;};
  reader.readAsDataURL(v.blob);
 }
 const wrap=$('artwork-versions');wrap.replaceChildren();
 versions.forEach((row,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent='Version '+(i+1);
  b.setAttribute('aria-pressed',String(v?.id===row.id));b.title=row.kind==='imported'?'Imported artwork':row.style==='turnaround'?'Four-angle sheet':'Single-asset artwork';
  b.onclick=()=>{display(row);message(b.textContent+' selected.');};wrap.append(b);
 });
}
function setDefaultStatus(){
 if(!owner){message('Sign in to generate or keep artwork versions.');return;}
 if(!storageOK){message('This browser could not open your artwork storage.');return;}
 if(!haveKey){message('Save a Quest-only Pollinations key to generate. You can still import artwork.');return;}
 message('Check the credit cost before generating.');
}
async function loadConcept(entry){
 if(loading||busy)return;loading=true;
 active=entry.id;subject=entry.name||'Untitled concept';category=entry.category||'';quote=null;ids.price.textContent='';
 const pref=read(storeKey('media-prompt:'+active));
 ids.prompt.value=typeof pref==='string'?pref.slice(0,1400):String(entry.prompt||'').slice(0,1400);
 $('artwork-concept').textContent=entry.id==='manual'?'Write a prompt, or open a saved concept from the Workbench.':subject;
 if(entry.name||entry.id==='manual')window.dispatchEvent(new CustomEvent('sketchbook:media-concept',{detail:entry}));
 versions=[];display(null);
 if(owner){const url=new URL(location.href);url.searchParams.set('concept',active);history.replaceState(null,'',url);storageOK=false;sync();
  try{versions=await listVersions(scope());storageOK=true;display(versions.at(-1)||null);}catch{}
 }
 loading=false;setDefaultStatus();sync();
}
ids.prompt.addEventListener('input',()=>{if(owner&&active)persist(storeKey('media-prompt:'+active),ids.prompt.value);sync();});
$('artwork-sample').onclick=()=>loadConcept(sample);
ids.quote.onclick=async()=>{
 if(ids.quote.disabled)return;
 busy='quote';quote=null;ids.price.textContent='';message('Checking model price and key budget…');sync();
 try{
  const q=await (await request({operation:'image-quote',frame:dimensions(),preset:preset()})).json();
  if(q?.preset!==preset()||q.model!==modelNames.get(preset())||!Number.isFinite(q.credits)||q.credits<0)throw Error('Could not verify the image price.');
  quote=q;ids.price.textContent=q.credits+' Quest Pollen per image · '+q.model;message('Ready. No paid balance will be used.');
 }catch(e){message(e.message);}finally{busy=false;sync();}
};
// Only clear keyed pixels reachable from the outside, not colors inside the asset.
function stripMatte(data,w,h){
 const total=w*h,visited=new Uint8Array(total),queue=new Int32Array(total);
 const keyed=(i,strong=false)=>{const k=i*4,r=data[k],g=data[k+1],b=data[k+2];
  return r>(strong?165:105)&&b>(strong?140:90)&&Math.min(r,b)-g>(strong?68:36);
 };
 let count=0,at=0,edge=0,strongEdge=0;
 const add=i=>{if(!visited[i]&&keyed(i)){visited[i]=1;queue[count++]=i;}};
 const border=i=>{edge++;if(keyed(i,true)){strongEdge++;add(i);}};
 for(let x=0;x<w;x++){border(x);if(h>1)border((h-1)*w+x);}
 for(let y=1;y<h-1;y++){border(y*w);if(w>1)border(y*w+w-1);}
 if(strongEdge<edge*.6)return false;
 while(at<count){
  const i=queue[at++],x=i%w;
  if(x>0)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i<total-w)add(i+w);
 }
 if(count<total*.03||count>total*.97)return false;
 for(let n=0;n<count;n++){const k=queue[n]*4;data[k]=data[k+1]=data[k+2]=data[k+3]=0;}
 return true;
}
async function transparentPng(blob){
 const bitmap=await createImageBitmap(blob),w=bitmap.width,h=bitmap.height;
 try{
  if(w*h>4000000)throw Error('Artwork is too large for background removal.');
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
  const pixels=ctx.getImageData(0,0,w,h);
  if(!stripMatte(pixels.data,w,h))return null;
  ctx.putImageData(pixels,0,0);
  return await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(Error('PNG conversion failed.')),'image/png'));
 }finally{bitmap.close();}
}
async function addImage(blob,kind,wantsAlpha=false){
 if(!formats[blob.type]||!blob.size||blob.size>3*1024*1024)throw Error('Choose a PNG, JPG, or WebP under 3 MB.');
 const bmp=await createImageBitmap(blob);const pixels=bmp.width*bmp.height;bmp.close();
 if(pixels>16000000)throw Error('Choose an image under 16 megapixels.');
 const alpha=wantsAlpha?await transparentPng(blob).catch(()=>null):null;
 const row={id:crypto.randomUUID(),scope:scope(),kind,blob:alpha||blob,style:kind==='generated'?artworkType.value:'imported',created:Date.now()};
 try{await saveVersion(row);}catch{display(row);throw Error('The image is ready, but could not be saved. Download it before closing this page.');}
 versions.push(row);display(row);message(wantsAlpha&&!alpha?'The model did not return a clean backdrop to remove. The original was saved.':alpha?'Transparent PNG saved as version '+versions.length+'.':'Version '+versions.length+' saved in this browser.');
}
ids.generate.onclick=async()=>{
 if(ids.generate.disabled)return;
 const approvedQuote=quote,wantsAlpha=background?.value==='transparent';
 busy='render';quote=null;message('Generating one image. Keep this tab open.');sync();
 try{
  const r=await request({operation:'image-generate',prompt:gamePrompt(ids.prompt.value,category,artworkType.value,artworkView.value,wantsAlpha),maxCredits:approvedQuote.credits,frame:dimensions(),preset:approvedQuote.preset});
  await addImage(await r.blob(),'generated',wantsAlpha);
  quote=approvedQuote;
 }catch(e){message(e.message);ids.price.textContent='';}finally{busy=false;sync();}
};
$('artwork-upload-label').onclick=()=>$('artwork-upload').click();
$('artwork-upload').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file||busy||!storageOK)return;
 busy='import';sync();try{await addImage(file,'imported');}catch(err){message(err.message||'Could not read the image.');}
 finally{busy=false;sync();}
};
$('artwork-download').onclick=async()=>{
 if(!selected)return;
 try{
  const source=selected, image=await createImageBitmap(source.blob);
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);image.close();
  const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG conversion failed.')),'image/png'));
  const href=URL.createObjectURL(png),a=document.createElement('a');
  a.href=href;a.download=(subject.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'concept')+(source.style==='turnaround'?'-four-angle':'-artwork')+'.png';
  a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
 }catch{message('Could not export this image as PNG.');}
};
(async()=>{
 try{
  const r=await fetch('/api/account',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error();
  const account=await r.json();
  if(account.signedIn&&typeof account.user?.id==='string'){
   owner=account.user.id;haveKey=account.keys?.some(k=>k.provider==='pollinations')===true;
  }
  const wanted=new URLSearchParams(location.search).get('concept');
  $('artwork-sample').hidden=false;
  const saved=owner&&wanted&&/^[a-z0-9-]{8,72}$/i.test(wanted)?read(storeKey('media-concept:'+wanted)):null;
  const entry=wanted===sample.id?sample:saved?.id===wanted&&saved?.name?saved:{id:'manual'};
  await loadConcept(entry);
  void loadModelCatalog();
  if(wanted&&!['manual',sample.id].includes(wanted)&&entry.id==='manual')message('That concept isn’t saved in this account on this browser. Reopen it from Drafts.');
 }catch{message('Could not check your account. Reload this page to try again.');sync();}
})();
