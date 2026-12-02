import { errorManager } from "../core/error-manager.js";
import { resourceManager } from "../core/resource-manager.js";
// G7.2.5: application resource scopes and visibility-aware timers.
export function createLifecycleScope(onError = () => {}) {
    let state = 'active';
    const entries = new Set();
    function invoke(fn) { try { fn?.(); } catch (error) { try { onError(error); } catch {} } }
    return Object.freeze({
        get state() { return state; },
        add(resource) {
            if (!resource || typeof resource.dispose !== 'function') throw new TypeError('Invalid resource');
            if (state === 'disposed') { invoke(resource.dispose); return () => false; }
            const entry = {...resource}; entries.add(entry);
            if (state === 'suspended') invoke(entry.pause);
            return () => { if (!entries.delete(entry)) return false; invoke(entry.dispose); return true; };
        },
        setActive(active) {
            const next = active ? 'active' : 'suspended';
            if (state === 'disposed' || state === next) return false;
            state = next;
            for (const entry of [...entries]) if (entries.has(entry)) invoke(active ? entry.resume : entry.pause);
            return true;
        },
        dispose() {
            if (state === 'disposed') return false;
            state = 'disposed';
            for (const entry of [...entries].reverse()) if (entries.delete(entry)) invoke(entry.dispose);
            return true;
        }
    });
}
const entries = new Map();
let observer;
const trackedScopes = new WeakSet();
function trackScope(scope, pid) {
    if (trackedScopes.has(scope)) return;
    try {
        const record = resourceManager.allocate(pid, 'lifecycle-scope');
        trackedScopes.add(scope);
        scope.add({dispose:()=>resourceManager.release(pid, record.id)});
    } catch (error) { console.warn('Resource inventory:', error.message); }
}
export function bindApplicationResources(node, pid) {
    for (const [target, scope] of entries) if (target === node || node.contains(target)) trackScope(scope, pid);
}
function releaseObserver() { if (!entries.size && observer) { observer.disconnect(); observer = null; } }
function sweep() {
    for (const [node, scope] of entries) {
        if (!node.isConnected) { entries.delete(node); scope.dispose(); }
        else scope.setActive(!document.hidden && !node.closest('[hidden]'));
    }
    releaseObserver();
}
function scopeFor(node) {
    if (entries.has(node)) return entries.get(node);
    const scope = createLifecycleScope(error => errorManager.report(error,{module:'lifecycle',code:'CLEANUP_FAILED'}));
    entries.set(node, scope);
    const owner = node.closest("[data-pid]");
    if (owner) trackScope(scope, Number(owner.dataset.pid));
    if (!observer) {
        observer = new MutationObserver(sweep);
        observer.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden']});
    }
    queueMicrotask(sweep);
    return scope;
}
export function onUnmount(node, cleanup) { return scopeFor(node).add({dispose:cleanup}); }
export function disposeApplication(node) {
    for (const [target, scope] of entries) if (target === node || node.contains(target)) { entries.delete(target); scope.dispose(); }
    releaseObserver();
}
export function visibleTicker(node, callback) {
    let timer = null;
    const stop = () => { if (timer !== null) clearInterval(timer); timer = null; };
    const tick = () => { if (node.isConnected && !document.hidden && !node.closest('[hidden]')) callback(); };
    const start = () => { if (timer === null && !document.hidden && node.isConnected && !node.closest('[hidden]')) { timer = setInterval(tick,1000); } };
    const sync = () => { stop(); start(); };
    document.addEventListener('visibilitychange',sync);
    const scope = scopeFor(node);
    scope.add({pause:stop,resume:start,dispose:()=>{stop();document.removeEventListener('visibilitychange',sync);}});
    queueMicrotask(()=>{if(scope.state==='active'){start();tick();}});
}
