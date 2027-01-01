/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 딸깍! PC 구조대 — 실사 3D 현장
 * 상태(st, d)는 sim.js 가 정하고, 이 파일은 그 상태를 진짜 책상처럼 보여 주고 "어디를 가리켰나"만 알려 준다.
 *
 * 장면 명세
 *  1 배우는 것: 증상이 보일 때 켜져 있나 → 꽂혀 있나 → 설정이 맞나를 실제 물건에서 찾아 고친다.
 *  2 주인공: 컴퓨터 한 대(모니터·본체·키보드·마우스)와 그 책상. 앞 보기에서 무대 폭의 75~85%. 뒤 보기에서는 본체 뒤판이 무대 높이의 80%.
 *  3 부품: 본체(앞판·전원 버튼·불빛·DVD·흡기구 / 파워·스위치·전원 단자·팬·메인보드 단자판·확장 슬롯·그래픽카드), 모니터(베젤·입력/전원 버튼·불빛·받침·뒤 단자), 키보드, 마우스, 멀티탭, 선 8가지와 플러그 7가지
 *  4 조연: 공유기·옆 친구 태블릿(인터넷 출동에서만), 이어폰(소리 출동에서만)
 *    배경은 햇빛 드는 학교 컴퓨터실(room3d.js): 벽·창·칠판·옆자리 컴퓨터. 초점 밖이라 흐리고, 책상 둘레 바닥만 또렷하다
 *  5 색: 벽 #ebe8e0 · 바닥 타일 #cdc9c1 · 글자 #3d3a4f · 주인공 검정 플라스틱 #26272b · 강조 코랄 #ff7a6b · 보조 자작나무 #dcb98a / 아연도금 #c6cacf
 *  6 시점: 앞(yaw 17) / 뒤(yaw 168) / 화면 정면(크게 보기) / 타이틀 / 결과. 앞↔뒤는 책상을 빙 돌아간다.
 *  7 조작: 빈 곳을 끌어 돌려 보기 + 휠로 다가가기, 단추 누르기, 선 끝을 끌어 꽂기(줄은 중력으로 늘어진다)
 *  8 뺄 것: 단색 바탕, 방 안의 잡동사니(화분·포스터·책), 사람 모형, 허공에 뜬 와이파이 물결
 *
 * 단위 1 = 1cm, y 가 위, 책상 앞(앉는 쪽)이 +z. 화면 좌표는 모두 무대 좌표(높이 800, 폭 STAGE.W).
 */
