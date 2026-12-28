/* Local KataGo matches. Separate GTP sessions keep analysis and opposing engines isolated. */
'use strict';
(()=>{
const $=id=>document.getElementById(id),api=IndependentGo,A=KifuAnalysis,M=KifuMatchCore,pane=$('pane-match');
pane.innerHTML=`<details id="match-settings" open><summary>新規対局（対局者・条件）</summary><fieldset id="match-options"><div class="match-player" data-side="black"><strong>● 黒番</strong><select id="match-black" aria-label="● 黒番の対局者"></select><label class="match-time-label"><span id="match-black-time-label">時間制限</span><select id="match-black-preset" aria-label="● 黒番の時間"></select><input id="match-black-seconds" aria-label="● 黒番の指定秒数" type="number" min="0.1" step="0.1" value="1" hidden><span>秒／手</span></label><label class="match-visits-label" id="match-black-visits-row" title="１手の探索の訪問数上限。時間と訪問数のどちらかに達すると着手します">訪問数<select id="match-black-visits-preset" aria-label="黒番AIの訪問数"><option value="0" selected>無制限</option><option value="50">50</option><option value="200">200</option><option value="500">500</option><option value="1000">1000</option><option value="3000">3000</option><option value="custom">指定</option></select><input id="match-black-visits" aria-label="黒番AIの指定訪問数" type="number" min="1" max="1000000000" step="1" value="500" hidden></label><label class="match-name-label">対局者名<input id="match-black-name" maxlength="100" placeholder="未入力なら選択名"></label></div><div class="match-player" data-side="white"><strong>○ 白番</strong><select id="match-white" aria-label="○ 白番の対局者"></select><label class="match-time-label"><span id="match-white-time-label">時間制限</span><select id="match-white-preset" aria-label="○ 白番の時間"></select><input id="match-white-seconds" aria-label="○ 白番の指定秒数" type="number" min="0.1" step="0.1" value="1" hidden><span>秒／手</span></label><label class="match-visits-label" id="match-white-visits-row" title="１手の探索の訪問数上限。時間と訪問数のどちらかに達すると着手します">訪問数<select id="match-white-visits-preset" aria-label="白番AIの訪問数"><option value="0" selected>無制限</option><option value="50">50</option><option value="200">200</option><option value="500">500</option><option value="1000">1000</option><option value="3000">3000</option><option value="custom">指定</option></select><input id="match-white-visits" aria-label="白番AIの指定訪問数" type="number" min="1" max="1000000000" step="1" value="500" hidden></label><label class="match-name-label">対局者名<input id="match-white-name" maxlength="100" placeholder="未入力なら選択名"></label></div><div class="match-handicap"><label>対局形式<select id="match-kind"><option value="even">互先</option><option value="senban">先番</option><option value="handicap">置碁</option><option value="free">自由置碁</option></select></label><button type="button" id="match-free-place" hidden>置き石を配置</button><label id="match-handicap-row" hidden>置き石<select id="match-handicap"><option value="2">2子</option><option value="3">3子</option><option value="4">4子</option><option value="5">5子</option><option value="6">6子</option><option value="7">7子</option><option value="8">8子</option><option value="9">9子</option></select></label><label id="match-handicap-resign-row" hidden>KataGoの投了<select id="match-handicap-resign"><option value="true">許可</option><option value="false">不許可</option></select></label></div><div class="match-rules"><label>ルール<select id="match-rules"><option value="japanese">日本ルール</option><option value="chinese">中国ルール</option></select></label><label class="match-komi-label">コミ<input id="match-komi" type="number" step="0.5" value="6.5" aria-label="対局のコミ" title="0.5目刻みで変更できます。負の値は黒コミです。"></label><label class="match-game-name">対局名<input id="match-game-name" maxlength="200" placeholder="任意"></label></div><div class="match-resign-rule"><label><input type="checkbox" id="match-auto-resign" checked>AIの投了</label><label class="match-even-resign">勝率<input id="match-resign-threshold" type="number" min="0" max="10" step="0.1" value="3.0">％以下が</label><label class="match-even-resign"><input id="match-resign-turns" type="number" min="1" max="20" value="3">回連続</label><label class="match-resign-early">序盤の投了禁止：開始から<input id="match-resign-min-moves" type="number" min="0" max="9999" step="1" value="0" title="指定手数までは投了を許可しません。0でもKataGo内部の置碁用保護は有効です">手まで</label></div><div data-no-i18n style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:6px 0"><label for="clock-mode" id="clock-label"></label><select id="clock-mode"><option value="beep"></option><option value="auto"></option><option value="ja"></option><option value="en"></option></select><select id="clock-speaker" style="max-width:100%"></select><label id="clock-pitch-row"><span id="clock-pitch-label"></span> <input id="clock-pitch" type="range" min="0.8" max="1.2" step="0.05" value="1" style="width:90px;vertical-align:middle"></label><button type="button" id="clock-sample"></button><small id="clock-note" role="status"></small></div><small>AIの時間は１手ごと。人間の対局時計は方式を選んで設定します。投了はKataGoが判断します。現在の盤面・手番と、ここで指定したコミから開始します。</small></fieldset></details><div class="match-actions"><button id="match-start">対局開始</button><button id="match-pause" disabled>中断</button><button id="match-resume" disabled>再開</button><button id="match-end" disabled>対局を終了</button></div><div id="match-status" role="status" aria-live="polite">対局者を選び「対局開始」を押してください。</div><div id="match-clock" role="timer" hidden></div><div id="match-evaluation" hidden></div><div class="match-actions"><button id="match-takeback" disabled title="人間対AIでは直前の自分の手とAIの応手、人間同士では直前の1手を戻します">待った</button><button id="match-pass" disabled>パス</button><button id="match-resign" disabled>投了</button><button id="match-score" hidden>地合い計算</button><button id="match-save">対局棋譜を保存</button></div><details><summary>対局ログ（SGF）</summary><textarea id="match-sgf" readonly aria-label="対局棋譜SGF" rows="5"></textarea></details><details><summary>対局の使い方</summary><ul><li>黒番・白番に人間または登録済みKataGoを選びます。両方を人間にすると、同じPCで交互に着手できます。登録は自動で反映されます。対局者名と対局名は棋譜に保存します。</li><li>AIの時間と訪問数は１手ごとの上限です。時間を「無制限」にすると訪問数だけで制限します。どちらかに達すると着手します。訪問数の初期値は無制限です。必要な場合だけ黒白別々に指定できます。CFGに上限が書かれていても、対局欄の指定を優先します。時間と訪問数を両方無制限にすると着手を待ち続ける場合があります。「中断」で停止できます。起動・盤面同期・通信は含みません。人間の制限は各手番の開始から数え、着手の通信確認中と中断中は止めます。時間切れは負けとなります。</li><li>互先では指定した勝率・連続回数をKataGoへ渡します。置碁では「許可／不許可」を指定し、許可時の投了はCFGとKataGoの置碁用保護に任せます。序盤の投了禁止は初期値0です。0でもKataGo内部の保護は解除しません。相手の手番中の思考は無効です。中断・待ったでは思考を停止し、起動済みのエンジンを再利用します。古いKataGoで中断命令に未対応の場合は再起動します。</li><li>２連続パスで終局します。死に石・セキは地合い計算で指定してください。投了・時間切れの結果はSGFに記録します。</li><li>「待った」は人間対AIでは最後の人間の着手とその後の応手を戻し、人間同士では最後の1手を戻します。AI思考中も利用できます。戻した着手に費やした時間は返しません。対局開始前の棋譜までは戻りません。AI同士では利用できません。</li><li>中断後、同じ局面なら再開できます。編集した場合は開始し直してください。思考中の着手は中断で破棄します。</li><li>対局棋譜の保存は現在までに実際に進めた手順だけをSGFとして保存します。既存の全変化も必要な場合は通常の保存メニューを使ってください。</li><li>人間の対局時計は「方式」から切れ負け・秒読み・フィッシャー・カナダ・無制限を選びます。切れ負けは30分、秒読みは30分＋30秒／5回、フィッシャーは30分＋1手10秒、カナダは持ち時間0分・10分で15手が初期値です。フィッシャーは合法な着手・パスの後に加算します。カナダは残り手数を時計に表示し、指定手数を打つと新しい区間を開始します。中断・着手確認中は時計を止め、時計窓を閉じても計時は継続します。「対局時計」で再表示でき、「警告音」で消音できます。</li></ul></details><details><summary>接続ログ（診断用）</summary><pre id="match-log"></pre></details>`;
const humanRanks=new Map();
for(let k=20;k>=1;k--)humanRanks.set('rank_'+k+'k',k+'級');
for(let d=1;d<=9;d++)humanRanks.set('rank_'+d+'d',d===1?'初段':d+'段');
// Human clocks are configured per side; AI search limits remain unchanged.
for(const side of ['black','white']){
 const row=document.createElement('div');row.id='match-'+side+'-byoyomi';row.className='match-byoyomi';
 row.innerHTML='<label>持ち時間（分）<input id="match-'+side+'-main" type="number" min="0" max="1440" step="0.1" value="30"></label><div class="match-byoyomi-pair" data-clock-field="byoyomi"><label>秒読み（秒／回）<input id="match-'+side+'-period-time" type="number" min="1" max="600" step="1" value="30"></label><span aria-hidden="true">／</span><input aria-label="秒読み回数" id="match-'+side+'-periods" type="number" min="0" max="99" step="1" value="5"></div><label data-clock-field="fischer" hidden>加算（秒／手）<input id="match-'+side+'-increment" type="number" min="0" max="600" step="1" value="10"></label><label data-clock-field="canadian" hidden>区間（分）<input id="match-'+side+'-block" type="number" min="0.1" max="1440" step="0.1" value="10"></label><label data-clock-field="canadian" hidden>手数<input id="match-'+side+'-quota" type="number" min="1" max="999" step="1" value="15"></label>';
 const label=document.createElement('label');
 label.style.gridColumn='1 / -1';
 label.textContent='人間型AIの棋力';
 const rank=document.createElement('select');
 rank.id='match-'+side+'-human-rank';
 rank.append(new Option('CFGの設定を使う',''));
 for(const [profile,title] of humanRanks)rank.append(new Option(title,profile));
 label.append(rank);
 const style=document.createElement('select');style.id='match-'+side+'-style';
 style.append(new Option('現代（AI普及後）','rank_'),new Option('AI普及前','preaz_'));
 style.disabled=true;rank.addEventListener('change',()=>{style.disabled=!rank.value;});
 const styleLabel=document.createElement('label');styleLabel.style.gridColumn='1 / -1';
 styleLabel.textContent='人間型AIの棋風';styleLabel.append(style);
 $('match-'+side).closest('.match-player').append(row,label,styleLabel);
}
const clockOpen=document.createElement('button');clockOpen.id='match-clock-open';clockOpen.textContent='対局時計';$('match-save').before(clockOpen);
// The checkbox remains available during play; thresholds stay protected.
const resignToggle=$('match-auto-resign').closest('.match-resign-rule');
$('match-settings').append(resignToggle);
// One set of live controls: folded with setup until a game exists, then outside it.
const matchRuntime=document.createElement('section');matchRuntime.id='match-runtime';
const sessionInfo=document.createElement('div');sessionInfo.id='match-session-info';sessionInfo.hidden=true;matchRuntime.append(sessionInfo);
const runtimeEnd=$('match-sgf').closest('details');
let runtimeNode=$('match-start').closest('.match-actions');
while(runtimeNode&&runtimeNode!==runtimeEnd){const next=runtimeNode.nextSibling;matchRuntime.append(runtimeNode);runtimeNode=next;}
$('match-settings').append(matchRuntime);
function runtimeLayout(){
 const active=phase!=='idle'&&!!players&&!!expected;
 const parent=active?pane:$('match-settings');
 if(matchRuntime.parentElement!==parent){if(active)$('match-settings').after(matchRuntime);else parent.append(matchRuntime);}
 sessionInfo.hidden=!active;
 if(!active){sessionInfo.replaceChildren();return;}
 const props=GoSgf.parse(expected.sgf).root.props;
 const values=[['黒',players.B.name],['白',players.W.name],[Number(props.HA?.[0]||0)>=2?'置碁'+Number(props.HA[0])+'子':GoSgf.gameKind(props)==='senban'?'先番':'互先',null],['コミ',props.KM?.[0]||'0']];
 const signature=JSON.stringify(values);
 if(sessionInfo.dataset.signature===signature&&sessionInfo.childElementCount)return;
 sessionInfo.dataset.signature=signature;sessionInfo.replaceChildren();
 for(const [label,value]of values){const item=document.createElement('span'),caption=document.createElement('span');caption.textContent=label;item.append(caption);
  if(value!==null){const text=document.createElement('span');text.dataset.noI18n='';text.textContent=' '+value;item.append(text);}sessionInfo.append(item);}
}
let lastHandicap=null;
function usesStones(){return ['handicap','free'].includes($('match-kind').value);}
function handicapDefault(force=false){
 if(choosingStart||locked())return;
 const snap=api.peekAnalysisSnapshot(),r=GoSgf.parse(snap.sgf).root,count=Number(r.props.HA?.[0]||0);
 const kind=GoSgf.gameKind(r.props),key=[snap.size,count,kind,r.props.KM?.[0]].join('/');
 if(force||key!==lastHandicap){lastHandicap=key;$('match-kind').value=kind;if(count>=2)$('match-handicap').value=String(count);$('match-komi').value=r.props.KM?.[0]??GoSgf.defaultKomi(snap.size,kind);handicapUI();}
}
function handicapUI(){const h=usesStones(),ai=$('match-black').value!=='human'||$('match-white').value!=='human';$('match-komi').readOnly=$('match-kind').value==='senban';resignToggle.hidden=!ai;$('match-handicap-row').hidden=$('match-kind').value!=='handicap';$('match-free-place').hidden=$('match-kind').value!=='free';$('match-handicap-resign-row').hidden=!h||!ai;document.querySelectorAll('.match-even-resign').forEach(e=>e.hidden=h);$('match-auto-resign').closest('label').hidden=h;}
$('match-free-place').onclick=async()=>{try{await api.matchFreeSetup();handicapDefault(true);}catch(e){status(e.message,true);}};
$('match-kind').onchange=async()=>{try{if($('match-kind').value==='free'){if(!await api.matchFreeSetup()){handicapDefault(true);return;}$('match-kind').value='free';}$('match-komi').value=GoSgf.defaultKomi(api.peekAnalysisSnapshot().size,$('match-kind').value);handicapUI();}catch(e){status(e.message,true);}};
window.addEventListener('kifu-position-change',()=>handicapDefault());
window.addEventListener('kifu-record-replaced',()=>handicapDefault(true));
let phase='idle',epoch=0,workers=[],players=null,rules='japanese',expected=null,busy=false,passes=0,added=0,resignCounts={B:0,W:0},resignPolicy=null,clock=null,clockTimer=null,choosingStart=false;
let playedHistory=[],takingBack=false;
const locked=()=>['starting','playing','stopping'].includes(phase);
KifuDialogs.addExitCheck(()=>locked());
const snapshot=()=>api.analysisSnapshot();
const key=s=>JSON.stringify([s.sgf,s.index,s.path]);
const turn=()=>A.positionAt(api.peekAnalysisSnapshot()).state.turn===1?'B':'W';
const bothHuman=()=>!!players?.B.human&&!!players?.W.human;
const takebackIndex=()=>{if(!players)return -1;for(let i=playedHistory.length-1;i>=0;i--)if(players[playedHistory[i].color].human)return i;return -1;};
const humanTurn=()=>phase==='playing'&&players?.[turn()]?.human&&!busy;
function status(text,error=false){const el=$('match-status');el.textContent=text;el.dataset.error=String(error);el.dataset.emphasis=!error&&['starting','finished'].includes(phase)?phase:'';el.tabIndex=phase==='finished'?0:-1;el.title=phase==='finished'?'クリックすると強調表示を解除します':'';}
function dismissResult(){if($('match-status').dataset.emphasis==='finished'){$('match-status').dataset.emphasis='';$('match-status').title='';$('match-status').tabIndex=-1;}}
$('match-status').onclick=dismissResult;$('match-status').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dismissResult();}};
const startDialog=document.createElement('dialog');startDialog.id='match-start-choice';startDialog.setAttribute('aria-labelledby','match-start-title');startDialog.innerHTML='<h2 id="match-start-title">対局を始める盤面</h2><p>棋譜や石の配置が残っています。盤面をクリアしますか？</p><p>クリアすると手順・置き石・記号を消します。路数とコミは維持します。必要な棋譜は先に保存してください。</p><form method="dialog"><button value="clear">盤面をクリアして開始</button><button value="keep">現在の局面から開始</button><button value="cancel" autofocus>キャンセル</button></form>';document.body.append(startDialog);
function askStart(){return new Promise(resolve=>{startDialog.returnValue='cancel';startDialog.addEventListener('close',()=>resolve(startDialog.returnValue),{once:true});startDialog.showModal();});}
function log(s){const el=$('match-log');el.textContent=(el.textContent+'\n'+s).split('\n').slice(-100).join('\n');}
function controls(){runtimeLayout();window.KifuClockWindow?.update();window.dispatchEvent(new Event('kifu-match-state'));const lock=locked();document.body.classList.toggle('match-running',lock);$('match-options').disabled=lock;for(const id of ['match-resign-threshold','match-resign-turns','match-resign-min-moves','match-handicap-resign'])$(id).disabled=lock;$('match-start').disabled=lock||takingBack||!!window.KifuEstimate?.busy;$('match-pause').disabled=takingBack||!['starting','playing'].includes(phase);$('match-resume').disabled=takingBack||phase!=='paused'||!!window.KifuEstimate?.busy;$('match-end').disabled=takingBack||!['playing','paused','starting'].includes(phase);$('match-pass').disabled=!humanTurn();$('match-resign').disabled=!humanTurn();$('match-takeback').disabled=takingBack||!['playing','paused'].includes(phase)||takebackIndex()<0||!expected||key(api.peekAnalysisSnapshot())!==key(expected);}
const clockSystems={clock:'byoyomi',absolute:'absolute',fischer:'fischer',canadian:'canadian'};
function timeUI(side){
 const human=$('match-'+side).value==='human',select=$('match-'+side+'-preset'),row=$('match-'+side+'-byoyomi');
 if(select.dataset.kind!==(human?'human':'ai')){select.dataset.kind=human?'human':'ai';select.innerHTML=human?'<option value="absolute">切れ負け</option><option value="clock" selected>秒読み</option><option value="fischer">フィッシャー</option><option value="canadian">カナダ</option><option value="0">無制限</option>':'<option value="0">無制限</option><option value="0.5">0.5</option><option value="1" selected>1.0</option><option value="2">2.0</option><option value="5">5.0</option><option value="10">10</option><option value="custom">指定</option>';}
 const rank=$('match-'+side+'-human-rank'),playerId=$('match-'+side).value;
 rank.parentElement.style.display=human?'none':'';
 if(rank.dataset.player!==playerId){rank.value='';rank.dataset.player=playerId;$('match-'+side+'-style').value='rank_';}
 const style=$('match-'+side+'-style');style.parentElement.style.display=human?'none':'';style.disabled=!rank.value||rank.disabled;
 const system=human?clockSystems[select.value]:null,main=$('match-'+side+'-main');
 row.mainTimes??={byoyomi:30,absolute:30,fischer:30,canadian:0};
 if(row.dataset.system!==system){if(row.dataset.system)row.mainTimes[row.dataset.system]=main.value;if(system)main.value=row.mainTimes[system];row.dataset.system=system||'';}
 main.min=system==='absolute'||system==='fischer'?'0.1':'0';
 row.hidden=!system;row.querySelectorAll('[data-clock-field]').forEach(el=>el.hidden=el.dataset.clockField!==system);
 $('match-'+side+'-time-label').parentElement.lastElementChild.hidden=!!system||(human&&select.value==='0');
 $('match-'+side+'-seconds').hidden=select.value!=='custom';$('match-'+side+'-time-label').textContent=human?'方式':'時間制限';
 $('match-'+side+'-visits-row').hidden=human;$('match-'+side+'-visits').hidden=$('match-'+side+'-visits-preset').value!=='custom';handicapUI();
}
function populate(){if(locked())return;const ps=KifuAnalysisControl.profiles();for(const side of ['black','white']){const e=$('match-'+side),old=e.value;e.replaceChildren(new Option('人間','human'),new Option('現在のKataGo設定','current'));for(const p of ps)e.append(new Option(p.name,p.id));e.value=[...e.options].some(o=>o.value===old)?old:side==='black'||(!ps.length&&!KifuAnalysisControl.config().exe)?'human':'current';timeUI(side);} }
for(const side of ['black','white']){ $('match-'+side).onchange=()=>timeUI(side);$('match-'+side+'-preset').onchange=()=>timeUI(side);$('match-'+side+'-visits-preset').onchange=()=>timeUI(side);}
populate();window.addEventListener('workspace-layout',()=>{if(!pane.hidden)populate();});window.addEventListener('kifu-engine-profiles',populate);
function selection(side){const id=$('match-'+side).value,human=id==='human';if(human&&clockSystems[$('match-'+side+'-preset').value]){const system=clockSystems[$('match-'+side+'-preset').value],keys=['main',...(system==='byoyomi'?['period-time','periods']:system==='fischer'?['increment']:system==='canadian'?['block','quota']:[])],inputs=keys.map(k=>$('match-'+side+'-'+k));if(inputs.some(e=>e.value===''||!e.checkValidity()))throw Error('対局時計の設定を正しく入力してください。');const val=k=>Number($('match-'+side+'-'+k).value);let timer;try{timer=KifuClockCore.createSystem(system,{minutes:val('main'),seconds:val('period-time'),periods:val('periods'),increment:val('increment'),blockMinutes:val('block'),moves:val('quota')});}catch{throw Error('対局時計の設定を正しく入力してください。');}return {human:true,name:$('match-'+side+'-name').value.trim()||(window.KifuI18n?.t('人間')||'人間'),seconds:0,clock:timer};}const preset=$('match-'+side+'-preset').value,input=$('match-'+side+'-seconds'),seconds=Number(preset==='custom'?input.value:preset);if(!Number.isFinite(seconds)||seconds<0||(seconds!==0&&seconds<0.1)||(preset==='custom'&&(input.value===''||!input.checkValidity())))throw Error('時間は0.1秒以上で入力するか、無制限を選んでください。');const name=$('match-'+side+'-name').value.trim();if(human)return {human:true,name:name||(window.KifuI18n?.t('人間')||'人間'),seconds,remaining:seconds*1000};const vp=$('match-'+side+'-visits-preset'),vi=$('match-'+side+'-visits'),visits=Number(vp.value==='custom'?vi.value:vp.value);M.limits(seconds,visits);const config=id==='current'?KifuAnalysisControl.config():KifuAnalysisControl.profiles().find(p=>p.id===id);if(!config?.exe||!config?.model)throw Error('エンジン設定で実行ファイルとモデルを指定してください。');return {human:false,config:{...config,kind:'katago'},humanRank:$('match-'+side+'-human-rank').value.replace(/^rank_/,$('match-'+side+'-style').value),name:name||config.name||'KataGo',seconds,visits};}
function updateSgf(){try{const snap=api.peekAnalysisSnapshot(),record=GoSgf.parse(M.sgf(snap,GoSgf)).root;$('match-sgf').value=GoSgf.write(GoExport.rotated(record,snap.size,api.getRotation()));}catch{}}
let clockSound=true,audioContext=null,lastBeep='';
function unlockClockAudio(){try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume().catch(()=>{});}catch{}}
// Speech is driven by the match clock only. Never queue missed calls.
const mode=$('clock-mode'),speaker=$('clock-speaker'),sample=$('clock-sample'),note=$('clock-note');
const pref=k=>{try{return localStorage.getItem('goks.clock.'+k)}catch{return null}};
function saveClock(k,v){try{localStorage.setItem('goks.clock.'+k,v)}catch{}}
let synth,utterance,voices=[],deadline;
try{synth=window.speechSynthesis}catch{}
const english=()=> (window.KifuI18n?.language||document.documentElement.lang)==='en';
const spokenLang=()=>mode.value==='auto'?(english()?'en':'ja'):mode.value;
function silence(){
 clearTimeout(deadline);
 if(utterance){utterance=null;try{synth.cancel()}catch{}}
}
function refreshSpeech(){
 const en=english(),lang=spokenLang();
 const labels=en?['Beep','Voice (UI language)','Japanese','English']:['電子音','音声（画面に合わせる）','日本語','英語'];
 Array.from(mode.options).forEach((o,i)=>o.textContent=labels[i]);
 $('clock-label').textContent=en?'Clock sound':'時計の音';
 sample.textContent=en?'Preview':'試聴';
 speaker.setAttribute('aria-label',en?'Voice':'読み上げの声');
 voices=[];
 try{voices=synth.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===lang)
 .sort((a,b)=>Number(b.default)-Number(a.default))}catch{}
 speaker.replaceChildren(...voices.map(v=>new Option(v.name,v.voiceURI)));
 if(voices.some(v=>v.voiceURI===pref(lang)))speaker.value=pref(lang);
 $("clock-pitch-label").textContent=en?"Pitch":"声の高さ";
 $("clock-pitch").value=pref(lang+".pitch")||"1";
 $("clock-pitch-row").hidden=speaker.hidden=lang==='beep'||!voices.length;
 note.textContent=lang!=='beep'&&!voices.length?(en?'No local voice available. Using beeps.':'対応する音声がないため電子音で知らせます。'):'';
}
function sayClock(seconds,final,preview=false){
 const lang=spokenLang(),v=voices[speaker.selectedIndex];
 const fallback=()=>{if(preview||clockSound)beep(final,preview)};
 silence();
 if(!v||lang==='beep'){fallback();return}
 const m=seconds/60,n=11-seconds;
 const words=seconds>10?(lang==='ja'?'残り'+m+'分':m+(m===1?' minute left':' minutes left')):
 (lang==='ja'?'いち に さん よん ご ろく なな はち きゅう じゅう':'one two three four five six seven eight nine ten').split(' ')[n-1];
 try{
  const u=new SpeechSynthesisUtterance(words);utterance=u;
  u.voice=v;u.lang=v.lang;u.pitch=Number($('clock-pitch').value);u.rate=seconds>10?1:1.18;
  u.onend=()=>{if(utterance===u){clearTimeout(deadline);utterance=null}};
  u.onerror=()=>{if(utterance===u){silence();fallback()}};
  u.onstart=()=>{if(utterance===u)clearTimeout(deadline)};
  deadline=setTimeout(()=>{if(utterance===u){silence();fallback()}},seconds>10?1200:650);
  synth.speak(u);
 }catch{silence();fallback()}
}
mode.value=['auto','ja','en','beep'].includes(pref('mode'))?pref('mode'):'auto';
mode.onchange=()=>{silence();saveClock('mode',mode.value);refreshSpeech()};
$('clock-pitch').onchange=e=>saveClock(spokenLang()+'.pitch',e.target.value);
speaker.onchange=()=>{silence();saveClock(spokenLang(),speaker.value)};
sample.onclick=()=>{if(!clock){unlockClockAudio();sayClock(60,false,true)}};
window.addEventListener('kifu-language-change',()=>{silence();refreshSpeech()});
synth?.addEventListener?.('voiceschanged',refreshSpeech);
refreshSpeech();
function beep(final,preview=false){if((!clockSound&&!preview)||!audioContext||audioContext.state!=='running')return;const o=audioContext.createOscillator(),g=audioContext.createGain(),now=audioContext.currentTime;o.frequency.value=final?1100:880;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(final?0.22:0.07,now+0.008);g.gain.exponentialRampToValueAtTime(0.001,now+0.12);o.connect(g);g.connect(audioContext.destination);o.start(now);o.stop(now+0.14);}
function settleClock(){if(!clock)return false;const p=players[clock.color],now=Date.now(),dt=Math.max(0,now-clock.stamp);clock.stamp=now;if(p.clock){KifuClockCore.spend(p.clock,dt);return p.clock.expired;}p.remaining=Math.max(0,p.remaining-dt);return p.remaining<=0;}
function stopClock(){silence();const expired=settleClock();const color=clock?.color;clock=null;clearInterval(clockTimer);clockTimer=null;$('match-clock').hidden=true;window.KifuClockWindow?.update();return expired?color:null;}
function clockTick(){if(!clock)return;const expired=settleClock(),color=clock.color,p=players[color],c=p.clock;
 if(c&&!c.expired&&clockSound){
  const byo=c.system==='byoyomi'&&c.main===0,second=Math.ceil((c.main||c.left)/1000);
  const voice=mode.value!=='beep',minute=second>=60&&second<=240&&second%60===0;
  const key=color+':'+(c.main?'main':c.periods??c.movesLeft??0)+':'+second;
  if(key!==lastBeep){
   lastBeep=key;
   const final=second===1||(byo&&c.periods===1);
   if(voice&&(minute||second<=10))sayClock(second,final);
   else if(!voice&&(byo||second<=10))beep(final);
  }
 }
 window.KifuClockWindow?.update();if(expired){stopClock();finish((color==='B'?'W':'B')+'+T',(color==='B'?'黒':'白')+'の時間切れです。');}}
