"""Bake looped, upward-flowing turbulence into 32 smoothly blended flame poses."""
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(643)
tables=rng.random((3,8,32))
def noise(x,y,table):
    ix=np.floor(x).astype(int); iy=np.floor(y).astype(int)
    fx=x-ix; fy=y-iy; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy)
    a=table[iy%8,ix%32]*(1-fx)+table[iy%8,(ix+1)%32]*fx
    b=table[(iy+1)%8,ix%32]*(1-fx)+table[(iy+1)%8,(ix+1)%32]*fx
    return a*(1-fy)+b*fy
w,h=80,128
y,x=np.mgrid[0:h,0:w]; y=(h-1-y)/(h-1);x=x/(w-1)-.5
atlas=Image.new('RGB',(w*8,h*4));energy=[]
for i in range(32):
    t=i/32; phase=2*np.pi*t
    axis=x-(.055*np.sin(y*11-phase*2)+.032*np.sin(y*19-phase*3+.7))*(.25+y)-.045*y*y
    coarse=noise(axis*6+np.cos(phase)*.45,y*5-8*t,tables[0])
    fine=noise(axis*16+coarse*1.8,y*12-16*t,tables[1])
    flow=axis+(coarse-.5)*(.035+.19*y)+(fine-.5)*(.018+.045*y)
    density=np.zeros_like(x);heat=np.zeros_like(x)
    for j,(c,height,width) in enumerate([(-.20,.60,.12),(-.052,.89,.17),(.128,.70,.14),(.239,.44,.084)]):
        height+=.055*np.sin(phase*(j%2+1)+j*2.1)
        u=np.clip(1-y/height,0,1)
        edge=width*u**.69-np.abs(flow-c*(1-y*.57)-.023*np.sin(10*y+phase+j))
        plume=np.clip(edge/.055,0,1)*np.clip(u*12,0,1)
        density=np.maximum(density,plume)
        heat=np.maximum(heat,plume*(.24+.74*u**1.25)*(.85+.15*fine))
    pockets=noise(axis*11+2.7*coarse,y*8-8*t,tables[2])
    heat*=.34+.66*np.clip(1-np.abs(pockets-.49)*3.8,0,1)
    density*=(.18+.82*np.clip((pockets+.30*fine-.23)*1.8,0,1))*np.clip(y*28,0,1)*np.clip((.98-y)*24,0,1)
    energy.append(np.sum(density*(.12+heat+heat**2)))
    tile=Image.fromarray(np.uint8(np.clip(np.dstack([heat,density,heat**2])*255,0,255)))
    atlas.paste(tile,(i%8*w,i//8*h))
path=root/'dist/assets/fire/rooftop-flame.png';path.parent.mkdir(exist_ok=True);atlas.save(path,optimize=True)
values=','.join(f'{v/np.mean(energy):.4f}' for v in energy)
(root/'dist/flame-intensity.js').write_text('export const flameIntensity=['+values+'];\n')
