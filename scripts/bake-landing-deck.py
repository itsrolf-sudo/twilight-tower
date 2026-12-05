"""Bake the four-metre marine deck tile. Use metre-scale features and periodic noise."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

n = 1024
rng = np.random.default_rng(407)
y,x = (np.mgrid[:n,:n]+.5)*4/n
def grain(scale):
    a=gaussian_filter(rng.normal(size=x.shape),scale,mode='wrap')
    return a/a.std()
def edge(a,b,t):
    t=np.clip((t-a)/(b-a),0,1)
    return t*t*(3-2*t)

# Offset rows of removable deck plates; a narrow drain borders each row.
row=y.astype(int)
u=(x+(row%2)*.83)%2
v=y%1
panel=(np.floor((x+(row%2)*.83)/2).astype(int)%2)+row*2
dx=np.minimum(u,2-u)
dy=np.minimum(v,1-v)
border=np.minimum(dx,dy)
seam=1-edge(.002,.012,border)
slot=1-edge(.006,.012,np.hypot(np.maximum(abs((u%.096)-.048)-.026,0),v-.046))
# Countersunk sockets with a metallic ring and a dark hexagonal recess.
bx=dx-.048;by=dy-.092
r=np.hypot(bx,by)
ring=np.exp(-((r-.014)/.004)**2)
socket=1-edge(.005,.008,np.maximum(abs(bx),abs(bx)*.5+abs(by)*.866))
# Paired raised tread lozenges with rounded shoulders. Leave a plain margin.
tx=(u/.0625)%1-.5;ty=(v/.0625)%1-.5
sg=np.where((np.floor(u/.0625)+np.floor(v/.0625))%2,1,-1)
lg=(tx+sg*ty)*.707;sh=(tx-sg*ty)*.707
tread=np.sqrt(np.clip(1-(lg/.45)**2-(sh/.115)**2,0,1))*edge(.072,.10,border)
fine=np.clip(grain(.65),-3,3)
large=np.clip(grain(53),-2,2)
wet=edge(-.55,.85,large+.24*grain(13))*(1-tread*.48)
salt=edge(.55,1.7,grain((11,3)))*np.exp(-border/.055)
wear=tread*(.5+.5*edge(-1,1,large))
corrosion=edge(.5,1.65,grain(7))*np.exp(-border/.036)
noise=fine*1.9+large*2+rng.uniform(-7,7,8)[panel]
rgb=np.array([85,92,95])+noise[...,None] + wear[...,None]*14 - wet[...,None]*7
rgb+=salt[...,None]*np.array([19,18,13])+corrosion[...,None]*np.array([24,3,-10])
rgb+=(-27*seam-45*slot+20*ring-36*socket)[...,None]
h=.0016*tread-.003*seam-.0036*slot-.0012*socket+.0006*ring+fine*.00007
sx=(np.roll(h,-1,1)-np.roll(h,1,1))*n/8
sy=(np.roll(h,-1,0)-np.roll(h,1,0))*n/8
normal=np.stack((-sx,sy,np.ones_like(sx)),2)
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
rough=np.clip(.61-.34*wet-.095*wear+.15*corrosion+.027*fine,.18,.92)
metal=np.clip(.60+.24*wear-.33*salt-.40*corrosion,0,1)
out=Path(__file__).resolve().parents[1]/'dist/assets/docks'
for name,pixels in [('landing-steel',rgb),('landing-relief',(normal*.5+.5)*255),('landing-response',np.stack((rough,rough,metal),2)*255)]:
    image=Image.fromarray(np.uint8(np.clip(pixels,0,255)))
    if name=='landing-response':image=image.resize((512,512),Image.Resampling.LANCZOS)
    image.save(out/(name+'.webp'),quality=90,method=6)
