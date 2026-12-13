import {visualAction,visualJob} from './visual-job.mjs';
import {enhance} from './launch.mjs?v=6';import {cards} from './cards.mjs';
import {localBase,localRoute,checkLocalGateway,generateLocalPack} from './local-gateway.mjs?v=6';
import {catalog,categories,packText,officialLink} from './engine.mjs';
import {gameCatalog,officialArtCount,fanKit} from './game-catalog.mjs';
const $=id=>document.getElementById(id);
let account=null;
const accountStorage=(key)=>account?.user?'sketchbook-public-'+account.user.id+':'+key:null;
const read=(key)=>{const scoped=accountStorage(key);try{return scoped?JSON.parse(localStorage.getItem(scoped))||[]:[];}catch{return [];}};
const write=(key,value)=>{const scoped=accountStorage(key);if(!scoped){message('Sign in to save this to your account on this device.');return false;}try{localStorage.setItem(scoped,JSON.stringify(value));return true;}catch{message('This browser could not save it. Download a copy instead.');return false;}};
let drafts=read('sketchbook-drafts-v1'),current=null,base=null;
const gamePageSize=24;let gameLimit=gamePageSize;
function node(tag,t){const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;}
function message(s){$('status').textContent=s;}
const pages=['create','library','drafts'];
function pageFromLocation(){return pages.includes(location.hash.slice(1))?location.hash.slice(1):'create';}
function go(page,{historyEntry=true,focus=false}={}){
 if(!pages.includes(page))return;
 for(const id of pages)$(id).hidden=id!==page;
 for(const b of document.querySelectorAll('nav button[data-page]')){if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 if(page==='create'&&location.hash==='#settings')editIdea();
 if(historyEntry){const url=new URL(location.href);url.hash=page==='create'?'':page;if(url.href!==location.href)history.pushState(null,'',url);}
 message('');if(page==='library')showGame();if(page==='drafts')showDrafts();
 if(focus){$(page+'-title').focus({preventScroll:true});window.scrollTo(0,0);}
}
function button(label,fn){const b=node('button',label);b.type='button';b.onclick=fn;return b;}
function copy(s){navigator.clipboard?.writeText(s).then(()=>message('Copied.'),()=>message('Couldn’t copy here. Select the text or download the pack.'))??message('Copy is unavailable. Download the pack instead.');}
function editIdea(){
 $('return-pack').hidden=!current;
 $('settings').hidden=false;$('pack').closest('.output').hidden=true;$('create-title').textContent='Create a concept'
}
$('return-pack').onclick=()=>{if(current)show(current)};
$('edit-idea').onclick=()=>{editIdea();$('brief').focus()}
function show(x){current=x;$('settings').hidden=true;$('pack').closest('.output').hidden=false;$('create-title').textContent='Your content pack';$('pack').hidden=false;$('result-kind').textContent=(x.baseName?'REDESIGN · '+x.baseName:x.category.toUpperCase())+' · '+x.theme+(x.reused?' · REUSED TEMPLATE':' · FAN CONCEPT');$('result-name').textContent=x.name;$('save').disabled=drafts.some(d=>d.id===x.id);const sections=$('sections');sections.replaceChildren();
const tabs=$('pack-tabs');tabs.replaceChildren()
function group(title){
 if(/reel|script|storyboard/i.test(title))return 'Reel'
 if(/whatsapp|instagram|youtube|stories|posting/i.test(title))return 'Social'
 if(/image|prompt|still/i.test(title))return 'Artwork'
 return 'Concept'
}
const groups=[...new Set(x.sections.map(([title])=>group(title)))]
function select(key){
 for(const el of sections.children)el.hidden=el.dataset.group!==key
 for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===key))
}
for(const key of groups)tabs.append(button(key,()=>select(key)))
if(x.beats&&groups.includes('Social')){cards(x,sections);sections.lastElementChild.dataset.group='Social'}
const opened=new Set()

