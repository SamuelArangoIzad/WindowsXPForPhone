// G7.2.2: pure catalog validation, independent of browser services.
export function createApplicationCatalog(entries) {
    const catalog = new Map();
    const commands = new Map();
    for (const entry of entries) {
        if (!/^[a-z][a-z0-9-]*$/.test(entry.id) || typeof entry.id !== 'string' || catalog.has(entry.id) || typeof entry.title !== 'string' || !entry.title.trim() || typeof entry.mount !== 'function') throw new TypeError('Invalid application entry');
        const aliases = Object.freeze([...(entry.aliases || [])]);
        const app = Object.freeze({...entry, aliases});
        catalog.set(app.id, app);
        for (const alias of aliases) {
            if (typeof alias !== 'string' || !/^[a-z][a-z0-9-]*$/.test(alias) || commands.has(alias)) throw new TypeError('Invalid or duplicate command alias');
            commands.set(alias, app.id);
        }
    }
    return Object.freeze({get: id => catalog.get(id), list: () => [...catalog.values()], resolve: input => typeof input === 'string' ? commands.get(input.trim().toLowerCase().replace(/\.exe$/, '')) : undefined});
}
