export function initializeBootScreen() {
    const bootScreen = document.getElementById("boot-screen");
    const desktop = document.getElementById("desktop");

    window.setTimeout(() => {
        bootScreen.hidden = true;
        desktop.hidden = false;
    }, 1800);
}
