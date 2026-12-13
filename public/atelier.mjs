const $=id=>document.getElementById(id),q=s=>document.querySelector('#art-pane '+s)
const form=q('.artwork-form'),result=q('.artwork-result'),layout=q('.artwork-layout'),brief=$('artwork-prompt'),format=$('artwork-format'),view=$('artwork-view'),bg=$('artwork-bg')
const side=document.createElement('aside')
side.className='direction'
layout.append(side)
function field(where,id,label,values){
 const wrap=document.createElement('div'),l=document.createElement('label'),s=document.createElement('select')
 s.id=id;l.htmlFor=id;l.textContent=label
 for(const [key,text] of Object.entries(values))s.add(new Option(text,key))
 wrap.append(l,s);where.append(wrap);return s
}
function heading(parent,text){
 const h=document.createElement('h3');h.textContent=text;parent.append(h)
}
const trigger=()=>brief.dispatchEvent(new Event('input'))
const row=document.createElement('div')
form.prepend(row)
const intent=field(row,'intent','Workflow',{create:'Create a concept',redesign:'Redesign an existing concept'})
const kind=field(row,'kind','Subject',{auto:'Auto detect',character:'Troop or hero',skin:'Skin',building:'Building',item:'Spell or equipment',creature:'Creature'})
const keep=document.createElement('textarea')
keep.placeholder='Keep the silhouette and colors. Change the outfit…';keep.rows=2;keep.maxLength=180;keep.hidden=true;keep.setAttribute('aria-label','Redesign instructions')
brief.after(keep)
format.replaceChildren(...Object.entries({promo:'Promotional key art',launch:'Village asset',turnaround:'Four-view sheet',blueprint:'Pose blueprint'}).map(([k,t])=>new Option(t,k)))
view.replaceChildren(...Object.entries({auto:'Art director',low:'Low hero angle',three:'Eye-level ¾',village:'Village · 35°',front:'Front',side:'Profile',rear:'Back',high:'Overhead · 65°'}).map(([k,t])=>new Option(t,k)))
bg.replaceChildren(...Object.entries({auto:'Match composition',valley:'Sunny valley',dusk:'Sunset village',scene:'Ivory studio',blue:'Indigo gradient',transparent:'Transparent PNG'}).map(([k,t])=>new Option(t,k)))
const fold=q('.artwork-form .fold'),model=$('artwork-model').parentElement
row.append(format.parentElement)
const ratio=field(row,'ratio','Canvas',{feed:'4:5 · Feed',portrait:'9:16 · Story',square:'1:1 · Square',landscape:'16:9 · Wide'})
heading(side,'Pose & camera')
const poses={
 auto:['Auto','Choose the clearest silhouette for the role.'],
 stand:['Ready','Feet planted wide, weight on the back foot, shoulders turned toward camera, relaxed open hands.'],
 run:['Rush','Forward lean, one knee high, opposite arm leads, rear foot trails in a continuous diagonal.'],
 jump:['Leap','Airborne apex, knees tucked at different heights, arms spread in a broad V. Ground shadow separated.'],
 win:['Victory','Lift one fist above the head, chest high, opposite hand on hip, triumphant grin.'],
 cast:['Cast','Wide stance, one hand reaching forward, opposite elbow bent, focused gaze follows the fingertips.'],
 crouch:['Crouch','Deep bent stance, torso forward, one hand low for balance, eyes up.'],
 turn:['Look back','Back three-quarter stance, face turned over the shoulder, weight on one leg.']
}
const lines=[
'M12 38L28 16L44 38 M17 22L28 16L40 24','M10 44L20 30L28 27L36 30L45 44 M12 30L17 19L38 19L44 29 M28 16V28',
'M7 39L20 34L26 27L42 26L38 40 M9 23L21 19L34 16L44 23L50 13 M33 15L26 27',
'M8 37L16 26L28 31L40 23L47 34 M9 7L19 18L37 18L47 7 M28 16V31',
'M13 44L28 29L42 44 M20 25L13 21L21 17L36 17L43 4 M28 16V29',
'M6 44L24 29L35 33L46 44 M12 12L15 23L28 17L49 18 M28 17L24 29',
'M7 44L19 34L27 34L40 24L47 44 M8 24L30 22L38 29L33 41 M31 21L27 34',
'M14 44L28 29L33 44 M13 30L18 20L34 17L43 27 M25 17L28 29']
const grid=document.createElement('div');grid.className='pose-grid';side.append(grid)
let pose='auto',busy=false
Object.entries(poses).forEach(([key,[label]],i)=>{
 const b=document.createElement('button');b.type='button';b.title=poses[key][1]
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 56 50" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="'+lines[i]+'"/><circle fill="currentColor" stroke="none" cx="'+[28,28,36,28,27,28,34,22][i]+'" cy="'+[8,9,9,9,9,9,14,10][i]+'" r="6"/></svg>'+label
 b.dataset.pose=key;b.onclick=()=>{pose=key;trigger()};grid.append(b)
})
side.append(view.parentElement)
const facing=field(side,'facing','Direction',{auto:'Natural',left:'Screen left',right:'Screen right',center:'Toward viewer'})
const crop=field(side,'crop','Framing',{full:'Full subject',medium:'Waist up',close:'Close detail',space:'Leave title space'})
heading(side,'Surface & light')
const finish=field(side,'finish','Finish',{auto:'Clash · polished 3D',clay:'Soft sculpted clay',paint:'Hand-painted miniature',custom:'Follow my brief'})
const light=field(side,'light','Lighting',{auto:'Warm daylight',gold:'Golden hour',ice:'Cool moonlight',studio:'Softbox',fire:'Forge glow'})
const palette=field(side,'palette','Palette',{auto:'From concept',classic:'Grass · gold · royal blue',ember:'Charcoal · copper · ember',frost:'Slate · ice · silver',magic:'Midnight · orchid · cyan'})
side.append(bg.parentElement)
const reset=document.createElement('button');reset.textContent='Reset art direction';reset.onclick=()=>{mood.selectedIndex=0;avoid.value=keep.value="";for(const s of [...row.querySelectorAll('select'),...side.querySelectorAll('select')])s.selectedIndex=0;pose='auto';trigger()};side.append(reset)
const extra=document.createElement('details');extra.innerHTML='<summary>Fine controls</summary>'
const mood=field(extra,'mood','Expression',{auto:'Match pose',grin:'Confident grin',focus:'Focused stare',wonder:'Wide-eyed surprise',proud:'Proud smile'})
const avoid=document.createElement('input');avoid.placeholder='Exclude details…';avoid.maxLength=120;avoid.setAttribute('aria-label','Exclude details');extra.append(avoid)
side.insertBefore(extra,reset)
form.insertBefore(model,fold);model.after($('artwork-model-note'));fold.remove()
const guide=document.createElement('div');guide.className='art-meta';result.prepend(guide)
const refs=document.createElement('details')
refs.innerHTML='<summary>Pose references</summary><div class="gallery">'+['wizard','goblin','archer'].map((n,i)=>'<button data-pick="'+['cast','run','stand'][i]+'"><img src="coc-render-home-village-troop-'+n+'.png" alt="'+n+'">'+['Cast','Rush','Ready'][i]+'</button>').join('')+'</div><small>Official Fan Kit references © Supercell. Select a pose to apply its direction. Reference images stay here.</small>'
result.append(refs)
for(const b of refs.querySelectorAll('button'))b.onclick=()=>{if(!busy){pose=b.dataset.pick;kind.value='character';trigger()}}
const note=document.createElement('p');note.className='note';brief.after(note)
const copy=document.createElement('button');copy.textContent='Copy render prompt';copy.onclick=async()=>{try{await navigator.clipboard.writeText($('artwork-prompt-preview').textContent);copy.textContent='Copied'}catch{copy.textContent='Select the instructions to copy'}};$('artwork-instructions').append(copy)
for(const input of [intent,kind,ratio,facing,crop,finish,light,palette,mood,avoid,keep])input.addEventListener('input',trigger)
function subject(concept){
 if(kind.value!=='auto')return kind.value
 const t=(concept?.category||'')+' '+brief.value
 return /skin\b/i.test(t)?'skin':/building|tower|defen[cs]e|trap|hut|forge|lantern|shrine|mill|mine\b|decoration/i.test(t)?'building':/spell|equipment|potion|amulet/i.test(t)?'item':/dragon|beast|creature|pet\b/i.test(t)?'creature':'character'
}
const chosen=s=>s.selectedOptions[0].textContent
const getRatio=()=>format.value==='turnaround'?'landscape':ratio.value
function update(concept,locked){
 busy=locked
 const cat=subject(concept),rig=['character','skin','creature'].includes(cat),sheet=format.value==='turnaround'
 for(const s of [...side.querySelectorAll('select,button,input'),intent,kind,keep,ratio])s.disabled=locked
 for(const b of grid.children){b.setAttribute('aria-pressed',String(b.dataset.pose===pose));b.disabled=locked||!rig||sheet}
 grid.hidden=!rig||sheet
 for(const opt of crop.options)opt.disabled=sheet; mood.disabled=locked||!rig||sheet;crop.disabled=locked||sheet;facing.disabled=locked||sheet;ratio.disabled=locked||sheet
 keep.hidden=intent.value!=='redesign';copy.textContent='Copy render prompt'
 guide.textContent=(sheet?'16:9':chosen(ratio).split(' ')[0])+'   /   '+chosen(format)+'   /   '+cat
 note.textContent=brief.value?'Settings update the prompt. Generate to see a new image.':'Start with a short description or load the example.'
}
function compose(input,concept,enhance,notes){
 const cat=subject(concept),rig=['character','skin','creature'].includes(cat),sheet=format.value==='turnaround',blue=format.value==='blueprint',village=format.value==='launch'
 const a=view.value==='auto'?(village||cat==='building'?'village':rig?'low':'three'):view.value
 const camera={low:'Heroic low 3/4 camera, 12 degrees up, 50mm.',three:'Eye level, 3/4 view, 55mm.',front:'Front orthographic view.',side:'Side profile, orthographic.',rear:'Rear orthographic view.',village:'Raised 35-degree isometric village view.',high:'High 65-degree overhead camera.'}[a]
 const subjectNotes={character:'Bold brows, compact heroic anatomy, chunky hands, clear limb gaps.',skin:'Keep base anatomy, face and proportions. Only costume and trim change.',building:'Square footprint, tiered mass, oversized working feature, broad roof bevels.',item:'One inventory object, clear contour and one focal detail.',creature:'Preserve species anatomy. Clear head shape, expressive eyes and readable appendages.'}
 const look={auto:'Premium Clash of Clans publicity 3D. Soft sculpted volumes, confident silhouette, smooth bevels. Matte fabric folds, warm skin bounce, crisp metal edges where present.',clay:'Premium handmade clay miniature, satin finish, thick rounded edges and subtle tool marks.',paint:'Hand-painted Clash village miniature with broad value planes and soft edge wear.',custom:'Follow the requested medium and style.'}
 const lights={auto:'Warm upper-left sunlight, cool skylight, thin bright rim and soft contact shadows.',gold:'Amber sunset from behind, peach bounce and violet shadows.',ice:'Blue moon rim, pale cyan fill, deep indigo shadows.',studio:'Large overhead softbox, gentle side fill, clean contact shadows.',fire:'Amber underlight, cool rim and deep red bounce.'}
 const back={valley:'Defocused green Clash valley, blue sky, distant soft cliffs.',dusk:'Soft distant village roofs at sunset.',blue:'Indigo radial studio sweep.',scene:'Warm ivory studio sweep.',transparent:'Solid #FF00FF everywhere outside the silhouette. No magenta on subject.'}
 const chosenPose=pose==='auto'?(village?'stand':/magic|wizard|cast\b/i.test(input)?'cast':/run|rush|sprint/i.test(input)?'run':/victor|celebrat/i.test(input)?'win':'auto'):pose
 const scene=bg.value==='auto'?(blue?'Deep blue construction grid.':village?'Single grass tile with all corners visible.':sheet?'Neutral grey studio.':back.valley):back[bg.value]
 const framing={full:'Full subject, generous margins.',medium:rig?'Waist-up crop.':'Tight three-quarter crop.',close:'Macro detail crop.',space:'Full subject in lower two thirds, empty sky above.'}[crop.value]
 const parts=[intent.value==='redesign'?'Reimagine '+(concept?.name||'the described design')+'. Preserve identifiers. '+keep.value.slice(0,130):'Original fan '+cat+' '+(concept?.id!=='manual'?concept?.name||'':'')+'.',
 blue?'White blueprint linework, dashed construction arcs and alignment axes.':look[finish.value],subjectNotes[cat],
 sheet?'2x2 aligned turnaround: 3/4, front, side, back. Identical scale, colors and pose.':camera+' '+framing,
 !sheet&&rig?poses[chosenPose][1]+(mood.value!=='auto'?' '+chosen(mood)+'.':''):'',
 !sheet&&facing.value!=='auto'?chosen(facing)+'.':'',
 blue?'':lights[light.value],palette.value==='auto'?'Preserve specified hues. Saturated local color, one accent.':'Palette: '+chosen(palette)+'.',scene,
 enhance?(/ember|fire|molten/i.test(input)?'Glow only inside seams, dark silhouette. ': /ice|frost/i.test(input)?'Clear ice facets, opaque frosted tips. ':'')+'Strong value grouping, dark contact seams, selective edge glints.':'',
 'No text, logos, HUD, extra subjects.'+(avoid.value?' Avoid '+avoid.value.slice(0,85):'')].filter(Boolean)
 const first=parts.shift();let end=parts.join(' ');if(enhance&&notes){for(const line of notes(input,cat,cat==='building',cat==='item',format.value,concept?.theme).slice(1)){if(first.length+input.length+end.length+line.length<1390)end+=' '+line}}const room=1397-first.length-end.length
 const clean=input.replace(/\s+/g,' ').trim()
 const briefText=clean.length>room?clean.slice(0,Math.floor(room*.7)-2)+'…'+clean.slice(-Math.floor(room*.3)):clean
 note.textContent=clean.length>room?'Long brief condensed for the renderer. Review below.':'Ready to render · '+(first.length+end.length+briefText.length+2)+' / 1400 characters'
 return [first,briefText,end].join(' ').slice(0,1400)
}
window.atelier={ratio:getRatio,update,compose}

const zoom=document.createElement('dialog')
zoom.style.cssText='padding:8px;border:none;background:#192230;border-radius:16px;max-width:94vw'
zoom.innerHTML='<img style="display:block;max-height:84vh;max-width:90vw;object-fit:contain" alt="Full size artwork"><button style="margin:8px">Close preview</button>'
document.body.append(zoom)
zoom.onclick=()=>zoom.close()
$('artwork-image').onclick=()=>{zoom.firstElementChild.src=$('artwork-image').src;zoom.showModal()}
