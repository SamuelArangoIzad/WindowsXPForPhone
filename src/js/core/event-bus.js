import { errorManager } from "./error-manager.js";
// G7.2.4: synchronous notifications, isolated subscriber failures.
export const EVENTS = Object.freeze({PROCESS_STARTED:'process:started', PROCESS_VISIBILITY:'process:visibility', PROCESS_ENDED:'process:ended', KERNEL_READY:'kernel:ready', KERNEL_FAILED:'kernel:failed'});
export function createEventBus(onError = () => {}) {
    const topics = new Map();
    const validate = topic => { if (typeof topic !== 'string' || !topic.trim()) throw new TypeError('Invalid event topic'); };
    function subscribe(topic, listener) {
        validate(topic);
        if (typeof listener !== 'function') throw new TypeError('Invalid listener');
        if (!topics.has(topic)) topics.set(topic, new Set());
        const group = topics.get(topic), entry = {listener};
        group.add(entry);
        return () => { const removed = group.delete(entry); if (!group.size && topics.get(topic) === group) topics.delete(topic); return removed; };
    }
    function once(topic, listener) {
        if (typeof listener !== 'function') throw new TypeError('Invalid listener');
        const off = subscribe(topic, event => { off(); listener(event); });
        return off;
    }
    function publish(topic, payload) {
        validate(topic);
        const group = topics.get(topic);
        const event = Object.freeze({topic, payload});
        let delivered = 0, failed = 0;
        for (const entry of [...(group || [])]) {
            if (!group.has(entry)) continue;
            try { entry.listener(event); delivered++; }
            catch (error) { failed++; try { onError(error, topic); } catch {} }
        }
        return Object.freeze({delivered, failed});
    }
    return Object.freeze({subscribe, once, publish});
}
export const eventBus = createEventBus((error, topic) => errorManager.report(error,{module:'event-bus',code:'SUBSCRIBER_FAILED'}));
