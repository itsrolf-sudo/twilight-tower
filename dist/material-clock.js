// Different effects intentionally use different uniforms; never assume one exists.
export function updateMaterialClocks(materials,time){for(const material of materials){const uniforms=material.userData?.shader?.uniforms;if(!uniforms)continue;for(const name of ['billboardTime','bannerTime','facadeTime'])if(uniforms[name])uniforms[name].value=time;}}
