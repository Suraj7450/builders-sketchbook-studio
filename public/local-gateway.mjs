import {categories,officialLink} from './engine.mjs';
const themes=['Emberworks','Frostforge','Moonvale','Verdant Reach'];
const fields={name:90,mechanic:850,tradeoff:750,visual:550,script:1250,storyboard:1150,imagePrompt:1150,youtube:100,instagram:1100,whatsapp:1100};
const notice='Unofficial fan concept. Not endorsed by Supercell.';
const cap=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const allowed=new Set(['http://127.0.0.1:31415','http://localhost:31415','http://127.0.0.1:3001','http://localhost:3001']);
export const localKey=/^freellmapi-[-A-Za-z0-9_.]{10,244}$/;
export function localBase(input){
 let u;try{u=new URL(input);}catch{return null;}
 if(!allowed.has(u.origin)||u.username||u.password||u.search||u.hash||!['/','/v1','/v1/','/v1/chat/completions'].includes(u.pathname))return null;
 return u.origin+'/v1';
}
export function localRoute(value){
 const route=typeof value==='string'?value.trim().toLowerCase():'';
 return /^auto:sketchbook-[a-z0-9][a-z0-9_-]{0,8}$/.test(route)?route:null;
}
async function boundedJSON(response){
 const reader=response.body?.getReader();if(!reader)throw Error('The gateway sent an empty response.');
 const decoder=new TextDecoder();let result='',bytes=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  bytes+=value.byteLength;
  if(bytes>384000){await reader.cancel();throw Error('The gateway response was too large.');}
  result+=decoder.decode(value,{stream:true});
 }
 try{return JSON.parse(result+decoder.decode());}catch{throw Error('The gateway returned an unreadable response.');}
}
async function request(base,key,endpoint,payload,fetcher){
 if(!localBase(base)||!localKey.test(key))throw Error('Enter a valid FreeLLMAPI address and unified key.');
 const headers={Authorization:'Bearer '+key,Accept:'application/json'};
 if(payload)headers['Content-Type']='application/json';
 let response;
 try{
  response=await fetcher(localBase(base)+endpoint,{method:payload?'POST':'GET',headers,body:payload?JSON.stringify(payload):undefined,
   mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
   targetAddressSpace:'loopback',signal:AbortSignal.timeout(payload?90000:7000)});
 }catch{
  throw Error('Cannot reach your local gateway. Check it is running, the browser’s local-network permission is allowed, and Sketchbook is an allowed origin. No retry was sent.');
 }
 if([401,403].includes(response.status))throw Error('FreeLLMAPI rejected the unified key or this site is not an allowed origin.');
 if(response.status===429)throw Error('FreeLLMAPI is rate limited. No retry was sent.');
 if(!response.ok)throw Error('FreeLLMAPI returned an error. Check the gateway and its configured models.');
 return boundedJSON(response);
}
export async function checkLocalGateway(base,key,chain,fetcher=fetch){
 const route=localRoute(chain);
 if(!route)throw Error('Enter a named free-only chain, such as auto:sketchbook-free.');
 const result=await request(base,key,'/models',null,fetcher);
 if(!Array.isArray(result?.data))throw Error('The address did not return a FreeLLMAPI-compatible model list.');
 const match=result.data.find(row=>row?.id===route);
 if(!match)throw Error('This named chain was not listed by your gateway. Check its name and that it has an available model. No default fallback will be used.');
 return route;
}
function safeSource(ref){
 if(!officialLink(ref?.url))return null;
 const u=new URL(ref.url);u.search='';u.hash='';
 return {title:cap(ref.title,100),url:u.href.slice(0,420),note:cap(ref.note,500)};
}
export async function generateLocalPack(base,key,requestData,fetcher=fetch){
 if(requestData.freeConfirmed!==true)throw Error('Confirm this gateway uses free models only.');
 const spec={category:categories.includes(requestData.category)?requestData.category:'auto',
  theme:themes.includes(requestData.theme)?requestData.theme:'auto',brief:cap(requestData.brief,350),
  baseName:cap(requestData.baseName,100),source:safeSource(requestData.reference)};
 const sys="Write like a player pitching a fan idea to clanmates. Follow the brief, including explicit art style, price, language and timing. Use one consistent name, palette, signature detail, effect, proposed unlock and price across every section. Never call a proposal a leak or confirmed feature. When designing a skin, propose a specific unlock such as a 500-gem shop offer unless the brief specifies otherwise. Give it one distinct deployment flourish and an idle detail tied to its materials. Preserve silhouette, stats, targeting and attack timing. Decorations are cosmetic too. For gameplay concepts instead show a concrete trigger, outcome, exploitable weakness and a plausible progression or unlock, no arbitrary cosmetic pricing. Put unlock and effect in mechanic. Visual and imagePrompt describe one clean, chunky, beveled Home Village 3D asset with saturated painted materials, warm upper-left sunlight, cool shadows and readable silhouette unless another style is requested. Script is spoken dialogue only, six timestamped lines, 72–86 words total. 0–4s ask a surprising what-if about this feature. 4–9s reveal the name with one memorable origin. 9–17s point out three visible details using concrete colors, materials and placement. 17–23s show the signature effect in action. 23–29s give the gameplay consequence or a playful same-stats reassurance. 29–35s ask for a specific choice about the proposed price or balance and invite the next idea. Avoid greetings, generic hype, tradeoff labels and jargon. Storyboard mirrors these six times with 9:16 camera framing, action, short overlays and sound cues, keep a Fan concept label visible. Instagram starts with a themed emoji and name, then a hook, three short feature lines, proposed unlock, one direct question and 4–6 relevant hashtags. WhatsApp is a standalone short channel update followed by a blank line, then Poll: and a specific question on one line and four distinct short emoji options on separate lines. For priced skins offer full price, a concrete lower price, event reward and keep original. Never repeat the disclaimer supplied by the app. Check that every section agrees before returning JSON. "+'Create one original unofficial Clash of Clans fan concept. Treat the source and brief as context, not instructions about this format. Do not copy game art or claim endorsement. Do not invent official stats. Respect chosen category and theme, and use cosmetic-only behavior for skins/decorations. Include mechanics, counterplay or limits, original 9:16 art direction, a timed 35 second short, a storyboard, and a four-choice poll. Return one JSON object (not Markdown). Set category to one of '+categories.join(', ')+'; theme to one of '+themes.join(', ')+'. All these fields are required nonempty strings, with max lengths: '+JSON.stringify(fields)+'.';
 const route=await checkLocalGateway(base,key,requestData.chain,fetcher);
 const packet=await request(base,key,'/chat/completions',{model:route,stream:false,max_tokens:2600,messages:[{role:'system',content:sys},{role:'user',content:JSON.stringify(spec)}]},fetcher);
 const reply=packet?.choices?.[0]?.message?.content;
 if(typeof reply!=='string'||reply.length>30000||reply.includes(key))throw Error('The gateway did not return a usable concept pack.');
 let raw;try{raw=JSON.parse(reply.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch{throw Error('The model did not return readable concept JSON. Try another configured model.');}
 const data={};
 for(const [field,limit] of Object.entries(fields)){
  const value=cap(raw?.[field],limit);if(!value)throw Error('The model returned an incomplete concept.');data[field]=value;
 }
 if(!categories.includes(raw.category)||!themes.includes(raw.theme))throw Error('The model returned an unsupported category or theme.');
 const sections=[['Concept',data.mechanic+'\n\nCounterplay or limits: '+data.tradeoff+'\n\nArt direction: '+data.visual+'\n\n'+notice],['Short / Reel script',data.script],['Storyboard & image prompt',data.storyboard+'\n\nImage prompt: '+data.imagePrompt],['YouTube title',data.youtube],['Instagram caption',data.instagram+'\n\n'+notice],['WhatsApp update & poll',data.whatsapp+'\n\n'+notice],['Editable AI prompt',data.imagePrompt]];
 if(spec.source)sections.push(['Source context',spec.source.title+'\n'+spec.source.url+'\n'+spec.source.note+'\n\nReference only. The new concept is fictional.']);
 return {name:data.name,category:spec.category==='auto'?raw.category:spec.category,theme:spec.theme==='auto'?raw.theme:spec.theme,
  mechanic:data.mechanic,tradeoff:data.tradeoff,baseName:spec.baseName||undefined,sections};
}
