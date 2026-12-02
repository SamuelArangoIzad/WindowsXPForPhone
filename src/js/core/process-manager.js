import { eventBus, EVENTS } from "./event-bus.js";
// G7.2.3 — virtual processes, not host OS processes.
export function createProcessManager(clock = Date.now, bus = null) {
    const records = new Map();
    let nextPid = 1;
    const snapshot = record => record && Object.freeze({...record, elapsedMs: Math.max(0, clock()-record.startedAt)});
    return Object.freeze({
        start(appId, title) {
            if (typeof appId !== 'string' || !appId.trim() || typeof title !== 'string' || !title.trim()) throw new TypeError('Invalid process metadata');
            const pid = nextPid++;
            const record = {pid, appId, title, state:'running', startedAt:clock()};
            records.set(pid, record);
            const result = snapshot(record);
            bus?.publish(EVENTS.PROCESS_STARTED, result);
            return result;
        },
        setVisibility(pid, visible) {
            const record = records.get(pid);
            if (!record) return false;
            const next = visible ? 'running' : 'minimized';
            if (record.state !== next) { record.state = next; bus?.publish(EVENTS.PROCESS_VISIBILITY, snapshot(record)); }
            return true;
        },
        end(pid) {
            const record = records.get(pid);
            if (!record) return false;
            records.delete(pid);
            bus?.publish(EVENTS.PROCESS_ENDED, Object.freeze({...snapshot(record), state:'terminated'}));
            return true;
        },
        get(pid) { return snapshot(records.get(pid)); },
        list() { return [...records.values()].map(snapshot); }
    });
}
export const processManager = createProcessManager(Date.now, eventBus);
