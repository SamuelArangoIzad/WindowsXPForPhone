import test from 'node:test';
import assert from 'node:assert/strict';
import {createKernelRuntime} from '../../src/js/core/kernel-runtime.js';
import {createServiceRegistry} from '../../src/js/core/service-registry.js';
import {createApplicationCatalog} from '../../src/js/core/application-catalog.js';
import {createEventBus, EVENTS} from '../../src/js/core/event-bus.js';
import {createProcessManager} from '../../src/js/core/process-manager.js';
import {createResourceManager} from '../../src/js/core/resource-manager.js';
import {createErrorManager} from '../../src/js/core/error-manager.js';
import {createLifecycleScope} from '../../src/js/services/lifecycle.js';
import {buildDiagnosticReport,diagnosticSummary} from '../../apps/system-diagnostics/system-diagnostics.js';
import {taskRows,terminateTask} from '../../apps/task-manager/task-manager.js';

// Isolated instances of production modules. No DOM, storage or network required.
function fixture(t) {
    const errors=createErrorManager({clock:()=>0});
    const bus=createEventBus(e=>errors.report(e,{module:'events',code:'SUBSCRIBER_FAILED'}));
    const resources=createResourceManager({bus});
    const processes=createProcessManager(()=>0,bus);
    const catalog=createApplicationCatalog([{id:'paint',title:'Paint',aliases:['mspaint'],mount:()=>true}]);
    const services=createServiceRegistry([{id:'shell',requires:['core'],run:()=>{}},{id:'core',run:()=>{}}]);
    const kernel=createKernelRuntime(services.plan());
    t.after(()=>resources.dispose());
    function open(){const app=catalog.get(catalog.resolve('MSPAINT.EXE'));app.mount();return processes.start(app.id,app.title);}
    function report(){return buildDiagnosticReport({now:0,kernel:kernel.snapshot(),services:services.list(),processes:processes.list(),resources:resources.summary(),incidents:errors.list()});}
    return {errors,bus,resources,processes,catalog,services,kernel,open,report};
}
test('INT-01 service dependency order reflected in diagnostic report',t=>{
    const f=fixture(t);f.kernel.start();assert.deepEqual(f.report().kernel.completed,['core','shell']);assert.equal(diagnosticSummary(f.report()).ready,2);
});
test('INT-02 catalog command starts process and registers owner',t=>{
    const f=fixture(t),p=f.open();assert.equal(p.appId,'paint');assert.equal(f.resources.summary().processCount,1);assert.equal(f.report().processes[0].pid,p.pid);
});
test('INT-03 resource quota and task inventory agree',t=>{
    const f=fixture(t),p=f.open();for(let i=0;i<128;i++)f.resources.allocate(p.pid,'scope');assert.throws(()=>f.resources.allocate(p.pid,'scope'),RangeError);assert.equal(taskRows(f.processes.list(),f.resources)[0].resources,128);assert.equal(f.report().resources.total,128);
});
test('INT-04 visibility events drive lifecycle hooks',t=>{
    const f=fixture(t),p=f.open(),scope=createLifecycleScope(),log=[];scope.add({pause:()=>log.push('pause'),resume:()=>log.push('resume'),dispose:()=>log.push('dispose')});const off=f.bus.subscribe(EVENTS.PROCESS_VISIBILITY,e=>{if(e.payload.pid===p.pid)scope.setActive(e.payload.state==='running');});t.after(()=>{off();scope.dispose();});f.processes.setVisibility(p.pid,false);f.processes.setVisibility(p.pid,false);f.processes.setVisibility(p.pid,true);assert.deepEqual(log,['pause','resume']);assert.equal(f.processes.get(p.pid).state,'running');
});
test('INT-05 confirmed termination clears registered allocations',async t=>{
    const f=fixture(t),p=f.open();f.resources.allocate(p.pid,'window');assert.equal(await terminateTask(p.pid,{get:f.processes.get,confirm:async()=>true,terminate:id=>f.processes.end(id)?'terminated':'not-found'}),'terminated');assert.equal(f.resources.summary().total,0);assert.equal(f.processes.list().length,0);assert.deepEqual(f.report().resources.orphanOwners,[]);
});
test('INT-06 subscriber failure journaled without blocking delivery',t=>{
    const f=fixture(t);let delivered=0;f.bus.subscribe(EVENTS.PROCESS_STARTED,()=>{throw Error('PRIVATE');});f.bus.subscribe(EVENTS.PROCESS_STARTED,()=>delivered++);f.open();assert.equal(delivered,1);assert.equal(f.report().incidents[0].code,'SUBSCRIBER_FAILED');assert.ok(!JSON.stringify(f.report()).includes('PRIVATE'));
});
test('INT-07 failed boot blocks dependents and is visible in diagnostics',t=>{
    const f=fixture(t);let ran=false;const s=createServiceRegistry([{id:'core',run:()=>{throw Error('failure')}},{id:'shell',requires:['core'],run:()=>{ran=true}}]);const k=createKernelRuntime(s.plan());try{k.start();assert.fail('Expected boot failure');}catch(e){f.errors.report(e,{module:'kernel',severity:'critical',code:'BOOT_FAILED'});}assert.equal(ran,false);assert.equal(k.snapshot().phase,'failed');assert.equal(s.get('shell').status,'pending');const r=buildDiagnosticReport({kernel:k.snapshot(),services:s.list(),processes:[],resources:f.resources.summary(),incidents:f.errors.list(),now:0});assert.equal(diagnosticSummary(r).critical,1);assert.equal(r.kernel.failed,'core');
});
test('INT-08 diagnostics detects explicitly orphaned owner',t=>{
    const f=fixture(t),p=f.open();f.resources.allocate(p.pid,'window');f.resources.register(999);f.resources.allocate(999,'scope');assert.deepEqual(f.report().resources.orphanOwners,[999]);f.resources.releaseProcess(999);assert.deepEqual(f.report().resources.orphanOwners,[]);
});
test('INT-09 repeated process creation and cleanup leaves no records',t=>{
    const f=fixture(t);let prev=0;for(let i=0;i<100;i++){const p=f.open();assert.ok(p.pid>prev);prev=p.pid;f.resources.allocate(p.pid,'window');f.processes.end(p.pid);}assert.equal(f.resources.summary().processCount,0);assert.equal(f.resources.summary().total,0);assert.deepEqual(f.processes.list(),[]);
});
test('INT-10 dirty or cancelled termination preserves resources',async t=>{
    const f=fixture(t),p=f.open();f.resources.allocate(p.pid,'window');let attempts=0;const deps={get:f.processes.get,terminate:()=>{attempts++;return 'unsaved-changes';},confirm:async()=>false};assert.equal(await terminateTask(p.pid,deps),'cancelled');assert.equal(attempts,0);assert.equal(await terminateTask(p.pid,{...deps,confirm:async()=>true}),'unsaved-changes');assert.equal(attempts,1);assert.ok(f.processes.get(p.pid));assert.equal(f.resources.summary().total,1);
});
