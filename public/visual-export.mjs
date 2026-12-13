import {GIFEncoder,quantize,applyPalette} from './gifenc.mjs'
const $=id=>document.getElementById('social-'+id)
const canvas=$('canvas'),ctx=canvas.getContext('2d'),img=document.getElementById('artwork-image')
const mime=typeof MediaRecorder!=='undefined'&&canvas.captureStream&&['video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
let local=null,job,name,frames=[],url,rec,ready=false
function clearFile(){if(url)URL.revokeObjectURL(url);url=null;$('file').hidden=true}
function draw(index,source=local||img){
 const w=canvas.width,h=canvas.height
 ctx.fillStyle='#102336';ctx.fillRect(0,0,w,h)
 if(source!==img||ready){
 const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height,r=Math.min(w/sw,h*.6/sh),a=sw*r,b=sh*r
 ctx.drawImage(source,(w-a)/2,h*.43-b/2,a,b)
 }
 ctx.textAlign='center'
 function line(t,y,size,color){ctx.font='900 '+size+'px Arial';ctx.fillStyle=color;ctx.fillText(t,w/2,y,w*.84)}
 line('BUILDER’S SKETCHBOOK   /   FAN CONCEPT',h*.10,Math.round(h*.029),'#ffd26a')
 line(name,h*.78,Math.round(h*.052),'white')
 const words=(frames[index]?.text||'').split(/\s+/),rows=['']
 ctx.font='bold 45px Arial'
 for(const word of words){if(ctx.measureText(rows.at(-1)+' '+word).width>w*.83&&rows.at(-1))rows.push(word);else rows[rows.length-1]+=' '+word}
 const size=Math.min(46,h*.155/rows.length)
 rows.forEach((t,i)=>line(t.trim(),h*.80+(i+1)*size*1.1,size,'#ffe697'))
}
function sync(){
 document.getElementById('free-art').disabled=document.getElementById('try-art').disabled=!!rec;
 $('gif').disabled=$('png').disabled=!ready||!!rec;$('video').disabled=!ready||!mime||!!rec
 $('lines').disabled=$('frame').disabled=!!rec
 $('status').textContent=rec?'Recording… Keep this tab visible.':!ready?'Generate or import artwork above to enable export.':job?.reel&&!mime?'Video recording unavailable in this browser. Export PNG frames instead.':''
}
function refresh(){
 frames=$('lines').value.split(/\n/).filter(s=>s.trim()).slice(0,24).map((text,i)=>({text:text.slice(0,160),seconds:job.frames[i]?.seconds||5}))
 if(!frames.length)frames=[{text:name,seconds:5}]
 $('frame').replaceChildren(...frames.map((f,i)=>new Option('Frame '+(i+1),i)))
 clearFile();draw(0);sync()
}
window.addEventListener('sketchbook:media-concept',({detail})=>{
 if(detail.id==='manual'&&local)return
 if(rec)rec.stop()
 local=null;job=detail.job;ready=false;clearFile();$('output').hidden=!job
 if(!job)return
 name=detail.name;$('heading').textContent=job.title
 ;[canvas.width,canvas.height]=({square:[1080,1080],post:[1080,1350],wide:[1920,1080],vertical:[1080,1920]})[job.format]
 $('note').textContent=job.reel?'Silent captioned Reel using your selected still. Timing follows the script. Add music or narration in your editor.':'Select a version above and export each frame separately. Edit the image prompt above for another still.'
 $('lines').value=job.frames.map(f=>f.text).join('\n')
 $('video').hidden=!job.reel;refresh()
})
img.addEventListener('load',()=>{if(job&&!rec){local=null;ready=true;draw(+$('frame').value);sync()}})
new MutationObserver(()=>{if(job&&!local&&!img.hasAttribute('src')){ready=false;sync()}}).observe(img,{attributes:true,attributeFilter:['src']})
$('lines').oninput=refresh
$('frame').onchange=()=>draw(+$('frame').value)
$('png').onclick=()=>{const a=document.createElement('a');a.download=name+'-'+(1+Number($('frame').value))+'.png';a.href=canvas.toDataURL();a.click()}
$('video').onclick=()=>{
 if(rec||!ready)return
 clearFile()
 const still=document.createElement('canvas');still.width=local?.naturalWidth||local?.width||img.naturalWidth;still.height=local?.naturalHeight||local?.height||img.naturalHeight;still.getContext('2d').drawImage(local||img,0,0)
 let stream,timer,failed=false
 const chunks=[],original=job
 function finish(){clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());rec=null;sync()}
 try{
 stream=canvas.captureStream(24);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000})
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onerror=()=>{failed=true;finish();$('status').textContent='Recording failed. Try another browser.'}
 rec.onstop=()=>{
 finish();if(original!==job||failed)return
 if(!chunks.length){$('status').textContent='No video captured. Please retry.';return}
 url=URL.createObjectURL(new Blob(chunks,{type:mime}));$('file').href=url;$('file').download=name+(mime.includes('mp4')?'.mp4':'.webm');$('file').hidden=false
 $('status').textContent='Your Reel is ready.'
 }
 rec.start();sync()
 const start=performance.now()
 function tick(){
 if(!rec||rec.state!=='recording')return
 let elapsed=(performance.now()-start)/1000
 for(let i=0;i<frames.length;i++){elapsed-=frames[i].seconds;if(elapsed<0){draw(i,still);timer=setTimeout(tick,100);return}}
 rec.stop()
 }
 tick()
 }catch{finish();$('status').textContent='Could not start video recording. Export PNG frames instead.'}
}

