/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 키보드·마우스·이어폰. 단위 1 = 1cm, 원점은 바닥 한가운데, 앉는 쪽이 +z */
(function () {
  const P3 = window.P3 = window.P3 || {};
  const CORAL = '#ff7a6b', RAD = Math.PI / 180, INK = '#eceef1';
  const CASE = '#3b3d43', CAP = '#2f3136', MOD = '#27282c', DARK = '#17181b', RUBBER = '#26272b', CORD = '#2b2c30';

  /* ---------------- 모양 도구 ---------------- */
  /* 점과 삼각형을 모으는 그릇. n 을 주면 그 법선을, 안 주면 면에서 셈한 법선을 쓴다 */
  function buf(K) {
    const P = [], N = [], U = [], C = [], I = [], col = new K.THREE.Color(); let given = true;
    const o = {
      color(c) { col.set(c); return o; },
      v(p, n, uv) { P.push(p[0], p[1], p[2]); if (n) { const l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); } else { given = false; N.push(0, 1, 0); } U.push(...(uv || [0, 0])); C.push(col.r, col.g, col.b); return P.length / 3 - 1; },
      tri(a, b, c) { I.push(a, b, c); return o; },
      // 같은 수의 점으로 된 고리 여러 개를 잇는다(아래·바깥 → 위·안). 고리는 위에서 볼 때 반시계 방향
      skin(rings, { top = false, bottom = false, closed = true } = {}) {
        const id = rings.map(r => r.map(q => o.v(q.p, q.n, q.uv))), n = rings[0].length, m = closed ? n : n - 1;
        for (let k = 0; k < id.length - 1; k++) for (let j = 0; j < m; j++) { const a = id[k][j], b = id[k][(j + 1) % n], c = id[k + 1][(j + 1) % n], d = id[k + 1][j]; I.push(a, b, c, a, c, d); }
        if (top) { const r = id[id.length - 1]; for (let j = 1; j < n - 1; j++) I.push(r[0], r[j], r[j + 1]); }
        if (bottom) { const r = id[0]; for (let j = 1; j < n - 1; j++) I.push(r[0], r[j + 1], r[j]); }
        return o;
      },
      geo({ uv = false, color = false, smooth = !given } = {}) {
        const g = new K.THREE.BufferGeometry(), F = K.THREE.Float32BufferAttribute;
        g.setAttribute('position', new F(P, 3)); g.setAttribute('normal', new F(N, 3)); if (uv) g.setAttribute('uv', new F(U, 2)); if (color) g.setAttribute('color', new F(C, 3));
        g.setIndex(I); if (smooth) g.computeVertexNormals(); return g;
      }
    };
    return o;
  }
  /* 모서리가 둥근 네모의 둘레: [x, z, 바깥 x, 바깥 z] */
  function rrect(cx, cz, w, d, r, seg = 3) {
    const out = [], a = w / 2 - r, b = d / 2 - r;
    [[a, -b, 0], [-a, -b, 90], [-a, b, 180], [a, b, 270]].forEach(([x, z, s]) => { for (let i = 0; i <= seg; i++) { const t = (s + 90 * i / seg) * RAD, nx = Math.cos(t), nz = -Math.sin(t); out.push([cx + x + nx * r, cz + z + nz * r, nx, nz]); } });
    return out;
  }
  /* 꺾인 윤곽(ㅗ 모양 구멍 등)을 둥글려 같은 꼴로 */
  function outline(pts, r, seg = 2) {
    const n = pts.length, out = [];
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
      const n0 = [-u[1], u[0]], n1 = [-v[1], v[0]], A = [p[0] - u[0] * r, p[1] - u[1] * r], B = [p[0] + v[0] * r, p[1] + v[1] * r];
      for (let k = 0; k <= seg; k++) { const t = k / seg, q = 1 - t, x = q * q * A[0] + 2 * q * t * p[0] + t * t * B[0], z = q * q * A[1] + 2 * q * t * p[1] + t * t * B[1], nx = n0[0] * q + n1[0] * t, nz = n0[1] * q + n1[1] * t, l = Math.hypot(nx, nz); out.push([x, z, nx / l, nz / l]); }
    });
    return out;
  }
  /* 둘레를 안으로 들이거나(inset) 높이를 바꿔 만든 고리 */
  const ringOf = (o, inset, y, nOut, nUp) => o.map(([x, z, nx, nz]) => { const X = x - nx * inset, Z = z - nz * inset; return { p: [X, typeof y === 'function' ? y(X, Z) : y, Z], n: nOut === undefined ? null : [nx * nOut, nUp, nz * nOut] }; });
  /* 길을 따라가는 둥근 줄. rad(k): 길이 비율 k 에서의 반지름 */
  function sweep(K, B, pts, rad, seg, radial = 8, { cap = true } = {}) {
    const V3 = K.THREE.Vector3, curve = Array.isArray(pts) ? new K.THREE.CatmullRomCurve3(pts.map(p => new V3(...p))) : pts, up = new V3(), side = new V3(), t = new V3(), c = new V3(), rings = [];
    const ks = Array.isArray(seg) ? seg : Array.from({ length: seg + 1 }, (_, i) => i / seg); let prev = null;
    ks.forEach((k, i) => {
      curve.getPointAt(k, c); curve.getTangentAt(k, t); if (!prev) prev = Math.abs(t.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0);
      side.crossVectors(prev, t).normalize(); up.crossVectors(t, side).normalize(); prev = up.clone(); const r = typeof rad === 'function' ? rad(k, i) : rad;
      rings.push(Array.from({ length: radial }, (_, j) => { const a = j / radial * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), n = [side.x * x + up.x * y, side.y * x + up.y * y, side.z * x + up.z * y]; return { p: [c.x + n[0] * r, c.y + n[1] * r, c.z + n[2] * r], n }; }));
    });
    B.skin(rings, { top: cap, bottom: cap }); return curve;
  }
  /* 선이 나오는 자리의 고무 목. 주름이 세 줄 있고 끝에서 선 굵기로 가늘어진다. dir = 선이 뻗는 방향 */
  function boot(K, anchor, dir, r0, bore, len, back) {
    const B = buf(K), [x, y, z] = anchor, l = Math.hypot(...dir), d = dir.map(v => v / l), at = s => [x + d[0] * s, y + d[1] * s, z + d[2] * s];
    const pts = [[x, y, z + back], [x, y, z + back * .5], at(.02), at(len * .5), at(len)], total = back + len, ks = [], rs = [], put = (s, r) => { ks.push(Math.min(1, Math.max(0, s / total))); rs.push(r); };
    const taper = s => r0 + (bore + .05 - r0) * Math.max(0, (s - back) / len);
    put(0, r0 * 1.22); put(back + .02, r0 * 1.22); put(back + .1, r0 * 1.14); put(back + .1001, taper(back)); // 벽에 붙는 턱
    for (let i = 0; i < 3; i++) { const s = back + len * (.24 + i * .23); put(s - .07, taper(s)); put(s - .055, taper(s) - .06); put(s + .055, taper(s) - .06); put(s + .07, taper(s)); }
    put(total - .05, bore + .05); put(total, bore + .02);
    B.color(CORD); sweep(K, B, pts, (k, i) => rs[i], ks, 12); const g = B.geo({ color: true, smooth: true }); return g;
  }
  const std = (K, color, roughness, o = {}) => new K.THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...o });
  const mesh = (K, g, m) => { const o = new K.THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const paintBox = (K, w, h, d, c, x, y, z, r) => K.box(w, h, d, c, x, y, z, { r });
  /* 색을 품은 조각들을 하나로 (index 유무를 맞춘다) */
  const join = (K, list) => K.mergeGeometries(list.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));

  /* ================ 키보드 ================
   * 글쇠 104개(우리나라에서 흔히 쓰는 배열). 오른쪽 Alt = 한/영, 오른쪽 Ctrl = 한자 */
  const U = 1.9, GAP = .4 * U, X0 = -22.5 * U / 2, Z0 = -(6 * U + GAP) / 2;
  function layout() {
    const keys = [], rowZ = r => Z0 + (r ? GAP : 0) + r * U, X_NAV = 15.25, X_NUM = 18.5;
    const add = (u, r, w, label, o = {}) => keys.push({ x: X0 + (u + w / 2) * U, z: rowZ(r) + (o.h || 1) * U / 2, w: w * U, d: (o.h || 1) * U, label, ...o });
    const run = (u, r, list) => { for (const e of list) { const [w, label, o] = e; add(u, r, w, label, o); u += w; } };
    const M = { mod: 1 };
    // 0줄: Esc, F1~F12 는 네 개씩
    add(0, 0, 1, ['Esc'], M); for (let i = 0; i < 12; i++) add(2 + i + (i / 4 | 0) * .5, 0, 1, ['F' + (i + 1)], { mod: i > 3 && i < 8 });
    ['PrtSc', 'ScrLk', 'Pause'].forEach((t, i) => add(X_NAV + i, 0, 1, [t], M));
    // 1줄: 숫자
    run(0, 1, [...['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+'].map(s => [1, [s[1], s[0]], { two: 1 }]), [2, ['Backspace'], M]]);
    // 2~4줄: 왼쪽 위 = 영어, 오른쪽 아래 = 두벌식 한글, 오른쪽 위 = Shift 를 누를 때 나오는 글자
    const ko = s => s.split(' ').map(q => [1, [q[0], q[1], q[2]], { ko: 1 }]), sym = s => s.split(' ').map(q => [1, [q[1], q[0]], { two: 1 }]);
    run(0, 2, [[1.5, ['Tab'], M], ...ko('Qㅂㅃ Wㅈㅉ Eㄷㄸ Rㄱㄲ Tㅅㅆ Yㅛ Uㅕ Iㅑ Oㅐㅒ Pㅔㅖ'), ...sym('[{ ]}'), [1.5, ['|', '₩'], { two: 1 }]]);
    run(0, 3, [[1.75, ['Caps Lock'], M], ...ko('Aㅁ Sㄴ Dㅇ Fㄹ Gㅎ Hㅗ Jㅓ Kㅏ Lㅣ'), ...sym(";: '\""), [2.25, ['Enter'], M]]);
    run(0, 4, [[2.25, ['Shift'], M], ...ko('Zㅋ Xㅌ Cㅊ Vㅍ Bㅠ Nㅜ Mㅡ'), ...sym(',< .> /?'), [2.75, ['Shift'], M]]);
    run(0, 5, [[1.25, ['Ctrl'], M], [1.25, [], M], [1.25, ['Alt'], M], [6.25, [], { space: 1 }], [1.25, ['한/영', 'Alt'], { mod: 1, han: 1 }], [1.25, [], M], [1.25, ['Menu'], M], [1.25, ['한자', 'Ctrl'], { mod: 1, han: 1 }]]);
    // Ctrl 옆 두 개(시작 글쇠)는 상표 그림이 들어가는 자리라 비워 둔다
    // 편집 글쇠 6개와 방향 글쇠 ㅗ 모양
    [['Insert', 'Home', 'PgUp'], ['Delete', 'End', 'PgDn']].forEach((r, j) => r.forEach((t, i) => add(X_NAV + i, 1 + j, 1, [t], M)));
    add(X_NAV + 1, 4, 1, [], { mod: 1, arrow: 90 }); [180, -90, 0].forEach((a, i) => add(X_NAV + i, 5, 1, [], { mod: 1, arrow: a }));
    // 숫자판: + 와 Enter 는 두 칸 높이, 0 은 두 칸 너비
    run(X_NUM, 1, [[1, ['Num', 'Lock'], { mod: 1, stack: 1 }], [1, ['/'], { mod: 1, big: 1 }], [1, ['*'], { mod: 1, big: 1 }], [1, ['-'], { mod: 1, big: 1 }]]);
    [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3']].forEach((r, j) => r.forEach((t, i) => add(X_NUM + i, 2 + j, 1, [t], { big: 1 })));
    add(X_NUM + 3, 2, 1, ['+'], { mod: 1, big: 1, h: 2 }); add(X_NUM + 3, 4, 1, ['Enter'], { mod: 1, h: 2 }); add(X_NUM, 5, 2, ['0'], { big: 1 }); add(X_NUM + 2, 5, 1, ['.'], { big: 1 });
    return keys;
  }
  const PW = 43.2, PD = 12.6, LED = { x: X0 + 20.5 * U, z: Z0 + U / 2, w: 3.9 * U, d: 1.35 }; // 글자 그림이 덮는 넓이, 불빛 창
  function legends(K, keys) {
    const pr = K.print(PW, PD, g => {
      const W = K.write, Y = z => z + PD / 2, X = x => x + PW / 2;
      g.fillStyle = CAP; g.fillRect(0, 0, PW, PD);
      for (const k of keys) {
        const x = X(k.x), z = Y(k.z), l = x - k.w / 2 + .42, r = x + k.w / 2 - .42, t = z - k.d / 2 + .49, b = z + k.d / 2 - .72, L = k.label;
        if (k.mod) { g.fillStyle = MOD; g.fillRect(x - k.w / 2, z - k.d / 2, k.w, k.d); }
        if (k.arrow !== undefined) { g.save(); g.translate(x, z - .06); g.rotate(-k.arrow * RAD); g.strokeStyle = INK; g.lineWidth = .1; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-.34, 0); g.lineTo(.34, 0); g.moveTo(.1, -.22); g.lineTo(.34, 0); g.lineTo(.1, .22); g.stroke(); g.restore(); }
        else if (k.ko) { W(g, L[0], l, t, .58, INK, 'left', 600); W(g, L[1], r, b, .58, INK, 'right', 600); if (L[2]) W(g, L[2], r, t, .4, '#a9adb5', 'right', 600); }
        else if (k.two) { W(g, L[0], l, t, .48, INK, 'left', 600); W(g, L[1], l, b, .54, INK, 'left', 600); }
        else if (k.han) { W(g, L[0], l, t + .04, .5, INK, 'left', 600); W(g, L[1], l, b, .36, '#a9adb5', 'left', 600); }
        else if (k.stack) L.forEach((s, i) => W(g, s, l, t + i * .44, .37, INK, 'left', 600));
        else if (k.big) W(g, L[0], l, t + .08, .66, INK, 'left', 600);
        else if (L[0]) W(g, L[0], l, k.w > 2 * U - .1 || k.h ? t + .06 : z - .06, L[0].length > 5 && k.w < 2 ? .31 : L[0].length > 3 && k.w < 2 ? .36 : .42, INK, 'left', 600);
      }
      // 불빛 창: 숫자판(켜짐) · 대문자 · 스크롤
      const lx = X(LED.x), lz = Y(LED.z); g.fillStyle = '#1b1c1f'; g.fillRect(lx - LED.w / 2 - .1, lz - LED.d / 2 - .1, LED.w + .2, LED.d + .2);
      ['Num', 'Caps', 'Scroll'].forEach((s, i) => { const x = lx + (i - 1) * 2.4; g.fillStyle = i ? '#4c5058' : '#7dffa6'; g.beginPath(); g.arc(x, lz - .3, .26, 0, 7); g.fill(); W(g, s, x, lz + .3, .36, '#c9ccd2', 'center', 600); });
    }, { res: 72 });
    const map = pr.material.map; pr.geometry.dispose(); pr.material.dispose(); return map;
  }
  /* 글쇠 하나: 위가 좁은 뿔대, 둥근 모서리, 손끝이 닿는 자리는 살짝 오목(스페이스는 볼록) */
  function keycap(B, k) {
    const w = k.w - .1, d = k.d - .1, uv = q => { q.uv = [(q.p[0] + PW / 2) / PW, .5 - q.p[2] / PD]; return q; }, bulge = k.space ? .035 : -.045, lean = k.space ? .22 : -.2;
    const lv = (s, f, b, r, h, out, up) => rrect(k.x, k.z + (b - f) / 2, w - s * 2, d - f - b, r, 3).map(([x, z, nx, nz]) => uv({ p: [x, h, z], n: [nx * out, up, nz * out] }));
    B.skin([lv(0, 0, 0, .16, -.3, .95, .25), lv(.13, .17, .05, .22, .36, .95, .28), lv(.17, .21, .09, .24, .435, .62, .78), lv(.25, .29, .17, .24, .46, lean, 1), lv(.46, .5, .38, .2, .46 + bulge, 0, 1)], { top: true });
  }
  P3.keyboard = function (K) {
    const { THREE } = K, group = new THREE.Group(), tilt = new THREE.Group(), keys = layout(), TILT = 4 * RAD, Y0 = 1.6, W = 44, D = 13.4;
    tilt.rotation.x = TILT; tilt.position.y = Y0; group.add(tilt);
    const mCase = std(K, CASE, .6), mSeam = std(K, DARK, .5), mBits = std(K, '#ffffff', .72, { vertexColors: true }), print = legends(K, keys), mCap = std(K, '#ffffff', .58, { map: print, emissive: '#000000', emissiveMap: print });

    /* 윗덮개: 글쇠 묶음마다 구멍이 뚫린 판. 높이 0 = 판 윗면 */
    const pad = .09, cell = (u0, r0, u1, r1) => { const zz = r => Z0 + (r ? GAP : 0) + r * U, x0 = X0 + u0 * U - pad, x1 = X0 + u1 * U + pad, z0 = zz(r0) - pad, z1 = (r1 === 1 && !r0 ? Z0 + U : zz(r1)) + pad; return [[x1, z0], [x0, z0], [x0, z1], [x1, z1]]; };
    const u = (a) => X0 + a * U, zr = r => Z0 + GAP + r * U, holes = [cell(0, 0, 1, 1), cell(2, 0, 6, 1), cell(6.5, 0, 10.5, 1), cell(11, 0, 15, 1), cell(15.25, 0, 18.25, 1), cell(0, 1, 15, 6), cell(15.25, 1, 18.25, 3), cell(18.5, 1, 22.5, 6),
      [[u(17.25) + pad, zr(4) - pad], [u(16.25) - pad, zr(4) - pad], [u(16.25) - pad, zr(5) - pad], [u(15.25) - pad, zr(5) - pad], [u(15.25) - pad, zr(6) + pad], [u(18.25) + pad, zr(6) + pad], [u(18.25) + pad, zr(5) - pad], [u(17.25) + pad, zr(5) - pad]]].map(p => outline(p, .16, 2));
    const top = buf(K), edge = rrect(0, 0, W, D, .95, 7), R = .26, arc = [0, 30, 60, 90].map(a => [R * (1 - Math.cos(a * RAD)), -R * (1 - Math.sin(a * RAD)), Math.cos(a * RAD), Math.sin(a * RAD)]);
    top.skin([ringOf(edge, .13, -.72, .3, -1), ringOf(edge, 0, -.67, 1, 0), ...arc.map(([i, h, o, n]) => ringOf(edge, i, h, o, n))]);
    for (const h of holes) top.skin([ringOf(h, -.05, 0, -.25, 1), ringOf(h, -.015, -.02, -.7, .7), ringOf(h, 0, -.07, -1, .1), ringOf(h, 0, -.5, -1, 0)]);
    const face = new THREE.Shape(ringOf(edge, R, 0).map(q => new THREE.Vector2(q.p[0], -q.p[2]))); for (const h of holes) face.holes.push(new THREE.Path(ringOf(h, -.05, 0).map(q => new THREE.Vector2(q.p[0], -q.p[2])).reverse()));
    const lid = new THREE.ShapeGeometry(face).rotateX(-Math.PI / 2);
    /* 아랫덮개: 뒤쪽이 두꺼운 쐐기. 바닥은 책상과 거의 나란하다 */
    const under = (x, z) => (.16 + .3 * (D / 2 - z) / D - Y0 + z * Math.sin(TILT)) / Math.cos(TILT), low = buf(K);
    low.skin([ringOf(edge, .5, under, .3, -1), ringOf(edge, .32, (x, z) => under(x, z) + .02, .5, -.8), ringOf(edge, .06, (x, z) => under(x, z) + .2, .95, -.3), ringOf(edge, 0, -.82, 1, 0), ringOf(edge, .13, -.78, .3, 1)], { bottom: true });
    const seam = buf(K); seam.skin([ringOf(edge, .1, -.85, 1, 0), ringOf(edge, .1, -.68, 1, 0)]);
    tilt.add(mesh(K, K.mergeGeometries([top.geo(), lid, low.geo()].map(g => { g.deleteAttribute('uv'); return g; })), mCase), mesh(K, seam.geo(), mSeam));

    /* 글쇠. 스페이스만 따로 움직인다 */
    const caps = buf(K), bar = buf(K); for (const k of keys) keycap(k.space ? bar : caps, k);
    const uvAt = (x, z) => [(x + PW / 2) / PW, .5 - z / PD];
    // F, J 의 도드라진 점자 막대
    for (const k of keys) if (k.label[0] === 'F' || k.label[0] === 'J') { const at = (o, h, a, b) => rrect(k.x, k.z + .52, .46 - o * 2, .1 - o * 2, .045 - o * .9, 2).map(([x, z, nx, nz]) => ({ p: [x, h, z], n: [nx * a, b, nz * a], uv: uvAt(k.x, k.z) })); caps.skin([at(0, .4, 1, .2), at(0, .475, .8, .6), at(.03, .5, .2, 1)], { top: true }); }
    // 불빛 창과 작은 불 세 개
    const win = rrect(LED.x, LED.z, LED.w, LED.d, .22, 4), wuv = r => r.map(q => { q.uv = uvAt(q.p[0], q.p[2]); return q; });
    caps.skin([wuv(ringOf(win, 0, -.02, 1, 0)), wuv(ringOf(win, .01, .035, .8, .5)), wuv(ringOf(win, .05, .05, .1, 1))], { top: true });
    [-1, 0, 1].forEach(i => { const cx = LED.x + i * 2.4, cz = LED.z - .3, c = (r, h, a, b) => Array.from({ length: 12 }, (_, j) => { const t = j / 12 * Math.PI * 2, x = Math.cos(t), z = -Math.sin(t); return { p: [cx + x * r, h, cz + z * r], n: [x * a, b, z * a], uv: uvAt(cx, cz) }; }); caps.skin([c(.17, .04, 1, .1), c(.155, .09, .8, .6), c(.09, .125, .3, 1)], { top: true }); });
    const space = mesh(K, bar.geo({ uv: true }), mCap); tilt.add(mesh(K, caps.geo({ uv: true }), mCap), space);

    /* 글쇠 밑판, 뒷다리, 앞 고무발, 선이 나오는 목 */
    const bits = new THREE.Group(), plate = K.box(W - .9, .06, D - .9, DARK, 0, -.42, 0, { r: .001 }).applyMatrix4(new THREE.Matrix4().makeRotationX(TILT).setPosition(0, Y0, 0)), list = [plate, boot(K, [2, 1, -6.8], [1, -.6, -2.6], .3, .22, 1.05, .5)];
    for (const s of [-1, 1]) list.push(paintBox(K, 2.4, .5, .5, RUBBER, s * 18, .27, -5.75, .1), paintBox(K, 2.3, .08, .42, '#55585f', s * 18, .04, -5.75, .03), paintBox(K, 2.6, .22, .7, RUBBER, s * 18, .11, 4.6, .06));
    bits.add(mesh(K, join(K, list), mBits)); group.add(bits.children[0]);

    return {
      group, anchors: { cable: [2, 1, -6.8] },
      press(id, k) { space.position.y = -.25 * k; },
      glow(id, on) { mCase.emissive.set(on ? CORAL : '#000000'); mCase.emissiveIntensity = .05; mCap.emissive.set(on ? CORAL : '#000000'); mCap.emissiveIntensity = .8; mSeam.emissive.set(on ? CORAL : '#000000'); mSeam.emissiveIntensity = .95; }
    };
  };

  /* ================ 마우스 ================
   * 네모판 (ax, ay ∈ -90°~90°) 을 부드러운 돔으로 휘게 해서 단추·등·옆구리를 모두 같은 곡면에서 잘라 낸다 */
  /* 몇 점을 지나는 매끈한 곡선(자연 3차 스플라인): 옆모습 높이와 반폭을 정한다 */
  function curveOf(t) {
    const n = t.length, h = [], u = [0], z = [0], l = [1], c = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) h.push(t[i + 1][0] - t[i][0]);
    for (let i = 1; i < n - 1; i++) { const a = 3 * ((t[i + 1][1] - t[i][1]) / h[i] - (t[i][1] - t[i - 1][1]) / h[i - 1]); l[i] = 2 * (t[i + 1][0] - t[i - 1][0]) - h[i - 1] * u[i - 1]; u[i] = h[i] / l[i]; z[i] = (a - h[i - 1] * z[i - 1]) / l[i]; }
    for (let i = n - 2; i > 0; i--) c[i] = z[i] - u[i] * c[i + 1];
    return x => { let i = 0; while (i < n - 2 && x > t[i + 1][0]) i++; const d = Math.min(t[n - 1][0], Math.max(t[0][0], x)) - t[i][0], b = (t[i + 1][1] - t[i][1]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3; return t[i][1] + d * (b + d * (c[i] + d * (c[i + 1] - c[i]) / (3 * h[i]))); };
  }
  const HIGH = curveOf([[-1, 2.05], [-.5, 2.92], [0, 3.42], [.32, 3.55], [.65, 3.3], [1, 2.5]]), WIDE = curveOf([[-1, 2.8], [-.55, 2.96], [-.08, 2.88], [.4, 3.18], [1, 3.1]]), YB = .95, ML = 5.5;
  const plan = (p, q) => { const rho = Math.hypot(p, q), s = Math.min(1, Math.max(0, (q + .35) / .7)), m = 3.1 + (2.35 - 3.1) * s * s * (3 - 2 * s), R = rho < 1e-6 ? 1 : rho / Math.pow(Math.pow(Math.abs(p), m) + Math.pow(Math.abs(q), m), 1 / m), zn = q * R; return [p * R * WIDE(zn), zn * ML, rho, zn]; };
  const dome = (ax, ay) => { const X = Math.sin(ax * RAD), Y = Math.sin(ay * RAD), [x, z, rho, zn] = plan(X * Math.sqrt(1 - Y * Y / 2), Y * Math.sqrt(1 - X * X / 2)), n = 2.5; return [x, YB + (HIGH(zn) - YB) * Math.pow(Math.max(0, 1 - Math.pow(rho, n)), 1 / n), z]; };
  const domeN = (ax, ay) => { const e = .4, cx = Math.max(-89, Math.min(89, ax)), cy = Math.max(-89, Math.min(89, ay)), a = dome(cx - e, cy), b = dome(cx + e, cy), c = dome(cx, cy - e), d = dome(cx, cy + e), u = b.map((v, i) => v - a[i]), v = d.map((w, i) => w - c[i]), n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; return n.map(q => q / l); };
  /* 곡면 조각. at(i, j) → [ax, ay, 띄우는 높이] */
  function patch(K, ni, nj, at, skip = () => false) { // skip: 다른 껍데기에 완전히 가려지는 칸
    const B = buf(K), id = [], smooth = []; for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const [ax, ay, o] = at(i, j), p = dome(ax, ay), n = domeN(ax, ay); if (o === LIFT) smooth.push([id.length, n]); id.push(B.v([p[0] + n[0] * o, p[1] + n[1] * o, p[2] + n[2] * o])); }
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { if (skip(i, j)) continue; const a = id[i * nj + j], b = id[i * nj + j + 1], c = id[(i + 1) * nj + j + 1], d = id[(i + 1) * nj + j]; B.tri(a, b, c).tri(a, c, d); }
    const g = B.geo(); for (const [k, n] of smooth) g.attributes.normal.setXYZ(k, ...n); return g; // 넓은 면은 곡면의 진짜 법선을 써서 줄이 비치지 않게 한다
  }
  /* 가장자리가 둥글게 말려 내려가는 눈금: [끝에서 몇 도, 높이] */
  const ROLL = [[0, -.36], [0, .0], [.55, .045], [1.5, .065]], LIFT = .07;
  const ticks = (a, b, mid) => [...ROLL.map(([d, h]) => [a + d, h]), ...mid.map(m => [m, LIFT]), ...ROLL.slice().reverse().map(([d, h]) => [b - d, h])];
  P3.mouse = function (K) {
    const { THREE } = K, group = new THREE.Group(), SPLIT = 3, FRONT = -66, SIDE = 61, WZ = -2.5, SZ = WZ - .17, SLOT = 1.16; // WZ 휠 가운데, SZ 휠 구멍 가운데(등이 앞으로 기울어 조금 앞)
    const mTop = std(K, CASE, .56), mSide = std(K, RUBBER, .8), mSeam = std(K, DARK, .5), mBits = std(K, '#ffffff', .7, { vertexColors: true }), mWheel = std(K, '#ffffff', .75, { vertexColors: true });
    const toAy = z => Math.asin(z / ML) / RAD, gapAt = ay => { const z = Math.sin(ay * RAD) * ML, k = Math.abs(z - SZ) / SLOT, half = .035 + (k < 1 ? (.47 - .035) * Math.pow(1 - Math.pow(k, 3), 1 / 3) : 0), Y = Math.sin(ay * RAD); return Math.asin(half / (WIDE(Y) * Math.sqrt(1 - Y * Y / 2))) / RAD; };
    /* 왼쪽·오른쪽 단추: 가운데 이음새와 휠 구멍을 비켜 간다 */
    const zs = [-4.85, -4.4, ...[-1.16, -1.14, -1.04, -.84, -.42, 0, .42, .84, 1.04, 1.14, 1.16].map(d => SZ + d), -.9].map(toAy), rows = ticks(FRONT, SPLIT - .6, zs.filter(a => a > FRONT + 2)), cols = [.16, .34, .52, .7, .86];
    const button = s => { // s = -1 왼쪽, 1 오른쪽
      const C = [...ROLL.map(([d, h]) => [0, d, h]), ...(s < 0 ? cols.map(t => 1 - t).reverse() : cols).map(t => [t, 0, LIFT]), ...ROLL.slice().reverse().map(([d, h]) => [1, -d, h])], n = C.length;
      return patch(K, n, rows.length, (i, j) => { const [ay, hy] = rows[j], q = gapAt(ay), lo = s < 0 ? -SIDE : q, hi = s < 0 ? -q : SIDE, [t, d, h] = C[i]; return [lo + (hi - lo) * t + d, ay, Math.min(h, hy)]; });
    };
    const left = new THREE.Group(), hinge = dome(0, SPLIT); left.position.set(0, hinge[1], hinge[2]); left.add(mesh(K, button(-1).translate(0, -hinge[1], -hinge[2]), mTop)); group.add(left);
    /* 손바닥이 닿는 등판 */
    const bx = ticks(-SIDE, SIDE, [-54, -46, -38, -30, -21, -12, -4, 4, 12, 21, 30, 38, 46, 54]), by = ticks(SPLIT, 84.5, [8, 13, 18, 23.5, 29, 35, 41, 47, 53, 59, 64.5, 70, 75, 80]);
    const palm = patch(K, bx.length, by.length, (i, j) => [bx[i][0], by[j][0], Math.min(bx[i][1], by[j][1])]);
    group.add(mesh(K, K.mergeGeometries([button(1), palm].map(g => { g.deleteAttribute('uv'); return g; })), mTop));
    /* 옆구리 고무와 앞턱. 단추 밑은 깊게 비워 틈이 진짜 틈이 되게 한다 */
    const deep = .45, half = [0, 14, 28, 40, 51, 59.5, 61.5, 67, 73, 79, 84, 87.5, 90], cx = [...half.slice(1).reverse().map(a => -a), ...half], cy = [-90, -87.5, -84, -79, -73.5, -68, -65, -57, -49, -41, -32, -22, -11, 0, 11, 22, 31, 39, 47, 54, 61, 68, 75, 80, 83, 87, 90];
    const core = patch(K, cx.length, cy.length, (i, j) => [cx[i], cy[j], Math.abs(cx[i]) < 60 && cy[j] > -66 && cy[j] < 84 ? -deep : 0], (i, j) => Math.abs(cx[i]) < 59 && Math.abs(cx[i + 1]) < 59 && cy[j] > 10 && cy[j] < 75);
    /* 아랫덮개와 이음새 */
    const rim = [...cy.slice().reverse().map(a => [90, a]), ...cx.slice(1, -1).reverse().map(a => [a, -90]), ...cy.map(a => [-90, a]), ...cx.slice(1, -1).map(a => [a, 90])].map(([a, b]) => dome(a, b));
    const ring = rim.map((p, i) => { const a = rim[(i + rim.length - 1) % rim.length], b = rim[(i + 1) % rim.length], tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz); return [p[0], p[2], -tz / l, tx / l]; });
    const low = buf(K).skin([ringOf(ring, .62, .08, .3, -1), ringOf(ring, .42, .11, .5, -.8), ringOf(ring, .13, .4, .95, -.3), ringOf(ring, .01, .8, 1, 0), ringOf(ring, .04, .86, .5, .8), ringOf(ring, .12, .87, .2, 1)], { bottom: true }).geo();
    const seam = buf(K).skin([ringOf(ring, .09, .84, 1, 0), ringOf(ring, .09, 1.02, 1, 0)]).geo();
    group.add(mesh(K, K.mergeGeometries([core, low].map(g => { g.deleteAttribute('uv'); return g; })), mSide), mesh(K, seam, mSeam));
    /* 휠: 홈이 파인 고무 바퀴. 위로 나온 만큼만 만든다 */
    const WR = 1.12, wy = dome(0, toAy(WZ))[1] + .46 - WR, wheel = buf(K), prof = [[-.34, .62, '#3c3f45'], [-.34, .9, '#3c3f45'], [-.34, .905, '#5c6068'], [-.27, WR, '#5c6068'], [.27, WR, '#5c6068'], [.34, .905, '#5c6068'], [.34, .9, '#3c3f45'], [.34, .62, '#3c3f45']], teeth = 15, arcW = 66;
    const steps = []; for (let i = 0; i < teeth; i++) for (const [f, dr] of [[.0, -.055], [.3, -.055], [.42, 0], [.88, 0]]) steps.push([-arcW + (i + f) / teeth * arcW * 2, dr]);
    const wid = steps.map(([a, dr]) => prof.map(([x, r, c]) => { const R = r > 1 ? r + dr : r, t = a * RAD; wheel.color(c); return wheel.v([x, wy + Math.cos(t) * R, WZ + Math.sin(t) * R]); }));
    for (let i = 0; i < wid.length - 1; i++) for (let j = 0; j < prof.length - 1; j++) { const a = wid[i][j], b = wid[i + 1][j], c = wid[i + 1][j + 1], d = wid[i][j + 1]; wheel.tri(a, b, c).tri(a, c, d); }
    group.add(mesh(K, wheel.geo({ color: true }), mWheel));
    const bits = [boot(K, [0, 1, -5.6], [.5, -.55, -3], .27, .2, .95, .5), paintBox(K, 2.6, .1, .7, '#2f3136', 0, .05, -3.7, .001), paintBox(K, 2.6, .1, .8, '#2f3136', 0, .05, 3.1, .001)];
    group.add(mesh(K, join(K, bits), mBits));
    return {
      group, anchors: { cable: [0, 1, -5.6] },
      press(id, k) { left.rotation.x = -.034 * k; },
      glow(id, on) { mTop.emissive.set(on ? CORAL : '#000000'); mTop.emissiveIntensity = .05; mWheel.emissive.set(on ? CORAL : '#000000'); mWheel.emissiveIntensity = .42; mSeam.emissive.set(on ? CORAL : '#000000'); mSeam.emissiveIntensity = .95; }
    };
  };

  /* ================ 이어폰 ================
   * 귀에 꽂는 두 알, 둘로 갈라지는 자리, 가지런히 감아 둔 줄 */
  const WHITE = '#e9e9ec', TIP = '#a4aab4';
  /* 줄이 서로 겹치는 자리에서는 나중 줄이 앞 줄 위로 올라탄다 */
  function drape(path, r) {
    const n = path.length, y = [], len = []; path.forEach((p, i) => len.push(i ? len[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0));
    for (let i = 0; i < n; i++) { let top = r; const R = r * 2 + .015; for (let j = 0; j < i; j++) { const d = Math.hypot(path[i][0] - path[j][0], path[i][1] - path[j][1]); if (len[i] - len[j] > 1.2 && d < R) top = Math.max(top, y[j] + Math.sqrt(R * R - d * d)); } y.push(top); }
    const w = 5, h = y.map((_, i) => { let m = 0; for (let k = -w; k <= w; k++) m = Math.max(m, (y[Math.min(n - 1, Math.max(0, i + k))] - r) * (1 - (k / (w + 1)) ** 2)); return m + r; }); // 넘어가는 앞뒤를 완만하게
    return path.map((p, i) => [p[0], h[i], p[1]]);
  }
  P3.headset = function (K) {
    const { THREE } = K, group = new THREE.Group(), AY = .15, V3 = THREE.Vector3, body = [], soft = [];
    const flat = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, 0, z))).getSpacedPoints(n).map(p => [p.x, p.z]);
    /* 감아 둔 굵은 줄: 바깥 선이 이어지는 자리에서 들어와 두 바퀴 남짓 돌고 갈림목으로 나간다 */
    const loop = [[-.056, -4.15], [0, -4], [.34, -3.2]]; const turns = [[-40, 2.55, -.15, -.35], [140, 2.5, -.2, -.3], [320, 2.2, -.1, -.45], [500, 2.3, .12, -.4], [680, 2.55, -.05, -.2], [770, 2.5, 0, -.1]];
    for (let a = -40; a <= 770; a += 30) { let i = 0; while (i < turns.length - 2 && a > turns[i + 1][0]) i++; const k = (a - turns[i][0]) / (turns[i + 1][0] - turns[i][0]), f = j => turns[i][j] + (turns[i + 1][j] - turns[i][j]) * k; loop.push([f(2) + Math.cos(a * RAD) * f(1), f(3) + Math.sin(a * RAD) * f(1)]); }
    loop.push([.95, 2.9], [.9, 3.5]);
    const main = drape(flat(loop, 230), AY), B = buf(K).color(WHITE); sweep(K, B, main, AY, 190, 8); body.push(B.geo({ color: true }));
    /* 이어폰 알. 앞(+축)으로 갈수록 가늘어지고 끝에 말랑한 귀마개가 있다 */
    const S = 1.3, bud = (at, axis, stem) => {
      const z = new V3(...axis).normalize(), x = new V3(...stem).addScaledVector(z, -new V3(...stem).dot(z)).normalize(), y = new V3().crossVectors(z, x), M = new THREE.Matrix4().makeBasis(x, y, z).scale(new V3(S, S, S)).setPosition(...at);
      const ringed = (rows, seg) => { const b = buf(K); const rings = rows.map(([r, h, c]) => ({ r, h, c: c || WHITE })); const ids = rings.map(q => { b.color(q.c); return Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return b.v([Math.cos(a) * q.r, Math.sin(a) * q.r, q.h]); }); }); for (let k = 0; k < ids.length - 1; k++) for (let j = 0; j < seg; j++) { const n = (j + 1) % seg; b.tri(ids[k][j], ids[k][n], ids[k + 1][n]).tri(ids[k][j], ids[k + 1][n], ids[k + 1][j]); } return b.geo({ color: true }).applyMatrix4(M); };
      const SIL = '#a7adb8', GR = '#6d727c';
      body.push(ringed([[.001, -.92, SIL], [.4, -.92, SIL], [.5, -.89, SIL], [.55, -.82, SIL], [.55, -.8, GR], [.55, -.77, WHITE], [.63, -.76], [.675, -.69], [.69, -.55], [.685, -.3], [.655, -.08], [.64, -.07, GR], [.632, -.03, GR], [.638, -.02], [.55, .22], [.45, .36], [.41, .42], [.41, .5], [.33, .52, GR], [.33, .75, GR]], 32));
      soft.push(ringed([[.34, .64, TIP], [.56, .57, TIP], [.68, .58, TIP], [.72, .66, TIP], [.715, .82, TIP], [.66, 1.08, TIP], [.56, 1.3, TIP], [.42, 1.45, TIP], [.32, 1.49, TIP], [.245, 1.47, TIP], [.22, 1.39, TIP], [.21, 1.25, '#2b2d33'], [.001, 1.23, '#2b2d33']], 32));
      // 줄이 나오는 목
      const b = buf(K).color(WHITE), P = q => new V3(...q).applyMatrix4(M).toArray(); sweep(K, b, [P([.45, 0, -.35]), P([.85, 0, -.35]), P([1.4, -.05, -.35])], k => [.23, .23, .22, .16, .15][Math.min(4, Math.floor(k * 5))] * S, [0, .3, .5, .75, .97, 1], 12); body.push(b.geo({ color: true, smooth: true }));
      return { end: P([1.3, -.04, -.35]), next: P([1.8, -.1, -.35]).map((v, i) => i === 1 ? Math.max(.17, v) : v) };
    };
    const L = bud([-3.85, .93, 3.8], [-.66, .03, .75], [.75, -.22, .66]), Rr = bud([4.3, .93, 3.4], [.62, .03, .78], [-.78, -.22, .62]);
    /* 갈림목에서 두 알까지의 가는 줄 */
    const thin = (pts, seg) => { const b = buf(K).color(WHITE), lie = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))).getSpacedPoints(24).map(p => { const q = p.y - .1; return [p.x, .1 + (q + Math.sqrt(q * q + .004)) / 2, p.z]; }); sweep(K, b, lie, .1, seg, 7); body.push(b.geo({ color: true })); }; // 책상 밑으로 파고들지 않게 눕힌다
    thin([[.82, .16, 3.7], [.72, .13, 4.3], [.15, .1, 4.95], [-.6, .1, 5.2], L.next, L.end], 34);
    thin([[.98, .16, 3.7], [1.0, .13, 4.22], [1.2, .1, 4.68], [1.66, .11, 4.82], Rr.next, Rr.end], 28);
    { const b = buf(K); b.color('#d4d7dc'); sweep(K, b, [[.93, .22, 3.05], [.9, .22, 3.4], [.89, .22, 3.95]], (k, i) => [.15, .2, .22, .22, .2, .15][i], [0, .05, .14, .86, .95, 1], 12); body.push(b.geo({ color: true, smooth: true })); }
    const mBody = std(K, '#ffffff', .36, { vertexColors: true }), mSoft = std(K, '#ffffff', .62, { vertexColors: true });
    group.add(mesh(K, join(K, body), mBody), mesh(K, join(K, soft), mSoft));
    return { group, anchors: { cable: [0, AY, -4] } };
  };
})();
