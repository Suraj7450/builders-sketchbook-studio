export function visualAction(title){
 if(/source|posting plan/i.test(title))return ''
 if(/script|reel/i.test(title))return 'Generate Reel'
 if(/stories/i.test(title))return 'Generate Story frames'
 if(/youtube/i.test(title))return 'Generate thumbnail'
 if(/whatsapp|instagram/i.test(title))return 'Generate post image'
 if(/storyboard|stills/i.test(title))return 'Generate stills'
 return 'Generate image'
}
const timing=/^\s*\[?(?:(\d{1,3}):)?(\d{1,3})\s*[-\u2013\u2014]\s*(?:(\d{1,3}):)?(\d{1,3})(?![\d:])\s*s?\]?\s*[\u00b7:\u2014-]?\s*/i
export function visualJob({title,value},entry){
 const reel=/script|reel/i.test(title),story=/stories/i.test(title)
 const format=/whatsapp/i.test(title)?'square':/instagram/i.test(title)?'post':/youtube/i.test(title)&&!/short/i.test(title)?'wide':'vertical'
 const lines=value.split(/\n+/).map(s=>s.trim()).filter(s=>s&&!/^poll sticker|^unofficial|^this material|^#/i.test(s))
 let frames
 if(reel){
  const timed=lines.filter(l=>timing.test(l))
  frames=(timed.length?timed:lines).flatMap(l=>{
   const match=l.match(timing),text=l.replace(timing,'')
   const parts=text.match(/.{1,94}(?:\s|$)|\S+/g)||[text]
   const start=match ? Number(match[1] || 0)*60+Number(match[2]) : 0
   const end=match ? Number(match[3] || 0)*60+Number(match[4]) : 5
   const duration=Math.max(1,Math.min(15,end-start))
   return parts.map(t=>({text:t.trim(),seconds:duration/parts.length}))
  }).slice(0,24)
 }else frames=(story?lines.slice(0,3):[/prompt|concept|storyboard|stills/i.test(title)?entry.category:lines.slice(0,2).join(' ')]).map(text=>({text:text.slice(0,150)}))
 if(!frames.length)frames=[{text:entry.name,seconds:5}]
 const direct=/editable|^image prompt|^storyboard & image/i.test(title)
 const detail=direct?value.split(/Image prompt:\s*/i).pop().split('Generate each separately')[0]:entry.prompt
 const cue=direct?'':(' Visual cue for '+title+' (do not draw words): '+lines.map(l=>l.replace(timing,'')).join(' ').slice(0,245))
 return {title,reel,format,frames,prompt:(String(detail||entry.name).slice(0,300)+cue+' '+String(detail||entry.name).slice(300,1050)).slice(0,1400)}
}
