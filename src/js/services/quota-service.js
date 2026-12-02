// G7.3.10: logical payload quota and advisory browser storage information.
import {createDirectoryTree} from './directory-service.js';
import {validateContents} from './file-service.js';
import {normalizeBatch} from './persistence-adapter.js';
const fail=code=>{throw new Error(code);};
function sum(a,b){const n=a+b;if(!Number.isSafeInteger(n))fail('VFS_SIZE_OVERFLOW');return n;}
function limit(value){if(value!==Infinity&&(!Number.isSafeInteger(value)||value<0))fail('VFS_INVALID_QUOTA');return value;}
function category(mime){const type=mime.split(';')[0].toLowerCase();if(type.startsWith('image/'))return 'images';if(type.startsWith('audio/'))return 'audio';if(type.startsWith('video/'))return 'video';if(type.startsWith('text/')||['application/pdf','application/json','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(type))return 'documents';return 'other';}
export function usage(s){
    createDirectoryTree(s.nodes);const contents=validateContents(s.nodes,s.contents), nodes=new Map(s.nodes.map(n=>[n.id,n]));
    const result={totalBytes:0,activeBytes:0,trashBytes:0,files:0,byType:{documents:0,images:0,audio:0,video:0,other:0}};
    for(const [id,c] of contents){let deleted=false;for(let n=nodes.get(id);n;n=nodes.get(n.parent))if(n.trashState==='deleted'){deleted=true;break;}
        result.totalBytes=sum(result.totalBytes,c.size);const field=deleted?'trashBytes':'activeBytes';result[field]=sum(result[field],c.size);const k=category(c.mimeType);result.byType[k]=sum(result.byType[k],c.size);result.files++;}
    return result;
}
export function projectUsage(s,batch){const maps={nodes:new Map(s.nodes.map(n=>[n.id,n])),contents:new Map(s.contents.map(c=>[c.nodeId,c]))};for(const op of normalizeBatch(batch)){const map=maps[op.store];if(!map)continue;if(op.op==='delete')map.delete(op.key);else map.set(op.key,op.value);}return usage({nodes:[...maps.nodes.values()],contents:[...maps.contents.values()]});}
export function createQuotaAdapter(adapter,{maxBytes=Infinity}={}){
    limit(maxBytes);
    return Object.freeze({snapshot:()=>adapter.snapshot(),get:(...args)=>adapter.get(...args),close:()=>adapter.close(),
        async statistics(){const s=await adapter.snapshot(),u=usage(s);return {...u,revision:s.revision,maxBytes:maxBytes===Infinity?null:maxBytes,availableBytes:maxBytes===Infinity?null:Math.max(0,maxBytes-u.totalBytes)};},
        async commit(batch,expectedRevision){const ops=normalizeBatch(batch);const s=await adapter.snapshot();if(s.revision!==expectedRevision)fail('VFS_REVISION_CONFLICT');const before=usage(s),after=projectUsage(s,ops);if(after.totalBytes>maxBytes&&after.totalBytes>before.totalBytes)fail('VFS_QUOTA_EXCEEDED');try{return await adapter.commit(ops,expectedRevision);}catch(e){if(e?.name==='QuotaExceededError')throw new Error('VFS_BROWSER_QUOTA_EXCEEDED',{cause:e});throw e;}}
    });
}
export async function browserStorage(storage=globalThis.navigator?.storage){
    let usageBytes=null,quotaBytes=null,persisted=null;
    if(typeof storage?.estimate==='function'){try{const e=await storage.estimate();if(Number.isFinite(e.usage)&&e.usage>=0)usageBytes=e.usage;if(Number.isFinite(e.quota)&&e.quota>=0)quotaBytes=e.quota;}catch{}}
    if(typeof storage?.persisted==='function'){try{const p=await storage.persisted();if(typeof p==='boolean')persisted=p;}catch{}}
    return {usageBytes,quotaBytes,availableBytes:usageBytes===null||quotaBytes===null?null:Math.max(0,quotaBytes-usageBytes),persisted};
}
export async function requestPersistence(storage=globalThis.navigator?.storage){if(typeof storage?.persist!=='function')return null;try{return Boolean(await storage.persist());}catch{return null;}}
