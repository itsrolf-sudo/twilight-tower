import * as T from './vendor/three.module.js';
import {walkways} from './rooftop-walkways.js';
import {bridgeSurfaces} from './skybridges.js';
// A bounded surface grid is used only for local detours; bridge graph handles long routes.
class MinHeap {
 constructor(value){this.items=[value];} get length(){return this.items.length;}
 push(value){const a=this.items;let i=a.length;a.push(value);while(i){const p=(i-1)>>1;if(a[p].f<=value.f)break;a[i]=a[p];i=p;}a[i]=value;}
 pop(){const a=this.items,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=last.f)break;a[i]=a[c];i=c;}a[i]=last;}return first;}
}
export function* localPathSearch(start,end,surfaces,{water=false,wave=()=>0,time=0,limit=1600,gridStep=null,maxHeightDelta=1,maxStepHeight=Infinity}={}){
 const step=gridStep??(water?8:1.4),margin=water?65:12,minX=Math.min(start.x,end.x)-margin,minZ=Math.min(start.z,end.z)-margin,maxX=Math.max(start.x,end.x)+margin,maxZ=Math.max(start.z,end.z)+margin;
 const floors=new Map(),ceiling=Math.max(start.y,end.y)+.45;
 const floorAt=(x,z)=>{const key=x+','+z;if(floors.has(key))return floors.get(key);const y=surfaces.floor(x,z,ceiling);floors.set(key,y);return y;};
 const valid=(a,b)=>{if(b.x<minX||b.x>maxX||b.z<minZ||b.z>maxZ)return false;if(!water){const y=floorAt(b.x,b.z);if(y===null||Math.abs(y-start.y)>maxHeightDelta||Math.abs(y-a.y)>maxStepHeight)return false;b.y=y;}else b.y=wave(b.x,b.z,time)-.5;return !surfaces.blocked(a,b,.38,1.75);};
 const clear=function*(a,b){const count=Math.ceil(a.distanceTo(b)/.6);let prev=a.clone();for(let i=1;i<=count;i++){if(i%16===0)yield;const p=a.clone().lerp(b,i/count);if(!valid(prev,p))return false;prev=p;}return true;};
 if((yield* clear(start,end)))return [end.clone()];const hash=(x,z)=>x+','+z,open=new MinHeap({x:0,z:0,p:start.clone(),g:0,f:start.distanceTo(end),parent:null}),seen=new Map([[hash(0,0),0]]);let visited=0;
 while(open.length&&visited++<limit){if(visited%8===0)yield;const a=open.pop();if(a.p.distanceTo(end)<step*1.6&&(yield* clear(a.p,end))){const path=[end.clone()];for(let n=a;n.parent;n=n.parent)path.unshift(n.p);return path;}
 for(const [dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=a.x+dx,z=a.z+dz,k=hash(x,z),g=a.g+Math.hypot(dx,dz)*step;if((seen.get(k)??Infinity)<=g)continue;const p=new T.Vector3(start.x+x*step,start.y,start.z+z*step);if(!valid(a.p,p))continue;if(dx&&dz){const side=new T.Vector3(a.p.x+dx*step,a.p.y,a.p.z);if(!valid(a.p,side))continue;}seen.set(k,g);open.push({x,z,p,g,f:g+p.distanceTo(end),parent:a});}}
 return null;
}
export function localPath(...args){const search=localPathSearch(...args);let step;do{step=search.next();}while(!step.done);return step.value;}
export function createRoofGraph(buildings,inside,surfaces=null){
 const adjacency=new Map(),groups=new Map(),roofBins=new Map();
 for(const b of buildings){if(!b.p)continue;const polygon=b.tiers?.at(-1)?.p??b.p,entry={building:b,shape:{...b,p:polygon}},xs=polygon.map(p=>p[0]),zs=polygon.map(p=>p[1]);for(let x=Math.floor(Math.min(...xs)/64);x<=Math.floor(Math.max(...xs)/64);x++)for(let z=Math.floor(Math.min(...zs)/64);z<=Math.floor(Math.max(...zs)/64);z++){const key=x+','+z;if(!roofBins.has(key))roofBins.set(key,[]);roofBins.get(key).push(entry);}}
 const roofAt=p=>{for(const e of roofBins.get(Math.floor(p.x/64)+','+Math.floor(p.z/64))||[])if(Math.abs(e.building.h-4-p.y)<1&&inside(e.shape,p.x,p.z))return e.building;return undefined;};
 const add=(a,b,path,jump=false)=>{if(!a||!b||a===b)return;if(!adjacency.has(a))adjacency.set(a,[]);adjacency.get(a).push({to:b,path,jump,cost:path.reduce((sum,p,i)=>sum+(i?p.distanceTo(path[i-1]):0),0)});};
 for(const w of walkways){if(w.disabled||!w.a||!w.b)continue;const key=w.routeGroup;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(w);}
 for(const links of groups.values()){const a=links[0].a,b=links[0].b,path=[links[0].start.clone(),...links.map(l=>l.end.clone())];add(a,b,path);add(b,a,[...path].reverse());}
 for(const b of bridgeSurfaces){const start=b.start.clone(),end=start.clone().add(new T.Vector3(b.dx*b.length,b.slope*b.length,b.dz*b.length));for(const rise of[0,4.3]){const p=start.clone().add(new T.Vector3(0,rise,0)),q=end.clone().add(new T.Vector3(0,rise,0)),a=roofAt(p),c=roofAt(q);add(a,c,[p,q]);add(c,a,[q,p]);}}
 // Short, equal-height gaps use the existing player's jump physics.
 if(surfaces){const bins=new Map(),edges=b=>{const p=b.tiers?.at(-1)?.p??b.p;return p.map((v,i)=>{const w=p[(i+1)%p.length],dx=w[0]-v[0],dz=w[1]-v[1],len=Math.hypot(dx,dz);return {p:new T.Vector3((v[0]+w[0])/2,b.h-4,(v[1]+w[1])/2),out:new T.Vector3(dz/len,0,-dx/len),len};}).filter(e=>e.len>3);};
 for(const b of buildings.filter(b=>b.p&&!b.landmark)){const key=Math.floor(b.x/60)+','+Math.floor(b.z/60);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(b);}
 for(const a of buildings.filter(b=>b.p&&!b.landmark)){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of bins.get((Math.floor(a.x/60)+dx)+','+(Math.floor(a.z/60)+dz))||[]){if(a===b||Math.abs(a.h-b.h)>.3||(adjacency.get(a)||[]).some(e=>e.to===b))continue;let connected=false;for(const e of edges(a)){for(const f of edges(b)){const gap=e.p.distanceTo(f.p);if(gap<.2||gap>1.8||f.p.clone().sub(e.p).dot(e.out)<=0)continue;const p=e.p.clone().addScaledVector(e.out,-1),q=f.p.clone().addScaledVector(f.out,-1);if(!inside(a,p.x,p.z)||!inside(b,q.x,q.z))continue;let previous=p,valid=true;for(let i=1;i<=16;i++){const t=i/16,point=p.clone().lerp(q,t);point.y+=Math.sin(Math.PI*t)*1.1;if(surfaces.blocked(previous,point,.36,1.75)){valid=false;break;}previous=point;}if(valid){add(a,b,[p,q],true);connected=true;break;}}if(connected)break;}}}
 }
 return {adjacency,roofAt,route(a,b){if(a===b)return [];const queue=[a],seen=new Map([[a,null]]);for(let i=0;i<queue.length;i++){const from=queue[i];for(const edge of adjacency.get(from)||[]){if(seen.has(edge.to))continue;seen.set(edge.to,{from,edge});if(edge.to===b){const path=[];for(let at=b;at!==a;){const entry=seen.get(at);path.unshift(entry.edge);at=entry.from;}return path;}queue.push(edge.to);}}return null;}};
}
export function chooseScoutSpawns(items,graph,surfaces,playerStart,count=15){const candidates=[];for(const item of items.filter(i=>i.kind==='roof')){const top=item.y-.32;for(const [dx,dz]of[[3,0],[-3,0],[0,3],[0,-3],[4,4],[-4,-4]]){const p=new T.Vector3(item.x+dx,top,item.z+dz),floor=surfaces.floor(p.x,p.z,p.y+.2),roof=graph.roofAt(p);if(!roof||!graph.adjacency.has(roof)||floor===null||Math.abs(floor-top)>.2||surfaces.blocked(p,p,.45,1.85)||p.distanceTo(playerStart)<180)continue;candidates.push({p,roof});break;}}
 const selected=[];while(selected.length<count&&candidates.length){candidates.sort((a,b)=>{const score=c=>selected.length?Math.min(...selected.map(s=>s.p.distanceToSquared(c.p))):c.p.distanceToSquared(playerStart);return score(b)-score(a);});const pick=candidates.shift();if(selected.some(s=>s.roof===pick.roof))continue;selected.push(pick);}if(selected.length!==count)throw Error('Need 15 unobstructed connected scout rooftops; found '+selected.length);return selected;
}
