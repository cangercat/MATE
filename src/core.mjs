// Process BepInEx event records only. No source text is retained in the summary.
export const MAX_BYTES=32*1024*1024;
export const MAX_PLAYERS=16;
const names=/^[\p{L}\p{N}\p{M} _.'’\-+!(),&：#~·]{1,128}$/u;
const numbers=/^v?\d+(?:\.\d+){1,5}(?:[.+-][a-zA-Z0-9._+-]{1,40})?$/i;
const safeName=s=>typeof s==='string'&&names.test(s)&&!/(?:password|secret|access[_-]?token|bearer\s|github_pat_|gh[pousr]_|(?:\d+\.){3}\d+|\d{10})/i.test(s);
const statuses=['attempt','missing','failed','version','filter','dependency','conflict','skip'];
const key=s=>s.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
function fail(code){throw Object.assign(new Error(code),{code})}
function reason(action,tail){
  if(/^Loading$/i.test(action))return 'attempt';
  if(/missing dependenc/i.test(tail))return 'missing';
  if(/incompatib/i.test(tail))return 'conflict';
  if(/newer version|already (?:been )?loaded/i.test(tail))return 'version';
  if(/process filter/i.test(tail))return 'filter';
  if(/dependency that was not loaded/i.test(tail))return 'dependency';
  return /^Skipping$/i.test(action)?'skip':'failed';
}
function snapshot(){
  return {format:'mate/1',declared:null,ended:false,ignored:0,entries:[]};
}
export function parseLog(source){
  if(typeof source!=='string'||source.length>MAX_BYTES)fail('size');
  if(source.includes('\0'))fail('encoding');
  let out=snapshot(),line=0,runs=1;
  const record=/^\s*(?:>\s*)?(?:\[[^\]\r\n]{1,60}\]\s*){0,3}\[\s*(Info|Message|Warning|Error|Fatal|Debug)\s*:\s*BepInEx\s*\]\s*(.*)$/i;
  // Input can be a concatenated log. Reset before the next session rather than mixing runs.
  for(const token of source.matchAll(/[^\r\n]*(?:\r\n|\n|\r|$)/g)){
    line++;
    const raw=token[0].trimEnd();
    if(raw.length>16384||!/BepInEx/i.test(raw))continue;
    const match=record.exec(raw);if(!match)continue;
    const message=match[2];
    const count=message.match(/^(\d{1,6}) plugins? to load\b/i);
    if(count||/^BepInEx \d+\.|^Chainloader ready\b/i.test(message)){
      if(out.declared!==null||out.entries.length||out.ended){
        out=snapshot();runs++;
      }
      if(count)out.declared=Number(count[1]);
      continue;
    }
    if(/^Chainloader startup complete\b/i.test(message)){out.ended=true;continue}
    const event=message.match(/^(Loading|Skipping|Could not load|Error loading)\s+\[([^\]]{1,360})\](.*)/i);
    if(!event)continue;
    const meta=event[2].trim().match(/^(.+?)\s+(v?\d+\.\S+)$/i);
    const name=meta?.[1].trim().replace(/\s+/g,' ');
    if(!meta||!safeName(name)||!numbers.test(meta[2])){out.ignored++;continue}
    if(out.entries.length>=10000)fail('count');
    const status=reason(event[1],event[3]);
    out.entries.push({name,version:meta[2],status,line});
  }
  if(!out.entries.length&&out.declared!==0)fail('empty');
  return {...out,runs};
}
export function reviewSummary(input){
  if(!input||input.format!=='mate/1'||!Array.isArray(input.entries)||input.entries.length>10000)fail('format');
  const validCount=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_BYTES;
  if(!(input.declared===null||validCount(input.declared))||!validCount(input.ignored)||typeof input.ended!=='boolean')fail('format');
  const entries=input.entries.map(item=>{
    if(!item||!safeName(item.name)||!item.name.trim()||typeof item.version!=='string'||!numbers.test(item.version)||
       !statuses.includes(item.status)||!validCount(item.line)||item.line<1)fail('format');
    return {name:item.name.trim(),version:item.version,status:item.status,line:item.line};
  });
  if(!entries.length&&input.declared!==0)fail('empty');
  return {format:'mate/1',declared:input.declared,ended:input.ended,ignored:input.ignored,entries};
}
export function readSource(text){
  if(typeof text!=='string'||text.length>MAX_BYTES)fail('size');
  if(text.trimStart().startsWith('{')){
    let raw;try{raw=JSON.parse(text)}catch{fail('format')}
    return reviewSummary(raw);
  }
  return parseLog(text);
}
export function coverage(info){
  const attempts=info.entries.filter(x=>x.status==='attempt').length;
  const skipped=info.entries.filter(x=>['version','filter','skip','missing','dependency','conflict'].includes(x.status)).length;
  return {attempts,alerts:info.entries.length-attempts,partial:info.ignored>0||!info.ended||
    info.declared===null||attempts+skipped!==info.declared,empty:info.declared===0};
}
function index(list){
  const map=new Map();
  for(const row of list?.entries||[]){
    const id=key(row.name);
    if(!map.has(id))map.set(id,[]);
    map.get(id).push(row);
  }
  return map;
}
const priority=['failed','different','duplicate','skipped','onlyA','onlyB','same','seen'];
function versions(list){return [...new Set(list.filter(x=>x.status==='attempt').map(x=>x.version.replace(/^v/i,'')))].sort()}
export function compare(a,b){
  const left=index(a),right=index(b),both=!!a&&!!b;
  const ids=new Set([...left.keys(),...right.keys()]);
  const rows=[];
  for(const id of ids){
    const first=left.get(id)||[],second=right.get(id)||[],all=[...first,...second];
    const x=versions(first),y=versions(second);
    const status=all.some(i=>['failed','missing','dependency','conflict'].includes(i.status))?'failed':
      x.length>1||y.length>1?'duplicate':
      x.length&&y.length&&x[0]!==y[0]?'different':
      all.some(i=>i.status!=='attempt')?'skipped':
      !both?'seen':!x.length?'onlyB':!y.length?'onlyA':'same';
    rows.push({name:all[0].name,status,first,second});
  }
  rows.sort((a,b)=>priority.indexOf(a.status)-priority.indexOf(b.status)||a.name.localeCompare(b.name));
  const counts=Object.fromEntries(priority.map(s=>[s,0]));
  for(const r of rows)counts[r.status]++;
  return {format:'mate-comparison/1',both,counts,rows,
    attention:rows.length-counts.seen-counts.same,partial:[a,b].filter(Boolean).some(x=>coverage(x).partial)};
}

