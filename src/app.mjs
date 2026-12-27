import {readSource,parseLog,compare,reviewSummary,coverage,MAX_BYTES,MAX_PLAYERS,compareParty,partyChecks} from './core.mjs';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const sides=[null,null];
let en=!navigator.language.startsWith('zh'),slot=0,example=false,filter='focus',show=70,details,sharing=-1,loading=false;
let party=false,host=1,member=0;
const t=(zh,eng)=>en?eng:zh;
const plural=(n,s)=>n+' '+s+(n===1?'':'s');
const statusText={
  failed:['加载异常','Load issue'],different:['版本不同','Different versions'],duplicate:['出现多个版本','Multiple versions'],
  skipped:['有跳过记录','Skipped'],onlyA:['只在我这里看到','Only in mine'],onlyB:['只在对方看到','Only in theirs'],
  same:['版本一致','Version matches'],seen:['已记录','Recorded'],attempt:['尝试加载','Load attempted'],
  missing:['缺少依赖','Missing dependency'],dependency:['前置未加载','Dependency did not load'],
  version:['已有其他版本','Another version detected'],filter:['进程不匹配','Process filter'],
  conflict:['声明不兼容','Declared incompatibility'],skip:['被跳过','Skipped'],
  notSeen:['未见记录','Not seen'],extra:['房主未见记录','Not seen on host'],
  reference:['房主记录','Host record'],absent:['未见记录','Not seen'],unknown:['记录不足','Inconclusive']
};
const reasons={
  failed:['先查对应行的错误与缺失依赖。','Check the indicated error and dependencies.'],
  different:['核对双方使用的配置和版本。','Compare profile and package versions.'],
  duplicate:['检查是否启用了多个副本。','Check for duplicate copies.'],
  skipped:['查看跳过原因，可能只需一个版本。','Read the skip reason. A single version may be intentional.'],
  onlyA:['核对是否仅客户端需要。','Check if this is client-only.'],
  onlyB:['先确认该模组是否需要双方安装。','Check whether both players need it.']
};
const errors={
  size:['单个文件不能超过 32 MiB。请选本次启动的日志。','Select a single launch log under 32 MiB.'],
  empty:['没有找到本次启动的模组记录。请选择 BepInEx 目录下的 LogOutput.log。','No plugin records in the latest run. Choose BepInEx/LogOutput.log.'],
  encoding:['请使用 UTF-8 文本日志。','Choose a UTF-8 text log.'],
  count:['记录超过 10,000 条，请只保留本次启动日志。','Over 10,000 records. Select a single session.'],
  format:['清单格式不正确。请让朋友重新导出 MATE 清单。','Invalid summary. Ask your friend to export it again.'],
  files:['每组最多 16 份记录。可先移除几份，再添加玩家。','Up to 16 sessions per group. Remove a player before adding more.'],
  replace:['重新选择时请只选一份文件。多人对照请用「添加玩家」。','Select one replacement file. Use Add players to bring in more.'],
  read:['未能读取文件。请重新选择日志或清单。','Unable to read this file. Choose a log or summary.']
};
const label=k=>t(...statusText[k]);
function button(type,text,css='',index=0){
  return `<button class="${css}" data-action="${type}" data-index="${index}" ${loading?'disabled':''}>${esc(text)}</button>`;
}
const identity=i=>i?t('朋友的记录','Friend’s session'):t('我的记录','My session');
const person=i=>`<svg aria-hidden="true" viewBox="0 0 36 36">
<rect x="0" y="0" width="36" height="36" rx="11" fill="${i?'var(--green)':'var(--tint)'}"/>
<path fill="${i?'var(--second)':'var(--primary)'}" d="M11 8h14v3h3v15h-4v3H12v-3H8V11h3Z"/>
<path fill="var(--paper)" d="M12 14h4v5h-4zm8 0h4v5h-4zm-5 9h6v2h-6z"/>
</svg>`;
function filePanel(item,i){
  const info=item?.info,c=info&&coverage(info);
  const hint=i?t('选择清单或游戏日志。可以一次选择多位朋友的记录。','Choose shared summaries or logs from one or more friends.'):
    t('选择本次启动的 LogOutput.log，或拖到这里。','Choose LogOutput.log from this launch, or drop it here.');
  return `<section class="slot ${i?'b':'a'} ${item?'loaded':''}" data-drop="${i}">
  <div class="pairtop"><div>${person(i)}<h2>${identity(i)}</h2></div>${item?button('clear',t('移除','Clear'),'clear',i):''}</div>
  ${item?`<span class="filename" title="${esc(item.name)}">${esc(item.name)}</span>
   <p>${t(`${c.attempts} 条加载记录 · ${c.alerts} 条警告或错误`,`${plural(c.attempts,'load attempt')} · ${plural(c.alerts,'alert')}`)}</p>
   ${info.runs>1?'<p>'+t('检测到多次启动，仅分析最后一次。','Showing the last of multiple sessions.')+'</p>':''}
   ${c.empty?'<p>'+t('本次启动声明 0 个插件，请确认以模组模式启动。','Zero plugins declared. Check your modded launch option.')+'</p>':''}
   ${info.ignored?'<p>'+t('有 '+info.ignored+' 条记录未通过格式检查。',info.ignored+' records filtered.')+'</p>':''}`:`<p>${hint}</p>`}
  <div class="tools">${button('choose',item?t('重新选择','Replace'):i?t('选择清单或日志','Choose file'):t('选择我的日志','Choose my log'),item?'outline':'primary',i)}
  ${item&&!example?button('share',t('分享清单','Share summary'),'',i):''}</div>
  </section>`;
}
function language(){
  document.documentElement.lang=en?'en':'zh-CN';
  document.title=t('模搭 MATE · 联机模组对照','MATE · Compare modded sessions');
  $('title').textContent=t('联机前，对一下模组','Compare mods before joining');
  $('intro').textContent=t('先检查自己的启动日志，也可以一次选好全队的记录，按房主对照。','Check a single launch or select the group’s logs to compare everyone with the host.');
  $('help').textContent=t('日志在哪？','Find logs');
  $('lang').textContent=t('EN','中文');
  $('search').setAttribute('aria-label',t('查找模组','Find a plugin'));
  $('search').placeholder=t('查找模组','Find a plugin');
  $('guide').innerHTML=`<h2>${t('找到最新的启动日志','Find the latest launch log')}</h2><ol>
    <li>${t('用有问题的模组配置启动一次游戏，等主菜单出现或游戏退出。','Launch the affected mod profile. Wait for the main menu or for the game to exit.')}</li>
    <li>${t('使用 r2modman 或 Thunderstore 时，在设置里打开当前配置的目录。手动安装时，打开游戏目录。','In r2modman or Thunderstore, open the current profile directory from settings. For a manual install, open the game folder.')}</li>
    <li>${t('打开','Choose')} <code>BepInEx / LogOutput.log</code>${t('。如果没有日志，检查是否选择了正确的模组配置并启用了文件日志。',' from the matching profile. If it is missing, check that file logging is enabled.')}</li></ol>
    <p>${t('各自在本机分析日志，选择「分享清单」预览后再发给朋友。也可以用自己上一次正常运行的清单作为对照。','Analyze locally and preview Share summary before sending it. You can also compare against your own previous working session.')}</p>`;
  $('privacy').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg><span>${t('离线处理 · 原始日志留在本机。支持 BepInEx 文本日志及 MATE 清单。','Offline · Raw logs stay on this device. Accepts BepInEx text logs and MATE summaries.')}</span>`;
  draw();
}
function draw(reset=false){
  if(reset){sharing=-1;member=0;filter='focus';show=70;$('search').value=''}
  $('pairs').hidden=party;
  $('pairs').innerHTML=party?'':sides.map(filePanel).join('');
  $('room').hidden=!sides.every(Boolean);
  $('room').innerHTML='';
  $('rows').classList.toggle('team',party);
  $('example').textContent=example?t('退出示例','Exit example'):sides.some(Boolean)?t('全部清空','Clear all'):t('试用示例','Try example');
  $('example').disabled=loading;
  $('results').hidden=!sides.some(Boolean);
  if($('results').hidden){preview();return}
  if(party){drawParty(reset);preview();return}
  if(sides.every(Boolean)){
    $('room').innerHTML=`<div class="join">${button('party',t('按房主对照','Compare with host'))}${button('choose',t('＋ 添加玩家','＋ Add players'),'outline',-1)}</div>`;
  }
  preview();
  details=compare(sides[0]?.info,sides[1]?.info);
  const n=details.attention;
  if(reset&&!n)filter='all';
  const headline=n?t('先核对这 '+n+' 项',plural(n,'item')+' to check'):
    details.partial?t('记录不完整，请先检查日志','Check the incomplete records first'):
    details.both?t('暂未发现版本差异','No visible version differences'):t('暂未发现明确的加载异常','No explicit load issues detected');
  $('resulthead').innerHTML=`<h2>${example?t('示例 · ','Example · '):''}${headline}</h2>
  ${details.partial?`<div class="banner">${t('部分记录缺少开始、结束或对应条目。只在一侧看到的模组不能直接判定为漏装。','Some records have missing markers or entries. A one-sided record does not prove a missing installation.')}</div>`:''}
  <p>${t('日志能证明加载尝试。即使名称和版本相同，文件内容、配置和实际运行结果也可能不同。','Logs show attempts. Matching names and versions can still hide different files, settings or runtime behavior.')}</p>`;
  $('views').innerHTML=button('filter',t('待核对 ','Check ')+n,'',0)+button('filter',t('全部 ','All ')+details.rows.length,'',1);
  render();
}
function render(){
  if(party){renderParty();return}
  const term=$('search').value.trim().toLowerCase();
  const rows=details.rows.filter(r=>(filter==='all'||!['same','seen'].includes(r.status))&&r.name.toLowerCase().includes(term));
  for(const b of $('views').children)b.setAttribute('aria-pressed',String((+b.dataset.index===0)===(filter==='focus')));
  function entry(entries,i){
    const blank=sides[i]?t('未看到记录','Not seen'):t('未选择','No file');
    return `<div><span class="side">${identity(i)}</span>${entries.map(x=>`<span>${esc(x.version)}</span><small>${label(x.status)} · ${t('第 '+x.line+' 行','Line '+x.line)}</small>`).join('')||blank}</div>`;
  }
  $('rows').innerHTML=rows.length?`<div class="row header"><span>${t('模组','Plugin')}</span><span>${identity(0)}</span><span>${identity(1)}</span><span>${t('核对建议','What to check')}</span></div>`+
    rows.slice(0,show).map(x=>`<div class="row"><strong>${esc(x.name)}</strong>${entry(x.first,0)}${entry(x.second,1)}<div class="verdict ${x.status}">${label(x.status)}${reasons[x.status]?'<small>'+t(...reasons[x.status])+'</small>':''}</div></div>`).join('')+
    (rows.length>show?`<button id="more" data-action="more">${t('显示更多','Show more')} (${rows.length-show})</button>`:''):
    `<div class="empty">${term?t('未找到这个模组。','No matching plugin.'):t('没有更多记录。','No further records.')}</div>`;
}

// Player labels stay local. Player numbers also identify the rows in a report.
function playerName(number){
  const alias=sides[number-1].alias;
  return t('玩家 '+number,'Player '+number)+(alias?' · '+alias:'');
}
function playerOption(p,select,showFile){
  const title=showFile?sides[p.player-1].name:t(p.attention+' 项',p.attention+' to check');
  return `<option value="${p.player}" ${p.player===select?'selected':''}>${esc(playerName(p.player))} · ${esc(title)}</option>`;
}
function playerLine(p,index){
  const item=sides[index],id=index+1;
  const info=[t(p.attempts+' 条加载记录',plural(p.attempts,'attempt'))];
  if(item.info.runs>1)info.push(t('仅最后一次启动','Last launch only'));
  if(p.empty)info.push(t('声明零插件','Zero declared'));
  else if(p.partial)info.push(t('记录不完整','Incomplete'));
  return `<div class="roster-line" data-drop="${index}">
    <label>${t('玩家 ','Player ')}${id}
      <input maxlength="18" data-alias="${index}" value="${esc(item.alias)}" placeholder="${t('本机备注','Local label')}">
    </label>
    <div class="member-file"><strong>${esc(item.name)}</strong><small>${info.join(' · ')}</small></div>
    <div class="actions">${button('choose',t('替换','Replace'),'',index)}${example?'':button('share',t('分享清单','Share summary'),'',index)}${button('clear',t('移除','Remove'),'clear',index)}</div>
  </div>`;
}
function drawParty(reset){
  details=compareParty(sides.map(x=>x.info),host);
  if(reset&&!details.attention)filter='all';
  const {players,attention}=details;
  const n=players.length;
  $('room').innerHTML=`<section class="party">
    <div class="party-heading">
      <label>${t('房主','Host')}<select id="host">${players.map(p=>playerOption(p,host,true)).join('')}</select></label>
      <div class="actions">${n<MAX_PLAYERS?button('choose',t('＋ 添加玩家','＋ Add players'),'outline',-1):''}
        ${button('report',t('导出报告','Export report'),'primary')}</div>
    </div>
    <details id="roster"><summary>${t(n+' 名玩家 · 查看文件、备注或移除',n+' players · View files, label or remove')}</summary>
      ${players.map(playerLine).join('')}
      ${n===2?button('pair',t('返回双人对照','Back to pair view')):''}
    </details>
  </section>`;
  const incomplete=players.filter(p=>p.partial||p.empty);
  const warning=incomplete.length?`<div class="banner"><span id="incomplete"></span>${t(' 的日志不完整或声明零插件。请确认已用模组模式启动，并重新选择完整日志。这些记录无法证明某个模组未安装。',incomplete.length===1?' has an incomplete log or zero declared plugins.':' have incomplete logs or zero declared plugins.')}${t('',' Check the modded launch and select complete logs. Absence here is inconclusive.')}</div>`:'';
  const headline=attention?t('先核对这 '+attention+' 个模组',plural(attention,'plugin')+' to check'):
    details.partial?t('请先补齐记录','Complete the logs first'):t('暂未发现版本差异','No visible version differences');
  $('resulthead').innerHTML=`<h2>${example?t('示例 · ','Example · '):''}${headline}</h2>${warning}
    <p>${t('按房主的加载记录对照。未见记录可能是客户端专用模组，版本相同也不能证明加载成功。','Compared with the host’s load attempts. Some mods are client-only. Matching versions do not guarantee a successful load.')}</p>`;
  $('views').innerHTML=`<select id="member" aria-label="${t('按玩家筛选','Filter by player')}"><option value="0">${t('全部玩家','All players')}</option>${players.map(p=>playerOption(p,member,false)).join('')}</select>`+
    button('filter','','',0)+button('filter','','',1);
  renderParty();
}
function partyCell(row,id,state){
  const events=row.events[id]||[];
  const versionsAndLines=events.map(e=>esc(e.version)+' · '+t('第 '+e.line+' 行','Line '+e.line)+(e.status==='attempt'?'':' · '+label(e.status))).join('<br>');
  const desc=events.length?versionsAndLines:label(state);
  return `<div class="cell"><strong>${esc(playerName(id))}</strong>
    ${events.length&&partyChecks.includes(state)?`<span class="${state}">${label(state)}</span>`:''}
    <small>${desc}</small></div>`;
}
function partyRow(row){
  const visible=[],rest=[];
  for(const [index,state] of row.states.entries()){
    const id=index+1;
    if(id===host||(member&&member!==host&&member!==id))continue;
    const cell=partyCell(row,id,state);
    if(partyChecks.includes(state)||member===id||state==='unknown'||row.status==='unknown')visible.push(cell);
    else rest.push(cell);
  }
  const more=rest.length?`<details class="others"><summary>${t('查看其余 '+rest.length+' 人','View '+plural(rest.length,'other'))}</summary>${rest.join('')}</details>`:'';
  const status=member&&member!==host?row.states[member-1]:row.status;
  return `<div class="row party-row">
    <div><strong>${esc(row.name)}</strong><small class="verdict ${status}">${label(status)}</small></div>
    <div><span class="side">${t('房主','Host')}</span>${partyCell(row,host,row.states[host-1])}</div>
    <div><span class="side">${t('其他玩家','Other players')}</span>${visible.join('')}${more}</div>
  </div>`;
}
function renderParty(){
  if($('incomplete'))$('incomplete').textContent=details.players.filter(p=>p.partial||p.empty).map(p=>playerName(p.player)).join(t('、',', '));
  const term=$('search').value.trim().toLowerCase();
  const flagged=row=>partyChecks.includes(member?row.states[member-1]:row.status);
  const n=member?details.players[member-1].attention:details.attention;
  const rows=details.rows.filter(r=>(filter==='all'||flagged(r))&&r.name.toLowerCase().includes(term));
  const filters=$('views').querySelectorAll('button');
  filters[0].textContent=t('待核对 ','Check ')+n;
  filters[1].textContent=t('全部 ','All ')+details.rows.length;
  filters.forEach((b,i)=>b.setAttribute('aria-pressed',String((i===0)===(filter==='focus'))));
  $('rows').innerHTML=rows.length?`<div class="row party-row header">
      <span>${t('模组','Plugin')}</span><span>${t('房主','Host')}</span><span>${t('其他玩家','Other players')}</span>
    </div>`+rows.slice(0,show).map(partyRow).join('')+
    (rows.length>show?`<button id="more" data-action="more">${t('显示更多','Show more')} (${rows.length-show})</button>`:''):
    `<div class="empty">${term?t('未找到这个模组。','No matching plugin.'):t('当前筛选下没有记录。','No records match this filter.')}</div>`;
}
function preview(){
  const report=sharing==='party';
  const item=sides[sharing];
  $('preview').hidden=!item&&!report;
  if(!item&&!report){$('preview').innerHTML='';return}
  const info=report?details:reviewSummary(item.info);
  const title=report?t('全队报告','Group report'):party?playerName(sharing+1):identity(sharing);
  $('preview').innerHTML=`<div class="finish"><h2>${t('分享前核对','Review before sharing')} · ${esc(title)}</h2>
    <div class="actions">${button('cancel',t('取消','Cancel'))}${button('save',report?t('下载报告','Download report'):t('下载清单','Download summary'),'primary')}</div></div>
    <p>${report?t('下方包含全队所有记录，不受当前筛选影响。玩家只用编号表示。请与队友确认后再分享，报告不能作为个人清单导入。','Includes all players and plugins, regardless of filters. Only player numbers are exported. Ask the group before sharing. This report cannot be used as an individual summary.'):t('下面是将导出的全部内容。请核对插件名称。文件不含原始日志、聊天内容或本机路径。','This is the entire export. Check plugin names before sharing. No raw log, chat or local paths are included.')}</p>
    <pre tabindex="0"></pre>`;
  $('preview').querySelector('pre').textContent=JSON.stringify(info,null,2);
}
function demo(){
  const sample=i=>[
    '[Message: BepInEx] 4 plugins to load',
    '[Info : BepInEx] Loading [Lantern '+(i===1?'1.4.0':'1.5.0')+']',
    '[Info : BepInEx] Loading [Map Markers 2.0.1]',
    i===2?'[Error : BepInEx] Could not load [Harbor 1.1.2] because it has missing dependencies: Bridge':
      '[Info : BepInEx] Loading [Harbor 1.1.2]',
    i===3?'[Info : BepInEx] Loading [Window UI 3.0.1]':'[Info : BepInEx] Loading [Bridge 1.0.1]',
    '[Message: BepInEx] Chainloader startup complete'
  ].join('\n');
  for(const i of [0,1,2,3])sides[i]={name:i?'Team-'+(i+1)+'.mate.json':'LogOutput.log',info:parseLog(sample(i))};
  example=true;host=1;party=true;draw(true);
}
function message(text){
  $('message').textContent=text;$('message').className=text?'banner':'';
}
async function load(files,index){
  if(!files.length||loading)return;
  const next=example?[null,null]:sides.slice();
  const replace=!!next[index];
  if(replace&&files.length>1){message(t(...errors.replace));return}
  if(next.filter(Boolean).length+files.length-Number(replace)>MAX_PLAYERS){message(t(...errors.files));return}
  loading=true;message(t('正在本机读取…','Reading locally…'));
  $('example').disabled=true;
  $('room').inert=true;
  const incoming=[];
  try{
    for(const file of files){
      if(file.size>MAX_BYTES)throw {code:'size'};
      let text;
      const data=await file.arrayBuffer();
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{throw {code:'encoding'}}
      incoming.push({name:file.name,info:readSource(text)});
    }
    if(example){host=1;party=false;index=0}
    if(files.length===1&&index>=0){
      next[index]={...incoming[0],alias:next[index]?.alias};
      sides.splice(0,sides.length,...next);
    }else{
      const merged=index===0?[...incoming,...next.filter(Boolean)]:[...next.filter(Boolean),...incoming];
      sides.splice(0,sides.length,...merged);
    }
    if(sides.length>2)party=true;
    example=false;message('');
  }catch(e){
    message((files.length>1?t('第 '+(incoming.length+1)+' 份文件 · ','File '+(incoming.length+1)+' · '):'')+t(...(errors[e.code]||errors.read)));
    return;
  }finally{loading=false;$('example').disabled=false;$('room').inert=false}
  draw(true);
}
$('picker').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';load(files,slot)};
$('help').onclick=()=>{$('guide').hidden=!$('guide').hidden;$('help').setAttribute('aria-expanded',String(!$('guide').hidden))};
$('lang').onclick=()=>{en=!en;language()};
$('example').onclick=()=>{
  if(loading)return;
  message('');
  if(sides.some(Boolean)){sides.splice(0,sides.length,null,null);example=false;host=1;party=false;draw(true)}
  else demo();
};
$('search').oninput=()=>{show=70;render()};
$('room').onchange=e=>{
  if(e.target.id==='host'&&!loading){
    host=Number(e.target.value);draw(true);$('host').focus({preventScroll:true});
  }
};
$('room').oninput=e=>{
  if(!e.target.matches('[data-alias]')||loading)return;
  const index=Number(e.target.dataset.alias);
  sides[index].alias=e.target.value.trim();
  $('host').innerHTML=details.players.map(p=>playerOption(p,host,true)).join('');
  $('member').innerHTML=`<option value="0">${t('全部玩家','All players')}</option>`+
    details.players.map(p=>playerOption(p,member,false)).join('');
  renderParty();
};
$('views').onchange=e=>{
  if(e.target.id==='member'){
    member=Number(e.target.value);show=70;renderParty();
  }
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&sharing!==-1){sharing=-1;preview()}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b||loading)return;
  const i=+b.dataset.index;
  switch(b.dataset.action){
    case 'choose':
      slot=i;$('picker').multiple=example||!sides[i];$('picker').click();return;
    case 'party':party=true;host=1;draw(true);return;
    case 'pair':party=false;host=1;draw(true);return;
    case 'clear':{
      message('');
      if(party&&sides.length>2){
        sides.splice(i,1);
        if(host===i+1){
          host=1;message(t('原房主已移除，暂用第一份记录。请确认房主。','Host removed. The first player is selected. Check the host.'));
        }else if(host>i+1)host--;
      }else{
        sides[i]=null;party=false;host=1;
      }
      if(!sides.some(Boolean))example=false;
      draw(true);
      if(party)$('roster').open=true;
      return;
    }
    case 'filter':filter=i?'all':'focus';show=70;render();return;
    case 'more':show+=70;render();return;
    case 'share':sharing=i;preview();$('preview').querySelector('pre').focus();return;
    case 'report':sharing='party';preview();$('preview').querySelector('pre').focus();return;
    case 'cancel':sharing=-1;preview();return;
    case 'save':{
      const data=$('preview').querySelector('pre').textContent;
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
      a.download=sharing==='party'?'MATE-party.json':'MATE-'+(party?'player-'+(sharing+1):sharing?'friend':'mine')+'.mate.json';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return;
    }
  }
});
for(const type of ['dragover','dragleave','drop'])document.addEventListener(type,e=>{
  e.preventDefault();
  const entry=e.target.closest('[data-drop]')||(party?$('room'):null);if(!entry)return;
  entry.classList.toggle('over',type==='dragover');
  if(type==='drop')load(e.dataTransfer.files,Number(entry.dataset.drop??-1));
});
language();
