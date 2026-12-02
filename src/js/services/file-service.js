// G7.3.7: binary files over the revision-controlled VFS.
import {createDirectoryTree} from './directory-service.js';
const fail=code=>{throw new Error(code);};
export function makeContent(nodeId,blob){
    if(typeof nodeId!=='string'||!nodeId.trim()||!(blob instanceof Blob)) fail('VFS_INVALID_CONTENT');
    return {nodeId,blob:blob.slice(0,blob.size,blob.type),mimeType:blob.type||'application/octet-stream',size:blob.size};
}
export function validateContents(nodes,contents){
    const files=new Set(nodes.filter(n=>n.type==='file').map(n=>n.id)), map=new Map();
    for(const c of contents){
        if(!c||!files.has(c.nodeId)||map.has(c.nodeId)||!(c.blob instanceof Blob)||c.size!==c.blob.size||c.mimeType!==(c.blob.type||'application/octet-stream')) fail('VFS_INVALID_CONTENT');
        map.set(c.nodeId,c);
    }
    if(map.size!==files.size) fail('VFS_MISSING_CONTENT');
    return map;
}
export function createFileService(adapter,{newId=()=>globalThis.crypto.randomUUID(),clock=()=>new Date().toISOString()}={}){
    async function read(){const s=await adapter.snapshot();return {s,tree:createDirectoryTree(s.nodes),contents:validateContents(s.nodes,s.contents)};}
    function writable(s){if(s.metadata.find(m=>m.key==='migrationState')?.value?.status!=='active') fail('VFS_NOT_ACTIVE');}
    function file(tree,id){const n=tree.get(id);if(n.type!=='file') fail('VFS_NOT_FILE');return n;}
    async function get(id){const {tree,contents}=await read();return {...file(tree,id),...structuredClone(contents.get(id))};}
    return Object.freeze({
        get,
        async create(parent,name,blob){const {s,tree}=await read();writable(s);const node={...tree.planCreate(parent,name,newId(),clock()),type:'file'};const content=makeContent(node.id,blob);await adapter.commit([{store:'nodes',op:'put',value:node},{store:'contents',op:'put',value:content}],s.revision);return {...node,...content};},
        async save(id,blob,expectedNodeRevision){const {s,tree}=await read();writable(s);const n=file(tree,id);if(n.revision!==expectedNodeRevision) fail('VFS_FILE_CONFLICT');if(n.revision===Number.MAX_SAFE_INTEGER) fail('VFS_REVISION_LIMIT');const node={...n,updatedAt:clock(),revision:n.revision+1};const content=makeContent(id,blob);await adapter.commit([{store:'nodes',op:'put',value:node},{store:'contents',op:'put',value:content}],s.revision);return {...node,...content};},
        async readText(id){const f=await get(id);if(!/^text\//i.test(f.mimeType)) fail('VFS_NOT_TEXT');return new TextDecoder('utf-8',{fatal:true}).decode(await f.blob.arrayBuffer());},
        async download(id){const f=await get(id);const url=URL.createObjectURL(f.blob);const a=document.createElement('a');try{a.href=url;a.download=f.name;document.body.append(a);a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
    });
}
