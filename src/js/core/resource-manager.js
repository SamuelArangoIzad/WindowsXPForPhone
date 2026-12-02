// G7.2.6: logical resource inventory, not host CPU or memory usage.
import { eventBus, EVENTS } from './event-bus.js';
export function createResourceManager({limitPerProcess = 128, bus = null} = {}) {
    if (!Number.isSafeInteger(limitPerProcess) || limitPerProcess < 1) throw new RangeError('Invalid resource limit');
    const owners = new Map();
    let nextId = 1;
    const validPid = pid => Number.isSafeInteger(pid) && pid > 0;
    function register(pid) {
        if (!validPid(pid)) throw new TypeError('Invalid PID');
        if (owners.has(pid)) return false;
        owners.set(pid, new Map()); return true;
    }
    function releaseProcess(pid) { return owners.delete(pid); }
    function allocate(pid, type) {
        if (typeof type !== 'string' || !type.trim()) throw new TypeError('Invalid resource type');
        const resources = owners.get(pid);
        if (!resources) throw new Error('Unknown process');
        if (resources.size >= limitPerProcess) throw new RangeError('Virtual resource limit reached');
        const record = Object.freeze({id:nextId++, pid, type:type.trim()});
        resources.set(record.id, record); return record;
    }
    function release(pid, id) { return owners.get(pid)?.delete(id) ?? false; }
    function list(pid) { return [...(owners.get(pid)?.values() ?? [])]; }
    function summary() {
        const processes = [...owners].map(([pid, resources]) => Object.freeze({pid, count:resources.size}));
        return Object.freeze({processCount:processes.length,total:processes.reduce((n,p)=>n+p.count,0),limitPerProcess,processes:Object.freeze(processes)});
    }
    const off = bus ? [bus.subscribe(EVENTS.PROCESS_STARTED,e=>register(e.payload.pid)),bus.subscribe(EVENTS.PROCESS_ENDED,e=>releaseProcess(e.payload.pid))] : [];
    function dispose() { off.splice(0).forEach(fn=>fn()); owners.clear(); }
    return Object.freeze({register,releaseProcess,allocate,release,list,summary,dispose});
}
export const resourceManager = createResourceManager({bus:eventBus});
