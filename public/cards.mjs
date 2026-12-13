export function cards(x,box){
 const d=document.createElement('details')
 d.innerHTML='<summary>Social card studio</summary><div class="composer"><canvas width="1080" height="1920" aria-label="Card preview"></canvas><div><label>Artwork<input type="file" accept="image/png,image/jpeg,image/webp"></label><label>Format<select><option>Reel cover</option><option>Story · teaser</option><option>Story · reveal</option><option>Story · vote</option><option>WhatsApp square</option><option>Instagram portrait</option></select></label><label>Overlay<textarea maxlength="150" rows="3"></textarea></label><button type="button">Export PNG</button><p class="quiet">Artwork stays in this session. Export before switching drafts.</p></div></div>'
 box.append(d)
 const q=s=>d.querySelector(s),a=q('canvas'),g=a.getContext('2d'),select=q('select'),field=q('textarea')
 let img
 function draw(){
 const k=select.selectedIndex,h=a.height=k===4?1080:k===5?1350:1920
 const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#153552');bg.addColorStop(.6,'#237770');bg.addColorStop(1,'#10243c');g.fillStyle=bg;g.fillRect(0,0,1080,h)
 if(img){const r=Math.min(1080/img.width,h/img.height),w=img.width*r,b=img.height*r;g.drawImage(img,(1080-w)/2,(h-b)/2,w,b)}
 else{g.strokeStyle='#ffffff14';g.lineWidth=3;for(let i=-2000;i<3000;i+=96){g.beginPath();g.moveTo(0,i);g.lineTo(1080,i+540);g.moveTo(0,i);g.lineTo(1080,i-540);g.stroke()}}
 const fade=g.createLinearGradient(0,h*.48,0,h);fade.addColorStop(0,'#0c142000');fade.addColorStop(.65,'#0c1420ed');g.fillStyle=fade;g.fillRect(0,h*.48,1080,h*.52)
 g.textAlign='center';g.lineJoin='round'
 function line(t,y,size,color){g.font='900 '+size+'px Arial';g.lineWidth=size*.13;g.strokeStyle='#11192b';g.strokeText(t,540,y,880);g.fillStyle=color;g.fillText(t,540,y,880)}
 line('BUILDER’S SKETCHBOOK   /   FAN CONCEPT',h*.15,36,'#ffda68')
 line(x.name,h*.68,84,'white')
 let rows=[''];g.font='900 44px Arial'
 for(const w of field.value.split(/\s+/)){let j=rows.length-1;if(rows[j]&&g.measureText(rows[j]+' '+w).width>850)rows.push(w);else rows[j]+=' '+w}
 const size=Math.min(44,h*.16/rows.length)
 rows.forEach((r,j)=>line(r.trim(),h*.70+size*(j+1)*1.1,size,'#ffdb74'))
 }
 select.onchange=()=>{const k=select.selectedIndex;field.value=([x.category,...(x.beats||['What if?',x.category,'Would you add it?']), 'Would you add it?',x.category][k]);draw()}
 field.oninput=draw
 q('input').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{img=await createImageBitmap(f);draw()}catch{alert('Choose a readable PNG, JPEG or WebP.')}}
 q('button').onclick=()=>{const l=document.createElement('a');l.download=x.name+'-'+select.value+'.png';l.href=a.toDataURL();l.click()}
 select.onchange()
}
