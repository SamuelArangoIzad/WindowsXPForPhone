// G7.1.2: POST and splash are purely simulated; no hardware probing.
import { showLocalWelcome } from './login98.js';

export function initializeBootScreen() {
    const boot = document.getElementById('boot-screen');
    const post = document.getElementById('post98');
    const log = document.getElementById('post98-log');
    const splash = document.getElementById('splash98');
    const skip = document.getElementById('boot98-skip');
    const status = document.getElementById('boot98-status');
    const timers = [];
    let finished = false;
    function finish() {
        if (finished) return;
        finished = true;
        timers.forEach(clearTimeout);
        skip.removeEventListener('click', finish);
        document.removeEventListener('keydown', onKey);
        boot.hidden = true;
        showLocalWelcome();
    }
    function onKey(event) {
        if (event.key === 'Escape' && !event.defaultPrevented) finish();
    }
    skip.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const lines = [
        'CPU virtual ................ OK',
        'Memoria simulada ........... 64 MB',
        'Unidad virtual C: .......... OK',
        'Dispositivos virtuales ..... OK',
        'Iniciando escritorio ...'
    ];
    lines.forEach((line, i) => timers.push(setTimeout(() => {
        log.textContent += line + '\n';
    }, i * 220)));
    timers.push(setTimeout(() => {
        post.hidden = true;
        splash.hidden = false;
        status.textContent = 'Cargando escritorio';
    }, 1300));
    timers.push(setTimeout(finish, 3000));
}
