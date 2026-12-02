const initialized = new WeakSet();
export function constrainWindow(win, layer) {
    if (win.hidden || win.classList.contains('maximized') || !win.offsetWidth || !layer.clientWidth || !layer.clientHeight) return;
    const x = Math.max(0, Math.min(win.offsetLeft, layer.clientWidth - win.offsetWidth));
    const y = Math.max(0, Math.min(win.offsetTop, layer.clientHeight - win.offsetHeight));
    win.style.left = `${x}px`;
    win.style.top = `${y}px`;
}
export function initializeWindowViewport(layer) {
    if (initialized.has(layer)) return;
    initialized.add(layer);
    let frame = 0;
    function update() {
        frame = 0;
        const vp = window.visualViewport;
        const mobile = matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)').matches;
        const keyboard = mobile && vp && Math.abs(vp.scale - 1) < 0.05 && window.innerHeight - vp.height > 100;
        if (keyboard) {
            const rect = layer.getBoundingClientRect();
            layer.style.maxHeight = `${Math.max(0, Math.floor(vp.offsetTop + vp.height - rect.top))}px`;
        } else layer.style.removeProperty('max-height');
        layer.querySelectorAll('.classic-window').forEach(win => constrainWindow(win, layer));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(schedule).observe(layer);
    new MutationObserver(records => {
        if (records.some(r => r.target === layer || (r.type === 'attributes' && r.target.matches('.classic-window')))) schedule();
    }).observe(layer, {childList:true, subtree:true, attributes:true, attributeFilter:['class','hidden']});
    schedule();
}
