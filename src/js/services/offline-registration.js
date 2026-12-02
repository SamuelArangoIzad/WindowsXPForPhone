// G5.2: registration relative to the project URL.
if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('../../../service-worker.js', import.meta.url), {updateViaCache: 'none'})
        .catch(error => console.warn('WindowsXPForPhone: offline no disponible', error));
}
