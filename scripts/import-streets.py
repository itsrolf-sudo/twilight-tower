import urllib.request,urllib.parse,json,pathlib,math,hashlib
root=pathlib.Path(__file__).resolve().parents[1]
params={'$where':"boroughcode='1' AND rw_type='1'",'$limit':'50000','$select':'physicalid,the_geom,full_street_name,stname_label,streetwidth,trafdir,from_level_code,to_level_code'}
url='https://data.cityofnewyork.us/resource/inkn-q76z.json?'+urllib.parse.urlencode(params)
import sys
raw=pathlib.Path('/tmp/nyc-streets-source.json').read_bytes() if '--cached' in sys.argv else urllib.request.urlopen(url,timeout=90).read();pathlib.Path('/tmp/nyc-streets-source.json').write_bytes(raw)
print('downloaded',len(raw),len(json.loads(raw)),flush=True)
rows=json.loads(raw)
def project(lon,lat):
 a=math.radians(29);e=(lon+73.9728)*111320*math.cos(math.radians(40.7586));n=(lat-40.7586)*111320
 return [round(e*math.cos(a)-n*math.sin(a)-90,3),round(-(e*math.sin(a)+n*math.cos(a))-195,3)]
footprints=json.loads((root/'dist/assets/manhattan/footprints.json').read_text());points=[p for b in footprints for p in b['p']];bounds=[min(p[0] for p in points)-100,min(p[1] for p in points)-100,max(p[0] for p in points)+100,max(p[1] for p in points)+100]
nodes={};segments=[]
for row in rows:
 if row.get('from_level_code')!='13' or row.get('to_level_code')!='13':continue
 name=' '.join(row['full_street_name'].split())
 for line in row['the_geom']['coordinates']:
  projected=[project(*p) for p in line]
  if not any(bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3] for p in projected):continue
  segments.append({'id':row['physicalid'],'name':name,'p':projected,'direction':row.get('trafdir')})
  for index,other in [(0,1),(-1,-2)]:
   ll=line[index];p=projected[index];q=projected[other];dx=q[0]-p[0];dz=q[1]-p[1];length=math.hypot(dx,dz)
   if length<.01:continue
   key=f'{ll[0]:.6f},{ll[1]:.6f}'
   node=nodes.setdefault(key,{'id':key,'lon':ll[0],'lat':ll[1],'x':p[0],'z':p[1],'streets':{}})
   node['streets'].setdefault(name,{'name':name,'dx':dx/length,'dz':dz/length,'width':float(row.get('streetwidth') or 34)*.3048,'segment':row['physicalid']})
intersections=[]
for node in nodes.values():
 if len(node['streets'])<2:continue
 streets=list(node['streets'].values());candidates=[]
 for i,one in enumerate(streets):
  for two in streets[i+1:]:
   ax,az=-one['dz'],one['dx'];bx,bz=-two['dz'],two['dx'];det=ax*bz-az*bx
   if abs(det)<.25:continue
   for sa,sb in [(1,1),(1,-1),(-1,1),(-1,-1)]:
    da=sa*(max(6,one['width'])/2+1.3);db=sb*(max(6,two['width'])/2+1.3)
    x=(da*bz-az*db)/det;z=(ax*db-da*bx)/det
    if math.hypot(x,z)<27:candidates.append([round(node['x']+x,3),round(node['z']+z,3)])
 node['streets']=streets;node['candidates']=candidates;intersections.append(node)
intersections.sort(key=lambda n:n['id'])
result={'source':url,'retrieved':'2026-10-26','sourceSha256':hashlib.sha256(raw).hexdigest(),'notes':'CSCL borough 1, ordinary streets, surface-level code 13. Endpoint topology, rounded to 6 decimals. Candidate curb positions inferred from street widths; not surveyed sign locations. Street elevations unavailable; game street datum is -4 m.','bounds':bounds,'segments':segments,'intersections':intersections}
(root/'dist/assets/manhattan/streets.json').write_text(json.dumps(result,separators=(',',':')))
print('segments',len(segments),'intersections',len(intersections),'names',len(set(s['name'] for s in segments)),flush=True)
for pair in [('BROADWAY','W 42 ST'),('5 AVE','W 34 ST'),('PARK AVE','E 42 ST'),('BROADWAY','W 23 ST'),('CANAL ST','BROADWAY'),('E HOUSTON ST','BOWERY'),('WALL ST','BROAD ST'),('FULTON ST','BROADWAY')]:
 found=[n for n in intersections if all(k in [s['name'] for s in n['streets']] for k in pair)]
 print(pair,[(n['lon'],n['lat']) for n in found])
