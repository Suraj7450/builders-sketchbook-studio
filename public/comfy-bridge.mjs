// Optional Local ComfyUI Bridge (127.0.0.1:8188 / localhost:8188)
// Enables unlimited local GPU generation (FLUX, SDXL, ControlNet, Wan 2.1, LTX-Video) when the user runs ComfyUI locally.

const ALLOWED_ORIGINS = new Set(['http://127.0.0.1:8188', 'http://localhost:8188']);

export function normalizeComfyUrl(input) {
 try {
  const u = new URL(input || 'http://127.0.0.1:8188');
  return ALLOWED_ORIGINS.has(u.origin) ? u.origin : null;
 } catch {
  return null;
 }
}

export async function checkComfyStatus(baseUrl = 'http://127.0.0.1:8188', fetcher = fetch) {
 const origin = normalizeComfyUrl(baseUrl);
 if (!origin) return { available: false, reason: 'Only localhost:8188 or 127.0.0.1:8188 is permitted.' };
 try {
  const res = await fetcher(origin + '/system_stats', { mode: 'cors', cache: 'no-store', signal: AbortSignal.timeout(3000) });
  if (!res.ok) return { available: false, reason: 'ComfyUI returned HTTP ' + res.status };
  const stats = await res.json();
  return { available: true, origin, devices: stats?.devices || [] };
 } catch {
  return { available: false, reason: 'ComfyUI is not running on ' + origin + ' (start ComfyUI with --enable-cors-header).' };
 }
}

export function buildFluxComfyWorkflow({ positive, negative, width = 896, height = 1152, seed = Math.floor(Math.random() * 2147483647), ckpt = 'flux1-schnell-fp8.safetensors' }) {
 return {
  '3': { class_type: 'KSampler', inputs: { seed, steps: 4, cfg: 1.0, sampler_name: 'euler', scheduler: 'simple', denoise: 1.0, model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
  '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
  '5': { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
  '6': { class_type: 'CLIPTextEncode', inputs: { text: positive, clip: ['4', 1] } },
  '7': { class_type: 'CLIPTextEncode', inputs: { text: negative || 'text, watermark, blurry, photorealistic', clip: ['4', 1] } },
  '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
  '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'sketchbook', images: ['8', 0] } }
 };
}

export async function runComfyWorkflow(baseUrl, workflow, fetcher = fetch) {
 const origin = normalizeComfyUrl(baseUrl);
 if (!origin) throw new Error('Invalid local ComfyUI address.');
 const queued = await fetcher(origin + '/prompt', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt: workflow })
 });
 if (!queued.ok) throw new Error('ComfyUI rejected the workflow (' + queued.status + ').');
 const { prompt_id: promptId } = await queued.json();
 if (!promptId) throw new Error('ComfyUI did not return a prompt_id.');
 for (let i = 0; i < 600; i++) {
  await new Promise(r => setTimeout(r, 1000));
  const histRes = await fetcher(origin + '/history/' + encodeURIComponent(promptId));
  if (!histRes.ok) continue;
  const hist = await histRes.json();
  const entry = hist[promptId];
  if (!entry) continue;
  if(entry.status?.status_str==='error')throw Error('ComfyUI could not render the image. Check its console and GPU memory.');
  const outputs = Object.values(entry.outputs || {});
  const img = outputs.flatMap(o => o.images || [])[0];
  if (img) {
   const imgUrl = `${origin}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || '')}&type=${encodeURIComponent(img.type || 'output')}`;
   const blob = await (await fetcher(imgUrl)).blob();
   return { blob, filename: img.filename };
  }
 }
 throw new Error('ComfyUI workflow timed out after 10 minutes.');
}

export async function localImageWorkflow(origin,ratio,compiled,fetcher=fetch){
 const base=normalizeComfyUrl(origin);
 if(!base)throw Error('Use the local ComfyUI address in Settings.');
 const response=await fetcher(base+'/object_info/CheckpointLoaderSimple',{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Could not load ComfyUI checkpoints.');
 const names=(await response.json()).CheckpointLoaderSimple.input.required.ckpt_name[0];
 const sd='v1-5-pruned-emaonly-fp16.safetensors';
 const small=names.includes(sd);
 if(!small&&!names.includes('flux1-schnell-fp8.safetensors'))throw Error('Install '+sd+' in ComfyUI/models/checkpoints, then refresh ComfyUI.');
 const [width,height]=({square:[448,448],portrait:[288,512],landscape:[512,288],feed:[384,480]})[ratio]||[512,512];
 const workflow=buildFluxComfyWorkflow({positive:compiled.positive,negative:compiled.negative,width,height});
 if(small){
  workflow['4'].inputs.ckpt_name=sd;
  Object.assign(workflow['3'].inputs,{steps:20,cfg:7,sampler_name:'euler_ancestral',scheduler:'normal'});
  workflow['8'].class_type='VAEDecodeTiled';
  Object.assign(workflow['8'].inputs,{tile_size:256,overlap:64,temporal_size:64,temporal_overlap:8});
 }
 return workflow;
}

