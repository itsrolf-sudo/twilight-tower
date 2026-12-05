// Render bounded, reusable effects at audio startup, never during a combat frame.
export function impactSamples(context){
 const make=(seconds,fn)=>{const b=context.createBuffer(1,Math.ceil(seconds*context.sampleRate),context.sampleRate),a=b.getChannelData(0);let low=0,mid=0,phase=0;for(let i=0;i<a.length;i++){const t=i/context.sampleRate,n=Math.random()*2-1;low+=.018*(n-low);mid+=.16*(n-mid);phase+=2*Math.PI*(42+75*Math.exp(-t*18))/context.sampleRate;a[i]=Math.tanh(fn(t,n,low,mid,phase))*.8;}return b;};
 const explosion=make(2.8,(t,n,low,mid,phase)=>{
  const attack=Math.min(1,t/.0015),crack=n*Math.exp(-t*52)*1.15;
  const shock=(mid*1.3+low*6.5)*Math.exp(-t*8.5);
  const boom=(Math.sin(phase)*.38+low*5)*Math.exp(-t*3.8);
  const debris=(mid-low)*Math.exp(-t*3.2)*(Math.sin(t*137)**10)*.75;
  const echo=(delay,decay)=>{const u=Math.max(0,t-delay);return t>delay?Math.min(1,u/.012)*Math.exp(-u*decay):0;};
  const reflections=low*(1.6*echo(.12,6)+1.1*echo(.29,4)+.65*echo(.48,2.8));
  const fade=Math.min(1,(2.8-t)/.15);
  return attack*(crack+shock+boom+debris+reflections)*fade;
 });
 const steps=Array.from({length:4},(_,j)=>make(.48,(t,n,low,mid)=>{const push=Math.min(1,t/.023)*Math.exp(-t*16),wash=Math.max(0,t-.055)*19*Math.exp(-Math.max(0,t-.055)*19),lift=Math.max(0,t-.19)*25*Math.exp(-Math.max(0,t-.19)*27),droplets=Math.sin(t*(143+j*13))**12;return low*3.8*push+(mid-low)*(.65*wash+.25*lift)+n*.05*droplets*wash;}));
 return {explosion,steps};
}
