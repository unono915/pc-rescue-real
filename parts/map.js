/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 구역 지도(컴퓨터실)의 부품: 자리마다 놓이는 물건, 의자, 구조대 수레, 바닥에 붙인 안내 테이프. 단위 1 = 1cm.
 * 자리의 원점은 책상 한가운데 아래 바닥, 물건은 모두 진짜 크기로 책상 윗면(DESK)에 놓인다. +z 가 앉는 쪽. */
(function () {
  const P3 = window.P3 = window.P3 || {}, HP = Math.PI / 2, RAD = Math.PI / 180, DESK = P3.SEAT_Y = 54;
  const put = (o, x, z, ry = 0, y = DESK) => { o.position.set(x, y, z); o.rotation.y = ry * RAD; return o; };
  const twin = (part) => { const g = part.group.clone(); g.visible = true; return g; };
  /* 그림자는 덩어리 하나로 만든다: 촘촘한 물건을 그림자에서 한 번 더 그리지 않게. L = [[폭, 높이, 깊이, x, y, z] …] */
  let ghost; const shade = (K, g, L) => { g.traverse(o => { o.castShadow = false; }); ghost = ghost || new K.THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const [w, h, d, x, y, z] of L) { const m = new K.THREE.Mesh(new K.THREE.BoxGeometry(w, h, d), ghost); m.position.set(x, y, z); m.castShadow = true; m.raycast = () => {}; g.add(m); } return g; };
  const BULK = { tower: [[18.4, 36, 39.6, 0, 18.4, -.2]], mon: [[53, 36.6, 2.6, 0, 29.6, -1.4], [5, 14, 3, 0, 8, -5], [25, .7, 19, 0, .5, 0]], strip: [[40, 3.4, 5.4, -2, 2, 0]], router: [[26, 2.8, 14, 0, 1.8, 1], [1, 14, 1, -10.5, 10, -5], [1, 14, 1, 10.5, 10, -5]], mouse: [[5, 2.6, 10.6, 0, 1.6, -.5]] };
  /* 물건이 책상에 닿은 자리의 그늘 [너비, 깊이, 번지는 폭, 진하기, x, z]. 창(+x) 반대쪽으로 조금 치우친다 */
  const FOOT = { tower: [18.4, 39.6, 4.5, .75], mon: [25, 19, 3, .55], keys: [44, 13.4, 1.8, .6], mouse: [5.6, 10.6, 1.5, .6, 0, -.5], strip: [40, 5.4, 2, .6, -2], router: [26, 14, 2.4, .55, 0, 1], clip: [23, 32, 1.4, .5], box: [33, 17, 3.6, .62], siren: [9, 9, 2.2, .6], sign: [30, 6, 2, .5, 0, -2.4], case: [15.4, 18.4, 1.8, .5, -10], carton: [26, 18, 2, .5, 2] }, pads = {};
  const sit = (K, g, kind, y = 0) => {
    const { THREE } = K, [w, d, m, a, x = 0, z = 0] = FOOT[kind], W = w + m * 5, D = d + m * 5;
    if (!pads[kind]) {
      const c = document.createElement('canvas'), q = 128 / Math.max(W, D), k = c.getContext('2d'); c.width = Math.ceil(W * q); c.height = Math.ceil(D * q); k.shadowColor = '#000'; k.shadowBlur = m * q * 2.2; k.shadowOffsetX = 999; k.fillRect(m * 2.5 * q - 999, m * 2.5 * q, w * q, d * q);
      pads[kind] = new THREE.MeshBasicMaterial({ color: '#4a3018', map: new THREE.CanvasTexture(c), transparent: true, opacity: a, depthWrite: false, toneMapped: false });   // polygonOffset 을 쓰면 멀리서 볼 때 얇은 물건(클립보드) 위로 올라온다
    }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-HP), pads[kind]); p.position.set(x - m * .35, y + .06, z); p.renderOrder = 1; p.userData.pad = true; g.add(p); return g;
  };
  P3.sit = sit;   // 출동하는 책상(scene3d.js)도 같은 그늘을 쓴다
  /* 책상 장면용으로 달린 짧은 선을 떼어 낸다. 모양은 책상과 나눠 쓰므로 복사해서 자른다 */
  const trim = (K, g, cut) => { const v = new K.THREE.Vector3(), M = new K.THREE.Matrix4(), I = g.matrixWorld.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); I.copy(g.matrixWorld).invert(); g.traverse(m => { if (!m.isMesh) return; M.multiplyMatrices(I, m.matrixWorld); const s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = s.attributes.position, ids = []; for (let i = 0; i < P.count; i += 3) { const c = [0, 1, 2].map(k => (P.getComponent(i, k) + P.getComponent(i + 1, k) + P.getComponent(i + 2, k)) / 3); if (!cut(...v.set(...c).applyMatrix4(M))) ids.push(i, i + 1, i + 2); } if (ids.length === P.count) return; const o = new K.THREE.BufferGeometry(); for (const k in s.attributes) { const a = s.attributes[k], f = new a.array.constructor(ids.length * a.itemSize); ids.forEach((q, i) => { for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.array[q * a.itemSize + j]; }); o.setAttribute(k, new K.THREE.BufferAttribute(f, a.itemSize, a.normalized)); } m.geometry = o; }); return g; };
  /* 본체 뒤에 꽂힌 선들과, 아직 안 꽂은 HDMI 선 하나 */
  const INKS = { 'gpu-hdmi': '#1d1e21', 'mb-lan': '#eab92f', 'mb-usb1': '#2b2c30', 'pc-power': '#1b1c1f', 'jack-green': '#57b884' }, FAT = { 'gpu-hdmi': .36, 'mb-lan': .32, 'mb-usb1': .24, 'pc-power': .44, 'jack-green': .18 };
  function wired(K, tower) {
    const { THREE } = K, g = sit(K, shade(K, twin(tower), BULK.tower), 'tower'); let i = 0;
    for (const id in INKS) {
      const o = tower.ports[id], p = P3.plug(K, o.kind, INKS[id], id), y0 = o.p[1], z0 = o.p[2] + p.tail, r = FAT[id], x = o.p[0]; i++; p.group.position.set(...o.p); p.group.rotation.set(0, 0, o.roll); g.add(p.group);
      const path = new THREE.CatmullRomCurve3([[x, y0, z0], [x, y0 - .3, z0 - 1.6], [x + .6, y0 * .62, z0 - 3.4], [x + 1.6, y0 * .2 + r, z0 - 3.6], [x + 3, r, z0 - 2.6], [13, r, -19 - i * .8], [13.4 + i * .5, r, -8], [12.6, r, 4 + i], [6, r, 8 + i]].map(q => new THREE.Vector3(...q))).getSpacedPoints(60).map(q => [q.x, Math.max(r + .13, q.y), q.z]), m = new THREE.Mesh(K.tube(path, r, r, 90, 7), new THREE.MeshStandardMaterial({ color: INKS[id], roughness: .5 })); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    return g;
  }
  function loose(K) {                                       // 양 끝에 꽂개가 달린 HDMI 선. 한 바퀴 감겨 놓여 있다
    const { THREE } = K, g = new THREE.Group(), end = (x, z, ry) => { const p = P3.plug(K, 'hdmi', '#1d1e21', 'hdmi'), y = p.floorY || .7, a = ry * RAD; p.group.position.set(x, y, z); p.group.rotation.set(0, a, 0); g.add(p.group); const t = (d) => [x + Math.sin(a) * d, d > p.tail + 1 ? .5 : y, z + Math.cos(a) * d]; return [t(p.tail), t(p.tail + 1.8)]; };
    const [a, a2] = end(-7, 1.5, 78), [b, b2] = end(6.4, 6.2, 196), ring = [[5.2, .5, 1.2], [6.6, .5, -2.6], [3.4, .5, -5.6], [-1.2, .5, -4.6], [-1.4, .5, -.4], [1.6, 1, 2.2]];
    const m = new THREE.Mesh(K.tube([a, a2, ...ring, b2, b].map(q => [...q]), .36, .36, 120, 7), new THREE.MeshStandardMaterial({ color: '#1d1e21', roughness: .5 })); m.castShadow = m.receiveShadow = true; g.add(m); return g;
  }

  // 공유기 뒤의 잘린 선은 뗀다
  const bare = (K, r) => { const g = trim(K, twin(r), (x, y, z) => z < -7.6 && y < 3); g.remove(g.children[0], ...g.children.filter(o => o.userData.pad)); return sit(K, shade(K, g, BULK.router), 'router'); };
  /* 멀티탭: 벽으로 가던 선 대신, 책상 위에 놓이고 꽂개로 끝나는 짧은 선 */
  function tap(K, p) {
    const g = shade(K, trim(K, twin(p.strip), x => x < -22.8), BULK.strip), q = P3.plug(K, 'plug', '#d0d1d0', 'strip'), y = q.floorY; q.group.position.set(-25.5, y, -17.5); q.group.rotation.y = Math.PI; g.add(q.group);
    const c = new K.THREE.Mesh(K.tube([[-22.6, .66, .05], [-24.6, .55, -.4], [-27, .55, -3], [-27.4, .55, -7], [-26.2, y * .6, -10.6], [-25.5, y, -17.5 - q.tail]], .4, .4, 40, 8), new K.THREE.MeshStandardMaterial({ color: '#d0d1d0', roughness: .5 })); c.castShadow = c.receiveShadow = true; g.add(c); return sit(K, g, 'strip');
  }

  /* 책상 뒤로 넘어가는 선들. L = [[지나는 점들(책상 기준), 굵기, 색] …] */
  const cords = (K, ...L) => { const m = K.fuse(L.map(([p, r, c]) => K.paint(K.tube(p, r, r, 64, 6), c)), new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })); m.receiveShadow = true; return m; };
  // 책상 뒤로 넘어가 밑에 세워 둔 본체(38, -4)의 뒷면에 꽂힌다. px, py = 꽂히는 자리
  const over = (x, r, px, py) => [[x, DESK + r, -24], [x, DESK + r, -30.2], [x, DESK - 1.4, -31.9], [x, DESK - 10, -32.3], [x + (px - x) * .16, py + 7, -32.8], [x + (px - x) * .55, py - 3.4, -33], [px - (px - x) * .08, py - 1.6, -31], [px, py, -27.6], [px, py, -23.8]], INK = '#232428';
  const CORD = {
    mon: (x, z) => [[[x + 5, DESK + 17, z - 4], [x + 5.4, DESK + 7, z - 8], [x + 6, DESK + .5, z - 13], ...over(x + 6.4, .36, 35, 11)], .36, INK],
    pow: (x, z) => [[[x - 7, DESK + 17, z - 4], [x - 7.4, DESK + 7, z - 8], [x - 8, DESK + .5, z - 13], ...over(x - 8.4, .4, 33, 32)], .4, INK],
    keys: (x, z) => [[[x + 8, DESK + 1.2, z - 6], [x + 8.4, DESK + .3, z - 9], [x + 13, DESK + .3, z - 14], [x + 20, DESK + .3, z - 21], ...over(x + 21, .24, 43.6, 26)], .24, INK],
    mouse: (x, z) => [[[x + .6, DESK + 1.2, z - 5.4], [x + .8, DESK + .3, z - 8.4], [x - .6, DESK + .3, z - 20], [x - 1.6, DESK + .3, z - 32], ...over(x - 1.8, .2, 42, 26)], .2, INK],
    lan: (x, z) => [[[x + 5.2, DESK + 1.4, z - 6.4], [x + 5.8, DESK + 1.2, z - 9.6], [x + 6.4, DESK + .4, z - 15], ...over(x + 6.6, .32, 43, 19)], .32, '#eab92f'],
    adapter: (x, z) => [[[x - 4.6, DESK + 1.4, z - 8], [x - 4.4, DESK + 1.2, z - 11], [x - 4, DESK + .4, z - 16], ...over(x - 3.8, .3, 40.4, 22)], .3, INK]
  };

  /* 글쇠가 한 덩어리로 합쳐진 가벼운 키보드. 멀리서 보는 지도에서만 쓴다. mark: 색을 칠할 글쇠 {줄: [시작 칸]} */
  function keys(K, mark = {}) {
    const U = 2.33, x0 = -21.3, L = [K.box(44, 1.5, 13.4, '#26272b', 0, 1, 0, { r: .5, rx: 4 * RAD })], cap = (u, r, w) => { const c = (mark[r] || []).includes(u) ? '#ff7a6b' : '#3b3c42', z = -5.35 + (r ? .5 : 0) + r * 2.08; L.push(K.box(w * U - .32, .9, 1.76, c, x0 + (u + w / 2) * U, 2.05 - z * Math.sin(4 * RAD), z, { r: 0, rx: 4 * RAD })); };
    for (const u of [0, 2, 3, 4, 5, 6.5, 7.5, 8.5, 9.5, 11, 12, 13, 14]) cap(u, 0, 1);
    for (let r = 1; r < 5; r++) { let u = [0, 1.5, 1.75, 2.25][r - 1]; if (u) cap(0, r, u); const n = [13, 12, 11, 10][r - 1]; for (let i = 0; i < n; i++, u++) cap(u, r, 1); cap(u, r, 15 - u); }
    for (const [u, w] of [[0, 1.25], [1.25, 1.25], [2.5, 1.25], [3.75, 6.25], [10, 1.25], [11.25, 1.25], [12.5, 1.25], [13.75, 1.25]]) cap(u, 5, w);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) cap(15.4 + i, r, 1); cap(16.4, 4, 1); for (let i = 0; i < 3; i++) cap(15.4 + i, 5, 1);
    const g = new K.THREE.Group(); g.add(K.fuse(L, new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }))); return sit(K, g, 'keys');
  }

  /* ---------- 자리마다 켜져 있는 화면 (1260 × 798) ---------- */
  function screen(kind, g) {
    const SIM = window.SIM, st = SIM.create({}), base = (o, d, m) => P3.paintScreen(g, 1260, 798, { ...st, ...o }, { ...SIM.derive(st), ...d }, { mission: m || {}, t: 0 });
    const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, font = (n) => `${n}px Jua, "Malgun Gothic", sans-serif`;
    if (kind === 'net') return base({ net: { site: 'school', browser: true, shown: 'offline', link: 'lan' } }, { net: 'no-internet' });
    if (kind === 'clip') return base({ unsaved: true }, {}, { doc: true });
    base({}, {});
    if (kind === 'train') { const x = 630, y = 370; for (const [r, c] of [[250, '#fff'], [205, '#ff7a6b'], [150, '#fff'], [98, '#ff7a6b'], [44, '#fff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.save(); g.translate(x + 6, y + 4); g.scale(6, 6); g.beginPath(); [[0, 0], [0, 17], [4, 13.4], [6.7, 19.6], [9.4, 18.4], [6.8, 12.4], [12, 12]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.3; g.stroke(); g.restore(); }
    if (kind === 'keys') for (const [x, w, s] of [[250, 400, 'Ctrl'], [710, 300, 'C']]) { rr(x, 190, w, 330, 44, '#c9ccd4'); rr(x, 180, w, 310, 44, '#fbfbfd'); g.fillStyle = '#2d2f3a'; g.font = font(150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, 340); }
    if (kind === 'window') {
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 14; rr(250, 90, 860, 560, 16, '#fff'); g.restore(); rr(250, 90, 860, 62, [16, 16, 0, 0], '#e9eef6'); rr(250, 152, 210, 498, [0, 0, 0, 16], '#f5f7fa'); g.strokeStyle = '#444'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(1054, 110); g.lineTo(1076, 132); g.moveTo(1076, 110); g.lineTo(1054, 132); g.strokeRect(990, 111, 20, 20); g.moveTo(926, 122); g.lineTo(948, 122); g.stroke();
      for (let i = 0; i < 5; i++) rr(280, 190 + i * 58, 150, 24, 6, i ? '#dfe4ea' : '#bcd9f5');
      for (let i = 0; i < 6; i++) { const x = 500 + i % 3 * 195, y = 190 + (i / 3 | 0) * 220; rr(x, y, 66, 30, 8, '#e0a526'); rr(x, y + 14, 140, 100, 10, '#f3b93a'); rr(x, y + 30, 140, 84, 10, '#ffd667'); rr(x + 20, y + 134, 100, 16, 5, '#c9ced6'); }
    }
  }
  /* 모니터 한 대. 화면만 자리마다 다르다 */
  function monitor(K, mon, kind) {
    const g = twin(mon); g.traverse(o => {
      if (!o.isMesh || !o.material.emissiveMap) return; const cv = document.createElement('canvas'), t = new K.THREE.CanvasTexture(cv); cv.width = 1260; cv.height = 798; t.colorSpace = K.THREE.SRGBColorSpace; t.anisotropy = 8; o.material = o.material.clone(); o.material.emissiveMap = t;
      const paint = () => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); screen(kind, c); t.needsUpdate = true; if (window.MAP3) window.MAP3.dirty(); };
      paint(); Promise.all([P3.screenReady, document.fonts && document.fonts.load('40px Jua', '딸깍')]).then(paint, paint);
    }); return sit(K, shade(K, g, BULK.mon), 'mon');
  }

  /* 지도의 책상: 뒤에 달린 선 집게는 멀리서 톱니처럼 보이므로 뗀다 */
  P3.mapDesk = (K, desk) => trim(K, twin(desk), (x, y, z) => z < -31.05);

  /* 고른 자리: 책상 가장자리를 두른 색 테이프. 앞줄에 가리지 않는 높이라 어느 자리를 골라도 보인다 */
  P3.mapRim = (K, w, d) => { const { THREE } = K, r = (a, b, k, S) => K.rounded([[-a, -b, k], [a, -b, k], [a, b, k], [-a, b, k]], S), sh = r(w / 2 + .15, d / 2 + .15, 1.25); sh.holes.push(r(w / 2 - 3.8, d / 2 - 3.8, .6, THREE.Path)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.9, bevelEnabled: false, curveSegments: 6 }).rotateX(-HP).translate(0, DESK - 2.78, 0), new THREE.MeshStandardMaterial({ color: '#f0624f', roughness: .55 })); m.receiveShadow = true; return m; };

  /* 책상 밑에 세워 둔 본체. 지도에서는 이만큼만 보이므로 덩어리로만 만든다 */
  const under = (K) => K.fuse([K.box(18.5, 36, 40, '#212226', 0, 19.4, 0, { r: .9 }), K.box(17.2, 34.6, .8, '#2d2e33', 0, 19.4, 20, { r: .3 }), K.box(14, .5, .3, '#0e0f11', 0, 31, 20.4, { r: 0 }), K.cyl(.9, .4, '#8fa3b5', 5.6, 34.2, 20.4, 'z', { seg: 14 }), ...[-6, 6].flatMap(x => [-15, 15].map(z => K.box(3, 1.4, 3, '#0e0f11', x, .7, z, { r: .2 })))], new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));

  /* 학교 의자: 플라스틱 앉는 판과 등받이, 쇠파이프 다리 */
  P3.chair = (K, color) => {
    const steel = '#c3c6c8', L = [K.box(39, 2.2, 37, color, 0, 34, 0, { r: 1, rx: -2 * RAD }), K.box(37, 17, 1.8, color, 0, 55, 19.5, { r: .85, rx: 10 * RAD })];
    const bar = (p) => L.push(K.paint(K.tube(p, 1.05, 1.05, 30, 8), steel));
    for (const s of [-1, 1]) { bar([[s * 17, .6, -14], [s * 16.8, 16, -13.6], [s * 16.4, 32.4, -13]]); bar([[s * 17, .6, 18], [s * 16.9, 18, 17], [s * 16.6, 34, 16.4], [s * 16.6, 48, 17.8], [s * 16.6, 62, 20.4]]); bar([[s * 16.4, 32, -13], [s * 16.4, 32.2, 2], [s * 16.6, 32.6, 16.4]]); for (const z of [-14, 18]) L.push(K.cyl(1.5, 1.2, '#2f3036', s * 17, .6, z, 'y', { seg: 10 })); }
    return K.fuse(L, new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));
  };

  /* 구조대 수레: 2단 선반, 바퀴 넷, 위에는 감아 둔 선과 부품 상자 */
  P3.cart = (K) => {
    const L = [], W = 44, D = 30, tray = (y) => { L.push(K.box(W, 1, D, '#f4f3ef', 0, y, 0, { r: .4 })); for (const s of [-1, 1]) { L.push(K.box(W, 4.4, 1, '#ff7a6b', 0, y + 2, s * (D / 2 - .5), { r: .4 })); L.push(K.box(1, 4.4, D, '#ff7a6b', s * (W / 2 - .5), y + 2, 0, { r: .4 })); } };
    tray(14); tray(44); for (const x of [-1, 1]) for (const z of [-1, 1]) { L.push(K.cyl(1.1, 46, '#c9ccce', x * (W / 2 - 1.4), 29, z * (D / 2 - 1.4), 'y', { seg: 12 })); L.push(K.cyl(3, 2, '#2f3036', x * (W / 2 - 4), 3, z * (D / 2 - 3), 'z', { seg: 20 })); L.push(K.box(2, 6, 3, '#8d9196', x * (W / 2 - 4), 7.4, z * (D / 2 - 3), { r: .4 })); }
    L.push(K.paint(K.tube([[-W / 2 + 1, 50, -D / 2 + 1.4], [-W / 2 - 6, 58, -D / 2 + 1.4], [-W / 2 - 7, 59, 0], [-W / 2 - 6, 58, D / 2 - 1.4], [-W / 2 + 1, 50, D / 2 - 1.4]], 1.05, 1.05, 40, 8), '#c9ccce'));
    for (let i = 0; i < 4; i++) { const t = new K.THREE.TorusGeometry(6.4 - i % 2 * .5, .55, 8, 40).rotateX(HP).translate(9, 45.3 + i * .95, 1); L.push(K.paint(t, '#4b7fb8')); }
    L.push(K.box(15, 8, 18, '#5a5f68', -10, 48.6, 0, { r: .8 }), K.box(15.4, 1.4, 18.4, '#3d4149', -10, 53, 0, { r: .6 }), K.box(26, 10, 18, '#e8c48a', 2, 19.8, 0, { r: .5 }));
    const g = new K.THREE.Group(); g.add(K.fuse(L, new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }))); sit(K, g, 'case', 44.5); sit(K, g, 'carton', 14.5); return { group: g };
  };

  /* 아직 열리지 않은 자리에 세워 두는 종이 팻말 */
  function sign(K) {
    const { THREE } = K, a = 14 * RAD, h = 16, g = K.fuse([K.box(30, h, .4, '#fdfcf8', 0, h / 2 * Math.cos(a), 0, { r: .1, rx: -a }), K.box(30, h, .4, '#e9e6df', 0, h / 2 * Math.cos(a), -Math.sin(a) * h, { r: .1, rx: a })], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
    const cv = document.createElement('canvas'), t = new THREE.CanvasTexture(cv); cv.width = 480; cv.height = 256; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => { const k = cv.getContext('2d'); k.fillStyle = '#fdfcf8'; k.fillRect(0, 0, 480, 256); k.fillStyle = '#ee6a58'; k.fillRect(0, 0, 480, 26); k.fillStyle = '#3d3f4a'; k.font = '132px Jua, "Malgun Gothic", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('잠김', 240, 146); t.needsUpdate = true; if (window.MAP3) window.MAP3.dirty(); };
    draw(); if (document.fonts) document.fonts.load('40px Jua', '딸깍').then(draw, draw);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(29.4, h - .5), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); f.position.set(0, h / 2 * Math.cos(a) + .06, .24); f.rotation.x = -a; f.receiveShadow = true; const o = new THREE.Group(); o.add(g, f); return sit(K, o, 'sign');
  }

  /* ---------- 자리마다 놓이는 물건 ---------- */
  const group = (K, ...l) => { const g = new K.THREE.Group(); l.forEach(o => g.add(o)); return g; };
  const rat = (K, p) => sit(K, shade(K, twin(p.mouse), BULK.mouse), 'mouse');
  P3.mapHero = {
    train: (K, p) => group(K, put(monitor(K, p.mon, 'train'), 0, -10), put(keys(K), -5, 17, 2), put(rat(K, p), 29, 17, -6), put(under(K), 38, -4, 0, 0), cords(K, CORD.mon(0, -10), CORD.pow(0, -10), CORD.keys(-5, 17), CORD.mouse(29, 17))),
    power: (K, p) => group(K, put(sit(K, shade(K, twin(p.tower), BULK.tower), 'tower'), -20, 0, 14), put(tap(K, p), 26, 14, 4)),
    connect: (K, p) => group(K, put(wired(K, p.tower), 16, 2, 166), put(loose(K), -30, 10, 20)),
    net: (K, p) => group(K, put(monitor(K, p.mon, 'net'), -18, -9, 6), put(bare(K, p.router), 34, 8, -10), put(under(K), 38, -4, 0, 0), cords(K, CORD.mon(-18, -9), CORD.pow(-18, -9), CORD.lan(34, 8), CORD.adapter(34, 8))),
    window: (K, p) => group(K, put(monitor(K, p.mon, 'window'), 0, -10), put(keys(K), -5, 17, -2), put(rat(K, p), 29, 17, 6), put(under(K), 38, -4, 0, 0), cords(K, CORD.mon(0, -10), CORD.pow(0, -10), CORD.keys(-5, 17), CORD.mouse(29, 17))),
    keys: (K, p) => group(K, put(monitor(K, p.mon, 'keys'), 0, -11), put(keys(K, { 4: [4.25, 5.25], 5: [0] }), 0, 16, 0), put(under(K), 38, -4, 0, 0), cords(K, CORD.mon(0, -11), CORD.pow(0, -11), CORD.keys(0, 16))),
    clip: (K, p) => group(K, put(monitor(K, p.mon, 'clip'), -14, -9, 4), put(sit(K, P3.clipboard(K).group, 'clip'), 34, 8, -10), put(under(K), 38, -4, 0, 0), cords(K, CORD.mon(-14, -9), CORD.pow(-14, -9))),
    rush: (K) => { const o = group(K, put(sit(K, P3.siren(K).group, 'siren'), 30, 4)), l = group(K, put(sign(K), 30, 6, -8)); o.name = 'open'; l.name = 'lock'; return group(K, put(sit(K, P3.toolbox(K).group, 'box'), -10, 2, 8), o, l); }
  };

  /* ---------- 바닥에 붙인 안내 테이프와 글자. box = [x0, z0, 너비, 깊이], 1cm = 4px. 타일 색에 곱해지므로 흰 곳은 바닥 그대로 ---------- */
  P3.mapDeco = function (K, { box: [X, Z, W, D], tapes, texts }) {
    const { THREE } = K, q = 4, cv = document.createElement('canvas'); cv.width = W * q; cv.height = D * q; const k = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#fff'; k.fillRect(0, 0, cv.width, cv.height); k.setTransform(q, 0, 0, q, -X * q, -Z * q); k.lineJoin = 'round'; k.lineCap = 'butt';
      for (const { path, color, arrows } of tapes) {
        k.strokeStyle = color; k.lineWidth = 5; k.beginPath(); path.forEach((p, i) => i ? k.lineTo(...p) : k.moveTo(...p)); k.stroke();
        for (const [x, z, a] of arrows) { k.save(); k.translate(x, z); k.rotate(a); k.fillStyle = color; k.beginPath(); [[11, 0], [-4, 9.5], [-4, -9.5]].forEach((p, i) => i ? k.lineTo(...p) : k.moveTo(...p)); k.fill(); k.restore(); }
      }
      for (const { s, x, z, size, color, plate } of texts) { k.save(); k.translate(x, z); k.font = `${size}px Jua, "Malgun Gothic", sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; if (plate) { const w = k.measureText(s).width + size * 1.1; k.fillStyle = plate; k.beginPath(); k.roundRect(-w / 2, -size * .85, w, size * 1.7, size * .3); k.fill(); } k.fillStyle = color; k.fillText(s, 0, size * .04); k.restore(); }
      t.needsUpdate = true;
    };
    draw(); if (document.fonts && !document.fonts.check('40px Jua', '딸깍')) document.fonts.load('40px Jua', '딸깍').then(() => { draw(); if (window.MAP3) window.MAP3.dirty(); });
    return t;
  };
})();
