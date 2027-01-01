/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 멀티탭·플러그·벗겨진 선
 * 플러그 좌표: +z = 꽂는 방향, +y = 위, 원점 = 몸통 앞면. 치수는 P3.CONN(conn.js)에서 가져온다. */
(function () {
  'use strict';
  const P3 = window.P3 = window.P3 || {};
  const TAU = Math.PI * 2, HP = Math.PI / 2;

  /* ---------- 단면(닫힌 점 고리, 시계 반대 방향) ---------- */
  const ccw = (p) => { let a = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; a += q[0] * n[1] - n[0] * q[1]; }); return a < 0 ? [...p].reverse() : p; };
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  // 변마다 안쪽으로 d 만큼 들인 다각형 (음수면 키움)
  const inset = (p, d) => p.map((q, i) => {
    const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = Math.hypot(q[0] - a[0], q[1] - a[1]), v = Math.hypot(b[0] - q[0], b[1] - q[1]);
    const e = [(q[0] - a[0]) / u, (q[1] - a[1]) / u], f = [(b[0] - q[0]) / v, (b[1] - q[1]) / v], c = e[0] * f[1] - e[1] * f[0]; if (Math.abs(c) < 1e-6) return [q[0] - e[1] * d, q[1] + e[0] * d];
    const k = d * (1 - (e[0] * f[0] + e[1] * f[1])) / c; return [q[0] - e[1] * d - e[0] * k, q[1] + e[0] * d - e[1] * k];
  });
  // 모서리를 둥글린 고리. d 만큼 들이고 r 로 둥글리고 모서리마다 n 칸
  const ring = (poly, d = 0, r = .15, n = 4) => {
    const p = inset(ccw(poly), d), m = p.length, out = [];
    p.forEach((q, i) => {
      const a = p[(i + m - 1) % m], b = p[(i + 1) % m], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.min(Math.max(r - d * .5, .02), la * .48, lb * .48);
      const A = [q[0] + (a[0] - q[0]) / la * k, q[1] + (a[1] - q[1]) / la * k], B = [q[0] + (b[0] - q[0]) / lb * k, q[1] + (b[1] - q[1]) / lb * k];
      for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t, w = u * u + t * t + 1.414 * u * t; out.push([0, 1].map(x => (u * u * A[x] + 1.414 * u * t * q[x] + t * t * B[x]) / w)); }
    });
    return out;
  };
  const circ = (r, n = 16) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r]);

  function kit(K) {
    if (kit.c && kit.c.K === K) return kit.c;
    const { THREE } = K, C = new THREE.Color();
    const tone = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + ((k < 0 ? 0 : 255) - v) * Math.abs(k)).toString(16).padStart(2, '0'); }).join('');
    // 점과 색 → 도형. 면 사이 각이 deg 보다 작으면 부드럽게 잇고, 크면 모서리로 남긴다
    function finish(pos, col, deg = 38) {
      const P = [], N = [], Q = [], F = [], at = new Map(), lim = Math.cos(deg * Math.PI / 180);
      for (let i = 0; i < pos.length; i += 9) {
        const a = pos.slice(i, i + 9), ux = a[3] - a[0], uy = a[4] - a[1], uz = a[5] - a[2], vx = a[6] - a[0], vy = a[7] - a[1], vz = a[8] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
        if (l < 1e-7) continue; const f = F.length; F.push([x / l, y / l, z / l, l]);
        for (let j = 0; j < 3; j++) { P.push(a[j * 3], a[j * 3 + 1], a[j * 3 + 2]); Q.push(col[i + j * 3], col[i + j * 3 + 1], col[i + j * 3 + 2]); const k = a.slice(j * 3, j * 3 + 3).map(v => Math.round(v * 2e3)).join(); at.has(k) ? at.get(k).push(f) : at.set(k, [f]); }
      }
      for (let i = 0; i < P.length; i += 3) {
        const f = F[i / 9 | 0], k = [P[i], P[i + 1], P[i + 2]].map(v => Math.round(v * 2e3)).join(); let x = 0, y = 0, z = 0;
        for (const j of at.get(k)) { const g = F[j]; if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > lim) { x += g[0] * g[3]; y += g[1] * g[3]; z += g[2] * g[3]; } }
        const l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); return g;
    }
    /* 단면을 z 를 따라 이어 붙인 몸. S = [[z, 고리, 색?], ...]. z 가 커지는 쪽으로 가면 겉면, 되돌아오면 안쪽 벽이 된다 */
    function loft(S, color, { a = true, b = true, deg } = {}) {
      const pos = [], col = [], rgb = (c) => { C.set(c); return [C.r, C.g, C.b]; }, put = (p, z, c) => { pos.push(p[0], p[1], z + (p[2] || 0)); col.push(...c); };
      const mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], n = S[0][1].length;
      for (let i = 0; i < S.length - 1; i++) {
        const [z0, A, c0] = S[i], [z1, B, c1] = S[i + 1], p = rgb(c0 || color), q = rgb(c1 || color);
        for (let j = 0; j < n; j++) { const k = (j + 1) % n; put(A[j], z0, p); put(A[k], z0, p); put(B[k], z1, q); put(A[j], z0, p); put(B[k], z1, q); put(B[j], z1, q); }
      }
      if (a) { const [z, A, c] = S[0], m = mid(A), p = rgb(c || color); for (let j = 0; j < n; j++) { put(m, z, p); put(A[(j + 1) % n], z, p); put(A[j], z, p); } }
      if (b) { const [z, A, c] = S[S.length - 1], m = mid(A), p = rgb(c || color); for (let j = 0; j < n; j++) { put(m, z, p); put(A[j], z, p); put(A[(j + 1) % n], z, p); } }
      return finish(pos, col, deg);
    }
    // 구멍 뚫린 평평한 앞면 (z 를 본다)
    const face = (outer, holes, z, color) => { const s = new THREE.Shape(outer.map(p => new THREE.Vector2(...p))); holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))))); return K.paint(new THREE.ShapeGeometry(s, 1).translate(0, 0, z), color); };
    // 손잡이 돌기: x 로 길고 +y 로 솟은, 윗면이 좁은 막대
    const ridge = (len, w, h, color) => { const g = new THREE.BoxGeometry(len, h, w).translate(0, h / 2, 0).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * .5) { p.setX(i, p.getX(i) * (1 - h / len)); p.setZ(i, p.getZ(i) * .5); } g.computeVertexNormals(); return K.paint(g, color); };
    const sides = (n, z0, step, x, len, color, w = .13, h = .06) => { const o = []; for (let i = 0; i < n; i++) for (const s of [1, -1]) o.push(ridge(len, w, h, color).rotateZ(-s * HP).translate(s * (x - .01), 0, z0 - i * step)); return o; };
    // 면에 붙은 얇은 색 조각 (위를 봄, dir -1 이면 아래를 봄)
    const chip = (w, d, x, y, z, color, dir = 1) => K.paint(new THREE.PlaneGeometry(w, d).rotateX(-HP * dir).translate(x, y, z), color);
    // 옆모습 점 [[z, y], ...]을 따라 휜 얇은 판, 폭은 x
    const strap = (pts, width, t, color) => { const L = pts.map(p => p.slice(0, 2)), nrm = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; }), pos = [], col = []; C.set(color); const q = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); col.push(C.r, C.g, C.b); } }, V = (i, s, u) => [s * (pts[i][2] ?? width) / 2, L[i][1] + nrm[i][1] * u, L[i][0] + nrm[i][0] * u];
      const flip = L[L.length - 1][0] < L[0][0]; for (let i = 0; i < L.length - 1; i++) { const F = [[V(i, -1, 1), V(i + 1, -1, 1), V(i + 1, 1, 1), V(i, 1, 1)], [V(i, 1, -1), V(i + 1, 1, -1), V(i + 1, -1, -1), V(i, -1, -1)], [V(i, 1, 1), V(i + 1, 1, 1), V(i + 1, 1, -1), V(i, 1, -1)], [V(i, -1, -1), V(i + 1, -1, -1), V(i + 1, -1, 1), V(i, -1, 1)]]; F.forEach(f => q(...f)); }
      const e = L.length - 1; q(V(0, -1, -1), V(0, -1, 1), V(0, 1, 1), V(0, 1, -1)); q(V(e, 1, -1), V(e, 1, 1), V(e, -1, 1), V(e, -1, -1)); return finish(pos, col, 40); };
    /* 꺾임 방지 고무: 마디가 있고 줄 쪽으로 가늘어진다 */
    function boot(front, tail, r0, r1, ribs, color, n = 18) {
      const S = [[tail, circ(r1 * .86, n)], [tail + .05, circ(r1, n)]], L = (front - tail - .05) / ribs, dark = tone(color, -.35);
      for (let i = 0; i < ribs; i++) { const z = tail + .05 + i * L, R = (t) => r1 + (r0 - r1) * (i + t) / ribs, g = Math.min(.1, r1 * .22); if (i) S.push([z, circ(R(0), n)]); S.push([z + L * .6, circ(R(.6), n)], [z + L * .66, circ(R(.66) - g, n), dark], [z + L * .94, circ(R(.94) - g, n), dark]); }
      S.push([front, circ(r0, n)]); return loft(S, color, { b: false, deg: 30 });
    }
    const M = {
      plastic: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .72 }),
      clear: new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: .08, depthWrite: false, envMapIntensity: 1.4 })
    };
    // 투명한 조각: 꼭짓점 색에 진하기를 더한다
    const see = (o, a) => { const c = o.attributes.color, f = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) f.set([c.getX(i), c.getY(i), c.getZ(i), a], i * 4); o.setAttribute('color', new THREE.BufferAttribute(f, 4)); return o; };
    const mesh = (list, mat, g) => { if (!list.length) return null; const m = new THREE.Mesh(K.mergeGeometries(list), mat); m.castShadow = m.receiveShadow = mat !== M.clear; if (mat === M.clear) m.renderOrder = 2; g && g.add(m); return m; };
    return (kit.c = { K, THREE, tone, finish, loft, face, ridge, sides, chip, strap, boot, see, M, mesh });
  }

  const STEEL = '#dfe2e7', GOLD = '#ffd27a', HOLE = '#0b0c0e';

  /* ================= 멀티탭 ================= */
  P3.strip = function (K) {
    const T = kit(K), { THREE, loft, face, strap, boot, tone, M, mesh } = T, g = new THREE.Group(), ports = {}, W = '#d0d1d0', up = (o) => o.rotateX(-HP);
    const white = [], steel = [], TOP = 3.9, SX = -14.4;

    // 겉상자: 아래 상자와 위 뚜껑이 만나는 이음새가 옆면을 한 바퀴 돈다
    const O = (d) => ring(rect(37, 6.4), d, 1.25, 6), seam = '#77746d', low = tone(W, -.14);
    white.push(up(loft([[.2, O(.4), low], [.3, O(.14), low], [.5, O(.02), tone(W, -.06)], [1.42, O(0)], [1.45, O(.08), seam], [1.52, O(.08), seam], [1.55, O(0)], [3.36, O(.05)], [3.6, O(.09)], [3.78, O(.2)], [3.875, O(.33)], [TOP, O(.46)]], W, { b: false, deg: 34 })));
    const xs = [14, 7, 0, -7], shift = (p, x) => p.map(q => [q[0] + x, q[1]]);
    white.push(up(face(O(.46), [...xs.map(x => shift(circ(2.2, 36), x)), shift(ring(rect(2.8, 4), 0, .3, 3), SX)], TOP, W)));
    // 고무 발
    for (const x of [-16.2, 16.2]) for (const z of [-2.1, 2.1]) white.push(up(loft([[0, circ(.5, 14)], [.24, circ(.56, 14)]], '#55565a', { b: false }).translate(x, z, 0)));

    // 콘센트: 도드라진 테, 움푹한 원통, 둥근 핀 구멍 둘, 옆의 접지쇠 둘
    xs.forEach((x, i) => {
      ports['tap' + (i + 1)] = { p: [x, TOP, 0], n: [0, 1, 0], roll: 0, kind: 'outlet' };
      const R = (r) => circ(r, 36), at = (o) => up(o).translate(x, 0, 0), wall = tone(W, -.06), deep = tone(W, -.3), bed = tone(W, -.2);
      white.push(at(loft([[TOP - .04, R(2.38), tone(W, -.3)], [TOP + .01, R(2.36), tone(W, -.12)], [4.08, R(2.34)], [4.15, R(2.28)], [4.16, R(2.12)], [4.1, R(2.04)], [3.95, R(2.01), tone(W, -.08)], [3.3, R(1.98), tone(W, -.16)], [2.74, R(1.96), deep], [2.7, R(1.92), deep]], W, { a: false, b: false, deg: 34 })));
      white.push(at(face(R(1.92), [-.95, .95].map(a => shift(circ(.3, 16), a)), 2.7, bed)));
      for (const a of [-.95, .95]) { white.push(at(loft([[2.7, circ(.3, 16), '#3a3936'], [2.05, circ(.27, 16), HOLE]], HOLE, { a: false }).translate(a, 0, 0))); }
      // 꽂을 때 길을 잡아 주는 턱
      for (const s of [-1, 1]) { white.push(K.box(.34, 1.0, .74, wall, x + s * 1.9, 3.2, 0, { r: .03 })); }
      for (const s of [-1, 1]) steel.push(strap([[s * 1.97, 3.86], [s * 1.86, 3.8], [s * 1.7, 3.4], [s * 1.66, 3.1], [s * 1.76, 2.72]], .62, .06, STEEL).translate(x, 0, 0));
    });

    // 스위치 테와 어두운 틈
    const B = (d) => shift(ring(rect(3.2, 4.4), d, .42, 3), SX);
    white.push(up(loft([[TOP - .04, B(-.06), tone(W, -.3)], [TOP + .01, B(-.04), tone(W, -.12)], [4.08, B(0)], [4.14, B(.06)], [4.14, B(.18)], [4.08, B(.24)], [3.98, B(.26), '#3a3836'], [3.1, B(.26), '#101010']], W, { a: false, deg: 34 })));

    // 전원선은 바닥을 따라가 바닥 콘센트함(교실 바닥에 붙은 낮은 알루미늄 상자)에 꽂힌다
    white.push(boot(0, -2.1, .82, .55, 4, W, 16).rotateY(HP).translate(-18.42, 1.25, 0));
    const OX = -53.4, OY = 2.75, wall = P3.plug(K, 'plug', W, 'strip'), end = OX + .1 - wall.tail;                                     // 상자의 옆면, 구멍 높이
    white.push(K.paint(K.tube([[-20.2, 1.25, 0], [-21.4, 1.16, 0], [-22.8, .62, .05], [-24.6, .4, .2], [-29, .4, .7], [-35, .4, .5], [-40.5, .42, .15], [-44.2, .95, 0], [end + 1.4, OY - .25, 0], [end - .3, OY, 0]], .4, .4, 90, 10), W));
    wall.group.position.set(OX + .1, OY, 0); wall.group.rotation.y = -HP; g.add(wall.group);
    steel.push(K.box(10.5, 5.6, 9.6, '#c9cdd0', OX - 5.25, 2.8, 0, { r: .7 }), K.box(13.4, .5, 12.4, '#b4b8bc', OX - 5.25, .25, 0, { r: .2 }));
    white.push(K.box(.5, 4.9, 6.6, W, OX - .1, 2.85, 0, { r: .2 }));

    mesh(white, M.plastic, g); mesh(steel, M.metal, g);

    // 단추: 가운데가 살짝 꺼진 시소 모양. 켜지면 속의 등이 비쳐 가운데가 밝다
    const prof = [[-1.86, -.7], [1.86, -.7], [1.86, .5], [0, .22], [-1.86, .5]], pr = (d) => ring(prof, d, .12, 2), rock = loft([[-1.25, pr(.09)], [-1.18, pr(.02)], [-1.1, pr(0)], [1.1, pr(0)], [1.18, pr(.02)], [1.25, pr(.09)]], '#fff', { deg: 30 }).rotateY(HP);
    rock.deleteAttribute('color'); const rp = rock.attributes.position, uv = new Float32Array(rp.count * 2); for (let i = 0; i < rp.count; i++) uv.set([.5 + rp.getX(i) / 2.6, .5 - rp.getZ(i) / 3.8], i * 2); rock.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const paint = (base, mark, glow) => { const c = document.createElement('canvas'); c.width = 208; c.height = 304; const q = c.getContext('2d'); q.scale(80, 80); q.fillStyle = base; q.fillRect(0, 0, 2.6, 3.8);
      if (glow) { const l = q.createRadialGradient(1.3, 1.9, .1, 1.3, 1.9, 2); l.addColorStop(0, glow); l.addColorStop(1, base); q.fillStyle = l; q.fillRect(0, 0, 2.6, 3.8); }
      q.strokeStyle = mark; q.lineWidth = .17; q.lineCap = 'round'; q.beginPath(); q.arc(1.3, .92, .4, 0, TAU); q.stroke(); q.beginPath(); q.moveTo(1.3, 2.46); q.lineTo(1.3, 3.3); q.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const red = new THREE.MeshStandardMaterial({ map: paint('#c0160c', '#fff6f0'), emissiveMap: paint('#5e0600', '#ffc4b2', '#ff2a10'), emissive: '#fff', emissiveIntensity: 0, roughness: .32 });
    const sw = new THREE.Mesh(rock, red); sw.position.set(SX, 3.95, 0); sw.castShadow = sw.receiveShadow = true; g.add(sw);
    // 켜졌을 때 둘레의 흰 플라스틱에 번지는 붉은 빛
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; { const q = hc.getContext('2d'), l = q.createRadialGradient(32, 32, 8, 32, 32, 32); l.addColorStop(0, 'rgba(255,52,28,.6)'); l.addColorStop(.62, 'rgba(255,52,28,.22)'); l.addColorStop(1, 'rgba(255,52,28,0)'); q.fillStyle = l; q.fillRect(0, 0, 64, 64); }
    const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.8).rotateX(-HP), new THREE.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false, toneMapped: false })); halo.position.set(SX, 4.15, 0); halo.renderOrder = 1; halo.visible = false; g.add(halo);
    // 가리켰을 때 켜지는 코랄색 테
    const line = new THREE.Mesh(up(loft([[TOP, B(-.2)], [4.12, B(-.2)], [4.19, B(-.15)], [4.19, B(-.03)], [4.12, B(.02)]], '#fff', { a: false, b: false })), new THREE.MeshBasicMaterial({ color: '#ff7a6b', toneMapped: false })); line.visible = false; g.add(line);

    let tap = true, k0 = 0; const pose = () => { sw.rotation.x = (tap ? .15 : -.15) * (1 + .3 * k0); sw.position.y = 3.95 - .07 * k0; };
    const set = (s) => { tap = !!s.tap; red.emissiveIntensity = tap ? 1 : 0; red.color.set(tap ? '#ffffff' : '#7a6462'); halo.visible = tap; pose(); }; set({ tap: true });
    return { group: g, ports, hot: { tap: { p: [SX, 4.6, 0], n: [0, 1, 0], r: 26 } }, set, press(id, k) { if (id === 'tap') { k0 = k; pose(); } }, glow(id, on) { if (id === 'tap') line.visible = !!on; } };
  };

  /* ================= 플러그 ================= */
  // 선 굵기(반지름): 꺾임 방지 고무 끝을 여기에 맞춘다
  const WIRE = { hdmi: .36, dp: .36, monpower: .4, pcpower: .42, 'pcpower-tap': .42, mouse: .2, keyboard: .22, headset: .15, lan: .3 }, WIRE_KIND = { hdmi: .36, dp: .36, usb: .22, lan: .3, jack: .15, 'pc-power': .42, plug: .42 };

  // 금속 겉틀: 속이 빈 통. d0 두께
  function shell(T, kind, len, r = .08) {
    const s = P3.CONN[kind].shell, R = (d) => ring(s, d, r, 3), dim = '#8d9096';
    return T.loft([[-.05, R(0)], [len - .05, R(0)], [len, R(.02)], [len, R(.05)], [len - .04, R(.065)], [.12, R(.065), dim]], STEEL, { a: false, deg: 32 });
  }
  /* 영상 단자 속: 검은 안틀에 납작한 홈이 있고, 홈 위아래에 금빛 접점이 줄지어 있다 */
  function slot(T, kind, len, top, bottom, pitch) {
    const s = P3.CONN[kind].shell, R = (d) => ring(s, d, .06, 2), dark = '#1a1b1e', pl = [T.loft([[.1, R(.07)], [len - .12, R(.07)], [len - .1, R(.085)], [len - .1, R(.16)], [len - .12, R(.17)], [.2, R(.17), HOLE]], dark, { a: false, deg: 30 })], mt = [];
    const yt = Math.max(...s.map(p => p[1])) - .175, yb = Math.min(...s.map(p => p[1])) + .175;
    const row = (n, y, dir) => { for (let i = 0; i < n; i++) mt.push(T.chip(pitch * .56, len - .42, (i - (n - 1) / 2) * pitch, y, (len - .42) / 2 + .28, GOLD, dir)); }; row(top, yt, -1); row(bottom, yb, 1); return [pl, mt];
  }

  const MAKE = {
    /* USB-A: 납작한 쇠통 안 아래쪽에 흰 받침, 그 위에 금빛 접점 4개. 삼지창 표시가 있는 쪽이 위 */
    usb(K, T, c, rc) {
      const { len: L, w, h } = dims('usb'), inn = P3.CONN.usb.in, B = (d) => ring(rect(w, h), d, .24), pl = [], mt = [shell(T, 'usb', inn, .07)];
      pl.push(T.loft([[-L, B(.12)], [-L + .06, B(.04)], [-L + .2, B(0)], [-.5, B(0)], [-.47, B(.05)], [-.4, B(.05)], [-.37, B(0)], [-.08, B(0)], [0, B(.07)]], c));
      pl.push(...T.sides(5, -.95, .27, w / 2, .5, T.tone(c, .05)));
      pl.push(K.box(1.4, .27, 1.06, '#f2f1ec', 0, -.115, .66, { r: .01 })); [-.455, -.13, .13, .455].forEach((x, i) => mt.push(K.box(.15, .02, i % 3 ? .74 : .9, GOLD, x, .028, i % 3 ? .74 : .72, { r: 0 })));
      for (const x of [-.38, .38]) { pl.push(T.chip(.3, .26, x, .314, .82, '#26272b'), T.chip(.3, .26, x, -.314, .82, '#26272b', -1), T.chip(.24, .2, x, -.317, .82, '#d8d7d2', -1)); }
      // 삼지창: 뒤의 둥근 뿌리에서 화살촉까지, 가지 끝은 동그라미와 네모
      const k = '#a9acb3', y = h / 2, z0 = -2.12, st = (x0, zA, x1, zB) => { const l = Math.hypot(x1 - x0, zB - zA); return T.ridge(l + .03, .075, .035, k).rotateY(-Math.atan2(zB - zA, x1 - x0)).translate((x0 + x1) / 2, y - .005, (zA + zB) / 2); }, dot = (r, x, z, n = 12) => K.cyl(r, .035, k, x, y + .012, z, 'y', { seg: n });
      pl.push(st(0, z0, 0, z0 + 1.05), dot(.125, 0, z0), dot(.17, 0, z0 + 1.12, 3), st(0, z0 + .3, .25, z0 + .52), st(.25, z0 + .52, .25, z0 + .7), K.box(.16, .035, .16, k, .25, y + .012, z0 + .78, { r: 0 }), st(0, z0 + .16, -.25, z0 + .38), st(-.25, z0 + .38, -.25, z0 + .54), dot(.09, -.25, z0 + .6, 10));
      const tail = -L - 1.35; pl.push(T.boot(-L + .06, tail, .36, rc + .08, 4, c)); return { pl, mt, tail };
    },
    /* HDMI: 위가 넓고 아래 두 모서리가 깎인 쇠통. 접점은 위 10 + 아래 9 */
    hdmi(K, T, c, rc) {
      const { len: L, w, h } = dims('hdmi'), inn = P3.CONN.hdmi.in, B = (d, a = w, b = h) => ring(rect(a, b), d, .24), [pl, mt] = slot(T, 'hdmi', inn, 10, 9, .13); mt.push(shell(T, 'hdmi', inn));
      pl.push(T.loft([[-L, B(.09, 1.5, 1.12)], [-L + .06, B(.02, 1.52, 1.13)], [-L + .75, B(0)], [-.5, B(0)], [-.47, B(.05)], [-.4, B(.05)], [-.37, B(0)], [-.08, B(0)], [0, B(.07)]], c));
      pl.push(...T.sides(5, -.9, .26, w / 2, .62, T.tone(c, .05)));
      for (const x of [-.45, .45]) pl.push(T.chip(.2, .42, x, .314, .62, '#3a3c41'), T.chip(.2, .42, x * .9, -.314, .62, '#3a3c41', -1));
      const tail = -L - 1.5; pl.push(T.boot(-L + .06, tail, .52, rc + .08, 4, c)); return { pl, mt, tail, text: ['HDMI', h / 2, -1.45, .56] };
    },
    /* DP: 한쪽 모서리만 깎인 쇠통. 위에 걸쇠 두 개와, 누르면 걸쇠가 풀리는 단추 */
    dp(K, T, c, rc) {
      const { len: L, w, h } = dims('dp'), inn = P3.CONN.dp.in, B = (d, a = w) => ring(rect(a, h), d, .2), [pl, mt] = slot(T, 'dp', inn, 10, 10, .13); mt.push(shell(T, 'dp', inn));
      for (const x of [-.45, .72]) mt.push(T.strap([[.38, .32], [.4, .43], [.52, .43], [.86, .32]], .2, .05, STEEL).translate(x, 0, 0));
      pl.push(T.loft([[-L, B(.1, 2.2)], [-L + .07, B(.03, 2.24)], [-L + .4, B(0)], [-.36, B(0)], [-.33, B(.05)], [-.26, B(.05)], [-.23, B(0)], [-.08, B(0)], [0, B(.07)]], c));
      pl.push(...T.sides(4, -1.5, .27, w / 2, .66, T.tone(c, .05)));
      const b = T.tone(c, .1); pl.push(T.face(ring(rect(1.26, 1.1), 0, .14), [], 0, '#08090a').rotateX(-HP).translate(.1, h / 2 + .006, -.98), K.box(1.1, .24, .94, b, .1, h / 2 + .03, -.98, { r: .07 })); for (let i = 0; i < 3; i++) pl.push(T.ridge(.8, .1, .05, T.tone(c, .2)).translate(.1, h / 2 + .14, -.8 - i * .18));
      const tail = -L - 1.5; pl.push(T.boot(-L + .06, tail, .52, rc + .08, 4, c)); return { pl, mt, tail, text: ['DP', h / 2, -2.2, .62] };
    },
    /* 랜선: 투명한 머리에 금빛 칼날 8개, 속선 8가닥, 위에는 눌러서 빼는 걸쇠 */
    lan(K, T, c, rc) {
      const { len: L, w, h } = dims('lan'), inn = P3.CONN.lan.in, pl = [], mt = [], cl = [], X = (i) => (i - 3.5) * .135;
      const see = T.see, R = (d) => ring(rect(w, h), d, .07, 1); cl.push(see(T.loft([[-1.1, R(.02)], [inn - .05, R(0)], [inn, R(.05)]], '#cddadf', { a: false }), .28));
      for (const s of [-1, 1]) for (const t of [-1, 1]) cl.push(see(K.box(.035, .035, 2.25, '#a3b4bb', s * (w / 2 - .02), t * (h / 2 - .02), .08, { r: 0 }), .5));
      for (const t of [-1, 1]) cl.push(see(K.box(w - .06, .035, .035, '#a3b4bb', 0, t * (h / 2 - .02), inn - .03, { r: 0 }), .5), see(K.box(.035, h - .08, .035, '#a3b4bb', t * (w / 2 - .02), 0, inn - .03, { r: 0 }), .5));
      ['#f6d9bd', '#ee8a2c', '#cfe9cf', '#2f66c8', '#cddcf2', '#36a04f', '#e2d2c4', '#8a5a36'].forEach((q, i) => { pl.push(K.box(.07, .4, .5, '#eeb02e', X(i), -h / 2 + .19, inn - .36, { r: 0 })); pl.push(K.box(.11, .11, 1.7, q, X(i), -.08, .02, { r: 0 })); });
      pl.push(K.box(1.0, .6, .5, T.tone(c, -.06), 0, -.02, -.72, { r: .12 }));
      cl.push(see(T.strap([[inn - .02, .5, .66], [.95, .62, .66], [.52, .7, .66], [.5, .71, .42], [-.2, .82, .42], [-1.0, .95, .42]], .5, .1, '#c3d0d5'), .66));
      const B = (d, a = w + .08, b = h + .08) => ring(rect(a, b), d, .2);
      pl.push(T.loft([[-L, B(.08, 1.05, .98)], [-L + .06, B(.01, 1.07, 1)], [-1.75, B(0)], [-.2, B(0)], [-.12, B(.05)]], c)); for (const s of [-1, 1]) pl.push(K.profile([[-1.95, .4], [-.14, .4], [-.14, .92], [-.42, .98], [-1.5, .86]], .15, c, { bevel: .03, x: s * .34 }));
      pl.push(...T.sides(3, -1.15, .22, w / 2 + .04, .5, T.tone(c, -.08), .1, .045));
      const tail = -L - 1.35; pl.push(T.boot(-L + .06, tail, .42, rc + .07, 4, c)); return { pl, mt, cl, tail };
    },
    /* 이어폰: 검은 띠 두 줄로 나뉜 가는 쇠막대 */
    jack(K, T, c, rc) {
      const { len: L } = dims('jack'), r = P3.CONN.jack.r, inn = P3.CONN.jack.in, Q = (q) => circ(q, 20), R = (q) => circ(q, 22), pl = [], mt = [];
      mt.push(T.loft([[-.02, Q(.33)], [.05, Q(.33)], [.08, Q(.29)], [.08, Q(r)], [.7, Q(r)], [1.12, Q(r)], [1.24, Q(r)], [1.38, Q(r * .7)], [1.45, Q(r * .78)], [1.52, Q(r * .86)], [1.62, Q(r * .6)], [inn, Q(r * .2)]], STEEL, { a: false, deg: 30 }));
      for (const z of [.68, 1.08]) pl.push(T.loft([[z, Q(r)], [z + .005, Q(r + .006)], [z + .085, Q(r + .006)], [z + .09, Q(r)]], '#141517', { a: false, b: false }));
      const S = [[-L, R(.33)], [-L + .08, R(.4)], [-L + .3, R(.44)]]; for (let i = 0; i < 4; i++) { const z = -1.72 + i * .26; S.push([z, R(.46)], [z + .04, R(.41), T.tone(c, -.2)], [z + .1, R(.41), T.tone(c, -.2)], [z + .14, R(.46)]); } S.push([-.42, R(.475)], [-.07, R(.475)], [0, R(.4)]); pl.push(T.loft(S, c, { deg: 32 }));
      const tail = -L - 1.1; pl.push(T.boot(-L + .05, tail, .28, rc + .06, 4, c, 14)); return { pl, mt, tail };
    },
    /* 본체 전원선: 위 두 모서리가 깎인 두툼한 머리. 앞면에 세로 구멍 셋(가운데만 위로) */
    'pc-power'(K, T, c, rc) {
      const { len: L } = dims('pc-power'), s = P3.CONN['pc-power'].shell, inn = P3.CONN['pc-power'].in, N = (d) => ring(s, d, .16), pl = [], f = T.tone(c, .09);
      const H = [[-.9, -.3], [0, .3], [.9, -.3]].map(([x, y]) => ring(rect(.32, .74), 0, .05, 1).map(p => [p[0] + x, p[1] + y]));
      pl.push(T.loft([[-.05, N(.02)], [inn - .1, N(.02)], [inn - .03, N(.05)], [inn, N(.12)]], c, { a: false, b: false }), T.face(N(.12), H, inn, f)); H.forEach(h => pl.push(T.loft([[inn, h, '#101113'], [inn - .8, h, '#000']], '#000', { a: false })));
      pl.push(T.loft([[-L, N(.24)], [-L + .06, N(.16)], [-L + .16, N(.1)], [-2.3, N(-.14)], [-.62, N(-.14)], [-.58, N(-.08)], [-.48, N(-.08)], [-.44, N(-.14)], [-.1, N(-.14)], [0, N(-.05)]], c));
      pl.push(...T.sides(5, -.95, .3, 1.55, 1.0, T.tone(c, .05), .16, .07).map(o => o.translate(0, -.3, 0)));
      const tail = -L - 1.7; pl.push(T.boot(-L + .06, tail, .7, rc + .1, 4, c, 20)); return { pl, mt: [], tail };
    },
    /* 벽·멀티탭에 꽂는 둥근 2핀. 핀 뿌리는 검은 절연, 위아래 홈에 접지쇠 */
    plug(K, T, c, rc) {
      const { r, pinR, pinGap, in: inn, body: [, , L] } = P3.CONN.plug, pl = [], mt = [], a0 = Math.asin(.4 / r);
      // 둥근 단면. x 는 wx 에서 잘려 납작한 손잡이가 되고, cut 이면 위아래에 홈이 파인다
      const ang = []; for (const q of [0, 1]) { const m = q * Math.PI; for (let i = 0; i <= 16; i++) ang.push([m - HP + a0 + (Math.PI - 2 * a0) * i / 16, 0]); ang.push([m + HP - a0, 1], [m + HP, 1], [m + HP + a0, 1]); }
      const R = (q, wx = 9, cut = 0) => ang.map(([t, k]) => { const e = k && cut ? q - .22 : q; return [Math.max(-wx, Math.min(wx, Math.cos(t) * e)), Math.sin(t) * e]; });
      pl.push(T.loft([[-L, R(1.3, .95)], [-L + .1, R(1.45, 1.08)], [-L + .4, R(1.6, 1.24)], [-1.35, R(1.8, 1.4)], [-1.0, R(r - .02, 1.75)], [-.88, R(r)], [-.35, R(r)], [-.345, R(r, 9, 1)], [-.07, R(r, 9, 1)], [0, R(r - .08, 9, 1), T.tone(c, .05)], [0, R(r - .36), T.tone(c, .05)], [-.05, R(r - .39), '#0c0d0f'], [-.05, R(r - .44), '#0c0d0f'], [0, R(r - .47), T.tone(c, .05)]], c, { deg: 30 }));
      for (const s of [-1, 1]) {
        mt.push(K.box(.66, .08, .36, STEEL, 0, s * (r - .19), -.16, { r: 0 }));
        const p = (o) => o.translate(s * pinGap / 2, 0, 0), Q = (q) => circ(q, 14);
        mt.push(p(T.loft([[.6, Q(pinR)], [inn - .22, Q(pinR)], [inn - .08, Q(pinR * .82)], [inn, Q(pinR * .45)]], STEEL, { a: false, deg: 40 }))); pl.push(p(T.loft([[-.01, Q(pinR + .09), T.tone(c, .05)], [.05, Q(pinR + .07), T.tone(c, .05)], [.05, Q(pinR + .006)], [.86, Q(pinR + .006)], [.87, Q(pinR - .01)]], '#1b1c1f', { a: false, b: false })));
      }
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) pl.push(T.ridge(1.9 - i * .1, .16, .075, T.tone(c, .05)).rotateZ(-s * HP).translate(s * (1.385 - i * .036), 0, -1.45 - i * .27));
      const tail = -L - 1.6; pl.push(T.boot(-L + .06, tail, .74, rc + .1, 4, c, 20)); return { pl, mt, tail };
    }
  };
  function dims(kind) { const [w, h, len] = P3.CONN[kind].body; return { w, h, len }; }

  P3.plug = function (K, kind, color, id) {
    const T = kit(K), { THREE, M, mesh } = T, g = new THREE.Group(), o = MAKE[kind](K, T, color, WIRE[id] || WIRE_KIND[kind]);
    mesh(o.pl, M.plastic, g); mesh(o.mt, M.metal, g); if (o.cl) mesh(o.cl, M.clear, g);
    // 이름은 줄 쪽에서 볼 때 똑바로 읽힌다
    if (o.text) { const [t, y, z, s] = o.text, p = K.print(1.9, .8, (q, w, h) => K.write(q, t, w / 2, h / 2, s, '#b4b8bf', 'center', 700), { res: 110 }); p.rotation.set(-HP, 0, Math.PI); p.position.set(0, y + .006, z); g.add(p); }
    // 바닥에 누웠을 때(앞이 .1 만큼 들림) 가장 낮은 점이 바닥에 닿는 가운데 높이
    let low = 0; g.traverse(m => { if (!m.isMesh || m.userData.keep) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i) * .995 + p.getZ(i) * .0995); });
    return { group: g, tail: o.tail, floorY: Math.round((.02 - low) * 100) / 100, set() { } };
  };

  /* ================= 피복이 벗겨진 토막 =================
   * 줄(반지름 r)에 덧씌우므로 보이는 것은 모두 r 보다 바깥에 있다 */
  P3.fray = function (K, r) {
    const T = kit(K), { THREE, loft, M, mesh } = T, rnd = K.rng(7), pl = [], mt = [], N = 20, black = '#1d1e21';
    for (const s of [1, -1]) {
      const flip = (o) => o.rotateX(s * HP);
      // 찢어진 검은 겉껍질: 끝이 들쭉날쭉하고 벌어져 안쪽 두께가 보인다
      const jag = Array.from({ length: N }, (_, i) => (i % 2 ? .13 : -.13) + (rnd() - .5) * .2), S = [[-1.5, circ(r * 1.02, N)], [-1.4, circ(r * 1.14, N)], [-1.0, circ(r * 1.3, N)], [-.7, circ(r * 1.5, N)], [-.7, circ(r * 1.36, N), '#3a3b40'], [-1.05, circ(r * 1.14, N)]];
      for (const k of [3, 4]) S[k][1] = S[k][1].map((p, j) => [p[0] * (1 + jag[j] * .3), p[1] * (1 + jag[j] * .3), jag[j]]);
      pl.push(flip(loft(S, black, { a: false, b: false, deg: 50 })));
      // 은빛 그물 차폐: 밝고 어두운 올이 엇갈린다
      const pos = [], col = [], A = [.78, .8, .83], D = [.3, .32, .35], rows = 7, P = (u, v) => { const w = (v + (u % 2) * .5) / N * TAU, q = r * (1.1 + u * .012); return [Math.cos(w) * q, Math.sin(w) * q, -1 + u * .1 + (u === rows ? (v % 3) * .05 : 0)]; };
      for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) for (const [t, c] of i % 2 ? [[[P(i, j), P(i, j + 1), P(i + 1, j + 1)], A], [[P(i, j), P(i + 1, j + 1), P(i + 1, j)], D]] : [[[P(i, j), P(i, j + 1), P(i + 1, j)], A], [[P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], D]]) for (const v of t) { pos.push(...v); col.push(...c); }
      mt.push(flip(T.finish(pos, col, 60)));
    }
    mt.push(loft([[-.6, circ(r * 1.05, 14)], [.6, circ(r * 1.05, 14)]], '#c08350', { a: false, b: false }).rotateX(HP));
    // 가는 속선 네 가닥. 두 가닥은 끊어져 구리 가닥이 삐져나왔다
    ['#d8402f', '#2f9d52', '#2f66c8', '#e9e7e0'].forEach((c, i) => {
      const a = i / 4 * TAU + .5, w = r * .22, at = (y, k, da = 0) => [Math.cos(a + y * .5 + da) * r * k, y, Math.sin(a + y * .5 + da) * r * k], tube = (pts, n) => pl.push(K.paint(K.tube(pts, w, w, n, 8), c));
      if (i % 2) return tube([at(-1.0, .98), at(-.62, 1.2), at(-.1, 1.52), at(.3, 1.42), at(.62, 1.2), at(1.0, .98)], 14);
      for (const s of [-1, 1]) {
        const e = at(s * .12, 1.95 + rnd() * .35, s * .25), b = at(s * .42, 1.5, s * .05); tube([at(s * 1.0, .98), at(s * .68, 1.18), b, e], 9);
        for (let k = 0; k < 6; k++) { const d = new THREE.Vector3(e[0] - b[0] + (rnd() - .5) * .3, e[1] - b[1] + (rnd() - .5) * .3, e[2] - b[2] + (rnd() - .5) * .3).normalize(), l = .2 + rnd() * .16; mt.push(K.cyl(.02, l, '#e0915a', 0, l / 2 - .03, 0, 'y', { seg: 4, r2: .014 }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(...e)); }
      }
    });
    const g = new THREE.Group(); mesh(pl, M.plastic, g); mesh(mt, M.metal, g); return g;
  };
})();
