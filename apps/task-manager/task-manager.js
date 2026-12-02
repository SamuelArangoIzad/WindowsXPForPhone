import {processManager} from '../../src/js/core/process-manager.js';
import {resourceManager} from '../../src/js/core/resource-manager.js';
import {eventBus, EVENTS} from '../../src/js/core/event-bus.js';
import {onUnmount, visibleTicker} from '../../src/js/services/lifecycle.js';
import {xpConfirm, xpAlert} from '../../src/js/services/dialogs.js';

export function taskRows(processes, resources) {
    return processes.map(p => Object.freeze({pid:p.pid, appId:p.appId, title:p.title, state:p.state, elapsedMs:p.elapsedMs, resources:resources.list(p.pid).length}));
}
export async function terminateTask(pid, {get, terminate, confirm}) {
    const p = get(pid);
    if (!p) return 'not-found';
    if (p.appId === 'task-manager') return 'protected';
    if (!(await confirm(p.title))) return 'cancelled';
    return terminate(pid);
}
export function mountTaskManager(content, {terminate, activate}) {
    content.classList.add('task-manager98');
    content.innerHTML = `<div class="tm98-tabs" role="group" aria-label="Vista"><button type="button" data-view="processes" aria-pressed="true">Procesos</button><button type="button" data-view="resources" aria-pressed="false">Recursos</button></div><div class="tm98-scroll"><table><caption class="tm98-caption">Procesos virtuales</caption><thead><tr><th>Aplicación</th><th>PID</th><th>Estado</th><th>Recursos</th><th>Tiempo</th></tr></thead><tbody></tbody></table><p class="tm98-detail" hidden></p></div><div class="tm98-actions"><button type="button" data-action="activate">Cambiar a</button><button type="button" data-action="end">Finalizar proceso</button></div><p class="tm98-status" role="status"></p>`;
    const body=content.querySelector('tbody'), status=content.querySelector('.tm98-status'), detail=content.querySelector('.tm98-detail');
    const end=content.querySelector('[data-action=end]'), show=content.querySelector('[data-action=activate]');
    let selected=null, view='processes', busy=false, disposed=false;
    function render() {
        if(disposed)return;
        const rows=taskRows(processManager.list(),resourceManager);
        if(!rows.some(p=>p.pid===selected))selected=null;
        const current=rows.find(p=>p.pid===selected);
        const focused=body.contains(document.activeElement)?Number(document.activeElement.dataset.pid):null;
        body.replaceChildren();
        for(const p of rows){
            const tr=document.createElement('tr');const td=document.createElement('td');const b=document.createElement('button');b.type='button';b.dataset.pid=String(p.pid);b.textContent=p.title;b.setAttribute('aria-pressed',String(p.pid===selected));b.onclick=()=>{selected=p.pid;render();};td.append(b);tr.append(td);
            for(const value of [p.pid,p.state==='minimized'?'Minimizado':'Activo',p.resources,Math.floor(p.elapsedMs/1000)+' s']){const cell=document.createElement('td');cell.textContent=String(value);tr.append(cell);}
            body.append(tr);
        }
        if(focused!==null)body.querySelector(`button[data-pid="${focused}"]`)?.focus({preventScroll:true});
        end.disabled=busy||!current||current.appId==='task-manager';show.disabled=busy||!current;
        detail.hidden=view!=='resources';detail.textContent=current?resourceManager.list(current.pid).map(r=>r.type+' #'+r.id).join(' · ')||'Sin recursos registrados':'Seleccione un proceso para ver sus recursos.';
        status.textContent=`Procesos: ${rows.length} | Recursos virtuales: ${resourceManager.summary().total}`;
    }
    for(const b of content.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;for(const t of content.querySelectorAll('[data-view]'))t.setAttribute('aria-pressed',String(t===b));render();};
    show.onclick=()=>{const p=processManager.get(selected);if(p)activate(p.appId);};
    end.onclick=async()=>{if(busy||disposed)return;busy=true;render();try{const result=await terminateTask(selected,{get:processManager.get,terminate:pid=>disposed?'cancelled':terminate(pid),confirm:title=>xpConfirm('¿Finalizar '+title+'?','Administrador de tareas')});if(!disposed&&result==='unsaved-changes')await xpAlert('Guarde o exporte los cambios antes de finalizar esta aplicación.','Administrador de tareas');}finally{busy=false;render();}};
    const off=[EVENTS.PROCESS_STARTED,EVENTS.PROCESS_VISIBILITY,EVENTS.PROCESS_ENDED].map(topic=>eventBus.subscribe(topic,()=>queueMicrotask(render)));
    onUnmount(content,()=>{disposed=true;off.forEach(fn=>fn());});
    visibleTicker(content,render);render();
}
