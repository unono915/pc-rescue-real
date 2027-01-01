/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 딸깍! PC 구조대 — 구역 지도: 학교 컴퓨터실을 뒤쪽 위에서 내려다본 모습
 *
 * 장면 명세
 *  1 배우는 것(판단할 것): 지금 어디까지 왔고, 다음에 어디로 갈지.
 *  2 주인공: 컴퓨터실의 자리 여덟 개. 자리 하나가 구역 하나. 무대에서 안내판을 뺀 폭의 90% 이상.
 *  3 부품: 책상, 의자, 책상 밑 본체, 자리마다 그 구역에서 실제로 만지는 물건 —
 *      훈련소 과녁이 뜬 모니터·키보드·마우스 / 전원실 본체 앞·멀티탭 / 연결실 본체 뒤·선 / 인터넷 상황실 모니터·공유기 /
 *      창·파일실 폴더 창이 열린 모니터 / 단축키 도장 Ctrl·C 가 뜬 모니터와 그 글쇠만 색이 다른 키보드 / 복붙 연습실 문서와 클립보드 /
 *      종합 출동(교탁) 공구함과 경광등, 잠겨 있으면 '잠김' 팻말
 *  4 조연: 바닥에 붙인 두 색 안내 테이프(출발 → 도착), 구조대 수레 하나. 방은 room3d.js
 *  5 색: 바닥 타일 #cdc9c1 · 자작나무 #dfc7a3 · 하드웨어 길 주황 · PC 다루기 길 보라 · 강조 코랄
 *  6 시점: 전체(가운데 통로 뒤, 38도 아래로) / 고른 자리 하나(출동 고르기 화면 왼쪽 위)
 *  7 조작: 끌어서 돌려 보기, 휠로 다가가기(다가간 뒤에는 끌어서 옮기기), 책상 누르기 → 책상 가장자리에 코랄 테이프가 둘리고 수레가 안내선을 따라 굴러간다
 *  8 뺄 것: 진짜 교실에 없을 것(말판, 말, 커다란 글쇠, 트로피), 사람, 떠다니는 글자, 저절로 도는 것
 *
 * 규칙: 모든 물건은 진짜 크기로, 진짜로 놓일 수 있는 자리에 둔다. 다 끝낸 표시는 이름표와 안내판이 맡는다.
 * 단위 1 = 1cm. 자리를 옮기면 방의 빛도 다시 구워야 한다(tools/room/room.py 의 seats 와 같은 자리). */
