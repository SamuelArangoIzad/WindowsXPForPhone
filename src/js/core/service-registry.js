// G7.2.7: synchronous service dependency registry.
export function createServiceRegistry(definitions) {
    const services = new Map();
    for (const item of definitions) {
        const {id, run, requires = []} = item;
        if (typeof id !== 'string' || !id.trim() || services.has(id) || typeof run !== 'function' || !Array.isArray(requires) || new Set(requires).size !== requires.length) throw new TypeError('Invalid service definition');
        services.set(id, {id, run, requires:[...requires], status:'pending'});
    }
    const order = [], visiting = new Set(), visited = new Set();
    function visit(id) {
        if (visited.has(id)) return;
        if (visiting.has(id)) throw new Error('Circular service dependency: '+id);
        const service = services.get(id);
        if (!service) throw new Error('Unknown service dependency: '+id);
        visiting.add(id);
        for (const dep of service.requires) visit(dep);
        visiting.delete(id); visited.add(id); order.push(id);
    }
    for (const id of services.keys()) visit(id);
    const snapshot = s => Object.freeze({id:s.id,status:s.status,requires:Object.freeze([...s.requires])});
    function start(id) {
        const s = services.get(id);
        if (!s) throw new Error('Unknown service: '+id);
        if (s.status === 'ready') return snapshot(s);
        if (s.status !== 'pending') throw new Error('Service cannot restart: '+id);
        if (s.requires.some(dep=>services.get(dep).status !== 'ready')) throw new Error('Dependencies not ready: '+id);
        s.status = 'initializing';
        try {
            const result = s.run();
            if (result && typeof result.then === 'function') { Promise.resolve(result).catch(()=>{}); throw new TypeError('Asynchronous service not supported: '+id); }
            s.status = 'ready'; return snapshot(s);
        } catch (error) { s.status = 'failed'; throw error; }
    }
    const list = () => Object.freeze(order.map(id=>snapshot(services.get(id))));
    const get = id => services.has(id) ? snapshot(services.get(id)) : undefined;
    const plan = () => order.map(id=>({id,run:()=>start(id)}));
    return Object.freeze({start,list,get,plan});
}