(function () {
  'use strict';
  const K = window.K3, P3 = window.P3 = window.P3 || {};
  const S3 = window.S3 = { ok: false };
  if (!K) return;
  const { THREE, Tween, ease, frame, projector } = K;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const RAD = Math.PI / 180, H = 800;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 자리 (cm) ---------------- */
  const DESK_Y = 54;                              // 책상 윗면
  const AT = {
    monitor: [-15, DESK_Y, -9], keyboard: [-17, DESK_Y, 17], mouse: [13, DESK_Y, 17], headset: [32, DESK_Y, 14],
    tower: [59, 0, -6], strip: [18.5, 0, -6], router: [31, DESK_Y, -15], mate: [-55, DESK_Y, 6]
  };
  // 선이 책상 뒤로 넘어가는 자리(고정), 바닥에 빠졌을 때 놓이는 자리와 방향
  const EDGE_Z = -33.2;
  const CLIP = { hdmi: [30, 50], dp: [33.5, 50], monpower: [4, 50], mouse: [23, 50], keyboard: [18.5, 50], headset: [38, 50], lan: [41.5, 50] };
  const FLOOR = { pcpower: [46, -38, 20], monpower: [13, -32, 66], hdmi: [20, -41, -68], dp: [23, -46, -60], mouse: [35, -38, 66], keyboard: [28, -43, 60], headset: [28, -42, -64], lan: [32, -41, -68] };
  const LEN = { hdmi: 70, dp: 71, monpower: 70, pcpower: 54, mouse: 63, keyboard: 65, headset: 62, lan: 63 };
  const RAD_OF = { hdmi: .36, dp: .36, monpower: .4, pcpower: .42, mouse: .2, keyboard: .22, headset: .15, lan: .3 };
  // 선 색: 진짜 물건의 색 (게임 규칙의 색 이름과 어긋나지 않게 랜선은 노랑, 이어폰은 초록 플러그)
  const SKIN = { hdmi: '#1d1e21', dp: '#232428', monpower: '#1b1c1f', pcpower: '#1b1c1f', mouse: '#2b2c30', keyboard: '#2b2c30', headset: '#e9e9ec', lan: '#eab92f' };
  const PLUG_COLOR = { hdmi: '#1d1e21', dp: '#232428', monpower: '#1b1c1f', pcpower: '#1b1c1f', mouse: '#2b2c30', keyboard: '#2b2c30', headset: '#57b884', lan: '#eab92f' };

  /* ---------------- 시점 ---------------- */
  // at 을 free 사각형 가운데에 두고 height × width(cm)가 다 들어오게 한다
  const left = () => 28 + 330 + Math.min(window.STAGE.dx, 150) + 14;
  // 무대에서 크게 본 화면(#os, #drill)이 놓이는 자리
  const screenRect = () => ({ x: 398 + window.STAGE.sh, y: 88, w: 840, h: 532 });
  const VIEWS = {
    front: () => ({ at: [3, 47, 0], height: 116, width: 146, yaw: 17, pitch: 14, free: { x: left(), y: 76, w: window.STAGE.W - left() - 22, h: 640 }, sun: [.46, 1, .66] }),
    back: () => ({ at: [34.8, 16.9, -24], height: 46.5, width: 67, yaw: 168, pitch: 15, free: { x: left() + 24, y: 80, w: window.STAGE.W - left() - 34, h: 630 }, sun: [.46, 1, -.66] }),
    title: () => ({ at: [4, 47, 0], height: 112, width: 146, yaw: 24, pitch: 13, free: { x: window.STAGE.W * .505, y: 70, w: window.STAGE.W * .475, h: 680 }, sun: [.46, 1, .66] }),
    result: () => ({ at: [3, 47, 0], height: 116, width: 146, yaw: 17, pitch: 14, free: { x: 40, y: 90, w: window.STAGE.W - 80 - 450 - 80, h: 640 }, sun: [.46, 1, .66] }),
    // 화면 정면: 3D 화면 네 모서리가 DOM 화면(rect)과 정확히 겹친다
    screen: () => ({ at: mon.screenAt.toArray(), height: mon.screenH, width: mon.screenW, yaw: 0, pitch: 0, free: screenRect(), sun: [.46, 1, .66] })
  };
  const LIMIT = { yaw: [-48, 232], pitch: [3, 40], zoom: [.8, 4.2] };

  let renderer, scene, cam, tween, light, room, roomReady, canvas, stageEl, wake = () => {}, raf = 0;
  let mon, tower, strip, router, keyb, mouse, headset, tablet, phone, desk, screenTex, screenCtx, glow;
  let view = 'front', on = false, project = () => [0, 0], shadowDirty = true, dirty = true, lastFrame = 0, blinkOn = true, frameCost = 0, slow = 0, quality = 1, level = 1, turned = 0;
  const orbit = { yaw: 0, pitch: 0, zoom: 1, pan: V(0, 0, 0) };
  const ropes = {}; const hooks = { frame: [], flip: null };
  let S = null;                                   // 지금 보여 주는 상태 { st, d, mission }

  /* ---------------- 준비 ---------------- */
  // 글과 단추가 먼저 보이고, 그다음 물건을 만들고, 그림 준비(셰이더)가 끝나면 현장이 떠오른다
  let built = false, ready = false; const wait = {};
  function init(el) {
    stageEl = el; canvas = document.createElement('canvas'); canvas.id = 'gl'; el.insertBefore(canvas, el.firstChild);
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { canvas.remove(); return false; }
    // 그래픽 장치 없이 CPU 로만 그리는 컴퓨터는 1초에 서너 장뿐이라 평면 그림(art.js)으로 바꾼다 (?3d 를 붙이면 그래도 3D)
    const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), who = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    if (/swiftshader|basic render|llvmpipe|software/i.test(who) && !/[?&]3d/.test(location.search)) { renderer.dispose(); canvas.remove(); return false; }
    S3.ok = true; tween = new Tween(); const go = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { try { setup(); } catch (e) { console.error(e); window.goFlat(); } }, 0)));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    // 그래픽 장치가 멈추면 제자리에서 되살리지 않고(그림이 일부만 돌아온다) 다시 열게 안내한다
    canvas.addEventListener('webglcontextlost', () => { S3.lost = true; canvas.classList.remove('lit'); if (hooks.dead) hooks.dead(); });
    return true;
  }
  function setup() {
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1.6, 20, 1600);
    light = lamp(scene, { size: 92, floor: '#8f877b', shade: '#4a4138', shadow: .2, key: 1.8, env: 1.25 });
    roomReady = window.ROOM3.init(env); scene.background = null; room = window.ROOM3.stage('desk'); scene.add(room);
    renderer.shadowMap.autoUpdate = false; light.sun.shadow.radius = 7; light.sun.shadow.mapSize.set(1024, 1024); light.sun.shadow.normalBias = .3; light.sun.shadow.bias = -.0008;
    build(); ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, .13, 10, 40), new THREE.MeshBasicMaterial({ color: '#ff7a6b', toneMapped: false })); ring.visible = false; scene.add(ring);
    built = true; resize(); if (wait.sync) sync(...wait.sync); setPose(view, 0); snap();
    window.addEventListener('resize', () => setTimeout(() => { resize(); setPose(view, 0); invalidate(true); if (window.MAP3) window.MAP3.dirty(true); }, 0));
    const lit = () => { ready = true; if (!S3.lost && world === 'desk') canvas.classList.add('lit'); invalidate(true); if (hooks.ready) hooks.ready(); };
    if (window.MAP3) window.MAP3.init({ renderer, showroom: lamp, onReady: () => { if (world === 'map' && hooks.ready) hooks.ready(); }, parts: spares });
    Promise.all([renderer.compileAsync(scene, cam), roomReady]).then(lit, lit); raf = requestAnimationFrame(tick);
    if (window.WINUI) window.WINUI.onload = () => { if (S) paintNow(performance.now()); }; // 화면 속 아이콘을 다 읽으면 한 번 더
  }
  /* 지도에 놓을 물건들: 멀쩡한 모습으로 잠깐 돌려놓고 본뜬 뒤, 하던 출동의 모습으로 되돌린다 */
  let copies = null;
  function spares() {
    if (copies) return copies; copies = {}; dress({ tap: true, cables: {} }); mon.set({ monpower: false });
    for (const [k, o] of Object.entries({ desk, mon, tower, strip, router, keyb, mouse })) copies[k] = { ...o, group: o.group.clone() };
    if (S) dress(S.st); return copies;
  }
  // 책상과 지도가 같은 방 조명을 나눠 쓴다
  let env = null;
  function lamp(sc, o) { const G = THREE.PMREMGenerator.prototype, was = G.fromScene; if (K.ENV) G.fromScene = () => ({ texture: env || (env = bakedEnv()) }); const l = K.showroom(renderer, sc, o); G.fromScene = was; return l; }
  // 미리 구워 둔 방 조명(lib/env.js)
  function bakedEnv() {
    const { w, h, d } = K.ENV, s = atob(d), o = new Uint16Array(w * h * 4), hf = THREE.DataUtils.toHalfFloat, one = hf(1);
    for (let i = 0; i < w * h * 4; i += 4) { const e = s.charCodeAt(i + 3), k = e ? Math.pow(2, e - 128) / 255 : 0; for (let j = 0; j < 3; j++) o[i + j] = hf(s.charCodeAt(i + j) * k); o[i + 3] = one; }
    const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat, THREE.HalfFloatType, THREE.CubeUVReflectionMapping); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  }
  let sized = ''; const size = () => [window.STAGE.W, window.STAGE.sc, window.innerHeight].join();
  function resize() {
    const { W, sc } = window.STAGE, over = S3.over = Math.max(0, Math.ceil((window.innerHeight / sc - H) / 2)), h = H + over * 2; sized = size(); const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    renderer.setPixelRatio(1); renderer.setSize(Math.round(W * sc * dpr), Math.round(h * sc * dpr), false);
    canvas.style.width = W + 2 + 'px'; canvas.style.left = '-1px'; canvas.style.height = h + 'px';   // 양옆으로 한 픽셀씩 넓혀, 소수점 자리에서 뒤 그림이 한 줄 비치지 않게 한다
    canvas.style.top = -over + 'px';   // 세로로 긴 창에서는 무대 위아래까지 방이 이어진다
  }
  const invalidate = (shadow) => { dirty = true; if (shadow) shadowDirty = true; };

  /* ---------------- 물건 놓기 ---------------- */
  const place = (o, [x, y, z], ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
  function build() {
    desk = P3.desk(K, { y: DESK_Y }); scene.add(desk.group);
    mon = P3.monitor(K); place(mon.group, AT.monitor);
    keyb = P3.keyboard(K); place(keyb.group, AT.keyboard);
    mouse = P3.mouse(K); place(mouse.group, AT.mouse, -.08);
    headset = P3.headset(K); place(headset.group, AT.headset);
    tower = P3.tower(K); place(tower.group, AT.tower);
    strip = P3.strip(K); place(strip.group, AT.strip);
    router = P3.router(K); place(router.group, AT.router, -.12);
    tablet = P3.tablet(K); place(tablet.group, AT.mate, .42);
    phone = P3.phone(K); place(phone.group, AT.mate, .42);
    // 바닥 그림자
    [[AT.tower, 27, 48, .5], [AT.strip, 45, 13, .42]].forEach(([p, w, d, o]) => { const c = K.contact(w, d, o, '#4d4338'); c.position.set(p[0], .06, p[2]); scene.add(c); });
    for (const [k, p, ry] of [['mon', AT.monitor, 0], ['keys', AT.keyboard, 0], ['mouse', AT.mouse, -.08], ['router', AT.router, -.12]]) { const g = k === 'router' ? router.group : new THREE.Group(); if (k !== 'router') place(g, p, ry); P3.sit(K, g, k); }
    // 모니터 화면
    scene.updateMatrixWorld(true);
    const s = mon.screen, cv = document.createElement('canvas'); cv.width = 1260; cv.height = 798; screenCtx = cv.getContext('2d');
    screenTex = new THREE.CanvasTexture(cv); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8; screenTex.generateMipmaps = true;
    s.material = new THREE.MeshStandardMaterial({ color: '#08090c', roughness: .2, metalness: 0, emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 1, toneMapped: false, envMapIntensity: .5 });
    mon.screenAt = s.getWorldPosition(V(0, 0, 0)); mon.screenW = s.geometry.parameters.width; mon.screenH = s.geometry.parameters.height;
    glow = K.contact(62, 30, .13, '#a9cdf5'); glow.material.blending = THREE.AdditiveBlending; glow.position.set(AT.monitor[0], DESK_Y + .08, 10); scene.add(glow);
    // 고정된 선(책상 위)과 움직이는 선(책상 뒤 → 플러그)
    Object.keys(SKIN).forEach(id => { ropes[id] = new Rope(id); });
  }
  /* ---------------- 플러그와 줄 ---------------- */
  const Q = { a: new THREE.Quaternion(), b: new THREE.Quaternion() }, ZP = V(0, 0, 1);
  // 꽂는 방향 dir, 비틀기 roll → 자세
  function aimQ(dir, roll, up) {
    const z = dir.clone().normalize(), y0 = up || (Math.abs(z.y) > .9 ? V(0, 0, -1) : V(0, 1, 0)), x = V(0, 0, 0).crossVectors(y0, z).normalize(), y = V(0, 0, 0).crossVectors(z, x);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return q.multiply(Q.a.setFromAxisAngle(ZP, roll || 0));
  }
  // 구멍의 세계 좌표: { p, dir(꽂는 방향), q }
  const PORT_CACHE = {};
  function portAt(id) {
    if (PORT_CACHE[id]) return PORT_CACHE[id];
    const own = id.startsWith('tap') ? strip : tower, o = own.ports[id]; if (!o) return null;
    own.group.updateMatrixWorld(true);
    const p = V(...o.p).applyMatrix4(own.group.matrixWorld), n = V(...o.n).transformDirection(own.group.matrixWorld);
    return (PORT_CACHE[id] = { p, n, q: aimQ(n.clone().negate(), o.roll || 0), kind: o.kind });
  }
  const N = 26, G = -.052, TMP = V(0, 0, 0), T2 = V(0, 0, 0);
  class Rope {
    constructor(id) {
      this.id = id; this.info = window.SIM.CABLE_INFO[id]; this.r = RAD_OF[id]; this.seg = LEN[id] / (N - 1);
      this.plug = P3.plug(K, this.info.kind, PLUG_COLOR[id], id); this.group = new THREE.Group(); this.group.add(this.plug.group); this.group.visible = false; scene.add(this.group);
      this.mat = new THREE.MeshStandardMaterial({ color: SKIN[id], roughness: id === 'lan' ? .42 : .56 });
      this.pos = Array.from({ length: N }, () => V(0, 0, 0)); this.old = this.pos.map(p => p.clone());
      this.mesh = ropeMesh(this.mat); this.shade = ropeShade(); this.group.add(this.mesh, this.shade);
      this.pose = { p: V(0, 0, 0), q: new THREE.Quaternion() }; this.awake = 0; this.where = undefined; this.move = null;
      this.staticPart();
    }
    /* 책상 위쪽의 움직이지 않는 부분. 줄이 매달리는 자리(anchor)도 정한다 */
    staticPart() {
      const id = this.id, wp = (own, k) => { own.group.updateMatrixWorld(true); return V(...own.anchors[k]).applyMatrix4(own.group.matrixWorld); };
      let pts = null; const c = CLIP[id], z = EDGE_Z, y = DESK_Y + this.r;
      const over = (x) => [[x, y, -30.2], [x, y - .5, -31.9], [x, DESK_Y - 2.6, z + .1], [x, c[1] - 1, z], [x, c[1] - 1.8, z]];
      if (id === 'pcpower') { this.anchor = portAt('tap1').p.clone(); this.head = P3.plug(K, 'plug', SKIN[id], 'pcpower-tap'); this.head.group.position.copy(portAt('tap1').p); this.head.group.quaternion.copy(portAt('tap1').q); scene.add(this.head.group); this.anchor.y += -this.head.tail; this.out = V(0, 1, 0); }
      else if (id === 'hdmi' || id === 'dp' || id === 'monpower') { const a = wp(mon, id), s = id === 'monpower' ? -1 : 1; pts = [[a.x, a.y, a.z], [a.x, a.y - 3, a.z - .3], [a.x + s * .8, DESK_Y + 7, a.z - 2.2], [a.x + (c[0] - a.x) * .35, y + .6, -23.5 - (id === 'dp' ? 1.2 : 0)], [a.x + (c[0] - a.x) * .8, y, -25.6 - (id === 'dp' ? 1 : 0)], ...over(c[0])]; }
      else if (id === 'mouse') { const a = wp(mouse, 'cable'); pts = [[a.x, a.y, a.z], [a.x + .5, y, a.z - 3], [a.x + 4.5, y, -1], [c[0] - .5, y, -14], ...over(c[0])]; }
      else if (id === 'keyboard') { const a = wp(keyb, 'cable'); pts = [[a.x, a.y, a.z], [a.x + 1, y, a.z - 2.5], [a.x + 13, y, 3.4], [c[0] - 3, y, -8], ...over(c[0])]; }
      else if (id === 'headset') { const a = wp(headset, 'cable'); pts = [[a.x, a.y, a.z], [a.x - 1.5, y, a.z - 4], [a.x + 1.5, y, -6], [c[0], y, -20], ...over(c[0])]; }
      else if (id === 'lan') { const a = wp(router, 'lan'), k = P3.plug(K, 'lan', PLUG_COLOR.lan, 'lan').group, e = V(0, 0, this.plug.tail + .1).applyQuaternion(router.group.quaternion).add(a); k.position.copy(a); k.quaternion.copy(router.group.quaternion); this.group.add(k); pts = [[e.x, e.y, e.z], [e.x + .3, e.y - .35, e.z - 1], [e.x + (c[0] - e.x) * .5, y + .1, e.z - 2.7], ...over(c[0])]; }
      if (pts) {
        const m = new THREE.Mesh(K.tube(pts, this.r, this.r, 90, 8), this.mat); m.castShadow = m.receiveShadow = true; this.group.add(m);
        this.anchor = V(c[0], c[1] - 1, z); this.out = V(0, -1, 0);
      }
      this.fixed = [this.anchor.clone(), this.anchor.clone().addScaledVector(this.out, this.seg)];
    }
    /* 플러그가 있어야 할 자리 */
    rest(port) {
      if (port) { const o = portAt(port); return { p: o.p.clone(), q: o.q.clone() }; }
      const [x, z, turn] = FLOOR[this.id], d = V(Math.sin((180 + turn) * RAD), .1, Math.cos((180 + turn) * RAD));
      return { p: V(x, this.plug.floorY || 1.1, z), q: aimQ(d, 0) };
    }
    setPort(port, animate) {
      if (this.where === port) return; const first = this.where === undefined; this.where = port; const to = this.rest(port);
      if (first || !animate || reduced()) { this.pose = to; this.lay(); this.settle(first ? 260 : 120); this.draw(); return; }
      // 꽂을 때: 구멍 앞에서 멈췄다가 쑥 들어간다
      const from = { p: this.pose.p.clone(), q: this.pose.q.clone() }, stops = [];
      if (port) { const n = portAt(port).n; stops.push([to.p.clone().addScaledVector(n, 2.6), to.q, 190], [to.p, to.q, 130]); } else stops.push([to.p, to.q, 260]);
      this.run(from, stops);
    }
    run(from, stops) { this.move = { t0: performance.now(), from, stops, i: 0 }; this.awake = 90; invalidate(); }
    // 처음 자리: 매달린 곳에서 플러그까지 느슨한 곡선
    lay() {
      const a = this.fixed[1], b = this.tailAt(1), low = Math.min(a.y, b.y) * .25;
      for (let i = 0; i < N; i++) { const k = i / (N - 1); this.pos[i].lerpVectors(a, b, k); this.pos[i].y -= Math.sin(k * Math.PI) * Math.max(0, this.pos[i].y - low) * .6; this.pos[i].z -= Math.sin(k * Math.PI) * 6; if (this.pos[i].y < this.r) this.pos[i].y = this.r; this.old[i].copy(this.pos[i]); }
    }
    tailAt(k) { return TMP.set(0, 0, this.plug.tail - k * this.seg).applyQuaternion(this.pose.q).add(this.pose.p).clone(); }
    settle(n) { for (let i = 0; i < n; i++) this.step(); this.awake = 0; }
    step() {
      const p = this.pos, o = this.old, seg = this.seg, a0 = this.fixed[0], a1 = this.fixed[1], b0 = this.tailAt(0), b1 = this.tailAt(1); let e = 0;
      for (let i = 0; i < N; i++) {
        const q = p[i], w = o[i], onFloor = q.y <= this.r + .05, f = onFloor ? .55 : .94, vx = (q.x - w.x) * f, vy = (q.y - w.y) * .94, vz = (q.z - w.z) * f;
        w.copy(q); q.x += vx; q.y += vy + G; q.z += vz; e = Math.max(e, Math.abs(vx) + Math.abs(vy) + Math.abs(vz));
      }
      for (let k = 0; k < 14; k++) {
        p[0].copy(a0); p[1].copy(a1); p[N - 1].copy(b0); p[N - 2].copy(b1);
        for (let i = 0; i < N - 1; i++) {
          const A = p[i], B = p[i + 1]; T2.subVectors(B, A); const l = T2.length() || 1e-5, c = (l - seg) / l; T2.multiplyScalar(c * .5);
          const fa = i <= 1, fb = i + 1 >= N - 2; if (fa && fb) continue; if (fa) B.addScaledVector(T2, -2); else if (fb) A.addScaledVector(T2, 2); else { A.add(T2); B.sub(T2); }
        }
        // 뻣뻣함: 한 칸 건너 두 점이 너무 가까워지지 않게 (꺾이지 않고 둥글게 휜다)
        for (let i = 0; i < N - 2; i++) { const A = p[i], B = p[i + 2]; T2.subVectors(B, A); const l = T2.length() || 1e-5, min = seg * 1.72; if (l < min) { T2.multiplyScalar((l - min) / l * .3); if (i > 1) A.add(T2); if (i + 2 < N - 2) B.sub(T2); } }
        for (let i = 2; i < N - 2; i++) this.collide(p[i]);
      }
      return e;
    }
    collide(q) {
      if (q.y < this.r) q.y = this.r;
      const t = AT.tower, hx = 10.2, hz = 20.8, x = q.x - t[0], z = q.z - t[2];
      if (q.y < 37.6 && Math.abs(x) < hx && Math.abs(z) < hz) { const back = z + hz, side = x + hx; if (back < side + 4) q.z = t[2] - hz; else q.x = t[0] - hx; }
      const s = AT.strip, sx = q.x - s[0], sz = q.z - s[2]; if (q.y < 4.4 + this.r && Math.abs(sx) < 19 && Math.abs(sz) < 3.6) q.y = 4.4 + this.r;
      if (q.y > DESK_Y - 4 && q.z > -32 && q.z < 32 && q.x < 47) q.z = -32.4;
    }
    tick(now) {
      if (this.move) {
        const m = this.move, [p, q, d] = m.stops[m.i], k = Math.min(1, (now - m.t0) / d), f = m.i === m.stops.length - 1 && m.i ? k * k : ease.out(k);
        this.pose.p.lerpVectors(m.from.p, p, f); this.pose.q.slerpQuaternions(m.from.q, q, f);
        if (k >= 1) { m.from = { p: p.clone(), q: q.clone() }; m.t0 = now; m.i++; if (m.i >= m.stops.length) this.move = null; }
        this.awake = 90;
      }
      if (this.awake <= 0) return false;
      let e = 0; for (let i = 0; i < 2; i++) e = this.step();
      this.awake = e < .012 && !this.move && drag?.id !== this.id ? this.awake - 6 : Math.min(this.awake, 90) - .5; this.draw(); return true;
    }
    draw() { this.plug.group.position.copy(this.pose.p); this.plug.group.quaternion.copy(this.pose.q); drawRope(this.mesh, this.pos, this.r); drawShade(this.shade, this); }
  }
  /* 바닥에 놓인 선과 플러그 밑의 옅은 그늘: 바닥을 따라가는 띠. 떠 있을수록 옅고 넓다 */
  const SECT = N + 4;
  function ropeShade() {
    const g = new THREE.BufferGeometry(), I = [], c = new Float32Array(SECT * 12); C3.set('#4d4338'); for (let i = 0; i < SECT * 3; i++) c.set([C3.r, C3.g, C3.b, 0], i * 4);
    for (let i = 0; i < SECT - 1; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; I.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SECT * 9), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 1; return m;
  }
  const line = Array.from({ length: SECT }, () => V(0, 0, 0)), C3 = new THREE.Color();
  function drawShade(m, r) {
    const P = m.geometry.attributes.position, A = m.geometry.attributes.color; for (let i = 0; i < N; i++) line[i].copy(r.pos[i]); for (let i = 0; i < 4; i++) line[N + i].set(0, 0, r.plug.tail * (.9 - i * .32)).applyQuaternion(r.pose.q).add(r.pose.p);
    for (let i = 0; i < SECT; i++) {
      const q = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(SECT - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, body = i >= N ? .55 : 0, h = Math.max(0, q.y - r.r - body), w = r.r * 1.6 + .75 + body + h * .5, o = q.z < -22 || q.z > 22 || Math.abs(q.x - AT.tower[0]) > 11 ? .8 * Math.max(0, 1 - h / 5) ** 2 * Math.min(1, l / (Math.abs(b.y - a.y) + 1e-3)) ** 2 : 0;   // 곧게 매달린 부분은 그늘이 없다
      for (const [j, s] of [[0, -1], [1, 0], [2, 1]]) { P.setXYZ(i * 3 + j, q.x - dz / l * w * s, .07, q.z + dx / l * w * s); A.setW(i * 3 + j, s ? 0 : o); }
    }
    P.needsUpdate = A.needsUpdate = true;
  }

  /* 줄 굵기를 가진 관: 점을 한 번 부드럽게 나눠 꼭짓점만 갱신한다 */
  const RING = 8, SUB = 3, ROWS = (N - 1) * SUB + 1;
  function ropeMesh(material) {
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * RING * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ROWS * RING * 3), 3));
    for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < RING; j++) { const a = i * RING + j, b = i * RING + (j + 1) % RING; idx.push(a, b, a + RING, b, b + RING, a + RING); }
    g.setIndex(idx); const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
  }
  const CR = Array.from({ length: ROWS }, () => V(0, 0, 0)), nrm = V(0, 0, 0), bin = V(0, 0, 0), tan = V(0, 0, 0);
  function drawRope(mesh, p, r) {
    for (let i = 0; i < ROWS; i++) {
      const s = Math.min(N - 2, Math.floor(i / SUB)), t = i / SUB - s, a = p[Math.max(0, s - 1)], b = p[s], c = p[s + 1], d = p[Math.min(N - 1, s + 2)], t2 = t * t, t3 = t2 * t;
      for (const k of ['x', 'y', 'z']) CR[i][k] = .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
    }
    const P = mesh.geometry.attributes.position, M = mesh.geometry.attributes.normal; nrm.set(1, 0, 0);
    for (let i = 0; i < ROWS; i++) {
      tan.subVectors(CR[Math.min(ROWS - 1, i + 1)], CR[Math.max(0, i - 1)]).normalize(); nrm.addScaledVector(tan, -nrm.dot(tan)); if (nrm.lengthSq() < 1e-6) nrm.set(0, 0, 1).addScaledVector(tan, -tan.z); nrm.normalize(); bin.crossVectors(tan, nrm);
      for (let j = 0; j < RING; j++) { const w = j / RING * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), n = i * RING + j, nx = nrm.x * c + bin.x * s, ny = nrm.y * c + bin.y * s, nz = nrm.z * c + bin.z * s; P.setXYZ(n, CR[i].x + nx * r, CR[i].y + ny * r, CR[i].z + nz * r); M.setXYZ(n, nx, ny, nz); }
    }
    P.needsUpdate = M.needsUpdate = true;
  }

  /* ---------------- 상태 → 장면 ---------------- */
  // 화면을 크게 볼 때는 옆 친구 물건이 왼쪽 카드 밑으로 삐져나오므로 치워 둔다
  let near = false; const mates = () => { tablet.group.visible = !!tablet.want && !near; phone.group.visible = !!phone.want && !near; };
  let ring;
  const paintNow = (t) => { P3.paintScreen(screenCtx, 1260, 798, S.st, S.d, { mission: S.mission, t }); screenTex.needsUpdate = true; dirty = true; };
  /* 부품의 겉모습: 그래픽카드, 파워 스위치, 번호와 딱지, 멀티탭, 모니터 뒤에 꽂힌 것 */
  function dress(st) {
    tower.set({ gpu: st.gpu !== false, psu: st.psu !== false, lab: !!st.lab, tag: st.tagged === 'port' ? (st.deadPorts[0] || null) : null });
    strip.set({ tap: !!st.tap }); mon.set({ hdmi: st.cables.hdmi !== undefined, dp: st.cables.dp !== undefined, monpower: true });
  }
  function sync(st, d, opt) {
    opt = opt || {}; const first = !S || S.key !== opt.key;
    if (first && drag) { drag = null; ring.visible = false; } // 들고 있던 선은 다음 장면으로 넘어가지 않는다
    S = { st, d, key: opt.key, mission: opt.mission };
    const n = st.net, home = opt.mission && opt.mission.home;
    dress(st);
    headset.group.visible = st.cables.headset !== undefined;
    router.group.visible = !!n; tablet.want = !!n && !home; phone.want = !!n && !!home; mates();
    if (n) {
      const okOthers = n.router === 'on' && !n.routerHung && n.outside;
      router.set({ power: n.router === 'off' ? 'off' : n.router === 'boot' ? 'blink' : 'on', net: n.router === 'boot' ? 'blink' : okOthers ? 'on' : 'off', wifi: n.router === 'boot' ? 'blink' : n.router === 'on' ? 'on' : 'off' });
      (home ? phone : tablet).set({ ok: okOthers, page: n.down && n.down.school ? 'search' : n.newPost ? 'post' : null }); // 옆 친구 화면도 이야기와 맞게
    }
    paintNow(performance.now());
    glow.visible = d.screen === 'desktop' || d.screen === 'shutdown';
    for (const id in ropes) {
      const r = ropes[id], has = st.cables[id] !== undefined; r.group.visible = has; if (r.head) r.head.group.visible = has;
      if (!has) { r.where = undefined; continue; }
      if (r.plug.set) r.plug.set({ broken: !!st.broken[id] }); fray(r, !!st.broken[id] && id === 'hdmi');
      if (drag && drag.id === id) continue;
      if (first) r.where = undefined; r.setPort(st.cables[id] || null, !first);
    }
    leds(); invalidate(true);
  }
  // 벗겨진 선(F2): 구릿빛 속선이 드러난 짧은 토막
  function fray(r, onoff) { r.frayed = onoff; if (onoff && !r.bare) { r.bare = P3.fray ? P3.fray(K, r.r) : new THREE.Mesh(new THREE.CylinderGeometry(r.r * 1.25, r.r * 1.25, 3, 10), new THREE.MeshStandardMaterial({ color: '#c77b3a', metalness: .5, roughness: .4 })); r.group.add(r.bare); } if (r.bare) r.bare.visible = onoff; }
  function placeFray(r) { if (!r.frayed || !r.bare) return; const a = r.pos[N - 7], b = r.pos[N - 6]; r.bare.position.copy(a).lerp(b, .5); r.bare.quaternion.setFromUnitVectors(V(0, 1, 0), T2.subVectors(b, a).normalize()); }
  const lit = (s) => s === 'on' || (s === 'blink' && blinkOn);
  function leds() {
    if (!S) return; tower.led(lit(S.d.pcLed)); mon.led(lit(S.d.monLed)); if (router.group.visible) router.leds(blinkOn);
  }
  const blinking = () => S && (S.d.pcLed === 'blink' || S.d.monLed === 'blink' || (S.st.net && S.st.net.router === 'boot') || S.d.screen === 'boot' || S.d.screen === 'shutdown');

  /* ---------------- 카메라 ---------------- */
  const pack = (v) => [...v.at, v.height, v.width, v.yaw, v.pitch, v.free.x, v.free.y, v.free.w, v.free.h, ...v.sun];
  function setPose(name, ms = 1150) {
    view = name; const v = pack(VIEWS[name]());
    if (!ms) tween.set('pose', v); else tween.aim('pose', v, { dur: ms, e: ease.inOut });
    if (ms) { tween.set('orb', [orbit.yaw, orbit.pitch, orbit.zoom, ...orbit.pan.toArray()]); tween.aim('orb', [0, 0, 1, 0, 0, 0], { dur: ms * .8 }); homing = true; } else { orbit.yaw = orbit.pitch = 0; orbit.zoom = 1; orbit.pan.set(0, 0, 0); homing = false; }
    invalidate(true);
  }
  let homing = false; const cur = {};
  function camera() {
    if (homing) { const o = tween.get('orb'); orbit.yaw = o[0]; orbit.pitch = o[1]; orbit.zoom = o[2]; orbit.pan.set(o[3], o[4], o[5]); }
    const a = tween.get('pose'), W = window.STAGE.W;
    cur.yaw = a[5] + orbit.yaw; cur.pitch = a[6] + orbit.pitch; cur.height = a[3] / orbit.zoom;
    const at = [a[0] + orbit.pan.x, a[1] + orbit.pan.y, a[2] + orbit.pan.z];
    frame(cam, { at, height: a[3] / orbit.zoom, width: a[4] / orbit.zoom, yaw: cur.yaw, pitch: cur.pitch }, { x: a[7], y: a[8], w: a[9], h: a[10] }, W, H);
    const s = V(a[11], a[12], a[13]).normalize().multiplyScalar(276); light.sun.target.position.set(4, 0, 0); s.add(light.sun.target.position); if (s.distanceToSquared(light.sun.position) > .01) { light.sun.position.copy(s); light.sun.target.updateMatrixWorld(); shadowDirty = true; }
    project = projector(cam, W, H);
  }
  /* 빈 곳을 끌어 돌려 보기. 옆(90도)을 지나면 앞/뒤 보기가 저절로 바뀐다 */
  function turn(dx, dy) {
    homing = false; turned = performance.now(); const a = tween.get('pose');
    orbit.yaw = Math.max(LIMIT.yaw[0], Math.min(LIMIT.yaw[1], a[5] + orbit.yaw - dx * .32)) - a[5];
    orbit.pitch = Math.max(LIMIT.pitch[0], Math.min(LIMIT.pitch[1], a[6] + orbit.pitch + dy * .22)) - a[6];
    const total = a[5] + orbit.yaw, want = total > 98 ? 'back' : total < 82 ? 'front' : view;
    if ((view === 'front' || view === 'back') && want !== view) {
      const pitch = a[6] + orbit.pitch, v = VIEWS[want](); view = want;
      const p = pack(v), now = tween.get('pose').slice(); now[5] = v.yaw; now[6] = v.pitch; tween.set('pose', now); tween.aim('pose', p, { dur: 700 }); orbit.yaw = total - v.yaw; orbit.pitch = pitch - v.pitch;
      if (hooks.flip) hooks.flip(want);
    }
    invalidate();
  }
  /* 커서가 가리킨 곳으로 다가가기 */
  const ray = new THREE.Raycaster();
  function rayAt(x, y) { ray.setFromCamera(TMP2.set(x / window.STAGE.W * 2 - 1, 1 - y / H * 2), cam); return ray; }
  const TMP2 = new THREE.Vector2();
  function zoom(f, x, y) {
    homing = false; const z = Math.max(LIMIT.zoom[0], Math.min(LIMIT.zoom[1], orbit.zoom * f)), real = z / orbit.zoom; if (Math.abs(real - 1) < 1e-4) return;
    const a = tween.get('pose'), base = V(a[0], a[1], a[2]), at = base.clone().add(orbit.pan);
    if (x === undefined) { x = a[7] + a[9] / 2; y = a[8] + a[10] / 2; }
    const n = cam.getWorldDirection(V(0, 0, 0)), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, at), hit = rayAt(x, y).ray.intersectPlane(pl, V(0, 0, 0));
    orbit.zoom = z; if (hit) orbit.pan.addScaledVector(hit.sub(at), 1 - 1 / real);
    if (z <= 1) orbit.pan.multiplyScalar(.6); const lim = 60; orbit.pan.clampLength(0, lim); invalidate();
  }

  /* ---------------- 가리키기 ---------------- */
  // 누를 곳: 물건 위의 점 + 화면에서의 반지름(px) + 앞을 보는 방향. 본체에 가려진 것은 빼야 하므로 광선으로 다시 확인한다
  function owners() {
    const L = [[tower, ['pcPower', 'psu']], [mon, ['monPower', 'monInput']], [strip, ['tap']]]; if (router.group.visible) L.push([router, ['router', 'routerReset']]); return L;
  }
  const wpoint = (own, h) => V(...h.p).applyMatrix4(own.group.matrixWorld), wnormal = (own, h) => V(...h.n).transformDirection(own.group.matrixWorld);
  function blocked(p) { const dir = T2.subVectors(p, cam.position).clone(), len = dir.length(); ray.set(cam.position, dir.normalize()); ray.far = len - 1.6; const hit = ray.intersectObjects(solids(), true).length > 0; ray.far = Infinity; return hit; }
  // 가리키기는 보이는 모델 대신 가벼운 상자로 한다 (느린 컴퓨터에서도 바로 반응하게)
  let boxes = null;
  function proxies() {
    if (boxes) return boxes; const m = new THREE.MeshBasicMaterial();
    const mk = (part, own, w, h, d, x, y, z, solid) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); own.group.updateMatrixWorld(true); o.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z).premultiply(own.group.matrixWorld)); o.updateMatrixWorld(true); o.userData = { part, own, solid }; return o; };
    boxes = [mk('tower', tower, 19, 37, 40, 0, 18.5, 0, 1), mk('monitor', mon, 54.6, 38.4, 3, 0, 29.6, 0, 1), mk('monitor', mon, 6, 12, 4, 0, 6, -4), mk('monitor', mon, 26, 1.4, 20, 0, .7, 0), mk('desk', desk, 112, 2.6, 62, -10, DESK_Y - 1.3, 0, 1),
      mk('keyboard', keyb, 45, 2.6, 14.4, 0, 1, 0), mk('mouse', mouse, 7.4, 4, 12, 0, 1.8, 0), mk('strip', strip, 38, 5, 7, 0, 2.4, 0), mk('router', router, 23, 5, 15, 0, 2, 0), mk('router', router, 20, 15, 2, 0, 9, -6.6), mk('others', tablet, 20, 14, 6, 0, 7, 0), mk('others', phone, 8.4, 16, 6, 0, 8, 0), mk('headset', headset, 11, 2.4, 11, 0, 1.2, 0)];
    return boxes;
  }
  const solids = () => proxies().filter(b => b.userData.solid);
  const HOT_LOOK = { pcPower: 'pcLed', monPower: 'monLed', tap: 'tap', psu: 'psu', router: 'router', routerReset: 'router', monInput: null };
  function pick(x, y) {
    const out = { hot: null, look: null, cable: null, port: null }; if (!S) return out;
    const back = cur.yaw > 82;
    // 1 선: 플러그 머리 → 줄
    if (back) { const c = pickCable(x, y); if (c) { out.cable = c; return out; } }
    // 2 단추
    let best = null, bd = 1e9; const zf = Math.sqrt(orbit.zoom);
    for (const [own, ids] of owners()) for (const id of ids) {
      const h = own.hot[id]; if (!h) continue; const p = wpoint(own, h); if (wnormal(own, h).dot(T2.subVectors(cam.position, p).normalize()) < .12) continue;
      const q = project(p), dd = Math.hypot(q[0] - x, q[1] - y), r = (h.r || 18) * zf; if (dd < r && dd / r < bd && !blocked(p)) { bd = dd / r; best = id; }
    }
    if (best) { out.hot = best; out.look = HOT_LOOK[best]; return out; }
    // 3 물건: 광선
    const hit = rayAt(x, y).intersectObjects(proxies().filter(b => b.userData.own.group.visible), false)[0];
    if (!hit) return out; const part = hit.object.userData.part;
    if (part === 'monitor') {
      const sc = ray.intersectObject(mon.screen, false)[0];
      if (sc && sc.distance < hit.distance + 3 && !back) { out.look = out.hot = 'screen'; if (S.st.net && S.d.screen === 'desktop' && sc.uv.x > .68 && sc.uv.x < .88 && sc.uv.y < .1) out.look = 'net'; } else if (!back) out.look = 'monLed';
    } else if (part === 'keyboard' || part === 'mouse') out.hot = out.look = part;
    else if (part === 'strip') out.look = 'tap'; else if (part === 'router' || part === 'others') out.look = part; else if (part === 'headset') out.port = 'headset';
    else if (part === 'tower') {
      const l = tower.group.worldToLocal(hit.point.clone());
      if (l.z < -19) {
        out.port = nearestPort(x, y, 20 * zf, true);
        for (const k of ['gpu', 'board']) { const b = tower.look[k]; if (b && l.x >= b[0] && l.x <= b[2] && l.y >= b[1] && l.y <= b[3]) { out.look = k; break; } }
      } else if (!back) out.look = 'pcLed';
    }
    return out;
  }
  const segDist = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(a[0] + vx * t - x, a[1] + vy * t - y); };
  function pickCable(x, y) {
    let best = null, bd = 1;
    // 플러그는 쇠 끝부터 선이 나오는 쪽까지 어디를 잡아도 된다. 되돌아가는 중이면 놓일 자리도 본다
    for (const id in ropes) {
      const r = ropes[id]; if (!r.group.visible) continue; const tip = (P3.CONN[r.info.kind] || P3.CONN.plug).in;
      for (const [P, Q] of [[r.pose.p, r.pose.q], ...(r.move ? r.move.stops.slice(-1) : [])]) {
        const a = project(V(0, 0, tip).applyQuaternion(Q).add(P)), b = project(V(0, 0, r.plug.tail).applyQuaternion(Q).add(P)), dd = segDist(x, y, a, b) / (20 * Math.sqrt(orbit.zoom)); if (dd < bd) { bd = dd; best = id; }
      }
    }
    if (best) return best; bd = 8;
    for (const id in ropes) { const r = ropes[id]; if (!r.group.visible) continue; for (let i = Math.floor(N / 2); i < N - 1; i++) { const dd = segDist(x, y, project(r.pos[i]), project(r.pos[i + 1])); if (dd < bd) { bd = dd; best = id; } } }
    return best;
  }
  function nearestPort(x, y, px, all) {
    let best = null, bd = px || 40; const list = window.SIM.portsFor(S.st).map(p => p.id); if (all) list.push('tap1');
    for (const id of list) { const o = portAt(id); if (!o) continue; const q = project(o.p), dd = Math.hypot(q[0] - x, q[1] - y); if (dd < bd) { bd = dd; best = id; } }
    return best;
  }

  /* ---------------- 선 끌기 ---------------- */
  let drag = null;
  const plane = new THREE.Plane(), hitP = V(0, 0, 0);
  function grab(id) { const r = ropes[id]; if (!r) return; drag = { id, over: null, p: r.pose.p.clone(), q: r.pose.q.clone() }; r.move = null; r.awake = 90; ring.visible = false; invalidate(); }
  /* 포인터를 본체 뒤판 앞의 세로면과 바닥 위 가로면 중 앞에 있는 쪽으로 옮긴다 */
  function dragTo(x, y) {
    if (!drag) return null; const r = ropes[drag.id], rr = rayAt(x, y).ray, wall = AT.tower[2] - 20 - 5.5;
    plane.set(V(0, 0, 1), -wall); let p = rr.intersectPlane(plane, hitP) && hitP.clone(); const floorH = 5;
    if (!p || p.y < floorH) { plane.set(V(0, 1, 0), -floorH); const f = rr.intersectPlane(plane, hitP); if (f) p = f.clone(); }
    if (!p) return null; p.x = Math.max(-40, Math.min(92, p.x)); p.y = Math.min(48, p.y); p.z = Math.max(-80, Math.min(22, p.z));
    const over = nearestPort(x, y, 40 * Math.max(1, orbit.zoom)); let q;
    if (over) { const o = portAt(over); p = o.p.clone().addScaledVector(o.n, 3.6); q = o.q; } else { const overStrip = Math.abs(p.z - AT.strip[2]) < 14 && p.y <= floorH + .1 && Math.abs(p.x - AT.strip[0]) < 26; q = overStrip ? portAt('tap2').q : portAt('gpu-hdmi').q; if (overStrip) p.y = 9; }
    drag.over = over; drag.p.copy(p); drag.q.copy(q); showRing(over); r.awake = 90; invalidate(); return over;
  }
  function drop() { if (!drag) return null; const o = drag; drag = null; ring.visible = false; const r = ropes[o.id]; r.awake = 90; if (r.pose.p.distanceTo(r.rest(S.st.cables[o.id] || null).p) > .05) r.where = '~'; invalidate(true); return o.over; }
  // 안 맞는 구멍: 톡 부딪히고 제자리로
  function bounce(id, port, back) {
    const r = ropes[id], o = portAt(port); if (!r || !o) return; const from = { p: r.pose.p.clone(), q: r.pose.q.clone() }, to = r.rest(back || null), hitAt = o.p.clone().addScaledVector(o.n, 1.5); r.where = back || null;
    r.run(from, [[hitAt, o.q, 110], [o.p.clone().addScaledVector(o.n, 4.4), o.q, 170], [to.p, to.q, 380]]);
  }
  function showRing(id) { if (!id) { ring.visible = false; return; } const o = portAt(id); ring.position.copy(o.p).addScaledVector(o.n, .35); ring.quaternion.setFromUnitVectors(ZP, o.n); ring.scale.setScalar(id.startsWith('tap') ? 1.7 : id === 'pc-power' ? 1.7 : 1.05); ring.visible = true; }

  /* ---------------- 누르는 느낌 ---------------- */
  const PRESS = { pcPower: () => tower, psu: () => tower, monPower: () => mon, monInput: () => mon, keyboard: () => keyb, mouse: () => mouse, router: () => router, tap: () => strip };
  function press(id) { const f = PRESS[id]; if (!f) return; const o = f(); if (!o.press) return; tween.path('press-' + id, [[0, 0], [1, 70, ease.out], [0, 190, ease.out]]); pressing.add(id); invalidate(); }
  const pressing = new Set(); let hovered = null;
  function hover(id) { if (hovered === id) return; const set = (k, v) => { const f = PRESS[k]; if (f && f().glow) f().glow(k, v); }; if (hovered) set(hovered, false); hovered = id; if (id) set(id, true); invalidate(); }

  /* ---------------- 그리기: 바뀐 것이 있을 때만 ---------------- */
  // 멀리 있는 방은 흐리게, 책상 둘레 바닥은 또렷하게. 가까이 다가갈수록 뒤가 더 흐려진다
  function paint() {
    const d = cam.position.distanceTo(T2.set(12, 20, 0)), k = Math.min(1.8, Math.max(1, 330 / d));
    window.ROOM3.draw(renderer, scene, room, cam, S3.over, { blur: .011 * k, at: [12, 0], r: [Math.min(160, d * .35 + 35), Math.min(260, d * .9 + 60)] });
  }
  let world = 'desk';   // 지금 보여 주는 장면: 책상 | 지도(map3d.js). 그리는 장치(renderer)는 하나를 나눠 쓴다
  let odd = false, wasMoving = false;
  function tick(now) {
    raf = requestAnimationFrame(tick); if (!on || !ready || S3.lost) return;
    if (world === 'map') { if (quality !== 1) { quality = 1; resize(); window.MAP3.dirty(); } if (window.MAP3.tick(now)) { canvas.classList.add('lit'); for (const f of hooks.frame) f(); } return; }
    const moving = tween.tick(now), b = Math.floor(now / 550) % 2 === 0; let ropeOn = false;
    if (b !== blinkOn) { blinkOn = b; if (blinking()) { leds(); if (S.d.screen === 'boot' || S.d.screen === 'shutdown') dirty = true; dirty = true; } }
    if (S && (S.d.screen === 'boot' || S.d.screen === 'shutdown') && now - (tick.spin || 0) > 90) { tick.spin = now; paintNow(now); }
    if (drag) { const r = ropes[drag.id]; r.pose.p.lerp(drag.p, .42); r.pose.q.slerp(drag.q, .3); r.awake = 90; }
    for (const id in ropes) if (ropes[id].group.visible && ropes[id].tick(now)) { ropeOn = true; placeFray(ropes[id]); }
    if (pressing.size) for (const id of [...pressing]) { const k = tween.get('press-' + id); PRESS[id]().press(id, k); if (!moving) { PRESS[id]().press(id, 0); pressing.delete(id); } dirty = true; }
    if (!moving && !wasMoving && !dirty && !ropeOn && quality === 1) return; // 움직임이 끝난 바로 다음 한 장까지 그려야 끝자리에 정확히 선다
    wasMoving = moving;
    if (ropeOn && (odd = !odd)) shadowDirty = true;
    if ((view === 'screen' && !moving) !== near) { near = view === 'screen' && !moving; mates(); shadowDirty = true; }
    dirty = false; camera(); if (!moving) homing = false;
    if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    // 느린 컴퓨터: 움직이는 동안만 해상도를 낮추고, 멈추면 다시 또렷하게 한 장 그린다
    const want = moving || ropeOn || now - turned < 200 ? level : 1; if (want !== quality) { quality = want; resize(); }
    paint();
    const gap = now - lastFrame; lastFrame = now; if ((moving || ropeOn) && gap < 300) { frameCost += (gap - frameCost) * .1; slow = frameCost > 30 ? slow + 1 : 0; if (slow > 25 && level > .7) { level -= .2; slow = 0; frameCost = 16; } }
    for (const f of hooks.frame) f();
  }

  /* ---------------- 밖에서 쓰는 것 ---------------- */
  function snap() { if (!built) return; tween.snap(); homing = false; for (const id in ropes) { const r = ropes[id]; if (r.group.visible) { if (r.move) { const e = r.move.stops[r.move.stops.length - 1]; r.pose.p.copy(e[0]); r.pose.q.copy(e[1]); r.move = null; } r.settle(160); r.draw(); placeFray(r); } } invalidate(true); }
  const screenPoint = (v) => { const q = project(v); return [q[0], q[1]]; };
  function at(id) {
    for (const [own, ids] of owners()) if (ids.includes(id) && own.hot[id]) return screenPoint(wpoint(own, own.hot[id]));
    if (id === 'keyboard') return screenPoint(keyb.group.localToWorld(V(0, 2, 0))); if (id === 'mouse') return screenPoint(mouse.group.localToWorld(V(0, 3, 0)));
    if (id === 'screen') return screenPoint(mon.screenAt); if (id === 'net') return screenPoint(mon.screenAt.clone().add(V(mon.screenW * .28, -mon.screenH * .46, 0)));
    if (id === 'others') { const o = phone.group.visible ? phone : tablet; return screenPoint(o.group.localToWorld(V(0, 9, 0))); }
    if (id.startsWith('cable-')) { const r = ropes[id.slice(6)]; return screenPoint(r.pose.p.clone().add(TMP.set(0, 0, r.plug.tail * .5).applyQuaternion(r.pose.q))); }
    if (id.startsWith('tail-')) { const r = ropes[id.slice(5)]; return screenPoint(r.pose.p.clone().add(TMP.set(0, 0, r.plug.tail).applyQuaternion(r.pose.q))); }
    const o = portAt(id); return o ? screenPoint(o.p) : null;
  }
  // 이름표 자리: 물건 앞쪽 바닥이나 위쪽
  const SPOT = { strip: () => strip.group.localToWorld(V(-12, 0, cur.yaw > 82 ? -8.5 : 7.5)), router: () => router.group.localToWorld(V(1, -1.6, 9)), others: () => (phone.group.visible ? phone : tablet).group.localToWorld(V(0, phone.group.visible ? 19 : 17, 0)) };
  // 책상 뒤로 넘어온 선에서, 화면 위쪽 단추에 가리지 않는 첫 자리
  const edge = (id, top) => { const v = V(CLIP[id][0], CLIP[id][1], EDGE_Z); if (screenPoint(v)[1] >= top) return v; let last = v; for (const q of ropes[id].pos) { last = q; if (screenPoint(q)[1] >= top) break; } return last; };
  /* 이름표가 가리키는 곳이 본체나 모니터에 가려 안 보이는가. 가린 물건의 이름처럼 읽히지 않게 이름표를 감춘다 */
  const WALLS = [[AT.tower, 9.3, 0, 37.2, 20], [AT.monitor, 27, 11, 48, 2]].map(([p, x, y0, y1, z]) => new THREE.Box3(V(p[0] - x, p[1] + y0, p[2] - z), V(p[0] + x, p[1] + y1, p[2] + z))), sight = new THREE.Ray();
  const covered = (id) => {
    const v = SPOT[id] ? SPOT[id]() : id === 'lan' ? edge('lan', 112).clone() : tailOf(id.slice(5)), d = v.distanceTo(cam.position); sight.origin.copy(cam.position); sight.direction.copy(v).sub(cam.position).normalize();
    return WALLS.some(b => { const h = sight.intersectBox(b, TMP); return h && h.distanceTo(cam.position) < d - 1.5; });
  };
  const tailOf = (id) => { const r = ropes[id]; return V(0, 0, r.plug.tail).applyQuaternion(r.pose.q).add(r.pose.p); };
  Object.defineProperties(S3, Object.getOwnPropertyDescriptors({
    init, covered(id) { return built && covered(id); },
    show(v, w = 'desk') { on = v; if (world !== w) { world = w; canvas.classList.toggle('lit', !S3.lost && (w === 'map' ? window.MAP3.ready : ready)); } canvas.style.display = v ? 'block' : 'none'; if (v && built) { if (sized !== size()) { resize(); setPose(view, 0); } invalidate(true); } }, get on() { return on; },
    // 물건을 다 만들기 전에 부르면 기억해 두었다가 만든 뒤에 한다
    sync(...a) { if (built) sync(...a); else wait.sync = a; }, setPose(n, ms) { if (built) setPose(n, ms); else view = n; },
    turn(...a) { if (ready) turn(...a); }, zoom(...a) { if (ready) zoom(...a); }, pick: (x, y) => ready && !S3.lost ? pick(x, y) : {}, at: (id) => built ? at(id) : null, press(id) { if (ready) press(id); }, hover(id) { if (ready) hover(id); }, grab, dragTo, drop, bounce, nearestPort, invalidate, camera,
    reset() { if (built) setPose(view, 500); }, get view() { return view; }, get zoomed() { return orbit.zoom > 1.02 || Math.abs(orbit.yaw) > 2 || Math.abs(orbit.pitch) > 2; },
    onFrame(f) { hooks.frame.push(f); }, onFlip(f) { hooks.flip = f; }, onReady(f) { hooks.ready = f; }, onDead(f) { hooks.dead = f; }, get dragging() { return drag && drag.id; }, get busy() { return tween.busy || Object.values(ropes).some(r => r.group.visible && r.awake > 0); },
    spot(id) { return built ? screenPoint(SPOT[id]()) : null; },
    ropeEdge(id, top = 112) { const p = screenPoint(edge(id, top)); return [p[0], Math.max(p[1], top)]; },
    snap,
    info() { const i = renderer.info; return { tri: i.render.triangles, calls: i.render.calls, geo: i.memory.geometries, tex: i.memory.textures, ms: +frameCost.toFixed(1), quality, size: [canvas.width, canvas.height] }; },
    _: { get paper() { return screenCtx.canvas; }, get renderer() { return renderer; }, get ready() { return ready; }, get scene() { return scene; }, get cam() { return cam; }, ropes, AT, portAt, get parts() { return { mon, tower, strip, router, keyb, mouse, headset, tablet, phone, desk }; } }
  }));
})();
