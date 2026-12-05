import * as T from './vendor/three.module.js';
// GPU-only 1x1 log-luminance meter. Adaptation is deliberately limited to ±15%.
export function createExposureMeter(renderer){
 const targets=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
 const uniforms={source:{value:null},previous:{value:null},response:{value:1}};
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D source,previous;uniform float response;
 void main(){float logLuma=0.,weight=0.;for(int y=0;y<5;y++)for(int x=0;x<5;x++){
 vec2 uv=vec2(.1)+vec2(float(x),float(y))*.2;
 float w=1.-.6*smoothstep(.15,.6,length(uv-vec2(.5,.45)));
 // Meter the playable scene more than the sky; bound isolated bulbs and sun glints.
 w*=mix(1.,.55,smoothstep(.65,.9,uv.y));
 vec3 c=texture2D(source,uv).rgb;logLuma+=log(clamp(dot(c,vec3(.2126,.7152,.0722)),.025,2.))*w;weight+=w;
}
 float target=clamp(.16/exp(logLuma/max(weight,.001)),.85,1.15),old=texture2D(previous,vec2(.5)).r*2.;gl_FragColor=vec4(vec3(mix(old,target,response)*.5),1.);}`});
 const scene=new T.Scene(),camera=new T.Camera(),mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);let index=0,ready=false;
 return {update(source,dt){const old=renderer.getRenderTarget();uniforms.source.value=source;uniforms.previous.value=targets[index].texture;uniforms.response.value=ready?1-Math.exp(-Math.min(dt,.1)*.7):1;index=1-index;try{renderer.setRenderTarget(targets[index]);renderer.render(scene,camera);ready=true;return targets[index].texture;}finally{renderer.setRenderTarget(old);}},async prepare(){await renderer.compileAsync(scene,camera);},reset(){ready=false;},dispose(){targets.forEach(t=>t.dispose());geometry.dispose();material.dispose();}};
}
