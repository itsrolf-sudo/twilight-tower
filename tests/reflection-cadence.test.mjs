import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createCityReflectionProbe} from '../dist/city-reflection-probe.js';

let captures=0, target=null;
const originalTarget={name:'main'}, renderer={xr:{enabled:true},toneMapping:T.ACESFilmicToneMapping,localClippingEnabled:false,
 getRenderTarget:()=>target, setRenderTarget:t=>{target=t;},
 render(scene,camera){const sky=scene.getObjectByName('atmosphere-sky');assert(sky.material.fragmentShader.includes('gl_FragColor=vec4(color,0.);'),'reflection sky must leave the occlusion alpha clear');assert.equal(sky.material.transparent,false,'sky RGB must remain opaque despite mask alpha');for(const object of scene.children)if(object.isMesh&&object!==sky)assert.equal(object.material.opacity,1,'solid reflection proxies must block sunlight');captures++; assert.equal(camera.position.y,-view.position.y);assert.equal(target.width,192);}
};
target=originalTarget;
const uniforms={cityReady:{value:0},texMatrix:{value:new T.Matrix4()},reflection:{value:null}};
const probe=createCityReflectionProbe(renderer,[],{uniforms});
const view=new T.PerspectiveCamera(58,1.8,.1,22000),pos=new T.Vector3();
// Moving and bobbing raft camera, including the faster intro orbit.
for(let frame=0;frame<120;frame++){
 const t=frame/60;
 view.position.set(Math.sin(t)*30,8+Math.sin(t*2)*.3,40-t*9);
 view.lookAt(0,20,-100);
 probe.update(pos,t,true,view);
 assert.equal(captures,frame+1,'moving camera must capture every rendered frame');
 assert.equal(target,originalTarget);assert.equal(renderer.xr.enabled,true);
 assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping);assert.equal(renderer.localClippingEnabled,false);
 // Reflected landmark and its plane intersection must share current texture UV.
 const landmark=new T.Vector3(0,35,-100),fraction=view.position.y/(view.position.y+landmark.y);
 const water=view.position.clone().lerp(new T.Vector3(0,-35,-100),fraction);
 const a=new T.Vector4(...water.toArray(),1).applyMatrix4(uniforms.texMatrix.value);
 const b=new T.Vector4(...landmark.toArray(),1).applyMatrix4(uniforms.texMatrix.value);
 assert(Math.abs(a.x/a.w-b.x/b.w)<1e-6);assert(Math.abs(a.y/a.w-b.y/b.w)<1e-6);
}
const before=captures;probe.update(pos,119/60+.001,true,view);assert.equal(captures,before,'stationary view reuses capture');
view.fov=30;view.updateProjectionMatrix();probe.update(pos,119/60+.002,true,view);assert.equal(captures,before+1,'zoom immediately refreshes capture');
probe.update(pos,3,false,view);assert.equal(uniforms.cityReady.value,0);
probe.update(pos,3,true,view);assert.equal(uniforms.cityReady.value,1);
assert(!('previousReflection' in uniforms),'no ghosted camera-history texture');
console.log('PASS current-view captures during raft motion, intro orbit, zoom and quality toggle; stationary reuse and renderer state restoration');
let compiled=0;renderer.compileAsync=async()=>{compiled++;assert.equal(renderer.localClippingEnabled,true);assert.equal(renderer.toneMapping,T.NoToneMapping);};
await probe.prepare(pos,4,view);assert.equal(compiled,1);assert.equal(renderer.localClippingEnabled,false);assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping);assert.equal(uniforms.cityReady.value,1);
console.log('PASS reflection shader warmup and first capture complete before intro');

// A harbor camera more than 2.4 km offshore must still capture a waterfront
// blocker and the higher skyline behind it, including on the low preset.
for(const tier of ['high','low']){
 let geometry;
 const mock={...renderer,getClearAlpha:()=>0,setClearAlpha(){},async compileAsync(){},
  render(s,c){geometry=s.children.find(o=>o.isMesh&&o.visible&&o.layers.test(c.layers)&&o.geometry.attributes.position?.count===60)?.geometry;}};
 const buildings=[{x:0,z:-3500,w:54,d:50,h:40},{x:0,z:-3700,w:60,d:80,h:380}];
 const probe=createCityReflectionProbe(mock,buildings,{uniforms});probe.setQuality(tier);
 view.position.set(0,12,0);view.lookAt(0,45,-3500);
 await probe.prepare(pos,1,view);assert(geometry,'distant shoreline and tower retained in '+tier);
}
console.log('PASS offshore building occluders on both reflection paths');
