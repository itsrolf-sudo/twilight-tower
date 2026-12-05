import {oceanUniforms} from './render-settings.js';
import {oceanWaveGLSL} from './ocean-waves.js';
import * as T from './vendor/three.module.js';

let tile;
export function oceanFoamTile(){
 if(!tile){
  tile=new T.TextureLoader().load('./assets/ocean/foam-cells.png');
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.anisotropy=4;
 }
 return tile;
}

export function createWakeMaterial(){
 return new T.ShaderMaterial({uniforms:{...oceanUniforms,cells:{value:oceanFoamTile()},clock:{value:0},intensity:{value:1}},transparent:true,depthWrite:false,
 vertexShader:`uniform float clock;attribute float wakeAge;varying float age;varying vec2 localUV;varying vec2 waterXZ;
 ${oceanWaveGLSL}
 void main(){vec4 pt=vec4(position,1.);
 #ifdef USE_INSTANCING
 pt=instanceMatrix*pt;age=wakeAge;
 #else
 age=(1.-uv.y)*.84;
 #endif
 pt=modelMatrix*pt;float h,c;vec3 n;
 sampleOcean(pt.xz,clock,h,n,c);pt.y=h+.028;localUV=uv;waterXZ=pt.xz;gl_Position=projectionMatrix*viewMatrix*pt;}`,
 fragmentShader:`uniform sampler2D cells;uniform float clock,intensity,foamIntensity;varying float age;varying vec2 localUV;varying vec2 waterXZ;
 void main(){vec2 q=(localUV-.5)*2.;vec3 f=texture2D(cells,waterXZ*vec2(.53,.67)+clock*vec2(.033,.041)).rgb;
 float edge=1.-smoothstep(.30,1.,dot(q,q)+.24*(f.b-.5));
 float froth=mix(smoothstep(.24,.77,f.r),f.g,age);
 float alpha=edge*froth*(1.-smoothstep(.12,1.,age))*.23*intensity*foamIntensity;
 gl_FragColor=vec4(mix(vec3(.19,.21,.23),vec3(.48,.46,.43),f.r),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
