# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""3D 가 준비되기 전에 먼저 보이는 흐린 방 그림(책상 그늘이 없는 빈 방)을 css/scene3d.css 의 --v3-room 에 담는다: python tools/lqip.py"""
import base64, io, pathlib, re
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 1600, 'height': 900}); g.goto((root / 'index.html').as_uri()); g.wait_for_function('S3._.ready', timeout=60000); g.wait_for_timeout(800)
    g.add_style_tag(content='#stage>*:not(#gl){visibility:hidden!important}'); g.evaluate("(()=>{const R=ROOM3._,e=R.tex.empty;R.floors.desk.material.uniforms.light.value=e;S3._.scene.traverse(o=>{if(o.near)o.near.material.uniforms.light.value=e})})();S3._.scene.children.forEach((o,i)=>{if(!o.near)o.traverse(q=>{if(q.isMesh)q.visible=false})});S3.invalidate(true)"); g.wait_for_timeout(700); im = Image.open(io.BytesIO(g.screenshot())).convert('RGB'); b.close()
im = im.filter(ImageFilter.GaussianBlur(14)).resize((96, 54), Image.LANCZOS); o = io.BytesIO(); im.save(o, 'WEBP', quality=70, method=6); u = 'data:image/webp;base64,' + base64.b64encode(o.getvalue()).decode()
c = root / 'css' / 'scene3d.css'; s = re.sub(r'\n?html\.v3\{--v3-room:.*?\}\n', '\n', c.read_text(encoding='utf-8')); i = s.index('.v3 body{'); s = s[:i] + f'html.v3{{--v3-room:url("{u}")}}\n' + s[i:]; c.write_text(s, encoding='utf-8', newline=''); print(len(u), 'B'); im.resize((960, 540)).save(root / 'tools' / 'room' / 'out' / 'lqip.png')