function startClock(color){if(clock)return;if(!players[color].clock&&!players[color].seconds){window.KifuClockWindow?.update();return;}silence();clock={color,stamp:Date.now()};lastBeep='';clockTimer=setInterval(clockTick,100);clockTick();}
window.addEventListener('visibilitychange',clockTick);
window.KifuClockWindow.bind(()=>({phase,active:clock?.color||null,sound:clockSound,lang:window.KifuI18n?.language||document.documentElement.lang||'ja',players:players?Object.fromEntries(['B','W'].map(c=>{const p=players[c];return [c,{name:p.name,human:p.human,seconds:p.seconds,remaining:p.remaining,clock:p.clock?{...p.clock}:null}];})):null}), (type,data)=>{if(type==='sound'){clockSound=!!data;if(clockSound)unlockClockAudio();else silence();window.KifuClockWindow.update();}else if(type==='toggle'){if(phase==='paused')$('match-resume').click();else if(['playing','starting'].includes(phase))$('match-pause').click();}});
clockOpen.onclick=()=>{unlockClockAudio();window.KifuClockWindow.open().catch(e=>status(errorText(e),true));};
window.addEventListener('kifu-language-change',()=>window.KifuClockWindow.update());
function errorText(error){return error instanceof Error?error.message:typeof error==='string'?error:JSON.stringify(error)||'原因不明の通信エラー';}
class Worker{
 constructor(session){this.session=session;this.alive=true;this.polling=false;this.bridge=new KifuGTP.Bridge(async(action,payload)=>{const result=await KifuAnalysisControl.rawCall(action,{...payload,session});if(action==='poll'&&this.alive&&this.estimateContext&&phase==='playing')for(const event of result.events||[])if(event.type==='gtp')window.KifuEstimate?.accept(this.estimateContext,event.line);return result;});this.timer=null;}
 async poll(){if(this.polling||!this.alive)return;this.polling=true;try{const r=await this.bridge.call('poll');for(const line of r.logs||[])log(this.session+': '+line);for(const e of r.events||[]){if(e.type==='exit'){log(e.message);this.bridge.reset();throw Error(e.message);}if(e.type==='log')log(e.message);}}catch(e){if(this.alive){this.error=e;this.bridge.reset();}}finally{this.polling=false;}}
 async start(config,settings,humanRank){log(config.name+' 起動要求：'+config.exe);await this.bridge.call('start',{...config,matchMode:true,matchSettings:settings});if(!this.alive)return;this.timer=setInterval(()=>this.poll(),50);const [name,commands]=await this.command(['name','list_commands']);if(!/katago/i.test(name))throw Error('KataGo専用です。選択したエンジン：'+name);this.cancellable=commands.split(/\s+/).includes('kata-search_analyze_cancellable');for(const c of ['kata-genmove_analyze','kata-set-param','kata-set-rules','set_position','set_free_handicap'])if(!commands.split(/\s+/).includes(c))throw Error('必要なGTP命令がありません：'+c);await this.applyHumanRank(humanRank,commands);log(config.name+' 起動完了（相手の手番中の思考なし）');log('対局条件：'+JSON.stringify(settings));}
 async applyHumanRank(profile,commands){
  if(!profile)return;
  if(!humanRanks.has(profile.replace(/^preaz_/,'rank_')))throw Error('人間型AIの棋力を選び直してください。');
  if(!commands.split(/\s+/).includes('kata-get-models'))throw Error('このKataGoでは人間型モデルを確認できません。「CFGの設定を使う」を選ぶか、対応版を登録してください。');
  const [models]=await this.command(['kata-get-models']);
  if(!JSON.parse(models).some(model=>model.usesHumanSLProfile===true))throw Error('選択したエンジンに人間型モデルが読み込まれていません。通常のAIは「CFGの設定を使う」で対局できます。');
  await this.command(['kata-set-param humanSLProfile '+profile]);
  log(this.session+' humanSLProfile = '+profile);
 }
 async sync(q){const base=JSON.stringify([q.boardXSize,q.rules,q.komi,q.initialStones,q.initialHandicap]);
  const old=this.position;
  if(!old||old.base!==base||old.moves.length>q.moves.length||old.moves.some((m,i)=>JSON.stringify(m)!==JSON.stringify(q.moves[i]))){await this.command(KifuGTP.positionCommands(q));}
  else {const delta=q.moves.slice(old.moves.length).map(m=>'play '+m[0]+' '+m[1]);if(delta.length)await this.command(delta);}
  this.position={base,moves:q.moves.map(m=>m.slice())};
 }
 played(color,move){this.position.moves.push([color,move.toLowerCase()==='pass'?'pass':move.toUpperCase()]);}
 async command(commands){if(this.error)throw this.error;try{return await this.bridge.commands(commands);}catch(e){throw this.error||e;}}
 async interrupt(){
  if(!this.alive)return;
  this.estimateContext=null;
  if(this.searching&&!this.cancellable){await this.stop();return;}
  await this.command(['stop']);
  this.position=null; // The cancelled result must never become a move; replay the actual record.
 }
 async stop(){this.alive=false;clearInterval(this.timer);await this.bridge.call('stop');}
}
let releaseError=null;
async function release(){const old=workers;workers=[];const outcomes=await Promise.allSettled(old.map(w=>w.stop()));releaseError=outcomes.find(r=>r.status==='rejected')?.reason||null;}
async function halt(next,message,retain=next==='paused'){const timedOut=stopClock();if(timedOut){api.matchInfo({RE:(timedOut==='B'?'W':'B')+'+T'});expected=snapshot();updateSgf();next='finished';message=(timedOut==='B'?'黒':'白')+'の時間切れです。';retain=false;}epoch++;phase='stopping';controls();if(retain){const outcomes=await Promise.allSettled(workers.map(w=>w.interrupt()));releaseError=outcomes.find(r=>r.status==='rejected')?.reason||null;if(releaseError){const reason=releaseError;await release();releaseError=reason;}}else await release();phase=next;busy=false;status(message);controls();}
async function fail(e,token){if(token!==epoch)return;const message=errorText(e);log(message);choosingStart=false;await halt('paused','対局を中断しました：'+message,false);$('match-log').closest('details').open=true;}
async function boot(resume){if(locked()||choosingStart||window.KifuEstimate?.busy)return;let token;choosingStart=true;unlockClockAudio();
 if(!resume&&!window.KifuRemote&&['black','white'].some(side=>$('match-'+side).value==='current')&&!KifuAnalysisControl.config().exe){try{await KifuAnalysisControl.offerSetup();}finally{choosingStart=false;}return;}
 try{
  if(window.KifuRemote)throw Error('対局はWindows版またはPCのローカル起動で利用してください。');let s=snapshot();if(resume){if(!expected||key(s)!==key(expected))throw Error('中断後に局面が変わりました。「対局開始」で始め直してください。');}
  else{players={B:selection('black'),W:selection('white')};rules=$('match-rules').value;const komiField=$('match-komi');if(komiField.value===''||!Number.isFinite(komiField.valueAsNumber)||!komiField.checkValidity())throw Error('コミを0.5刻みの数値で入力してください。');const senban=$('match-kind').value==='senban',matchKomi=senban?'0.5':String(komiField.valueAsNumber);const threshold=$('match-resign-threshold'),turns=$('match-resign-turns'),minimum=$('match-resign-min-moves');if(!bothHuman()&&(!minimum.checkValidity()||minimum.value===''||(!usesStones()&&(!threshold.checkValidity()||!turns.checkValidity()||!threshold.value||!turns.value))))throw Error('投了条件を入力してください。');resignPolicy={enabled:$('match-auto-resign').checked,threshold:Number(threshold.value)/100,turns:Number(turns.value),minMoves:Number(minimum.value),handicap:usesStones(),handicapCount:!usesStones()?0:$('match-kind').value==='free'?Number(GoSgf.parse(s.sgf).root.props.HA?.[0]||0):Number($('match-handicap').value),allowHandicap:$('match-handicap-resign').value==='true'};resignCounts={B:0,W:0};const free=$('match-kind').value==='free';if(free){const r=GoSgf.parse(s.sgf).root;if(!r.props.XIGFREEHANDICAP||r.children.length||r.props.AW?.length||resignPolicy.handicapCount<2)throw Error('自由置碁は黒石を2個以上配置してから開始してください。');}if(!free&&GoExport.hasRecord(GoSgf.parse(s.sgf).root)){const choice=await askStart();if(choice!=='clear'&&choice!=='keep')return;if(choice==='clear')api.matchReset();s=snapshot();}const root=GoSgf.parse(s.sgf).root;const target=resignPolicy.handicap?resignPolicy.handicapCount:0;if(Number(root.props.HA?.[0]||0)!==target||(!free&&root.props.XIGFREEHANDICAP)||(senban&&(root.props.AB||root.props.AW||root.props.PL?.[0]==='W'))){if(GoExport.hasRecord(root)&&!(await KifuDialogs.confirm('選択した対局形式で新しい盤面を作成します。現在の棋譜を置き換えますか？',{accept:'盤面を作成'})))return;api.matchSetup(target);s=snapshot();}const setup=A.plan(s,rules,{seconds:1},false)[0].request;if(target&&(setup.initialHandicap!==target||setup.initialStones.length!==target||setup.initialStones.some(x=>x[0]!=='B')))throw Error('置碁の置き石情報が一致しません。盤面をクリアして開始してください。');api.matchInfo({KM:matchKomi,XIGSENBAN:senban?'1':'',PB:players.B.name,PW:players.W.name,GN:$('match-game-name').value.trim()||GoSgf.parse(s.sgf).root.props.GN?.[0]||(window.KifuI18n?.t(bothHuman()?'人間同士の対局':'KataGo対局')||(bothHuman()?'人間同士の対局':'KataGo対局')),RU:rules==='japanese'?'Japanese':'Chinese',RE:'',DT:new Date().toLocaleDateString('sv-SE')});s=snapshot();resignPolicy.enabled=$('match-auto-resign').checked;passes=A.positionAt(s).state.last?.point===null?1:0;added=0;playedHistory=[];expected=snapshot();updateSgf();}
  if(!resume)window.dispatchEvent(new CustomEvent('kifu-match-start',{detail:{blackHuman:players.B.human,whiteHuman:players.W.human}}));
  if(!resume)await release();else workers=workers.filter(w=>w.alive);phase='starting';busy=true;token=++epoch;controls();$('match-score').hidden=true;status(resume&&workers.some(w=>w.alive)?'対局を再開しています。':bothHuman()?'人間同士の対局を開始します。':'対局用KataGoを起動しています。解析用とは別のエンジンを使用します。初回はチューニングに時間がかかる場合があります。');
  await KifuAnalysisControl.suspend();if(token!==epoch)return;
  // Separate engines even for identical profiles: keep each AI's own evaluation history.
  for(const color of ['B','W']){const p=players[color];if(p.human)continue;if(resume&&p.worker?.alive&&!p.worker.error)continue;const w=new Worker(color==='B'?'black':'white');workers.push(w);p.worker=w;await w.start(p.config,M.engineSettings(resignPolicy,p.seconds,p.visits,s.size),p.humanRank);if(token!==epoch)return;}
  phase='playing';busy=false;choosingStart=false;if(!resume&&(players.B.clock||players.W.clock))window.KifuClockWindow.open().catch(e=>log(errorText(e)));$('match-settings').open=false;window.dispatchEvent(new Event('kifu-match-ready'));controls();await advance(token);
 }catch(e){if(token===undefined){const message=errorText(e);log(message);status(message,true);return;}await fail(e,token);}finally{choosingStart=false;}
}
async function advance(token){if(token!==epoch||phase!=='playing')return;
 try{const s=snapshot();if(key(s)!==key(expected))throw Error('対局中に局面が変わりました。');if(added>=2000){await halt('paused','2000手に達したため中断しました。');return;}const color=turn(),p=players[color];if(p.human){busy=false;status((color==='B'?'● 黒番':'○ 白番')+'：あなたの手番です。盤上をクリックしてください。');controls();startClock(color);return;}
  busy=true;status((color==='B'?'● 黒番':'○ 白番')+' '+p.name+' 思考中（'+(p.seconds===0?'時間無制限':p.seconds+'秒以内')+'／'+(p.visits===0?'訪問数無制限':p.visits+'訪問')+'）');controls();
  const q=A.plan(s,rules,{seconds:1},false)[0].request;
  // Reconstruct the complete selected history, including captures and ko; never send only visible stones.
  await p.worker.sync(q);if(token!==epoch)return;
  await p.worker.command(M.limits(p.seconds,p.visits));
  const allowed=(resignPolicy.handicap?resignPolicy.allowHandicap:$('match-auto-resign').checked)&&A.positionAt(s).state.move>=resignPolicy.minMoves;await p.worker.command(['kata-set-param allowResignation '+allowed]);if(token!==epoch)return;
  p.worker.estimateContext={snapshot:s,color,name:p.name,token};let raw;p.worker.searching=true;try{[raw]=await p.worker.command([(p.worker.cancellable?'kata-search_analyze_cancellable':'kata-genmove_analyze')+' '+color+' 10 rootInfo true']);}finally{p.worker.searching=false;}if(token!==epoch)return;const {move,evaluation}=M.parseMove(raw);
  if(evaluation){window.dispatchEvent(new CustomEvent('kifu-match-evaluation',{detail:{color,snapshot:s,index:s.index,move:A.positionAt(s).state.move,result:{rootInfo:{...evaluation,visits:0},moveInfos:[]}}}));const b=M.view(evaluation,'B'),w=M.view(evaluation,'W');$('match-evaluation').hidden=false;$('match-evaluation').textContent='黒 '+(b.winrate*100).toFixed(1)+'％／'+b.scoreLead.toFixed(1)+'目　白 '+(w.winrate*100).toFixed(1)+'％／'+w.scoreLead.toFixed(1)+'目（'+(color==='B'?'黒':'白')+'AIの着手前評価）';}
  if(/^resign$/i.test(move)){await finish((color==='B'?'W':'B')+'+R',p.name+'が投了しました。');return;}
  if(p.worker.cancellable){await p.worker.command(['play '+color+' '+move]);if(token!==epoch)return;}
  p.worker.played(color,move);
  const point=A.point(move.toUpperCase()==='PASS'?'pass':move.toUpperCase(),s.size);(await apply(point,s));if(token!==epoch)return;log((color==='B'?'黒':'白')+' '+move);busy=false;
  if(passes>=2){await finish('', '２回連続のパスで終局しました。地合い計算で死に石・セキを指定してください。');return;}
  controls();setTimeout(async ()=>(await advance(token)),80);
 }catch(e){await fail(e,token);}
}
async function apply(point,s){const entry={snapshot:s,color:turn(),passes,added,remaining:{B:players.B.remaining,W:players.W.remaining},clocks:{B:players.B.clock?{...players.B.clock}:null,W:players.W.clock?{...players.W.clock}:null}};await api.matchPlay(point,s,rules);if(players.B.human||players.W.human)playedHistory.push(entry);passes=point===null?passes+1:0;added++;expected=snapshot();updateSgf();}
async function humanMove(point){if(!humanTurn())return;clockTick();if(!humanTurn())return;const color=turn();if(stopClock()){await finish((color==='B'?'W':'B')+'+T',(color==='B'?'黒':'白')+'の時間切れです。');return;}const token=epoch;busy=true;controls();try{const s=snapshot();if(key(s)!==key(expected))throw Error('局面が変更されました。');
 const plan=A.plan(s,rules,{seconds:1},false)[0],validator=workers[0];
 // Ask KataGo before committing human moves: this also enforces the selected ko/superko rule.
 status('着手を確認しています…');if(validator){await validator.sync(plan.request);if(token!==epoch)return;
 await validator.command(['play '+plan.turn+' '+A.gtp(point,s.size)]);if(token!==epoch)return;validator.played(plan.turn,A.gtp(point,s.size));}
 (await apply(point,s));if(token!==epoch)return;if(players[color].clock)KifuClockCore.played(players[color].clock);else players[color].remaining=players[color].seconds*1000;if(passes>=2)await finish('','２回連続のパスで終局しました。地合い計算で死に石・セキを指定してください。');else await advance(token);
 }catch(e){if(token===epoch){busy=false;status(e.message,true);controls();if(workers.some(w=>w.error))await fail(e,token);else startClock(color);}}}

