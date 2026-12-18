const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../web/v12.js'),A=require('../web/analysis-core.js'),G=require('../web/gtp.js');
const s={size:19,komi:6.5,sgf:'(;SZ[19]KM[6.5];B[pd];C[note](;W[dp];B[])(;W[dd];B[qq]))',path:[0,0,0,0],index:0};
const opts={seconds:5,pvLength:1,focusNext:true};
test('auto selection by GPU family and CPU fallback',()=>{
 for(const [name,key] of [['NVIDIA GeForce RTX 4080 SUPER','opencl'],['Radeon RX 6800','gfx103X'],['AMD Radeon RX 7900 XTX','gfx110X'],['AMD Radeon 780M','gfx110X'],['Radeon 8060S','gfx1151'],['AMD Radeon RX 9070','gfx120X'],['Intel(R) Arc(TM) Graphics','openvino'],['Intel UHD Graphics','directml'],['','eigenavx2']])assert.equal(V.recommend({gpu:[name],avx2:true}),key);
 assert.equal(V.recommend({gpu:['Intel Arc','NVIDIA RTX']}),'opencl');
 assert.equal(V.recommend({}),'eigen');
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
test('two missing profiles clear old warning before checking, then a valid profile starts cleanly',async()=>{
 const js=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/analysis.js'),'utf8');
 const segment=js.slice(js.indexOf('function clearPreviousWarning()'),js.indexOf("window.addEventListener('workspace-layout',autoConnect)"));
 const message=js.split('\n').find(line=>line.startsWith('function missingFileMessage('));
 const elems={},$=id=>elems[id]??={};
 const notices=[],checks=[],notes=[];
 $('engine-profile').onchange=()=>{$('engine-name').value=$('engine-profile').value;};
 const mock=Function('$','notices','checks','notes',`
 const window={},native=()=>true,tx=j=>j,profiles=['A','B','C'].map(id=>({id,name:id})),available=true,installing=false,pendingCalls=0;
 let ready=false,running=false,handshake=null,missingFileCheck={missing:[]},selectionSequence=0,profileSwitching=false;
 const paths=()=>({exe:'same.exe'}),fileSignature=JSON.stringify,recordMissingFiles=(c,missing)=>missingFileCheck={missing};
 const showSetupMessage=m=>notices.push(m),actionFeedback=()=>{},note=m=>notes.push(m),controls=()=>{},connect=async()=>{running=true};
 const rawCall=async()=>{checks.push([notices.at(-1),notes.at(-1),missingFileCheck.missing.length]);return $('engine-profile').value==='C'?{ready:true}:{ready:false,missing:['exe']};};
 ${message}
 ${segment}
 return startProfile;`)($,notices,checks,notes);
 assert.equal(await mock('A'),false);assert.match(notices.at(-1),/【A】/);
 assert.equal(await mock('B'),false);assert.match(notices.at(-1),/【B】/);
 assert.equal(await mock('C'),true);assert.equal(notices.at(-1),'');
 assert.deepEqual(checks.slice(1),[['','',0],['','',0]]);
});
test('PC information links GPU drivers to each card and recommends a backend',async()=>{
 const js=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/analysis.js'),'utf8');
 const code=js.slice(js.indexOf('let lastHardware='),js.indexOf('async function benchmark'));
 const output={},detect=Function('GoKS12','$','rawCall','tx',code+';return detectHardware;')(V,()=>output,async()=>({os:'Windows 11',cpu:'CPU #1',gpu:['Intel Arc','NVIDIA RTX'],drivers:['123','456'],avx2:true}),j=>j);
 await detect();assert.match(output.textContent,/推奨版　OpenCL/);assert.match(output.textContent,/Intel Arc.*123/);assert.match(output.textContent,/NVIDIA RTX.*456/);
});
