// Optional read-only check. Keep issue text and parsed records in memory only.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {compareParty,parseLog,reviewSummary,coverage} from '../src/core.mjs';

const lines=(await readFile('corpus.csv','utf8')).trim().split(/\r?\n/).slice(1);
for(const game of ['Lethal Company','Valheim']){
  const sessions=[];
  for(const row of lines){
    const [name,url,,attempts,, ,partial,,status]=row.split(',');
    if(name!==game||status!=='ok'||partial!=='0'||Number(attempts)<5)continue;
    assert.match(url,/^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/issues\/\d+$/);
    const raw=JSON.parse(execFileSync('gh',['api','repos'+new URL(url).pathname],{encoding:'utf8',maxBuffer:1024*1024}));
    const source=parseLog(raw.body);
    assert.equal(coverage(source).attempts,Number(attempts),url+' changed since the recorded corpus');
    sessions.push(source);
    if(sessions.length===4)break;
  }
  assert.equal(sessions.length,4);
  const summaries=sessions.map(reviewSummary);
  for(const host of [1,2,3,4]){
    const fromLogs=compareParty(sessions,host);
    assert.deepEqual(fromLogs,compareParty(summaries,host));
    for(const p of fromLogs.players){
      const count=fromLogs.rows.reduce((sum,r)=>sum+(r.events[p.player]?.length||0),0);
      assert.equal(count,sessions[p.player-1].entries.length);
    }
  }
  console.log(game, '4 public records, 4 host selections, all events retained,',compareParty(sessions).rows.length,'unique plugin names');
}
