// One bounded configuration feeds CPU physics and GPU uniforms. No rebuild on input.
export const renderDefaults=Object.freeze({amplitude:1,wind:0,roughness:.075,absorption:1,foam:.65,sunlight:1,atmosphere:1,exposure:1.15,reflection:0,depthWater:'auto'});
export const renderSettings={...renderDefaults};
export const renderLimits={amplitude:[0,1.5],wind:[-180,180],roughness:[.035,.18],absorption:[.2,3],foam:[0,1.5],sunlight:[.3,1.5],atmosphere:[.2,2],exposure:[.6,1.8],reflection:[0,512]};
export const oceanUniforms={oceanAmplitude:{value:1},oceanWind:{value:[1,0]},waterRoughness:{value:.075},absorptionScale:{value:1},foamIntensity:{value:.65},atmosphereScale:{value:1}};
export function setRenderSetting(key,value){
 if(key==='depthWater'){if(!['auto','on','off'].includes(value))return false;renderSettings[key]=value;return true;}
 if(!renderLimits[key]||!Number.isFinite(Number(value)))return false;
 const [min,max]=renderLimits[key];renderSettings[key]=Math.max(min,Math.min(max,Number(value)));
 if(key==='reflection')renderSettings[key]=[0,128,192,256,384,512].reduce((a,b)=>Math.abs(b-value)<Math.abs(a-value)?b:a,0);
 const s=renderSettings,angle=s.wind*Math.PI/180;
 oceanUniforms.oceanAmplitude.value=s.amplitude;oceanUniforms.oceanWind.value[0]=Math.cos(angle);oceanUniforms.oceanWind.value[1]=Math.sin(angle);
 oceanUniforms.waterRoughness.value=s.roughness;oceanUniforms.absorptionScale.value=s.absorption;oceanUniforms.foamIntensity.value=s.foam;oceanUniforms.atmosphereScale.value=s.atmosphere;return true;
}
export function resetRenderSettings(){for(const [k,v]of Object.entries(renderDefaults))setRenderSetting(k,v);}
