import { loadReleaseCalendar, clearReleaseCalendar } from './release-calendar.mjs';
import {localProfile} from './local-profile.mjs';
// Builder's Sketchbook 2.0 — Unified Studio Controller
import {
 CONTENT_TYPES, THEME_PALETTES, LIGHTING_PRESETS, POSE_LIBRARY,
 CAMERA_ANGLES, FRAMING_PRESETS, COMPOSITION_PRESETS,
 buildVisualSpec, enhancePrompt, compileProviderPrompt
} from './art-direction.mjs';
import { createPoseMannequin } from './pose-mannequin.mjs';
import { createProjectStore } from './project-store.mjs';
import { applyAdjustments } from './image-editor.mjs';
import { PUBLISH_FORMATS, renderPublishCanvas, buildZipBlob } from './publish-studio.mjs';
import { parseTimedScript, getSupportedVideoMime, drawVideoFrame, exportCanvasGif } from './video-studio.mjs';
import { checkComfyStatus, localImageWorkflow, runComfyWorkflow } from './comfy-bridge.mjs';
import { checkLocalGateway, generateLocalPack } from './local-gateway.mjs';
import { REFERENCE_CATEGORIES, REFERENCE_STACKS, ARTSTATION_STUDIES } from './reference-gallery.mjs';

const $ = id => document.getElementById(id);

const EXAMPLES = {
 emberfang: {
  brief: 'Emberfang Barbarian troop skin inspired by volcanic materials, charcoal-black fabric, glowing orange ember seams and a fang-shaped belt charm. Cosmetic only.',
  category: 'Troop skin', theme: 'Emberworks', pose: 'confident-stance'
 },
 observatory: {
  brief: 'Magical Village Observatory built from rounded stone, dark timber, polished brass gears and a floating blue crystal telescope on a grassy tile.',
  category: 'Building', theme: 'Moonvale', pose: 'neutral-standing'
 },
 moonvale: {
  brief: 'Limited-time Moonvale lantern tree decoration with twisting indigo bark, glowing blue hanging lanterns and a carved pale stone base.',
  category: 'Decoration', theme: 'Moonvale', pose: 'neutral-standing'
 },
 courier: {
  brief: 'Original cheerful village courier troop with an oversized leather backpack, a copper bell and a confident running pose.',
  category: 'Troop', theme: 'Verdant Reach', pose: 'running'
 }
};

const FANKIT_REFS = [
 ['coc-ref-ricochet.png', 'Ricochet Cannon'],
 ['coc-ref-multi-archer.png', 'Multi-Archer Tower'],
 ['coc-ref-blacksmith.png', 'Blacksmith'],
 ['coc-ref-dragon.png', 'Dragon'],
 ['coc-ref-root.png', 'Root Rider'],
 ['coc-ref-queen.png', 'Archer Queen'],
 ['coc-ref-warden.png', 'Grand Warden'],
 ['coc-ref-winter-warden.png', 'Winter Warden']
];

const state = {
 user: null,
 keys: [],
 activeProjectId: null,
 currentPack: null,
 currentImageUrl: null,
 referenceDataUrl: null,
 promptBeforeEnhance: null,
 selectedPose: 'confident-stance',
 videoMode: 'motion',
 videoImage: null,
 videoPlaying: false,
 videoRaf: 0,
 mannequin: null,
 refCategory: 'all'
};

const store = createProjectStore(() => state.user?.id || 'guest');

// ---------- NAVIGATION ----------
const VIEWS = ['create', 'projects', 'media', 'video', 'publish', 'calendar', 'library', 'settings'];
function switchView(view) {
 const target = VIEWS.includes(view) ? view : 'create';
 for (const v of VIEWS) {
  const sec = $('view-' + v);
  if (sec) sec.hidden = v !== target;
 }
 for (const btn of document.querySelectorAll('.nav-tab')) {
  btn.setAttribute('aria-current', String(btn.dataset.view === target));
 }
 if (location.hash !== '#' + target) history.replaceState(null, '', '#' + target);
 if (target === 'projects') renderProjects();
 if (target === 'library') renderLibrary();
 if (target === 'publish') renderPublishPreview();
 if (target === 'calendar') loadReleaseCalendar();
 if (target === 'video') renderVideoPreview(0);
 if (target === 'media' && !state.mannequin) initMannequin();
}

for (const btn of document.querySelectorAll('.nav-tab')) {
 btn.addEventListener('click', () => switchView(btn.dataset.view));
}

// ---------- ACCOUNT & SETTINGS ----------

