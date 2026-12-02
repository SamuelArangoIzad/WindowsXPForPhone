// G7.3.9: transactional recycle bin. Never touches legacy storage.
import {createDirectoryTree,validateName} from './directory-service.js';
import {validateContents} from './file-service.js';
const fail=code=>{throw new Error(code);};
function inspect(s){return {tree:createDirectoryTree(s.nodes),contents:validateContents(s.nodes,s.contents),map:new Map(s.nodes.map(n=>[n.id,n]))};}
function changed(n,time){if(n.revision===Number.MAX_SAFE_INTEGER)fail('VFS_REVISION_LIMIT');return {...n,updatedAt:time,revision:n.revision+1};}
export function planTrash(s,{mode,id,parent,name},{clock=()=>new Date().toISOString()}={}){
    if(!['remove','restore','purge','empty'].includes(mode))fail('VFS_INVALID_MODE');
    if(s.metadata.find(m=>m.key==='migrationState')?.value?.status!=='active')fail('VFS_NOT_ACTIVE');
    const {tree,map}=inspect(s),batch=[];
    if(mode!=='empty'&&id==='root')fail('VFS_ROOT_PROTECTED');
    const node=map.get(id);
    if(mode!=='empty'&&!node)fail('VFS_NOT_FOUND');
    if(mode==='remove'){
        const next={...changed(tree.get(id),clock()),trashState:'deleted'};
        next.deletedAt=next.updatedAt;delete next.nameKey;
        batch.push({store:'nodes',op:'put',value:next});
    }else if(mode==='restore'){
        if(node.trashState!=='deleted')fail('VFS_NOT_DELETED');
        const dest=parent??node.parent,label=name??node.name,key=validateName(label);
        // Check ancestry even for hidden destinations before checking visibility.
        for(let p=map.get(dest);p;p=map.get(p.parent))if(p.id===id)fail('VFS_CYCLE');
        if(tree.get(dest).type!=='folder')fail('VFS_NOT_DIRECTORY');
        if(tree.list(dest).some(n=>n.nameKey===key))fail('VFS_NAME_COLLISION');
        const next={...changed(node,clock()),parent:dest,name:label,nameKey:key,trashState:'active'};
        delete next.deletedAt;batch.push({store:'nodes',op:'put',value:next});
    }else{
        if(mode==='purge'&&node.trashState!=='deleted')fail('VFS_NOT_DELETED');
        const ids=new Set(mode==='empty'?s.nodes.filter(n=>n.trashState==='deleted').map(n=>n.id):[id]);
        const children=new Map();for(const n of s.nodes){if(!children.has(n.parent))children.set(n.parent,[]);children.get(n.parent).push(n.id);}
        const queue=[...ids];for(let i=0;i<queue.length;i++)for(const child of children.get(queue[i])??[])if(!ids.has(child)){ids.add(child);queue.push(child);}
        for(const key of ids){if(map.get(key).type==='file')batch.push({store:'contents',op:'delete',key});batch.push({store:'nodes',op:'delete',key});}
    }
    return {batch,count:batch.filter(o=>o.store==='nodes').length};
}
export function createTrashService(adapter,options={}){
    async function execute(request){const s=await adapter.snapshot(),p=planTrash(s,request,options);return {count:p.count,revision:p.batch.length?await adapter.commit(p.batch,s.revision):s.revision};}
    return Object.freeze({async list(){const s=await adapter.snapshot();inspect(s);return structuredClone(s.nodes.filter(n=>n.trashState==='deleted'));},remove:id=>execute({mode:'remove',id}),restore:(id,parent,name)=>execute({mode:'restore',id,parent,name}),purge:id=>execute({mode:'purge',id}),empty:()=>execute({mode:'empty'})});
}
