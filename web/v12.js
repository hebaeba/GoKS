/* Hardware-based and manual backend selection and repeatable speed measurements. */
(function(root){
 const names={eigen:'Eigen CPU',eigenavx2:'Eigen AVX2',opencl:'OpenCL',directml:'DirectML',openvino:'OpenVINO GPU',gfx103X:'ROCm gfx103X',gfx110X:'ROCm gfx110X',gfx1151:'ROCm gfx1151',gfx120X:'ROCm gfx120X'};
 function recommend({gpu=[],avx2=false}={}){
  const devices=gpu.join(' ');
  if(/NVIDIA|GeForce/i.test(devices))return 'opencl';
  for(const [rx,key] of [[/Radeon.*RX\s*9\d{3}/i,'gfx120X'],[/Radeon.*RX\s*7\d{3}/i,'gfx110X'],[/Radeon.*RX\s*6\d{3}/i,'gfx103X'],[/Radeon.*80[56]0S/i,'gfx1151'],[/Radeon.*7[68]0M/i,'gfx110X']])if(rx.test(devices))return key;
  if(/Intel.*(Arc|Iris Xe)/i.test(devices))return 'openvino';
  if(/Radeon|Intel.*UHD/i.test(devices))return 'directml';
  return avx2?'eigenavx2':'eigen';
 }
 function measure(previous,visits){
  if(!Number.isFinite(visits)||visits<=0)throw Error('Invalid visit count');
  const samples=[...previous.slice(-2),Math.round(visits/5)];
  return {samples,median:samples.length===3?[...samples].sort((a,b)=>a-b)[1]:null};
 }
 function supports(version){
  const m=String(version).match(/(?:^|\s)v?(\d+)\.(\d+)(?:\.|\b)/i);
  return !!m&&(+m[1]>1||(+m[1]===1&&+m[2]>=19));
 }
 const api={names,recommend,measure,supports};
 if(typeof module!=='undefined')module.exports=api;else root.GoKS12=api;
})(globalThis);