const keyProviders = {
 pollinations: ['Pollinations','P','sk_… · Quest only'],
 openrouter: ['OpenRouter','OR','sk-or-…'],
 gemini: ['Google Gemini','G','AQ.… or AIza…'],
 freellmapi: ['FreeLLMAPI','FL','freellmapi-… · Managed gateway']
};
const providerKeyPages = {
 pollinations: 'https://enter.pollinations.ai/keys',
 openrouter: 'https://openrouter.ai/keys',
 gemini: 'https://aistudio.google.com/api-keys'
};
const editor = $('key-editor');
let selection, savingKey = false, accountVersion = 0;
function renderKeys(managed) {
 const list = $('s-saved-keys');
 list.replaceChildren();
 for (const [provider,[name,mark,hint]] of Object.entries(keyProviders)) {
  const saved = state.keys.find(k=>k.provider===provider);
  if(provider==='freellmapi' && !managed && !saved) continue;
  const row=document.createElement('div');
  row.className='pref-row';
  row.innerHTML='<span class="pref-icon" aria-hidden="true"></span><div class="pref-identity"><strong></strong><div class="muted"></div></div><div class="pref-actions"></div>';
  row.firstChild.textContent=mark;
  row.querySelector('strong').textContent=name;
  const status=row.querySelector('.muted');
  const date=new Date(saved?.updated_at);
  status.textContent=saved?'Saved'+(saved.updated_at && Number.isFinite(+date)?' · Updated '+date.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):''):'No key saved';
  status.classList.toggle('pref-saved',!!saved);
  function action(label,remove=false) {
   const b=document.createElement('button');
   b.className='btn btn-sm'+(remove?' pref-remove':'');
   b.textContent=label;
   b.setAttribute('aria-label',label+' '+name+' key');
   b.onclick=()=>{
    selection={provider,name,remove};
    $('s-key-status').textContent='';
    $('key-error').textContent='';
    $('key-title').textContent=label+' '+name+' key'+(remove?'?':'');
    $('key-description').textContent=remove?'You’ll need to add a key again to use '+name+' from this account. Saved projects will stay intact.':saved?'Your current key stays active until you save a replacement.':'The key will be encrypted and saved to your account.';
    $('key-field').hidden=remove;
    const input=$('s-key-value');
    input.value='';input.placeholder=hint;input.disabled=remove;
    $('key-submit').textContent=remove?'Remove key':saved?'Replace key':'Save key';
    $('key-submit').classList.toggle('pref-danger',remove);
    editor.showModal();
    (remove?$('key-cancel'):input).focus();
   };
   row.lastChild.append(b);
  }
  if(providerKeyPages[provider]) {
   const link=document.createElement('a');
   link.className='btn btn-sm btn-ghost';
   link.href=providerKeyPages[provider];
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.textContent='Get key';
   link.setAttribute('aria-label','Get a '+name+' API key (opens in a new tab)');
   row.lastChild.append(link);
  }
  if(provider!=='freellmapi'||managed) action(saved?'Replace':'Add');
  if(saved) action('Remove',true);
  list.append(row);
 }
}
let profile, localReady=Promise.resolve(), localOwner, hasLocalKey=false;
async function restoreConnections(owner){
 if(owner===localOwner)return;
 localOwner=owner;
 const active=profile=owner?localProfile(owner):null;
 hasLocalKey=false;
 for(const type of ['fl','comfy']){
  $('s-'+type+'-url').value=$('s-'+type+'-url').defaultValue;
  $('s-'+type+'-status').textContent='';
  $('s-'+type+'-badge').textContent='';
  $('forget-'+type).hidden=true;
  $('save-'+type).disabled=!owner;
 }
 $('s-fl-key').value='';
 $('s-fl-chain').value=$('s-fl-chain').defaultValue;
 $('edit-local-key').textContent='Replace key';
 $('edit-local-key').hidden=true;
 $('local-field').hidden=false;
 if(!active)return;
 try{
  const [fl,comfy]=await Promise.all([active.read('fl'),active.read('comfy')]);
  if(profile!==active)return;
  if(fl){
   $('s-fl-url').value=fl.url;
   $('s-fl-chain').value=fl.route;
   $('s-fl-badge').textContent='Key saved';
   $('forget-fl').hidden=false;
   $('local-field').hidden=true;
   $('edit-local-key').hidden=false;
   hasLocalKey=true;
  }
  if(comfy){
   $('s-comfy-url').value=comfy.url;
   $('s-comfy-badge').textContent='Address saved';
   $('forget-comfy').hidden=false;
  }
 }catch{for(const t of ['fl','comfy'])$('s-'+t+'-status').textContent='Browser storage unavailable. You can still test manually.';}
}
$('edit-local-key').onclick=()=>{
 const field=$('local-field');
 field.hidden=!field.hidden;
 $('s-fl-key').value='';
 $('edit-local-key').textContent=field.hidden?'Replace key':'Cancel replacement';
 if(!field.hidden)$('s-fl-key').focus();
};
async function gatewayKey(){
 await initialAccount;
 await localReady;
 if(!$('local-field').hidden)return $('s-fl-key').value.trim();
 return hasLocalKey?profile.key($('s-fl-url').value):'';
}
for(const type of ['fl','comfy']){
 const free=type==='fl', prefix='s-'+type+'-', label=free?'FreeLLMAPI':'ComfyUI';
 const status=$(prefix+'status'),url=$(prefix+'url'),badge=$(prefix+'badge');
 const save=$('save-'+type),forget=$('forget-'+type);
 save.onclick=async()=>{
  const active=profile;
  if(!active)return;
  save.disabled=true;
  try{
   if(free){
    const key=$('s-fl-key').value.trim();
    if(!$('local-field').hidden&&!key)throw Error('Enter your local FreeLLMAPI key.');
    await active.saveFree(url.value,$('s-fl-chain').value,key);
   }else await active.saveComfy(url.value);
   const saved=await active.read(type);
   if(active!==profile)return;
   url.value=saved.url;
   if(free){
    $('s-fl-chain').value=saved.route;
    $('s-fl-key').value='';
    $('local-field').hidden=true;
    $('edit-local-key').hidden=false;
    $('edit-local-key').textContent='Replace key';
    hasLocalKey=true;
   }
   badge.textContent=free?'Key saved':'Address saved';
   forget.hidden=false;
   status.textContent='Saved in this browser. Test to verify the connection.';
  }catch(err){status.textContent=err.message;}
  finally{save.disabled=!profile;}
 };
 forget.onclick=async()=>{
  if(!confirm('Forget '+label+' settings'+(free?' and its key':'')+' in this browser?'))return;
  const active=profile;
  try{
   await active.forget(type);
   if(active!==profile)return;
   if(free){
    hasLocalKey=false;
    $('s-fl-key').value='';
    $('s-fl-chain').value=$('s-fl-chain').defaultValue;
    $('local-field').hidden=false;
    $('edit-local-key').hidden=true;
   }
   url.value=url.defaultValue;
   forget.hidden=true;
   badge.textContent='';
   status.textContent='Local settings cleared.';
  }catch{status.textContent='Unable to clear this connection.';}
 };
 for(const input of url.closest('details').querySelectorAll('input')){
  input.oninput=()=>{status.textContent='Unsaved changes';};
 }
}

async function refreshAccount() {
 const version=++accountVersion;
 let data={};
 try {
  const res=await fetch('/api/account',{cache:'no-store',credentials:'same-origin'});
  if(!res.ok)throw Error();
  data=await res.json();
 } catch {data={};}
 if(version!==accountVersion)return;
 const signed=!!(data.signedIn && data.user),guest=data.signedIn===false;
 if(state.user && state.user.id!==data.user?.id) {
  $('s-fl-key').value='';$('s-fl-status').textContent='';$('s-key-status').textContent='';
  editor.close();
 }
 clearReleaseCalendar();
 state.user=signed?data.user:null;
 if (!$('view-calendar').hidden) loadReleaseCalendar();
 localReady=restoreConnections(state.user?.id || (guest?'guest':null));
 state.keys=signed?data.keys||[]:[];
 const display=signed?data.user.display||'My account':guest?'Guest':'Account unavailable';
 $('s-avatar').textContent=signed?display.slice(0,1).toUpperCase():'—';
 $('header-user-label').textContent=display;
 $('header-auth-btn').textContent=guest?'Sign in':'Account';
 $('create-account-badge').textContent=signed?'Signed in as '+display:guest?'Guest mode · Local projects':'Offline / local mode';
 $('s-account-info').textContent=display;
 $('s-session').textContent=signed?'Signed in':guest?(new URLSearchParams(location.search).get('signin')==='failed'?'Sign-in failed. Please try again.':'Sign in to manage saved API keys.'):'Could not check your session.';
 $('s-session').classList.toggle('pref-saved',signed);
 $('s-retry').hidden=signed||guest;
 $('s-auth-actions').hidden=!guest;
 $('s-google-btn').hidden=!guest||!data.googleSignIn;
 $('s-signout-btn').hidden=!signed;
 $('s-vault').hidden=!signed;
 if(signed)renderKeys(data.gatewayAvailable);
 else $('s-saved-keys').replaceChildren();
 $('nav-proj-count').textContent=String(store.readProjects().length);
}
$('s-retry').onclick=refreshAccount;
$('key-cancel').onclick=()=>editor.close();
editor.oncancel=e=>{if(savingKey)e.preventDefault();};
editor.onclose=()=>{$('s-key-value').value='';selection=null;};
$('key-form').onsubmit=async e=>{
 e.preventDefault();
 if(!selection||savingKey||!state.user)return;
 const {provider,name,remove}=selection;
 const key=$('s-key-value').value.trim();
 if(!remove&&!key){$('key-error').textContent='Enter a key.';return;}
 savingKey=true;
 const submit=$('key-submit'), label=submit.textContent;
 submit.disabled=$('key-cancel').disabled=true;
 submit.textContent=remove?'Removing…':'Saving…';
 $('key-error').textContent='';
 try{
  const res=await fetch('/api/keys',{method:remove?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(remove?{provider}:{provider,key})});
  const result=await res.json();
  if(!res.ok){
   if(res.status===401){editor.close();await refreshAccount();return;}
   $('key-error').textContent=result.error||'Could not update the key.';return;
  }
  editor.close();
  $('s-key-status').textContent=name+(remove?' key removed.':' key saved.');
  await refreshAccount();
 }catch{$('key-error').textContent='Unable to confirm the change. Check your connection.';}
 finally{savingKey=false;submit.disabled=$('key-cancel').disabled=false;submit.textContent=label;}
};
$('header-auth-btn').addEventListener('click', () => switchView('settings'));
$('s-open-email').addEventListener('click', () => $('email-dialog').showModal());
$('email-dialog-close').addEventListener('click', () => $('email-dialog').close());
$('email-form').addEventListener('submit', async e => {
 e.preventDefault();
 $('e-status').textContent = 'Signing in…';
 try {
  const r = await fetch('/api/account?op=email-login', {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ email: $('e-email').value, password: $('e-pass').value })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Sign-in failed.');
  $('email-form').reset(); $('email-dialog').close();
  await refreshAccount();
 } catch (err) {
  $('e-status').textContent = err.message;
 }
});