// Player numbers are the one-based input order. Keep raw log text, filenames
// and local nicknames out of this document even when a caller supplies extras.
export const partyChecks=['failed','different','duplicate','skipped','notSeen','extra'];
const partyOrder=[...partyChecks,'unknown','same'];
function localState(events){
  if(!events?.length)return null;
  if(events.some(e=>['failed','missing','dependency','conflict'].includes(e.status)))return 'failed';
  if(versions(events).length>1)return 'duplicate';
  if(events.some(e=>e.status!=='attempt'))return 'skipped';
  return 'seen';
}
export function compareParty(sources,host=1){
  if(!Array.isArray(sources)||sources.length<2||sources.length>MAX_PLAYERS)fail('players');
  if(!Number.isInteger(host)||host<1||host>sources.length)fail('host');
  const byMod=new Map();
  const players=sources.map((source,i)=>{
    const info=reviewSummary(source), player=i+1;
    for(const {name,version,status,line} of info.entries){
      const id=key(name);
      if(!byMod.has(id))byMod.set(id,{name,events:{}});
      const row=byMod.get(id);
      (row.events[player]??=[]).push({version,status,line});
    }
    return {player,...coverage(info),attention:0};
  });
  const uncertain=p=>p.partial||p.empty;
  const rows=Array.from(byMod.values());
  let attention=0;
  for(const row of rows){
    const base=row.events[host], ref=localState(base);
    const baseVersion=ref==='seen'?versions(base)[0]:null;
    row.states=players.map(p=>{
      const events=row.events[p.player];
      const here=p.player===host?ref:localState(events);
      // An explicit load failure/skip is about this player. Do not turn it
      // into a missing plugin warning for every other person in the room.
      if(here&&here!=='seen')return here;
      if(p.player===host)return here?'reference':uncertain(p)?'unknown':'absent';
      if(!here)return ref==='seen'?(uncertain(p)?'unknown':'notSeen'):'absent';
      if(!ref)return uncertain(players[host-1])?'unknown':'extra';
      if(!baseVersion)return 'seen';
      return versions(events)[0]===baseVersion?'same':'different';
    });
    row.states.forEach((state,i)=>{if(partyChecks.includes(state))players[i].attention++});
    row.status=partyOrder.find(s=>row.states.includes(s))||'unknown';
    if(partyChecks.includes(row.status))attention++;
  }
  rows.sort((a,b)=>partyOrder.indexOf(a.status)-partyOrder.indexOf(b.status)||a.name.localeCompare(b.name));
  return {format:'mate-party/1',host,players,partial:players.some(uncertain),attention,rows};
}
