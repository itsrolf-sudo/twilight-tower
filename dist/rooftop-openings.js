// Clip an edge against the actual oriented walkway footprint, then retain the wall on either side.
export function roofEdgeSections(edge,y,bridges){
 const cuts=[];for(const b of bridges){if(b.disabled||Math.min(Math.abs(b.start.y-y),Math.abs(b.end.y-y))>1)continue;
 const dx=b.end.x-b.start.x,dz=b.end.z-b.start.z,len=Math.hypot(dx,dz);if(len<.01)continue;
 const ux=dx/len,uz=dz/len,ax=edge.a[0]-b.start.x,az=edge.a[1]-b.start.z;
 const origin=[ax*ux+az*uz,-ax*uz+az*ux],delta=[edge.dx*ux+edge.dz*uz,-edge.dx*uz+edge.dz*ux],min=[-.25,-1.5],max=[len+.25,1.5];let lo=0,hi=1;
 for(let k=0;k<2;k++){if(Math.abs(delta[k])<1e-8){if(origin[k]<min[k]||origin[k]>max[k])hi=-1;}else{const a=(min[k]-origin[k])/delta[k],c=(max[k]-origin[k])/delta[k];lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));}}
 if(hi>lo)cuts.push([lo,hi]);}
 cuts.sort((a,b)=>a[0]-b[0]);const spans=[];let end=0;for(const [a,b]of cuts){if(a>end+1e-5)spans.push([end,a]);end=Math.max(end,b);}if(end<1-1e-5)spans.push([end,1]);return spans;
}
