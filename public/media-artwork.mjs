const $=id=>document.getElementById(id);
const sample={id:'air-lantern',name:'Air Lantern',category:'Merged defense',theme:'Emberworks',mechanic:'A lone Balloon entering its range lights the fuse. A short delay gives attackers a chance to move away.',tradeoff:'Bait it with a single Balloon; avoid bunching air troops inside its radius.',prompt:'One glowing amber lantern beneath a timber windmill A-frame, with twin rounded maroon pods, four ochre fabric sails, wrought-iron chains, brass bolts, climbing ivy, and one complete square grassy stone foundation.'};
const ids={prompt:$('artwork-prompt'),generate:$('artwork-generate'),status:$('artwork-status'),image:$('artwork-image')};
const formats={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
let owner='',haveKey=false,active='',subject='',concept=null,versions=[],selected=null,busy=false,storageOK=false,loading=false,viewToken=0,dbPromise;
const scope=()=>owner+':'+active;
const storeKey=key=>'sketchbook-public-'+owner+':'+key;
const message=text=>{ids.status.textContent=text;};
const artworkType=$('artwork-format'),artworkView=$('artwork-view'),modelControl=$('artwork-model'),background=$('artwork-bg');
const modelPrices=new Map();
const modelNote=$('artwork-model-note'),enhanceButton=$('artwork-enhance'),enhanceNote=$('artwork-enhance-note');
const instructions=$('artwork-instructions');
let enhanced=false;
const preset=()=>modelControl?.value||'draft';
const dimensions=()=>artworkType.value==='turnaround'?'landscape':window.atelier?.ratio()||'portrait';
function promptPart(value,max){
 if(typeof value!=='string')return '';
 const clean=value.replace(/\s+/g,' ').trim();
 if(clean.length<=max)return clean;
 const prefix=clean.slice(0,max),end=prefix.lastIndexOf(' ');
 return (end>max*.8?prefix.slice(0,end):prefix).replace(/[,:;]+$/,'')+'.';
}
function compactDesign(text,max){
 const clean=text.replace(/\s+/g,' ').trim()
 if(clean.length<=max)return clean
 const parts=clean.split(/(?<=[.!?])\s+/)
 const unique=[...new Set(parts)].join(' ')
 if(unique.length<=max)return unique
 const tail=unique.slice(-Math.floor(max*.35)).replace(/^\S*\s/,'')
 return promptPart(unique,max-tail.length-5)+' … '+tail
}
function artNotes(brief,category,structure,item,style,theme){
 const has=r=>r.test(brief)
 const notes=[]
 const skin=/skin/.test(category)||has(/\bskin\b/i)
 if(skin)notes.push('Keep the original body proportions and face. Change only costume, surface finish and trim. Keep eyes unobstructed.')
 if(structure){
  notes.push(/trap/.test(category)||has(/\btrap\b/i)?'Low profile. Keep the trigger visible from above.':'Separate roof, body and footprint by value. Above the base, make the working part visibly distinct.')
 }else if(item){
  notes.push(/spell/.test(category)||has(/potion|spell/i)?'Keep the magical core the dominant shape. Use a clean outer contour and controlled glow.':'Give the functional end the dominant shape. Separate the grip from its fittings.')
 }else notes.push('Separate limbs with clear gaps. Use a strong line of action and keep the face brighter than the torso.')
 if(style==='turnaround')notes.push('Keep all four angles aligned to one baseline. Lock seam placement and asymmetry.')
 if(has(/ember|molten|lava|flame|fiery|burning/i))notes.push('Concentrate orange heat in recessed seams. Keep outer edges solid and readable without a flame halo.')
 if(has(/frost|snow|ice\b|frozen/i))notes.push('Cool translucent facets, opaque frost on exposed edges. Keep shaded faces blue.')
 if(has(/glass|crystal|vial|bottle/i))notes.push('Give glass a thick colored edge, one white reflection and a visible inner volume.')
 if(has(/gold|copper|steel|metal|brass|iron/i))notes.push('Metal gets bright bevel highlights against deep shaded faces.')
 if(has(/cloth|fabric|wrap|leather|cloak/i))notes.push('Group folds into broad matte planes. Keep trim distinct from fabric.')
 if(has(/timber|oak|wood/i))notes.push('Use wide planks, visible end grain and dark joins.')
 if(has(/stone|rock|masonry/i))notes.push('Use large fitted blocks with chipped corners and dark joints.')
 if(!has(/red|blue|gold|green|black|white|orange|silver|purple|yellow|brown|pink|violet|cyan|teal|amber|palette|color/i)){
 const colors={Emberworks:'charcoal, copper and ember orange',Frostforge:'deep slate, silver and ice blue',Moonvale:'indigo, pearl and violet','Verdant Reach':'moss green, oak and brass'}
 if(colors[theme])notes.push('Use '+colors[theme]+' only for unspecified colors.')
 }
 notes.push('Keep one focal accent and three large value groups. Check silhouette at village zoom. No extra ornaments.')
 return notes
}
function gamePrompt(brief,entry,style,angle,transparent=false,enhance=false){
 const category=promptPart(entry?.category,35).toLowerCase(),name=entry?.id==='manual'?'':promptPart(entry?.name,70);
 const structure=/building|defen[sc]e|decoration|structure|trap/.test(category)||(!category&&/\b(building|tower|defen[sc]e|hut|trap|forge|barracks|shrine|mill|statue|mine)\b/i.test(brief));
 const item=/equipment|spell/.test(category)||(!category&&!structure&&/\b(spell|potion|equipment)\b/i.test(brief)&&!/\b(troop|hero|character|warrior)\b/i.test(brief));
 const asset=structure?'One square grass tile with stone rim and shallow earth edge. All four corners fit.':
  item?'Show the single object at inventory scale with a generous clear margin.':
  'Show one full body, head to toes. Use a compact pose and one primary prop.';
 const camera={village:'Raised 35° three-quarter orthographic village view.',front:'Front orthographic view.',side:'Right-side orthographic view.',rear:'Rear orthographic view.'}[angle]||'Raised 35° three-quarter orthographic village view.';
 const framing=style==='turnaround'?'2×2 production sheet: village, front, right side, rear. Same colors, gear, proportions and scale; show the full asset in each cell.':
  camera+' One centered subject with clear margins.';
 const background=transparent?'Flat #FF00FF outside the asset and between views. No key color on the asset.':
  'Matte warm ivory studio backdrop; soft contact shadow directly beneath the subject.';
 const mechanic=promptPart(entry?.mechanic,90);
 const base=[
  name?'Design '+name+', one original '+(category||'game asset')+'.':'Design exactly one original game asset.',
  'Preserve this design: ',
  mechanic?'Gameplay cue, not a scene: '+mechanic+' Show it through pose or prop.':'Show the role through shape, pose or prop.',
  asset,framing,
  'Clash of Clans Home Village 3D style unless explicitly restyled. Chunky silhouette, broad saturated paint, soft bevels, distinct matte and glossy planes. Warm upper-left sun, cool violet fill, dark contact seams, crisp rim highlights.',
  background,
  'No lettering, UI, scenery or supporting characters.'
 ];
 if(brief.length>500){
  base[2]=mechanic?'Role: '+promptPart(mechanic,54):''
  base[5]='Clash of Clans 3D unless restyled. Chunky bevels, bold colors, warm upper-left sun, cool fill, contact shadows.'
 }
 const notes=artNotes(brief,category,structure,item,style,entry?.theme)
 if(brief.length>500&&notes.length>3)notes.splice(1,0,notes.splice(style==='turnaround'||/skin/.test(category)?2:1,1)[0])
 const budget=1400-base.join(' ').length
 const reserve=Math.min(320,notes.slice(0,3).join(' ').length+23)
 base[1]+=compactDesign(brief,budget-reserve)
 if(enhance){
  const room=1400-base.join(' ').length-1
  let extra='Production polish:'
  for(const note of notes)if(extra.length+1+note.length<=room)extra+=' '+note
  if(extra.length>18)base.splice(-1,0,extra)
 }
 return base.join(' ');
}
function renderPrompt(){
 if(window.atelier)return window.atelier.compose(ids.prompt.value,concept,enhanced,artNotes);
 return gamePrompt(ids.prompt.value,concept,artworkType.value,artworkView.value,background?.value==='transparent',enhanced);
}
for(const control of [artworkType,artworkView,modelControl,background].filter(Boolean))control.onchange=()=>{
 if(owner&&haveKey&&storageOK)message('');
 sync();
};

function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
function sync(){
 window.atelier?.update(concept,!!busy||loading);
 if(enhanceButton){
  enhanceButton.disabled=!!busy||loading||!ids.prompt.value.trim();
  enhanceButton.setAttribute('aria-pressed',String(enhanced));
 }
 const hint=enhanced?'Detail pass on · click to undo':'Style applied automatically';
 if(enhanceNote&&enhanceNote.textContent!==hint)enhanceNote.textContent=hint;
 const preview=$('artwork-prompt-preview');if(preview)preview.textContent=ids.prompt.value.trim()?renderPrompt():'Add a visual description to preview the render instructions.';
 ids.generate.disabled=!!busy||loading||!owner||!haveKey||!active||!storageOK||!modelPrices.has(preset())||!ids.prompt.value.trim();
 ids.generate.textContent=busy==='render'?'Generating…':versions.some(v=>v.kind==='generated')?'Regenerate image':'Generate image';
 ids.prompt.disabled=!!busy;artworkType.disabled=!!busy;if(modelControl)modelControl.disabled=!!busy;if(background)background.disabled=!!busy;artworkView.disabled=!!busy||artworkType.value==='turnaround';$('artwork-sample').disabled=!!busy||loading;
 $('artwork-upload-label').disabled=!!busy||!active||!storageOK;
 $('artwork-upload-label').hidden=!owner||!active;
 $('artwork-config').hidden=!!owner&&haveKey;
 $('artwork-config').textContent=owner?'Set up Pollinations':'Sign in to generate';
 $('artwork-config').href=owner?'/#settings':'/?signin=open#settings';
}
async function request(body){
 const r=await fetch('/api/concept',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!r.ok){let e;try{e=await r.json();}catch{}const err=Error(e?.error||'Image request failed. No automatic retry was sent.');err.status=r.status;throw err;}
 return r;
}
async function loadModelCatalog(){
 if(!modelControl)return;
 try{
  const {models,maxCredits}=await (await request({operation:'image-models'})).json();
  if(!Array.isArray(models)||!Number.isFinite(maxCredits))throw Error();
  const chosen=preset(),available=document.createElement('optgroup'),reference=document.createElement('optgroup');
  available.label='Available for generation';reference.label='Quest catalog · not enabled here';
  modelPrices.clear();
  for(const m of models){
   if(!m||typeof m.name!=='string')continue;
   const enabled=m.enabled===true&&typeof m.preset==='string'&&Number.isFinite(m.credits)&&m.credits>=0&&m.credits<=maxCredits;
   const option=document.createElement('option');
   option.value=enabled?m.preset:'';
   option.textContent=m.name+(Number.isFinite(m.credits)?' · '+m.credits+' Quest Pollen / image':'')+(!enabled&&m.reason?' · '+m.reason:'');
   option.disabled=!enabled;
   if(enabled){available.append(option);modelPrices.set(m.preset,m.credits);}
   else reference.append(option);
  }
  modelControl.replaceChildren(available,reference);
  if(modelPrices.has(chosen))modelControl.value=chosen;
  else if(modelPrices.has('detail'))modelControl.value='detail';
  else if(modelPrices.size)modelControl.value=modelPrices.keys().next().value;
  if(modelNote)modelNote.textContent=models.length+' Quest-eligible models listed. '+modelPrices.size+' available here; '+maxCredits+' max Pollen per image.';
  sync();return true;
 }catch{
  const unavailable=document.createElement('option');unavailable.textContent='Model prices unavailable';unavailable.value='';modelControl.replaceChildren(unavailable);modelPrices.clear();
  if(modelNote)modelNote.textContent='Could not load model prices. Reload to try again.';
  sync();return false;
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
 message('');
}
async function loadConcept(entry){
 if(loading||busy)return;loading=true;
 active=entry.id;subject=entry.name||'Untitled concept';concept=entry;
 const pref=read(storeKey('media-prompt:'+active));
 enhanced=!!owner&&read(storeKey('media-enhance:'+active))===true;
 ids.prompt.value=entry.job?entry.prompt.slice(0,1400):typeof pref==='string'?pref.slice(0,1400):String(entry.prompt||entry.visual||'').slice(0,1400);
 $('artwork-concept').textContent=entry.job?subject+' · '+entry.job.title+' — Generate an image or select an existing version, then export below.':entry.id==='manual'?'Write a prompt, or open a saved concept from the Workbench.':subject;
 if(entry.name||entry.id==='manual')window.dispatchEvent(new CustomEvent('sketchbook:media-concept',{detail:entry}));
 versions=[];display(null);
 if(owner){const url=new URL(location.href);url.searchParams.set('concept',active);history.replaceState(null,'',url);storageOK=false;sync();
  try{versions=await listVersions(scope());storageOK=true;display(versions.at(-1)||null);}catch{}
 }
 loading=false;setDefaultStatus();sync();
}
ids.prompt.addEventListener('input',()=>{if(owner&&active&&!concept?.job)persist(storeKey('media-prompt:'+active),ids.prompt.value);sync();});
if(enhanceButton)enhanceButton.onclick=()=>{
 if(enhanceButton.disabled)return;
 enhanced=!enhanced;
 if(owner&&active)persist(storeKey('media-enhance:'+active),enhanced);
 if(instructions)instructions.open=enhanced;
 sync();
};
$('artwork-sample').onclick=()=>loadConcept(sample);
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
 const model=preset(),maxCredits=modelPrices.get(model),wantsAlpha=background?.value==='transparent';
 busy='render';message('Generating one image. Keep this tab open.');sync();
 try{
  const r=await request({operation:'image-generate',prompt:renderPrompt(),maxCredits,frame:dimensions(),preset:model});
  await addImage(await r.blob(),'generated',wantsAlpha);
 }catch(e){
  if(e.status===409){modelPrices.clear();const refreshed=await loadModelCatalog();message(refreshed?'The price changed. Review the new price before generating again. Nothing was charged.':'The price changed and could not be refreshed. Nothing was charged.');}
  else message(e.message);
 }finally{busy=false;sync();}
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
