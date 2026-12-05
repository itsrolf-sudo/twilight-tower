import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

// Baked light footprints share one material. Their brightness follows the lens
// pulse while the depth buffer masks the spill behind solid hardware.
export function containerGlow(color){
 const pieces=[],power={value:0};
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color(color)},power},
  vertexShader:`varying vec2 patch;varying float strength;attribute float gain;
   void main(){patch=uv*2.-1.;strength=gain;vec4 p=vec4(position,1.);
   #ifdef USE_INSTANCING
    p=instanceMatrix*p;
   #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;}`,
  fragmentShader:`uniform vec3 tint;uniform float power;varying vec2 patch;varying float strength;
   void main(){float r=dot(patch,patch);
    float halo=(.52*exp(-4.2*r)+.48*exp(-1.65*r))*(1.-smoothstep(.64,1.,r));
    gl_FragColor=vec4(tint,halo*strength*power);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 function patch(x,y,z,w,h,yaw,gain,horizontal=false){
  const spread=horizontal?1.55:1.38;
  const g=new T.PlaneGeometry(w*spread,h*spread);
  if(horizontal)g.rotateX(-Math.PI/2);
  g.rotateY(yaw);g.translate(x,y,z);
  g.setAttribute('gain',new T.Float32BufferAttribute(new Float32Array(4).fill(gain),1));pieces.push(g);
 }
 function finish(parent,matrices){
  const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());
  const mesh=matrices?new T.InstancedMesh(g,material,matrices.length):new T.Mesh(g,material);
  if(matrices)matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.name='Container lens glow and surface spill';parent.add(mesh);
 }
 return {patch,finish,power};
}
