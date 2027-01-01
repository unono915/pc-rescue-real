# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""구운 결과 → lib/room.js (그림은 webp, 모양은 정수로 줄여 담는다)"""
import numpy as np, base64, io, json, pathlib, sys
from PIL import Image, ImageFilter
R=pathlib.Path(__file__).resolve().parent; D=R/'out'; OUT=R.parent.parent/'lib'
def blur(a,s):
    if s<=0: return a
    r=int(s*3)+1; k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum(); 
    for ax in (0,1): p=np.pad(a,[(r,r) if i==ax else (0,0) for i in range(3)],mode='edge'); a=sum(np.take(p,range(i,i+a.shape[ax]),axis=ax)*w for i,w in enumerate(k))
    return a
WB=np.array([.966,.973,1.1],np.float32)     # 화이트밸런스: 노란 기를 조금 뺀다
def edge(a,name):
    # 테두리 몇 점은 방 밖을 찍은 것이라 바로 안쪽 값으로 덮는다
    def fix(b,n): b=b[n:-n,n:-n]; return np.pad(b,((n,n),(n,n),(0,0)),mode='edge')
    if name in ('desk','map','empty'): return fix(a,4)
    if name=='win': a[...,:3]=np.maximum(a[...,:3],.6)      # 벽과 맞닿아 빛이 안 닿은 면이 까만 줄로 보이지 않게
    if name in ('wall','wallm'):
        def top(b):                                          # 벽 위쪽은 화면이 세로로 길 때 위로 늘려 쓰므로 가로 얼룩이 줄무늬가 되지 않게 고른다
            w=np.clip(1-np.arange(256)/60,0,1)[:,None,None]; k=np.exp(-np.arange(-120,121)**2/(2*40.*40)); k/=k.sum(); p=np.pad(b[:60],((0,0),(120,120),(0,0)),mode='edge'); m=b.copy(); m[:60]=sum(p[:,i:i+b.shape[1]]*q for i,q in enumerate(k)); return b*(1-w)+m*w
        return np.concatenate([top(fix(a[i:i+256],9)) for i in range(0,1024,256)]).astype(np.float32)
    return a
def enc(name,scale,q,s=.8):
    a=np.load(D/f'b-{name}.npy'); a[...,:3]*=WB; a=edge(a,name); al=a[...,3:]; a=blur(a[...,:3],s) if s else a[...,:3]; a=np.clip(a/scale,0,1); a=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055); r=np.random.default_rng(1); a=np.clip(a*255+r.random(a.shape)-.5,0,255).round().astype(np.uint8); b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',quality=q,method=6); print(name,a.shape,len(b.getvalue())//1000,'KB'); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def i16(a): return base64.b64encode(np.round(a).astype('<i2').tobytes()).decode()
def u16(a): return base64.b64encode(np.round(np.clip(a,0,1)*65535).astype('<u2').tobytes()).decode()
S={'desk':2.4,'map':2.4,'empty':2.4,'wall':1.5,'wallm':1.5,'furn':1.5,'win':3.2}; Q={'desk':93,'map':92,'empty':94,'wall':92,'wallm':96,'furn':86,'win':78}
tex={k:enc(k,S[k],Q[k],{'empty':3,'wallm':.9}.get(k,0)) for k in S}
b=io.BytesIO(); Image.open(D/'tile.png').save(b,'WEBP',quality=90,method=6); print('tile',len(b.getvalue())//1000,'KB'); tex['tile']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
g=np.load(D/'geo.npz'); geo={k:{'p':i16(g[k+'P']*60),'u':u16(g[k+'U'])} for k in ('wall','furn','win')}
o={'box':[-480,480,-262,474,272],'scale':S,'tex':tex,'geo':geo}
(OUT/'room.js').write_text('/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */\n/* 컴퓨터실: 미리 계산해 둔 빛과 모양 (tools/room/). 자동으로 만든 파일입니다. */\nK3.ROOM = '+json.dumps(o)+';\n',encoding='utf-8'); print('room.js',(OUT/'room.js').stat().st_size//1000,'KB')
# 물건에 비치는 방: 둥근 그림(256×128) → PMREM 은 env.py 가 만든다
p=np.load(D/'b-pano.npy')[...,:3]*WB; h,w=p.shape[:2]; H,W=128,256; o=np.zeros((H,W,3),np.float32)
for y in range(H):
    th=(.5-(y+.5)/H)*np.pi
    for x in range(W):
        a=((x+.5)/W-.5)*2*np.pi; d=(np.cos(a)*np.cos(th),np.sin(th),np.sin(a)*np.cos(th))       # three: u = atan(z,x)
        ph=np.arctan2(d[0],-d[2]); u=(ph/(2*np.pi)+.5)*w-.5; v=(.5-th/np.pi)*h-.5; x0=int(np.floor(u)); y0=int(np.floor(v)); fx,fy=u-x0,v-y0; s=lambda i,j:p[min(max(j,0),h-1),i%w]
        o[y,x]=(s(x0,y0)*(1-fx)+s(x0+1,y0)*fx)*(1-fy)+(s(x0,y0+1)*(1-fx)+s(x0+1,y0+1)*fx)*fy
np.minimum(o,14).astype('<f4').tofile(D/'pano.f32'); print('pano',o.mean((0,1)),o.max())
