import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLegacy,stageLegacyMigration,sourceDigest} from '../../src/js/services/legacy-migration.js';
const folder={id:'d',parent:'root',name:'Docs',type:'folder'};
const file={id:'f',parent:'d',name:'á.txt',type:'file',text:'ñ 😀'};
const raw=JSON.stringify([folder,file]);
function fixture(value=raw){let current=value;const s={nodes:[],contents:[],metadata:[],journal:[],revision:0};let writes=0;return {storage:{getItem:()=>current},change:v=>current=v,s, writes:()=>writes,adapter:{snapshot:async()=>structuredClone(s),commit:async(batch,rev)=>{assert.equal(rev,s.revision);writes++;for(const op of batch)s[op.store].push(structuredClone(op.value));s.revision++;}}};}
test('missing and empty source distinct',()=>{assert.equal(parseLegacy(null),null);assert.equal(parseLegacy('[]').nodes.length,1);});
test('preserves identifiers and Unicode content',async()=>{const p=parseLegacy(raw);assert.equal(p.nodes[2].parent,'d');assert.equal(await p.contents[0].blob.text(),file.text);});
test('rejects malformed and unknown fields',()=>{for(const v of ['{','{}',JSON.stringify([{...file,extra:1}])])assert.throws(()=>parseLegacy(v));});
test('rejects duplicate IDs and names',()=>{assert.throws(()=>parseLegacy(JSON.stringify([folder,file,file])),/ID/);assert.throws(()=>parseLegacy(JSON.stringify([folder,file,{...file,id:'g',name:'Á.TXT'}])),/COLLISION/);});
test('rejects missing parent and cycles',()=>{assert.throws(()=>parseLegacy(JSON.stringify([file])),/PARENT/);assert.throws(()=>parseLegacy(JSON.stringify([{...folder,parent:'d'}])),/CYCLE/);});
test('deleted name sparse and historical dates unknown',()=>{const p=parseLegacy(JSON.stringify([folder,file,{...file,id:'g',deleted:true}]));assert.equal(p.nodes[3].nameKey,undefined);assert.equal(p.nodes[3].createdAt,null);});
test('stage and repeat do not rewrite source or destination',async()=>{const f=fixture();assert.equal((await stageLegacyMigration(f.adapter,f.storage)).status,'staged');assert.equal((await stageLegacyMigration(f.adapter,f.storage)).status,'already-staged');assert.equal(f.writes(),1);assert.equal(f.storage.getItem(),raw);});
test('nonempty destination blocked',async()=>{const f=fixture();f.s.nodes.push(folder);await assert.rejects(stageLegacyMigration(f.adapter,f.storage),/NOT_EMPTY/);assert.equal(f.writes(),0);});
test('changed source and corrupted staged content blocked',async()=>{const f=fixture();await stageLegacyMigration(f.adapter,f.storage);f.change('[]');await assert.rejects(stageLegacyMigration(f.adapter,f.storage),/VERIFY/);f.change(raw);f.s.contents[0].blob=new Blob(['bad']);await assert.rejects(stageLegacyMigration(f.adapter,f.storage),/VERIFY/);});
test('missing source and lossy Unicode never write',async()=>{const f=fixture(null);assert.equal((await stageLegacyMigration(f.adapter,f.storage)).status,'source-missing');f.change(JSON.stringify([folder,{...file,text:'\ud800'}]));await assert.rejects(stageLegacyMigration(f.adapter,f.storage),/UNICODE/);assert.equal(f.writes(),0);});
test('SHA-256 known vector',async()=>assert.equal(await sourceDigest('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
