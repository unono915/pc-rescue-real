/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 모니터: 24인치 사무용. 앞은 얇은 테두리와 단추 줄, 뒤는 불룩한 전자부 + 아래로 열린 단자 칸, 높이가 조절되는 받침대.
 * 원점 = 받침 바닥 한가운데, +z 가 화면 쪽. 화면 판 52 × 32.93 은 (0, 31, 1.56). */
(function () {
  const P3 = window.P3 = window.P3 || {};

  /* ---------- 둥근 껍데기 만들기 ----------
   * 윤곽 c = [[x, y, 모서리 반지름], ...] (반시계), 옆모습 prof = [[안으로 들어간 정도, z, 둥글림], ...]. grow: 안으로 들어갈수록 모서리를 더 둥글린다 */
  function ring(c, inset, seg, grow = 0) {
    const p = [], n = [], N = c.length;
    c.forEach((v, i) => {
      const a = c[(i + N - 1) % N], b = c[(i + 1) % N], la = Math.hypot(v[0] - a[0], v[1] - a[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
      const n1 = [(v[1] - a[1]) / la, -(v[0] - a[0]) / la], n2 = [(b[1] - v[1]) / lb, -(b[0] - v[0]) / lb], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
      const a1 = Math.atan2(n1[1], n1[0]); let da = Math.atan2(n2[1], n2[0]) - a1; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      const s = da >= 0 ? 1 : -1, r = Math.max(.004, (v[2] || 0) - s * inset, inset * grow), cx = v[0] - m[0] * (inset + s * r), cy = v[1] - m[1] * (inset + s * r), q = v[2] ? seg : 1;
      for (let j = 0; j <= q; j++) { const t = a1 + da * j / q, x = Math.cos(t), y = Math.sin(t); p.push([cx + x * s * r, cy + y * s * r]); n.push([x, y]); }
    });
    return { p, n };
  }
  function soft(v, k = 4) {
    const o = [];
    v.forEach((p, i) => {
      const a = v[i - 1], b = v[i + 1]; if (!a || !b || !p[2]) return o.push([p[0], p[1]]);
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(p[2], la * .49, lb * .49), A = [0, 1].map(j => p[j] + (a[j] - p[j]) / la * r), B = [0, 1].map(j => p[j] + (b[j] - p[j]) / lb * r);
      for (let j = 0; j <= k; j++) { const t = j / k, u = 1 - t; o.push([0, 1].map(e => u * u * A[e] + 2 * u * t * p[e] + t * t * B[e])); }
    });
    return o;
  }
  const maker = (THREE) => {
    const geo = (P, N) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; };
    // 평평한 면(구멍 뚫림). 바깥선과 구멍은 점 목록, s = 보는 방향(+1: 앞, -1: 뒤)
    function face(P, N, outer, holes, z, s) {
      const v = l => l.map(q => new THREE.Vector2(q[0], q[1])), all = [outer, ...holes].flat();
      for (const t of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
        const [a, b, c] = t.map(i => all[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        for (const q of up * s > 0 ? [a, b, c] : [a, c, b]) { P.push(q[0], q[1], z); N.push(0, 0, s); }
      }
    }
    /* hole: 안쪽 벽(구멍의 벽)으로 만든다. cap0 / cap1: 처음·끝을 막는다. holes: 끝면과 첫면에 뚫을 구멍의 점 목록 */
    function skin(c, prof, { seg = 4, grow = 0, hole = false, cap0 = false, cap1 = false, holes = [], soften = 4 } = {}) {
      const P = [], N = [], pr = soft(prof, soften), dir = Math.sign(pr[pr.length - 1][1] - pr[0][1]) * (hole ? -1 : 1), R = pr.map(q => ring(c, q[0], seg, grow)), L = R[0].p.length;
      const S = pr.slice(1).map((q, j) => { const di = q[0] - pr[j][0], dz = q[1] - pr[j][1], l = Math.hypot(di, dz) || 1e-6; return [dz * dir / l, di * dir / l, l]; });
      const nor = (j, own, other) => { const o = S[own], q = S[other]; if (!q || o[0] * q[0] + o[1] * q[1] < .8) return o; const x = o[0] * o[2] + q[0] * q[2], y = o[1] * o[2] + q[1] * q[2], l = Math.hypot(x, y); return [x / l, y / l]; };
      const put = (vs) => {                                                        // 삼각형 하나. 법선과 같은 쪽을 보게 감는다
        const [a, b, d] = vs.map(q => q[0]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (Math.hypot(...g) < 1e-7) return; const m = vs[0][1], e = vs[1][1], f = vs[2][1], ok = g[0] * (m[0] + e[0] + f[0]) + g[1] * (m[1] + e[1] + f[1]) + g[2] * (m[2] + e[2] + f[2]) > 0;
        for (const q of ok ? vs : [vs[0], vs[2], vs[1]]) { P.push(...q[0]); N.push(...q[1]); }
      };
      for (let j = 0; j < S.length; j++) {
        const n0 = nor(j, j, j - 1), n1 = nor(j + 1, j, j + 1), at = (k, i, m) => [[...R[k].p[i], pr[k][1]], [R[k].n[i][0] * m[0], R[k].n[i][1] * m[0], m[1]]];
        for (let i = 0; i < L; i++) { const h = (i + 1) % L, a = at(j, i, n0), b = at(j, h, n0), d = at(j + 1, h, n1), e = at(j + 1, i, n1); put([a, b, d]); put([a, d, e]); }
      }
      if (cap0) face(P, N, R[0].p, holes, pr[0][1], -dir); if (cap1) face(P, N, R[R.length - 1].p, holes, pr[pr.length - 1][1], dir);
      return geo(P, N);
    }
    const flat = (outer, holes, z, s) => { const P = [], N = []; face(P, N, outer, holes, z, s); return geo(P, N); };
    return { skin, flat, geo };
  };
  const rect = (x0, y0, x1, y1, r = 0, r2 = r) => [[x0, y0, r], [x1, y0, r], [x1, y1, r2], [x0, y1, r2]];
  const disc = (x, y, r) => rect(x - r, y - r, x + r, y + r, r);

  P3.monitor = function (K) {
    const { THREE } = K, { skin, flat, geo } = maker(THREE), g = new THREE.Group(), HP = Math.PI / 2;
    const std = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
    const front = std('#2d2e34', .6), shell = std('#3b3c42', .64), stand = std('#3a3b41', .6, .08), dark = std('#121316', .85), steel = std('#b4b8bf', .46, .55);
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
    const lying = (c, prof, mat, o) => add(skin(c, prof, o), mat, 0, 0, 0, -HP);     // 바닥에 누운 판: 윤곽의 y → -z, 옆모습의 z → 높이

    /* ---------- 앞: 테두리 + 단추 줄 ---------- */
    const X = 26.9, B = 10.85, T = 48.37, FRONT = 1.74, SEAM = 13.6, OUT = rect(-X, B, X, T, .95), RIM = [[.14, .98], [0, .98], [0, FRONT, .24], [.3, FRONT]];
    const IN = { c: [18.1, 12.36], w: 4.8, h: 1.9 }, PW = { c: [23.75, 12.36], r: 1.1 }, LED = [21.7, 12.36];
    const btnIn = rect(IN.c[0] - IN.w / 2, IN.c[1] - IN.h / 2, IN.c[0] + IN.w / 2, IN.c[1] + IN.h / 2, .32), btnPw = disc(...PW.c, PW.r), ledHole = disc(...LED, .27);
    const open = rect(-26.16, 14.375, 26.16, 47.625, .12);                          // 화면 구멍: 켜지는 면보다 .16 넓다(검은 테가 보인다)
    add(skin(OUT, RIM, { seg: 8 }), front);
    add(flat(ring(rect(-X + .3, SEAM + .04, X - .3, T - .3, 0, .65), 0, 8).p, [ring(open, -.07, 3).p], FRONT, 1), front);
    add(skin(open, [[-.07, FRONT], [0, FRONT, .06], [0, 1.5]], { seg: 3, hole: true, soften: 2 }), front);
    const gaps = [[btnIn, 5, .07], [btnPw, 7, .07], [ledHole, 7, .025]];
    add(flat(ring(rect(-X + .3, B + .3, X - .3, SEAM - .04, .65, 0), 0, 8).p, gaps.map(([c, s, w]) => ring(c, -w, s).p), FRONT, 1), front);
    for (const [c, s, w] of gaps) add(skin(c, [[-w, FRONT], [-w, 1.5]], { seg: s, hole: true }), front);
    add(flat(ring(OUT, .3, 8).p, [], 1.535, 1), dark);                              // 틈새와 화면 둘레의 검은 바탕
    for (const s of [-1, 1]) {                                                       // 단추 줄 이음새가 옆면까지 돌아간다
      const e = [...soft(RIM).slice(1), [.34, FRONT]].map(([i, z]) => [s * (X - i), z]), P = [], N = [];
      e.slice(1).forEach((b, k) => { const a = e[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s], v = (q, y) => [q[0] + n[0] * .006, y, q[1] + n[1] * .006], c = [v(a, SEAM - .04), v(b, SEAM - .04), v(b, SEAM + .04), v(a, SEAM + .04)]; for (const i of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { P.push(...c[i]); N.push(n[0], 0, n[1]); } });
      add(geo(P, N), dark); add(new THREE.BoxGeometry(.12, .3, .16), dark, s * (X - .22), SEAM, 1.58);
    }

    /* ---------- 뒤: 가장자리는 얇고 가운데 아래가 불룩하다 ---------- */
    add(skin(OUT, [[.12, .88], [.12, 1]], { seg: 8 }), dark);                       // 앞판과 뒤판이 만나는 이음새
    add(skin(OUT, [[.14, .9], [0, .9], [0, -.2, .5], [5.4, -1.2, 1.2], [6.6, -1.2]], { seg: 8, grow: .62, cap1: true }), shell);
    const bulge = [[-17.4, 14, 2.45], [-12.4, 14, 2.45], [-12.4, 18.9, .5], [12.4, 18.9, .5], [12.4, 14, 2.45], [17.4, 14, 2.45], [17.4, 41.6, 3.2], [-17.4, 41.6, 3.2]];
    const slots = Array.from({ length: 31 }, (_, i) => { const x = (i - 15) * .84; return rect(x - .19, 36.7, x + .19, 39, .19); });
    add(skin(bulge, [[0, -1.1], [1.15, -4.4, .55], [2, -4.5]], { seg: 6, cap1: true, holes: slots.map(s => ring(s, 0, 2).p) }), shell);
    for (const s of slots) add(skin(s, [[0, -4.5], [0, -4.2]], { seg: 2, hole: true }), shell);
    add(flat(ring(rect(-13.6, 36.2, 13.6, 39.5), 0, 1).p, [], -4.2, -1), dark);

    add(flat(ring(rect(13.6, 23, 14.3, 24.6, .14), 0, 2).p, [], -4.506, -1), dark);      // 도난 방지 자물쇠 구멍

    /* ---------- 단자 칸: 구멍은 바닥을 본다 ---------- */
    add(new THREE.BoxGeometry(26.4, 1.2, 2.9), shell, 0, 19.75, -2.62);
    add(new THREE.BoxGeometry(21, .2, 2.5), steel, 0, 19.1, -2.62);
    const port = (c, x, mat, t, down) => {                                           // 아래로 살짝 나온 단자 테 + 어두운 속
      const o = c.map(p => [p[0] + x, p[1] + 2.6, .1]);
      lying(o, [[-t, 19], [-t, 19 - down], [0, 19 - down]], mat, { seg: 1 }); add(skin(o, [[0, 19 - down], [0, 19]], { seg: 1, hole: true }), dark, 0, 0, 0, -HP);
      add(flat(ring(o, 0, 1).p, [], 18.99, -1), dark, 0, 0, 0, -HP);
    };
    const shapeOf = k => { const s = P3.CONN[k].shell.map(([x, y]) => [x + Math.sign(x) * .07, y + Math.sign(y) * .07]), area = s.reduce((a, p, i) => { const q = s[(i + 1) % s.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); return area > 0 ? s : s.reverse(); };
    port(shapeOf('hdmi'), 5, steel, .1, .3); port(shapeOf('dp'), 8, steel, .1, .3); port(shapeOf('pc-power').map(([x, y]) => [x * .92, y * .92]), -7, dark, .28, .35);
    for (const x of [-3.2, 1.4]) add(new THREE.CylinderGeometry(.3, .3, .14, 12), steel, x, 18.95, -2.6);

    /* ---------- 받침대: 네모 고정판(나사 4개) → 목 → 2단 기둥 → 바닥판 ---------- */
    const VY = 29.6;
    add(skin(rect(-6, VY - 6, 6, VY + 6, .9), [[0, -4.45], [0, -4.92, .14], [.2, -4.92]], { cap1: true }), stand);
    for (const x of [-5, 5]) for (const y of [-5, 5]) {
      add(new THREE.CylinderGeometry(.34, .46, .24, 18), steel, x, VY + y, -5.02, -HP);
      for (const a of [0, HP]) { const m = add(new THREE.BoxGeometry(.46, .11, .02), dark, x, VY + y, -5.14); m.rotation.z = a + .5; }
    }
    add(skin(rect(-3.3, VY - 2.6, 3.3, VY + 2.6, .8), [[0, -4.9], [0, -6.9, .3], [.4, -6.9]], { cap1: true }), stand);
    const pole = add(new THREE.CylinderGeometry(1.5, 1.5, 7.4, 28), stand, 0, VY, -6.1); pole.rotation.z = HP;             // 화면을 기울이는 축
    for (const s of [-1, 1]) { const m = add(new THREE.CylinderGeometry(.62, .62, .06, 20), dark, s * 3.72, VY, -6.1); m.rotation.z = HP; }
    const Z0 = -6.35, Z1 = -8.75, bar = (c, a, b, mat, holes = []) => add(skin(c, [[.35, a], [0, a, .28], [0, b, .28], [.35, b]], { seg: 5, cap0: true, cap1: true, holes: holes.map(h => ring(h, -.12, 5).p) }), mat);
    bar([[-2.5, 15, 0], [2.5, 15, 0], [2.5, 35.4, 1.1], [-2.5, 35.4, 1.1]], Z0 - .25, Z1 + .25, steel);                    // 속기둥: 오르내린다
    const eye = rect(-1.6, 5.1, 1.6, 8.7, 1.5), sleeve = [[-3.7, 1, 0], [3.7, 1, 0], [3.15, 22, .5], [-3.15, 22, .5]];    // 겉기둥과 선 정리 구멍
    bar(sleeve, Z0, Z1, stand, [eye]);
    add(skin(eye, [[-.12, Z0], [0, Z0, .1], [0, Z1, .1], [-.12, Z1]], { seg: 5, hole: true, soften: 2 }), dark);
    lying(rect(-4.9, 5.2, 4.9, 9.4, 1.2), [[0, .9], [0, 1.45, .3], [.6, 1.45]], stand, { cap1: true });                    // 기둥 발
    const plate = rect(-13, -10, 13, 10, 2);
    lying(plate, [[.22, 0], [.22, .3]], dark);                                                                               // 미끄럼을 막는 고무 테
    lying(plate, [[.16, .22], [0, .26, .05], [0, .98, .34], [.6, 1.02]], stand, { seg: 7, cap1: true });

    const out = K.weld(g);

    /* ---------- 뒤에 찍힌 글자: 단자 이름과 정격 표 ---------- */
    const label = K.print(29, 18, (c, w, h) => {
      const at = (x, y) => [w / 2 - x, h - (y - 21)];                                // 뒤에서 보면 x 가 뒤집힌다
      for (const [t, x] of [['전원', -7], ['HDMI', 5], ['DP', 8]]) { const [a, b] = at(x, 22.35); K.write(c, t, a, b, .92, '#e6e7ea', 'center', 700); c.fillStyle = '#e6e7ea'; c.beginPath(); c.moveTo(a - .28, b + .66); c.lineTo(a + .28, b + .66); c.lineTo(a, b + 1.0); c.fill(); }
      const [sx, sy] = at(14.2, 33.4); c.fillStyle = '#dfe1e4'; c.beginPath(); c.roundRect(sx, sy, 7, 4.6, .2); c.fill();
      K.write(c, 'LCD 모니터', sx + .4, sy + .75, .62, '#33343a', 'left', 800); K.write(c, '정격 100-240V~ 50/60Hz', sx + .4, sy + 1.6, .42, '#33343a', 'left', 600); K.write(c, '소비 전력 24W', sx + .4, sy + 2.25, .42, '#33343a', 'left', 600);
      const r = K.rng(4); c.fillStyle = '#33343a'; for (let x = 0; x < 5.6;) { const b = .05 + r() * .1; c.fillRect(sx + .4 + x, sy + 2.9, b, 1.2); x += b + .05 + r() * .1; }
    }, { res: 64 });
    label.position.set(0, 30, -4.51); label.rotation.y = Math.PI; out.add(label);

    /* ---------- 단추: 글자까지 한 덩어리로 눌린다 ---------- */
    const button = (c, seg, w, h, [x, y], draw) => {
      const cv = document.createElement('canvas'), R = 96; cv.width = Math.round(w * R); cv.height = Math.round(h * R); const q = cv.getContext('2d'); q.scale(R, R); q.fillStyle = '#4d4f57'; q.fillRect(0, 0, w, h); draw(q, w, h);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const geo = skin(c, [[0, 1.45], [0, 1.9, .14], [.16, 1.9]], { seg, cap1: true }), P = geo.attributes.position, uv = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i++) { uv[i * 2] = (P.getX(i) - x) / w + .5; uv[i * 2 + 1] = (P.getY(i) - y) / h + .5; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, std('#ffffff', .5, 0, { map: t, emissive: '#ff7a6b', emissiveIntensity: 0 })); m.castShadow = m.receiveShadow = true; out.add(m); return m;
    };
    const buttons = {
      monInput: button(btnIn, 5, IN.w, IN.h, IN.c, (c, w, h) => K.write(c, '입력', w / 2, h / 2, 1.5, '#ffffff', 'center', 700)),
      monPower: button(btnPw, 7, PW.r * 2, PW.r * 2, PW.c, (c, w) => { c.strokeStyle = '#ffffff'; c.lineWidth = .2; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, w / 2 + .04, .56, -HP + .62, -HP - .62 + Math.PI * 2); c.moveTo(w / 2, w / 2 - .68); c.lineTo(w / 2, w / 2 - .02); c.stroke(); })
    };

    /* ---------- 불빛 ---------- */
    const lens = new THREE.Mesh(skin(ledHole, [[0, 1.45], [0, 1.8, .1], [.12, 1.8]], { seg: 7, cap1: true }), std('#22282c', .25, 0, { emissive: '#1fe88a', emissiveIntensity: 0 })); lens.castShadow = lens.receiveShadow = true; out.add(lens);
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hq = hc.getContext('2d'), hg = hq.createRadialGradient(32, 32, 2, 32, 32, 32); hg.addColorStop(0, 'rgba(77,255,176,.3)'); hg.addColorStop(.26, 'rgba(77,255,176,.42)'); hg.addColorStop(.5, 'rgba(77,255,176,.13)'); hg.addColorStop(1, 'rgba(77,255,176,0)'); hq.fillStyle = hg; hq.fillRect(0, 0, 64, 64);
    const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: ht, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(...LED, 1.83); halo.visible = false; out.add(halo);
    label.raycast = halo.raycast = () => {};

    /* ---------- 화면: 장면이 재질을 바꿔 끼운다 ---------- */
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(52, 32.93), std('#08090c', .2)); screen.position.set(0, 31, 1.56); out.add(screen);

    /* ---------- 단자에 꽂힌 플러그 몸통: set 으로 켤 때만 보인다 ---------- */
    const plugs = {}, body = (id, x, w, d) => { const m = new THREE.Mesh(K.mergeGeometries([skin(rect(x - w / 2, 2.68 - d / 2, x + w / 2, 2.68 + d / 2, .28), [[0, 18.95], [0, 16.9, .2], [.25, 16.6]], { seg: 3, cap1: true }), skin(disc(x, 2.78, .5), [[0, 16.7], [.06, 15.6, .1], [.2, 15.6]], { seg: 3, cap1: true })]).rotateX(-HP), front); m.castShadow = m.receiveShadow = true; m.visible = false; plugs[id] = m; out.add(m); };
    body('hdmi', 5, 2.3, 1.1); body('dp', 8, 2.5, 1.15); body('monpower', -7, 2.7, 1.9);

    return {
      group: out, screen,
      hot: { monPower: { p: [23.75, 12.36, 1.9], n: [0, 0, 1], r: 18 }, monInput: { p: [18.1, 12.36, 1.9], n: [0, 0, 1], r: 17 } },
      anchors: { hdmi: [5, 19, -2.6], dp: [8, 19, -2.6], monpower: [-7, 19, -2.6] },
      led(v) { lens.material.emissiveIntensity = v ? 1.05 : 0; halo.visible = !!v; },
      press(id, k) { if (buttons[id]) buttons[id].position.z = -k * .14; },
      glow(id, v) { if (buttons[id]) buttons[id].material.emissiveIntensity = v ? .34 : 0; },
      set(s) { for (const id in s) if (plugs[id]) plugs[id].visible = !!s[id]; }
    };
  };
})();
