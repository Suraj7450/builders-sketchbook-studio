const PALETTES={
 Emberworks:['#e8a94d','#b95c3d','#735242','#e9cea3'],
 Frostforge:['#97d8e4','#527588','#62717a','#d7ecf3'],
 Moonvale:['#c4aff2','#62597e','#4f4a63','#e0d8f4'],
 'Verdant Reach':['#c1dd77','#6c8748','#565d44','#e0d5a4']
};
function box(x,y,z,w,h,d,tone){return {x,y,z,w,h,d,tone};}
export function shapeFor(key){
 const yard=[box(0,.12,0,3.5,.23,3.5,2),box(0,.28,0,3.22,.13,3.22,1)];
 const options={
 tower:[box(0,.59,0,1.42,.57,1.42,2),box(0,1.4,0,.98,1.28,.98,3),box(0,2.18,0,1.48,.34,1.48,1),...[-.56,.56].flatMap(x=>[-.56,.56].map(z=>box(x,2.47,z,.31,.42,.31,3))),box(0,2.63,0,.65,.62,.65,0),box(.12,1.3,.51,.39,.67,.14,2)],
 building:[box(0,.9,0,2.06,1.26,1.72,2),box(0,1.59,0,2.33,.3,1.96,1),box(0,1.82,0,1.8,.23,1.94,1),box(0,2.03,0,1.26,.21,1.92,1),box(0,2.24,0,.67,.24,1.9,0),box(.67,2.17,-.42,.34,1.05,.38,2),box(0,.82,.88,.65,.81,.12,0),box(-.76,.85,.89,.35,.35,.12,3)],
 troop:[box(0,1.12,0,1.0,1.23,.57,1),box(-.31,.61,0,.35,.57,.61,2),box(.31,.61,0,.35,.57,.61,2),box(0,2.02,0,.77,.72,.65,3),box(0,2.43,0,.87,.21,.74,0),box(-.64,1.35,0,.31,.85,.35,3),box(.64,1.35,0,.31,.85,.35,3),box(-.7,1.2,.3,.54,.67,.15,0)],
 spell:[box(0,.56,0,1.12,.47,1.12,2),box(0,1.24,0,1.19,1.12,1.19,0),box(0,1.96,0,.73,.36,.73,3),box(0,2.28,0,.42,.37,.42,1),box(0,2.55,0,.59,.19,.59,3),box(0,1.26,.63,.46,.45,.13,1)]
 };
 return [...yard,...(options[key]||options.tower)];
}
export function vertices({x,y,z,w,h,d}){
 return [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2,y+b*h/2,z+c*d/2]);
}
const FACES=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
export function toObj(type){
 let s='# Builder’s Sketchbook — original low-poly concept blockout\no sketchbook_concept\n', offset=1;
 for(const b of shapeFor(type)){for(const v of vertices(b))s+='v '+v.map(n=>n.toFixed(4)).join(' ')+'\n';for(const f of FACES)s+='f '+f.map(n=>n+offset).join(' ')+'\n';offset+=8;}
 return s;
}
function clean(text,max=150){return typeof text==='string'?text.trim().slice(0,max):'';}
function lines(ctx,text,w,max){
 const out=[];let row='';const flat=text.replace(/\s+/g,' ').trim();
 for(const word of flat.split(' ')){
  let next=row?row+' '+word:word;
  if(ctx.measureText(next).width>w){if(row){out.push(row);row='';}while(ctx.measureText(word.slice(0,Math.min(word.length,1))).width>w)return out;let rest=word;while(ctx.measureText(rest).width>w){let k=1;while(k<rest.length&&ctx.measureText(rest.slice(0,k+1)).width<=w)k++;out.push(rest.slice(0,k));rest=rest.slice(k);}row=rest;}else row=next;
 }
 if(row)out.push(row);
 if(out.length>max){let last=out[max-1];while(last.length&&ctx.measureText(last+'…').width>w)last=last.slice(0,-1);out[max-1]=last+'…';}
 return out.slice(0,max);
}
function drawLines(ctx,text,x,y,w,max,step){for(const [i,row] of lines(ctx,text,w,max).entries())ctx.fillText(row,x,y+step*i);}
function blockout(ctx,d,cx,cy,scale,angle){
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),e=.55;
 const p=([x,y,z])=>{const u=x*c-z*s,q=x*s+z*c;return [cx+u*scale,cy+(q*e-y*.88)*scale,q*.88+y*e];};
 const pal=PALETTES[d.palette]||PALETTES.Emberworks,faces=[];
 for(const b of shapeFor(d.type)){const v=vertices(b).map(p);FACES.forEach((face,i)=>{const pts=face.map(j=>v[j]);const [r,t,u]=pts;const cross=(t[0]-r[0])*(u[1]-r[1])-(t[1]-r[1])*(u[0]-r[0]);if(cross<0)faces.push({pts,depth:pts.reduce((sum,z)=>sum+z[2],0)/4,color:pal[b.tone],shade:[.36,.18,.29,.09,0,.4][i]});});}
 for(const f of faces.sort((a,b)=>a.depth-b.depth)){ctx.beginPath();f.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.fillStyle='rgba(17,28,24,'+f.shade+')';ctx.fill();ctx.strokeStyle='#17261eee';ctx.lineWidth=1.5;ctx.stroke();}
}
function sheet(canvas,data,angle,clip=false){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#354f3f');bg.addColorStop(.51,'#1e342d');bg.addColorStop(1,'#11211c');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#b1cf9b18';ctx.lineWidth=1;for(let j=22;j<w;j+=29){ ctx.beginPath();ctx.moveTo(j,0);ctx.lineTo(j,h);ctx.stroke(); }for(let j=22;j<h;j+=29){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(w,j);ctx.stroke();}
 const accent=(PALETTES[data.palette]||PALETTES.Emberworks)[0];ctx.strokeStyle=accent;ctx.globalAlpha=.57;ctx.strokeRect(22,22,w-44,h-44);ctx.globalAlpha=1;
 ctx.fillStyle='#fbd28f';ctx.font='bold 16px system-ui';ctx.fillText('BUILDER’S SKETCHBOOK   /   FAN CONCEPT',49,63);
 ctx.fillStyle='#fff2d5';ctx.font='bold 50px Georgia';drawLines(ctx,data.name,45,128,w-90,2,52);
 ctx.fillStyle='#b9d1ad';ctx.font='700 17px system-ui';ctx.fillText(data.palette.toUpperCase()+'  /  '+data.type.toUpperCase()+' BLOCKOUT',49,220);
 const y=clip?720:564,scale=clip?101:84;
 ctx.fillStyle='#101f1888';ctx.beginPath();ctx.ellipse(w*.5,y+15,scale*2.28,scale*.73,0,0,Math.PI*2);ctx.fill();blockout(ctx,data,w/2,y,scale,angle);
 const base=clip?904:690;ctx.fillStyle='#13231ddd';ctx.fillRect(46,base-25,w-92,clip?240:155);
 for(const [i,[label,value]] of [['MECHANIC',data.effect||'Proposed design. Add a mechanic in the Studio.'],['COUNTERPLAY',data.counter||'Add a trade-off or a reason not to use it.']].entries()){
  const y=base+i*(clip?105:66);ctx.fillStyle=accent;ctx.font='bold 14px system-ui';ctx.fillText(label,63,y);
  ctx.fillStyle='#f7ecda';ctx.font='18px system-ui';drawLines(ctx,value,63,y+26,w-126,clip?3:2,22);
 }
 ctx.fillStyle='#c4cbb7';ctx.font='14px system-ui';ctx.fillText('Original blockout · Unofficial fan content',48,h-37);
}
if(typeof document!=='undefined'){
const $=(id)=>document.getElementById(id),canvas=$('media-canvas'),status=$('media-status'),controls=['media-name','media-type','media-palette','media-effect','media-counter','media-angle'];
const state=()=>({name:clean($('media-name').value,72)||'Untitled concept',type:$('media-type').value,palette:$('media-palette').value,effect:clean($('media-effect').value,210),counter:clean($('media-counter').value,210)});
function filename(s){return s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'fan-concept';}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function redraw(){sheet(canvas,state(),Number($('media-angle').value));}
try {
 const incoming=JSON.parse(sessionStorage.getItem('sketchbook-media-concept-v1')||'null');
 if(incoming&&typeof incoming.name==='string'){
  $('media-name').value=clean(incoming.name,72);$('media-effect').value=clean(incoming.mechanic,210);$('media-counter').value=clean(incoming.tradeoff,210);
  $('media-type').value=({'Merged defense':'tower','Building':'building','Hero':'troop','Hero skin':'troop','Troop':'troop','Troop skin':'troop','Spell':'spell','Hero equipment':'spell'})[incoming.category]||'tower';
  if(Object.hasOwn(PALETTES,incoming.theme))$('media-palette').value=incoming.theme;
  $('media-imported').textContent='Loaded from your workbench.';$('media-imported').hidden=false;
  sessionStorage.removeItem('sketchbook-media-concept-v1');
 }
}catch{}
for(const id of controls)$(id).addEventListener('input',redraw);
redraw();
$('media-png').onclick=()=>{redraw();canvas.toBlob(blob=>{if(blob){save(blob,filename(state().name)+'.png');status.textContent='PNG ready.';}else status.textContent='This browser could not export the PNG.';},'image/png');};
$('media-obj').onclick=()=>{const d=state();save(new Blob([toObj(d.type)],{type:'text/plain'}),filename(d.name)+'.obj');status.textContent='3D blockout ready. Import the OBJ in a 3D editor.';};
let prevVideo='';
const motion=$('media-motion'),mime=typeof MediaRecorder!=='undefined'?['video/webm;codecs=vp9','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x)):'';
if(!mime||typeof HTMLCanvasElement.prototype.captureStream!=='function'){motion.disabled=true;status.textContent='This browser does not support local clip recording. Try Chrome or Edge.';}
motion.onclick=()=>{
 if(motion.disabled)return;
 const data=state(),out=document.createElement('canvas');out.width=720;out.height=1280;let stream,rec,tick,timeout,cancel=false;
 const startAngle=Number($('media-angle').value);
 function dispose(){clearTimeout(timeout);cancelAnimationFrame(tick);stream?.getTracks().forEach(t=>t.stop());motion.disabled=false;}
 try {
  sheet(out,data,startAngle,true);stream=out.captureStream(30);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2800000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onerror=()=>{cancel=true;dispose();status.textContent='Clip recording failed. Try another browser.';};
  rec.onstop=()=>{dispose();if(cancel)return;const blob=new Blob(chunks,{type:mime});if(!blob.size){status.textContent='No video was recorded.';return;}if(prevVideo)URL.revokeObjectURL(prevVideo);prevVideo=URL.createObjectURL(blob);
   const v=$('media-video'),a=$('media-video-download');v.src=prevVideo;v.hidden=false;a.href=prevVideo;a.download=filename(data.name)+(mime.includes('mp4')?'.mp4':'.webm');a.hidden=false;status.textContent='Your vertical clip is ready.';};
  motion.disabled=true;status.textContent='Recording the 5-second turntable. Keep this tab open.';
  rec.start();const began=performance.now();
  const frame=(t)=>{const f=Math.max(0,Math.min(1,(t-began)/5000));sheet(out,data,startAngle+f*360,true);if(f<1)tick=requestAnimationFrame(frame);};
  tick=requestAnimationFrame(frame);timeout=setTimeout(()=>{if(rec.state==='recording')rec.stop();},5000);
 }catch{dispose();status.textContent='This browser could not start clip recording.';}
};

}
