import {playSound} from '../services/audio.js';
// G7.1.3: visual profile only; not authentication or file isolation.
const KEY = 'xpforphone.local-profile.v1';
export function showLocalWelcome() {
    const panel = document.getElementById('login98');
    const form = document.getElementById('login98-form');
    const name = document.getElementById('login98-name');
    const remember = document.getElementById('login98-remember');
    const guest = document.getElementById('login98-guest');
    const desktop = document.getElementById('desktop');
    const error = document.getElementById('login98-error');
    name.value = 'Usuario local'; remember.checked = false; error.textContent = '';
    try {
        const saved = localStorage.getItem(KEY);
        if (saved) { name.value = saved.slice(0, 40); remember.checked = true; }
    } catch (_) { /* Storage can be unavailable. */ }
    let entered = false;
    function enter(value, persist, isGuest = false) {
        if (entered) return;
        const clean = value.trim().slice(0, 40);
        if (!clean) { error.textContent = 'Introduzca un nombre o entre como invitado.'; name.focus(); return; }
        entered = true;
        try {
            if (!isGuest) {
                if (persist) localStorage.setItem(KEY, clean);
                else localStorage.removeItem(KEY);
            }
        } catch (_) { /* Continue without persistence. */ }
        document.getElementById('login98-user').textContent = clean;
        panel.hidden = true;
        desktop.inert = false;
        desktop.hidden = false;
        void playSound('startup');
        document.getElementById('start-button')?.focus();
        form.removeEventListener('submit', submit);
        guest.removeEventListener('click', enterGuest);
    }
    function submit(event) { event.preventDefault(); enter(name.value, remember.checked); }
    function enterGuest() { enter('Invitado', false, true); }
    form.addEventListener('submit', submit);
    guest.addEventListener('click', enterGuest);
    desktop.hidden = true;
    panel.hidden = false;
    name.focus();
}
