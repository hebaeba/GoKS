/* Manual backend selection and repeatable speed measurements. */
(function(root){
 const names={eigen:'Eigen CPU',eigenavx2:'Eigen AVX2',opencl:'OpenCL',directml:'DirectML',openvino:'OpenVINO GPU',gfx103X:'ROCm gfx103X',gfx110X:'ROCm gfx110X',gfx1151:'ROCm gfx1151',gfx120X:'ROCm gfx120X'};
 function measure(previous,visits){
  if(!Number.isFinite(visits)||visits<=0)throw Error('Invalid visit count');
  const samples=[...previous.slice(-2),Math.round(visits/5)];
  return {samples,median:samples.length===3?[...samples].sort((a,b)=>a-b)[1]:null};
 }
 function supports(version){
  const m=String(version).match(/(?:^|\s)v?(\d+)\.(\d+)(?:\.|\b)/i);
  return !!m&&(+m[1]>1||(+m[1]===1&&+m[2]>=19));
 }
 const api={names,measure,supports};
 if(typeof module!=='undefined')module.exports=api;else root.GoKS12=api;
})(globalThis);
