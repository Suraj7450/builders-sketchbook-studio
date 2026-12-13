// Account-scoped Project & Asset Persistence (localStorage + IndexedDB for binary images)
const DB_NAME = 'sketchbook-studio-v2';
const STORE_ASSETS = 'assets';

function openDB() {
 return new Promise((resolve, reject) => {
  if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
  const req = indexedDB.open(DB_NAME, 1);
  req.onupgradeneeded = () => {
   const db = req.result;
   if (!db.objectStoreNames.contains(STORE_ASSETS)) {
    const store = db.createObjectStore(STORE_ASSETS, { keyPath: 'id' });
    store.createIndex('scope', 'scope', { unique: false });
   }
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
 });
}

export function createProjectStore(getOwner = () => 'guest') {
 const listKey = () => `sketchbook-v2-projects:${getOwner() || 'guest'}`;

 function readProjects() {
  try {
   const raw = localStorage.getItem(listKey());
   const parsed = raw ? JSON.parse(raw) : [];
   return Array.isArray(parsed) ? parsed : [];
  } catch {
   return [];
  }
 }

 function writeProjects(projects) {
  try {
   localStorage.setItem(listKey(), JSON.stringify(projects));
   return true;
  } catch {
   return false;
  }
 }

 function saveProject(project) {
  const projects = readProjects();
  const now = new Date().toISOString();
  const id = project.id || ('proj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
  const entry = {
   status: 'Draft',
   favorite: false,
   archived: false,
   ...project,
   id,
   updatedAt: now,
   createdAt: project.createdAt || now
  };
  const idx = projects.findIndex(p => p.id === id);
  if (idx >= 0) projects[idx] = entry;
  else projects.unshift(entry);
  writeProjects(projects);
  return entry;
 }

 function getProject(id) {
  return readProjects().find(p => p.id === id) || null;
 }

 function deleteProject(id) {
  const projects = readProjects().filter(p => p.id !== id);
  writeProjects(projects);
 }

 function duplicateProject(id) {
  const src = getProject(id);
  if (!src) return null;
  const copy = structuredClone(src);
  delete copy.id;
  delete copy.createdAt;
  copy.name = (src.name || 'Untitled') + ' (Copy)';
  copy.status = 'Draft';
  return saveProject(copy);
 }

 async function saveAsset({ projectId, blob, dataUrl, kind = 'generated', prompt = '', model = '', spec = null }) {
  const owner = getOwner() || 'guest';
  const id = 'ast_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const record = {
   id,
   scope: `${owner}:${projectId || 'scratch'}`,
   owner,
   projectId: projectId || 'scratch',
   kind,
   prompt,
   model,
   spec,
   blob: blob || null,
   dataUrl: dataUrl || null,
   createdAt: new Date().toISOString()
  };
  try {
   const db = await openDB();
   await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ASSETS, 'readwrite');
    tx.objectStore(STORE_ASSETS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
   });
  } catch {
   // Fallback: keep lightweight metadata only if IndexedDB fails
  }
  return record;
 }

 async function listAssets(projectId = null) {
  const owner = getOwner() || 'guest';
  try {
   const db = await openDB();
   return await new Promise((resolve) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const store = tx.objectStore(STORE_ASSETS);
    const req = projectId
     ? store.index('scope').getAll(`${owner}:${projectId}`)
     : store.getAll();
    req.onsuccess = () => {
     const items = (req.result || []).filter(a => a.owner === owner && (!projectId || a.projectId === projectId));
     items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
     resolve(items);
    };
    req.onerror = () => resolve([]);
   });
  } catch {
   return [];
  }
 }

 async function deleteAsset(id) {
  const owner = getOwner() || 'guest';
  try {
   const db = await openDB();
   await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ASSETS, 'readwrite');
    const store = tx.objectStore(STORE_ASSETS);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
     if (getReq.result && getReq.result.owner === owner) store.delete(id);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
   });
  } catch {}
 }

 return {
  readProjects,
  saveProject,
  getProject,
  deleteProject,
  duplicateProject,
  saveAsset,
  listAssets,
  deleteAsset
 };
}
