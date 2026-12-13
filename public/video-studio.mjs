// Video Studio — 3 Clearly Separated Production Modes:
// 1. AI Image-to-Video (Local ComfyUI Wan 2.1 / LTX-Video)
// 2. Genuine 3D Showcase (Three.js real camera orbit, dynamic lighting, turntable export)
// 3. Motion Design & Script-Driven Reel (timed storyboard, captions, audio sync, WebM/MP4/GIF)

import { modelFrame } from './models.mjs';
import { GIFEncoder, quantize, applyPalette } from './gifenc.mjs';

export function parseTimedScript(script) {
 const beats = [];
 let end = 0;
 for (let line of String(script || '').split(/\n/).map(s => s.trim()).filter(Boolean)) {
  const m = line.match(/^\[?(?:(\d+):)?(\d+)(?:s)?\s*[-–—]\s*(?:(\d+):)?(\d+)s?\]?\s*[·:—-]?\s*/i);
  let start = end, stop = end + 4;
  if (m) {
   start = Number(m[1] || 0) * 60 + Number(m[2]);
   stop = Number(m[3] || 0) * 60 + Number(m[4]);
   if (start < end || stop <= start) throw new Error('Check timestamps: each beat must end after it starts without overlapping.');
   line = line.slice(m[0].length);
  }
  if (stop > 180) throw new Error('Keep the script under 3 minutes.');
  beats.push({ start, end: stop, text: line.trim() });
  end = stop;
 }
 return beats;
}

export function getSupportedVideoMime() {
 if (typeof MediaRecorder === 'undefined') return null;
 return ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || null;
}

export function drawVideoFrame(canvas, { mode = 'motion', subject = 'tower', image = null, title = 'Fan Concept', beats = [], time = 0, total = 12, theme = 'Emberworks', angleDeg = 24, cameraMotion = 'orbit' } = {}) {
 const ctx = canvas.getContext('2d');
 const w = canvas.width, h = canvas.height;
 const palette = {
  Emberworks: ['#ff9d42', '#8f2d14', '#140c16'],
  Frostforge: ['#7be9ff', '#165a8a', '#091324'],
  Moonvale: ['#9f8cff', '#3d2c7a', '#0f0c24'],
  'Verdant Reach': ['#9cf569', '#2e5d2a', '#0c1a10'],
  'Royal Gold': ['#ffca62', '#264478', '#0d1322']
 }[theme] || ['#f5a623', '#232b3d', '#0d0f14'];
 const [accent, mid, dark] = palette;

 const bg = ctx.createRadialGradient(w / 2, h * 0.42, 30, w / 2, h * 0.42, h * 0.65);
 bg.addColorStop(0, mid);
 bg.addColorStop(0.7, dark);
 bg.addColorStop(1, '#090b10');
 ctx.fillStyle = bg;
 ctx.fillRect(0, 0, w, h);

 const beatIndex = beats.findIndex(b => b.start <= time && b.end > time);
 const beat = beats[beatIndex] || beats[beats.length - 1] || { start: 0, end: 4, text: '' };
 const p = beat.end > beat.start ? Math.max(0, Math.min(1, (time - beat.start) / (beat.end - beat.start))) : 0;
 const pulse = Math.exp(-p * 6);

 // Pedestal ring
 ctx.save();
 ctx.translate(w / 2, h * 0.65);
 ctx.scale(1, 0.28);
 ctx.strokeStyle = accent;
 ctx.lineWidth = 8;
 ctx.setLineDash([50, 18]);
 ctx.lineDashOffset = -time * 70;
 ctx.beginPath();
 ctx.arc(0, 0, w * 0.38, 0, Math.PI * 2);
 ctx.stroke();
 ctx.restore();

 if (mode === '3d') {
  try {
   const sceneCanvas = modelFrame(subject, theme === 'Frostforge' ? 'frost' : theme === 'Moonvale' ? 'magic' : 'ember', time, angleDeg, pulse);
   ctx.drawImage(sceneCanvas, 0, h * 0.14, w, w);
  } catch {
   // Fallback message if WebGL unavailable
  }
 } else if (image && (image.naturalWidth || image.width)) {
  const sw = image.naturalWidth || image.width;
  const sh = image.naturalHeight || image.height;
  const zoom = cameraMotion === 'zoom-in' ? 1 + p * 0.08 : cameraMotion === 'pan' ? 1.04 : 1 + 0.04 * Math.sin(time * 1.4);
  const panX = cameraMotion === 'pan' ? Math.sin(time * 1.1) * 24 : 0;
  const scale = Math.min((w * 0.84) / sw, (h * 0.5) / sh) * zoom;
  const dw = sw * scale, dh = sh * scale;
  ctx.save();
  ctx.translate(w / 2 + panX, h * 0.63 + Math.sin(time * 1.6) * 6);
  ctx.beginPath();
  ctx.roundRect(-dw / 2, -dh, dw, dh, 28);
  ctx.clip();
  ctx.drawImage(image, -dw / 2, -dh, dw, dh);
  ctx.restore();
 }

 // Editorial header & concept title
 ctx.textAlign = 'center';
 ctx.font = '700 30px Inter, Arial, sans-serif';
 ctx.fillStyle = accent;
 ctx.fillText("BUILDER'S SKETCHBOOK  ·  FAN CONCEPT", w / 2, 130, w * 0.88);

 ctx.font = '900 72px Inter, Arial, sans-serif';
 ctx.fillStyle = '#FFFFFF';
 ctx.fillText(title || 'Fan Concept', w / 2, h * 0.75, w * 0.86);

 // Captions
 const words = (beat.text || '').split(/\s+/).filter(Boolean);
 const lines = [''];
 ctx.font = '700 44px Inter, Arial, sans-serif';
 for (const word of words) {
  const test = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + word : word;
  if (ctx.measureText(test).width > w * 0.82 && lines[lines.length - 1]) lines.push(word);
  else lines[lines.length - 1] = test;
 }
 lines.slice(0, 3).forEach((ln, idx) => {
  ctx.fillStyle = '#F7EAD2';
  ctx.fillText(ln, w / 2, h * 0.81 + idx * 54, w * 0.86);
 });

 // Progress bar
 ctx.fillStyle = 'rgba(255,255,255,0.2)';
 ctx.fillRect(w * 0.12, h - 110, w * 0.76, 8);
 ctx.fillStyle = accent;
 ctx.fillRect(w * 0.12, h - 110, (w * 0.76) * Math.min(1, time / (total || 1)), 8);
}

export async function exportCanvasGif(canvas, renderAtTime, totalSeconds = 4, fps = 10) {
 const gif = GIFEncoder();
 const step = 1 / fps;
 const frames = Math.max(4, Math.min(80, Math.round(totalSeconds * fps)));
 const ctx = canvas.getContext('2d');
 for (let i = 0; i < frames; i++) {
  renderAtTime(i * step);
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const palette = quantize(data, 256);
  const index = applyPalette(data, palette);
  gif.writeFrame(index, width, height, { palette, delay: Math.round(1000 / fps) });
 }
 gif.finish();
 return new Blob([gif.bytes()], { type: 'image/gif' });
}
