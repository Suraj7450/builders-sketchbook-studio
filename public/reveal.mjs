import {modelFrame} from './models.mjs'
const el=k=>document.getElementById('mv-'+k)
const canvas=el('stage'),g=canvas.getContext('2d'),tau=Math.PI*2,art=document.getElementById('artwork-image')
const mime=typeof MediaRecorder!=='undefined'&&canvas.captureStream&&['video/mp4','video/webm;codecs=vp9','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
let image,shots=[],total=0,run,download,edited=false
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function parse(script){
 const list=[]
 let end=0
 for(let line of script.split(/\n/).map(s=>s.trim()).filter(Boolean)){
  const match=line.match(/^\[?(?:(\d+):)?(\d+)(?:s)?\s*[-–—]\s*(?:(\d+):)?(\d+)s?\]?\s*[·:—-]?\s*/i)
  let start=end,stop=end+4
  if(match){
   start=Number(match[1]||0)*60+Number(match[2]);stop=Number(match[3]||0)*60+Number(match[4])
   if(start<end||stop<=start)throw Error('Check the timestamps. Each shot must end after it starts and cannot overlap.')
   line=line.slice(match[0].length)
  }
  if(stop>180)throw Error('Keep the video within three minutes.')
  const chunks=line.match(/.{1,82}(?:\s|$)|\S+/g)||['']
  chunks.forEach((text,i)=>list.push({text:text.trim(),start:start+(stop-start)*i/chunks.length,end:start+(stop-start)*(i+1)/chunks.length}))
  end=stop
 }
 return list
}
function draw(t){
 const i=shots.findIndex(s=>s.start<=t&&s.end>t),s=shots[i],p=s?(t-s.start)/(s.end-s.start):0
 const theme=el('theme').value,mode=theme==='auto'?(/frost|ice\b|snow|winter/i.test(el('script').value)?'frost':/arcane|magic|violet|moon/i.test(el('script').value)?'magic':'ember'):theme
 const [accent,mid,dark]=({ember:['#ffca62','#ae431a','#190f1b'],frost:['#95faff','#1477a7','#07152e'],magic:['#eeb3ff','#6937b1','#130c2d']})[mode]
 const bg=g.createRadialGradient(540,810,40,540,810,1220)
 bg.addColorStop(0,mid);bg.addColorStop(.74,dark);bg.addColorStop(1,'#080e19');g.fillStyle=bg;g.fillRect(0,0,1080,1920)
 g.save();g.translate(540,830);g.rotate(t*.045);g.fillStyle=accent+'0e'
 for(let n=0;n<16;n++){g.rotate(tau/16);g.beginPath();g.moveTo(0,0);g.lineTo(-70,-1220);g.lineTo(100,-1220);g.fill()}g.restore()
 const pulse=Math.exp(-p*9),lift=Math.sin(t*1.65)*9
 g.save();g.translate(540,1280);g.scale(1,.29)
 for(let j=8;j>=0;j--){
  g.beginPath();g.ellipse(0,j*19,470,470,0,0,tau)
  g.fillStyle=j===3?accent:j===0?'#303042':'#11131e';g.fill()
 }
 g.strokeStyle=accent;g.lineWidth=9;g.setLineDash([65,18,12,18]);g.lineDashOffset=-t*90;g.beginPath();g.arc(0,0,427,0,tau);g.stroke()
 g.setLineDash([]);g.globalAlpha=pulse;g.lineWidth=13;g.beginPath();g.arc(0,0,290+420*p,0,tau);g.stroke();g.restore()
 if(el('model').value!=='image'){
  try{
   const scene=modelFrame(el('model').value,mode,t,Number(el('angle').value),pulse)
   g.drawImage(scene,0,242,1080,1080)
  }catch(e){el('model').value='image';status('3D needs WebGL. Choose artwork or enable hardware acceleration.');el('orbit').hidden=true}
 }else if(image){
 const sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height
 const zoom=1+.045*(i%2?p:1-p)-.12*Math.exp(-t*5)
 const scale=Math.min(880/sw,965/sh)*zoom,w=sw*scale,h=sh*scale
 g.save();g.translate(540+Math.sin(t*.7)*12,1280+lift);g.beginPath();g.roundRect(-w/2,-h,w,h,38);g.clip();g.drawImage(image,-w/2,-h,w,h);g.restore()
 }
 for(let j=0;j<80;j++){
 const age=(j*.618+t*(.09+.015*(j%7)))%1
 const x=(j*197%1120)+Math.sin(j+t*1.3)*42,y=mode==='frost'?age*1400:1380-age*1270
 if(x>150&&x<930&&age>.16)continue
 g.globalAlpha=Math.sin(age*Math.PI)*.8;g.fillStyle=accent;g.beginPath();g.arc(x,y,2+j%5,0,tau);g.fill()
 }
 g.globalAlpha=1
 function text(str,y,size,color){g.font='900 '+size+'px Arial';g.textAlign='center';g.fillStyle=color;g.fillText(str,540,y,888)}
 text('BUILDER’S SKETCHBOOK   /   FAN CONCEPT',165,34,accent)
 text(el('title').value||({tower:'Lantern Tower',guard:'Stone Guardian',flask:'Elixir Flask'})[el('model').value]||'Game reveal',1460,82,'white')
 const rows=[''];g.font='bold 48px Arial'
 for(const word of (s?.text||'').split(/\s+/)){if(rows.at(-1)&&g.measureText(rows.at(-1)+' '+word).width>855)rows.push(word);else rows[rows.length-1]+=' '+word}
 rows.forEach((r,k)=>text(r.trim(),1550+k*56+12*pulse,47,'#fff6e5'))
 g.fillStyle='#ffffff30';g.fillRect(125,1770,830,7);g.fillStyle=accent;g.fillRect(125,1770,830*t/(total||1),7)
 el('clock').textContent=clock(t)+' / '+clock(total);el('time').value=t
}
function status(msg){el('status').textContent=msg}
function reset(){
 if(download)URL.revokeObjectURL(download)
 download=null;el('link').hidden=true
 let err=''
 try{shots=parse(el('script').value)}catch(e){err=e.message;shots=[]}
 total=shots.at(-1)?.end||0;el('time').max=total||1
 const missing=el('model').value==='image'&&!image
 el('orbit').hidden=el('model').value==='image'
 el('jpg').disabled=missing
 el('play').disabled=missing||!total;el('save').disabled=el('play').disabled||!mime
 status(err||(missing?'Choose an image or try the sample.':!total?'Add your script.':!mime?'Recording unavailable in this browser.':'1080 × 1920 · '+(el('audio').files.length?'Audio selected':'Silent')+' · Rendered on this device'))
 draw(0)
}
function lock(on){
 for(const k of ['model','angle','jpg','image','current','demo','title','script','audio','theme','time','play','save'])el(k).disabled=on
 el('current').disabled=on||!art.naturalWidth;el('stop').hidden=!on
 if(!on)el('save').disabled=!mime
}
async function play(exporting){
 if(run||!total||(el('model').value==='image'&&!image))return
 const r=run={chunks:[]};lock(true)
 function finish(message){
 if(run!==r)return
 run=null;cancelAnimationFrame(r.raf);r.stream?.getTracks().forEach(t=>t.stop());r.audio?.close();lock(false);status(message)
 }
 r.cancel=()=>{r.cancelled=true;if(r.rec?.state==='recording')r.rec.stop();finish('Stopped.')}
 try{
 const file=el('audio').files[0]
 if(file){
 r.audio=new AudioContext();await r.audio.resume()
 const buffer=await r.audio.decodeAudioData(await file.arrayBuffer())
 if(run!==r)return
 r.sound=r.audio.createBufferSource();r.sound.buffer=buffer
 if(exporting){r.out=r.audio.createMediaStreamDestination();r.sound.connect(r.out)}else r.sound.connect(r.audio.destination)
 }
 if(run!==r)return
 draw(0)
 if(exporting){
 r.stream=canvas.captureStream(30)
 if(r.out)r.stream.addTrack(r.out.stream.getAudioTracks()[0])
 r.rec=new MediaRecorder(r.stream,{mimeType:mime,videoBitsPerSecond:6000000})
 r.rec.ondataavailable=e=>{if(e.data.size)r.chunks.push(e.data)}
 r.rec.onerror=()=>finish('Recording failed. Retry without audio.')
 r.rec.onstop=()=>{
 if(run!==r||r.cancelled)return
 if(!r.chunks.length)return finish('No frames recorded. Please retry.')
 if(download)URL.revokeObjectURL(download)
 download=URL.createObjectURL(new Blob(r.chunks,{type:r.rec.mimeType}))
 const a=el('link');a.href=download;a.download=(el('title').value||'reveal')+(mime.includes('mp4')?'.mp4':'.webm');a.hidden=false
 finish('Video ready. Use Download video to save it.')
 }
 r.rec.start(1000)
 }
 r.sound?.start();status(exporting?'Recording in real time. Keep this tab visible.':'Playing preview')
 const start=performance.now()
 function tick(){
 if(run!==r)return
 const t=(performance.now()-start)/1000
 if(t>=total){el('clock').textContent=clock(total)+' / '+clock(total);el('time').value=total;if(exporting)r.rec.stop();else finish('Preview complete.');return}
 draw(t);r.raf=requestAnimationFrame(tick)
 }
 tick()
 }catch(e){finish('Unable to start. Check your audio file or try without audio.')}
}
el('play').onclick=()=>play(false);el('save').onclick=()=>play(true);el('stop').onclick=()=>run?.cancel()
el('time').oninput=()=>draw(Math.min(+el('time').value,Math.max(0,total-.001)))
for(const k of ['title','script','theme','audio'])el(k).oninput=()=>{edited=true;reset()}
el('image').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{image=await createImageBitmap(f);el('model').value='image';edited=true;reset()}catch{status('Choose a readable PNG, JPEG or WebP.')}
}
el('current').onclick=async()=>{if(!art.naturalWidth)return;image=await createImageBitmap(art);el('model').value='image';edited=true;reset()}
art.addEventListener('load',async()=>{el('current').disabled=!!run;if(!edited&&!run){const original=await createImageBitmap(art);if(!edited&&!run){image=original;reset()}}})
el('demo').onclick=async()=>{
 
 edited=true;el('model').value='tower';el('title').value='Air Lantern'
 el('script').value='[0:00-0:03] What if your village could spot danger in the sky?\n[0:03-0:06] Meet the Air Lantern.'
 reset()
}
window.addEventListener('sketchbook:media-concept',({detail})=>{
 if(edited||run||detail.id==='manual')return
 el('model').value=/spell|potion/i.test(detail.category)?'flask':/troop|hero/i.test(detail.category)?'guard':'tower'
 el('title').value=detail.name||''
 el('script').value=detail.script||(detail.job?.reel?detail.job.frames.map(f=>f.text).join('\n'):'')
 reset()
})
reset()

el('model').onchange=()=>{edited=true;reset()}
el('angle').oninput=()=>{edited=true;const t=Number(el('time').value);reset();draw(t)}
el('jpg').onclick=()=>{const a=document.createElement('a');a.href=canvas.toDataURL('image/jpeg',.96);a.download=(el('title').value||el('model').value)+'-reveal.jpg';a.click()}
