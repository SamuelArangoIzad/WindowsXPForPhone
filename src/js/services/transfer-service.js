// G7.3.8: atomic subtree transfers over the versioned adapter.
import {createDirectoryTree,validateName} from './directory-service.js';
import {validateContents,makeContent} from './file-service.js';
const fail=code=>{throw new Error(code);};
export function planTransfer(snapshot,{id,parent,name,mode}, {newId=()=>globalThis.crypto.randomUUID(),clock=()=>new Date().toISOString()}={}) {
    if(!['copy','move'].includes(mode)) fail('VFS_INVALID_MODE');
    if(snapshot.metadata.find(m=>m.key==='migrationState')?.value?.status!=='active') fail('VFS_NOT_ACTIVE');
    const tree=createDirectoryTree(snapshot.nodes), contents=validateContents(snapshot.nodes,snapshot.contents);
    const source=tree.get(id), target=tree.get(parent);
    if(id==='root') fail('VFS_ROOT_PROTECTED');
    if(target.type!=='folder') fail('VFS_NOT_DIRECTORY');
    if(tree.ancestors(parent).some(n=>n.id===id)) fail('VFS_CYCLE');
    const label=name??source.name, key=validateName(label);
    if(tree.list(parent).some(n=>n.nameKey===key && !(mode==='move'&&n.id===id))) fail('VFS_NAME_COLLISION');
    const time=clock(), batch=[];
    if(mode==='move') {
        if(source.revision===Number.MAX_SAFE_INTEGER) fail('VFS_REVISION_LIMIT');
        batch.push({store:'nodes',op:'put',value:{...source,parent,name:label,nameKey:key,updatedAt:time,revision:source.revision+1}});
        return {id,batch};
    }
    // Copy only visible nodes. Independently deleted descendants remain in the original trash.
    const used=new Set(snapshot.nodes.map(n=>n.id)), queue=[{node:source,parent,name:label}];
    let resultId;
    for(let i=0;i<queue.length;i++) {
        const item=queue[i], n=item.node, nextId=newId();
        if(typeof nextId!=='string'||!nextId.trim()||used.has(nextId)) fail('VFS_INVALID_ID');
        used.add(nextId); if(i===0) resultId=nextId;
        const node={id:nextId,parent:item.parent,name:item.name,nameKey:validateName(item.name),type:n.type,trashState:'active',createdAt:time,updatedAt:time,revision:1};
        batch.push({store:'nodes',op:'put',value:node});
        if(n.type==='file') batch.push({store:'contents',op:'put',value:makeContent(nextId,contents.get(n.id).blob)});
        else for(const child of tree.list(n.id)) queue.push({node:child,parent:nextId,name:child.name});
    }
    return {id:resultId,batch};
}
export function createTransferService(adapter,options={}) {
    async function transfer(request) {
        const snapshot=await adapter.snapshot();
        const plan=planTransfer(snapshot,request,options);
        const revision=await adapter.commit(plan.batch,snapshot.revision);
        return {id:plan.id,revision};
    }
    return Object.freeze({transfer,copy:(id,parent,name)=>transfer({id,parent,name,mode:'copy'}),move:(id,parent,name)=>transfer({id,parent,name,mode:'move'})});
}