$('s-signout-btn').onclick=async()=>{
 const btn=$('s-signout-btn');
 btn.disabled=true;
 try{
  const res=await fetch('/api/account?op=logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  if(!res.ok)throw Error();
  await refreshAccount();
 }catch{$('s-session').textContent='Sign-out failed. Please try again.';}
 finally{btn.disabled=false;}
};
$('s-test-fl').addEventListener('click', async () => {
 $('s-fl-status').textContent = 'Testing local FreeLLMAPI…';
 try {
  const credential = await gatewayKey();
  const route = await checkLocalGateway($('s-fl-url').value, credential, $('s-fl-chain').value);
  $('s-fl-status').textContent = 'Connected! Verified route: ' + route;
 } catch (err) {
  $('s-fl-status').textContent = err.message;
 }
});

$('s-test-comfy').addEventListener('click', async () => {
 $('s-comfy-status').textContent = 'Checking local ComfyUI…';
 const res = await checkComfyStatus($('s-comfy-url').value);
 $('s-comfy-status').textContent = res.available ? 'ComfyUI connected at ' + res.origin : res.reason;
});

// ---------- CREATE WORKSPACE ----------
for (const c of CONTENT_TYPES) $('c-category').add(new Option(c, c));

for (const chip of document.querySelectorAll('[data-example]')) {
 chip.addEventListener('click', () => {
  const ex = EXAMPLES[chip.dataset.example];
  if (!ex) return;
  $('c-brief').value = ex.brief;
  $('c-category').value = ex.category;
  $('c-theme').value = ex.theme;
  state.selectedPose = ex.pose;
 });
}

function renderConceptPack(pack) {
 state.currentPack = pack;
 $('create-empty').hidden = true;
 const grid = $('create-pack');
 grid.hidden = false;
 grid.innerHTML = '';

 const header = document.createElement('div');
 header.className = 'pack-section';
 header.innerHTML = `<div class="pack-section-head"><div><p class="eyebrow">${pack.category} · ${pack.theme}</p><h2 style="margin:0;">${pack.name}</h2></div><div style="display:flex;gap:6px;"><button type="button" class="btn btn-sm btn-primary" id="pack-to-media">Open in Media Studio</button><button type="button" class="btn btn-sm" id="pack-to-video">Create Reel</button></div></div>`;
 grid.append(header);

 for (const [title, body] of (pack.sections || [])) {
  const card = document.createElement('div');
  card.className = 'pack-section';
  const isVisual = /image prompt|storyboard|art direction/i.test(title);
  card.innerHTML = `<div class="pack-section-head"><h3>${title}</h3>${isVisual ? '<button type="button" class="btn btn-sm pack-vis-btn">Visualize</button>' : '<button type="button" class="btn btn-sm btn-ghost pack-copy-btn">Copy</button>'}</div><div class="pack-body"></div>`;
  card.querySelector('.pack-body').textContent = body;
  const copyBtn = card.querySelector('.pack-copy-btn');
  if (copyBtn) copyBtn.onclick = () => { navigator.clipboard?.writeText(body); copyBtn.textContent = 'Copied'; };
  const visBtn = card.querySelector('.pack-vis-btn');
  if (visBtn) visBtn.onclick = () => sendConceptToMedia(pack.visual || body, pack);
  grid.append(card);
 }

 header.querySelector('#pack-to-media').onclick = () => sendConceptToMedia(pack.visual || $('c-brief').value, pack);
 header.querySelector('#pack-to-video').onclick = () => {
  $('v-title').value = pack.name;
  const scriptSec = (pack.sections || []).find(([t]) => /script/i.test(t));
  if (scriptSec) $('v-script').value = scriptSec[1];
  $('v-theme').value = THEME_PALETTES[pack.theme] ? pack.theme : 'Emberworks';
  switchView('video');
 };
}

function sendConceptToMedia(briefText, pack = null) {
 $('m-prompt').value = briefText || $('c-brief').value;
 if (pack?.theme && THEME_PALETTES[pack.theme]) $('m-theme').value = pack.theme;
 updateArtDirection();
 switchView('media');
}

$('c-send-media').addEventListener('click', () => sendConceptToMedia($('c-brief').value));

$('create-form').addEventListener('submit', async e => {
 e.preventDefault();
 const brief = $('c-brief').value.trim();
 if (!brief && $('c-mode').value !== 'surprise') {
  $('c-status').textContent = 'Enter a concept idea first, or pick Surprise me.';
  return;
 }
 const provider = $('c-provider').value;
 const status = $('c-status');
 status.textContent = 'Developing concept pack…';
 $('c-submit').disabled = true;

 try {
  const payload = {
   provider,
   category: $('c-category').value,
   theme: $('c-theme').value,
   brief: `[Mode: ${$('c-mode').value} | Reel: ${$('c-duration').value}s | Tone: ${$('c-tone').value} | Language: ${$('c-lang').value}] ${brief}`.slice(0, 350),
   freeConfirmed: true
  };
  let pack;
  const localSecret=provider==='freellmapi'?await gatewayKey():'';
  if (provider==='freellmapi' && !localSecret && hasLocalKey)throw Error('Enter a replacement key or cancel the change in Settings.');
  if (localSecret) {
   pack = await generateLocalPack($('s-fl-url').value, localSecret, { ...payload, chain: $('s-fl-chain').value });
  } else {
   const r = await fetch('/api/concept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
   const d = await r.json();
   if (!r.ok) throw new Error(d.error || 'Generation failed.');
   pack = d.pack;
  }
  const spec = buildVisualSpec({ brief: pack.visual || brief, contentType: pack.category, theme: pack.theme, projectName: pack.name });
  const saved = store.saveProject({ id: state.activeProjectId, name: pack.name, brief, pack, spec, status: 'In production' });
  state.activeProjectId = saved.id;
  $('m-project-pill').textContent = 'Project: ' + saved.name;
  $('nav-proj-count').textContent = String(store.readProjects().length);
  renderConceptPack(pack);
  $('p-title').value = pack.name;
  const ig = (pack.sections || []).find(([t]) => /instagram/i.test(t));
  if (ig) $('p-caption').value = ig[1];
  status.textContent = pack.partial ? 'Concept saved (partial response recovered).' : 'Concept pack generated & auto-saved.';
 } catch (err) {
  status.textContent = err.message;
 } finally {
  $('c-submit').disabled = false;
 }
});

// ---------- MEDIA STUDIO ----------
function populateMediaControls() {
 const pills = $('m-pose-pills');
 pills.innerHTML = '';
 for (const p of POSE_LIBRARY) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pose-pill';
  b.textContent = p.label;
  b.title = p.summary;
  b.dataset.pose = p.id;
  b.setAttribute('aria-pressed', String(p.id === state.selectedPose));
  b.onclick = () => {
   state.selectedPose = p.id;
   for (const el of pills.children) el.setAttribute('aria-pressed', String(el.dataset.pose === p.id));
   if (state.mannequin) state.mannequin.setPose(p.joints);
   updateArtDirection();
  };
  pills.append(b);
 }

 $('m-camera').add(new Option('Auto · Art director', 'auto'));
 $('m-camera').add(new Option('Custom · 3D orbit', 'custom'));
 for (const [k, v] of Object.entries(CAMERA_ANGLES)) $('m-camera').add(new Option(v.label, k));
 $('m-framing').add(new Option('Auto', 'auto'));
 for (const [k, v] of Object.entries(FRAMING_PRESETS)) $('m-framing').add(new Option(v.label, k));
 $('m-comp').add(new Option('Auto', 'auto'));
 for (const [k, v] of Object.entries(COMPOSITION_PRESETS)) $('m-comp').add(new Option(v.label, k));
 $('m-lighting').add(new Option('Auto · Match theme', 'auto'));
 for (const [k, v] of Object.entries(LIGHTING_PRESETS)) $('m-lighting').add(new Option(v.label, k));
}

function initMannequin() {
 state.mannequin = createPoseMannequin($('m-mannequin-box'), (degYaw, degPitch) => {
  $('m-cam-yaw').value = String(degYaw);
  $('m-cam-pitch').value = String(degPitch);
  $('m-cam-yaw-val').textContent = `${degYaw}°`;
  $('m-cam-pitch-val').textContent = `${degPitch}°`;
  $('m-camera').value = 'custom';
  updateArtDirection({ fromMannequin: true });
 });
 const p = POSE_LIBRARY.find(x => x.id === state.selectedPose);
 if (state.mannequin && p) state.mannequin.setPose(p.joints);
}

function updateArtDirection(opts = {}) {
 const brief = $('m-prompt').value.trim();
 const camSelect = $('m-camera').value;
 const spec = buildVisualSpec({
  brief,
  workflow: $('m-workflow').value,
  theme: $('m-theme').value,
  pose: state.selectedPose,
  cameraAngle: camSelect === 'auto' ? undefined : camSelect,
  customYaw: Number($('m-cam-yaw').value),
  customPitch: Number($('m-cam-pitch').value),
  framing: $('m-framing').value === 'auto' ? undefined : $('m-framing').value,
  composition: $('m-comp').value === 'auto' ? undefined : $('m-comp').value,
  lighting: $('m-lighting').value === 'auto' ? undefined : $('m-lighting').value,
  background: $('m-bg').value || undefined,
  avoid: $('m-avoid').value || undefined
 });
 const compiled = compileProviderPrompt(brief, spec, {
  provider: state.referenceDataUrl ? 'kontext' : 'flux',
  enhanceMode: $('m-enhance-mode').value,
  hasReference: Boolean(state.referenceDataUrl),
  referenceRole: $('m-ref-role').value
 });
 $('m-compiled-preview').textContent = compiled.positive || 'Enter a concept brief to compile art-direction instructions.';
 $('m-spec-json').textContent = JSON.stringify(spec, null, 2);
 if ($('m-send-summary')) {
  const poseLbl = spec.pose ? spec.pose.label : 'Structure';
  $('m-send-summary').textContent = compiled.positive
   ? `Sent to AI: ${spec.contentType} · ${poseLbl} · ${spec.camera.angle} · ${spec.lighting.label} (${compiled.positive.length} chars)`
   : 'Your brief stays clean above; controls compile into the AI prompt automatically.';
 }

 const swatches = $('m-swatches');
 swatches.innerHTML = '';
 for (const hex of [spec.palette.primary, spec.palette.secondary, spec.palette.accent, spec.palette.highlight, spec.palette.shadow]) {
  const s = document.createElement('span');
  s.className = 'swatch';
  s.style.background = hex;
  s.title = hex;
  swatches.append(s);
 }
 if (!opts.fromMannequin && spec.camera) {
  $('m-cam-yaw').value = String(spec.camera.yaw);
  $('m-cam-pitch').value = String(spec.camera.pitch);
  $('m-cam-yaw-val').textContent = `${spec.camera.yaw}°`;
  $('m-cam-pitch-val').textContent = `${spec.camera.pitch}°`;
  if (state.mannequin) state.mannequin.setCameraAngle(spec.camera.pitch, spec.camera.yaw);
 }
 return { spec, compiled };
}

for (const sId of ['m-cam-yaw', 'm-cam-pitch']) {
 $(sId).addEventListener('input', () => {
  $('m-cam-yaw-val').textContent = `${$('m-cam-yaw').value}°`;
  $('m-cam-pitch-val').textContent = `${$('m-cam-pitch').value}°`;
  $('m-camera').value = 'custom';
  if (state.mannequin) state.mannequin.setCameraAngle(Number($('m-cam-pitch').value), Number($('m-cam-yaw').value));
  updateArtDirection({ fromMannequin: true });
 });
}

const ROLE_HINTS = {
 character: 'Keeps the same face, hair & proportions while changing outfit or scene.',
 pose: 'Copies the exact body stance & limb positions onto a new character or outfit.',
 style: 'Applies the 3D shading, bevels & lighting feel of the reference to your brief.',
 material: 'Borrows colors, textures & surface materials as the primary visual anchor.'
};

for (const id of ['m-prompt', 'm-workflow', 'm-theme', 'm-camera', 'm-framing', 'm-comp', 'm-lighting', 'm-bg', 'm-avoid', 'm-enhance-mode', 'm-ref-role']) {
 $(id).addEventListener('input', updateArtDirection);
 $(id).addEventListener('change', updateArtDirection);
}

$('m-ref-role').addEventListener('change', () => {
 $('m-ref-role-hint').textContent = ROLE_HINTS[$('m-ref-role').value] || '';
});
$('m-role-help-btn').addEventListener('click', () => {
 const wrap = $('m-role-help');
 const open = wrap.getAttribute('data-open') === 'true';
 wrap.setAttribute('data-open', String(!open));
 $('m-role-help-btn').setAttribute('aria-expanded', String(!open));
});

$('m-load-ember').addEventListener('click', () => {
 $('m-prompt').value = EXAMPLES.emberfang.brief;
 $('m-theme').value = 'Emberworks';
 state.selectedPose = 'confident-stance';
 updateArtDirection();
});

$('m-enhance-btn').addEventListener('click', () => {
 const brief = $('m-prompt').value.trim();
 if (!brief) return;
 state.promptBeforeEnhance = brief;
 const { spec } = updateArtDirection();
 $('m-prompt').value = enhancePrompt(brief, spec, $('m-enhance-mode').value).slice(0, 1400);
 $('m-undo-prompt').hidden = false;
 updateArtDirection();
});

$('m-undo-prompt').addEventListener('click', () => {
 if (state.promptBeforeEnhance !== null) {
  $('m-prompt').value = state.promptBeforeEnhance;
  state.promptBeforeEnhance = null;
  $('m-undo-prompt').hidden = true;
  updateArtDirection();
 }
});

$('m-copy-prompt').addEventListener('click', () => {
 navigator.clipboard?.writeText($('m-compiled-preview').textContent);
 $('m-copy-prompt').textContent = 'Copied';
});

function compressReferenceImage(file, maxSide = 1024) {
 return new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
   URL.revokeObjectURL(url);
   const sw = img.naturalWidth || img.width;
   const sh = img.naturalHeight || img.height;
   const scale = Math.min(1, maxSide / Math.max(sw, sh));
   const w = Math.max(1, Math.round(sw * scale));
   const h = Math.max(1, Math.round(sh * scale));
   const canvas = document.createElement('canvas');
   canvas.width = w;
   canvas.height = h;
   canvas.getContext('2d').drawImage(img, 0, 0, w, h);
   const webp = canvas.toDataURL('image/webp', 0.88);
   resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.88));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read reference image.')); };
  img.src = url;
 });
}

