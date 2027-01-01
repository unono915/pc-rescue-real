# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""방의 빛을 물건에 비추는 반사 그림으로 굽는다 → lib/env.js"""
import pathlib, base64
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent; D=R/'out'; root=R.parent.parent
JS = """(s0)=>{const {THREE}=K3,raw=Uint8Array.from(atob(s0),c=>c.charCodeAt(0)),f32=new Float32Array(raw.buffer),W=256,HH=128,px=new Float32Array(W*HH*4);for(let y=0;y<HH;y++)for(let x=0;x<W;x++){const a=((HH-1-y)*W+x)*3,b=(y*W+x)*4;px[b]=f32[a];px[b+1]=f32[a+1];px[b+2]=f32[a+2];px[b+3]=1}
const t=new THREE.DataTexture(px,W,HH,THREE.RGBAFormat,THREE.FloatType,THREE.EquirectangularReflectionMapping);t.magFilter=t.minFilter=THREE.LinearFilter;t.colorSpace=THREE.LinearSRGBColorSpace;t.needsUpdate=true;
const r=new THREE.WebGLRenderer(),pm=new THREE.PMREMGenerator(r),rt=pm.fromEquirectangular(t);const w=rt.width,h=rt.height,b=new Uint16Array(w*h*4);r.readRenderTargetPixels(rt,0,0,w,h,b);
const f=THREE.DataUtils.fromHalfFloat,o=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++){const c=[f(b[i*4]),f(b[i*4+1]),f(b[i*4+2])],m=Math.max(...c);if(m>1e-9){const e=Math.ceil(Math.log2(m)),k=255/Math.pow(2,e);for(let j=0;j<3;j++)o[i*4+j]=Math.min(255,Math.round(c[j]*k));o[i*4+3]=e+128}}
let s='';for(let i=0;i<o.length;i+=3000)s+=String.fromCharCode(...o.subarray(i,i+3000));return [w,h,btoa(s)]}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']); g=b.new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.goto('about:blank'); g.add_script_tag(path=str(root/'lib'/'three-kit.js')); w,h,s=g.evaluate(JS,base64.b64encode((D/'pano.f32').read_bytes()).decode()); b.close()
(root/'lib'/'env.js').write_text(f"/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */\n/* 컴퓨터실의 빛 (tools/room/env.py). RGBE {w}x{h} */\nK3.ENV = {{ w: {w}, h: {h}, d: '{s}' }};\n",encoding='utf-8'); print(w,h,round(len(s)/1e3),'KB')
