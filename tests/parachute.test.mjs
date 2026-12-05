import assert from 'node:assert/strict';
import {createFlight,stepFlight} from '../dist/parachute-flight.js';
import {createParachute} from '../dist/parachute.js';
import * as T from '../dist/vendor/three.module.js';
function advance(f,seconds,keys={},fps=60){for(let frame=0;frame<seconds*fps;frame++){const n=Math.ceil(120/fps),h=1/fps/n;for(let i=0;i<n;i++)stepFlight(f,h,keys,frame/fps+i*h,1,0);}return f;}
const f=createFlight();stepFlight(f,1/120,{a:true},0,1,0);assert(f.bank>0&&f.bank<.01);advance(f,3,{a:true});assert(f.bank>.4&&f.sink>6);const heading=f.heading,bank=f.bank;stepFlight(f,1/120,{},3,1,2);assert(Math.abs(f.heading-heading)<.02,'camera look must not redirect flight');assert(f.bank>bank*.95,'bank must not instantly reset');advance(f,4);assert(Math.abs(f.bank)<.01);
const brake=advance(createFlight(),4);const cruising=brake.airspeed;advance(brake,.5,{s:true});const flareSink=brake.sink;advance(brake,4,{s:true});assert(brake.airspeed<cruising-2);assert(brake.sink>flareSink+.3&&brake.sink>4,'flare cannot sustain a hover');
const results=[30,60,144].map(fps=>advance(createFlight(),6,{a:true,w:true},fps));for(const r of results){assert(Math.abs(r.heading-results[0].heading)<.015);assert(Math.abs(r.bank-results[0].bank)<.002);assert(Object.values(r).every(Number.isFinite));}
const {root,update}=createParachute(new T.Group());for(let i=0;i<240;i++){update(Math.min(1,i/96),i/60,false,1/60,results[0]);root.updateMatrixWorld(true);root.traverse(o=>{if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});}assert(root.visible);for(let i=0;i<240;i++)update(0,4+i/60,true,1/60,{});assert(!root.visible);
// Verify UV varying used by the custom fabric shader exists in the pinned Three version.
assert(T.ShaderChunk.uv_pars_vertex.includes('USE_UV'));assert(T.ShaderChunk.uv_pars_fragment.includes('vUv'));
console.log('PASS gradual banking, independent camera, recovery, finite flare, 30/60/144 FPS consistency and canopy geometry/collapse');