$('m-ref-file').addEventListener('change', async e => {
 const file = e.target.files?.[0];
 if (!file) return;
 try {
  const dataUrl = await compressReferenceImage(file, 1024);
  state.referenceDataUrl = dataUrl;
  $('m-ref-thumb').src = dataUrl;
  $('m-ref-preview-wrap').hidden = false;
  updateArtDirection();
 } catch (err) {
  $('m-status').textContent = err.message;
 }
});

$('m-ref-clear').addEventListener('click', () => {
 state.referenceDataUrl = null;
 $('m-ref-file').value = '';
 $('m-ref-preview-wrap').hidden = true;
 updateArtDirection();
});

async function loadImageCatalog() {
 const sel = $('m-model');
 const catalog = operation => fetch('/api/concept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation }) })
  .then(r => r.ok ? r.json() : null).catch(() => null);
 const [pollinations, cloudflare] = await Promise.all([catalog('image-models'), catalog('cloudflare-status')]);
 sel.innerHTML = '';
 for (const m of pollinations?.models || []) {
  if (!m.enabled || !m.preset) continue;
  const label = `${m.name} (${m.credits} Pollen${m.supportsImageInput ? ' · Ref OK' : ''})`;
  sel.add(new Option(label, m.preset));
 }
 if (cloudflare?.configured) sel.add(new Option('Cloudflare · FLUX.2 Klein 4B (Free quota · Ref OK)', 'cloudflare'));
 sel.add(new Option('Local ComfyUI (Free · your GPU)', 'comfyui'));
 if (cloudflare?.configured) sel.value = 'cloudflare';
 else if ([...sel.options].some(o => o.value === 'detail')) sel.value = 'detail';
 $('m-model-note').textContent = cloudflare?.configured
  ? 'Cloudflare uses a shared daily free quota. Pollinations uses Quest Pollen. No paid fallback.'
  : 'Pollinations uses Quest Pollen. Local ComfyUI runs free on your GPU.';
}
async function resizeCloudflareReference(dataUrl) {
 if (!dataUrl) return undefined;
 const img = new Image();
 img.src = dataUrl;
 await img.decode();
 const scale = Math.min(1, 496 / Math.max(img.naturalWidth, img.naturalHeight));
 const canvas = document.createElement('canvas');
 canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
 canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
 canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
 return canvas.toDataURL('image/png');
}

function showPreviewImage(url) {
 state.currentImageUrl = url;
 $('m-empty-stage').hidden = true;
 $('m-preview-img').src = url;
 $('m-preview-img').hidden = false;
 $('m-download-btn').disabled = false;
 $('m-toggle-edit').disabled = false;
 $('m-to-video').disabled = false;
 $('m-to-publish').disabled = false;
}

async function refreshHistory() {
 const assets = await store.listAssets(state.activeProjectId);
 $('m-history-count').textContent = `${assets.length} versions`;
 const strip = $('m-history-strip');
 strip.innerHTML = '';
 for (const a of assets.slice(0, 20)) {
  const src = a.dataUrl || (a.blob ? URL.createObjectURL(a.blob) : '');
  if (!src) continue;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'history-thumb' + (src === state.currentImageUrl ? ' active' : '');
  btn.innerHTML = `<img src="${src}" alt="Version">`;
  btn.onclick = () => showPreviewImage(src);
  strip.append(btn);
 }
}

$('m-generate-btn').addEventListener('click', async () => {
 const brief = $('m-prompt').value.trim();
 if (!brief) { $('m-status').textContent = 'Enter a concept brief first.'; return; }
 const { spec, compiled } = updateArtDirection();
 const preset = $('m-model').value;
 const ratio = $('m-workflow').value === 'turnaround' ? 'landscape' : $('m-ratio').value;

 $('m-generate-btn').disabled = true;
 $('m-status').textContent = 'Generating artwork…';

 try {
  let blob;
  if (preset === 'cloudflare') {
   const referenceImage = await resizeCloudflareReference(state.referenceDataUrl);
   const response = await fetch('/api/concept', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'cloudflare-generate', frame: ratio, prompt: compiled.positive, referenceImage })
   });
   if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Cloudflare could not generate this artwork.');
   }
   blob = await response.blob();
  } else if (preset === 'comfyui') {
   await initialAccount; await localReady;
   const wf = await localImageWorkflow($('s-comfy-url').value,ratio,compiled);
   const out = await runComfyWorkflow($('s-comfy-url').value, wf);
   blob = out.blob;
  } else {
   const quoteRes = await fetch('/api/concept', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'image-quote', frame: ratio, preset })
   });
   const quote = await quoteRes.json();
   if (!quoteRes.ok) throw new Error(quote.error || 'Could not verify Quest quote.');

   const genRes = await fetch('/api/concept', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
     operation: 'image-generate',
     frame: ratio,
     preset,
     maxCredits: quote.credits,
     prompt: compiled.positive,
     referenceImage: state.referenceDataUrl || undefined
    })
   });
   if (!genRes.ok) {
    const err = await genRes.json().catch(() => ({}));
    throw new Error(err.error || 'Image generation failed.');
   }
   blob = await genRes.blob();
  }

  const url = URL.createObjectURL(blob);
  showPreviewImage(url);
  await store.saveAsset({ projectId: state.activeProjectId, blob, kind: 'generated', prompt: compiled.positive, model: preset, spec });
  await refreshHistory();
  $('m-status').textContent = 'Artwork generated and saved to history.';
 } catch (err) {
  $('m-status').textContent = err.message;
 } finally {
  $('m-generate-btn').disabled = false;
 }
});

