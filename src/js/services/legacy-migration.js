// G7.3.5: staged import only; never activates the new filesystem.
export const LEGACY_KEY = 'windowsxpforphone.fs.v1';
const MIME = 'text/plain;charset=utf-8';
const fail = code => { throw new Error(code); };
const validId = v => typeof v === 'string' && !!v.trim();
const allowed = new Set(['id','parent','name','type','text','deleted','deletedAt']);
export function parseLegacy(raw) {
    if (raw === null) return null; // missing is not an empty disk
    if (typeof raw !== 'string') fail('LEGACY_INVALID_SOURCE');
    let records;
    try { records = JSON.parse(raw); } catch { fail('LEGACY_INVALID_JSON'); }
    if (!Array.isArray(records)) fail('LEGACY_INVALID_ARRAY');
    const ids = new Map();
    const names = new Set();
    const nodes = [{id:'root',parent:null,name:'C:',type:'folder',trashState:'active',createdAt:null,updatedAt:null,revision:1}];
    const contents = [];
    for (const r of records) {
        if (!r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).some(k=>!allowed.has(k))) fail('LEGACY_INVALID_RECORD');
        if (!validId(r.id) || r.id==='root' || ids.has(r.id) || !validId(r.parent)) fail('LEGACY_INVALID_ID');
        if (!['file','folder'].includes(r.type)) fail('LEGACY_INVALID_TYPE');
        if (typeof r.name!=='string' || !r.name || r.name!==r.name.trim() || r.name.length>100 || /[\\/:*?"<>|]/.test(r.name) || ['.','..'].includes(r.name)) fail('LEGACY_INVALID_NAME');
        if ('deleted' in r && typeof r.deleted!=='boolean') fail('LEGACY_INVALID_TRASH');
        if ('deletedAt' in r && (!r.deleted || typeof r.deletedAt!=='string' || !Number.isFinite(Date.parse(r.deletedAt)))) fail('LEGACY_INVALID_DATE');
        if ('text' in r && typeof r.text!=='string') fail('LEGACY_INVALID_TEXT');
        if (r.type==='folder' && r.text) fail('LEGACY_FOLDER_CONTENT');
        const n={id:r.id,parent:r.parent,name:r.name,type:r.type,trashState:r.deleted?'deleted':'active',createdAt:null,updatedAt:null,revision:1};
        if (r.deleted) { if (r.deletedAt) n.deletedAt=r.deletedAt; }
        else { n.nameKey=r.name.toLowerCase(); const k=JSON.stringify([r.parent,n.nameKey]); if(names.has(k)) fail('LEGACY_NAME_COLLISION'); names.add(k); }
        ids.set(r.id,n); nodes.push(n);
        if(r.type==='file') { const text=r.text??''; const blob=new Blob([text],{type:MIME}); contents.push({nodeId:r.id,blob,mimeType:MIME,size:blob.size,text}); }
    }
    for(const n of ids.values()) {
        let p=n.parent; const seen=new Set([n.id]);
        while(p!=='root') { if(seen.has(p)) fail('LEGACY_CYCLE'); seen.add(p); const parent=ids.get(p); if(!parent || parent.type!=='folder') fail('LEGACY_INVALID_PARENT'); p=parent.parent; }
    }
    return {nodes,contents};
}
export async function sourceDigest(raw) {
    if(typeof raw!=='string') fail('LEGACY_INVALID_SOURCE');
    const bytes=new TextEncoder().encode(raw);
    const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
const put=(store,value)=>({store,op:'put',value});
export async function verifyImport(snapshot,plan,digest) {
    const marker=snapshot.metadata.find(r=>r.key==='migrationState')?.value;
    if(marker?.status!=='staged' || marker.sourceDigest!==digest || snapshot.revision!==1 || snapshot.nodes.length!==plan.nodes.length || snapshot.contents.length!==plan.contents.length) fail('MIGRATION_VERIFY_FAILED');
    const actual=new Map(snapshot.nodes.map(n=>[n.id,n]));
    for(const n of plan.nodes) { const a=actual.get(n.id); if(!a || Object.keys(a).length!==Object.keys(n).length || Object.keys(n).some(k=>a[k]!==n[k])) fail('MIGRATION_VERIFY_FAILED'); }
    const blobs=new Map(snapshot.contents.map(c=>[c.nodeId,c]));
    for(const c of plan.contents) { const a=blobs.get(c.nodeId); if(!a || a.mimeType!==c.mimeType || a.size!==c.size || a.blob?.size!==c.size || a.blob?.type!==c.mimeType || await a.blob.text()!==c.text) fail('MIGRATION_VERIFY_FAILED'); }
    return true;
}
export async function stageLegacyMigration(adapter,storage) {
    const raw=storage.getItem(LEGACY_KEY);
    const plan=parseLegacy(raw);
    if(plan===null) return {status:'source-missing'};
    // Blob UTF-8 encoding cannot preserve lone UTF-16 surrogates: reject loss before write.
    for(const c of plan.contents) if(await c.blob.text()!==c.text) fail('LEGACY_INVALID_UNICODE');
    const digest=await sourceDigest(raw);
    const snap=await adapter.snapshot();
    if(storage.getItem(LEGACY_KEY)!==raw) fail('LEGACY_SOURCE_CHANGED');
    const existing=snap.metadata.find(r=>r.key==='migrationState')?.value;
    if(existing) { await verifyImport(snap,plan,digest); if(storage.getItem(LEGACY_KEY)!==raw) fail('LEGACY_SOURCE_CHANGED'); return {status:'already-staged',sourceDigest:digest}; }
    if(snap.revision!==0 || snap.nodes.length || snap.contents.length || snap.metadata.length || snap.journal.length) fail('MIGRATION_DESTINATION_NOT_EMPTY');
    const counts={nodes:plan.nodes.length,contents:plan.contents.length};
    const batch=[...plan.nodes.map(n=>put('nodes',n)),...plan.contents.map(({text,...c})=>put('contents',c)),put('metadata',{key:'schemaVersion',value:1}),put('metadata',{key:'migrationState',value:{status:'staged',sourceDigest:digest}}),put('journal',{id:'legacy-import-v1',createdAt:new Date().toISOString(),operation:'legacy-import',status:'staged',counts,sourceDigest:digest})];
    await adapter.commit(batch,0);
    await verifyImport(await adapter.snapshot(),plan,digest);
    if(storage.getItem(LEGACY_KEY)!==raw) fail('LEGACY_SOURCE_CHANGED');
    return {status:'staged',sourceDigest:digest,...counts};
}
