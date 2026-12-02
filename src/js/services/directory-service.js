// G7.3.6: directory rules over the versioned persistence adapter.
const fail = code => { throw new Error(code); };
export function validateName(name) {
    if (typeof name !== 'string' || !name || name !== name.trim() || name.length > 100 || /[\\/:*?"<>|\u0000-\u001f]/.test(name) || ['.','..'].includes(name)) fail('VFS_INVALID_NAME');
    return name.toLowerCase();
}
export function createDirectoryTree(nodes) {
    const map = new Map(), names = new Map();
    for (const raw of nodes) {
        const n = structuredClone(raw);
        if (!n || typeof n.id !== 'string' || !n.id.trim() || map.has(n.id) || !['folder','file'].includes(n.type) || !['active','deleted'].includes(n.trashState) || !Number.isSafeInteger(n.revision) || n.revision < 1) fail('VFS_INVALID_NODE');
        if (n.id === 'root') { if (n.parent !== null || n.type !== 'folder' || n.trashState !== 'active' || 'nameKey' in n) fail('VFS_INVALID_ROOT'); }
        else {
            const key = validateName(n.name);
            if (n.trashState === 'active') { if (n.nameKey !== key) fail('VFS_INVALID_NAME_KEY'); const k = JSON.stringify([n.parent,key]); if(names.has(k)) fail('VFS_NAME_COLLISION'); names.set(k,n.id); }
            else if ('nameKey' in n) fail('VFS_INVALID_NAME_KEY');
        }
        map.set(n.id,n);
    }
    if (!map.has('root')) fail('VFS_INVALID_ROOT');
    function chain(id) {
        const result=[], seen=new Set();
        let n=map.get(id); if(!n) fail('VFS_NOT_FOUND');
        while(n) { if(seen.has(n.id)) fail('VFS_CYCLE'); seen.add(n.id); result.push(n); if(n.id==='root') return result; n=map.get(n.parent); if(!n || n.type!=='folder') fail('VFS_INVALID_PARENT'); }
    }
    for(const id of map.keys()) chain(id);
    function active(id) { const c=chain(id); if(c.some(n=>n.trashState==='deleted')) fail('VFS_HIDDEN_NODE'); return c[0]; }
    function folder(id) { const n=active(id); if(n.type!=='folder') fail('VFS_NOT_DIRECTORY'); return n; }
    function available(parent,name,except) { folder(parent); const id=names.get(JSON.stringify([parent,validateName(name)])); if(id && id!==except) fail('VFS_NAME_COLLISION'); }
    return Object.freeze({
        get:id=>structuredClone(active(id)),
        list(id) { folder(id); return [...map.values()].filter(n=>n.parent===id && n.trashState==='active').map(n=>structuredClone(n)); },
        ancestors:id=>{active(id);return chain(id).reverse().map(n=>structuredClone(n));},
        resolve(path) { if(typeof path!=='string' || !/^C:[\\/]/i.test(path)) fail('VFS_INVALID_PATH'); let id='root'; for(const part of path.slice(3).split(/[\\/]/).filter(Boolean)) { folder(id); const child=names.get(JSON.stringify([id,validateName(part)])); if(!child) fail('VFS_NOT_FOUND'); id=child; } return structuredClone(active(id)); },
        planCreate(parent,name,id,time) { available(parent,name); if(typeof id!=='string'||!id.trim()||map.has(id)) fail('VFS_INVALID_ID'); return {id,parent,name,nameKey:validateName(name),type:'folder',trashState:'active',createdAt:time,updatedAt:time,revision:1}; },
        planMove(id,parent,name,time) { const n=folder(id); if(id==='root') fail('VFS_ROOT_PROTECTED'); available(parent,name,id); if(chain(parent).some(a=>a.id===id)) fail('VFS_CYCLE'); if(n.revision===Number.MAX_SAFE_INTEGER) fail('VFS_REVISION_LIMIT'); return {...n,parent,name,nameKey:validateName(name),updatedAt:time,revision:n.revision+1}; }
    });
}
export function createDirectoryService(adapter,{newId=()=>globalThis.crypto.randomUUID(),clock=()=>new Date().toISOString()}={}) {
    const read=async()=>{const snapshot=await adapter.snapshot(); return {snapshot,tree:createDirectoryTree(snapshot.nodes)};};
    async function mutate(plan) {
        const {snapshot,tree}=await read();
        // Never invalidate the staged migration verification or write before cutover.
        if(snapshot.metadata.find(m=>m.key==='migrationState')?.value?.status!=='active') fail('VFS_NOT_ACTIVE');
        const node=plan(tree); await adapter.commit([{store:'nodes',op:'put',value:node}],snapshot.revision); return structuredClone(node);
    }
    return Object.freeze({
        async get(id){return (await read()).tree.get(id);},
        async list(id='root'){return (await read()).tree.list(id);},
        async resolve(path){return (await read()).tree.resolve(path);},
        async ancestors(id){return (await read()).tree.ancestors(id);},
        create(parent,name){return mutate(t=>t.planCreate(parent,name,newId(),clock()));},
        move(id,parent,name){return mutate(t=>t.planMove(id,parent,name??t.get(id).name,clock()));},
        rename(id,name){return mutate(t=>t.planMove(id,t.get(id).parent,name,clock()));}
    });
}
