/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 공유기 · 옆 친구 태블릿 · 가족 휴대폰
 * 공유기 뒷면(뒤에서 볼 때 왼쪽 → 오른쪽): LAN 네 개(노랑) · WAN(파랑) · 전원 잭.
 * 앞면 불빛은 왼쪽부터 전원 · 인터넷 · 와이파이, 윗면 빨간 단추가 전원, 오른쪽 옆면 작은 구멍이 RESET. */
(function () {
  const P3 = window.P3 = window.P3 || {};
  const HP = Math.PI / 2, CORAL = '#ff7a6b';

  /* ---------------- 모양 도우미 ---------------- */
  // 모서리가 둥근 네모의 둘레 점 { x, z, 바깥 방향 }. extra: 뒤쪽 곧은 변에 끼워 넣을 점의 x
  function outline(w, d, r, n = 5, extra = []) {
    const out = [], cx = w / 2 - r, cz = d / 2 - r;
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => {
      for (let i = 0; i <= n; i++) { const a = (q + i / n) * HP; out.push({ x: sx * cx + Math.cos(a) * r, z: sz * cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }); }
      if (q === 2) extra.forEach(x => out.push({ x, z: -d / 2, nx: 0, nz: -1 }));
    });
    return out;
  }
  // 옆모습 [바깥으로 나온 정도, 높이, 둥글기, 여기서부터의 색] → 둘레를 따라 세운 껍데기. 아래 바깥에서 위로 그린다
  function shell(K, ring, corners, { cap, base, skip } = {}) {
    const rows = [], V = corners.map(([o, y, r = 0, c]) => ({ o, y, r, c }));
    const dir = (a, b) => { const l = Math.hypot(b.o - a.o, b.y - a.y) || 1; return [(b.y - a.y) / l, -(b.o - a.o) / l]; };
    let col = V[0].c;
    V.forEach((p, i) => {
      const a = V[i - 1], b = V[i + 1], next = p.c || col;
      if (a && b && p.r) {
        const la = Math.hypot(a.o - p.o, a.y - p.y), lb = Math.hypot(b.o - p.o, b.y - p.y), k = Math.min(p.r, la * .5, lb * .5), n0 = dir(a, p), n1 = dir(p, b), S = p.r > .2 ? 4 : 2;
        for (let j = 0; j <= S; j++) {
          const t = j / S, u = 1 - t, nx = n0[0] * u + n1[0] * t, ny = n0[1] * u + n1[1] * t, l = Math.hypot(nx, ny) || 1;
          rows.push({ o: u * u * (p.o + (a.o - p.o) / la * k) + 2 * u * t * p.o + t * t * (p.o + (b.o - p.o) / lb * k), y: u * u * (p.y + (a.y - p.y) / la * k) + 2 * u * t * p.y + t * t * (p.y + (b.y - p.y) / lb * k), no: nx / l, ny: ny / l, c: j === S ? next : col });
        }
      } else {
        if (a) { const n = dir(a, p); rows.push({ o: p.o, y: p.y, no: n[0], ny: n[1], c: null }); }
        if (b) { const n = dir(p, b); rows.push({ o: p.o, y: p.y, no: n[0], ny: n[1], c: next }); }
      }
      col = next;
    });
    const P = [], N = [], C = [], tint = new K.THREE.Color(), n = ring.length;
    const put = (q, w) => { P.push(q.x + q.nx * w.o, w.y, q.z + q.nz * w.o); N.push(q.nx * w.no, w.ny, q.nz * w.no); C.push(tint.r, tint.g, tint.b); };
    for (let j = 0; j < rows.length - 1; j++) {
      const lo = rows[j], hi = rows[j + 1]; if (lo.c === null) continue; tint.set(lo.c);
      for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; if (skip && skip(a, b, lo, hi)) continue; put(a, lo); put(a, hi); put(b, lo); put(a, hi); put(b, hi); put(b, lo); }
    }
    const lid = (w, s, color) => { tint.set(color); for (let i = 1; i < n - 1; i++) for (const k of s > 0 ? [0, i + 1, i] : [0, i, i + 1]) { const q = ring[k]; P.push(q.x + q.nx * w.o, w.y, q.z + q.nz * w.o); N.push(0, s, 0); C.push(tint.r, tint.g, tint.b); } };
    if (cap) lid(rows[rows.length - 1], 1, cap); if (base) lid(rows[0], -1, base);
    return pack(K, P, N, C);
  }
  function pack(K, P, N, C) { const g = new K.THREE.BufferGeometry(), A = a => new K.THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', A(P)); g.setAttribute('normal', A(N)); g.setAttribute('color', A(C)); return g; }
  // 구멍(또는 튀어나온 테두리)의 옆벽: 윤곽 pts 를 z 0 → -depth 로. out = 바깥을 보는 벽
  function wall(K, pts, depth, color, out = false) {
    const P = [], N = [], C = [], c = new K.THREE.Color(color), area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), L = (area > 0) === !out ? pts : [...pts].reverse();
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      for (const [p, z] of [[a, 0], [b, 0], [a, -depth], [b, 0], [b, -depth], [a, -depth]]) { P.push(p[0], p[1], z); N.push(-dy / l, dx / l, 0); C.push(c.r, c.g, c.b); }
    });
    return pack(K, P, N, C);
  }
  const V2 = (K, pts) => pts.map(p => new K.THREE.Vector2(...p));
  // 구멍이 뚫린 평평한 판(+z 를 본다)
  function plate(K, pts, holes, color, z = 0) { const s = new K.THREE.Shape(V2(K, pts)); holes.forEach(h => s.holes.push(new K.THREE.Path(V2(K, h)))); return K.paint(new K.THREE.ShapeGeometry(s).translate(0, 0, z), color); }
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // 양 끝이 둥근 긴 홈
  function slot(x, y, w, h) { const r = h / 2, out = []; for (const s of [1, -1]) for (let i = 0; i <= 5; i++) { const a = -HP + i / 5 * Math.PI; out.push([x + s * (w / 2 - r + Math.cos(a) * r), y + s * Math.sin(a) * r]); } return out; }
  // 높이마다 굵기가 달라지는 막대(안테나)
  function loft(K, rows, color, n = 3) {
    const pos = [], idx = [], R = rows.map(([y, w, d, r]) => outline(w, d, r, n)), m = R[0].length;
    R.forEach((ring, j) => ring.forEach(p => pos.push(p.x, rows[j][0], p.z)));
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; idx.push(a, a + m, b, a + m, b + m, b); }
    const top = pos.length / 3; pos.push(0, rows[rows.length - 1][0], 0); for (let i = 0; i < m; i++) idx.push((R.length - 1) * m + (i + 1) % m, (R.length - 1) * m + i, top);
    const g = new K.THREE.BufferGeometry(); g.setAttribute('position', new K.THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return K.paint(g, color);
  }
  // 인쇄 글자·그림 여러 장을 한 장의 그림판에 모아 한 메시로. items: { w, h, draw(g, w, h), at: Matrix4 }
  function decals(K, items, res = 80) {
    const { THREE } = K, W = Math.max(...items.map(i => i.w)), H = items.reduce((s, i) => s + i.h + .1, 0), c = document.createElement('canvas'); c.width = Math.ceil(W * res); c.height = Math.ceil(H * res);
    const g = c.getContext('2d'), geos = []; let y = 0;
    for (const it of items) {
      g.save(); g.scale(res, res); g.translate(0, y); it.draw(g, it.w, it.h); g.restore();
      const q = new THREE.PlaneGeometry(it.w, it.h), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * it.w * res / c.width, 1 - (y + (1 - uv.getY(i)) * it.h) * res / c.height);
      geos.push(q.applyMatrix4(it.at)); y += it.h + .1;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(K.mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; return m;
  }
  const at = (K, x, y, z, rx = 0, ry = 0, rz = 0) => new K.THREE.Matrix4().makeRotationFromEuler(new K.THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
  const solid = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  const ghost = (mesh) => { mesh.raycast = () => { }; return mesh; };       // 마우스로 가리켜지지 않는 것(빛 번짐·바닥 그늘)
  function ground(K, w, d, x, z, o = .4) { const c = ghost(K.contact(w, d, o, '#5b3f22')); c.position.set(x, .05, z); return c; }

  /* ---------------- 표시 그림(선으로 그린다) ---------------- */
  function pen(g, color, lw) { g.strokeStyle = g.fillStyle = color; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; }
  const line = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const arc = (g, x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const ICON = {
    power(g, x, y, s) { arc(g, x, y + s * .04, s * .4, -HP + .62, HP * 3 - .62); line(g, [x, y - s * .48], [x, y - s * .04]); },
    globe(g, x, y, s) {
      const r = s * .45; arc(g, x, y, r, 0, 7); g.beginPath(); g.ellipse(x, y, r * .44, r, 0, 0, 7); g.stroke(); line(g, [x - r, y], [x + r, y]);
      for (const k of [-1, 1]) line(g, [x - r * .84, y + k * r * .5], [x + r * .84, y + k * r * .5]);
    },
    wifi(g, x, y, s) { const cy = y + s * .34; g.beginPath(); g.arc(x, cy, s * .1, 0, 7); g.fill(); for (const r of [.34, .6, .86]) arc(g, x, cy, s * r, -HP - .78, -HP + .78); }
  };

  /* ================ 공유기 ================ */
  P3.router = function (K) {
    const { THREE } = K, g = new THREE.Group();
    const WHITE = '#e3e2de', SHADE = '#cbc9c4', DARK = '#1b1c1f', PANEL = '#24262b', GREY = '#5d6067';
    // 몸통: 가로 22, 앞 z 7 ~ 뒤 z -7.2. 윗면은 뒤로 갈수록 조금씩 높아진다(기울기 SL)
    const D = 14.2, ZC = -.1, BACK = -7.2, TOP = 3.55, SL = .06, slope = Math.atan(SL), PW = 8.3;
    const surf = z => TOP + SL * (3 - z), parts = [];
    const wedge = (geo) => { const p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) if (p.getY(i) > 2) { p.setY(i, p.getY(i) + SL * (3 - p.getZ(i))); const v = new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i) + SL * n.getY(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return geo; };

    const ring = outline(22, D, 1.25, 6, [-PW, PW]), IN = 1;
    parts.push(wedge(shell(K, ring, [[-.9, .22, 0, SHADE], [-.14, .22, .14], [-.14, .45, 0, DARK], [-.34, .45], [-.34, .51], [0, .51, .06, WHITE], [0, TOP, .5], [-IN, TOP]],
      { base: SHADE, skip: (a, b, lo, hi) => a.z < -6 && b.z < -6 && Math.abs(a.x) <= PW + .01 && Math.abs(b.x) <= PW + .01 && hi.y - lo.y > 1 }).translate(0, 0, ZC)));
    // 윗면과 바람구멍(진짜로 뚫려 있고 안은 어둡다)
    const vents = []; for (const x of [-4.7, 0, 4.7]) for (let i = 0; i < 8; i++) vents.push(slot(x, -ZC + .3 + i * .64, 4.1, .27));
    const lay = geo => wedge(geo.rotateX(-HP).translate(0, TOP, ZC));
    parts.push(lay(plate(K, ring.map(p => [p.x - p.nx * IN, -(p.z - p.nz * IN)]), vents, WHITE)));
    vents.forEach(v => parts.push(lay(wall(K, v, .3, '#5f6064'))));
    parts.push(lay(plate(K, rect(-7.2, -.4, 7.2, 5.4), [], DARK, -.3)));

    // 뒤판: 조금 들어간 판에 구멍들
    const rear = (geo, x = 0, y = 0, z = 0) => geo.rotateY(Math.PI).translate(x, y, BACK + z), y0 = .57, y1 = TOP - .5 + SL * (3 - BACK), LANS = [5.9, 4, 2.1, .2], WAN = -3, DC = -6.5, PY = 1.4;
    const lip = rect(-PW, y0, PW, y1);
    const s = P3.connShape(K, 'lan', .08).getPoints(), hx = Math.max(...s.map(p => p.x)), hy = Math.max(...s.map(p => p.y)), jack = [[-hx, -hy], [hx, -hy], [hx, hy], [.3, hy], [.3, hy + .2], [-.3, hy + .2], [-.3, hy], [-hx, hy]], frame = rect(-.9, -.72, .9, .92);
    const moved = (pts, x) => pts.map(p => [p[0] - x, p[1] + PY]);
    parts.push(rear(wall(K, lip, .08, '#b3b1ac')), rear(plate(K, lip, [...LANS, WAN].map(x => moved(frame, x)), '#d9d7d2'), 0, 0, .08));
    for (const x of [...LANS, WAN]) {
      const [c, c2] = x === WAN ? ['#3f7fd0', '#234a7c'] : ['#f0bd3a', '#8d6a1a'], put = geo => parts.push(rear(geo, x, PY));
      put(plate(K, frame, [jack], c)); put(wall(K, frame, .1, c, true)); put(wall(K, jack, 1.1, c2)); put(plate(K, jack, [], '#0f1012', -1.1));
      for (let i = 0; i < 8; i++) put(K.paint(new THREE.PlaneGeometry(.07, .8).rotateX(-HP + .42).translate((i - 3.5) * .135, -.36, -.58), '#e6b94e'));   // 금빛 접점 8개
    }
    // 전원 잭과 어댑터 선: 책상 뒤 모서리를 넘어 상판 아래로 들어간다
    parts.push(K.cyl(.66, .16, '#2a2b2f', DC, PY, BACK + .02, 'z', { seg: 20 }));
    parts.push(K.paint(K.turned([[0, 0], [.47, 0], [.47, 1.35, .14], [.33, 1.42], [.31, 2.0, .06], [.18, 2.1]], 14).rotateX(-HP).translate(DC, PY, BACK - .06), DARK));
    const cord = [[PY, -9.1], [1.32, -9.9], [.62, -11.3], [.18, -12.8], [.17, -14.6], [0, -15.6], [-.8, -16.1], [-1.9, -16.05], [-2.7, -15.5], [-2.86, -14], [-2.86, -10.8]].map(([y, z], i) => [DC - Math.sin(i / 10 * 3) * .25, y, z]);
    parts.push(K.paint(K.tube(cord, .17, .17, 44, 7), DARK));

    // WAN: 바깥 인터넷에서 들어오는 선. 전원 선처럼 책상 뒤를 넘어 상판 아래로 들어간다
    const wan = P3.plug(K, 'lan', '#3f7fd0'); wan.group.position.set(WAN, PY, BACK); g.add(wan.group);
    parts.push(K.paint(K.tube([[PY, BACK + wan.tail + .1], [1.1, -11.7], [.42, -13.2], [.3, -14.8], [.05, -15.8], [-.9, -16.35], [-2.1, -16.2], [-2.95, -15.4], [-3, -13.6], [-3, -10.8]].map(([y, z], i) => [WAN + i * .05, y, z]), .3, .3, 44, 8), '#3f7fd0'));

    // 앞면: 어두운 표시창 안에 불빛 셋
    const LX = [-6, -3, 0], LY = 1.9;
    parts.push(shell(K, outline(17.6, 1.56, .5, 4), [[0, 0, 0, PANEL], [0, .06, .05], [-.12, .06]], { cap: PANEL }).rotateX(HP).translate(0, LY, 7));
    LX.forEach(x => parts.push(K.paint(new THREE.RingGeometry(.46, .6, 24).translate(x, LY, 7.068), '#a2a8b0')));
    // 발, 옆면 구멍, 전원 단추 둘레의 틈
    for (const x of [-8.6, 8.6]) for (const z of [-5, 4.8]) parts.push(K.cyl(.75, .24, '#3a3b3f', x, .12, z, 'y', { seg: 14 }));
    parts.push(K.paint(new THREE.CircleGeometry(.17, 14).rotateY(HP).translate(11.015, 1.9, 2), '#101113'));
    parts.push(K.paint(new THREE.CircleGeometry(1.06, 36).rotateX(-HP + slope).translate(8, surf(3) + .01, 3), '#2a2b2e'));

    // 안테나 둘: 뒤 모서리의 경첩에 물려 있다. 밝은 바탕에서도 보이게 회색
    for (const x of [-9.4, 9.4]) {
      const hy = 4.5, z = -6.6, ear = outline(.94, 1.7, .46, 4);
      for (const s of [-1, 1]) {
        parts.push(shell(K, ear, [[-.06, -.13, 0, WHITE], [0, -.13, .05], [0, .13, .05], [-.06, .13]], { cap: WHITE, base: WHITE }).rotateZ(-HP).rotateX(HP).translate(x + s * .58, hy - .38, z));
        parts.push(K.cyl(.2, .06, '#a3a29e', x + s * .73, hy, z, 'x', { seg: 14 }));
      }
      parts.push(K.cyl(.45, .84, GREY, x, hy, z, 'x', { seg: 18 }));
      parts.push(loft(K, [[0, .8, .7, .3], [.7, .84, .72, .3], [1.5, 1.3, .66, .3], [2.1, 1.38, .62, .29], [12.9, 1.16, .5, .24], [13.45, 1.12, .47, .22], [13.7, .96, .34, .16], [13.78, .6, .16, .07]], GREY, 4).translate(x, hy, z));
    }
    g.add(solid(new THREE.Mesh(K.mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }))));

    // 인쇄: 앞 표시, 뒤 이름, 옆 RESET
    const ink = '#4a4d53';
    g.add(decals(K, [
      { w: 9, h: 1.3, at: at(K, -2.4, LY, 7.075), draw(c, w, h) { const X = i => LX[i] + 1.42 + 2.4 + w / 2; pen(c, '#d3d8dd', .1); ICON.power(c, X(0), h / 2, .98); ICON.globe(c, X(1), h / 2, 1); ICON.wifi(c, X(2) + .06, h / 2, .92); } },
      { w: 16, h: 1, at: at(K, 0, 2.93, BACK + .07, 0, Math.PI), draw(c, w, h) {
        const X = x => w / 2 - x, mid = (LANS[0] + LANS[3]) / 2; K.write(c, 'LAN', X(mid), h / 2, .82, ink, 'center'); K.write(c, 'WAN', X(WAN), h / 2, .82, ink, 'center'); K.write(c, '전원', X(DC), h / 2, .82, ink, 'center');
        pen(c, ink, .07); for (const k of [-1, 1]) line(c, [X(mid) + k * 1.15, h / 2], [X(mid) + k * 3.65, h / 2], [X(mid) + k * 3.65, h / 2 + .28]);
      } },
      { w: 3.2, h: .9, at: at(K, 11.012, 1.9, -.05, 0, HP), draw(c, w, h) { K.write(c, 'RESET', .05, h / 2, .8, ink); } }
    ]));

    // 전원 단추: 고리(가리키면 빛난다) + 눌리는 빨간 머리
    const btn = new THREE.Group(), cap = new THREE.Group(); btn.position.set(8, surf(3), 3); btn.rotation.x = slope; btn.add(cap); g.add(btn);
    const collarMat = new THREE.MeshStandardMaterial({ color: '#cfcdc8', roughness: .5, emissive: CORAL, emissiveIntensity: 0 }), capMat = new THREE.MeshStandardMaterial({ color: '#d8323a', roughness: .42, emissive: CORAL, emissiveIntensity: 0 });
    btn.add(solid(new THREE.Mesh(K.turned([[1.32, -.05], [1.32, .1, .06], [1.05, .1, .05], [1.05, -.05]], 36), collarMat)));
    cap.add(solid(new THREE.Mesh(K.turned([[0, .235], [.6, .25], [.9, .25, .14], [.9, -.1]], 36), capMat)));
    const mark = K.print(1.3, 1.3, (c, w, h) => { pen(c, '#fff', .13); ICON.power(c, w / 2, h / 2, 1.0); }, { res: 100, flat: true }); mark.position.y = .262; cap.add(mark);
    // RESET 구멍 둘레 고리
    const resetMat = new THREE.MeshStandardMaterial({ color: '#c9c7c2', roughness: .5, emissive: CORAL, emissiveIntensity: 0 });
    const reset = new THREE.Mesh(new THREE.RingGeometry(.17, .36, 22).rotateY(HP), resetMat); reset.position.set(11.012, 1.9, 2); g.add(reset);

    // 불빛 셋과 옅은 번짐
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hg = hc.getContext('2d'), gr = hg.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 'rgba(225,255,225,.85)'], [.2, 'rgba(120,255,140,.45)'], [.45, 'rgba(60,255,110,.24)'], [1, 'rgba(40,255,100,0)']].forEach(([k, c]) => gr.addColorStop(k, c)); hg.fillStyle = gr; hg.fillRect(0, 0, 64, 64);
    const haloMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), haloGeo = new THREE.PlaneGeometry(1.9, 1.9);
    const lens = new THREE.SphereGeometry(.47, 18, 5, 0, Math.PI * 2, 0, HP).rotateX(HP).scale(1, 1, .4);
    const L = {}; ['power', 'net', 'wifi'].forEach((k, i) => {
      const m = new THREE.Mesh(lens, new THREE.MeshStandardMaterial({ color: '#2c2f34', roughness: .35, emissive: '#33ff66', emissiveIntensity: 0 })), h = ghost(new THREE.Mesh(haloGeo, haloMat));
      m.position.set(LX[i], LY, 7.06); h.position.set(LX[i], LY, 7.24); h.visible = false; h.renderOrder = 3; g.add(m, h); L[k] = { m, h };
    });
    g.add(ground(K, 27, 19, 0, -.2));

    const lit = (m, base, v) => { m.color.set(v ? '#ff5a47' : base); m.emissiveIntensity = v ? .4 : 0; };
    let st = {}, blink = true;
    const leds = (b) => { blink = b; for (const k in L) { const v = st[k] === 'on' || (st[k] === 'blink' && !!b); L[k].h.visible = v; L[k].m.material.emissiveIntensity = v ? 1.15 : 0; L[k].m.material.color.set(v ? '#2f9c55' : '#2c2f34'); } };
    return {
      group: g, hot: { router: { p: [8, 3.8, 3], n: [0, 1, 0], r: 17 }, routerReset: { p: [11.1, 1.9, 2], n: [1, 0, 0], r: 11 } }, anchors: { lan: [4, 1.4, -7.2] },
      set(v) { st = v || {}; leds(blink); }, leds,
      press(id, k) { if (id === 'router') cap.position.y = -.17 * k; },
      glow(id, v) { if (id === 'router') { lit(collarMat, '#cfcdc8', v); capMat.emissiveIntensity = v ? .35 : 0; } if (id === 'routerReset') lit(resetMat, '#c9c7c2', v); }
    };
  };

  /* ================ 화면 그림: 학교 누리집 / 연결 안 됨 ================ */
  const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  // 위쪽 주소 칸. 휴대폰은 그 위에 시계·카메라 구멍·배터리 줄이 하나 더 있다
  function bar(K, g, w, h, tall, addr) {
    g.fillStyle = '#e4e7ec'; g.fillRect(0, 0, w, h);
    if (tall) {
      K.write(g, '3:20', 34, 28, 22, '#2c3340', 'left', 700); g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(w / 2, 26, 10, 0, 7); g.fill();
      pen(g, '#2c3340', 2.5); g.beginPath(); g.roundRect(w - 68, 18, 32, 17, 4); g.stroke(); g.fillRect(w - 64, 22, 20, 9);
    }
    rr(g, 16, h - 50, w - 32, 40, 20, '#fff'); const y = h - 30;
    pen(g, '#5b6472', 3); g.beginPath(); g.arc(40, y - 3, 5, Math.PI, 0); g.stroke(); rr(g, 32, y - 3, 16, 12, 3, '#5b6472');      // 자물쇠
    K.write(g, addr || 'school.hana.kr', 58, y, 27, '#2c3340', 'left', 600);
  }
  // 머리 그림: 하늘과 학교 건물
  function hero(g, x, y, w, h, size, left) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#4da3ec'); s.addColorStop(1, '#bfe3fb'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5fb26a'; g.beginPath(); g.ellipse(w * .5, h * 1.08, w * .8, h * .26, 0, 0, 7); g.fill();
    const u = h / 200 * size, bx = left ?? w - 285 * u, by = h * .9; const B = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(bx + a * u, by - (b + d) * u, c * u, d * u); };
    B(0, 0, 250, 92, '#fff4e2'); B(0, 92, 250, 8, '#e2725b'); B(95, 0, 60, 128, '#ffe9c9'); B(90, 128, 70, 9, '#e2725b'); B(113, 0, 24, 34, '#7b5a45');
    for (const r of [14, 54]) for (const a of [12, 52, 172, 212]) B(a, r, 26, 24, '#6fb1dd');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + 125 * u, by - 92 * u, 15 * u, 0, 7); g.fill(); pen(g, '#4a4f5a', 3 * u); line(g, [bx + 125 * u, by - 101 * u], [bx + 125 * u, by - 92 * u], [bx + 132 * u, by - 92 * u]);
    g.restore();
  }
  // 학교 누리집은 점검 중이지만 다른 곳은 잘 열리는 친구 화면
  function pageSearch(K, g, w, h) {
    const W = (t, x, y, s, c = '#2c3340', a = 'left', b = 700) => K.write(g, t, x, y, s, c, a, b); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); bar(K, g, w, 62, false, 'search.hana.kr');
    W('찾아봐 검색', w / 2, 122, 54, '#2f6fc4', 'center', 800); rr(g, 60, 162, w - 120, 58, 29, '#eef3fa'); W('오늘의 날씨', 92, 192, 29);
    ['맑음 18℃ · 바람 조금', '내일도 맑아요'].forEach((t, i) => { const y = 252 + i * 118; rr(g, 60, y, w - 120, 102, 14, '#f5f7fa'); rr(g, 84, y + 22, 58, 58, 29, i ? '#9cc7f2' : '#ffc94d'); W(t, 166, y + 52, 32); });
  }
  const pagePost = (K, g, w, h, tall) => pageOk(K, g, w, h, tall, '과학 탐구 보고서 과제');
  function pageOk(K, g, w, h, tall, post) {
    const W = (t, x, y, s, c = '#2c3340', a = 'left', b = 700) => K.write(g, t, x, y, s, c, a, b); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const top = tall ? 104 : 62; bar(K, g, w, top, tall);
    if (tall) {
      hero(g, 0, top, w, 230, .8, w / 2 - 115); W('하나중학교', w / 2, top + 40, 58, '#fff', 'center', 800);
      g.fillStyle = '#2f6fc4'; g.fillRect(0, top + 230, w, 52); W('공지', 54, top + 256, 27, '#fff', 'center'); W('급식', w / 2, top + 256, 27, '#fff', 'center'); W('일정', w - 54, top + 256, 27, '#fff', 'center');
      W('공지사항', 22, top + 322, 36, '#1f4f94', 'left', 800); ['체육대회 안내', '도서관 새 책', '동아리 모집'].forEach((t, i) => { const y = top + 372 + i * 48; rr(g, 22, y - 5, 10, 10, 5, '#ff7a6b'); W(t, 44, y, 28); });
      rr(g, 18, top + 506, w - 36, h - top - 526, 16, '#fff3d9'); W('오늘의 급식', 36, top + 540, 30, '#a8660b', 'left', 800); W('비빔밥 · 된장국', 36, top + 584, 25, '#5a4a30');
    } else {
      hero(g, 0, top, w, 196, 1); W('하나중학교', 34, top + 78, 76, '#fff', 'left', 800); W('함께 자라는 우리 학교', 38, top + 138, 29, '#fff');
      g.fillStyle = '#2f6fc4'; g.fillRect(0, top + 196, w, 50); ['학교 소개', '공지사항', '급식', '일정'].forEach((t, i) => W(t, 100 + i * 187, top + 221, 27, '#fff', 'center'));
      W('공지사항', 34, top + 286, 36, '#1f4f94', 'left', 800); [...(post ? [post] : []), '체육대회 안내', '도서관에 새 책이 왔어요', '동아리 신청 기간'].slice(0, 3).forEach((t, i) => { const y = top + 332 + i * 42; rr(g, 34, y - 5, 10, 10, 5, '#ff7a6b'); W(t, 56, y, 28, post && !i ? '#d3402f' : '#2c3340'); });
      rr(g, 452, top + 264, 278, 176, 16, '#fff3d9'); W('오늘의 급식', 474, top + 298, 32, '#a8660b', 'left', 800); ['비빔밥, 된장국', '사과, 우유'].forEach((t, i) => W(t, 474, top + 348 + i * 40, 27, '#5a4a30'));
    }
  }
  // 빠진 플러그와 콘센트
  function unplugged(g, x, y, s) {
    const c = '#7c838e'; pen(g, c, s * .07); g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .07;
    line(g, [-1.25, .0], [-.78, 0]); g.beginPath(); g.moveTo(-.34, -.36); g.lineTo(-.5, -.36); g.arc(-.42, 0, .36, -HP - .2, HP + .2, true); g.lineTo(-.34, .36); g.closePath(); g.fill();
    line(g, [-.32, -.16], [-.08, -.16]); line(g, [-.32, .16], [-.08, .16]);
    line(g, [1.25, 0], [.82, 0]); g.beginPath(); g.moveTo(.36, -.36); g.lineTo(.46, -.36); g.arc(.46, 0, .36, -HP, HP); g.lineTo(.36, .36); g.closePath(); g.fill();
    g.strokeStyle = '#e2725b'; for (const k of [-1, 1]) for (const [a, b, c] of [[-.12, -.04, .6], [.14, .14, .68], [.4, .32, .6]]) line(g, [a, k * c], [b, k * .46]); g.restore();
  }
  function pageOff(K, g, w, h, tall) {
    g.fillStyle = '#d9dbdf'; g.fillRect(0, 0, w, h); bar(K, g, w, tall ? 104 : 62, tall); const W = (t, y, s, c, b) => K.write(g, t, w / 2, y, s, c, 'center', b);
    if (tall) { unplugged(g, w / 2, 290, 104); ['인터넷에', '연결되어', '있지 않아요'].forEach((t, i) => W(t, 436 + i * 68, 58, '#3a3f49', 800)); W('연결을 확인해 주세요', 662, 30, '#666d78', 600); }
    else { unplugged(g, w / 2, 178, 118); W('인터넷에 연결되어', 326, 66, '#3a3f49', 800); W('있지 않아요', 402, 66, '#3a3f49', 800); W('연결을 확인해 주세요', 468, 30, '#666d78', 600); }
  }

  /* ================ 태블릿 · 휴대폰 공통: 뒤로 기댄 납작한 기기 ================ */
  function device(K, o) {
    const { THREE } = K, g = new THREE.Group(), T = new THREE.Matrix4().makeRotationX(-o.tilt).setPosition(0, o.cy, 0), parts = [];
    const lean = geo => geo.rotateX(HP).applyMatrix4(T);                         // 세운 판을 뒤로 기울인다
    const flat = (w, h, r, prof, opt) => lean(shell(K, outline(w, h, r, 6), prof, opt));
    o.build({ parts, flat, T });
    g.add(solid(new THREE.Mesh(K.mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58 }))));
    const f = o.face, glass = solid(new THREE.Mesh(flat(o.w - .3, o.h - .3, o.r - .15, [[0, f - .06, 0, '#0c0d10'], [0, f, .04], [-.08, f]], { cap: '#0c0d10' }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .3 }))); g.add(glass);
    // 화면: 두 가지 그림을 미리 그려 두고 바꿔 끼운다
    const [sw, sh] = o.screen, [cw, ch] = o.canvas, tex = paint => { const c = document.createElement('canvas'); c.width = cw * 2; c.height = ch * 2; const x = c.getContext('2d'); x.scale(2, 2); paint(K, x, cw, ch, ch > cw); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const PAGE = { ok: pageOk, off: pageOff, search: pageSearch, post: pagePost }, made = {}, page = (k) => made[k] || (made[k] = tex(PAGE[k])),  r = o.sr, a = sw / 2, b = sh / 2, geo = new THREE.ShapeGeometry(K.rounded([[-a, -b, r], [a, -b, r], [a, b, r], [-a, b, r]]), 6), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / sw + .5, uv.getY(i) / sh + .5);
    const screen = new THREE.Mesh(geo.translate(0, 0, f + .012).applyMatrix4(T), new THREE.MeshStandardMaterial({ color: '#08090c', roughness: .9, envMapIntensity: .3, emissive: '#ffffff', emissiveMap: page('ok'), emissiveIntensity: 1 })); g.add(screen);
    // 이름 스티커
    const [text, w, h] = o.label, tag = K.print(w, h, (c) => { rr(c, 0, 0, w, h, .16, '#fffaf0'); c.strokeStyle = '#e2c89a'; c.lineWidth = .05; c.beginPath(); c.roundRect(.07, .07, w - .14, h - .14, .12); c.stroke(); K.write(c, text, w / 2, h / 2, h * .8, '#3d3a4f', 'center'); }, { res: 90 });
    tag.position.set(...o.labelAt); tag.rotation.x = -o.labelLean; g.add(tag); g.add(ground(K, ...o.shade));
    return { group: g, set(v) { screen.material.emissiveMap = page(!(v && v.ok) ? 'off' : v.page || 'ok'); } };
  }

  P3.tablet = (K) => device(K, {
    w: 19, h: 13, r: 1.1, tilt: .3, cy: 7.75, face: .24, screen: [17.24, 11.8], sr: .3, canvas: [760, 520],
    label: ['옆 친구', 5.6, 1.5], labelAt: [0, .92, 3.45], labelLean: .197, shade: [25, 15, 0, -.6, .42],
    build({ parts, flat, T }) {
      const CASE = '#456080', IN = '#3b536f', M = '#b7bbc2';
      // 덮개 겸 받침: 등판, 턱, 바닥판, 뒤 버팀판
      parts.push(flat(19.6, 13.6, 1.4, [[-1, -.5, 0, CASE], [0, -.5, .28], [0, .2, .08], [-.24, .2, .06], [-.24, .02]], { base: CASE }));
      parts.push(flat(19, 13, 1.1, [[0, -.1, 0, M], [0, .22, .08], [-.18, .22]]));
      parts.push(K.profile([[3.62, 0], [3.26, 1.8], [2.62, 1.8], [2.4, 1.12], [1.2, .72], [1.0, 0]], 19.6, CASE, { bevel: .18 }));
      parts.push(K.box(19.6, .34, 7.6, CASE, 0, .17, -2, { r: .12 }));
      const a = [-5.5, .28], b = [-1.02, 8.7], l = Math.hypot(b[0] - a[0], b[1] - a[1]); parts.push(K.box(19.6, l, .32, IN, 0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, { r: .1, rx: Math.atan2(b[0] - a[0], b[1] - a[1]) }));
      // 뒤 카메라, 앞 카메라
      parts.push(K.cyl(.62, .12, '#2b2d32', 8, 5.1, -.54, 'z', { seg: 20 }).applyMatrix4(T), K.cyl(.34, .14, '#11151d', 8, 5.1, -.56, 'z', { seg: 18 }).applyMatrix4(T), K.cyl(.09, .02, '#2f4766', 0, 6.13, .245, 'z', { seg: 10 }).applyMatrix4(T));
    }
  });

  P3.phone = (K) => device(K, {
    w: 7.4, h: 15, r: 1.1, tilt: .3, cy: 8.7, face: .4, screen: [6.8, 14.4], sr: .82, canvas: [360, 762],
    label: ['가족', 3.4, 1.42], labelAt: [0, .88, 3.76], labelLean: .195, shade: [12, 12, 0, -.4, .42],
    build({ parts, flat, T }) {
      const M = '#8d939c', B = '#3b4250', S = '#aeb4be';
      parts.push(flat(7.4, 15, 1.1, [[-.5, -.4, 0, B], [0, -.4, .18, M], [0, .38, .14], [-.2, .38]], { base: B }));
      // 옆 단추, 뒤 카메라
      parts.push(K.box(.1, 1.3, .24, M, 3.73, 2.4, 0, { r: .04 }).applyMatrix4(T), K.box(.1, 2.4, .24, M, -3.73, 3, 0, { r: .04 }).applyMatrix4(T));
      parts.push(K.box(1.5, 3, .22, B, 2.3, 5.4, -.46, { r: .1 }).applyMatrix4(T)); for (const y of [6.1, 4.7]) parts.push(K.cyl(.48, .1, '#0f1218', 2.3, y, -.6, 'z', { seg: 18 }).applyMatrix4(T));
      // 받침대: 턱, 바닥판, 등받이
      parts.push(K.profile([[3.92, 0], [3.58, 1.72], [2.98, 1.72], [2.8, 1.1], [1.6, .85], [1.3, 0]], 6.4, S, { bevel: .18 }));
      parts.push(K.box(6.4, .5, 7.6, S, 0, .25, -.4, { r: .16 }));
      const a = [-3.8, .3], b = [-.62, 8.2], l = Math.hypot(b[0] - a[0], b[1] - a[1]); parts.push(K.box(5.2, l, .42, S, 0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, { r: .16, rx: Math.atan2(b[0] - a[0], b[1] - a[1]) }));
    }
  });
})();
