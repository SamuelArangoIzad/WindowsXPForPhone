// G4.4: lifecycle centralizado de aplicaciones
const entries = new Map();
let observer;
function sweep() {
    for (const [node, entry] of entries) {
        if (node.isConnected) entry.mounted = true;
        else if (entry.mounted) {
            entries.delete(node);
            try { entry.cleanup(); } catch (error) { console.error(error); }
        }
    }
    if (!entries.size && observer) { observer.disconnect(); observer = null; }
}
export function onUnmount(node, cleanup) {
    entries.set(node, {mounted:node.isConnected, cleanup});
    if (!observer) {
        observer = new MutationObserver(sweep);
        observer.observe(document.body, {childList:true, subtree:true});
    }
    // Mount functions may run before the window is inserted synchronously.
    queueMicrotask(() => {
        const entry = entries.get(node);
        if (entry && !node.isConnected && !entry.mounted) entry.mounted = true;
        sweep();
    });
}
export function visibleTicker(node, callback) {
    let timer = null;
    function stop() { if (timer !== null) clearInterval(timer); timer = null; }
    function sync() {
        stop();
        if (!document.hidden) {
            if (node.isConnected) callback();
            timer = setInterval(() => {
                if (node.isConnected && !node.closest('.classic-window[hidden]')) callback();
            }, 1000);
        }
    }
    document.addEventListener('visibilitychange', sync);
    onUnmount(node, () => { stop(); document.removeEventListener('visibilitychange', sync); });
    sync();
}
