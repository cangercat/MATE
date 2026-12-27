#!/usr/bin/env node
import {stat,readFile} from 'node:fs/promises';
import {readSource,compare,compareParty,MAX_PLAYERS,MAX_BYTES,reviewSummary} from './src/core.mjs';
const [command,...paths]=process.argv.slice(2);
async function open(file){
  const s=await stat(file);
  if(!s.isFile()||s.size>MAX_BYTES)throw Error('Expected a UTF-8 log or MATE summary of at most 32 MiB');
  return readSource(new TextDecoder('utf-8',{fatal:true}).decode(await readFile(file)));
}
try{
  let data;
  if(command==='summary'&&paths.length===1)data=reviewSummary(await open(paths[0]));
  else if(command==='compare'&&paths.length===2)data=compare(await open(paths[0]),await open(paths[1]));
  else if(command==='party'){
    let host=1;
    if(paths[0]==='--host'){
      paths.shift();
      const number=paths.shift();
      if(!/^[1-9]\d*$/.test(number))throw Error('Choose the host by file number, starting at 1.');
      host=Number(number);
    }
    if(paths.length<2||paths.length>MAX_PLAYERS||host>paths.length)throw Error('Supply 2–'+MAX_PLAYERS+' files and a valid host number.');
    const sessions=[];
    for(const path of paths)sessions.push(await open(path));
    data=compareParty(sessions,host);
  }
  else throw Error('node mate.mjs summary <LogOutput.log> | compare <mine> <friend> | party [--host N] <first> <second> [more...]');
  console.log(JSON.stringify(data,null,2));
}catch(e){console.error(JSON.stringify({error:e.code||e.message}));process.exitCode=1}
