// G7.2.8: bounded, session-only incident journal.
export function createErrorManager({limit=100, clock=Date.now, notify=()=>{}}={}) {
    if (!Number.isSafeInteger(limit) || limit<1) throw new TypeError('Invalid limit');
    const records=[]; let next=1; let notifying=false;
    function report(error, {module='unknown', severity='error', code='UNEXPECTED'}={}) {
        if (!['warning','error','critical'].includes(severity)) throw new TypeError('Invalid severity');
        const safe = value => typeof value==='string' ? value.slice(0,100) : 'unknown';
        // Do not retain messages, stack traces, URLs or document contents.
        const record=Object.freeze({id:next++, time:clock(), module:safe(module), severity, code:safe(code), type:error instanceof TypeError?'TypeError':error instanceof RangeError?'RangeError':error instanceof Error?'Error':'Unknown'});
        records.push(record); if(records.length>limit) records.shift();
        if(!notifying) { notifying=true; try {notify(record);} catch {} finally {notifying=false;} }
        return record;
    }
    return Object.freeze({report,list:()=>Object.freeze([...records]),clear:()=>{records.length=0;},summary:()=>Object.freeze({total:records.length,warning:records.filter(r=>r.severity==='warning').length,error:records.filter(r=>r.severity==='error').length,critical:records.filter(r=>r.severity==='critical').length})});
}
export const errorManager=createErrorManager({notify:record=>console.warn('Virtual system incident',record)});
const installed=new WeakMap();
export function installGlobalErrorHandlers(target=window, manager=errorManager) {
    if(installed.has(target)) return installed.get(target);
    const onError=event=>manager.report(event.error,{module:'browser',code:'GLOBAL_ERROR'});
    const onRejection=event=>manager.report(event.reason,{module:'browser',code:'UNHANDLED_REJECTION'});
    target.addEventListener('error',onError); target.addEventListener('unhandledrejection',onRejection);
    const dispose=()=>{target.removeEventListener('error',onError);target.removeEventListener('unhandledrejection',onRejection);installed.delete(target);};
    installed.set(target,dispose);return dispose;
}
