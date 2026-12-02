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

import { openWindow }
    from "./window-manager.js";

export function boot() {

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


    document.querySelectorAll("[data-app]").forEach(button => {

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
