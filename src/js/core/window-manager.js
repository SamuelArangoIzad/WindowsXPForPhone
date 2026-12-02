import { initializeWindowViewport, constrainWindow } from "../services/window-viewport.js";
import { mountMediaPlayer } from "../../../apps/media-player/player.js";
import { mountMines, mountSolitaire } from "../../../apps/games/games.js";
import { mountTerminal } from "../../../apps/terminal/terminal.js";
import { mountPaint } from "../../../apps/paint/paint.js";
import { mountNotepad } from "../../../apps/notepad/notepad.js";
import { mountCalculator } from "../../../apps/calculator/calculator.js";
import { mountSettings } from "../../../apps/settings/settings.js";
import { mountExplorer } from "../../../apps/explorer/explorer.js";
const windows = new Map();

let zIndex = 10;
let desktopSnapshot = null;
function syncTaskState() {
    for (const {window: win, task} of windows.values()) {
        task.setAttribute('aria-pressed', String(!win.hidden && win.classList.contains('window-focused')));
        task.classList.toggle('active', !win.hidden && win.classList.contains('window-focused'));
        task.classList.toggle('task-minimized', win.hidden);
    }
    document.getElementById('show-desktop98')?.setAttribute('aria-pressed', String(desktopSnapshot !== null));
}
function focusTop() {
    const visible = [...windows.values()].map(x => x.window).filter(w => !w.hidden);
    visible.sort((a,b) => Number(b.style.zIndex) - Number(a.style.zIndex));
    if (visible.length) focusWindow(visible[0]);
    else { for (const {window: win} of windows.values()) win.classList.remove('window-focused'); syncTaskState(); }
}
export function toggleDesktop() {
    if (desktopSnapshot !== null) {
        const saved = desktopSnapshot; desktopSnapshot = null;
        for (const win of saved) if (win.isConnected) win.hidden = false;
        focusTop(); return;
    }
    const visible = [...windows.values()].map(x => x.window).filter(w => !w.hidden);
    if (!visible.length) return;
    desktopSnapshot = visible;
    for (const win of visible) win.hidden = true;
    focusTop();
}


const applications = {
    media: { title: "Reproductor multimedia" },
    mines: { title: "Buscaminas" },
    solitaire: { title: "Solitario" },
    paint: { title: "Paint" },
    computer: {
        title: "Mi PC",
        address: "Mi PC",
        folders: [
            "Disco local (C:)",
            "Mis documentos",
            "Panel de control"
        ]
    },
    documents: {
        title: "Mis documentos",
        address: "C:\\Mis documentos",
        folders: [
            "Imagenes",
            "Musica",
            "Videos",
            "Documentos"
        ]
    },
    "recycle-bin": {
        title: "Papelera de reciclaje",
        address: "Papelera",
        folders: []
    },
    notepad: {
        title: "Bloc de notas"
    },
    calculator: {
        title: "Calculadora"
    },
    terminal: {
        title: "Simbolo del sistema"
    },
    settings: {
        title: "Panel de control",
        folders: [
            "Pantalla",
            "Sonidos",
            "Sistema",
            "Fecha y hora"
        ]
    }
};

function focusWindow(win) {
    document.querySelectorAll(".classic-window").forEach(item => item.classList.toggle("window-focused", item === win));
    win.style.zIndex = ++zIndex;

    desktopSnapshot = null;
    syncTaskState();
}

