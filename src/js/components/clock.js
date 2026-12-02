export function initializeClock() {
    const clock = document.getElementById("clock");

    function updateClock() {
        const now = new Date();

        clock.textContent = now.toLocaleTimeString(
            "es-CO",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );
    }

    updateClock();
    window.setInterval(updateClock, 1000);
}
