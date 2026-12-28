const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require.resolve('../web/match.js'),'utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const win={};
vm.runInNewContext(fs.readFileSync(require.resolve('../web/clock-audio.js'),'utf8'),{window:win});
const {clips,rate}=win.GoKSClockAudio;
const ids=['m4','m3','m2','m1',...Array.from({length:10},(_,i)=>String(i+1))];
test('Built-in Japanese and English clock audio, independent of OS voices',()=>{
 assert.doesNotMatch(src,/speechSynthesis|SpeechSynthesisUtterance|clock-speaker/);
 assert.match(src,/対局時計の音/);
 assert.equal(new Set(Object.values(clips)).size,28);
 for(const lang of ['ja','en'])for(const id of ids){
  const bytes=Buffer.from(clips[lang+'-'+id],'base64');
  const duration=bytes.length/(2*rate);
  assert.equal(bytes.length%2,0);
  assert.ok(duration>0.1 && duration<(id.startsWith('m')?2.5:0.79),lang+id);
  assert.ok(bytes.some(v=>v!==0));
 }
});
test('Clock cues follow language, respect overrides, stop immediately and never queue',()=>{
 const calls=[],els={},$=id=>els[id]??={options:[{},{},{},{}]};
 const events={},window={...win,KifuI18n:{language:'ja'},addEventListener(k,f){events[k]=f}};
 let key;
 const audio={createBuffer(c,len,r){assert.equal(r,rate);return {key,getChannelData(){return new Float32Array(len)}}},
 createBufferSource(){return {playbackRate:{},connect(){},disconnect(){},start(){calls.push(this.buffer.key)},stop(){calls.push('stop');this.onended()}}}};
 const ctx={$,window,audio,atob(s){key=Object.keys(clips).find(k=>clips[k]===s);return atob(s)},clearInterval,
 beep(){calls.push('beep')},settleClock(){return false},clockTimer:null,clock:{color:'B'},players:{B:{clock:{system:'byoyomi',main:0,periods:2}}}};
 vm.runInNewContext(part('let clockSound=', 'function unlockClockAudio')+part('// Clock cues','function beep(')+part('function stopClock()', 'function startClock(')+
 'audioContext=audio;this.tick=clockTick;this.stop=stopClock;this.mute=()=>clockSound=false;',ctx);
 const step=n=>{ctx.players.B.clock.left=n*1000;ctx.tick();ctx.tick()};
 for(const lang of ['ja','en']){
  window.KifuI18n.language=lang;events['kifu-language-change']();calls.length=0;
  [241,240,180,120,60,50,40,30,11,10,9,8,7,6,5,4,3,2,1].forEach(step);
  assert.deepEqual(calls.filter(x=>x!=='stop'),ids.map(i=>lang+'-'+i));
 }
 ctx.stop();assert.equal(calls.at(-1),'stop');ctx.clock={color:'B'};
 const mode=$('clock-mode');
 mode.value='ja';mode.onchange();step(10);assert.equal(calls.at(-1),'ja-1');
 window.KifuI18n.language='ja';mode.value='en';mode.onchange();step(9);assert.equal(calls.at(-1),'en-2');
 mode.value='beep';mode.onchange();step(8);assert.equal(calls.at(-1),'beep');
 const count=calls.length;ctx.mute();step(7);assert.equal(calls.length,count);
});
