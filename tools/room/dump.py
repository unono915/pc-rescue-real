# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""주인공 책상(모형)을 삼각형 목록으로 꺼낸다 → hero.npz"""
import pathlib, base64, numpy as np
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent; P=(R.parent.parent/'index.html').as_uri()
JS="""()=>{const T=K3.THREE,out=[],s=S3._.scene;s.updateMatrixWorld(true);for(const id in S3._.ropes)S3._.ropes[id].group.visible=!window.__norope;const vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
s.traverse(o=>{if(!o.isMesh||!vis(o)||!o.castShadow||o.isInstancedMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,c=g.attributes.color,n=p.count,a=new Float32Array(n*3),v=new T.Vector3(),m=o.material.length?o.material[0]:o.material;if(m.transparent)return;
let cc=[m.color.r,m.color.g,m.color.b];if(c){let r=[0,0,0];for(let i=0;i<n;i++){r[0]+=c.getX(i);r[1]+=c.getY(i);r[2]+=c.getZ(i)}cc=cc.map((x,i)=>x*r[i]/n)}if(m.map&&!c)cc=[.72,.55,.36];
for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);a[i*3]=v.x;a[i*3+1]=v.y;a[i*3+2]=v.z}
const u=new Uint8Array(a.buffer);let q='';for(let i=0;i<u.length;i+=9000)q+=String.fromCharCode(...u.subarray(i,i+9000));out.push([btoa(q),cc,m.roughness,m.metalness||0,!!m.map&&!!c])});return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':1440,'height':830}); g.goto(P+'?go=power-1'); g.wait_for_function('S3._.ready',timeout=60000); g.wait_for_timeout(1500); g.evaluate('__norope='+('true' if len(__import__("sys").argv)>1 else 'false')); r=g.evaluate(JS); b.close()
d={}
for i,(s,c,ro,me,w) in enumerate(r):
    d[f'v{i}']=np.frombuffer(base64.b64decode(s),np.float32).reshape(-1,3); d[f'm{i}']=np.array([*c,ro,me,float(w)],np.float32)
np.savez_compressed(R/'out'/('occ.npz' if len(__import__('sys').argv)>1 else 'hero.npz'),n=len(r),**d); print(len(r),sum(len(d[f'v{i}']) for i in range(len(r)))//3)
