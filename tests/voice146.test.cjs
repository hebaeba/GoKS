const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('fs').readFileSync(require.resolve('../web/match.js'),'utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test('Clock announcements, deduplication, cancellation, mute and missing voice',()=>{
 const calls=[],els={},$=id=>els[id]??={options:[{},{},{},{}],setAttribute(){},replaceChildren(...a){this.selectedIndex=a.length?0:-1}};
 const ctx={$,window:{KifuI18n:{language:'ja'},addEventListener(){},speechSynthesis:{
 getVoices:()=>['ja-JP','en-US'].map(lang=>({lang,localService:true,voiceURI:lang})),
 speak(u){calls.push(u.text);u.onstart()},cancel(){calls.push('stop')}}},
 SpeechSynthesisUtterance:class{constructor(text){this.text=text}},Option:class{},clearTimeout,setTimeout,clearInterval,
 beep(){calls.push('beep')},settleClock(){return false},clockTimer:null,clock:{color:'B'},players:{B:{clock:{system:'byoyomi',main:0,periods:2}}}};
 vm.runInNewContext(part('let clockSound=', 'function unlockClockAudio')+part('// Speech is driven','function beep(')+part('function stopClock()', 'function startClock(')+
 'this.tick=clockTick;this.stop=stopClock;this.mute=()=>clockSound=false;this.refresh=refreshSpeech;',ctx);
 const step=n=>{ctx.players.B.clock.left=n*1000;ctx.tick();ctx.tick()};
 [241,240,180,120,60,50,40,30,11,10,9,8,7,6,5,4,3,2,1].forEach(step);
 ctx.stop();assert.equal(calls.at(-1),'stop');
 assert.deepEqual(calls.filter(x=>x!=='stop'),'残り4分 残り3分 残り2分 残り1分 いち に さん よん ご ろく なな はち きゅう じゅう'.split(' '));
 ctx.clock={color:'B'};ctx.window.KifuI18n.language='en';ctx.refresh();step(120);step(60);step(10);step(1);
 assert.deepEqual(calls.filter(x=>x!=='stop').slice(-4),['2 minutes left','1 minute left','one','ten']);
 ctx.window.speechSynthesis.getVoices=()=>[];ctx.refresh();step(9);assert.equal(calls.at(-1),'beep');
 const count=calls.length;ctx.mute();step(8);assert.equal(calls.length,count);
});
