# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""학교 컴퓨터실을 만들고 빛을 계산한다. 좌표는 three.js 와 같다(cm, y 위, +z 앉는 쪽) → 블렌더 (x, -z, y)
   python room.py preview front,title,back [spp]   |   python room.py bake .25 pano,wall,furn,win,desk   |   python room.py bake .25 empty,map,wallm --seats"""
import bpy, sys, math, numpy as np, pathlib
D=pathlib.Path(__file__).resolve().parent/'out'; RAD=math.pi/180
X0,X1,Z0,Z1,HH=-480,480,-262,474,272
CM=.01   # 블렌더에서는 미터로
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene
def T(p): return (p[0]*CM,-p[2]*CM,p[1]*CM)
def srgb(h):
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]
MATS={}
def mat(name,color,rough=.8,metal=0,emit=0,img=None,scale=120,bump=None):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n.get('Principled BSDF'); c=srgb(color) if isinstance(color,str) else list(color)
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    if img:
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(str(D/img)); g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/(scale*CM),)*3; l.new(g.outputs['Position'],mp.inputs['Vector']); l.new(mp.outputs['Vector'],t.inputs['Vector']); l.new(t.outputs['Color'],b.inputs['Base Color'])
    MATS[name]=m; return m
def mesh(name,v,f,m,group='room'):
    me=bpy.data.meshes.new(name); me.from_pydata([T(p) for p in v],[],f); me.update(); o=bpy.data.objects.new(name,me); me.materials.append(m); SC.collection.objects.link(o); o['g']=group; return o
def box(name,x0,x1,y0,y1,z0,z1,m,group='furn',bevel=0):
    v=[(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]; f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]; o=mesh(name,v,f,m,group)
    bm=o.modifiers.new('n','WEIGHTED_NORMAL') if 0 else None
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel*CM; b.segments=2
    return o
def quad(name,pts,m,group='room'): return mesh(name,pts,[(0,1,2,3)],m,group)

# ---------- 재질 ----------
wall=mat('wall','#ebe8e0',.9); low=mat('low','#d9d8cb',.85); floor=mat('floor','#cec8be',.32,img='tile.png'); trim=mat('trim','#8b8882',.6); ceil=mat('ceil','#f2efe8',.95); frame=mat('frame','#f1f0ec',.45)
birch=mat('birch','#d9bd92',.6); steel=mat('steel','#dfe2e2',.45); black=mat('black','#383a41',.5); dark=mat('dark','#42444b',.6); board=mat('board','#f4f4f0',.25); alu=mat('alu','#c4c8cb',.35,.6)
scr=mat('scr','#8fc0f2',.3,0,.9); panel=mat('panel','#fffaf2',.5,0,9); cream=mat('cream','#e6e0d2',.6); green=mat('green','#9fb7a4',.7)

# ---------- 방 ----------
SILL,HEAD=84,236; WIN=[(-232,-68),(-44,120)]      # 창 두 개(z)
quad('floor',[(X0,0,Z1),(X1,0,Z1),(X1,0,Z0),(X0,0,Z0)],floor)
quad('ceil',[(X0,HH,Z0),(X1,HH,Z0),(X1,HH,Z1),(X0,HH,Z1)],ceil)
WAIN=0
SK=9   # 걸레받이 높이: 벽 그림에 함께 굽는다
for y0,y1,m in ((0,SK,trim),(SK,HH,wall)):
    quad('wallN',[(X0,y0,Z0),(X1,y0,Z0),(X1,y1,Z0),(X0,y1,Z0)],m); quad('wallS',[(X1,y0,Z1),(X0,y0,Z1),(X0,y1,Z1),(X1,y1,Z1)],m); quad('wallW',[(X0,y0,Z1),(X0,y0,Z0),(X0,y1,Z0),(X0,y1,Z1)],m)
# 창이 있는 벽: 구멍을 피해 조각으로
def east(y0,y1,z0,z1,m=wall): quad('wallE',[(X1,y0,z0),(X1,y0,z1),(X1,y1,z1),(X1,y1,z0)],m)
east(0,SK,Z0,Z1,trim); east(SK,SILL,Z0,Z1); east(HEAD,HH,Z0,Z1); zs=[Z0]+[v for w in WIN for v in w]+[Z1]
for i in range(0,len(zs),2): east(SILL,HEAD,zs[i],zs[i+1])
for z0,z1 in WIN:
    t=16
    for a in ((X1,X1+t,SILL-2,SILL,z0,z1),(X1,X1+t,HEAD,HEAD+2,z0,z1),(X1,X1+t,SILL,HEAD,z0-2,z0),(X1,X1+t,SILL,HEAD,z1,z1+2)): box('reveal',*a,frame,'win')
    box('sill',X1-7,X1+t,SILL-3,SILL,z0-3,z1+3,frame,'win')
    zc=(z0+z1)/2
    for a in ((z0,z0+5),(z1-5,z1),(zc-3.5,zc+3.5)): box('mull',X1+8,X1+13,SILL,HEAD,*a,frame,'win')
    for y in (SILL,HEAD-5,HEAD-46): box('bar',X1+8,X1+13,y,y+5,z0,z1,frame,'win')
# 천장 등
for z in (-120,90,300):
    for x in (-250,0,250): box('lamp',x-60,x+60,HH-1.2,HH-.2,z-15,z+15,panel,'lamp')

# ---------- 가구 ----------
def school(b,z,c):
    """학교 의자(js 의 P3.chair 와 같은 치수). z = 앉는 판 가운데"""
    b(-19.5,19.5,32.9,35.1,z-18.5,z+18.5,c,.9); b(-18.5,18.5,46.5,63.5,z+18.6,z+20.4,c,.8)
    for x in (-17,17): b(x-1,x+1,0,33,z-15,z-13,steel); b(x-1,x+1,0,33,z+17,z+19,steel); b(x-1,x+1,33,60,z+17,z+19,steel); b(x-1,x+1,31,33,z-14,z+18,steel)
def station(cx,cz,ry,on=True,tower=1,chair=True,push=0):
    """옆자리 컴퓨터: 책상 + 모니터 + 본체 + 자판 (주인공 책상과 같은 치수)"""
    c,s=math.cos(ry*RAD),math.sin(ry*RAD); obs=[]
    def b(x0,x1,y0,y1,z0,z1,m,bv=0): o=box('st',x0,x1,y0,y1,z0,z1,m,'furn',bv); obs.append(o); return o
    b(-56,56,51.4,54,-31,31,birch,.4)
    for x in (-52,52):
        for z in (-26,26): b(x-1.6,x+1.6,0,51.4,z-1.6,z+1.6,steel)
        b(x-1.3,x+1.3,48,51,-26,26,steel)
    b(-52,52,48,51,-27.3,-24.7,steel)
    b(-27.3,27.3,67,101,-10,-7.4,black,.5); b(-26.2,26.2,71.4,99.8,-7.4,-7.3,scr if on else dark); b(-3,3,55,72,-13,-10,black); b(-12,12,54,55.2,-17,2,black,.3)
    b(-24,20,54,56,10,23,black,.4); b(28,34,54,57,10,20,black,1)
    if tower: b(60,78.5,0,37,-26,14,black,.8)
    if chair:
        z=42+push; school(b,z,mat('chairpc','#7d7896',.5))
    M=__import__('mathutils').Matrix; m=M.Translation(T((cx,0,cz)))@M.Rotation(ry*RAD,4,'Z')
    for o in obs: o.data.transform(m)
SEATS='--seats' in sys.argv                         # 구역 지도: 벽 쪽 옆자리 대신 여덟 자리를 놓는다(js/map3d.js 의 POS 와 같은 자리)
STATIONS=[] if SEATS else [(-446,30,90),(-446,205,90),(-446,380,90)]
for i,(x,z,r) in enumerate(STATIONS): station(x,z,r,on=True,push=[4,0,10][i])
def seat(cx,cz,kind,chair,turn):
    M=__import__('mathutils').Matrix; put=lambda obs,x,z,ry: [o.data.transform(M.Translation(T((x,0,z)))@M.Rotation(ry*RAD,4,'Z')) for o in obs]
    obs=[]
    def b(x0,x1,y0,y1,z0,z1,m,bv=0): o=box('st',x0,x1,y0,y1,z0,z1,m,'seat',bv); obs.append(o); return o
    b(-56,56,51.4,54,-31,31,birch,.4)
    for x in (-52,52):
        for z in (-26,26): b(x-1.6,x+1.6,0,51.4,z-1.6,z+1.6,steel)
        b(x-1.3,x+1.3,48,51,-26,26,steel)
    b(-52,52,48,51,-27.3,-24.7,steel)
    if kind=='pc': b(-27.3,27.3,67,101,-20,-17.4,black,.5); b(-3,3,55,72,-23,-20,black); b(-12,12,54,55.2,-27,-8,black,.3); b(-26,16,54,56,10,23,black,.4); b(28.7,47.3,1.4,37.4,-24,16,black,.8)
    if kind=='tower': b(-28,-9,54,97,-20,22,black,.6)
    if kind=='box': b(-30,10,54,72,-8,12,mat('red','#c8281e',.4),1); b(28,36,54,62,2,10,mat('red','#c8281e',.4),1)
    put(obs,cx,cz,0)
    if chair:
        obs=[]; school(b,0,mat('ch'+chair,chair,.5))
        put(obs,cx+turn[0],cz+40,turn[1])
def seats():
    C,X=-40,165; hw,pc='#b98a52','#7d7896'
    for x,z,k,ch,t in ((C,248,'pc','#6a6f7a',(-4,6)),(C+X,185,'tower',hw,(6,-14)),(C+X,48,'tower',hw,(6,8)),(C+X,-89,'pc',hw,(-4,-5)),(C-X,185,'pc',pc,(-4,5)),(C-X,48,'pc',pc,(-4,-7)),(C-X,-89,'pc',pc,(-4,12)),(C,-172,'box',None,(0,0))): seat(x,z,k,ch,t)
# 앞벽: 화이트보드
def whiteboard(x0,x1,y0,y1):
    box('wb',x0,x1,y0,y1,Z0,Z0+2,board,'furn'); t=2.4
    for a in ((x0-t,x1+t,y0-t,y0),(x0-t,x1+t,y1,y1+t),(x0-t,x0,y0,y1),(x1,x1+t,y0,y1)): box('wbf',*a,Z0,Z0+3.4,alu,'furn')
    box('tray',x0+20,x1-20,y0-3.4,y0-2.4,Z0,Z0+8,alu,'furn')
if '--noboard' not in sys.argv: whiteboard(-330,-40,92,212)
# 오른쪽 앞 구석: 낮은 수납장
box('cab',170,330,0,78,Z0+1,Z0+44,cream,'furn',.6)
for i in range(4): box('door',171.5+i*40,208.5+i*40,8,76,Z0+44,Z0+45.6,cream,'furn',.4); box('knob',(203 if i%2==0 else 175)+i*40,(205 if i%2==0 else 177)+i*40,44,54,Z0+45.6,Z0+47,alu,'furn')
box('top',168,332,78,80.4,Z0+1,Z0+46,birch,'furn',.4)

# ---------- 빛 ----------
w=bpy.data.worlds.new('w'); SC.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*[.78,.89,1.0],1); w.node_tree.nodes['Background'].inputs[1].default_value=9
def portal(z0,z1):
    l=bpy.data.lights.new('p','AREA'); l.shape='RECTANGLE'; l.size=(z1-z0)*CM; l.size_y=(HEAD-SILL)*CM; l.cycles.is_portal=True; o=bpy.data.objects.new('p',l); SC.collection.objects.link(o); o.location=T((X1+15,(SILL+HEAD)/2,(z0+z1)/2)); o.rotation_euler=(0,math.pi/2,0)
for q in WIN: portal(*q)
sun=bpy.data.lights.new('sun','SUN'); sun.energy=6.4; sun.angle=1.6*RAD; sun.color=(1,.93,.83); so=bpy.data.objects.new('sun',sun); SC.collection.objects.link(so)
from mathutils import Vector
def aim_sun(az,el):   # az: +x 에서 +z 쪽으로 도는 각
    L=Vector(T((math.cos(az*RAD)*math.cos(el*RAD),math.sin(el*RAD),math.sin(az*RAD)*math.cos(el*RAD)))).normalized(); so.rotation_euler=L.to_track_quat('Z','Y').to_euler()
aim_sun(21,14)
SC.render.engine='CYCLES'; cy=SC.cycles; cy.device='CPU'; cy.max_bounces=10; cy.diffuse_bounces=8; cy.sample_clamp_indirect=8; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.caustics_reflective=cy.caustics_refractive=False

def hero(f='hero.npz'):
    z=np.load(D/f); obs=[]
    for i in range(int(z['n'])):
        v=z[f'v{i}']; m=z[f'm{i}']; col=[max(0,min(1,float(c))) for c in m[:3]]
        me=bpy.data.meshes.new(f'h{i}'); n=len(v); me.from_pydata([T(p) for p in v.tolist()],[],[(a,a+1,a+2) for a in range(0,n,3)]); me.materials.append(mat(f'hm{i}',col,float(m[3]),float(m[4]))); o=bpy.data.objects.new(f'h{i}',me); SC.collection.objects.link(o); o['g']='hero'; obs.append(o)
    return obs
def camera(name):
    V={'front':((3,47,0),116,146,17,14,(386,76,979,640)),'title':((4,47,0),112,146,24,13,(700,70,659,680)),'back':((34.8,16.9,-24),46.5,67,168,15,(410,80,967,630)),'screen':((-15,85,-7),33,52,0,0,(398,88,840,532)),'side':((3,47,0),116*1.25,146*1.25,81,14,(386,76,979,640)),'left':((3,47,0),116*1.25,146*1.25,-48,14,(386,76,979,640)),'low':((34.8,16.9,-24),46.5*1.25,67*1.25,232,3,(410,80,967,630))}[name]
    at,h,wd,yaw,pitch,fr=V; W,H=1387,800; fov=24; px=max(h/fr[3],wd/fr[2])   # cm/px
    d=px*H/2/math.tan(fov/2*RAD); y,p=yaw*RAD,pitch*RAD; pos=Vector((at[0]+math.sin(y)*math.cos(p)*d,at[1]+math.sin(p)*d,at[2]+math.cos(y)*math.cos(p)*d))
    c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.sensor_height=24; c.lens=12/math.tan(fov/2*RAD); c.clip_start=.1; o=bpy.data.objects.new('c',c); SC.collection.objects.link(o); o.location=T(pos); fwd=Vector(T(at))-Vector(T(pos)); o.rotation_euler=fwd.to_track_quat('-Z','Y').to_euler(); SC.camera=o
    c.shift_x=-(fr[0]+fr[2]/2-W/2)/H; c.shift_y=(fr[1]+fr[3]/2-H/2)/H
    c.dof.use_dof=True; c.dof.focus_distance=d*CM; c.dof.aperture_fstop=.55; print(name,[round(a) for a in pos],round(d))
def look(exposure=0): SC.view_settings.view_transform='Standard'; SC.view_settings.exposure=exposure
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='preview':
    names=sys.argv[2].split(','); spp=int(sys.argv[3]) if len(sys.argv)>3 and sys.argv[3].isdigit() else 48; hero(); look(.12); cy.samples=spp; SC.render.resolution_x,SC.render.resolution_y=1040,600; SC.render.resolution_percentage=100
    for n in names: camera(n); SC.render.filepath=str(D/f'pv-{n}.png'); SC.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)

# ---------- 굽기 ----------
def add_uv(o,uv):
    l=o.data.uv_layers.new(name='b'); 
    for i,u in enumerate(uv): l.data[i].uv=u
def target(objs,img):
    for m in {s.material for o in objs for s in o.material_slots}:
        n=m.node_tree.nodes; t=n.get('BK') or n.new('ShaderNodeTexImage'); t.name='BK'; t.image=img; n.active=t; t.select=True
def bake(objs,name,w,h,spp,light):
    img=bpy.data.images.new(name,w,h,float_buffer=True,alpha=True); img.colorspace_settings.name='Non-Color'; target(objs,img)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; cy.samples=spp; b=SC.render.bake; b.margin=6; b.use_clear=True
    if light: bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=6)
    else: bpy.ops.object.bake(type='COMBINED',pass_filter={'DIRECT','INDIRECT','DIFFUSE','EMIT'},margin=6)
    a=np.empty(w*h*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1]; np.save(D/f'b-{name}.npy',a.astype(np.float32)); print('baked',name,a[...,:3].min(),a[...,:3].max(),a[...,:3].mean((0,1)),flush=True)
def geo(objs):
    """three 좌표의 삼각형 + 굽는 그림의 자리"""
    dg=bpy.context.evaluated_depsgraph_get(); P=[];U=[]
    for o in objs:
        me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); uv=me.uv_layers['b'].data; v=me.vertices
        for t in me.loop_triangles:
            for li,vi in zip(t.loops,t.vertices): c=o.matrix_world@v[vi].co; P.append((c.x/CM,c.z/CM,-c.y/CM)); U.append(tuple(uv[li].uv))
    return np.array(P,np.float32),np.array(U,np.float32)
FLAT='#cdc9c1'
def shot(name,c,out,up,w,h,res,spp):
    """면 바로 앞에서 정면으로 찍는다(직교 카메라). 그대로 그 면의 빛 그림이 되고 잡음도 지워진다"""
    k=bpy.data.cameras.new('o'); k.type='ORTHO'; k.ortho_scale=max(w,h)*CM; k.clip_start=.0005; k.clip_end=.2; o=bpy.data.objects.new('o',k); SC.collection.objects.link(o); O=Vector(out); p=Vector(c)+O*.35; o.location=T(p)
    f=Vector(T(-O)); u=Vector(T(up)); r=f.cross(u); from mathutils import Matrix; o.matrix_world=Matrix.Translation(Vector(T(p)))@Matrix((r,u,-f)).transposed().normalized().to_4x4(); SC.camera=o
    SC.render.resolution_x,SC.render.resolution_y=res; SC.render.resolution_percentage=100; SC.render.image_settings.file_format='OPEN_EXR'; SC.render.filepath=str(D/f'{name}.exr'); cy.samples=spp; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(str(D/f'{name}.exr'),check_existing=False); im.colorspace_settings.name='Non-Color'; a=np.empty(res[0]*res[1]*4,np.float32); im.pixels.foreach_get(a); return a.reshape(res[1],res[0],4)[::-1].copy()
def floor_light(name,res,spp):
    a=shot(name,((X0+X1)/2,0,(Z0+Z1)/2),(0,1,0),(0,0,-1),X1-X0,Z1-Z0,res,spp); a[...,:3]/=np.array(srgb(FLAT),np.float32); np.save(D/f'b-{name}.npy',a); print('lit',name,a[...,:3].min(),a[...,:3].max(),a[...,:3].mean((0,1)),flush=True)
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='bake':
    import time; t0=time.time(); q=float(sys.argv[2]) if len(sys.argv)>2 else 1; only=sys.argv[3].split(',') if len(sys.argv)>3 else None; do=lambda k: not only or k in only
    look(); n=floor.node_tree.nodes['Principled BSDF']; [floor.node_tree.links.remove(l) for l in list(n.inputs['Base Color'].links)]; n.inputs['Base Color'].default_value=(*srgb(FLAT),1); n.inputs['Specular IOR Level'].default_value=0; n.inputs['Roughness'].default_value=1; wall.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0; allo=[o for o in SC.objects if o.type=='MESH']; by=lambda n:[o for o in allo if o.name.split('.')[0]==n]; fl=by('floor')[0]
    add_uv(fl,[(0,0),(1,0),(1,1),(0,1)])                     # u = x, v = 1-z : 그림의 윗줄이 -z 벽 쪽
    # 벽: 한 장에 네 벽을 나눠 담는다 (세로 = 높이)
    W=960; walls=[(by('wallN'),'N'),(by('wallS'),'S'),(by('wallW'),'W'),(by('wallE'),'E')]; wo=[]; row=0
    for obs,k in walls:
        for o in obs:
            uv=[]
            for li in o.data.loops:
                c=o.data.vertices[li.vertex_index].co; x,y,z=c.x/CM,c.z/CM,-c.y/CM; a=((x-X0)/(X1-X0) if k in 'NS' else (z-Z0)/(Z1-Z0)); uv.append((.005+a*.99,(row+.02+y/HH*.96)/4))
            add_uv(o,uv); wo.append(o)
        row+=1
    bake_m=[mat(k,'#ffffff') for k in ()]
    for m in (alu,): m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=0
    furn=[o for o in allo if o.get('g') in ('furn','trim')]; win=[o for o in allo if o.get('g')=='win']
    def joined(obs,name):
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.select_set(True); bpy.context.view_layer.objects.active=o
            for md in list(o.modifiers): o.modifiers.remove(md)
        bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; o.data.uv_layers.new(name='b'); o.data.uv_layers.active=o.data.uv_layers['b']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
    F=joined(furn,'furn'); N=joined(win,'win')
    G={}
    for k,o in (('wall',wo),('furn',[F]),('win',[N])): G[k+'P'],G[k+'U']=geo(o)
    if not SEATS: np.savez(D/'geo.npz',**G)
    print({k:v.shape for k,v in G.items()},flush=True)
    if do('pano'):
        c=bpy.data.cameras.new('p'); c.type='PANO'
        try: c.panorama_type='EQUIRECTANGULAR'
        except Exception: c.cycles.panorama_type='EQUIRECTANGULAR'
        o=bpy.data.objects.new('p',c); SC.collection.objects.link(o); o.location=T((5,72,6)); o.rotation_euler=(math.pi/2,0,0); SC.camera=o; cy.samples=int(256*q); SC.render.resolution_x,SC.render.resolution_y=512,256; SC.render.resolution_percentage=100; SC.render.image_settings.file_format='OPEN_EXR'; SC.render.filepath=str(D/'pano.exr'); bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(str(D/'pano.exr')); im.colorspace_settings.name='Non-Color'; a=np.empty(512*256*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(256,512,4)[::-1]; np.save(D/'b-pano.npy',a); print('pano',a[...,:3].mean(),a.max(),round(time.time()-t0),flush=True)
    if do('empty'): floor_light('empty',(480,368),int(1200*q))
    if SEATS: seats()
    if do('map'): floor_light('map',(1440,1104),int(800*q))
    if do('wall') or do('wallm'):
        rows=[]; zc=(Z0+Z1)/2
        for k,c,out,w in (('N',(0,HH/2,Z0),(0,0,1),X1-X0),('S',(0,HH/2,Z1),(0,0,-1),X1-X0),('W',(X0,HH/2,zc),(1,0,0),Z1-Z0),('E',(X1,HH/2,zc),(-1,0,0),Z1-Z0)):
            a=shot('w'+k,c,out,(0,1,0),w,HH,(960,int(960*HH/w)),int(700*q)); a=a if k in 'NW' else a[:,::-1]                        # 그림의 왼쪽 = x0 / z0
            if k=='W': a=a[:,::-1]
            if k=='E': a=a[:,::-1]
            im=bpy.data.images.new('t',a.shape[1],a.shape[0],float_buffer=True,alpha=True); im.pixels.foreach_set(a[::-1].ravel()); im.scale(950,246); b=np.empty(950*246*4,np.float32); im.pixels.foreach_get(b); b=b.reshape(246,950,4)[::-1]; rows.append(np.pad(b,((5,5),(5,5),(0,0)),mode='edge')); print('wall',k,b[...,:3].mean((0,1)),flush=True)
        np.save(D/('b-wallm.npy' if SEATS else 'b-wall.npy'),np.concatenate(rows[::-1]))         # 첫 줄(N)이 맨 아래
    if do('furn'): bake([F],'furn',1024,1024,int(300*q),False)
    if do('win'): bake([N],'win',256,256,int(300*q),False)
    print('t',round(time.time()-t0),flush=True)
    if do('desk'): z=hero_occ=None; HF='occ.npz'; hs=hero(HF); floor_light('desk',(1440,1104),int(800*q)); [bpy.data.objects.remove(o) for o in hs]
    print('done',round(time.time()-t0),flush=True)
