import test from 'node:test';
import assert from 'node:assert/strict';
import {DB_NAME,DB_VERSION,STORES,installSchema,openDatabase,transact} from '../../src/js/services/indexeddb-engine.js';
test('physical schema contract',()=>{assert.equal(DB_NAME,'windowsxpforphone-vfs');assert.equal(DB_VERSION,1);assert.deepEqual(STORES,['nodes','contents','metadata','journal']);assert.ok(Object.isFrozen(STORES));});
test('schema definition issues exact store and index requests',()=>{const calls=[];installSchema({createObjectStore(name,opts){calls.push([name,opts]);return {createIndex(...args){calls.push(args)}}}});assert.deepEqual(calls,[['nodes',{keyPath:'id'}],['byParent','parent'],['byParentName',['parent','nameKey'],{unique:true}],['byTrash','trashState'],['contents',{keyPath:'nodeId'}],['metadata',{keyPath:'key'}],['journal',{keyPath:'id'}],['byCreatedAt','createdAt']]);});
test('missing IndexedDB fails explicitly',async()=>{await assert.rejects(openDatabase({factory:null}),/unavailable/)});
test('invalid database name rejected',async()=>{await assert.rejects(openDatabase({factory:{open(){throw Error('unexpected')}},name:''}),/Invalid database name/)});
test('invalid transaction rejected',async()=>{await assert.rejects(transact(null,['unknown'],'readonly',()=>{}),/Invalid transaction/)});
