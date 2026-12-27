import test from 'node:test';
import assert from 'node:assert/strict';
import {readSource,parseLog,coverage,compare,reviewSummary} from '../src/core.mjs';

const rec=t=>'[Info   :   BepInEx] '+t;
const begin=n=>rec(n+' plugins to load');
const done='[Message:   BepInEx] Chainloader startup complete';
const log=(...a)=>[begin(a.length),...a.map(v=>rec('Loading ['+v+']')),done].join('\r\n');
test('compares plugin versions and both directions without calling absence proof of missing files',()=>{
 const a=parseLog(log('Movie Player 1.0.0','地图插件 1.1.0','a 1.1.1'));
 const b=parseLog(log('movie player v1.0.0','地图插件 1.2.0','b 2.1.0'));
 const r=compare(a,b);
 assert.equal(r.counts.same,1);assert.equal(r.counts.different,1);assert.equal(r.counts.onlyB,1);
 assert.equal(r.counts.onlyA,1);assert.equal(r.attention,3);
 assert.equal(r.rows[0].name,'地图插件');assert.equal(r.rows[0].first[0].line,3);
 assert.equal(r.partial,false);
});
test('explicit dependency, skip and initialization failures outrank version matches',()=>{
 const a=parseLog([begin(4),rec('Loading [Math Core 1.0.0]'),
  '[Error  : BepInEx] Error loading [Math Core 1.0.0] : untrusted player text',
  '[Warning: BepInEx] Skipping [Math Core 0.9.0] because a newer version exists (Math Core 1.0.0)',
  '[Error  : BepInEx] Could not load [Lamp 1.1] because it has missing dependencies: test',
  '[Warning: BepInEx] Skipping [Server 1.0] because of process filters (server)',done].join('\n'));
 const r=compare(a,parseLog(log('Math Core 1.0.0')));
 assert.equal(r.counts.failed,2);assert.equal(r.counts.skipped,1);
 assert(!JSON.stringify(a).includes('untrusted'));assert.equal(coverage(a).partial,false);
});
test('only last run contributes, truncated and ambiguous entries stay marked',()=>{
 const a=parseLog(log('Old mod 0.1.0')+'\n'+begin(5)+'\n[10:02:01] '+rec('Loading [New mod 1.0]'));
 assert.equal(a.runs,2);assert.equal(coverage(a).partial,true);assert.equal(a.entries.length,1);
 assert.throws(()=>parseLog(log('Old mod 0.1.0')+'\n'+begin(1)),{code:'empty'});
 assert.equal(compare(parseLog(log('a 1.2','A 1.3'))).counts.duplicate,1);
});
test('summary input is allow-listed and does not roundtrip chat, paths or custom keys',()=>{
 const a=readSource(log('OK 1.2.3')+'\n'+rec('Loading [C:\\Users\\Example 1.0]')+'\nChat message hi');
 assert.equal(a.ignored,1);assert.equal(coverage(a).partial,true);
 a.entries[0].secret='private';a.hidden='private';
 const json=JSON.stringify(reviewSummary(a));
 assert(!/private|Example|Chat/.test(json));assert.deepEqual(reviewSummary(a),readSource(json));
 assert.throws(()=>readSource(json.replace('OK','<script>')),{code:'format'});
 assert.throws(()=>readSource('{"entries":[]}'),{code:'format'});
 assert.throws(()=>readSource('bad\u0000encoding'),{code:'encoding'});
 assert.throws(()=>readSource('No mods'),{code:'empty'});
});
test('single file, zero plugins and 1000-entry comparison',()=>{
 const zero=readSource(begin(0)+'\n'+done);
 assert(coverage(zero).empty);
 const n=1000,a=readSource(log(...Array.from({length:n},(_,i)=>'item-'+i+' 1.1.0')));
 assert.equal(compare(a).counts.seen,n);
 assert.equal(compare(zero,a).counts.onlyB,n);
 assert.equal(compare(a,reviewSummary(a)).counts.same,n);
});
