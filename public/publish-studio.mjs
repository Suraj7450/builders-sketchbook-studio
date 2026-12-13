// Social Media Publishing Studio — Safe zones, multi-platform rendering & zero-dependency ZIP batch export

export const PUBLISH_FORMATS = [
 { id: 'ig-feed', label: 'Instagram Feed (4:5)', width: 1080, height: 1350, safeTop: 90, safeBottom: 140 },
 { id: 'ig-square', label: 'Instagram Square (1:1)', width: 1080, height: 1080, safeTop: 70, safeBottom: 110 },
 { id: 'ig-story', label: 'Instagram Story / Reel (9:16)', width: 1080, height: 1920, safeTop: 220, safeBottom: 340 },
 { id: 'yt-shorts', label: 'YouTube Shorts (9:16)', width: 1080, height: 1920, safeTop: 180, safeBottom: 360 },
 { id: 'yt-thumb', label: 'YouTube Thumbnail (16:9)', width: 1280, height: 720, safeTop: 48, safeBottom: 72 },
 { id: 'landscape', label: 'Landscape Showcase (16:9)', width: 1920, height: 1080, safeTop: 70, safeBottom: 90 },
 { id: 'whatsapp', label: 'WhatsApp Channel (4:5)', width: 1080, height: 1350, safeTop: 80, safeBottom: 110 }
];

export function renderPublishCanvas(canvas, img, opts = {}) {
 const fmt = PUBLISH_FORMATS.find(f => f.id === opts.formatId) || PUBLISH_FORMATS[0];
 canvas.width = fmt.width;
 canvas.height = fmt.height;
 const ctx = canvas.getContext('2d');
 const w = fmt.width, h = fmt.height;
 const accent = opts.accent || '#F5A623';
 const bgTop = opts.bgTop || '#161B26';
 const bgBot = opts.bgBot || '#0B0D12';

 const grad = ctx.createLinearGradient(0, 0, 0, h);
 grad.addColorStop(0, bgTop);
 grad.addColorStop(1, bgBot);
 ctx.fillStyle = grad;
 ctx.fillRect(0, 0, w, h);

 // Subtle radial glow behind artwork
 const rad = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, Math.max(w, h) * 0.55);
 rad.addColorStop(0, accent + '26');
 rad.addColorStop(1, 'transparent');
 ctx.fillStyle = rad;
 ctx.fillRect(0, 0, w, h);

 if (img && (img.naturalWidth || img.width)) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const isWide = w > h;
  const boxW = isWide ? w * 0.52 : w * 0.86;
  const boxH = isWide ? h * 0.78 : h * 0.56;
  const scale = Math.min(boxW / sw, boxH / sh);
  const dw = sw * scale, dh = sh * scale;
  const dx = isWide ? w * 0.06 + (boxW - dw) / 2 : (w - dw) / 2;
  const dy = isWide ? (h - dh) / 2 : fmt.safeTop + (boxH - dh) / 2 + 24;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, 24);
  ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
 }

 const isWide = w > h;
 const textX = isWide ? w * 0.62 : w / 2;
 ctx.textAlign = isWide ? 'left' : 'center';

 // Category & Fan-concept eyebrow
 ctx.font = `700 ${Math.round(h * 0.022)}px Inter, Arial, sans-serif`;
 ctx.fillStyle = accent;
 const tag = (opts.category || 'FAN CONCEPT').toUpperCase() + (opts.handle ? '  ·  ' + opts.handle : '');
 ctx.fillText(tag, textX, isWide ? h * 0.24 : fmt.safeTop + 26, isWide ? w * 0.34 : w * 0.86);

 // Headline
 const title = opts.title || 'Untitled Concept';
 const titleSize = Math.round(isWide ? h * 0.075 : h * 0.052);
 ctx.font = `900 ${titleSize}px Inter, Arial, sans-serif`;
 ctx.fillStyle = '#FFFFFF';
 ctx.fillText(title, textX, isWide ? h * 0.36 : h - fmt.safeBottom - 115, isWide ? w * 0.34 : w * 0.86);

 // Tagline
 if (opts.tagline) {
  ctx.font = `500 ${Math.round(isWide ? h * 0.032 : h * 0.026)}px Inter, Arial, sans-serif`;
  ctx.fillStyle = '#C7CFDF';
  ctx.fillText(opts.tagline, textX, isWide ? h * 0.45 : h - fmt.safeBottom - 62, isWide ? w * 0.34 : w * 0.84);
 }

 // Unofficial Fan Concept Disclosure
 ctx.font = `600 ${Math.round(h * 0.017)}px Inter, Arial, sans-serif`;
 ctx.fillStyle = 'rgba(255,255,255,0.58)';
 ctx.fillText('UNOFFICIAL FAN CONCEPT · NOT ENDORSED BY SUPERCELL', textX, h - fmt.safeBottom - 14, isWide ? w * 0.34 : w * 0.88);

 // Safe-zone guide overlay (preview only)
 if (opts.showSafeZones) {
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 166, 35, 0.7)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.strokeRect(36, fmt.safeTop, w - 72, h - fmt.safeTop - fmt.safeBottom);
  ctx.restore();
 }
}

// Minimal CRC32 + Stored ZIP archive builder (zero external dependencies)
const CRC_TABLE = (() => {
 const t = new Uint32Array(256);
 for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  t[i] = c >>> 0;
 }
 return t;
})();

function crc32(bytes) {
 let c = 0xffffffff;
 for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
 return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBlob(files) {
 const encoder = new TextEncoder();
 const parts = [];
 const central = [];
 let offset = 0;

 for (const { name, bytes } of files) {
  const nameBytes = encoder.encode(name);
  const crc = crc32(bytes);
  const local = new Uint8Array(30 + nameBytes.length);
  const lv = new DataView(local.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(8, 0, true); // stored
  lv.setUint32(14, crc, true);
  lv.setUint32(18, bytes.length, true);
  lv.setUint32(22, bytes.length, true);
  lv.setUint16(26, nameBytes.length, true);
  local.set(nameBytes, 30);
  parts.push(local, bytes);

  const cd = new Uint8Array(46 + nameBytes.length);
  const cv = new DataView(cd.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, bytes.length, true);
  cv.setUint32(24, bytes.length, true);
  cv.setUint16(28, nameBytes.length, true);
  cv.setUint32(42, offset, true);
  cd.set(nameBytes, 46);
  central.push(cd);

  offset += local.length + bytes.length;
 }

 const centralSize = central.reduce((s, c) => s + c.length, 0);
 const eocd = new Uint8Array(22);
 const ev = new DataView(eocd.buffer);
 ev.setUint32(0, 0x06054b50, true);
 ev.setUint16(8, files.length, true);
 ev.setUint16(10, files.length, true);
 ev.setUint32(12, centralSize, true);
 ev.setUint32(16, offset, true);

 return new Blob([...parts, ...central, eocd], { type: 'application/zip' });
}
