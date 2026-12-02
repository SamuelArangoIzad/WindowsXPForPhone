import test from 'node:test';
import assert from 'node:assert/strict';
import { createKernelRuntime } from '../../src/js/core/kernel-runtime.js';
test('ordered initialization and ready state', () => {
    const calls = [];
    const r = createKernelRuntime(['a','b'].map(id => ({id,run:()=>calls.push(id)})));
    assert.equal(r.snapshot().phase,'idle');
    assert.deepEqual(r.start(),{phase:'ready',completed:['a','b'],failed:null});
    assert.deepEqual(calls,['a','b']);
});
test('duplicate start does not rerun services', () => {
    let count=0; const r=createKernelRuntime([{id:'a',run:()=>count++}]);
    r.start(); r.start(); assert.equal(count,1);
});
test('failure stops subsequent services and prevents unsafe retry', () => {
    let count=0; const r=createKernelRuntime([{id:'a',run:()=>{}},{id:'b',run:()=>{throw Error('test');}},{id:'c',run:()=>count++}]);
    assert.throws(()=>r.start(),/test/);
    assert.deepEqual(r.start(),{phase:'failed',completed:['a'],failed:'b'});
    assert.equal(count,0);
});
test('snapshot cannot mutate internal completed list', () => {
    const r=createKernelRuntime([{id:'a',run:()=>{}}]); r.start().completed.push('fake');
    assert.deepEqual(r.snapshot().completed,['a']);
});
test('invalid plan rejected', () => {
    assert.throws(()=>createKernelRuntime([{id:'a',run:()=>{}},{id:'a',run:()=>{}}]),TypeError);
});
