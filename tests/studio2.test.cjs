'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { buildVisualSpec, enhancePrompt, compileProviderPrompt } = require('../lib/art-direction');
const { buildPack, renderImage } = require('../lib/concept-provider');

test('art-direction engine classifies skin, building, decoration, and character accurately', () => {
 const skin = buildVisualSpec({ brief: 'Emberfang Barbarian troop skin with charcoal fabric, glowing ember seams and fang belt charm' });
 assert.equal(skin.contentType, 'Troop skin');
 assert.equal(skin.subject, 'Barbarian');
 assert.equal(skin.theme, 'Emberworks');
 assert.equal(skin.constraints.cosmeticOnly, true);
 assert.equal(skin.identity.preserveBaseSilhouette, true);

 const obs = buildVisualSpec({ brief: 'Magical Village Observatory built from rounded stone, dark timber, polished brass and floating blue crystal telescope' });
 assert.equal(obs.contentType, 'Building');
 assert.equal(obs.camera.angle, 'village-isometric');

 const tree = buildVisualSpec({ brief: 'Limited-time Moonvale lantern tree decoration with glowing blue hanging lanterns and carved stone base' });
 assert.equal(tree.contentType, 'Decoration');
 assert.equal(tree.theme, 'Moonvale');
 assert.equal(tree.constraints.cosmeticOnly, true);

 const courier = buildVisualSpec({ brief: 'Original cheerful village courier with oversized leather backpack, copper bell and confident running pose' });
 assert.equal(courier.pose.preset, 'running');

 const customCam = buildVisualSpec({ brief: 'Emberfang Barbarian', cameraAngle: 'custom', customYaw: -90, customPitch: 35 });
 assert.equal(customCam.camera.angle, 'custom');
 assert.match(customCam.camera.anglePrompt, /elevated 35-degree isometric village camera.*strict left side profile view/);
});

test('prompt enhancer and provider compiler adapt cleanly to mode and reference image', () => {
 const spec = buildVisualSpec({ brief: 'Emberfang Barbarian skin', theme: 'Emberworks', pose: 'hero-reveal' });
 const auto = enhancePrompt('Emberfang Barbarian skin', spec, 'smart-auto');
 const simple = enhancePrompt('Emberfang Barbarian skin', spec, 'simplify');
 assert.ok(auto.length > simple.length);
 assert.match(auto, /Barbarian/);

 const kontext = compileProviderPrompt('Change wraps to frostfur', spec, { provider: 'kontext', hasReference: true, referenceRole: 'character' });
 assert.match(kontext.positive, /Preserve ONLY the character identity/);
 assert.match(kontext.positive, /New pose & expression:/);

 const poseRef = compileProviderPrompt('Change character to archer', spec, { provider: 'kontext', hasReference: true, referenceRole: 'pose' });
 assert.doesNotMatch(poseRef.positive, /New pose & expression:/);
});

test('server-side buildPack recovers wrapped, think-prefixed, and truncated JSON', () => {
 const wrapped = '<think>planning</think>\nHere is the concept:\n```json\n{"category":"Troop skin","theme":"Emberworks","name":"Emberfang","mechanic":"500-gem cosmetic\nskin with ember flourish","tradeoff":"Cosmetic only; same stats",}\n```';
 const pack = buildPack(wrapped, { category: 'auto', theme: 'auto', brief: 'Emberfang', baseName: '', source: null }, 'sk-secret-key-1234567890');
 assert.equal(pack.name, 'Emberfang');
 assert.equal(pack.category, 'Troop skin');
 assert.equal(pack.partial, true);
});

test('renderImage dispatches /v1/images/edits for reference images on FLUX.2 Klein 4B and blocks text-only models', async () => {
 const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXQAAAAASUVORK5CYII=', 'base64');
 const dataUrl = 'data:image/png;base64,' + png.toString('base64');

 await assert.rejects(
  renderImage(async () => new Response(png), 'sk_test_key_123456789012', 'Edit test', { preset: 'draft', width: 576, height: 1024 }, dataUrl),
  /does not support reference images/
 );

 let hitUrl = '', hitMethod = '';
 const res = await renderImage(async (url, opts) => {
  hitUrl = url;
  hitMethod = opts.method;
  return new Response(png, { status: 200, headers: { 'Content-Type': 'image/png' } });
 }, 'sk_test_key_123456789012', 'Keep face, add ember wraps', { preset: 'detail', width: 864, height: 1080 }, dataUrl);

 assert.equal(hitUrl, 'https://gen.pollinations.ai/v1/images/edits');
 assert.equal(hitMethod, 'POST');
 assert.equal(res.type, 'image/png');
});