async function takeback(){
 if(takingBack||!['playing','paused'].includes(phase))return;
 const i=takebackIndex();if(i<0||!expected||key(snapshot())!==key(expected))return;
 takingBack=true;controls();
 try{await halt('paused','待ったのため対局を中断しています。');if(phase==='finished')return;const entry=playedHistory[i],old=expected;
  window.dispatchEvent(new Event('kifu-match-takeback'));api.matchRestore(entry.snapshot,old);playedHistory=playedHistory.slice(0,i);passes=entry.passes;added=entry.added;
  for(const color of ['B','W'])if(players[color].human){if(players[color].clock)players[color].clock=KifuClockCore.rewind(players[color].clock,entry.clocks?.[color]);else players[color].remaining=entry.remaining[color]??players[color].seconds*1000;}
  expected=snapshot();$('match-evaluation').hidden=true;updateSgf();log('待った：'+A.positionAt(expected).state.move+'手目へ戻りました。');
  // Retained workers replay the restored record without loading the model again.
  const out=['B','W'].find(c=>players[c].clock?.expired);if(out)await finish((out==='B'?'W':'B')+'+T',(out==='B'?'黒':'白')+'の時間切れです。');else await boot(true);
 }catch(e){status('待ったできません：'+e.message,true);}finally{takingBack=false;controls();}
}
$('match-takeback').onclick=takeback;
async function finish(result,message){if(result)api.matchInfo({RE:result});expected=snapshot();updateSgf();await halt('finished',message);$('match-score').hidden=!!result;}
$('match-start').onclick=async ()=>(await boot(false));$('match-resume').onclick=async ()=>(await boot(true));$('match-pause').onclick=()=>halt('paused','中断しました。同じ局面から再開できます。');$('match-end').onclick=async ()=>{if(!['playing','paused','starting'].includes(phase))return;await halt('paused','終了確認のため中断しました。');if(phase==='finished')return;if(await KifuDialogs.confirm('対局を終了しますか？棋譜はそのまま残ります。キャンセルした場合は中断状態となり、「再開」で続けられます。',{accept:'終了する'}))await halt('finished','対局を終了しました。棋譜を保存できます。');else status('終了をキャンセルしました。「再開」で対局を続けられます。');};$('match-pass').onclick=async ()=>(await humanMove(null));$('match-resign').onclick=async ()=>{if(!humanTurn())return;const color=turn();await halt('paused','投了確認のため中断しました。');if(phase==='finished')return;if(await KifuDialogs.confirm('投了しますか？キャンセルした場合は「再開」で対局を続けられます。',{accept:'投了する'}))await finish((color==='B'?'W':'B')+'+R','投了により終局しました。');else status('投了をキャンセルしました。「再開」で対局を続けられます。');};$('match-score').onclick=()=>$('score').click();$('match-save').onclick=async()=>{if(locked())await halt('paused','保存のため中断しました。保存後に再開できます。');try{updateSgf();const savedSnapshot=api.peekAnalysisSnapshot();const name=GoSgf.parse(api.peekAnalysisSnapshot().sgf).root.props.GN?.[0]||(window.KifuI18n?.t('対局棋譜')||'対局棋譜');const saved=await GoExport.save(new Blob([$('match-sgf').value],{type:'application/x-go-sgf;charset=utf-8'}),name.replace(/[\\/:*?"<>|]/g,'_')+'.sgf');if(saved)api.matchSaved(savedSnapshot);}catch(e){status(e.message,true);}};
window.addEventListener('kifu-record-replaced',()=>{
 $('match-settings').open=true;
 if(choosingStart||locked())return;
 stopClock();epoch++;phase='idle';players=null;expected=null;busy=false;passes=0;added=0;playedHistory=[];resignCounts={B:0,W:0};
 for(const id of ['match-black-name','match-white-name','match-game-name','match-sgf'])$(id).value='';
 $('match-log').textContent='';$('match-evaluation').textContent='';$('match-evaluation').hidden=true;$('match-score').hidden=true;
 status('対局者を選び「対局開始」を押してください。');controls();
});
// Permit navigation between panels and display-only controls, while blocking game-changing shortcuts.
const allowed=e=>!!e.target.closest('#simple-menu>details>summary, .language-switch, #simple-estimate, #simple-match-pause, #simple-return, #simple-panel-close, #simple-menu button[data-safe-display], #pane-match, #estimate-open, #graph-visible, .graph-toggle,  .workspace-tabs, .coordinate-choice, .canvas-wrap, #numbers, .recent-label, #rotate-left, #rotate-right, #rotate-reset, #match-save, #save, #workspace-save, #about-open, footer, .guide-top');
for(const type of ['click','pointerdown','change','input','wheel','keydown','paste','drop'])document.addEventListener(type,e=>{if(!locked()||e.target.closest('dialog[open]'))return;if(type==='keydown'){if(e.key==='Tab'||window.KifuInteraction.blocksShortcuts(e.target))return;if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&['m','c'].includes(e.key.toLowerCase()))return;if(e.target.closest('.language-switch, .workspace-tabs, #simple-menu>details>summary, #simple-estimate, #simple-match-pause, #simple-return, #simple-panel-close, #simple-menu button[data-safe-display]'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();halt('paused','中断しました。');return;}if(e.target.closest('#pane-match')&&['Tab','Enter',' '].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();return;}if((type==='wheel'&&e.target.closest('.canvas-wrap'))||!allowed(e)){e.preventDefault();e.stopImmediatePropagation();}},true);
window.KifuMatch={pauseForEstimate:async()=>{if(['playing','starting'].includes(phase))await halt('paused','推定値の計算のため中断しました。「再開」で対局を続けられます。');if(releaseError)throw Error('対局用エンジンの停止を確認できません：'+errorText(releaseError));},get locked(){return locked();},humanMove,get phase(){return phase;},get players(){return players?{B:{human:players.B.human,name:players.B.name},W:{human:players.W.human,name:players.W.name}}:null;},get epoch(){return epoch;}};
window.addEventListener('kifu-estimate-state',controls);
handicapDefault(true);
window.addEventListener('pagehide',()=>{epoch++;for(const w of workers)w.stop().catch(()=>{});});controls();updateSgf();
})();