(function () {
  'use strict';
  const K = window.K3, P3 = window.P3, M3 = window.MAP3 = {}; if (!K) return;
  const { THREE, Tween, ease, frame, projector } = K, V = (x, y, z) => new THREE.Vector3(x, y, z), HP = Math.PI / 2, RAD = Math.PI / 180, H = 800;

  /* ---------- 자리: 가운데 통로 좌우로 세 줄, 뒤에 훈련소, 앞 교탁에 종합 출동 ---------- */
  const C = -40, X = 165, L = 84;                            // 가운데 통로, 양쪽 줄까지, 안내선까지
  const POS = { train: [C, 248], power: [C + X, 185], connect: [C + X, 48], net: [C + X, -89], window: [C - X, 185], keys: [C - X, 48], clip: [C - X, -89], rush: [C, -172] };
  const DESK = P3.SEAT_Y, W = 112, D = 62;                  // 책상 윗면 높이, 너비, 깊이
  const COL = { hw: '#ffb95e', pc: '#b3a4f0', red: '#ff8270', hwC: '#b98a52', pcC: '#7d7896', ink: '#6a6f7a' };
  M3.POS = POS;
  /* 안내선이 지나는 한 바퀴. 수레가 그 위로 다닌다. 멈추는 곳은 책상 옆 */
  const Z0 = 324, Z1 = -112, LOOP = [[C, Z0], [C + L, Z0], [C + L, Z1], [C, Z1], [C - L, Z1], [C - L, Z0]], STOP = { train: [C + L, 284], power: [C + L, 176], connect: [C + L, 48], net: [C + L, -80], rush: [C + 58, Z1], clip: [C - L, -80], keys: [C - L, 48], window: [C - L, 176] };
  const RUN = LOOP.map((p, i) => { const q = LOOP[(i + 1) % LOOP.length]; return { p, d: [q[0] - p[0], q[1] - p[1]], l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }), ROUND = RUN.reduce((a, r) => a + r.l, 0);
  const along = (id) => { let s = 0; for (const { p, d, l } of RUN) { const [x, z] = STOP[id], t = ((x - p[0]) * d[0] + (z - p[1]) * d[1]) / l; if (t >= 0 && t <= l && Math.abs((x - p[0]) * d[1] - (z - p[1]) * d[0]) / l < .5) return s + t; s += l; } return 0; };
  const point = (s) => { s = ((s % ROUND) + ROUND) % ROUND; for (const { p, d, l } of RUN) { if (s <= l) return [p[0] + d[0] * s / l, p[1] + d[1] * s / l]; s -= l; } return LOOP[0]; };
  const DECO = [-330, -230, 580, 660];
  const SPOT = [-150, 150];                                   // 출동 고르기에서 고른 자리가 놓이는 바닥(뒤에 벽이 걸리지 않고 빛이 고른 곳)

  const VIEWS = {
    map: () => ({ at: [C - 5, 22, 78], width: 536, height: 402, yaw: 16, pitch: 38, free: { x: 8, y: 74, w: window.STAGE.W - 376 - 8, h: 712 } }),
    zone: () => ({ at: [SPOT[0], 46, SPOT[1]], width: 134, height: 112, yaw: 20, pitch: 22, free: { x: 84, y: 60, w: 256, h: 184 } })
  };
  const LIMIT = { yaw: 34, pitch: [28, 54], zoom: [.9, 3], pan: [268, 326] };   // pan: 전체 모습에서 보이는 바닥의 반 너비와 반 깊이. 다가가도 이 밖으로는 나가지 않는다

  let ctx, scene, light, room = {}, tiles = {}, pawn, pawnShade, lock, open, goal, built = false, ready = false, dirty = true, shadowDirty = true, was = false, view = 'map', zone = 'train', at = 'train', hovered = null, project = () => [0, 0];
  const cam = new THREE.PerspectiveCamera(22, 1.6, 60, 5000), tween = new Tween(), orbit = { yaw: 0, pitch: 0, zoom: 1, pan: V(0, 0, 0) }; let homing = null, chosen = 'train';   // homing: 저절로 다가가거나 돌아가는 중이면 그 끝 모습

  /* ---------- 카메라 (그림이 준비되기 전에도 이름표 자리를 셈할 수 있다) ---------- */
  function camera() {
    if (homing) { const o = tween.get('orb'); orbit.yaw = o[0]; orbit.pitch = o[1]; orbit.zoom = o[2]; orbit.pan.set(o[3], o[4], o[5]); }
    const v = VIEWS[view](zone), spin = view === 'zone' ? tween.get('spin') : 0, far = view === 'map' ? Math.max(1, Math.sin((v.pitch + orbit.pitch) * RAD) / Math.sin(v.pitch * RAD)) : 1;   // 위에서 볼수록 방이 길어 보이므로 조금 물러난다
    frame(cam, { at: [v.at[0] + orbit.pan.x, v.at[1] + orbit.pan.y, v.at[2] + orbit.pan.z], height: v.height * far / orbit.zoom, width: v.width / orbit.zoom, yaw: v.yaw + orbit.yaw + spin, pitch: v.pitch + orbit.pitch }, v.free, window.STAGE.W, H);
    project = projector(cam, window.STAGE.W, H);
  }

  /* ---------- 만들기 ---------- */
  M3.init = (c) => { ctx = c; };
  /* 한 단계씩 만든다. 첫 화면에 있는 동안 틈틈이 해 두고(warm), 그 전에 지도를 열면 남은 것을 한 번에 만든다 */
  function* steps() {
    scene = new THREE.Scene();
    light = ctx.showroom(scene, { size: 330, floor: '#8f877b', shade: '#4a4138', shadow: .2, key: 1.8, env: 1.25 }); scene.background = null; scene.add(room.empty = window.ROOM3.stage('empty'));
    Object.assign(light.sun.shadow, { radius: 5, normalBias: .5, bias: -.0008 }); light.sun.target.position.set(C, 0, 70); light.sun.position.set(270, 390, 40).multiplyScalar(1.6).add(light.sun.target.position); yield;
    { const road = (k, color) => ({ color, path: [[C + k * 30, Z0], [C + k * L, Z0], [C + k * L, Z1], [C + k * 34, Z1]], arrows: [[C + k * L, 236, -HP], [C + k * L, 112, -HP], [C + k * L, -22, -HP], [C + k * 38, Z1, k > 0 ? Math.PI : 0]] });
      const sign = (s, z) => ({ s, x: C, z, size: 15, color: '#ffffff', plate: COL.red }), name = (s, k, color) => ({ s, x: C + k * 41, z: 34, size: 13.5, color });
      window.ROOM3.deco('map', P3.mapDeco(K, { box: DECO, tapes: [road(1, COL.hw), road(-1, COL.pc)], texts: [sign('출발', Z0), sign('도착', Z1), name('하드웨어 길', 1, '#c4700c'), name('PC 다루기 길', -1, '#7a63cc')] }), DECO); } yield;
    const desk = P3.mapDesk(K, ctx.parts().desk), seat = {};
    for (const id in POS) {
      const g = new THREE.Group(), road = window.DATA.ZONES.find(q => q.id === id).road, c = road === 'hw' ? COL.hwC : road === 'pc' ? COL.pcC : COL.ink; g.position.set(POS[id][0], 0, POS[id][1]);
      const d = desk.clone(); d.position.set(10, 0, 0); g.add(d);
      const hero = P3.mapHero[id](K, ctx.parts()); g.add(hero); calm(id, hero);
      if (id !== 'rush') { const h = seat[c] = seat[c] || P3.chair(K, c), m = h.parent ? h.clone() : h; m.position.set(id === 'power' || id === 'connect' ? 6 : -4, 0, 40); m.rotation.y = ({ train: 6, power: -14, connect: 8, net: -5, window: 5, keys: -7, clip: 12 })[id] * RAD; m.name = 'chair'; g.add(m); }
      const rim = P3.mapRim(K, W, D); rim.visible = false; g.add(rim);
      const glow = rim.clone(); glow.visible = false; glow.material = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .35, roughness: .5, transparent: true }); g.add(glow);
      tiles[id] = { g, hero, rim, glow, chair: g.getObjectByName('chair') }; scene.add(g); yield;
    }
    pawn = P3.cart(K).group; pawn.traverse(o => { o.castShadow = false; }); pawnShade = new THREE.Group(); for (const [w, d, a, x] of [[62, 46, .42, -2], [88, 62, .3, -26]]) { const c = K.contact(w, d, a, '#4a4138'); c.position.x = x; c.position.y = .2; pawnShade.add(c); } scene.add(pawnShade);   // 굴러가는 동안 그림자를 다시 셈하지 않게 옅은 그늘을 달고 다닌다
    scene.add(pawn); place(at); goal = at; lock = tiles.rush.hero.getObjectByName('lock'); open = tiles.rush.hero.getObjectByName('open'); camera(); yield;
    for (const id in tiles) { top(id); yield; }
    // 그림(텍스처)을 하나씩 그래픽 카드에 미리 올린다
    const seen = new Set(); scene.traverse(o => { for (const q of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'alphaMap', 'emissiveMap']) if (q[k]) seen.add(q[k]); });
    for (const t of seen) { ctx.renderer.initTexture(t); yield; }
    for (const t of window.ROOM3.maps('map')) { ctx.renderer.initTexture(t); yield; }
    built = true; const lit = () => { ready = true; M3.dirty(true); ctx.onReady(); }; Promise.all([ctx.renderer.compileAsync(scene, cam), window.ROOM3.warm(ctx.renderer, 'map', cam)]).then(lit, lit);
  }
  /* 책상 장면과 나눠 쓰는 재질(불빛, 단추)을 따로 떼어, 앞 출동에서 불이 꺼졌어도 지도에서는 늘 같은 모습으로 둔다.
     전원실은 멀티탭 꽂개가 빠져 있으므로 불이 모두 꺼져 있고, 나머지 자리는 켜져 있다 */
  function calm(id, hero) {
    const own = new Map(), on = id !== 'power', LAMP = { '1ee06a': 1.35, '1fe88a': 1.05, '33ff66': 1.15 };
    if (id !== 'rush') hero.traverse(o => {
      const m = o.isMesh && o.material; if (!m) return; if (m.blending === THREE.AdditiveBlending) { o.visible = on; return; } if (!m.emissive) return;
      if (!own.has(m)) {
        const c = m.clone(), k = m.emissive.getHexString(); own.set(m, c);
        if (LAMP[k]) { c.emissiveIntensity = on ? LAMP[k] : 0; if (k === '33ff66') c.color.set('#2f9c55'); } else if (id === 'power' && m.emissiveMap) { c.emissiveIntensity = 0; c.color.set('#7a6462'); } else if (k === 'ff7a6b') c.emissiveIntensity = 0;
      }
      o.material = own.get(m);
    });
  }
  let job = null; const step = () => { job = job || steps(); return !job.next().done; };
  M3.build = () => { if (!built) while (step()); };
  /* 손이 쉬는 틈에 한 단계씩. 첫 화면이 아니면(주소로 출동을 바로 열었을 때) 더 띄엄띄엄 한다 */
  M3.warm = () => { if (built) return; const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60)); idle(() => { if (built) return; const wait = window.S3.busy || window.S3.dragging; if (!wait) step(); setTimeout(M3.warm, wait ? 300 : document.getElementById('scr-title').classList.contains('on') ? 30 : 120); }); };
  function place(id) { tween.set('pawn', along(id)); }

  /* 수레가 안내선을 따라 가까운 쪽으로 굴러간다 */
  function walk(to) { if (to === goal) return; goal = at = to; const s = tween.get('pawn') || 0, d = ((along(to) - s) % ROUND + ROUND * 1.5) % ROUND - ROUND / 2; tween.aim('pawn', s + d, { dur: Math.min(1100, 380 + Math.abs(d) * 1.5) }); M3.dirty(true); }

  /* ---------- 밖에서 쓰는 것 ---------- */
  M3.dirty = (shadow) => { dirty = true; if (shadow) shadowDirty = true; };
  M3.show = (name, o) => {
    M3.build(); const from = view, before = chosen; view = name;
    if (name === 'zone') { zone = o.id; orbit.yaw = orbit.pitch = 0; orbit.zoom = 1; orbit.pan.set(0, 0, 0); homing = null; tween.set('spin', -34); tween.aim('spin', 0, { dur: 900, e: ease.out }); }
    else if (from !== 'map') M3.reset(0);
    if (o.lock !== undefined && lock) { lock.visible = o.lock; open.visible = !o.lock; }
    const solo = name === 'zone'; pawn.visible = pawnShade.visible = !solo; room.empty.visible = light.ground.visible = solo;   // 방 전체에는 책상 그늘이 이미 구워져 있다
    for (const id in tiles) { const [x, z] = solo ? SPOT : POS[id]; tiles[id].g.position.x = x; tiles[id].g.position.z = z; tiles[id].g.visible = !solo || id === zone; tiles[id].rim.visible = !solo && id === o.selected; tiles[id].glow.visible = false; if (tiles[id].chair) tiles[id].chair.visible = !solo; }   // 자리 하나만 볼 때는 의자를 치워 책상이 온전히 보이게
    if (!solo) { chosen = o.selected; if (o.jump) { place(o.selected); at = goal = o.selected; } else walk(o.selected); }
    M3.hover(null); camera(); M3.dirty(true);
    if (!solo && !homing && M3.near && chosen !== before) { const p = M3.spot(chosen), f = VIEWS.map().free; if (p[0] < f.x + 90 || p[0] > f.x + f.w - 90 || p[1] < f.y + 60 || p[1] > f.y + f.h - 90) M3.nudge(1, 1); }   // 고른 자리가 화면 밖이면 그리로 옮겨 간다
  };
  M3.hover = (id) => { if (hovered === id) return; const up = (k, v) => { if (k && tiles[k]) tween.aim('up-' + k, v, { dur: 160, e: ease.out }); }; up(hovered, 0); hovered = id; up(id, 1); M3.dirty(); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ray = new THREE.Raycaster();
  const keep = (z, pan) => { const k = Math.max(0, 1 - 1 / z), [a, b] = LIMIT.pan; return pan.set(clamp(pan.x, -a * k, a * k), 0, clamp(pan.z, -b * k, b * k)); };   // 다가간 만큼만 옮길 수 있다
  function glide(to, ms) { tween.set('orb', [orbit.yaw, orbit.pitch, orbit.zoom, ...orbit.pan.toArray()]); tween.aim('orb', [to.yaw, to.pitch, to.zoom, ...to.pan.toArray()], { dur: ms }); homing = to; M3.dirty(); }
  M3.reset = (ms = 450) => { if (ms) return glide({ yaw: 0, pitch: 0, zoom: 1, pan: V(0, 0, 0) }, ms); orbit.yaw = orbit.pitch = 0; orbit.zoom = 1; orbit.pan.set(0, 0, 0); homing = null; M3.dirty(); };
  M3.turn = (dx, dy) => { homing = null; const v = VIEWS[view](zone); orbit.yaw = clamp(orbit.yaw - dx * .3, -LIMIT.yaw, LIMIT.yaw); orbit.pitch = clamp(v.pitch + orbit.pitch + dy * .22, ...LIMIT.pitch) - v.pitch; M3.dirty(); };
  /* 화면의 한 점이 가리키는 바닥(보는 가운데와 같은 높이) */
  const ground = ([x, y]) => { camera2(); ray.setFromCamera(new THREE.Vector2(x / window.STAGE.W * 2 - 1, 1 - y / H * 2), cam); return ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -VIEWS.map().at[1]), V(0, 0, 0)); };
  /* 가리킨 곳으로 다가가기 */
  M3.zoom = (f, x, y) => {
    homing = null; const z = clamp(orbit.zoom * f, ...LIMIT.zoom), real = z / orbit.zoom; if (Math.abs(real - 1) < 1e-4) return;
    const p = ground([x, y]), c = V(...VIEWS.map().at).add(orbit.pan); orbit.zoom = z; if (p) orbit.pan.addScaledVector(p.sub(c), 1 - 1 / real); keep(z, orbit.pan); M3.dirty();
  };
  /* 단추: 고른 자리 쪽으로 다가간다. to = 그 자리로 얼마나 옮길지(1 이면 한가운데) */
  M3.nudge = (f, to = .7) => {
    const b = homing || orbit, z = clamp(b.zoom * f, ...LIMIT.zoom), at = VIEWS.map().at, pan = b.pan.clone(); if (z === b.zoom && f !== 1) return;
    if (f >= 1) pan.lerp(V(POS[chosen][0] - at[0], 0, POS[chosen][1] - 26 - at[2]), to); glide({ yaw: b.yaw, pitch: b.pitch, zoom: z, pan: keep(z, pan) }, f === 1 ? 450 : 260);
  };
  /* 다가간 뒤에는 끄는 대로 바닥이 따라온다 */
  M3.pan = (from, to) => { homing = null; const a = ground(from), b = ground(to); if (a && b) orbit.pan.add(a.sub(b)); keep(orbit.zoom, orbit.pan); M3.dirty(); };
  const px = (p) => { const q = project(p); return [q[0], q[1]]; };
  /* 이름표 자리와 누를 수 있는 넓이(책상과 물건을 감싼 테두리). 이름표는 제 책상 앞면에 명패처럼 걸린다: 위에 띄우면 뒷자리 책상의 이름으로 보인다 */
  const tall = {}, top = (id) => {   // 책상 위에 선 물건의 모서리 점들. 한 번만 잰다(책상 자리 기준)
    if (tall[id] || !tiles[id]) return tall[id] || []; const g = tiles[id].g, out = [], b = new THREE.Box3(); g.updateWorldMatrix(true, true);
    g.traverse(o => { if (!o.isMesh || o.material.transparent || !shown(o)) return; b.setFromObject(o); if (b.max.y < DESK + 8 || b.max.y > 200) return; for (let k = 0; k < 8; k++) out.push(V((k & 1 ? b.min : b.max).x - g.position.x, (k & 2 ? b.min : b.max).y, (k & 4 ? b.min : b.max).z - g.position.z)); });
    return tall[id] = out;
  };
  M3.spot = (id) => { camera2(); return px(V(POS[id][0], DESK, POS[id][1])); };
  M3.label = (id) => { camera2(); const q = px(V(POS[id][0], DESK - 2, POS[id][1] + D / 2)); return [q[0], q[1] + 9]; };
  M3.hull = (id) => {
    camera2(); const [x, z] = POS[id], pts = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pts.push(px(V(x + a * W / 2, DESK, z + b * D / 2))); pts.push(px(V(x + a * W / 2, 0, z + b * D / 2))); }
    for (const q of top(id)) pts.push(px(V(x + q.x, q.y, z + q.z)));
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const s = []; for (const p of l) { while (s.length > 1 && cr(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
    return half(pts).concat(half(pts.slice().reverse()));
  };
  /* 그 점에 정말로 보이는 물건이 놓인 자리 */
  M3.at = (x, y) => { if (!ready) return null; camera2(); ray.setFromCamera(new THREE.Vector2(x / window.STAGE.W * 2 - 1, 1 - y / H * 2), cam); let best = null, d = Infinity; for (const id in tiles) for (const h of ray.intersectObject(tiles[id].g, true)) if (h.distance < d && !h.object.material.transparent && shown(h.object)) { d = h.distance; best = id; } return best; };
  /* 빈틈을 눌렀으면 바로 옆에 보이는 물건의 자리. 겹쳐 보이는 두 책상 사이에서 엉뚱한 쪽이 골라지지 않게 한다 */
  M3.pick = (x, y) => { let id = M3.at(x, y); for (const r of [4, 10]) for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) id = id || M3.at(x + a * r, y + b * r); return id; };
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  let seen = ''; const camera2 = () => { const k = [view, zone, window.STAGE.W, orbit.yaw, orbit.pitch, orbit.zoom, orbit.pan.x, orbit.pan.y, orbit.pan.z].join(); if (k !== seen) { seen = k; camera(); } };
  M3.order = () => ['rush', 'clip', 'net', 'keys', 'connect', 'window', 'power', 'train'];     // 뒤에서 앞으로

  /* 한 장 그리기. 그린 것이 있으면 true */
  M3.tick = (now) => {
    if (!ready) return false; const moving = tween.tick(now); if (!moving && !was && !dirty) return false; was = moving; dirty = false;
    camera(); if (!moving) homing = null;
    if (view === 'map') { const s = tween.get('pawn') || 0, p = point(s), a = point(s - 9), b = point(s + 9), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); pawn.position.set((a[0] + b[0] + p[0]) / 3, 0, (a[1] + b[1] + p[1]) / 3); pawn.rotation.y = pawnShade.rotation.y = ry; pawnShade.position.copy(pawn.position); }
    for (const id in tiles) { const t = tiles[id], u = view === 'map' && !t.rim.visible ? tween.get('up-' + id) || 0 : 0; t.glow.visible = u > .01; t.glow.material.opacity = u; }   // 가리킨 자리: 책상에 흰 테두리
    if (shadowDirty) { ctx.renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    if (view === 'zone') window.ROOM3.draw(ctx.renderer, scene, room.empty, cam, window.S3.over, { blur: .014, at: SPOT, r: [60, 150] }); else window.ROOM3.drawAll(ctx.renderer, scene, 'map', cam, window.S3.over); return true;
  };
  Object.defineProperties(M3, Object.getOwnPropertyDescriptors({ get ready() { return ready; }, get built() { return built; }, get view() { return view; }, get busy() { return tween.busy; }, get near() { return (homing || orbit).zoom > 1.02; }, get zoomed() { return orbit.zoom > 1.02 || Math.abs(orbit.yaw) > 2 || Math.abs(orbit.pitch) > 2; }, _: { get scene() { return scene; }, cam, get tiles() { return tiles; }, get pawn() { return pawn; }, tween, orbit } }));
})();
