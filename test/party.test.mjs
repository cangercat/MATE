import test from 'node:test';
import assert from 'node:assert/strict';
import {readSource,reviewSummary,compareParty,MAX_PLAYERS} from '../src/core.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';

const rec=s=>'[Info   : BepInEx] '+s;
const load=(s)=>'Loading ['+s+']';
const log=(items,done=true)=>[
  rec(items.length+' plugins to load'),...items.map(rec),...(done?[rec('Chainloader startup complete')]:[])
].join('\n');
const session=(...items)=>readSource(log(items.map(load)));
const find=(r,name)=>r.rows.find(m=>m.name===name);
test('one host, four guests, per-player versions, missing records and skip reasons',()=>{
  const host=session('Alpha 1.0','Beta 1.0');
  const failed=readSource(log(['Could not load [Alpha 1.0] because of missing dependencies: Z',load('Beta 1.0')]));
  const skipped=readSource(log(['Skipping [Alpha 1.0] because of process filters',load('Beta 1.0')]));
  const r=compareParty([host,session('alpha v1.0','Beta 2.0'),failed,session('Beta 1.0','Other 1.0'),skipped]);
  assert.equal(r.format,'mate-party/1');assert.equal(r.partial,false);
  assert.deepEqual(find(r,'Alpha').states,['reference','same','failed','notSeen','skipped']);
  assert.deepEqual(find(r,'Beta').states,['reference','different','same','same','same']);
  assert.deepEqual(find(r,'Other').states,['absent','absent','absent','extra','absent']);
  assert.deepEqual(find(r,'Alpha').events[3],[{version:'1.0',line:2,status:'missing'}]);
  assert.equal(r.attention,3);assert.deepEqual(r.players.map(p=>p.attention),[0,1,1,2,1]);
});
test('switching host changes the reference, not membership, line numbers or source data',()=>{
  const list=[session('A 1.0','B 2.0'),session('A 1.0','B 2.0'),session('B 2.1')];
  const before=structuredClone(list);
  const first=compareParty(list,1),other=compareParty(list,3);
  assert.deepEqual(find(first,'A').states,['reference','same','notSeen']);
  assert.deepEqual(find(other,'A').states,['extra','extra','absent']);
  assert.deepEqual(find(other,'B').states,['different','different','reference']);
  assert.deepEqual(find(first,'B').events,find(other,'B').events);
  assert.deepEqual(before,list);
});
test('no negative inference from truncated, filtered or zero-plugin sessions on either side',()=>{
  const clean=session('A 1.0','B 2.0');
  const partial=readSource(log([load('A 1.0')],false));
  const filtered=readSource(log([load('A 1.0'),load('C:\\Private 1.1')]));
  const zero=session();
  for(const incomplete of [partial,filtered,zero]){
    const r=compareParty([clean,incomplete]);
    assert.equal(r.partial,true);assert.equal(r.attention,0);
    assert.equal(find(r,'B').states[1],'unknown');
    assert.equal(find(compareParty([incomplete,clean]),'B').states[1],'unknown');
  }
  const r=compareParty([clean,readSource(log([load('A 4.0')],false))]);
  assert.equal(r.attention,1);assert.equal(find(r,'A').states[1],'different');
});
test('absent row when another player failed does not count as a missing plugin',()=>{
  const failed=readSource(log(['Could not load [Alpha 1.0] because of missing dependencies: Z']));
  const r=compareParty([failed,session('Alpha 1.2'),session('Beta 2.2')]);
  assert.deepEqual(find(r,'Alpha').states,['failed','seen','absent']);
  assert.deepEqual(find(r,'Beta').states,['absent','absent','extra']);
  const same=compareParty([session('D 1.0'),session('D 1.0','d 3.0')]);
  assert.equal(same.rows[0].status,'duplicate');
});
test('group export is allow-listed and cannot be mistaken for a personal summary',()=>{
  const source=readSource(log([load('A 1.1')])+'\nchat PRIVATE');
  source.filename='C:\\Users\\PRIVATE';
  source.entries[0].note='PRIVATE';source.label='PRIVATE';
  const r=compareParty([source,reviewSummary(source)]);
  const text=JSON.stringify(r);
  assert(!text.includes('PRIVATE'));assert(!text.includes('Users'));
  assert.throws(()=>readSource(text),{code:'format'});
  assert.throws(()=>compareParty([source,{...source,entries:[{...source.entries[0],name:'<b>'}]}]),{code:'format'});
});
test('player limits, invalid host and a full 16-player roster with 1000 plugins',()=>{
  const items=session(...Array.from({length:1000},(_,i)=>'Plugin '+i+' 1.0'));
  assert.throws(()=>compareParty([items]),{code:'players'});
  assert.throws(()=>compareParty(Array(MAX_PLAYERS+1).fill(items)),{code:'players'});
  for(const bad of [0,3,1.5,'1'])assert.throws(()=>compareParty([items,items],bad),{code:'host'});
  const r=compareParty(Array(MAX_PLAYERS).fill(items),MAX_PLAYERS);
  assert.equal(r.rows.length,1000);assert.equal(r.attention,0);
  assert.equal(r.rows[999].states.length,MAX_PLAYERS);
});
test('packaged CLI accepts UTF-8 paths, summaries and one-based host, preserves pair and JSON errors',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'mate 玩家 '));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const cli=resolve('mate.mjs');
  const call=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args],{encoding:'utf8'}));
  const files=[1,2,3].map(i=>join(dir,'PRIVATE '+i+'.log'));
  for(const [i,file] of files.entries())await writeFile(file,log([load('Sample '+(i+1)+'.0')]));
  await writeFile(files[2],JSON.stringify(call('summary',files[2])));
  const r=call('party','--host','2',...files);
  assert.equal(r.host,2);assert.deepEqual(r.rows[0].states,['different','reference','different']);
  assert(!JSON.stringify(r).includes('PRIVATE'));
  assert.equal(call('compare',files[0],files[1]).counts.different,1);
  const bad=spawnSync(process.execPath,[cli,'party','--host','4',...files],{encoding:'utf8'});
  assert.equal(bad.status,1);assert.match(JSON.parse(bad.stderr).error,/host/);
});
