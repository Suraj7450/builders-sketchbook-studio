import { localBase, localKey, localRoute } from './local-gateway.mjs';
import { normalizeComfyUrl } from './comfy-bridge.mjs';

async function record(id, mode='get', value) {
 const db = await new Promise((resolve,reject)=>{
  const open=indexedDB.open('sketchbook-local-connections',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('profiles');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
 });
 try {
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('profiles',mode==='get'?'readonly':'readwrite');
   const store=tx.objectStore('profiles');
   const req=mode==='put'?store.put(value,id):store[mode](id);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error);
  });
 } finally {db.close();}
}

export function localProfile(owner){
 const id=type=>JSON.stringify([owner,type]);
 return {
  read:type=>record(id(type)),
  forget:type=>record(id(type),'delete'),
  async saveComfy(address){
   const url=normalizeComfyUrl(address);
   if(!url||address.trim().replace(/\/$/,'')!==url)throw Error('Use http://127.0.0.1:8188 or http://localhost:8188.');
   await record(id('comfy'),'put',{url});
  },
  async saveFree(address,chain,key){
   const url=localBase(address), route=localRoute(chain);
   if(!url||!route)throw Error('Check the local gateway URL and named model chain.');
   if(!key){
    const old=await record(id('fl'));
    if(!old||old.url!==url)throw Error('Enter a key for this gateway address.');
    return record(id('fl'),'put',{...old,route});
   }
   if(!localKey.test(key))throw Error('Enter a valid freellmapi- key.');
   const cipher=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id('fl')+url)},cipher,new TextEncoder().encode(key));
   await record(id('fl'),'put',{url,route,iv,cipher,sealed});
  },
  async key(address){
   const row=await record(id('fl'));
   if(!row)return '';
   if(row.url!==localBase(address))throw Error('Enter a new local key for this address.');
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:new TextEncoder().encode(id('fl')+row.url)},row.cipher,row.sealed);
   return new TextDecoder().decode(bytes);
  }
 };
}