$('m-import-file').addEventListener('change', async e => {
 const file = e.target.files?.[0];
 if (!file) return;
 const url = URL.createObjectURL(file);
 showPreviewImage(url);
 await store.saveAsset({ projectId: state.activeProjectId, blob: file, kind: 'imported', prompt: 'Imported artwork' });
 await refreshHistory();
});

$('m-download-btn').addEventListener('click', () => {
 if (!state.currentImageUrl) return;
 const a = document.createElement('a');
 a.href = state.currentImageUrl;
 a.download = 'sketchbook-concept.png';
 a.click();
});

$('m-preview-img').addEventListener('click', () => {
 if (!state.currentImageUrl) return;
 $('zoom-img').src = state.currentImageUrl;
 $('zoom-dialog').showModal();
});
$('zoom-close').addEventListener('click', () => $('zoom-dialog').close());

// Browser Image Editor
$('m-toggle-edit').addEventListener('click', () => { $('m-editor-panel').hidden = !$('m-editor-panel').hidden; });
$('m-editor-close').addEventListener('click', () => { $('m-editor-panel').hidden = true; });
for (const [id, lbl] of [['ed-bright', 'ed-bright-val'], ['ed-contrast', 'ed-contrast-val'], ['ed-sat', 'ed-sat-val']]) {
 $(id).addEventListener('input', () => { $(lbl).textContent = $(id).value; });
}
$('ed-reset').addEventListener('click', () => {
 $('ed-bright').value = $('ed-contrast').value = $('ed-sat').value = 100;
 $('ed-bright-val').textContent = $('ed-contrast-val').textContent = $('ed-sat-val').textContent = '100';
 $('ed-crop').value = 'original';
 $('ed-matte').checked = false;
});
$('ed-apply').addEventListener('click', async () => {
 if (!state.currentImageUrl) return;
 const res = await applyAdjustments(state.currentImageUrl, {
  brightness: Number($('ed-bright').value),
  contrast: Number($('ed-contrast').value),
  saturate: Number($('ed-sat').value),
  cropRatio: $('ed-crop').value,
  removeBackdrop: $('ed-matte').checked
 });
 showPreviewImage(res.dataUrl);
 await store.saveAsset({ projectId: state.activeProjectId, blob: res.blob, kind: 'edited', prompt: 'Local browser edit' });
 await refreshHistory();
 $('m-status').textContent = 'Edited image saved as new version.';
});

