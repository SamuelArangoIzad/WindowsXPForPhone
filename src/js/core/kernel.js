import { initializeMobileViewport } from "../services/window-viewport.js";
import { initializeDesktop98 } from "../components/desktop98.js";
import { initializeSystemTray } from "../components/system-tray.js";
import { initializePower } from "../services/power.js";
import {xpConfirm} from '../services/dialogs.js';
import { applyAppearance } from "../../../apps/settings/settings.js";
import { initializeContextMenu } from "../components/context-menu.js";
import { syncTrashIcon } from "../../../apps/explorer/explorer.js";
import { initializeBootScreen }
    from "../components/boot-screen.js";

import { initializeClock }
    from "../components/clock.js";

import { initializeStartMenu }
    from "../components/start-menu.js";

import { initializeFullscreen }
    from "../services/fullscreen.js";

import { openWindow, toggleDesktop }
    from "./window-manager.js";

export function boot() {

    initializeMobileViewport();
    initializeBootScreen();
    initializeClock();
    initializeStartMenu();
    initializeFullscreen();
    initializePower();
    initializeSystemTray();
    initializeContextMenu();
    applyAppearance();
    syncTrashIcon();
    window.addEventListener("virtual-fs-change", syncTrashIcon);


    initializeDesktop98();
    document.getElementById("show-desktop98")?.addEventListener("click", toggleDesktop);
    document.querySelectorAll("[data-app]:not(.desktop-icon)").forEach(button => {

        button.addEventListener("click", () => {

            openWindow(button.dataset.app);

            document.getElementById("start-menu").hidden = true;

            document.getElementById("start-button")
                .setAttribute("aria-expanded", "false");
        });
    });

    console.info(
        "WindowsXPForPhone v0.1.0 Classic initialized"
    );
}
