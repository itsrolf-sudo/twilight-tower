import {renderSettings,renderLimits,setRenderSetting,resetRenderSettings} from './render-settings.js';
export function installRenderControls(parent,onChange,report){
 if(!parent)return;
 parent.style.maxHeight='88vh';parent.style.overflowY='auto';
 const panel=document.createElement('details');panel.id='render-tuning';panel.style.cssText='text-align:left;margin:14px 0;border:1px solid #53666c;padding:10px;max-height:38vh;overflow:auto';
 const summary=document.createElement('summary');summary.textContent='Rendering controls';panel.append(summary);
 const inputs=new Map();
 const labels={amplitude:'Wave amplitude',wind:'Wind direction (degrees)',roughness:'Water roughness',absorption:'Water absorption',foam:'Foam intensity',sunlight:'Sunlight intensity',atmosphere:'Atmospheric density',exposure:'Exposure',reflection:'Reflection size (0 = automatic)'};
 const notify=()=>onChange?.();
 for(const [key,label]of Object.entries(labels)){
  const row=document.createElement('label');row.style.cssText='display:block;margin-top:10px;font-size:14px';row.textContent=label+' ';
  const output=document.createElement('output'),input=document.createElement('input');input.type='range';input.min=renderLimits[key][0];input.max=renderLimits[key][1];input.step=key==='wind'?1:key==='reflection'?64:.005;input.value=renderSettings[key];input.style.cssText='display:block;width:100%';input.setAttribute('aria-label',label);
  output.textContent=input.value;input.oninput=()=>{setRenderSetting(key,input.value);output.textContent=String(renderSettings[key]);notify();};inputs.set(key,{input,output});row.append(output,input);panel.append(row);
 }
 const row=document.createElement('label');row.textContent='Depth water & film pass ';row.style.cssText='display:block;margin:12px 0;font-size:14px';
 const mode=document.createElement('select');for(const [value,text]of[['auto','Auto — measured GPU headroom'],['on','On — test on this device'],['off','Off']]){const option=document.createElement('option');option.value=value;option.textContent=text;mode.append(option);}mode.value=renderSettings.depthWater;mode.onchange=()=>{setRenderSetting('depthWater',mode.value);notify();};row.append(mode);panel.append(row);
 const status=document.createElement('small');status.style.display='block';panel.append(status);
 const refresh=()=>{const r=report?.()??{};status.textContent=`Last gameplay depth water: ${r.depthWaterActive?'active':'direct rendering'} · GPU: ${r.gpuTimingSupported?'timing available':'unavailable; Auto stays off'} · target 16.67 ms`;};panel.ontoggle=refresh;
 const reset=document.createElement('button');reset.type='button';reset.className='secondary';reset.textContent='Reset rendering';reset.onclick=()=>{resetRenderSettings();for(const [key,{input,output}]of inputs){input.value=renderSettings[key];output.textContent=input.value;}mode.value=renderSettings.depthWater;notify();refresh();};
 const exportButton=document.createElement('button');exportButton.type='button';exportButton.className='secondary';exportButton.textContent='Download performance report';exportButton.onclick=()=>{const data={settings:{...renderSettings},measured:report?.()??null,userAgent:navigator.userAgent,capturedAt:new Date().toISOString()};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='twilight-render-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 panel.append(reset,exportButton);panel.addEventListener('keydown',e=>e.stopPropagation());parent.append(panel);
}
