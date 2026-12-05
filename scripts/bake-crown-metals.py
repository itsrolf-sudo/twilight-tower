"""Bake seamless crown materials. Heights and tile widths are in metres."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

out = Path(__file__).resolve().parents[1] / 'dist/assets/crown'
size = 512
y, x = np.mgrid[:size, :size] / size
rng = np.random.default_rng(1886)

def noise(sigma):
    n = gaussian_filter(rng.normal(size=x.shape), sigma, mode="wrap")
    return np.clip(n / max(n.std(), 1e-8), -2.5, 2.5)

def mix(a, b, weight):
    t = np.clip(weight, 0, 1)[..., None]
    return np.array(a) * (1-t) + np.array(b) * t

def save(name, rgb, height, rough, metal, width):
    def image(suffix, data, quality):
        pixels = np.clip(data, 0, 255).astype(np.uint8)
        Image.fromarray(pixels).save(out / f'{name}-{suffix}.webp', quality=quality, method=6)
    dx = (np.roll(height,-1,1)-np.roll(height,1,1))*size/(2*width)
    dy = (np.roll(height,-1,0)-np.roll(height,1,0))*size/(2*width)
    normal = np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
    image('surface', rgb, 91)
    image('normal', (normal*.5+.5)*255, 94)
    image('response', np.stack((rough,rough,metal),axis=-1)*255, 93)

grain = noise(.6)
patch = noise(19)
runoff = noise((27,2.8))
oxide = np.clip(.48 + patch*.15 + runoff*.11 + noise(4)*.06,0,1)
# Staggered sheet joints, a shallow overlap and fastener heads along each join.
row = np.floor(y*2)
u = (x + row*.5)%1
seam = np.minimum(np.minimum(u,1-u),np.minimum(y%.5,.5-y%.5))
joint = np.exp(-(seam/.0038)**2)
rx = ((u-.025+.5)%1)-.5
ry = ((y+.0625)%.125)-.0625
rivet = np.clip(1-(rx**2+ry**2)/.009**2,0,1)**.55
rgb = mix([130,89,66],[79,111,98],oxide)
rgb += (grain*2.3 + patch*3 + runoff*2.2 - joint*19 + rivet*6)[...,None]
save('copper',rgb, .00013*grain+.00045*oxide-.0031*joint+.004*rivet,
     .46+.36*oxide+.04*grain,.70-.53*oxide,1.75)

# Raised alternating lozenges with rounded shoulders and polished high points.
u,v=x*12,y*12
a,b=u%1-.5,v%1-.5
sign=np.where((np.floor(u)+np.floor(v))%2==0,1,-1)
long=(a+sign*b)*.707
short=(a-sign*b)*.707
lug=np.clip(1-(long/.47)**2-(short/.108)**2,0,1)
steel=mix([74,75,72],[108,106,98],lug**.5)
steel+=(patch*4+grain*2.2)[...,None]
save('tread',steel,.0025*np.sqrt(lug)+grain*.00008,.59-.21*lug+grain*.035,.67+.19*lug,.84)

brush=noise((.65,12))
paint=np.clip(.80+patch*.09+noise(3)*.08,0,1)
rgb=mix([122,119,110],[83,89,84],paint)+(brush*3+grain*1.4)[...,None]
save('iron',rgb,.00010*brush+.000045*grain,.49+.07*patch+.05*brush,.69-.12*paint,.65)
