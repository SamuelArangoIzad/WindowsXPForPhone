// G7.1.13: visual viewport without blocking pinch zoom.
const initialized = new WeakSet();
let viewportReady = false;
export function initializeMobileViewport(){
    if(viewportReady)return;
    viewportReady=true;
    const root=document.documentElement;
    const vp=window.visualViewport;
    let frame=0;
    function update(){
        frame=0;
        const compact=matchMedia('(pointer: coarse), (max-width: 760px)').matches;
        const usable=compact && vp && Math.abs(vp.scale-1)<0.05;
        const height=usable ? vp.height : window.innerHeight;
        const top=usable ? vp.offsetTop : 0;
        root.style.setProperty('--xp-visible-height',`${Math.max(1,Math.floor(height))}px`);
        root.style.setProperty('--xp-visible-top',`${Math.max(0,Math.floor(top))}px`);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(update);}
    window.addEventListener('resize',schedule);
    window.addEventListener('orientationchange',schedule);
    vp?.addEventListener('resize',schedule);
    vp?.addEventListener('scroll',schedule);
    update();
}
export function constrainWindow(win, layer) {
    if (win.hidden || win.classList.contains('maximized') || !win.offsetWidth || !layer.clientWidth || !layer.clientHeight) return;
    const x = Math.max(0, Math.min(win.offsetLeft, layer.clientWidth - win.offsetWidth));
    const y = Math.max(0, Math.min(win.offsetTop, layer.clientHeight - win.offsetHeight));
    if(win.style.left!==`${x}px`)win.style.left = `${x}px`;
    if(win.style.top!==`${y}px`)win.style.top = `${y}px`;
}
export function initializeWindowViewport(layer) {
    if (initialized.has(layer)) return;
    initialized.add(layer);
    let frame = 0;
    function update() {
        frame = 0;
        layer.style.removeProperty('max-height');
        layer.querySelectorAll('.classic-window').forEach(win => constrainWindow(win, layer));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(schedule).observe(layer);
    new MutationObserver(records => {
        if (records.some(r => r.target === layer || (r.type === 'attributes' && r.target.matches('.classic-window')))) schedule();
    }).observe(layer, {childList:true, subtree:true, attributes:true, attributeFilter:['class','hidden']});
    schedule();
}
