// Browser-local Image Editing Tools for Media Studio (clearly labeled as local processing)

export function loadImageFromSrc(src) {
 return new Promise((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Could not load image for editing.'));
  img.src = src;
 });
}

export async function applyAdjustments(src, { brightness = 100, contrast = 100, saturate = 100, cropRatio = 'original', removeBackdrop = false } = {}) {
 const img = await loadImageFromSrc(src);
 const sw = img.naturalWidth || img.width;
 const sh = img.naturalHeight || img.height;

 let sx = 0, sy = 0, cw = sw, ch = sh;
 const ratios = { '1:1': 1, '4:5': 4 / 5, '9:16': 9 / 16, '16:9': 16 / 9 };
 if (ratios[cropRatio]) {
  const target = ratios[cropRatio];
  const current = sw / sh;
  if (current > target) {
   cw = Math.round(sh * target);
   sx = Math.round((sw - cw) / 2);
  } else {
   ch = Math.round(sw / target);
   sy = Math.round((sh - ch) / 2);
  }
 }

 const canvas = document.createElement('canvas');
 canvas.width = cw;
 canvas.height = ch;
 const ctx = canvas.getContext('2d');
 ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
 ctx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);
 ctx.filter = 'none';

 if (removeBackdrop) {
  const frame = ctx.getImageData(0, 0, cw, ch);
  const d = frame.data;
  // Sample top-left corner as backdrop key color
  const kr = d[0], kg = d[1], kb = d[2];
  const isMagenta = kr > 200 && kg < 60 && kb > 200;
  const tol = isMagenta ? 95 : 42;
  for (let i = 0; i < d.length; i += 4) {
   const dist = Math.abs(d[i] - kr) + Math.abs(d[i + 1] - kg) + Math.abs(d[i + 2] - kb);
   if (dist < tol) {
    d[i + 3] = 0;
   } else if (dist < tol + 24) {
    d[i + 3] = Math.round(((dist - tol) / 24) * 255);
   }
  }
  ctx.putImageData(frame, 0, 0);
 }

 return new Promise(resolve => canvas.toBlob(blob => resolve({ blob, dataUrl: canvas.toDataURL('image/png'), width: cw, height: ch }), 'image/png'));
}
