'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');

const entry = { name: 'Village lookout', prompt: 'A village lookout' };

test('reel timing keeps scenes that cross a minute boundary', async () => {
 const { visualJob } = await import('../public/visual-job.mjs');
 const result = visualJob({
  title: 'Short / Reel script',
  value: '[0:58\u20131:04] Intro\n[1:04\u20131:12] Reveal'
 }, entry);
 assert.deepEqual(result.frames, [
  { text: 'Intro', seconds: 6 },
  { text: 'Reveal', seconds: 8 }
 ]);
 assert.doesNotMatch(result.prompt, /1:04|1:12/);
});

test('reel timing still accepts seconds, padded clocks, and untimed lines', async () => {
 const { visualJob } = await import('../public/visual-job.mjs');
 const result = visualJob({
  title: 'Reel script',
  value: '[0-3s] Intro\n[00:03 - 00:09] Reveal'
 }, entry);
 assert.deepEqual(result.frames, [
  { text: 'Intro', seconds: 3 },
  { text: 'Reveal', seconds: 6 }
 ]);
 assert.deepEqual(visualJob({
  title: 'Reel script', value: 'Intro\nReveal'
 }, entry).frames, [
  { text: 'Intro', seconds: 5 },
  { text: 'Reveal', seconds: 5 }
 ]);
});
