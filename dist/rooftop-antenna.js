import * as T from './vendor/three.module.js';
// Geometry is merged into the environment's existing material/instance batches.
export function buildRooftopAntenna({add,box,cyl,ring,rod,m,level}){
 const near=level===0,mid=level<2;
 box('steel',1.6,.10,1.6,0,.07);box('rubber',1.48,.035,1.48,0,.0175);
 cyl('steel',.095,2.8,0,1.5);cyl('steel',.072,2.35,0,3.925);
 for(const y of [.20,2.82,3.06])cyl('steel',.12,.085,0,y);
 for(const x of [-.62,.62]){
  box('white',.27,1.48,.20,x,3.96,.035);
  box('steel',.22,1.37,.035,x,3.96,-.085);
  if(mid){
   for(const y of [3.47,4.46]){rod('steel',[0,y,-.06],[x,y,-.12],.035);box('steel',.31,.07,.05,x,y,-.12);ring('steel',.10,.015,0,y,0);}
   box('rubber',.20,.016,.16,x,3.24,.035);
   for(const dx of [-.065,.065])cyl('steel',.022,.08,x+dx,3.19,.035);
  }
  if(near){
   for(const y of [3.27,4.65])box('white',.28,.027,.21,x,y,.035);
   // Coax descends along the bracket, with a slack drip loop at the connector.
   rod('rubber',[x,3.18,.035],[x,2.96,.035],.014);
   rod('rubber',[x,2.96,.035],[.13,2.82,-.08],.014);
   rod('rubber',[.13,2.82,-.08],[.13,.55,-.08],.018);
   for(const y of [.7,1.4,2.1,2.75])box('steel',.23,.035,.035,.04,y,-.08);
  }
 }
 // Shallow paraboloid with a rolled edge, not a spherical cap.
 const profile=[];for(let i=0;i<= (near?18:8);i++){const r=.68*i/(near?18:8);profile.push(new T.Vector2(r,.42*r*r));}
 profile.push(new T.Vector2(.69,.42*.68*.68),new T.Vector2(.695,.42*.68*.68-.028));
 for(let i=near?18:8;i>=0;i--){const r=.68*i/(near?18:8);profile.push(new T.Vector2(r,.42*r*r-.028));}
 add(new T.LatheGeometry(profile,near?40:mid?24:12),m.white,.43,1.96,.20,Math.PI*.42);
 rod('steel',[0,1.45,0],[.43,1.92,.20],.065);
 if(mid){
  box('steel',.20,.32,.18,.43,1.88,.12);
  for(const side of [-1,1])rod('steel',[.43+side*.55,1.99,.32],[.43,2.16,.82],.019);
  rod('steel',[.43,1.37,.32],[.43,2.16,.82],.019);
  box('rubber',.12,.13,.16,.43,2.16,.85);
  box('white',.15,.15,.025,.43,2.16,.94);
 }
 box('green',.64,1.04,.53,-.49,.64,-.49);
 box('steel',.72,.055,.60,-.49,1.19,-.49);
 for(const x of [-.72,-.26])box('steel',.11,.12,.58,x,.14,-.49);
 if(mid){
  box('rubber',.55,.90,.012,-.49,.65,-.216);
  box('green',.51,.86,.018,-.49,.65,-.205);
  box('steel',.025,.13,.035,-.30,.66,-.183);
  for(let i=0;i<5;i++)box('steel',.31,.022,.035,-.49,.84+i*.045,-.182,.32);
 }
 if(near){
  for(const x of [-.65,.65])for(const z of [-.65,.65]){
   box('steel',.18,.025,.18,x,.132,z);cyl('steel',.035,.045,x,.165,z);
   rod('steel',[x,.14,z],[0,1.1,0],.025);
  }
  for(const y of [.34,.95])box('steel',.045,.09,.036,-.74,y,-.18);
  box('white',.18,.09,.009,-.49,.47,-.189);
  rod('rubber',[-.19,.35,-.49],[.10,.35,-.12],.025);
  rod('rust',[.10,.35,-.12],[.55,.16,-.55],.012);
  for(const y of [2.84,3.06])box('steel',.055,.035,.04,.12,y,0);
 }
}