// Handoff from Media Studio to Video / Publish
$('m-to-video').addEventListener('click', () => {
 const img = new Image();
 img.onload = () => { state.videoImage = img; switchView('video'); };
 img.src = state.currentImageUrl;
});
$('m-to-publish').addEventListener('click', () => switchView('publish'));

// ---------- VIDEO STUDIO ----------
for (const btn of document.querySelectorAll('[data-vmode]')) {
 btn.addEventListener('click', () => {
  state.videoMode = btn.dataset.vmode;
  for (const b of document.querySelectorAll('[data-vmode]')) b.setAttribute('aria-pressed', String(b === btn));
  $('v-ai-notice').hidden = state.videoMode !== 'ai';
  $('v-3d-controls').hidden = state.videoMode !== '3d';
  $('v-motion-controls').hidden = state.videoMode !== 'motion';
  renderVideoPreview(Number($('v-scrubber').value));
 });
}

$('v-check-comfy').addEventListener('click', async () => {
 const res = await checkComfyStatus($('s-comfy-url').value);
 $('v-comfy-status').textContent = res.available ? 'ComfyUI connected. Video models and workflows have not been verified.' : res.reason;
});

$('v-use-current').addEventListener('click', () => {
 if (!state.currentImageUrl) { $('v-status').textContent = 'Generate or import an image in Media Studio first.'; return; }
 const img = new Image();
 img.onload = () => { state.videoImage = img; renderVideoPreview(0); };
 img.src = state.currentImageUrl;
});

$('v-img-file').addEventListener('change', e => {
 const file = e.target.files?.[0];
 if (!file) return;
 const img = new Image();
 img.onload = () => { state.videoImage = img; renderVideoPreview(0); };
 img.src = URL.createObjectURL(file);
});

function renderVideoPreview(t = 0) {
 let beats = [];
 try { beats = parseTimedScript($('v-script').value); $('v-status').textContent = ''; } catch (err) { $('v-status').textContent = err.message; }
 const total = beats.at(-1)?.end || 12;
 $('v-scrubber').max = String(total);
 $('v-scrubber').value = String(t);
 $('v-clock').textContent = `${t.toFixed(1)}s / ${total.toFixed(1)}s`;
 drawVideoFrame($('v-canvas'), {
  mode: state.videoMode === '3d' ? '3d' : 'motion',
  subject: $('v-3d-subject').value,
  image: state.videoImage,
  title: $('v-title').value,
  beats,
  time: t,
  total,
  theme: $('v-theme').value,
  angleDeg: Number($('v-3d-angle').value),
  cameraMotion: $('v-cam-motion').value
 });
}

for (const id of ['v-title', 'v-script', 'v-theme', 'v-3d-subject', 'v-3d-angle', 'v-cam-motion']) {
 $(id).addEventListener('input', () => renderVideoPreview(Number($('v-scrubber').value)));
}
$('v-scrubber').addEventListener('input', () => renderVideoPreview(Number($('v-scrubber').value)));

$('v-preview-btn').addEventListener('click', () => {
 if (state.videoPlaying) {
  state.videoPlaying = false;
  cancelAnimationFrame(state.videoRaf);
  $('v-preview-btn').textContent = 'Preview';
  return;
 }
 state.videoPlaying = true;
 $('v-preview-btn').textContent = 'Pause';
 const start = performance.now();
 const total = Number($('v-scrubber').max) || 12;
 function step(now) {
  if (!state.videoPlaying) return;
  const t = ((now - start) / 1000) % total;
  renderVideoPreview(t);
  state.videoRaf = requestAnimationFrame(step);
 }
 state.videoRaf = requestAnimationFrame(step);
});

