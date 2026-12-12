const $=id=>document.getElementById(id);
const canvas=$('game-frame-preview'),ctx=canvas.getContext('2d'),art=$('artwork-image'),form=$('game-frame-type'),stats=$('game-frame-values');
const swatches=['#edc477','#9cb354','#70492e','#575c63'];
const frames={launch:'LAUNCH REVEAL',tutorial:'HOW TO PLAY',lab:'LAB SHEET',stats:'BALANCE STATS'};
let concept={};
const clean=(v,max=180)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,max):'';
function sampleStats(e){
 const name=clean(e.name), kind=clean(e.category).toLowerCase();
 let n=0;for(const c of name)n=(Math.imul(n,31)+c.codePointAt(0))>>>0;
 const j=n%3;
 if(/air lantern/i.test(name))return ['Target · Air','Trigger radius · 3.5 tiles','Fuse delay · 1.4 seconds','Uses · 1 per battle'];
 if(kind==='troop')return ['Housing space · '+[8,10,12][j],'Hit points · '+[640,780,900][j],'Attack interval · '+[1.2,1.3,1.4][j]+' seconds'];
 if(kind==='merged defense')return ['Footprint · 3 × 3 tiles','Hit points · '+[4200,4400,4600][j],'Detection range · '+[7,8,9][j]+' tiles'];
 if(kind==='building')return ['Footprint · 3 × 3 tiles','Hit points · '+[2700,3000,3300][j]];
 if(kind==='spell')return ['Spell space · '+[1,2,2][j],'Area radius · '+[3,3.5,4][j]+' tiles','Duration · '+[6,8,10][j]+' seconds'];
 if(kind==='hero equipment')return ['Ability · '+['Active','Passive','Active'][j],'Test rank · '+[6,9,12][j],'Tuning · Verify in playtest'];
 if(kind==='hero')return ['Hit points · '+[2500,2800,3100][j],'Attack interval · '+[1.3,1.4,1.5][j]+' seconds'];
 if(/skin|decoration/.test(kind))return ['Effect · Cosmetic only','Combat bonus · None'];
 return name?['Balance · To be playtested']:[];
}
function rounded(x,y,w,h,r,fill,stroke){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
}
function text(value,x,y,font,color='#fbebcb'){
 ctx.fillStyle=color;ctx.font=font;ctx.fillText(value,x,y);
}
function wrap(value,x,y,w,step,count,font,color){
 ctx.font=font;let row='',rows=[];
 for(const word of clean(value,700).split(' ')){
  const next=row?row+' '+word:word;if(ctx.measureText(next).width>w&&row){rows.push(row);row=word;}else row=next;
 }
 if(row)rows.push(row);
 if(rows.length>count){rows=rows.slice(0,count);rows[count-1]=rows[count-1].replace(/\s+\S+$/,'')+'…';}
 ctx.save();ctx.beginPath();ctx.rect(x-2,y-step,w+4,count*step+5);ctx.clip();
 rows.forEach((line,i)=>text(line,x,y+i*step,font,color));ctx.restore();
}
function artBox(y,h){
 const x=55,w=970;rounded(x,y,w,h,18,'#142019','#6a7456');
 if(!art.complete||!art.naturalWidth)return false;
 const fit=Math.min((w-30)/art.naturalWidth,(h-30)/art.naturalHeight);
 const iw=art.naturalWidth*fit,ih=art.naturalHeight*fit;
 ctx.drawImage(art,x+(w-iw)/2,y+(h-ih)/2,iw,ih);return true;
}
function card(y,title,value,height=98){
 rounded(55,y,970,height,15,'#263b2f','#55674d');
 text(title,78,y+33,'800 18px system-ui','#edc477');
 wrap(value,78,y+67,923,27,height>110?3:2,'500 22px system-ui','#eee3ce');
}
function draw(){
 const mode=form.value||'launch',title=clean(concept.name,55)||'Untitled concept';
 const grad=ctx.createLinearGradient(0,0,0,1350);grad.addColorStop(0,'#344636');grad.addColorStop(1,'#101d16');
 ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1350);
 rounded(22,22,1036,1306,34,null,'#ae8a48');rounded(43,43,994,170,22,'#283b2e','#a48148');
 text('BUILDER’S SKETCHBOOK  /  '+frames[mode],72,87,'800 20px system-ui','#edc477');
 wrap(title,70,151,934,48,2,'bold 52px Georgia');
 const h=({launch:850,tutorial:630,lab:740,stats:535})[mode];
 const ready=artBox(231,h);
 if(!ready)text('Select or import artwork to complete this frame.',80,281,'500 23px system-ui','#aab9a5');
 if(mode==='tutorial'){
  card(879,'01 / MECHANIC',clean(concept.mechanic,230)||'Describe what activates this concept.',136);
  card(1028,'02 / COUNTERPLAY',clean(concept.tradeoff,230)||'Show how a player can respond.',136);
 }
 if(mode==='lab'){
  const label='MATERIAL PALETTE  /  WARM DAYLIGHT';
  card(990,'RESEARCH NOTE',clean(concept.mechanic,230)||'Use the four-angle sheet to check the same silhouette and footprint from every side.',136);
  text(label,58,1170,'800 18px system-ui','#edc477');swatches.forEach((c,i)=>rounded(56+i*59,1184,48,26,5,c,'#d1bf91'));
 }
 if(mode==='stats'){
  text('PROPOSED VALUES  /  NOT OFFICIAL GAME STATS',55,808,'800 20px system-ui','#edc477');
  const values=stats.value.split(/\r?\n/).map(x=>clean(x,64)).filter(Boolean).slice(0,4);
  (values.length?values:['Add a value to compare during playtesting.']).forEach((value,i)=>{
   rounded(55,834+i*76,970,64,12,'#263b2f','#55674d');wrap(value,76,875+i*76,918,25,1,'650 26px system-ui');
  });
 }
 if(mode==='launch')card(1100,clean(concept.category,42).toUpperCase()||'NEW FAN CONCEPT',clean(concept.mechanic,230)||'An original concept for the village.',136);
 text('UNOFFICIAL FAN CONCEPT  /  NOT ENDORSED BY SUPERCELL',55,1289,'700 18px system-ui','#d9cba8');
 $('game-frame-download').disabled=!ready;
}
form.onchange=draw;stats.oninput=draw;
art.addEventListener('load',draw);art.addEventListener('error',draw);
new MutationObserver(draw).observe(art,{attributes:true,attributeFilter:['src']});
window.addEventListener('sketchbook:media-concept',({detail})=>{concept=detail||{};stats.value=sampleStats(concept).join('\n');draw();});
$('game-frame-download').onclick=()=>{
 if($('game-frame-download').disabled)return;
 canvas.toBlob(blob=>{
  if(!blob){$('game-frame-status').textContent='This browser could not export the frame.';return;}
  const href=URL.createObjectURL(blob),link=document.createElement('a');
  const title=clean(concept.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'concept';
  link.href=href;link.download=title+'-'+form.value+'-fan-concept.png';link.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
  $('game-frame-status').textContent='Frame exported as PNG.';
 },'image/png');
};
draw();
