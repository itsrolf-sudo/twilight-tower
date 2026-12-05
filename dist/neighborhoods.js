let areas=[];
export async function loadNeighborhoods(){const response=await fetch('./assets/manhattan/neighborhoods.json');if(!response.ok)throw new Error('Neighborhood map unavailable');areas=await response.json();for(const area of areas)for(const polygon of area.polygons){const ring=polygon[0];polygon.bounds=[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))];}}
export function insideRing(x,z,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function neighborhoodAt(x,z){for(const area of areas)for(const polygon of area.polygons){const b=polygon.bounds;if(x<b[0]||z<b[1]||x>b[2]||z>b[3])continue;if(insideRing(x,z,polygon[0])&&!polygon.slice(1).some(r=>insideRing(x,z,r)))return area.name;}
 return 'New York Harbor / Open Water';}
export function updateNeighborhood(element,pos){const name=neighborhoodAt(pos.x,pos.z);if(element.textContent!==name){element.textContent=name;element.animate?.([{opacity:.35},{opacity:1}],{duration:220});}}