$('v-gif-btn').addEventListener('click', async () => {
 $('v-status').textContent = 'Encoding animated GIF…';
 const blob = await exportCanvasGif($('v-canvas'), t => renderVideoPreview(t), 4, 10);
 const url = URL.createObjectURL(blob);
 $('v-download-link').href = url;
 $('v-download-link').download = 'sketchbook-reel.gif';
 $('v-download-link').textContent = 'Download GIF';
 $('v-download-link').hidden = false;
 $('v-status').textContent = 'GIF ready!';
});

$('v-export-btn').addEventListener('click', () => {
 const mime = getSupportedVideoMime();
 if (!mime) { $('v-status').textContent = 'MediaRecorder video export is not supported in this browser.'; return; }
 const total = Number($('v-scrubber').max) || 12;
 const stream = $('v-canvas').captureStream(24);
 const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4500000 });
 const chunks = [];
 rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
 rec.onstop = () => {
  const blob = new Blob(chunks, { type: mime });
  const url = URL.createObjectURL(blob);
  $('v-download-link').href = url;
  $('v-download-link').download = 'sketchbook-reel.' + (mime.includes('mp4') ? 'mp4' : 'webm');
  $('v-download-link').textContent = 'Download Video';
  $('v-download-link').hidden = false;
  $('v-status').textContent = 'Video export complete!';
 };
 $('v-status').textContent = 'Recording video… keep this tab visible.';
 rec.start();
 const start = performance.now();
 function tick(now) {
  const t = (now - start) / 1000;
  if (t >= total) { rec.stop(); return; }
  renderVideoPreview(t);
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
});

// ---------- PUBLISH STUDIO ----------
for (const fmt of PUBLISH_FORMATS) $('p-format').add(new Option(`${fmt.label} · ${fmt.width}×${fmt.height}`, fmt.id));

function renderPublishPreview() {
 const opts = {
  formatId: $('p-format').value,
  title: $('p-title').value,
  tagline: $('p-tagline').value,
  handle: $('p-handle').value,
  category: state.currentPack?.category || 'FAN CONCEPT',
  showSafeZones: $('p-safe-zones').checked
 };
 if (state.currentImageUrl) {
  const img = new Image();
  img.onload = () => renderPublishCanvas($('p-canvas'), img, opts);
  img.src = state.currentImageUrl;
 } else {
  renderPublishCanvas($('p-canvas'), null, opts);
 }
}
for (const id of ['p-format', 'p-title', 'p-tagline', 'p-handle', 'p-safe-zones']) {
 $(id).addEventListener('input', renderPublishPreview);
 $(id).addEventListener('change', renderPublishPreview);
}
$('p-download-one').addEventListener('click', () => {
 const a = document.createElement('a');
 a.download = ($('p-title').value || 'concept') + '-' + $('p-format').value + '.png';
 a.href = $('p-canvas').toDataURL('image/png');
 a.click();
});
$('p-download-zip').addEventListener('click', async () => {
 $('p-status').textContent = 'Building batch ZIP across all 7 platform formats…';
 const off = document.createElement('canvas');
 let img = null;
 if (state.currentImageUrl) {
  img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = state.currentImageUrl; });
 }
 const files = [];
 for (const fmt of PUBLISH_FORMATS) {
  renderPublishCanvas(off, img, {
   formatId: fmt.id,
   title: $('p-title').value,
   tagline: $('p-tagline').value,
   handle: $('p-handle').value,
   category: state.currentPack?.category || 'FAN CONCEPT',
   showSafeZones: false
  });
  const blob = await new Promise(r => off.toBlob(r, 'image/png'));
  files.push({ name: `${fmt.id}-${fmt.width}x${fmt.height}.png`, bytes: new Uint8Array(await blob.arrayBuffer()) });
 }
 if ($('p-caption').value.trim()) {
  files.push({ name: 'social-caption.txt', bytes: new TextEncoder().encode($('p-caption').value) });
 }
 const zip = buildZipBlob(files);
 const a = document.createElement('a');
 a.href = URL.createObjectURL(zip);
 a.download = ($('p-title').value || 'sketchbook-pack').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.zip';
 a.click();
 $('p-status').textContent = 'Batch ZIP downloaded!';
});

// ---------- PROJECTS & LIBRARY ----------
function renderProjects() {
 const grid = $('projects-grid');
 const filter = $('proj-filter').value;
 const projects = store.readProjects().filter(p => filter === 'all' || p.status === filter);
 grid.innerHTML = '';
 if (!projects.length) {
  grid.innerHTML = '<div class="panel"><p class="muted">No saved projects yet. Create a concept in the Create tab to auto-save it here.</p></div>';
  return;
 }
 for (const p of projects) {
  const card = document.createElement('div');
  card.className = 'project-card';
  card.innerHTML = `<div class="project-card-body"><span class="eyebrow">${p.status} · ${p.pack?.category || 'Concept'}</span><strong style="font-size:15px;">${p.name}</strong><p class="muted" style="margin:0;font-size:12px;">${(p.brief || '').slice(0, 110)}</p><div style="display:flex;gap:6px;margin-top:auto;"><button type="button" class="btn btn-sm btn-primary" data-open>Open</button><button type="button" class="btn btn-sm" data-dup>Duplicate</button><button type="button" class="btn btn-sm btn-ghost" data-del>Delete</button></div></div>`;
  card.querySelector('[data-open]').onclick = () => {
   state.activeProjectId = p.id;
   $('m-project-pill').textContent = 'Project: ' + p.name;
   if (p.pack) renderConceptPack(p.pack);
   $('c-brief').value = p.brief || '';
   switchView('create');
  };
  card.querySelector('[data-dup]').onclick = () => { store.duplicateProject(p.id); renderProjects(); };
  card.querySelector('[data-del]').onclick = () => { store.deleteProject(p.id); renderProjects(); };
  grid.append(card);
 }
}
$('proj-filter').addEventListener('change', renderProjects);
$('proj-new').addEventListener('click', () => { state.activeProjectId = null; switchView('create'); });

