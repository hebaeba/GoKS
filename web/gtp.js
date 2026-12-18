/* KataGo GTP transport adapter. UI result format remains independent of the wire protocol. */
'use strict';
(function(root){
const vertex=(x,y,n)=>'ABCDEFGHJKLMNOPQRSTUVWXYZ'[x]+(n-y);
function parseInfo(line,pvLength=30){
 const t=line.trim().split(/\s+/),moves=[];let current=null,rootInfo=null;
 const arrays=new Set(['pv','pvVisits','pvEdgeVisits','movesOwnership','movesOwnershipStdev']);
 const field=/^[A-Za-z][A-Za-z0-9]*$/;
 for(let i=0;i<t.length;){const key=t[i++];
  if(key==='info'){current={};moves.push(current);continue;}
  if(key==='rootInfo'){current=rootInfo={};continue;}
  if(key==='ownership'||key==='ownershipStdev')break;
  if(!current)continue;
  if(arrays.has(key)){const values=[];while(i<t.length&&(key==='pv'?/^(?:[A-Z]\d+|pass|resign)$/i.test(t[i]):!field.test(t[i])))values.push(t[i++]);if(key==='pv')current.pv=values.slice(0,pvLength);continue;}
  const value=t[i++];if(value===undefined)break;current[key]=['move','isSymmetryOf'].includes(key)?value:Number(value);
 }
 // KataGo 1.2 predates rootInfo; scoreMean is its score estimate.
 for(const m of moves)if(!Number.isFinite(m.scoreLead)&&Number.isFinite(m.scoreMean))m.scoreLead=m.scoreMean;
 // Validate each live candidate before using it to estimate a legacy root.
 const validEvaluation=m=>Number.isFinite(m.winrate)&&m.winrate>=0&&m.winrate<=1
  &&Number.isFinite(m.scoreLead)&&Number.isFinite(m.visits)&&m.visits>=0;
 const moveInfos=moves.filter(m=>m.move&&validEvaluation(m))
  .sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
 if(!rootInfo&&moveInfos.length){
  const best=moveInfos[0];
  rootInfo={winrate:best.winrate,scoreLead:best.scoreLead,
   visits:moveInfos.reduce((total,m)=>total+m.visits,0),legacyEstimate:true};
 }
 if(!rootInfo||!validEvaluation(rootInfo))return null;
 return {rootInfo,moveInfos};
}
// KataGo v1.2 predates set_position. For legal setup diagrams, reconstruct
// the exact stones with basic GTP play commands. This does not reconstruct
// the actual game history, ko bans, or earlier captures; modern KataGo still
// uses set_position to avoid this synthetic history.
function replayLegacySetup(stones,n){
 const cols='ABCDEFGHJKLMNOPQRSTUVWXYZ',board=Array(n*n).fill('');
 if(!Array.isArray(stones)||stones.length>board.length)throw Error('配置石の数が不正です。');
 for(const item of stones){
  if(!Array.isArray(item)||item.length!==2||!['B','W'].includes(item[0]))throw Error('配置石の色が不正です。');
  const m=/^([A-HJ-Z])(\d{1,2})$/i.exec(item[1]);
  const x=m?cols.indexOf(m[1].toUpperCase()):-1,y=m?n-Number(m[2]):-1;
  if(x<0||x>=n||y<0||y>=n)throw Error('配置石の座標が盤外です。');
  const at=y*n+x;
  if(board[at])throw Error('配置石の座標が重複しています。');
  board[at]=item[0];
 }
 const adjacent=(i)=>{const x=i%n,y=Math.floor(i/n),out=[];if(x>0)out.push(i-1);if(x<n-1)out.push(i+1);if(y>0)out.push(i-n);if(y<n-1)out.push(i+n);return out;};
 const vertex=(i)=>cols[i%n]+(n-Math.floor(i/n));
 const ordered=[];
 for(const color of ['B','W']){
  const seen=new Set();
  for(let i=0;i<board.length;i++){
   if(board[i]!==color||seen.has(i))continue;
   const group=[],queue=[i];seen.add(i);
   for(let k=0;k<queue.length;k++){
    const at=queue[k];group.push(at);
    for(const next of adjacent(at))if(board[next]===color&&!seen.has(next)){seen.add(next);queue.push(next);}
   }
   // A group with no liberty cannot be reconstructed safely by play; never
   // let an engine silently capture stones or analyze a different position.
   const root=group.find(at=>adjacent(at).some(next=>!board[next]));
   if(root===undefined)throw Error('旧版KataGoでは呼吸点のない配置石を再現できません。石の配置を確認するか、新しいKataGoをお使いください。');
   const walk=[root],visited=new Set(walk);
   for(let k=0;k<walk.length;k++)for(const next of adjacent(walk[k]))if(board[next]===color&&!visited.has(next)){visited.add(next);walk.push(next);}
   for(const at of walk)ordered.push('play '+color+' '+vertex(at));
  }
 }
 return ordered;
}
function positionCommands(q,capabilities=null,legacyRules=null){
 const n=q.boardXSize;if(!Number.isInteger(n)||n<2||n>25||q.boardYSize!==n)throw Error('GTPでは正方形の盤面を指定してください。');
 const point=p=>{if(!/^(?:[A-HJ-Z]\d{1,2}|pass)$/i.test(p))throw Error('着点が不正です');return p;};
 const color=c=>{if(!['B','W'].includes(c))throw Error('手番が不正です');return c;};
 if(!['japanese','chinese'].includes(q.rules)||!Number.isFinite(q.komi))throw Error('ルール・コミが不正です');
 const supports=(command)=>!capabilities||capabilities.has(command);
 if(!supports('kata-set-rules')&&legacyRules&&q.rules!==legacyRules)throw Error('旧版KataGoでは解析中に日本・中国ルールを切り替えられません。ルールを選び直した後、エンジンを終了して再接続してください。');
 const out=['boardsize '+n,'clear_board'];if(supports('kata-set-rules'))out.push('kata-set-rules '+q.rules);out.push('komi '+q.komi);
 if(q.initialStones?.length){const stones=q.initialStones;
  if(q.initialHandicap>=2&&stones.length===q.initialHandicap&&stones.every(s=>s[0]==='B')&&supports('set_free_handicap'))out.push('set_free_handicap '+stones.map(s=>point(s[1])).join(' '));
  else if(supports('set_position'))out.push('set_position '+stones.map(s=>color(s[0])+' '+point(s[1])).join(' '));
  else if(supports('play'))out.push(...replayLegacySetup(stones,n));
  else throw Error('このKataGoには配置石を再現するためのGTP命令がありません。新しいKataGoをご利用ください。');
 }
 for(const s of q.moves||[])out.push('play '+color(s[0])+' '+point(s[1]));
 if(!q.reuseCache&&supports('clear_cache'))out.push('clear_cache');return out;
}
function analyzeCommand(q,capabilities=null){
 if(capabilities&&!capabilities.has('kata-set-rules')&&q.allowMoves?.length)throw Error('KataGo v1.2では網掛け領域内だけの解析に対応していません。チェックを外し、通常の局面解析を使用してください。');
 const last=q.moves?.at(-1),turn=last?(last[0]==='B'?'W':'B'):(q.initialPlayer||'B');
 let cmd='kata-analyze '+turn+' 10'+(!capabilities||capabilities.has('kata-set-rules')?' rootInfo true':'')+(q.includeOwnership?' ownership true':'');
 for(const restriction of q.allowMoves||[]){
  if(!['B','W'].includes(restriction.player))throw Error('領域の手番が不正です');
  const allowed=new Set(restriction.moves.map(p=>p.toUpperCase())),avoid=[];
  for(let y=0;y<q.boardYSize;y++)for(let x=0;x<q.boardXSize;x++){const p=vertex(x,y,q.boardYSize);if(!allowed.has(p))avoid.push(p);}
  if(avoid.length)cmd+=' avoid '+restriction.player+' '+avoid.join(',')+' 1000000';
 }
 if(q.focus?.length){
  const moves=[...new Set(q.focus)];
  for(const move of moves){
   if(typeof move!=='string'||(move!=='pass'&&(!/^[A-HJ-Z][1-9]\d?$/.test(move)||'ABCDEFGHJKLMNOPQRSTUVWXYZ'.indexOf(move[0])>=q.boardXSize||Number(move.slice(1))>q.boardYSize)))throw Error('Invalid focus move');
   if(q.allowMoves?.some(a=>a.player===turn&&!a.moves.includes(move)))throw Error('網掛け範囲外の重点着手です。');
  }
  cmd+=' focus '+moves.join(',')+' 0.5';
 }
 return cmd;
}
class Bridge{
 constructor(raw){this.availableCommands=null;this.legacyRules=null;this.kind='katago';this.raw=raw;this.seq=0;this.pending=new Map();this.events=[];this.queue=Promise.resolve();this.epoch=0;this.jobs=new Map();this.response=null;this.current=null;}
 reset(){this.positionKey=null;this.epoch++;for(const p of this.pending.values()){clearTimeout(p.timeout);p.reject(Error('エンジンを停止しました'));}this.pending.clear();if(this.current)clearTimeout(this.current.timer);this.current=null;this.jobs.clear();this.response=null;this.events=[];this.queue=Promise.resolve();}
 commands(commands,stream=null){
  const lines=[],promises=[];
  for(const command of commands){const id=String(++this.seq);lines.push(id+' '+command);promises.push(new Promise((resolve,reject)=>{const p={id,command,resolve,reject,lines:[],stream};if(!/^kata-(?:genmove_analyze|search_analyze_cancellable)\s/.test(command)){p.timeout=setTimeout(()=>{this.pending.delete(id);reject(Error('GTP応答がありません：'+command.split(' ')[0]));},stream?3600000:600000);p.timeout.unref?.();}this.pending.set(id,p);}));}
  this.raw('send',{commands:lines}).catch(e=>{for(const line of lines){const id=line.split(' ')[0],p=this.pending.get(id);if(p){clearTimeout(p.timeout);this.pending.delete(id);p.reject(e);}}});
  return Promise.all(promises);
 }
 line(line){
  const header=/^([=?])(\d+)(?:\s(.*))?$/.exec(line);
  if(header){const p=this.pending.get(header[2]);this.response=p||null;if(!p)return;p.failed=header[1]==='?';if(header[3])p.lines.push(header[3]);
   if(p.stream&&!p.failed){clearTimeout(p.timeout);p.stream.started=true;const seconds=p.stream.query.overrideSettings?.maxTime;
    // A move can cancel the job while KataGo is acknowledging kata-analyze.
    // Stop that stream now, otherwise it holds the queue indefinitely.
    if(p.stream.cancelled)this.interrupt(p.stream);
    else if(Number.isFinite(seconds)&&seconds<1e10)p.stream.timer=setTimeout(()=>this.interrupt(p.stream),Math.max(100,seconds*1000));
   }return;
  }
  const p=this.response;
  if(!line.trim()){if(!p)return;this.response=null;clearTimeout(p.timeout);this.pending.delete(p.id);if(p.failed)p.reject(Error(p.command.split(' ')[0]+'：'+p.lines.join('\n')));else p.resolve(p.lines.join('\n'));return;}
  if(p?.stream&&/^(info |rootInfo )/.test(line)){const data=parseInfo(line,p.stream.query.analysisPVLen);if(data){if(p.stream.query.includeOwnership){const tokens=line.trim().split(/\s+/),at=tokens.indexOf('ownership'),n=p.stream.query.boardXSize**2,values=at<0?[]:tokens.slice(at+1,at+1+n).map(Number);if(values.length===n&&values.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))data.ownership=values;}p.stream.last=data;this.events.push({type:'result',data:{id:p.stream.query.id,...data,isDuringSearch:true}});}return;}
  if(p)p.lines.push(line);else this.events.push({type:'log',message:line});
 }
 interrupt(job){if(job.stopping)return;job.stopping=true;clearTimeout(job.timer);this.commands(['stop']).catch(e=>{if(this.current===job)this.events.push({type:'result',data:{id:job.query.id,error:e.message}});});}
 send(q){
  if(q.action==='terminate'||q.action==='terminate_all'){for(const job of this.jobs.values())if(q.action==='terminate_all'||job.query.id===q.terminateId){job.cancelled=true;if(job.started)this.interrupt(job);}return {accepted:true};}
  const epoch=this.epoch,job={query:q,cancelled:false,started:false};this.jobs.set(q.id,job);
  this.queue=this.queue.catch(()=>{}).then(async()=>{if(epoch!==this.epoch||job.cancelled){this.jobs.delete(q.id);return;}
   try{
    if(q.action==='query_version'){
     const values=await this.commands(['protocol_version','name','version','list_commands']);
     const available=new Set(values[3].split(/\s+/));const missing=['kata-analyze','stop'].filter(x=>!available.has(x));
     this.availableCommands=available;
     if(values[0].trim()!=='2'||(this.kind==='katago'&&missing.length))throw Error('対応するKataGo GTPが必要です。不足する命令：'+missing.join('、'));
     let humanModel=null;
     if(this.kind==='katago'&&available.has('kata-get-models')){
      try{const [models]=await this.commands(['kata-get-models']);humanModel=JSON.parse(models).some(m=>m.usesHumanSLProfile===true);}catch{}
     }
     this.events.push({type:'result',data:{id:q.id,humanModel,version:values[2],name:values[1],supportsAnalysis:this.kind==='katago'&&!missing.length,protocol:'GTP',commands:[...available]}});return;
    }
    if(q.action)throw Error('未対応のGTP操作です：'+q.action);
    if(this.kind!=='katago')throw Error('このエンジンの解析には未対応です。');
    this.current=job;
    const commands=positionCommands(q,this.availableCommands,this.legacyRules),key=JSON.stringify(commands);
    if(!q.reuseCache||this.positionKey!==key){
     this.positionKey=null;await this.commands(commands);
     if(epoch===this.epoch&&q.reuseCache)this.positionKey=key;
    }
    if(epoch!==this.epoch||job.cancelled)return;
    await this.commands([analyzeCommand(q,this.availableCommands)],job);
    if(epoch!==this.epoch)return;
    this.events.push({type:'result',data:job.last?{id:q.id,...job.last,isDuringSearch:false}:{id:q.id,isDuringSearch:false,error:job.cancelled?'解析を停止しました':'解析結果を取得できませんでした。１局面の時間を長くしてください。'}});
   }catch(e){if(epoch===this.epoch)this.events.push({type:'result',data:{id:q.id,error:e.message,isDuringSearch:false}});}
   finally{clearTimeout(job.timer);this.jobs.delete(q.id);if(this.current===job)this.current=null;}
  });return {accepted:true};
 }
 async call(action,payload={}){
  if(action==='start'){this.reset();this.availableCommands=null;const r=await this.raw(action,payload);this.legacyRules=r.meta?.legacyRules||null;this.kind=r.meta?.kind||payload.kind||'katago';return r;}
  if(action==='stop'){this.reset();return this.raw(action,payload);}
  if(action==='send')return this.send(payload);
  if(action==='poll'){const r=await this.raw(action,payload);const other=[];for(const e of r.events||[]){if(e.type==='gtp')this.line(e.line);else other.push(e);}return {...r,events:[...other,...this.events.splice(0)]};}
  return this.raw(action,payload);
 }
}
const api={Bridge,parseInfo,positionCommands,replayLegacySetup,analyzeCommand};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KifuGTP=api;
})(typeof window!=='undefined'?window:globalThis);
