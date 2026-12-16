const test = require('node:test');
const assert = require('node:assert/strict');
const {Bridge,positionCommands} = require('../web/gtp.js');
const A = require('../web/analysis-core.js');
const R = require('../web/engine.js');

test('A position change before the analysis acknowledgement releases the next job', async () => {
  const sent = [];
  const bridge = new Bridge(async (action, {commands}) => {
    sent.push(...commands);
    for (const line of commands) {
      if (/ kata-analyze | stop$/.test(line)) continue;
      bridge.line('=' + line.split(' ')[0]);
      bridge.line('');
    }
  });
  const query = {boardXSize:19, boardYSize:19, rules:'japanese', komi:0, moves:[]};
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const stop = id => bridge.send({action:'terminate',terminateId:id});
  try {
    bridge.send({...query,id:'old'});
    await flush();
    const first = sent.at(-1);
    assert.match(first,/ kata-analyze /);
    stop('old');
    bridge.send({...query,id:'latest',moves:[['B','Q16']]});
    bridge.line('=' + first.split(' ')[0]);
    assert.equal(sent.filter(line => line.endsWith(' stop')).length,1);
    bridge.line('');
    bridge.line('=' + sent.at(-1).split(' ')[0]);
    bridge.line('');
    await flush();
    assert.equal(bridge.current.query.id,'latest');
    assert.match(sent.at(-1),/ kata-analyze W /);
    bridge.line('=' + sent.at(-1).split(' ')[0]);
    bridge.line('info move D4 visits 8 winrate 0.5 scoreMean 0 order 0 pv D4');
    assert.equal(bridge.events.at(-1).data.id,'latest');
    bridge.line('');
    await bridge.queue;
    assert.equal(bridge.pending.size,0);
  } finally { bridge.reset(); }
});

test('Live analysis follows a 600-move variation including captures', () => {
  let state = R.position(19), seed = 47, line = '';
  const path = [1];
  for (let i = 0; i < 600; i++) {
    seed = (seed * 16807) % 2147483647;
    let next;
    for (let n = 0; n < 361; n++) {
      const point = (seed + n) % 361;
      if (state.board[point]) continue;
      try { next = R.play(state,point,state.turn); break; } catch {}
    }
    assert.ok(next);
    line += (state.turn === R.BLACK ? ';B' : ';W') + '[' + R.encode(next.last.point,19) + ']';
    state = next;
    if (i) path.push(0);
  }
  const snapshot = {sgf:'(;SZ[19]KM[0](;B[aa])('+line+'))',size:19,komi:0,path,index:600};
  for (const index of [1,150,300,450,599,600]) {
    const [item] = A.plan({...snapshot,index},'japanese',{infinite:true},false);
    assert.equal(positionCommands(item.request).filter(c => c.startsWith('play ')).length,index);
  }
  const before = {...snapshot, path:path.slice(0,599),index:599};
  assert.equal(A.rebaseResults(before,snapshot,new Map([[599,{index:599}]])).size,1);
});
