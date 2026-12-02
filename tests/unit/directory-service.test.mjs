import test from 'node:test';
import assert from 'node:assert/strict';
import {createDirectoryTree,createDirectoryService,validateName} from '../../src/js/services/directory-service.js';
const root={id:'root',parent:null,name:'C:',type:'folder',trashState:'active',revision:1};
const dir=(id,parent,name=id)=>({id,parent,name,nameKey:name.toLowerCase(),type:'folder',trashState:'active',revision:1});
const nodes=()=>[root,dir('docs','root','Documentos'),dir('sub','docs'),{...dir('file','sub','Texto.txt'),type:'file'}];
const tree=()=>createDirectoryTree(nodes());
test('directory listing and case insensitive absolute path',()=>{assert.equal(tree().list('root')[0].id,'docs');assert.equal(tree().resolve('c:\\DOCUMENTOS\\sub\\texto.txt').id,'file');});
test('ancestors and independent snapshots',()=>{const t=tree();assert.deepEqual(t.ancestors('file').map(n=>n.id),['root','docs','sub','file']);t.get('docs').name='bad';assert.equal(t.get('docs').name,'Documentos');});
test('invalid names and relative paths rejected',()=>{for(const n of ['','..','a/b',' a','a\0'])assert.throws(()=>validateName(n));assert.throws(()=>tree().resolve('docs'),/INVALID_PATH/);});
test('duplicate names and missing parents rejected',()=>{assert.throws(()=>createDirectoryTree([...nodes(),dir('x','root','DOCUMENTOS')]),/COLLISION/);assert.throws(()=>createDirectoryTree([...nodes(),dir('x','absent')]),/INVALID_PARENT/);});
test('existing cycles rejected',()=>assert.throws(()=>createDirectoryTree([root,dir('a','b'),dir('b','a')]),/CYCLE/));
test('deleted ancestors hide descendants',()=>{const n=nodes();delete n[1].nameKey;n[1].trashState='deleted';const t=createDirectoryTree(n);assert.deepEqual(t.list('root'),[]);assert.throws(()=>t.get('file'),/HIDDEN/);});
test('create and move validate destinations and protect root',()=>{const t=tree();assert.throws(()=>t.planMove('docs','sub','Docs','now'),/CYCLE/);assert.throws(()=>t.planMove('root','docs','Root','now'),/ROOT_PROTECTED/);assert.throws(()=>t.planCreate('file','x','id','now'),/NOT_DIRECTORY/);assert.throws(()=>t.planCreate('root','DOCUMENTOS','id','now'),/COLLISION/);});
function fixture(status='active'){let state={nodes:nodes(),metadata:[{key:'migrationState',value:{status}}],revision:3};let writes=0;const adapter={snapshot:async()=>structuredClone(state),commit:async(batch,rev)=>{assert.equal(rev,state.revision);writes++;for(const {value} of batch)state.nodes=[...state.nodes.filter(n=>n.id!==value.id),value];return ++state.revision;}};return {adapter,writes:()=>writes};}
test('directory service commits create rename move with volume revision',async()=>{const f=fixture();const s=createDirectoryService(f.adapter,{newId:()=> 'new',clock:()=> '2026-12-02T00:00:00.000Z'});await s.create('root','Nueva');await s.rename('new','Renamed');await s.move('new','docs');assert.equal((await s.resolve('C:/Documentos/Renamed')).revision,3);assert.equal(f.writes(),3);});
test('staged migration remains read only',async()=>{const f=fixture('staged');const s=createDirectoryService(f.adapter);assert.equal((await s.list()).length,1);await assert.rejects(s.create('root','New'),/NOT_ACTIVE/);assert.equal(f.writes(),0);});
test('revision conflict propagated without retry',async()=>{const f=fixture();let calls=0;f.adapter.commit=async()=>{calls++;throw Error('VFS_REVISION_CONFLICT');};await assert.rejects(createDirectoryService(f.adapter).rename('docs','New'),/REVISION_CONFLICT/);assert.equal(calls,1);});
