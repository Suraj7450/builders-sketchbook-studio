'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {buildPack}=require('../lib/concept-provider');
const spec={category:'auto',theme:'auto'},key='sk_concept_redaction_fixture';
const core={name:'Bell Runner',mechanic:'Grants a brief movement boost to the nearest ally.',tradeoff:'Only the first ally benefits.',category:'troop',theme:' moonvale '};

test('core survives missing socials; provider aliases and line lists keep their text',()=>{
 const raw={...core,name:undefined,title:core.name,tradeoff:undefined,counterplay:core.tradeoff,
  art_direction:'A courier with a copper bell.',shot_list:['Show the whole troop','Show the ability']};
 const p=buildPack(JSON.stringify(raw),spec,key);
 assert.equal(p.name,core.name);assert.equal(p.category,'Troop');assert.equal(p.theme,'Moonvale');assert.equal(p.partial,true);
 assert.deepEqual(p.sections.map(s=>s[0]),['Concept','Storyboard','Editable AI prompt']);
 assert.equal(p.sections[1][1],'Show the whole troop\nShow the ability');
 assert.equal(p.sections[2][1],raw.art_direction);
});
test('an explicitly selected category and theme do not need to be repeated by the model',()=>{
 const p=buildPack(JSON.stringify({...core,category:undefined,theme:undefined}),{category:'Hero',theme:'Emberworks'},key);
 assert.equal(p.category,'Hero');assert.equal(p.theme,'Emberworks');
});
test('reject empty, truncated, core-incomplete, unresolved Auto, and escaped-secret results',()=>{
 for(const raw of [null,[],{}, {...core,tradeoff:''},{...core,category:'invalid'}]){
  assert.throws(()=>buildPack(JSON.stringify(raw),spec,key),{status:502});
 }
 assert.throws(()=>buildPack('{"name":"unfinished',spec,key),/did not finish a readable concept/);
 const secret=JSON.stringify({...core,visual:key}).replace(key,'\\u0073'+key.slice(1));
 assert.throws(()=>buildPack(secret,spec,key),/unexpected response/);
});
