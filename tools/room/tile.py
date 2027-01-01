# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""바닥 타일 그림(120cm = 60cm 타일 2×2, 이어 붙일 수 있다): 밝은 회베이지 인조석 → tile.png"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
n=1024; S=2; r=np.random.default_rng(7)
def noise(cells,seed):
    g=np.random.default_rng(seed).random((cells,cells)); g=np.pad(g,((0,1),(0,1)),mode='wrap'); t=np.linspace(0,cells,n,endpoint=False); i=t.astype(int); f=t-i; f=f*f*(3-2*f)
    a=g[i][:,i]; b=g[i][:,i+1]; c=g[i+1][:,i]; d=g[i+1][:,i+1]; return (a*(1-f)+b*f)*(1-f[:,None])+(c*(1-f)+d*f)*f[:,None]
base=np.array([207,203,195],float); im=np.ones((n,n,3))*base
m=noise(40,3)-.5; im+=m[...,None]*np.array([4,4,4])
# 작은 돌 알갱이: 밝은 것과 어두운 것, 낮은 대비
big=n*S; ch=Image.new('RGBA',(big,big),(0,0,0,0)); d=ImageDraw.Draw(ch)
cols=[(232,227,217),(238,234,226),(186,178,166),(176,170,160),(214,200,180),(198,196,192)]
for k in range(16000):
    x,y=r.random(2)*big; s=(1+r.random()**3*4)*S*.62; c=cols[r.integers(len(cols))]; a=int(16+r.random()*34); q=r.integers(4,7); t0=r.random()*6.28
    pts=[(np.cos(t0+i/q*6.28)*s*(.6+r.random()*.5),np.sin(t0+i/q*6.28)*s*(.6+r.random()*.5)) for i in range(q)]
    for ox in (-big,0,big):
        for oy in (-big,0,big):
            if -20<x+ox<big+20 and -20<y+oy<big+20: d.polygon([(x+ox+px,y+oy+py) for px,py in pts],fill=(*c,a))
ch=np.asarray(ch.resize((n,n),Image.LANCZOS)).astype(float); a=ch[...,3:]/255; im=im*(1-a)+ch[...,:3]*a
# 타일 넉 장의 옅은 톤 차이와 이음새
h=n//2
for i,(x,y,k) in enumerate([(0,0,1.0),(1,0,.985),(0,1,.988),(1,1,1.006)]): im[y*h:(y+1)*h,x*h:(x+1)*h]*=k
seam=np.zeros((n,n)); 
for c in (0,h):
    for o,w in ((-1,.55),(0,1),(1,.55)): seam[(c+o)%n,:]=np.maximum(seam[(c+o)%n,:],w); seam[:,(c+o)%n]=np.maximum(seam[:,(c+o)%n],w)
im=im*(1-seam[...,None]*.17)
import pathlib; O=pathlib.Path(__file__).resolve().parent/'out'; O.mkdir(exist_ok=True); Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(O/'tile.png'); print(im.mean((0,1)))
