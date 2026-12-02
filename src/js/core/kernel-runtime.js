// G7.2.1: synchronous, single-run initialization coordinator.
export function createKernelRuntime(steps) {
    const plan = [...steps];
    const names = new Set();
    for (const step of plan) {
        if (!step.id || typeof step.run !== 'function' || names.has(step.id)) throw new TypeError('Invalid kernel step');
        names.add(step.id);
    }
    let phase = 'idle', failed = null;
    const completed = [];
    const snapshot = () => ({ phase, completed: [...completed], failed });
    function start() {
        if (phase !== 'idle') return snapshot();
        phase = 'initializing';
        for (const step of plan) {
            try { step.run(); completed.push(step.id); }
            catch (error) { failed = step.id; phase = 'failed'; throw error; }
        }
        phase = 'ready';
        return snapshot();
    }
    return Object.freeze({ start, snapshot });
}
