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

    document.querySelectorAll(".task-app").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.window === win.dataset.app
        );
    });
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
            win.hidden = true;
            task.classList.remove("active");
        } else {
            focusWindow(win);
        }
    });

    win.addEventListener("pointerdown", () => {
        focusWindow(win);
    });

    win.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            switch (button.dataset.action) {
                case "close":
                    win.remove();
                    task.remove();
                    windows.delete(appId);
                    break;

                case "minimize":
                    win.hidden = true;
                    task.classList.remove("active");
                    break;

                case "maximize":
                    win.classList.toggle("maximized");
                    break;
            }
        });
    });

    const titlebar = win.querySelector(".window-titlebar");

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
