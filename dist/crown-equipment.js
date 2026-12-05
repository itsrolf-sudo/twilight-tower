import * as T from './vendor/three.module.js';

// Chamfered plates in the plane of the case front. All pieces join the room's static batches.
function plate(width,height,depth,corner){
 const x=width/2,y=height/2,c=Math.min(corner,x*.7,y*.7);
 const shape=new T.Shape([[-x+c,-y],[x-c,-y],[x,-y+c],[x,y-c],[x-c,y],[-x+c,y],[-x,y-c],[-x,-y+c]].map(([u,v])=>new T.Vector2(u,v)));
 return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1}).translate(0,0,-depth/2);
}
export function crownEquipment({add,bar,top,point,black,steel,rail,lamp}){
 const shell=new T.MeshStandardMaterial({color:0xc7c9cb,metalness:.42,roughness:.43});
 const cyan=new T.MeshStandardMaterial({color:0x94f4ff,emissive:0x19cdea,emissiveIntensity:1.7});
 for(let i=0;i<3;i++){
  const a=1.8+i*.23,base=point(3.96,a,top),yaw=a+Math.PI;
  const put=(g,x,y,z,m)=>add(g.translate(x,y,z).rotateY(yaw).translate(...base),m);
  const panel=(w,h,d,c,x,y,z,m)=>put(plate(w,h,d,c),x,y,z,m);
  panel(.76,.47,.43,.052,0,.25,0,shell);
  panel(.78,.032,.45,.014,0,.445,0,black);
  panel(.78,.09,.45,.026,0,.501,0,shell);
  for(const sign of [-1,1]){
   for(const [y,h] of [[.066,.1],[.49,.112]])panel(.121,h,.465,.021,sign*.336,y,0,black);
   for(const side of [-1,1]){
    panel(.29,.248,.009,.033,sign*.185,.263,side*.218,steel);
    panel(.282,.239,.009,.03,sign*.185,.263,side*.224,shell);
    panel(.068,.01,.009,.003,sign*.215,.449,side*.23,cyan);
   }
   put(new T.BoxGeometry(.009,.095,.21),sign*.387,.315,0,black);
   put(new T.BoxGeometry(.016,.018,.15),sign*.395,.336,0,steel);
  }
  // Front latch and protective bezel, with three separate light guides.
  panel(.134,.148,.032,.022,0,.406,.245,black);
  panel(.104,.117,.018,.017,0,.408,.265,steel);
  panel(.081,.086,.014,.012,0,.415,.280,black);
  for(const sign of [-1,1]){
   panel(.006,.050,.005,.002,sign*.046,.396,.277,cyan);
   // Recessed lifting grips on the short ends.
   const handleX=sign*.386;
   put(new T.BoxGeometry(.008,.097,.215),handleX,.355,0,black);
   put(new T.BoxGeometry(.024,.021,.179),handleX,.376,0,steel);
   for(const side of [-1,1]){
    panel(.052,.184,.018,.009,sign*.337,.267,side*.236,black);
    panel(.007,.088,.004,.002,sign*.337,.263,side*.248,cyan);
    for(const y of [.206,.333]){
     put(new T.CylinderGeometry(.006,.006,.005,6).rotateX(Math.PI/2),sign*.336,y,side*.249,steel);
    }
   }
   // Protective strips bridge the lid and its chamfered corner bumpers.
   put(plate(.061,.419,.015,.014).rotateX(-Math.PI/2),sign*.333,.552,0,black);
  }
  panel(.089,.006,.005,.002,0,.369,.277,cyan);
  panel(.219,.044,.015,.013,0,.508,.239,black);
  panel(.159,.008,.005,.003,0,.51,.251,cyan);
  put(plate(.45,.295,.014,.045).rotateX(-Math.PI/2),0,.548,0,shell);
  put(plate(.23,.041,.005,.009).rotateX(-Math.PI/2),0,.561,-.087,black);
 }
 const grip=new T.MeshStandardMaterial({color:0xd07624,metalness:.12,roughness:.68});
 const p=point(3.96,1.8,top+.55);
 const drum=(y,low,high,h,m,n=12)=>add(new T.CylinderGeometry(high,low,h,n).translate(p.x,p.y+y,p.z),m);
 drum(.085,.125,.152,.164,black);drum(.167,.151,.124,.034,steel);
 drum(.294,.077,.077,.218,lamp,32);
 const clear=new T.MeshStandardMaterial({color:0xd7e8ec,metalness:.08,roughness:.16,transparent:true,opacity:.15,depthWrite:false});
 drum(.294,.119,.119,.222,clear,24);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;bar(p.clone().add(point(.119,a,.178)),p.clone().add(point(.119,a,.411)),.0055,rail);}
 drum(.419,.14,.127,.054,black);drum(.461,.127,.096,.033,steel);
 drum(.479,.059,.059,.006,lamp);
 const handle=[[-.13,.446],[-.109,.536],[-.085,.566],[.085,.566],[.109,.536],[.13,.446]].map(([x,y])=>new T.Vector3(p.x+x,p.y+y,p.z));
 for(let i=1;i<handle.length;i++)bar(handle[i-1],handle[i],i===3?.018:.012,i===3?grip:black);
 for(const x of [-.022,0,.022])add(new T.BoxGeometry(.01,.014,.006).translate(p.x+x,p.y+.073,p.z+.144),lamp);
 return p.clone().add(new T.Vector3(0,.294,0));
}
