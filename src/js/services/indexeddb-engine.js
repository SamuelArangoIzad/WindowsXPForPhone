// G7.3.3 — physical persistence only; no migration or automatic startup.
export const DB_NAME = 'windowsxpforphone-vfs';
export const DB_VERSION = 1;
export const STORES = Object.freeze(['nodes', 'contents', 'metadata', 'journal']);
export function installSchema(db) {
    const nodes = db.createObjectStore('nodes', {keyPath: 'id'});
    nodes.createIndex('byParent', 'parent');
    nodes.createIndex('byParentName', ['parent', 'nameKey'], {unique: true});
    nodes.createIndex('byTrash', 'trashState');
    db.createObjectStore('contents', {keyPath: 'nodeId'});
    db.createObjectStore('metadata', {keyPath: 'key'});
    db.createObjectStore('journal', {keyPath: 'id'}).createIndex('byCreatedAt', 'createdAt');
}
export function openDatabase({factory = globalThis.indexedDB, name = DB_NAME} = {}) {
    return new Promise((resolve, reject) => {
        if (!factory || typeof factory.open !== 'function') { reject(new Error('IndexedDB unavailable')); return; }
        if (typeof name !== 'string' || !name.trim()) { reject(new TypeError('Invalid database name')); return; }
        const request = factory.open(name, DB_VERSION);
        let cancelled = false;
        request.onblocked = () => { cancelled = true; reject(new Error('IndexedDB open blocked')); };
        request.onupgradeneeded = event => {
            if (cancelled) { request.transaction.abort(); return; }
            try {
                if (event.oldVersion !== 0) throw new Error('Unsupported schema upgrade');
                installSchema(request.result);
            } catch (error) { request.transaction.abort(); reject(error); }
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            if (cancelled) { db.close(); return; }
            db.onversionchange = () => db.close();
            try { validateSchema(db); } catch (error) { db.close(); reject(error); return; }
            resolve(db);
        };
    });
}
function validateSchema(db) {
    if (db.objectStoreNames.length !== STORES.length || STORES.some(s => !db.objectStoreNames.contains(s))) throw new Error('Invalid VFS stores');
    const tx = db.transaction(STORES, 'readonly');
    const expected = {nodes:['id',{byParent:['parent',false],byParentName:[['parent','nameKey'],true],byTrash:['trashState',false]}],contents:['nodeId',{}],metadata:['key',{}],journal:['id',{byCreatedAt:['createdAt',false]}]};
    for (const name of STORES) {
        const store = tx.objectStore(name), [key, indexes] = expected[name];
        if (store.keyPath !== key || store.autoIncrement || store.indexNames.length !== Object.keys(indexes).length) throw new Error('Invalid VFS store: '+name);
        for (const [id,[path,unique]] of Object.entries(indexes)) {
            const index = store.index(id);
            if (JSON.stringify(index.keyPath) !== JSON.stringify(path) || index.unique !== unique || index.multiEntry) throw new Error('Invalid VFS index: '+id);
        }
    }
}
// Queue synchronous requests; resolve only after transaction commit.
export function transact(db, stores, mode, queue) {
    return new Promise((resolve, reject) => {
        if (!Array.isArray(stores) || !stores.length || stores.some(s => !STORES.includes(s)) || !['readonly','readwrite'].includes(mode) || typeof queue !== 'function') { reject(new TypeError('Invalid transaction')); return; }
        const tx = db.transaction(stores, mode);
        let result, failure;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(failure || tx.error || new Error('Transaction aborted'));
        try {
            result = queue(tx);
            if (result && typeof result.then === 'function') { Promise.resolve(result).catch(()=>{}); throw new TypeError('Queue must be synchronous'); }
        } catch (error) { failure = error; tx.abort(); }
    });
}