const by=id=>document.getElementById(id)
by('copy-flux').onclick=async()=>{
 const prompt=by('artwork-prompt').value.trim()
 if(!prompt){by('flux-note').textContent='Enter a description or load a concept first.';return}
 try{await navigator.clipboard.writeText(by('artwork-prompt-preview').textContent.trim()||prompt);by('flux-note').textContent='Copied. Paste in the FLUX demo.'}
 catch{by('flux-note').textContent='Select and copy the render instructions above.'}
}
async function importArt(f){
 if(!f||rec)return
 try{
 const image=await createImageBitmap(f)
 if(!job){
 job={title:'Free social export',reel:true,frames:[{text:'Village reveal',seconds:3},{text:'Would you add it?',seconds:3}]}
 name='Builder’s Sketchbook';$('heading').textContent=job.title;$('output').hidden=false
 canvas.width=1080;canvas.height=1920;$('lines').value=job.frames.map(f=>f.text).join('\n')
 $('video').hidden=false;$('note').textContent='Silent video or GIF. Each line adds a caption frame.'
 }
 by('import-status').textContent='';local?.close?.();local=image;ready=true;refresh();$('output').scrollIntoView({block:'start'})
 }catch{by('import-status').textContent='Choose a readable image.'}
}
$('gif').onclick=()=>{
 const small=document.createElement('canvas');small.width=450;small.height=Math.round(450*canvas.height/canvas.width)
 const g=small.getContext('2d',{willReadFrequently:true}),gif=GIFEncoder()
 try{
 for(const [i,frame] of frames.entries()){
 draw(i);g.drawImage(canvas,0,0,small.width,small.height)
 const data=g.getImageData(0,0,small.width,small.height).data,palette=quantize(data,256)
 gif.writeFrame(applyPalette(data,palette),small.width,small.height,{palette,delay:Math.round((frame.seconds||3)*1000)})
 }
 gif.finish();const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([gif.bytes()],{type:'image/gif'}));link.download=name+'.gif';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }catch{$('status').textContent='GIF export failed. Try fewer frames.'}finally{draw(+$('frame').value)}
}

function pane(id){
 for(const b of by('studio-tabs').children){
 const active=b.dataset.view===id
 b.setAttribute('aria-pressed',String(active));by(b.dataset.view+'-pane').hidden=!active
 }
}
for(const b of by('studio-tabs').children)b.onclick=()=>pane(b.dataset.view)
const hash=location.hash.slice(1)
pane(hash==='video'?'video':hash==='game-frames-heading'?'frames':['make-reference','local-tools'].includes(hash)?'extra':hash==='social-output'?'export':'art')
if(['make-reference','local-tools'].includes(hash))by(hash).open=true
by('free-art').onchange=e=>{importArt(e.target.files[0]);e.target.value=''}
by('try-art').onclick=async()=>{
 try{
 const demo=document.querySelector('#artwork-empty img')
 await demo.decode();await importArt(demo)
 }catch{by('import-status').textContent='Sample unavailable. Choose a local image.'}
}
img.addEventListener('load',()=>{by('use-current').hidden=false})
new MutationObserver(()=>{if(!img.hasAttribute('src'))by('use-current').hidden=true}).observe(img,{attributes:true,attributeFilter:['src']})
by('use-current').onclick=()=>{pane('export');importArt(img)}
window.addEventListener('sketchbook:media-concept',e=>{
 if(e.detail.job?.reel)pane('video');else if(/stories|instagram|whatsapp|youtube/i.test(e.detail.job?.title||''))pane('export')
})
