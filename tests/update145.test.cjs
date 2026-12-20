const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../web/sgf.js'),A=require('../web/analysis-core.js'),M=require('../web/match-core.js');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../web/'+f+'.js'),'utf8');
function snap(root){return {size:+root.props.SZ[0],sgf:S.write(root),path:[],index:0,komi:+root.props.KM[0]};}
test('new even boards from 4 through 19 send size-specific komi to analysis',()=>{
 for(let n=4;n<=19;n++){
  const s=snap(S.newBoard(n));
  assert.equal(s.komi,n>=8?6.5:0);
  assert.equal(A.plan(s,'japanese',{seconds:1},false)[0].request.komi,s.komi);
 }
});
test('senban starts on an empty board with Black, survives match export, and sends KM 0.5 without handicap',()=>{
 for(let n=4;n<=19;n++){
  const s=snap(S.newBoard(n,'senban')),props=S.parse(M.sgf(s,S)).root.props;
  assert.equal(S.gameKind(props),'senban');assert.equal(props.AB,undefined);assert.equal(props.HA,undefined);
  assert.equal(A.positionAt(s).state.turn,1);
  const q=A.plan(s,'japanese',{seconds:1},false)[0].request;
  assert.equal(q.komi,.5);assert.equal(q.initialPlayer,'B');assert.equal(q.initialHandicap,0);assert.deepEqual(q.initialStones,[]);
 }
});
test('both selectors support senban and changing board size refreshes match komi',()=>{
 const src=read('match'),ui={};
 assert.match(read('app'),/option value="1">先番/);assert.match(src,/option value="senban">先番/);
 const $=id=>ui[id]??={closest:()=>({})};
 let current=snap(S.newBoard(19));
 const fn=Function('$','api','GoSgf','document', 'let choosingStart=false,resignToggle={};const locked=()=>false;'+src.slice(src.indexOf('let lastHandicap='),src.indexOf("$('match-free-place').onclick"))+';return {handicapDefault,usesStones};')($,{peekAnalysisSnapshot:()=>current},S,{querySelectorAll:()=>[]});
 for(const [n,k,v] of [[19,'even','6.5'],[7,'even','0'],[7,'senban','0.5'],[4,'senban','0.5'],[8,'even','6.5']]){
  current=snap(S.newBoard(n,k));fn.handicapDefault();
  assert.equal($('match-kind').value,k);assert.equal($('match-komi').value,v);assert.equal($('match-komi').readOnly,k==='senban');assert.equal(fn.usesStones(),false);
 }
 current=snap(S.parse('(;SZ[7]KM[9])').root);fn.handicapDefault(true);assert.equal($('match-komi').value,'9');
 current=snap(S.parse('(;SZ[19]HA[2]AB[pd][dp]PL[W]KM[0.5])').root);fn.handicapDefault(true);assert.equal(fn.usesStones(),true);assert.equal($('match-handicap').value,'2');
});
