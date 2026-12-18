const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../web/v12.js'),A=require('../web/analysis-core.js'),G=require('../web/gtp.js');
const s={size:19,komi:6.5,sgf:'(;SZ[19]KM[6.5];B[pd];C[note](;W[dp];B[])(;W[dd];B[qq]))',path:[0,0,0,0],index:0};
const opts={seconds:5,pvLength:1,focusNext:true};
test('manual choices never call hardware detection during setup',()=>{
 const js=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/analysis.js'),'utf8');
 const install=js.slice(js.indexOf('async function installEngine'),js.indexOf('function clearSuggestions'));
 assert.match(install,/human\|\|selected\?\$\('setup-type'\).value:'eigen'/);
 assert.doesNotMatch(install,/detectHardware|GoKS12\.recommend/);
 assert.equal(Object.keys(V.names).length,9);
});
test('5 second test uses a rolling numeric median and rejects missing visits',()=>{
 assert.deepEqual(V.measure([],500),{samples:[100],median:null});
 assert.deepEqual(V.measure([123,90,101],45),{samples:[90,101,9],median:90});
 assert.throws(()=>V.measure([],NaN));
});
test('repeated OpenCL tuning logs do not reset the elapsed clock',()=>{
 const js=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/analysis.js'),'utf8');
 const fn=js.slice(js.indexOf('function startupLog(')).split('\n')[0];
 const events=Function("let startupPhase='starting',events=[];function engineState(s){startupPhase=s;events.push(s)}"+fn+"; for(let i=0;i<100;i++)startupLog('OpenCL tuning kernels');return events")();
 assert.deepEqual(events,['tuning']);
});
test('focus gated by engine release',()=>{
 for(const v of [null,'1.2','v1.18.1','KataGo v1.9'])assert.equal(V.supports(v),false);
 for(const v of ['1.19.0','KataGo v1.19.0','v1.20.1'])assert.equal(V.supports(v),true);
});
test('focus next move follows branch and skips comments, no final move',()=>{
 const plan=path=>A.plan({...s,path},'japanese',opts,true).map(p=>p.request.focus);
 assert.deepEqual(plan(s.path),[['Q16'],['D4'],['pass'],undefined]);
 assert.deepEqual(plan([0,0,1,0]),[['Q16'],['D16'],['R3'],undefined]);
 assert.ok(A.plan(s,'japanese',{...opts,focusNext:false},true).every(p=>!p.request.focus));
});
test('focus command allows multiple moves, rejects outside region and invalid moves',()=>{
 const q=A.plan(s,'japanese',opts,false)[0].request;
 assert.match(G.analyzeCommand({...q,focus:['C3','D4','C3']}),/ focus C3,D4 0\.5$/);
 for(const m of ['I3','A20','Z1','A1\nquit'])assert.throws(()=>G.analyzeCommand({...q,focus:[m]}));
 assert.throws(()=>G.analyzeCommand({...q,focus:['D4'],allowMoves:[{player:'B',moves:['C3']}]}));
});
test('GTP session confirms human model and preserves identical focus position only',async()=>{
 const sent=[];
 const bridge=new G.Bridge(async(_,p)=>{
  for(const line of p.commands){
   const [id,command]=line.split(' ');sent.push(command);
   const response={protocol_version:'2',name:'KataGo',version:'1.19.0',list_commands:'kata-get-models\nkata-analyze\nstop\nkata-set-rules\nclear_cache','kata-get-models':'[{"usesHumanSLProfile":true}]'}[command]||'';
   bridge.line('='+id+' '+response.split('\n')[0]);for(const l of response.split('\n').slice(1))bridge.line(l);
   if(command==='kata-analyze')bridge.line('info move D4 visits 100 winrate 0.6 scoreLead 2 pv D4 rootInfo visits 120 winrate 0.56 scoreLead 1');
   bridge.line('');
  }
 });
 bridge.send({id:'version',action:'query_version'});await bridge.queue;
 assert.equal(bridge.events[0].data.humanModel,true);
 let id=0;
 for(const [index,focus] of [[0,['D4']],[0,[]],[1,['C3']]]){
  const q=A.plan({...s,index},'japanese',opts,false)[0].request;
  bridge.send({...q,id:String(++id),focus,reuseCache:true});await bridge.queue;
  assert.equal(bridge.events.at(-1).data.rootInfo.visits,120);
 }
 assert.equal(sent.filter(c=>c==='clear_board').length,2);
 assert.equal(sent.filter(c=>c==='kata-analyze').length,3);
});