// G7.1.7: window actions and desktop arrangements share the existing registry.
const compact98 = () => matchMedia('(max-width:760px), (max-height:500px) and (pointer:coarse)').matches;
function setMaximized(win, value) {
    win.classList.toggle('maximized', value);
    const button = win.querySelector('.window-controls [data-action="maximize"]');
    button.setAttribute('aria-label', value ? 'Restaurar' : 'Maximizar');
    button.title = value ? 'Restaurar' : 'Maximizar';
    button.textContent = value ? '▣' : '□';
    if (!value) constrainWindow(win, win.parentElement);
}
// Keep window state synchronous; animate only a transient visual copy.
function minimize98(win) {
    if (win.hidden) return;
    if (document.documentElement.dataset.effects98==='on' && !matchMedia('(prefers-reduced-motion: reduce)').matches && typeof win.animate==='function') {
        // Animate a lightweight outline, never clone application content or IDs.
        const r=win.getBoundingClientRect(), ghost=document.createElement('div');
        Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',border:'2px solid #808080',background:'#c0c0c033',pointerEvents:'none',zIndex:'9999'});
        ghost.setAttribute('aria-hidden','true');document.body.append(ghost);
        try {const a=ghost.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(12px) scale(.94)'}],{duration:110,easing:'ease-in'});a.finished.then(()=>ghost.remove(),()=>ghost.remove());}catch{ghost.remove();}
    }
    win.hidden=true;
}
export function windowCommand98(win, action) {
    const entry = windows.get(win.dataset.app);
    if (!entry || entry.window !== win) return;
    if (action === 'close') { win.remove(); entry.task.remove(); windows.delete(win.dataset.app); focusTop(); }
    else if (action === 'minimize') { minimize98(win); focusTop(); }
    else if (action === 'restore') { win.hidden = false; setMaximized(win, false); focusWindow(win); }
    else if (action === 'maximize') { win.hidden = false; setMaximized(win, true); focusWindow(win); }
    else if (action === 'toggle') { setMaximized(win, !win.classList.contains('maximized')); focusWindow(win); }
}
export function canArrange98(mode) {
    const layer = document.getElementById('window-layer');
    const count = [...windows.values()].filter(x => !x.window.hidden).length;
    if (!layer || compact98() || !count) return false;
    const w = layer.clientWidth, h = layer.clientHeight;
    return mode === 'horizontal' ? w >= 240 && h/count >= 170 : mode === 'vertical' ? w/count >= 240 && h >= 170 : w >= 240 && h >= 170;
}
export function arrangeWindows98(mode) {
    if (!canArrange98(mode)) return;
    const layer = document.getElementById('window-layer');
    const list = [...windows.values()].map(x=>x.window).filter(w=>!w.hidden).sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex));
    const w=layer.clientWidth,h=layer.clientHeight,n=list.length;
    list.forEach((win,i)=>{
        setMaximized(win,false);
        let x=0,y=0,width=w,height=h;
        if(mode==='horizontal'){y=Math.floor(i*h/n);height=Math.floor((i+1)*h/n)-y;}
        else if(mode==='vertical'){x=Math.floor(i*w/n);width=Math.floor((i+1)*w/n)-x;}
        else {width=Math.min(w,Math.max(240,Math.floor(w*.72)));height=Math.min(h,Math.max(170,Math.floor(h*.72)));x=Math.min(i*24,w-width);y=Math.min(i*24,h-height);}
        Object.assign(win.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
        constrainWindow(win,layer);
    });
    focusTop();
}
function attachResize98(win,layer) {
    const grip=document.createElement('span'); grip.className='window-resize98'; grip.setAttribute('aria-hidden','true'); win.append(grip);
    let drag=null;
    grip.addEventListener('pointerdown',e=>{
        if(compact98() || win.classList.contains('maximized') || !e.isPrimary || e.button!==0)return;
        e.preventDefault(); focusWindow(win);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,w:win.offsetWidth,h:win.offsetHeight};grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove',e=>{
        if(!drag || e.pointerId!==drag.id)return;
        const mw=Math.max(1,layer.clientWidth-win.offsetLeft),mh=Math.max(1,layer.clientHeight-win.offsetTop);
        win.style.width=Math.min(mw,Math.max(240,drag.w+e.clientX-drag.x))+'px';
        win.style.height=Math.min(mh,Math.max(170,drag.h+e.clientY-drag.y))+'px';
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
}

function createContent(app, content, appId) {
    if (appId === "media") { mountMediaPlayer(content); return; }
    if (appId === "mines") { mountMines(content); return; }
    if (appId === "solitaire") { mountSolitaire(content); return; }
    if (appId === "terminal") { mountTerminal(content); return; }
    if (appId === "paint") { mountPaint(content); return; }
    if (appId === "notepad") { mountNotepad(content); return; }
    if (appId === "calculator") { mountCalculator(content); return; }
    if (appId === "settings") { mountSettings(content); return; }
    if (["computer", "documents", "recycle-bin"].includes(appId)) { mountExplorer(appId, content); return; }
    if (app.folders) {
        const grid = document.createElement("div");
        grid.className = "folder-grid";

        app.folders.forEach(name => {
            const button = document.createElement("button");

            button.className = "folder-item";

            const icon = document.createElement("span");
            icon.className = "folder-icon";

            const label = document.createElement("span");
            label.textContent = name;

            button.append(icon, label);
            grid.append(button);

            button.addEventListener("click", () => {
                content.closest(".classic-window")
                    .querySelector(".window-status")
                    .textContent = name + " seleccionado";
            });
        });

        content.append(grid);

        if (!app.folders.length) {
            content.textContent = "No hay elementos.";
        }

        return;
    }

    if (app.title === "Bloc de notas") {
        const textarea = document.createElement("textarea");
        textarea.placeholder = "Escribe aqui...";
        content.append(textarea);
        return;
    }

    content.textContent =
        "Aplicacion en desarrollo.";
}

export function openWindow(appId) {
    const app = applications[appId];

    if (!app) return;

    if (windows.has(appId)) {
        const existing = windows.get(appId);
        existing.window.hidden = false;
        focusWindow(existing.window);
        return;
    }

    const layer = document.getElementById("window-layer");

    const win = document.createElement("section");

    win.className = "classic-window";
    win.dataset.app = appId;

    win.style.left = "8px";
    win.style.top = Math.max(
        6,
        Math.min(180, layer.clientHeight - 300)
    ) + "px";

    win.innerHTML = `
        <header class="window-titlebar">
            <button type="button" class="window-system98" aria-label="Menú de ventana" title="Menú de ventana">▣</button>
            <span class="window-title"></span>

            <div class="window-controls">
                <button data-action="minimize"
                        aria-label="Minimizar">_</button>

                <button data-action="maximize"
                        aria-label="Maximizar">&#9633;</button>

                <button data-action="close"
                        aria-label="Cerrar">&times;</button>
            </div>
        </header>

        <nav class="window-menu">
            <span>Archivo</span>
            <span>Edicion</span>
            <span>Ver</span>
            <span>Ayuda</span>
        </nav>

        <div class="window-address">
            <span>Direccion:</span>
            <span class="address-value"></span>
        </div>

        <div class="window-content"></div>

        <footer class="window-status">Listo</footer>
    `;

    win.querySelector(".window-title").textContent = app.title;

    win.querySelector(".address-value").textContent =
        app.address || app.title;

    createContent(
        app,
        win.querySelector(".window-content"), appId
    );

    const task = document.createElement("button");

    task.className = "task-app";
    task.dataset.window = appId;
    task.textContent = app.title;
    task.title = app.title;
    task.type = "button";

    document.getElementById("taskbar-apps")
        .append(task);

    layer.append(win);
    initializeWindowViewport(layer);
    constrainWindow(win, layer);

    windows.set(appId, {
        window: win,
        task
    });

    focusWindow(win);

    task.addEventListener("click", () => {
        if (win.hidden) {
            win.hidden = false;
            focusWindow(win);
        } else if (task.classList.contains("active")) {
            minimize98(win);
            focusTop();
        } else {
            focusWindow(win);
        }
    });

    win.addEventListener("pointerdown", () => {
        focusWindow(win);
    });

    win.querySelectorAll(".window-controls [data-action]").forEach(button => {
        button.addEventListener('click',()=>windowCommand98(win,button.dataset.action==='maximize'?'toggle':button.dataset.action));
    });
    const titlebar = win.querySelector('.window-titlebar');
    const system = win.querySelector('.window-system98');
    system.addEventListener('click',()=>{const r=system.getBoundingClientRect();system.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left,clientY:r.bottom}));});
    titlebar.addEventListener('dblclick',e=>{if(!e.target.closest('button'))windowCommand98(win,'toggle');});
    attachResize98(win,layer);

    let drag = null;

    titlebar.addEventListener("pointerdown", event => {
        if (event.target.closest("button") || !event.isPrimary || event.button !== 0) return;
        if (win.classList.contains("maximized")) return;

        drag = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            left: win.offsetLeft,
            top: win.offsetTop
        };

        titlebar.setPointerCapture(event.pointerId);
    });

    titlebar.addEventListener("pointermove", event => {
        if (!drag || drag.pointerId !== event.pointerId) return;

        const maxX = Math.max(
            0,
            layer.clientWidth - win.offsetWidth
        );

        const maxY = Math.max(
            0,
            layer.clientHeight - win.offsetHeight
        );

        const x = drag.left + event.clientX - drag.x;
        const y = drag.top + event.clientY - drag.y;

        win.style.left =
            Math.max(0, Math.min(maxX, x)) + "px";

        win.style.top =
            Math.max(0, Math.min(maxY, y)) + "px";
    });

    const endDrag = event => {
        if (drag?.pointerId === event.pointerId) drag = null;
    };
    titlebar.addEventListener("pointerup", endDrag);
    titlebar.addEventListener("pointercancel", endDrag);
    titlebar.addEventListener("lostpointercapture", endDrag);
}

// G7.1.12: inspect live applications without closing any of them.
export function pendingPowerChanges98(){
 return [...windows.values()].filter(({window:win})=>typeof win.hasUnsavedChanges98==='function'&&win.hasUnsavedChanges98()).map(({window:win})=>win.querySelector('.window-title')?.textContent||win.dataset.app);
}
export function closeAllForPower98(){
 for(const {window:win,task} of windows.values()){win.remove();task.remove();}
 windows.clear();desktopSnapshot=null;syncTaskState();
}