x.sections.forEach(([title,value],j)=>{const d=node('details');d.dataset.group=group(title);d.open=!opened.has(d.dataset.group);opened.add(d.dataset.group);d.append(node('summary',title));const action=visualAction(title);if(action){const b=button(action,()=>openMedia(x,{title,value:x.sections[j][1]}));b.className='primary';b.style.marginBlock='12px';d.append(b);}if(title==='Editable AI prompt'){const text=node('textarea');text.rows=8;text.value=value;text.setAttribute('aria-label','Edit generated prompt');text.oninput=()=>{x.sections[j][1]=text.value;x.artEdited=true;$('save').disabled=false;};d.append(text,button('Copy prompt',()=>copy(text.value)));}else{const p=node('p',value);p.className='content';d.append(p,button('Copy '+title.toLowerCase(),()=>copy(value)));}sections.append(d);});select(groups[0]);}
function showDrafts(){
 const box=$('draft-list');box.replaceChildren();
 if(!drafts.length){
  const empty=node('div'),action=button('Start a concept',()=>{go('create');$('settings').scrollIntoView({block:'start'});$('brief').focus({preventScroll:true});});
  empty.className='draft-empty';action.className='primary';
  empty.append(glyph('book'),node('h2','No drafts yet'),node('p','Save a concept from the Workbench to pick it up here.'),action);
  box.append(empty);return;
 }
 for(const d of drafts){
  const card=node('article'),kind=node('p',d.category+' · '+d.theme),actions=node('div');
  const open=button('Open draft',()=>{go('create');$('brief').value=d.brief||d.mechanic||'';$('category').value=d.category;$('theme').value=d.theme;setBase(null);show(d);$('result-name').scrollIntoView({block:'start'});$('result-name').focus({preventScroll:true});});
  card.className='draft-card';kind.className='eyebrow';actions.className='draft-actions';open.className='primary';
  actions.append(open,button('Media Studio',()=>openMedia(d)),button('Download',()=>download(d)));
  card.append(kind,node('h3',d.name),actions);box.append(card);
 }
}
function glyph(icon){const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('aria-hidden','true');const u=document.createElementNS(e.namespaceURI,'use');u.setAttribute('href','#i-'+icon);e.append(u);return e;}
const iconMap={'Building':'castle','Merged defense':'castle','Troop':'shield','Spell':'flask','Hero':'crown','Hero equipment':'bolt','Game mode':'mountain','Event':'spark','Hero skin':'crown','Decoration':'spark'};
const searchKey=v=>v.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
function setBase(item){if(item){editIdea();$('pitch-example').open=false;}base=item;$('selected-base').hidden=!item;$('base-name').textContent=item?.name||'';if(item)$('category').value=item.conceptCategory;}
function gameLink(label,url,name){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label+' for '+name);return a;}
function showGame(){
 const words=searchKey($('game-filter').value).split(' ').filter(Boolean);
 const village=$('game-village').value, group=$('game-category').value, artOnly=$('game-art-only').checked;
 const results=gameCatalog.filter(item=>(!group||item.category===group)&&(!village||item.village===village)&&(!artOnly||item.art)&&words.every(word=>searchKey([item.name,item.category,item.village,item.stat,item.note].join(' ')).includes(word)));
 const grid=$('game-items');grid.replaceChildren();
 const visible=results.slice(0,gameLimit);
 $('game-count').textContent=results.length?'Showing '+visible.length+' of '+results.length+' items':'No matching items';
 $('more-game-items').hidden=results.length<=gameLimit;
 if(!results.length){grid.append(node('p','Clear the filters or try a different name.'));return;}
 for(const item of visible){
  const card=node('article'),art=node('div'),content=node('div'),type=node('p',item.category+' · '+item.village),meta=node('div',item.stat),actions=node('div');
  card.className='game-tile';art.className='tile-art';content.className='tile-content';type.className='eyebrow';meta.className='tile-meta';actions.className='tile-actions';
  art.dataset.tone=['Spell','Hero equipment','Hero skin'].includes(item.category)?'violet':['Hero','Event'].includes(item.category)?'amber':'green';
  art.setAttribute('aria-hidden','true');
  const unavailable=()=>{art.classList.remove('tile-official');art.replaceChildren(glyph(iconMap[item.conceptCategory]||'spark'),node('span','No render attached'));};
  if(item.art){
   art.classList.add('tile-official');art.dataset.item=item.id;
   const image=node('img');image.alt='';image.loading='lazy';image.decoding='async';
   image.src=new URL(item.art,import.meta.url).href;
   image.addEventListener('error',unavailable,{once:true});art.append(image);
  }else unavailable();
  const pick=button('Use as base',()=>{setBase(item);go('create');$('settings').scrollIntoView({block:'start'});$('brief').focus({preventScroll:true});});
  pick.setAttribute('aria-label','Use '+item.name+' as base');
  actions.append(pick,gameLink('Game source',item.url,item.name),gameLink('Fan Kit',item.fanKitURL,item.name));
  content.append(type,node('h3',item.name),meta);
  if(item.note)content.append(node('p',item.note));
  content.append(actions);card.append(art,content);grid.append(card);
 }
}
for(const [id,key] of [['game-category','category'],['game-village','village']]){
 const values=[...new Set(gameCatalog.map(x=>x[key]))].sort();
 for(const value of values){const o=node('option',value);o.value=value;$(id).append(o);}
 $(id).onchange=()=>{gameLimit=gamePageSize;showGame();};
}
$('game-filter').oninput=$('game-art-only').onchange=()=>{gameLimit=gamePageSize;showGame();};
$('more-game-items').onclick=()=>{
 const previous=gameLimit;gameLimit+=gamePageSize;showGame();
 $('game-items').children[previous]?.querySelector('button')?.focus();
};
$('catalog-coverage').textContent=gameCatalog.length+' entries · '+officialArtCount+' with official art attached';
const assetTypes=['Characters','Hero Skins','Hero Pets','Hero Equipment','Super Troops','Spells','Buildings','Defences','Siege Machines','Resources','Magic Items','Decorations','Obstacles','Sceneries','Builder Base','Clan Capital','Home Village','Town Hall/Builder Hall/Capital Hall','Guardian','Squads','Seasonal/Temporary Units','Mega Troops','App Icons','Banners','Clan Shields','Clash-A-Rama!','Emotes','Icons','League Icons','Loading Screens','Memes','Music & SFX'];
$('fan-kit-categories').append(gameLink('All game assets',fanKit,'Clash of Clans'));
for(const type of assetTypes)$('fan-kit-categories').append(gameLink(type,fanKit+'?'+new URLSearchParams({'asset-type97':type}),'Clash of Clans'));
let updateFeedLoading=false,updateFeedLoaded=false;
$('game-updates-details').ontoggle=async ()=>{
 if(!$('game-updates-details').open||updateFeedLoading||updateFeedLoaded)return;
 const status=$('game-updates-status');updateFeedLoading=true;status.textContent='Checking official posts…';
 try{
  const data=await api('/api/game-updates');
  for(const item of data.items){
   if(!officialLink(item.url)||typeof item.title!=='string')continue;
   const li=node('li'),link=node('a',item.title);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';li.append(link);$('game-update-list').append(li);
  }
  if(!$('game-update-list').children.length)throw new Error('No current posts');
  status.textContent='Updated '+new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(data.checkedAt))+'.';
  updateFeedLoaded=true;
 }catch{status.textContent='Latest posts are unavailable here right now. The official archive link still works.';}
 finally{updateFeedLoading=false;}
};
$('clear-base').onclick=()=>{setBase(null);$('category').value='auto';$('category').focus();};
$('category').onchange=()=>{if(base&&$('category').value!==base.conceptCategory)setBase(null);};
function download(x){const u=URL.createObjectURL(new Blob([packText(x)],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=u;a.download=x.name.replace(/[^a-z0-9]+/gi,'-')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);message('Pack downloaded.');}
for(let cat of categories){const o=node('option',cat);$('category').append(o);}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>go(b.dataset.page,{focus:true});
function restorePage(){const page=pageFromLocation();if($(page).hidden)go(page,{historyEntry:false});}
window.addEventListener('popstate',restorePage);
window.addEventListener('hashchange',restorePage);
restorePage();
let pending=false,keyBusy=false,localChecking=false;
const providers={
 openrouter:{label:'OpenRouter',url:'https://openrouter.ai/keys',hint:'Free models only.',pattern:/^sk-or-[-A-Za-z0-9_.]{10,}$/},
 pollinations:{label:'Pollinations',url:'https://enter.pollinations.ai/',hint:'Use a capped key restricted to Quest credits.',pattern:/^sk_[-A-Za-z0-9_.]{12,}$/},
 gemini:{label:'Google Gemini',url:'https://aistudio.google.com/api-keys',hint:'Gemini Flash-Lite.',pattern:/^(?:AIza[-A-Za-z0-9_]{20,250}|AQ\.[-A-Za-z0-9_.]{20,253})$/,confirm:'My Gemini project is on the free tier with billing off.'},
 freellmapi:{label:'FreeLLMAPI',hint:'Key stays in this tab.',pattern:/^freellmapi-[-A-Za-z0-9_.]{10,}$/,confirm:'My selected route uses only free models.'}
};
const provider=()=>$('ai-provider').value;
const hasKey=()=>!!account?.keys?.some(k=>k.provider===provider());
function syncKey(){
 const config=providers[provider()],local=provider()==='freellmapi',blocked=!account?.signedIn;
 const validKey=config.pattern.test($('ai-key').value.trim());
 const saved=!local&&hasKey();
 const localReady=local&&validKey&&!!localBase($('local-gateway-url').value)&&!!localRoute($('local-gateway-chain').value);
 $('local-gateway-setup').hidden=!local;
 $('local-gateway-url').disabled=$('local-gateway-chain').disabled=!local||localChecking||pending;
 $('check-local-gateway').disabled=!localReady||blocked||localChecking||pending;
 $('ai-key-label').textContent=local?'Unified API key':'API key';
 $('ai-key').disabled=blocked||keyBusy||localChecking||(pending&&local);
 $('save-ai-key').hidden=local;$('save-ai-key').disabled=local||blocked||keyBusy||!validKey;
 $('remove-ai-key').hidden=!saved;$('remove-ai-key').disabled=keyBusy;
 $('settings').querySelector('.account-bar').hidden=!blocked;
 $('ai-setup').hidden=blocked;
 $('generate-pack').hidden=blocked;
 $('ai-setup').querySelector('summary').textContent='AI provider · '+config.label+((local?localReady:saved)?'':' · Set up to generate');
 $('generate-pack').disabled=pending||keyBusy||blocked||localChecking||!(local?localReady:saved)||!!(config.confirm&&!$('free-confirm').checked);
 $('generate-label').textContent=pending?'Generating with AI…':'Generate content pack';
 $('generate-pack').setAttribute('aria-busy',String(pending));
 $('saved-key-status').textContent=!blocked&&saved?'Key saved and encrypted.':'';
}
function providerChanged(){
 $('ai-key').value='';$('free-confirm').checked=false;$('local-gateway-status').textContent='';
 const p=providers[provider()];$('free-confirm-row').hidden=!p.confirm;$('free-confirm-copy').textContent=p.confirm||'';
 $('ai-provider-note').textContent=p.hint;
 if(p.url){const link=node('a','Get a key ↗');link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';$('ai-provider-note').append(' ',link);}
 syncKey();
}
async function api(url,method='GET',body){
 const options={method,cache:'no-store'};
 if(body!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}
 const r=await fetch(url,options);let data;try{data=await r.json();}catch{throw new Error('The account service is unavailable.');}
 if(!r.ok)throw new Error(data.error||'Could not complete this request.');
 return data;
}
function updateAccountView(){
 $('account-status').textContent=account?.signedIn?'Signed in as '+account.user.display:'Sign in to save keys and generate new concepts.';
 $('nav-login').hidden=!!account?.signedIn;
 $('nav-account').hidden=!account?.signedIn;
 $('account-google').hidden=!!account?.signedIn||account?.googleSignIn!==true;
 $('workbench-sign-in').hidden=!!account?.signedIn;
 if($('login-dialog').open&&!account?.signedIn)updateLoginMode();
 drafts=read('sketchbook-drafts-v1');$('count').textContent=drafts.length;
 if(!$('drafts').hidden)showDrafts();
 syncKey();
}
async function checkAccount(){
 account=await api('/api/account');
 updateAccountView();
}
$('ai-key').oninput=()=>{$('free-confirm').checked=false;$('local-gateway-status').textContent='';syncKey();};
$('local-gateway-url').oninput=$('local-gateway-chain').oninput=()=>{$('free-confirm').checked=false;$('local-gateway-status').textContent='';syncKey();};
$('check-local-gateway').onclick=async()=>{
 if($('check-local-gateway').disabled)return;
 const status=$('local-gateway-status');localChecking=true;status.textContent='Checking the model list…';syncKey();
 try{
  const route=await checkLocalGateway($('local-gateway-url').value,$('ai-key').value.trim(),$('local-gateway-chain').value);
  status.textContent='Connected: '+route+'.';
 }catch(error){status.textContent=error.message;}
 finally{localChecking=false;syncKey();}
};
$('copy-gateway-command').onclick=async()=>{
 const label=$('gateway-copy-status');
 try{await navigator.clipboard.writeText($('gateway-origin-command').textContent);label.textContent='Copied.';}
 catch{label.textContent='Select and copy the command above.';}
};
$('free-confirm').onchange=syncKey;
$('ai-provider').onchange=providerChanged;
window.addEventListener('pagehide',()=>{$('ai-key').value='';});
const loginDialog=$('login-dialog');
let signUpMode=false,emailPending=false;
function loginNotice(message){
 $('login-status').textContent=message;$('login-status').hidden=!message;
}
function showPassword(visible){
 $('login-password').type=visible?'text':'password';
 $('login-password-toggle').textContent=visible?'Hide':'Show';
 $('login-password-toggle').setAttribute('aria-label',visible?'Hide password':'Show password');
}
$('login-password-toggle').onclick=()=>showPassword($('login-password').type==='password');
function updateLoginMode(){
 const locked=signUpMode&&!account?.emailSignup;
 $('login-title').textContent=signUpMode?'Create your account':'Sign in to Sketchbook';
 $('login-intro').textContent=signUpMode?'Start a workspace for your fan concepts.':'Pick up your drafts and connect your providers.';
 $('mode-sign-in').setAttribute('aria-pressed',String(!signUpMode));
 $('mode-sign-up').setAttribute('aria-pressed',String(signUpMode));
 $('login-password').autocomplete=signUpMode?'new-password':'current-password';
 $('login-password').minLength=signUpMode?10:1;
 $('email-auth-submit').textContent=emailPending?'Please wait…':signUpMode?'Create email account':'Sign in with email';
 for(const id of ['login-email','login-password','email-auth-submit','login-password-toggle'])$(id).disabled=emailPending||locked;
 $('mode-sign-in').disabled=$('mode-sign-up').disabled=emailPending;
 $('email-auth-hint').hidden=!signUpMode;
 $('email-auth-hint').textContent=locked?'Email registration is not available yet. You can create an account with a provider above.':'Use at least 10 characters. Open the confirmation link in this browser.';
}
function openLogin(){
 if(loginDialog.open)return;
 signUpMode=false;showPassword(false);loginNotice('');updateLoginMode();loginDialog.showModal();$('login-title').focus({preventScroll:true});
}
$('nav-login').onclick=$('workbench-sign-in').onclick=openLogin;
$('close-login').onclick=()=>loginDialog.close();
loginDialog.addEventListener('close',()=>{$('login-password').value='';showPassword(false);loginNotice('');});
for(const [id,signup] of [['mode-sign-in',false],['mode-sign-up',true]])$(id).onclick=()=>{
 if(emailPending||signUpMode===signup)return;
 signUpMode=signup;$('login-password').value='';showPassword(false);loginNotice('');updateLoginMode();
};
$('email-auth-form').onsubmit=async e=>{
 e.preventDefault();
 if(emailPending||(signUpMode&&!account?.emailSignup))return;
 const email=$('login-email').value,password=$('login-password').value,op=signUpMode?'email-signup':'email-login';
 emailPending=true;loginNotice('');updateLoginMode();
 try{
  const result=await api('/api/account?op='+op,'POST',{email,password});
  if(result.confirmEmail){
   loginNotice('If this address can register, a confirmation link will arrive. Open it in this browser to finish.');
  }else if(result.signedIn){
   await checkAccount();loginDialog.close();$('login-email').value='';$('nav-account').querySelector('summary').focus();
  }
 }catch(ex){loginNotice(ex.message);}
 finally{$('login-password').value='';showPassword(false);emailPending=false;updateLoginMode();}
};
$('nav-account').addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav-account').open){$('nav-account').open=false;$('nav-account').querySelector('summary').focus();}});
document.addEventListener('click',e=>{const menu=$('nav-account');if(menu.open&&!menu.contains(e.target)&&!$('workbench-sign-in').contains(e.target))menu.open=false;});
$('account-sign-out').onclick=async()=>{
 try{await api('/api/account?op=logout','POST',{});location.assign('/');}
 catch(e){$('nav-account-status').hidden=false;$('nav-account-status').textContent=e.message;}
};
$('save-ai-key').onclick=async()=>{
 if($('save-ai-key').disabled)return;
 keyBusy=true;syncKey();
 try{
  await api('/api/keys','POST',{provider:provider(),key:$('ai-key').value.trim()});
  $('ai-key').value='';await checkAccount();$('ai-generation-status').textContent='Key saved. You can remove it at any time.';
 }catch(e){$('ai-generation-status').textContent=e.message;}
 finally {keyBusy=false;syncKey();}
};
$('remove-ai-key').onclick=async()=>{
 if($('remove-ai-key').disabled||!confirm('Remove this saved key from Sketchbook? This does not revoke it at the provider.'))return;
 keyBusy=true;syncKey();
 try{await api('/api/keys','DELETE',{provider:provider()});await checkAccount();$('ai-generation-status').textContent='Saved key removed.';}
 catch(e){$('ai-generation-status').textContent=e.message;}
 finally{keyBusy=false;syncKey();}
};
providerChanged();
checkAccount().then(()=>{const result=new URLSearchParams(location.search).get('signin');if(result==='open'){
 if(!account?.signedIn)openLogin();
 else { $('nav-account').open=true;$('nav-account').querySelector('summary').focus(); }
 const url=new URL(location.href);url.searchParams.delete('signin');history.replaceState(null,'',url);
 }if(result==='failed'){openLogin();loginNotice('Sign-in did not complete. Try again.');}if(result==='unavailable'){openLogin();loginNotice('Google sign-in is not available yet. Choose another option.');}}).catch(error=>{$('account-status').textContent=error.message;});
$('settings').onsubmit=async e=>{
 e.preventDefault();
 if($('generate-pack').disabled)return;
 const note=$('ai-generation-status'),selected=provider();
 pending=true;syncKey();note.textContent='Generating a new concept pack with '+providers[selected].label+'…';
 const record=base?{title:base.name,note:base.note||base.stat,url:base.url}:catalog[0];
 const request={provider:selected,category:$('category').value,theme:$('theme').value,brief:$('brief').value,baseName:base?.name,reference:record,freeConfirmed:$('free-confirm').checked};
 try{
  const pack=selected==='freellmapi'?await generateLocalPack($('local-gateway-url').value,$('ai-key').value.trim(),{...request,chain:$('local-gateway-chain').value}):(await api('/api/concept','POST',request)).pack;
  if(!Array.isArray(pack?.sections))throw new Error('The provider did not return a concept.');
  if($('create').hidden)go('create');
  show({...enhance(pack,request),brief:request.brief,id:crypto.randomUUID()});
  note.textContent=pack.partial?'Concept generated. The model skipped some extras, so only its completed sections are shown.':'New concept pack generated.';
  if(matchMedia('(max-width: 740px)').matches)$('pack').scrollIntoView({block:'start'});
 }catch(error){note.textContent=error.message==='Failed to fetch'?'Could not reach the Studio. No retry was sent.':error.message;}
 finally{pending=false;syncKey();}
};
$('save').onclick=()=>{if(!current)return;const next=[current,...drafts.filter(d=>d.id!==current.id)];if(write('sketchbook-drafts-v1',next)){drafts=next;$('count').textContent=drafts.length;$('save').disabled=true;message('Saved in this browser.');}};
function openMedia(concept,section){
 if(!concept)return;if(!account?.signedIn){openLogin();return;}
 const id=/^[a-z0-9-]{8,72}$/i.test(concept.id||'')?concept.id:crypto.randomUUID();
 const sections=Array.isArray(concept.sections)?concept.sections:[];
 const sketch=sections.find(([title])=>title==='Editable AI prompt')?.[1]||'';
 const legacyVisual=sections.find(([title])=>title==='Concept')?.[1]?.match(/(?:^|\n)Art direction: ([\s\S]+?)(?:\n\n|$)/)?.[1]||'';
 const visual=concept.visual||legacyVisual;
 const entry={id,name:concept.name,category:concept.category,theme:concept.theme,mechanic:concept.mechanic,tradeoff:concept.tradeoff,
  prompt:concept.artEdited?sketch:visual||sketch||sections.find(([title])=>title==='Storyboard & image prompt')?.[1]?.split(/Image prompt:\s*/i).pop()||''};
 entry.script=sections.find(([t])=>/script|reel/i.test(t))?.[1]||'';
 if(section){entry.job=visualJob(section,entry);entry.prompt=entry.job.prompt;}
 try{localStorage.setItem(accountStorage('media-concept:'+id),JSON.stringify(entry));}
 catch{message('Could not open Media Studio. Check this browser’s storage settings and try again.');return;}
 const url=new URL('media.html',location.href);url.searchParams.set('concept',id);window.open(url.href,'_blank','noopener');
}
$('open-media').onclick=()=>openMedia(current);
$('download').onclick=()=>{if(current)download(current);};
$('copy-all').onclick=()=>{if(current)copy(packText(current));};
$('count').textContent=drafts.length;

if (location.hash === "#library") go("library");

$('use-ember').onclick=()=>{setBase(null);$('pitch-example').open=false;
 $('brief').value='Emberfang Barbarian troop skin. Charcoal wraps, orange seams, golden fang buckle, sparks on deployment. Proposed price 500 gems. Cosmetic only.';
 for(const [id,value] of [['category','Troop skin'],['theme','Emberworks']]){
 const el=$(id);if([...el.options].some(o=>o.value===value)){el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))}}
 $('brief').dispatchEvent(new Event('input',{bubbles:true}));$('brief').focus()
}
