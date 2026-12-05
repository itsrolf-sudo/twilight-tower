"""Bake a repeating 3 m limestone ashlar tile for the shared city wall material."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

size=512
y,x=np.mgrid[:size,:size]/size
rng=np.random.default_rng(1924)
def noise(sigma):
    v=gaussian_filter(rng.normal(size=x.shape),sigma,mode='wrap')
    return v/max(v.std(),.001)
course=(y*5).astype(int)
ux=(x*3+(course%2)*.5)%1
vy=(y*5)%1
dist=np.minimum(np.minimum(ux,1-ux)/3,np.minimum(vy,1-vy)/5)
grain=noise(.8)
edge=np.clip(1-(dist+.00029*grain)/.0032,0,1)
block=((x*3+(course%2)*.5).astype(int)%3)
tone=rng.uniform(-7,7,(5,3))[course,block]+3.2*noise(14)+1.5*grain
mineral=np.clip(-noise(3)-1.05,0,1)
rgb=np.array([182,176,162])+tone[:,:,None]-mineral[:,:,None]*np.array([5,4,2])-edge[:,:,None]*27
height=.00027*grain-.0045*edge-.0008*mineral
dx=(np.roll(height,-1,1)-np.roll(height,1,1))*size/6
dy=(np.roll(height,-1,0)-np.roll(height,1,0))*size/6
normal=np.stack((-dx,dy,np.ones_like(x)),axis=2)
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
out=Path(__file__).resolve().parents[1]/'dist/assets/materials'
for key,data in [('Color',rgb),('NormalGL',(normal*.5+.5)*255),('Roughness',(.71+.05*grain+.10*edge)*255),('AmbientOcclusion',(1-.20*edge)*255)]:
    Image.fromarray(np.uint8(np.clip(data,0,255))).save(out/f'limestone-{key}.webp',quality=90)