async function renderLibrary() {
 const libGrid = $('lib-assets-grid');
 const assets = await store.listAssets(null);
 const validAssets = assets.filter(a => a.dataUrl || a.blob);
 libGrid.innerHTML = validAssets.length ? '' : '<p class="muted">No generated assets yet.</p>';

 const groups = new Map();
 for (const a of validAssets) {
  const projName = a.projectId && a.projectId !== 'scratch' ? store.getProject(a.projectId)?.name : '';
  const title = (a.spec?.projectName || projName || (a.prompt || '').split(/[.,:;]/)[0].slice(0, 42) || 'Generated Concept').trim();
  const key = (a.projectId && a.projectId !== 'scratch' ? a.projectId : title.toLowerCase());
  if (!groups.has(key)) groups.set(key, { title, items: [] });
  groups.get(key).items.push(a);
 }

 for (const group of groups.values()) {
  const items = group.items.map(a => ({ ...a, src: a.dataUrl || URL.createObjectURL(a.blob) }));
  let activeIdx = 0;
  const card = document.createElement('div');
  card.className = 'stack-card';
  card.innerHTML = `<div class="stack-stage"><img src="${items[0].src}" alt="${group.title}"><span class="stack-count">${items.length} ${items.length === 1 ? 'asset' : 'in stack'}</span></div><div class="stack-thumbs"></div><div class="project-card-body"><strong style="font-size:13px;">${group.title}</strong><span class="muted" style="font-size:11px;">${items[0].kind}${items[0].model ? ' · ' + items[0].model : ''}</span><div style="display:flex;gap:6px;margin-top:auto;"><button type="button" class="btn btn-sm" data-open style="flex:1;">Open in Media Studio</button><button type="button" class="btn btn-sm btn-ghost" data-del>Delete</button></div></div>`;
  const mainImg = card.querySelector('.stack-stage img');
  const subLbl = card.querySelector('.project-card-body span');
  const thumbs = card.querySelector('.stack-thumbs');
  if (items.length > 1) {
   items.forEach((it, i) => {
    const tb = document.createElement('button');
    tb.type = 'button';
    tb.className = 'stack-thumb-btn' + (i === 0 ? ' active' : '');
    tb.title = `${it.kind}${it.model ? ' · ' + it.model : ''}`;
    tb.innerHTML = `<img src="${it.src}" alt="Version ${i + 1}">`;
    tb.onclick = () => {
     activeIdx = i;
     mainImg.src = it.src;
     subLbl.textContent = `${it.kind}${it.model ? ' · ' + it.model : ''}`;
     for (const el of thumbs.children) el.classList.remove('active');
     tb.classList.add('active');
    };
    thumbs.append(tb);
   });
  } else {
   thumbs.hidden = true;
  }
  card.querySelector('[data-open]').onclick = () => { showPreviewImage(items[activeIdx].src); switchView('media'); };
  card.querySelector('[data-del]').onclick = async () => {
   await store.deleteAsset(items[activeIdx].id);
   await renderLibrary();
   await refreshHistory();
  };
  libGrid.append(card);
 }

 const tabs = $('lib-ref-tabs');
 if (tabs && !tabs.children.length) {
  for (const cat of REFERENCE_CATEGORIES) {
   const b = document.createElement('button');
   b.type = 'button';
   b.className = 'chip';
   b.textContent = cat.label;
   b.dataset.refcat = cat.id;
   b.onclick = () => { state.refCategory = cat.id; renderReferenceStacks(); };
   tabs.append(b);
  }
 }
 renderReferenceStacks();

 const asGrid = $('lib-artstation-grid');
 if (asGrid && !asGrid.children.length) {
  for (const item of ARTSTATION_STUDIES) {
   const card = document.createElement('div');
   card.className = 'project-card';
   const btnLbl = item.category === 'Official Fan Kit' ? 'Supercell Fan Kit' : item.category === 'Design Guidelines' ? 'Supercell Make' : 'ArtStation';
   card.innerHTML = `<div class="project-card-body"><span class="eyebrow">${item.category}</span><strong style="font-size:14px;">${item.title}</strong><p class="muted" style="margin:0;font-size:12px;">${item.desc}</p><a class="btn btn-sm" style="margin-top:auto;" href="${item.url}" target="_blank" rel="noopener noreferrer">Open on ${btnLbl} ↗</a></div>`;
   asGrid.append(card);
  }
 }

 const palGrid = $('lib-palettes-grid');
 if (palGrid && !palGrid.children.length) {
  for (const [name, pal] of Object.entries(THEME_PALETTES)) {
   const card = document.createElement('div');
   card.className = 'project-card';
   const dots = [pal.primary, pal.secondary, pal.accent, pal.highlight, pal.shadow, pal.environment, pal.magicEffect]
    .map(hex => `<span class="swatch" style="background:${hex}" title="${hex}"></span>`).join('');
   card.innerHTML = `<div class="project-card-body"><strong style="font-size:14px;">${name}</strong><div class="swatch-row">${dots}</div><p class="muted" style="margin:0;font-size:11px;">${pal.summary}</p><button type="button" class="btn btn-sm" style="margin-top:auto;">Apply in Media Studio</button></div>`;
   card.querySelector('button').onclick = () => {
    $('m-theme').value = name;
    updateArtDirection();
    switchView('media');
   };
   palGrid.append(card);
  }
 }
}

$('lib-ref-search')?.addEventListener('input', renderReferenceStacks);

function renderReferenceStacks() {
 const fk = $('lib-fankit-grid');
 if (!fk) return;
 for (const b of $('lib-ref-tabs').children) {
  const active = b.dataset.refcat === state.refCategory;
  b.style.borderColor = active ? 'var(--accent)' : '';
  b.style.color = active ? 'var(--accent)' : '';
 }
 fk.innerHTML = '';
 const q = ($('lib-ref-search')?.value || '').trim().toLowerCase();
 const list = REFERENCE_STACKS.filter(s => (state.refCategory === 'all' || s.category === state.refCategory) && (!q || s.name.toLowerCase().includes(q) || s.studyNote.toLowerCase().includes(q)));
 for (const stack of list) {
  const card = document.createElement('div');
  card.className = 'stack-card';
  card.innerHTML = `<div class="stack-stage"><img src="${stack.items[0].src}" alt="${stack.name}"><span class="stack-count">${stack.items.length} ${stack.items.length === 1 ? 'asset' : 'in stack'}</span></div><div class="stack-thumbs"></div><div class="project-card-body"><strong style="font-size:13px;">${stack.name}</strong><span class="muted" style="font-size:11px;">${stack.items[0].label}</span><p class="muted" style="margin:0;font-size:11px;">${stack.studyNote}</p><button type="button" class="btn btn-sm" style="margin-top:auto;">Draft original fan concept</button></div>`;
  const mainImg = card.querySelector('.stack-stage img');
  const subLbl = card.querySelector('.project-card-body span');
  const thumbs = card.querySelector('.stack-thumbs');
  if (stack.items.length > 1) {
   stack.items.forEach((it, i) => {
    const tb = document.createElement('button');
    tb.type = 'button';
    tb.className = 'stack-thumb-btn' + (i === 0 ? ' active' : '');
    tb.title = it.label;
    tb.innerHTML = `<img src="${it.src}" alt="${it.label}">`;
    tb.onclick = () => {
     mainImg.src = it.src;
     subLbl.textContent = it.label;
     for (const el of thumbs.children) el.classList.remove('active');
     tb.classList.add('active');
    };
    thumbs.append(tb);
   });
  } else {
   thumbs.hidden = true;
  }
  card.querySelector('.project-card-body button').onclick = () => {
   $('c-brief').value = `Original fan concept inspired by ${stack.name}: `;
   switchView('create');
  };
  fk.append(card);
 }
}

// ---------- INIT ----------
populateMediaControls();
updateArtDirection();
loadImageCatalog();
const initialAccount=refreshAccount();
refreshHistory();
const initialHash = location.hash.replace('#', '');
if (VIEWS.includes(initialHash)) switchView(initialHash);
