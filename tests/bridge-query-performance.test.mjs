import assert from 'node:assert/strict';
import * as now from '../dist/skybridges.js';
const old={bridgeSurfaces:[]};
function coordinates(b,x,z){const dx=x-b.start.x,dz=z-b.start.z;return {along:dx*b.dx+dz*b.dz,side:-dx*b.dz+dz*b.dx};}
function bridgeFloor(x,z,ceiling){let y=null;for(const b of old.bridgeSurfaces){const p=coordinates(b,x,z);if(p.along< -1||p.along>b.length+1||Math.abs(p.side)>2.4)continue;const deck=b.y+(b.slope||0)*p.along;for(const top of[deck,deck+4.3])if(top<=ceiling&&(y===null||top>y))y=top;}return y;}
function bridgeBlocked(x,y,z,r,height){for(const b of old.bridgeSurfaces){const p=coordinates(b,x,z);if(p.along<0||p.along>b.length)continue;const deck=b.y+(b.slope||0)*p.along;if(y<deck+4.2&&y+height>deck+.1&&Math.abs(p.side)>2.15-r&&Math.abs(p.side)<2.6+r)return true;}return false;}
function bridgeCeiling(x,y,z){for(const b of old.bridgeSurfaces){const p=coordinates(b,x,z);const deck=b.y+(b.slope||0)*p.along;if(p.along>=0&&p.along<=b.length&&Math.abs(p.side)<2.4&&y<deck+4.05&&y>deck-.1)return deck+4.05;}return null;}

Object.assign(old,{bridgeFloor,bridgeBlocked,bridgeCeiling});

for(let i=0;i<192;i++){const b={start:{x:(i%12)*180,z:Math.floor(i/12)*180},length:120,dx:Math.cos(i),dz:Math.sin(i),y:40,slope:.1};old.bridgeSurfaces.push(b);now.bridgeSurfaces.push(b);}
const points=Array.from({length:30000},(_,i)=>{const b=old.bridgeSurfaces[i%192],t=(i%127)-3;return [b.start.x+b.dx*t,b.start.z+b.dz*t+(i%7)-3];});
for(const [x,z]of points){assert.equal(now.bridgeFloor(x,z,80),old.bridgeFloor(x,z,80));assert.equal(now.bridgeBlocked(x,41,z,.36,1.75),old.bridgeBlocked(x,41,z,.36,1.75));assert.equal(now.bridgeCeiling(x,41,z),old.bridgeCeiling(x,41,z));}
function run(api){const start=performance.now();let sum=0;for(let n=0;n<5;n++)for(const[x,z]of points){sum+=api.bridgeFloor(x,z,80)||0;sum+=api.bridgeBlocked(x,41,z,.36,1.75);sum+=api.bridgeCeiling(x,41,z)||0;}return {ms:performance.now()-start,sum};}
const before=run(old),after=run(now);assert.equal(before.sum,after.sum);console.log(JSON.stringify({queries:450000,before,after,speedup:before.ms/after.ms}));
