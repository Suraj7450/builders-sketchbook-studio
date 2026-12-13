
const profiles={
Building:['Square plinth aligned to the grass grid, broad base blocks, one oversized working feature above the roofline. Show the function through its shape.','Give it one visible charge per battle. Can a small opening push draw it out?'],
'Merged defense':['Fuse two distinct base shapes on one foundation. Keep both parent motifs readable under a single crown.','Trade two coverage zones for one. Try approaching from opposite sides.'],
Troop:['Compact body, oversized expressive face and hands, grounded feet. Show its job through one prop and a clear stride.','Test a small group first. Would spreading targets out weaken it?'],
Hero:['Strong brow, wide stance and one iconic accessory. Keep the face readable from above.','Try one manual activation. What happens if the player triggers it early?'],
'Hero equipment':['One exaggerated wearable with thick fittings. Show attachment and relative scale on a neutral armature.','Test the loadout slot cost against a more reliable passive option.'],
Spell:['Thick glass bottle, cork, saturated liquid and one simple emblem. Pair with a separate overhead radius study.','Try a fixed area with no stacking. Can targets leave before the final tick?'],
Decoration:['One playful landmark on a small grass patch, with a readable idle pose.','Cosmetic only. Keep paths and nearby units visible.'],
Event:['A temporary village stall, chunky token and clear reward object.','Offer a catch-up task so a missed day does not lock the reward.'],
'Game mode':['Wide overhead arena with two readable routes, a central objective and clear team colors.','Mirror both starting positions and test a tie at the timer.']
}
export function buildPack(x,i,brief,ref,reused){
 const {name:n,category:c,theme:t,mechanic:m}=x
 const skin=/skin/i.test(c), cosmetic=skin||c==='Decoration'
 const [shape,test]=profiles[c]||['Preserve the underlying proportions and pose. Change fabric, trim and one signature accessory.','Cosmetic only. Preserve gameplay timing and silhouette recognition.']
 const limit=i.limit||(brief||i.name?test:x.tradeoff)
 const label='Unofficial fan concept • Builder’s Sketchbook'
 const notice='This material is unofficial and is not endorsed by Supercell. For more information see Supercell’s Fan Content Policy at https://supercell.com/en/fan-content-policy/'
 const poll=cosmetic?'Which finish would you pick?':'Would this fit your village?'
 const answers=cosmetic?'Polished gold / Weathered steel':'Keep it / Rework it / Pass'
 const palette=t && t !== 'auto' ? t : 'gold trim, painted timber, slate stone, lime grass and a single saturated accent'
 const style=i.style==='Custom'&&i.custom?i.custom:`Match the current Clash of Clans Home Village art direction. ${i.style?.includes('portrait')?'Promotional close-up, slight low angle, airy village backdrop, bright sky and a fine warm rim.':'In-game three-quarter view from above, near orthographic, diamond grass grid, parallel edges, two sides and top visible. No horizon. Match neighboring tile scale.'}
${shape}
Sculpt broad chunky forms with generous bevels. Use ${palette}. Separate painted wood grain, matte stone and metal with broad highlight bands. Use one small high-chroma functional accent. Warm sun from upper left, cool violet bounce on shaded planes, short soft shadow to lower right, dark contact seams. Bright, playful, tactile. Keep the silhouette distinct at 96 px. Avoid realistic grit, cinematic haze, neon bloom, thin ornamental noise, blueprint paper and unrelated fantasy styling.
${i.custom||''}`
 const art=`Create one finished still of “${n}”, an original Clash of Clans fan ${c.toLowerCase()}. Creator idea: ${m}
${style}
Keep creator details above generic defaults. Use the supplied game reference for proportions and lighting when available. Reference notes: ${ref.note}
Vertical 9:16. Center the complete subject in the middle 55% with open space above and below. No lettering, HUD, watermarks or logos. Original design, no extracted sprites.`
 const short=m.length>115?m.slice(0,112).replace(/\s+\S*$/,'')+'…':m
 const hook=cosmetic?'Would you equip this look?':'What if Clash added '+n+'?'
 const detail=cosmetic?'Zoom in on the signature detail.':'Show the trigger, then the result in the same frame.'
 const beats=[hook,short,poll]
 const sections=[
 ['Concept & balance',m+'\n\nProposed design check\n'+limit+'\n\nShape study\n'+shape+'\n\nPalette · '+palette],
 ['Image prompt · main reveal',art],
 ['Image prompts · matching stills',art+'\n\nGenerate each separately using the approved main render as image reference. Lock lens, scale, colors and proportions.\n1. Clean idle silhouette on uncluttered turf.\n2. '+detail+' Keep the focal point bright and the background quiet.\n3. '+(cosmetic?'Show a second finish with identical geometry.':'Illustrate this test case without labels: '+limit)],
 ['Reel · 20 seconds',`Keep “Fan concept” visible throughout.\n0–3s · Tight crop on the signature feature. “${hook}”\n3–6s · Cut to the full view. Title overlay: ${n}\n6–14s · ${detail} Voice: “${short}”\n14–18s · Cut to the comparison. ${limit}\n18–20s · Hold on the reveal. “${poll}”\nAudio · Soft wooden tap at reveal, short chime on the change, quiet final beat.`],
 ['Stories · three frames',beats.join('\n')+'\nPoll sticker · '+answers],
 ['Instagram caption',`${hook}\n\n${m}\n\nMy design check · ${limit}\n${poll}\n\n${notice}\n#ClashOfClans #ClashConcept #FanArt`],
 ['WhatsApp Channel',`🛠️ ${n} • Fan idea\n${m}\n\n${limit}\n\n${notice}`],
 ['WhatsApp poll',poll+'\n'+answers.split(' / ').join('\n')],
 ['YouTube Shorts title',(n+' | Clash of Clans fan concept').slice(0,100)],
 ['Posting plan',`Before posting · Compare the artwork at phone size with the source. Check contrast, proposed stats, fan label and music rights.\nLaunch · Post Story 1 as a teaser. Publish the Reel with the reveal cover and Instagram caption.\nAfter the Reel · Post Story 2 and add the native poll to Story 3. Share the square card in your WhatsApp Channel with the update and separate poll.\nNext day · Record votes, saves and watch time. Share the winning change with a revised still.\n\n${notice}`],
 ['Editable AI prompt',art+'\n\nReference: '+ref.url+'\nDevelop the idea into a coherent pitch. Preserve the brief. Resolve any conflicts with this suggested test in favor of the brief: '+limit+' Include '+(cosmetic?'unlock path, two finishes and readability checks.':'trigger, eligible targets, duration, reset, tradeoff, counterplay and a worked scenario. Compare two upgrade stages.')+' Mark invented values as proposals. Write a timed 20-second Reel, three Stories, an Instagram caption and a WhatsApp poll. Label every item unofficial.'],
 ['Source context',ref.title+'\n'+ref.url+'\n'+ref.note+'\nBackground only. The concept is fictional.']
 ]
 return {...x,tradeoff:limit,brief,ref,reused,sections,beats,label}
}

export function enhance(pack,request){
 const n=pack.name||request.baseName||'Village concept'
 const m=pack.mechanic||request.brief||pack.sections.find(s=>s[0]==='Concept')?.[1]||n
 const original=pack.visual||pack.sections.find(s=>s[0]==='Editable AI prompt')?.[1]||''
 const x=buildPack({...pack,name:n,category:pack.category||request.category||'Building',mechanic:m,theme:pack.theme||request.theme},{limit:pack.tradeoff,style:/anime|watercolor|pixel art|photoreal|custom style/i.test(request.brief)?'Custom':undefined,custom:[original,request.brief].filter(Boolean).join('\n')},request.brief,request.reference||{note:'',url:'',title:''},false)
 const visual=(original||m).slice(0,1150)
 const extras=x.sections.filter(([title])=>!['Concept & balance','Editable AI prompt','Source context'].includes(title)&&!pack.sections.some(s=>s[0]===title))
 return {...pack,visual,beats:x.beats,sections:[...pack.sections,...extras]}
}
