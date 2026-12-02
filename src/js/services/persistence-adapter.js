// G7.3.4: isolated storage adapter; not connected to the legacy filesystem.
import {openDatabase, transact, STORES} from './indexeddb-engine.js';
const REVISION = 'volumeRevision';
export function normalizeBatch(batch) {
    if (!Array.isArray(batch) || !batch.length) throw new TypeError('Empty batch');
    const seen = new Set();
    return batch.map(item => {
        if (!item || !STORES.includes(item.store) || !['put','delete'].includes(item.op)) throw new TypeError('Invalid operation');
        const field = {nodes:'id',contents:'nodeId',metadata:'key',journal:'id'}[item.store];
        const key = item.op === 'put' ? item.value?.[field] : item.key;
        if (typeof key !== 'string' || !key.trim() || (item.store === 'metadata' && key === REVISION)) throw new TypeError('Invalid or reserved key');
        const identity = JSON.stringify([item.store,key]);
        if (seen.has(identity)) throw new TypeError('Duplicate batch key');
        seen.add(identity);
        return item.op === 'put' ? {store:item.store,op:item.op,key,value:structuredClone(item.value)} : {store:item.store,op:item.op,key};
    });
}
export function readRevision(record) {
    if (record === undefined) return 0;
    if (!Number.isSafeInteger(record.value) || record.value < 0) throw new Error('Invalid volume revision');
    return record.value;
}
export function createPersistenceAdapter(db) {
    let closed = false;
    const ensure = () => { if (closed) throw new Error('Adapter closed'); };
    return Object.freeze({
        async snapshot() {
            ensure();
            const requests = await transact(db,STORES,'readonly',tx => Object.fromEntries(STORES.map(s=>[s,tx.objectStore(s).getAll()])));
            const data = Object.fromEntries(STORES.map(s=>[s,requests[s].result]));
            return {...data,revision:readRevision(data.metadata.find(r=>r.key===REVISION))};
        },
        async get(store,key) {
            ensure();
            if (!STORES.includes(store) || typeof key !== 'string' || !key.trim()) throw new TypeError('Invalid lookup');
            const request = await transact(db,[store],'readonly',tx=>tx.objectStore(store).get(key));
            return request.result;
        },
        async commit(batch, expectedRevision) {
            ensure();
            if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision === Number.MAX_SAFE_INTEGER) throw new TypeError('Invalid expected revision');
            const operations = normalizeBatch(batch);
            let failure;
            try {
                await transact(db,[...new Set(['metadata',...operations.map(o=>o.store)])],'readwrite',tx=>{
                    const meta=tx.objectStore('metadata');
                    const request=meta.get(REVISION);
                    request.onsuccess=()=>{
                        try {
                            if (readRevision(request.result)!==expectedRevision) throw new Error('VFS_REVISION_CONFLICT');
                            for (const op of operations) {
                                const store=tx.objectStore(op.store);
                                if(op.op==='put') store.put(op.value); else store.delete(op.key);
                            }
                            meta.put({key:REVISION,value:expectedRevision+1});
                        } catch(error) { failure=error; tx.abort(); }
                    };
                });
            } catch(error) { throw failure || error; }
            return expectedRevision+1;
        },
        close() { if (!closed) {closed=true;db.close();} }
    });
}
export async function openPersistence(options) { return createPersistenceAdapter(await openDatabase(options)); }
