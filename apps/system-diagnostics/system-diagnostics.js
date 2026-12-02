import {processManager} from '../../src/js/core/process-manager.js';
import {resourceManager} from '../../src/js/core/resource-manager.js';
import {errorManager} from '../../src/js/core/error-manager.js';
import {visibleTicker} from '../../src/js/services/lifecycle.js';
import {xpAlert} from '../../src/js/services/dialogs.js';

// Explicit allowlist: no document content, storage, exception messages, or host identifiers.
const token = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : 'unknown';
const number = value => Number.isFinite(value) && value >= 0 ? value : 0;
export function buildDiagnosticReport({kernel,services,processes,resources,incidents,now=Date.now()}) {
    const active = new Set(processes.map(p=>p.pid));
    const inventory = resources.processes.map(p=>({pid:number(p.pid),count:number(p.count)}));
    return {
        schemaVersion:1, generatedAt:new Date(now).toISOString(), scope:'virtual-system',
        kernel:{phase:token(kernel.phase),completed:kernel.completed.map(token),failed:kernel.failed===null?null:token(kernel.failed)},
        services:services.map(s=>({id:token(s.id),status:token(s.status),requires:s.requires.map(token)})),
        processes:processes.map(p=>({pid:number(p.pid),appId:token(p.appId),state:token(p.state),elapsedMs:number(p.elapsedMs)})),
        resources:{total:number(resources.total),limitPerProcess:number(resources.limitPerProcess),processes:inventory,orphanOwners:inventory.filter(p=>!active.has(p.pid)).map(p=>p.pid)},
        incidents:incidents.map(e=>({id:number(e.id),time:number(e.time),module:token(e.module),severity:token(e.severity),code:token(e.code),type:token(e.type)}))
    };
}
export function diagnosticSummary(report) {
    return {services:report.services.length,ready:report.services.filter(s=>s.status==='ready').length,processes:report.processes.length,resources:report.resources.total,incidents:report.incidents.length,critical:report.incidents.filter(e=>e.severity==='critical').length};
}
export function mountSystemDiagnostics(content,{diagnostics}) {
    content.classList.add('diagnostics98');
    content.innerHTML=`<div class="diag98-actions"><button type="button" data-refresh>Actualizar</button><button type="button" data-export>Exportar JSON</button></div><p class="diag98-summary" role="status"></p><label>Vista <select><option value="kernel">Kernel</option><option value="services">Servicios</option><option value="processes">Procesos</option><option value="resources">Recursos</option><option value="incidents">Incidentes</option></select></label><pre tabindex="0" aria-label="Detalle técnico"></pre><p>Información del sistema virtual. No incluye CPU, RAM ni archivos personales.</p>`;
    const select=content.querySelector('select'), output=content.querySelector('pre'), status=content.querySelector('.diag98-summary');
    const collect=()=>buildDiagnosticReport({kernel:diagnostics.kernel(),services:diagnostics.services(),processes:processManager.list(),resources:resourceManager.summary(),incidents:errorManager.list()});
    function render(){const report=collect(),s=diagnosticSummary(report);status.textContent=`Kernel: ${report.kernel.phase} | Servicios: ${s.ready}/${s.services} | Procesos: ${s.processes} | Recursos: ${s.resources} | Incidentes: ${s.incidents}`;const value=JSON.stringify(report[select.value],null,2);if(output.textContent!==value)output.textContent=value;}
    content.querySelector('[data-refresh]').onclick=render;select.onchange=render;
    content.querySelector('[data-export]').onclick=()=>{let url;try{const report=collect();url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='WindowsXPForPhone-diagnostico.json';document.body.append(a);try{a.click();}finally{a.remove();}}catch(error){errorManager.report(error,{module:'diagnostics',code:'EXPORT_FAILED'});void xpAlert('No se pudo exportar el informe.','Diagnóstico');}finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);}};
    visibleTicker(content,render);render();
}
