import { errorManager, installGlobalErrorHandlers } from "./error-manager.js";
import { createServiceRegistry } from "./service-registry.js";
import { eventBus, EVENTS } from "./event-bus.js";
import { initializeMobileViewport } from "../services/window-viewport.js";
import { initializeDesktop98 } from "../components/desktop98.js";
import { initializeSystemTray } from "../components/system-tray.js";
import { initializePower } from "../services/power.js";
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

import { openWindow, toggleDesktop, configureDiagnosticProviders }
    from "./window-manager.js";

import { createKernelRuntime } from './kernel-runtime.js';

function bindShellActions() {
    document.getElementById('show-desktop98')?.addEventListener('click', toggleDesktop);
    document.querySelectorAll('[data-app]:not(.desktop-icon)').forEach(button => {
        button.addEventListener('click', () => {
            openWindow(button.dataset.app);
            document.getElementById('start-menu').hidden = true;
            document.getElementById('start-button').setAttribute('aria-expanded', 'false');
        });
    });
}
const services = createServiceRegistry([
    { id: 'viewport', run: initializeMobileViewport },
    { id: 'clock', run: initializeClock },
    { id: 'start-menu', run: initializeStartMenu },
    { id: 'fullscreen', run: initializeFullscreen },
    { id: 'power', run: initializePower },
    { id: 'system-tray', run: initializeSystemTray },
    { id: 'context-menu', run: initializeContextMenu },
    { id: 'appearance', run: applyAppearance },
    { id: 'filesystem-ui', run: () => {
        syncTrashIcon();
        window.addEventListener('virtual-fs-change', syncTrashIcon);
    } },
    { id: 'desktop', requires: ['viewport', 'appearance'], run: initializeDesktop98 },
    { id: 'shell-actions', requires: ['desktop', 'start-menu'], run: bindShellActions },
    { id: 'boot-screen', requires: ['shell-actions', 'filesystem-ui', 'power'], run: initializeBootScreen }
]);
const runtime = createKernelRuntime(services.plan());
export const getSystemServices = services.list;
export const getSystemService = services.get;
export const getKernelState = runtime.snapshot;
configureDiagnosticProviders({kernel:getKernelState,services:getSystemServices});
export function boot() {
    if (getKernelState().phase !== 'idle') return getKernelState();
    try {
        installGlobalErrorHandlers();
        const state = runtime.start();
        console.info('WindowsXPForPhone: kernel initialized', state);
        eventBus.publish(EVENTS.KERNEL_READY, Object.freeze({...state, completed:Object.freeze([...state.completed])}));
        return state;
    } catch (error) {
        errorManager.report(error,{module:'kernel',severity:'critical',code:'BOOT_FAILED'});
        const failedState = getKernelState();
        eventBus.publish(EVENTS.KERNEL_FAILED, Object.freeze({...failedState, completed:Object.freeze([...failedState.completed])}));
        const desktop = document.getElementById('desktop');
        if (desktop) { desktop.hidden = true; desktop.inert = true; }
        const login = document.getElementById('login98');
        if (login) login.hidden = true;
        const screen = document.getElementById('boot-screen');
        if (screen) {
            const message = document.createElement('p');
            message.setAttribute('role', 'alert');
            message.textContent = 'No se pudo iniciar el sistema virtual. Recargue para reintentar.';
            const retry = document.createElement('button');
            retry.type = 'button'; retry.textContent = 'Reintentar';
            retry.addEventListener('click', () => location.reload());
            screen.replaceChildren(message, retry); screen.hidden = false; retry.focus();
        }
        return getKernelState();
    }
}
