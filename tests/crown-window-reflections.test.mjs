import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createCrownWindowReflections} from '../dist/crown-window-reflections.js';
const scene=new T.Scene(),room=new T.Group(),player=new T.Group();room.position.set(300,0,-200);room.rotation.y=.8;scene.add(room,player,new T.HemisphereLight());
const glass=new T.MeshStandardMaterial({transparent:true,opacity:.095,side:T.DoubleSide}),pane=new T.Mesh(new T.PlaneGeometry(),glass),rail=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()),actor=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());room.add(pane,rail,new T.PointLight());player.add(actor);
const pass=createCrownWindowReflections(scene,room,glass,19.2),view=new T.PerspectiveCamera();let target=null,face=2,mip=1,draws=0;
const renderer={toneMapping:T.ACESFilmicToneMapping,shadowMap:{autoUpdate:true},xr:{enabled:true},autoClear:false,getRenderTarget:()=>target,getActiveCubeFace:()=>face,getActiveMipmapLevel:()=>mip,setRenderTarget(t,f=0,m=0){target=t;face=f;mip=m;},render(s,c){draws++;assert(!pane.visible,'no recursive glass');assert(c.layers.test(rail.layers));assert(c.layers.test(actor.layers));assert.equal(this.toneMapping,T.NoToneMapping);assert(!this.shadowMap.autoUpdate);assert.equal(c.far,28);}};
pass.update(renderer,view,player,0,'high',false);assert.equal(draws,0);
pass.update(renderer,view,player,0,'high',true);assert.equal(draws,6);assert.equal(pass.uniforms.crownRoomReady.value,1);assert(pane.visible);assert.equal(actor.layers.mask,1);assert.equal(target,null);assert.equal(face,2);assert.equal(mip,1);assert(renderer.xr.enabled&&renderer.shadowMap.autoUpdate);assert(!renderer.autoClear);assert.equal(scene.background,null);
const first=pass.uniforms.crownRoomMap.value;
for(let i=1;i<=5;i++){pass.update(renderer,view,player,i/10,'high',true);assert.equal(pass.uniforms.crownRoomMap.value,first,'incomplete cube must not be sampled');}
pass.update(renderer,view,player,.6,'high',true);assert.notEqual(pass.uniforms.crownRoomMap.value,first);assert.equal(draws,12);
const probe=pass.camera.position.clone().applyMatrix4(pass.uniforms.crownRoomInverse.value);assert(probe.distanceTo(new T.Vector3(0,20.75,0))<1e-8,'probe follows rotated/transformed room');
pass.update(renderer,view,player,1,'low',true);assert.equal(pass.targets[0].width,128);pass.update(renderer,view,player,2,'max',true);assert.equal(pass.targets[0].width,512);
const savedRender=renderer.render;renderer.render=()=>{throw Error('capture error');};assert.throws(()=>pass.update(renderer,view,player,3,'max',true));assert.equal(actor.layers.mask,1);assert(pane.visible);assert.equal(target,null);assert(renderer.xr.enabled&&renderer.shadowMap.autoUpdate);renderer.render=savedRender;
pass.update(renderer,view,player,4,'max',false);assert.equal(pass.uniforms.crownRoomReady.value,0);
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};glass.onBeforeCompile(shader,renderer);assert.equal(shader.uniforms.crownRoomMap,pass.uniforms.crownRoomMap);
console.log('PASS interior/player capture, nonrecursive glass, coherent six-face swaps, room transform, exit/quality lifecycle and renderer restoration');
