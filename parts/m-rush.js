/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 지도의 책상 위 물건: 공구함, 경광등. 단위 1 = 1cm, 원점은 바닥 한가운데, +z 가 보는 쪽 */
(function () {
  const P3 = window.P3 = window.P3 || {};
  const HP = Math.PI / 2, TAU = Math.PI * 2;

  /* ---------------- 모양 도우미 ---------------- */
  /* 꺾인 줄의 모서리마다 작은 둥근 띠를 넣는다. V = [{ v:[숫자들], k: 둥글기 }], len = 두 점 사이 거리 */
  function fillet(V, len, fil) {
    const out = [], mix = (a, b, t) => a.map((p, i) => p + (b[i] - p) * t);
    V.forEach((p, i) => {
      const a = V[i - 1], b = V[i + 1]; if (!a || !b || !p.k) return out.push(p.v);
      const la = len(p.v, a.v) || 1e-6, lb = len(p.v, b.v) || 1e-6, k = Math.min(p.k, la * .48, lb * .48), A = mix(p.v, a.v, k / la), B = mix(p.v, b.v, k / lb);
      for (let j = 0; j <= fil; j++) { const t = j / fil; out.push(mix(mix(A, p.v, t), mix(p.v, B, t), t)); }
    });
    return out;
  }
  /* 둥근 네모 고리를 아래에서 위로 이어 붙인 덩어리.
     줄 = [폭, 깊이, 모서리 반지름(하나 또는 [+x+z, -x+z, -x-z, +x-z]), 높이, 꺾이는 자리의 둥글기].
     법선은 넓은 면을 따르므로 평평한 곳은 평평하고, 둥근 모서리에만 빛이 맺힌다 */
  function loft(K, corners, { seg = 4, top = true, bottom = true, fil = 2 } = {}) {
    const rows = fillet(corners.map(([w, d, r, y, k = 0]) => ({ v: [w / 2, d / 2, y, ...(Array.isArray(r) ? r : [r, r, r, r])], k })), (a, b) => Math.hypot(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])), a[2] - b[2]), fil);
    const pos = [], idx = [], n = (seg + 1) * 4;
    rows.forEach(([hw, hd, y, ...R]) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => { for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * HP; pos.push(sx * (hw - R[q]) + Math.cos(a) * R[q], y, sz * (hd - R[q]) + Math.sin(a) * R[q]); } }));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, a + n, b + n, b); }
    const e = (rows.length - 1) * n; for (let i = 1; i < n - 1; i++) { if (top) idx.push(e, e + i + 1, e + i); if (bottom) idx.push(0, i, i + 1); }
    const g = new K.THREE.BufferGeometry(); g.setAttribute('position', new K.THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* 돌려 깎은 모양 [반지름, 높이, 둥글기] (아래 바깥에서 위로) */
  const spin = (K, pts, seg = 32, fil = 2) => new K.THREE.LatheGeometry(fillet(pts.map(([r, y, k = 0]) => ({ v: [r, y], k })), (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), fil).map(p => new K.THREE.Vector2(Math.max(0, p[0]), p[1])), seg);
  /* 재질별로 모았다가 K.weld 로 한 번에 합치는 그릇 */
  function kit(K) {
    const g = new K.THREE.Group();
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (geo.attributes.color) geo.deleteAttribute('color'); const m = new K.THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    return { g, add };
  }
  const std = (K, color, roughness, metalness = 0, o = {}) => new K.THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
  const slab = (K, w, h, d, r = .1) => new K.RoundedBoxGeometry(w, h, d, 1, Math.min(r, Math.min(w, h, d) * .49));
  const bar = (K, r, h, seg = 12) => new K.THREE.CylinderGeometry(r, r, h, seg).rotateZ(HP);                 // x 를 따라 누운 둥근 막대
  const rivet = (K, r, h) => new K.THREE.SphereGeometry(r, 10, 3, 0, TAU, 0, HP).scale(1, h / r, 1).rotateX(HP);  // 앞을 보는 납작한 머리
  // 눌러 돋운 짧은 줄무늬(+z 를 본다)
  const emboss = (K, len, r = .42, up = .2) => new K.THREE.CapsuleGeometry(r, len - r * 2, 2, 8).rotateZ(HP).scale(1, 1, up / r);
  // 곧은 데는 곧게, 굽은 데는 둥글게 휜 막대. pts = [x, y, z, 굽힘 반지름]
  function rod(K, pts, r, seg, radial) {
    const V3 = K.THREE.Vector3, path = new K.THREE.CurvePath(); let from = new V3(...pts[0]);
    pts.forEach(([x, y, z, k], i) => { if (!i) return; const p = new V3(x, y, z), n = pts[i + 1]; if (!n || !k) { path.add(new K.THREE.LineCurve3(from, p)); from = p; return; } const a = p.clone().add(from.clone().sub(p).setLength(k)), b = p.clone().add(new V3(n[0], n[1], n[2]).sub(p).setLength(k)); path.add(new K.THREE.LineCurve3(from, a)); path.add(new K.THREE.QuadraticBezierCurve3(a, p, b)); from = b; });
    return new K.THREE.TubeGeometry(path, seg, r, radial);
  }

  /* ================ 공구함 ================ */
  P3.toolbox = function (K) {
    const { THREE } = K, { g, add } = kit(K);
    const red = std(K, '#b51a16', .3), steel = std(K, '#eceef2', .24, .74), black = std(K, '#26272b', .6), white = std(K, '#f2efe8', .45);
    const W = 31, D = 14.2, R = 1.3, F = D / 2, ring = (o, y, k) => [W + o * 2, D + o * 2, R + o, y, k];        // o = 벽에서 튀어나온 정도

    // 고무발
    for (const x of [-12.6, 12.6]) for (const z of [-4.8, 4.8]) add(new THREE.CylinderGeometry(1.05, .9, .7, 14), black, x, .35, z);
    // 몸통: 바닥 접힘 → 아래쪽 돋운 줄 → 위쪽 말아 접은 테두리
    add(loft(K, [ring(-1, .5), ring(0, .5, .55), ring(0, 1.65, .12), ring(.24, 1.95, .16), ring(.24, 2.15, .16), ring(0, 2.45, .12), ring(0, 10.05, .12), ring(.4, 10.25, .18), ring(.4, 10.8, .18), ring(-.6, 10.8)], { top: false }), red);
    // 뚜껑과 몸통 사이에 물린 검은 고무 패킹
    add(loft(K, [ring(-.2, 10.72), ring(.48, 10.79, .1), ring(.48, 11.11, .1), ring(-.2, 11.18)], { top: false, bottom: false }), black);
    // 뚜껑: 말아 접은 테두리 → 곧은 벽 → 네 면이 기우는 지붕(가운데 한 단 돋움) → 손잡이가 눕는 홈
    const roof = (t, up = 0, k) => [W + .4 - 3 * t, D + .2 - 6.8 * t, 1.5 - .2 * t, 14 + 2.6 * t + up, k];
    add(loft(K, [ring(-.6, 11.1), ring(.4, 11.1, .18), ring(.4, 11.7, .18), ring(.2, 11.95, .12), roof(0, 0, .45), roof(.26, 0, .1), roof(.32, .28, .14), roof(1, .28, .4), [24.6, 5, 1.1, 16.88, .22], [24, 4.4, .9, 15.8, .25], [22.5, 3, .6, 15.8]], { bottom: false }), red);

    // 손잡이: 홈에 박힌 받침 두 개 + 굽은 쇠막대 + 고무 손잡이
    const hx = 8.6, hy = 19.95;
    for (const s of [-1, 1]) { add(slab(K, 3, .24, 3, .1), steel, s * hx, 15.9, 0); add(slab(K, 1.9, 1.15, 1.5, .3), steel, s * hx, 16.5, 0); add(bar(K, .34, 2.4, 10), steel, s * hx, 16.6, 0); }
    add(rod(K, [[-hx, 16.6, 0], [-hx, hy, 0, 1.5], [hx, hy, 0, 1.5], [hx, 16.6, 0]], .47, 44, 10), steel);
    const grip = [[.4, -6.2], [1.04, -6.2, .2], [1.04, -5.55, .2], [.88, -5.35, .12]];
    for (let i = 0; i < 4; i++) { const c = -3.9 + i * 2.6; grip.push([.9, c - 1.15, .3], [1.0, c - .6, .5], [1.0, c + .6, .5], [.9, c + 1.15, .3]); }
    grip.push([.88, 5.35, .12], [1.04, 5.55, .2], [1.04, 6.2, .2], [.4, 6.2]);
    add(spin(K, grip, 16).rotateZ(-HP), black, 0, hy, 0);

    // 젖히는 손잡이: 가운데가 살짝 부르고 아래 끝은 손톱이 걸리게 밖으로 들린 얇은 판
    const lever = () => {
      const q = loft(K, [[2.5, .2, .09, 9.95], [2.8, .3, .14, 9.8, .08], ...[9.2, 8.6, 7.9, 7.2, 6.75, 6.4, 6.05].map(y => [2.8, .3, .14, y]), [2.8, .3, .14, 5.75, .08], [2.6, .2, .09, 5.62]].reverse(), { seg: 1 }), p = q.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = (9.95 - p.getY(i)) / 4.33; p.setZ(i, p.getZ(i) + .6 + .2 * Math.sin(Math.PI * Math.min(1, t / .74)) + .4 * Math.pow(Math.max(0, (t - .72) / .28), 1.5)); }
      q.computeVertexNormals(); return q;
    };
    // 앞 걸쇠 두 개: 몸통의 받침판과 젖히는 손잡이, 뚜껑의 갈고리, 둘을 잇는 쇠고리
    for (const s of [-1, 1]) {
      const x = s * 10.6, z = F, a = 1.0;
      add(slab(K, 3.4, 3.9, .24), steel, x, 7.95, z + .1);
      add(lever(), steel, x, 0, z); add(emboss(K, 1.7, .3, .12), steel, x, 8.55, z + .98);
      add(bar(K, .32, 3.4), steel, x, 9.5, z + .42);
      add(slab(K, 3, 2, .24), steel, x, 13, z + .28);
      add(bar(K, .4, 2.5), steel, x, 13.05, z + .5);
      add(rod(K, [[-a, 9.5, z + .78], [-a, 13.5, z + .86, .55], [a, 13.5, z + .86, .55], [a, 9.5, z + .78]], .22, 24, 7), steel, x);
      for (const y of [3.45, 4.65]) add(emboss(K, 6), red, x, y, z);
    }
    // 옆면·뒷면의 돋운 줄과 뒤쪽 경첩
    for (const y of [4.2, 6.2, 8.2]) { for (const s of [-1, 1]) add(emboss(K, 9), red, s * W / 2, y, 0, 0, s * HP); add(emboss(K, 24), red, 0, y, -F, 0, Math.PI); }
    for (let i = 0; i < 9; i++) add(bar(K, .34, 2.9, 8), steel, (i - 4) * 3, 10.98, -F - .45);

    // 앞 글자판
    const PY = 5.6; add(slab(K, 11, 5.8, .3, .14), white, 0, PY, F + .12);
    for (const x of [-4.95, 4.95]) for (const y of [-2.35, 2.35]) add(rivet(K, .26, .14), steel, x, PY + y, F + .26);
    const word = K.print(9.2, 5, (c, w, h) => K.write(c, 'PC', w / 2, h / 2, 5.2, '#25272c', 'center', 900), { res: 60 }); word.position.set(0, PY, F + .285); g.add(word);
    return { group: K.weld(g) };
  };

  /* ================ 경광등 ================ */
  P3.siren = function (K) {
    const { THREE } = K, { g, add } = kit(K);
    const black = std(K, '#25262a', .55), steel = std(K, '#eceef2', .24, .74);
    // 받침: 나사로 조이는 넓은 테 → 허리 → 돔을 무는 고리
    add(spin(K, [[5.2, 0], [5.5, .2, .12], [5.5, .85, .22], [4.75, 1.05, .2], [4.42, 1.3, .2], [4.38, 1.95, .1], [4.68, 2.08, .1], [4.68, 2.75, .22], [3.7, 2.85], [0, 2.6]], 40), black);
    for (let i = 0; i < 4; i++) { const a = (i + .5) * HP, x = Math.cos(a) * 5, z = Math.sin(a) * 5; add(new THREE.CylinderGeometry(.33, .4, .2, 12), steel, x, 1.0, z); for (const t of [0, HP]) add(new THREE.BoxGeometry(.48, .03, .11), black, x, 1.1, z, 0, .5 + i + t); }

    // 돔 안: 도는 받침, 오목한 반사판, 전구. 붉은 돔을 지나온 빛깔로 칠해 두어야 분홍으로 뜨지 않는다
    const inner = kit(K), mirror = std(K, '#ffb49a', .14, .95, { emissive: '#ff4a22', emissiveIntensity: .16, envMapIntensity: 2.6, side: THREE.DoubleSide }), bulb = std(K, '#ffb838', .3, 0, { emissive: '#ff9c1c', emissiveIntensity: .85 });
    add(spin(K, [[2.5, 2.5], [2.5, 2.95, .15], [0, 3.0]], 24), black); inner.add(spin(K, [[1.15, 2.95], [1.15, 3.3, .12], [.78, 3.4, .1], [.78, 4.7]], 16), mirror);
    const dish = [[3.02, 0], [2.86, .02]]; for (let i = 1; i <= 6; i++) { const r = 2.8 * (1 - i / 6); dish.push([r, 1.75 * (1 - (r / 2.8) ** 2)]); }
    inner.add(spin(K, dish, 28).rotateX(-HP - .14), mirror, 0, 5.8, .75);
    add(spin(K, dish.slice(1).map(([r, h]) => [r * 1.04, h + .1]), 24).rotateX(-HP - .14), black, 0, 5.8, .75);   // 반사판의 검은 뒷면
    inner.add(new THREE.CapsuleGeometry(.92, .8, 4, 14), bulb, 0, 5.35, .25);
    const lamp = K.weld(inner.g);

    // 붉은 돔: 세로로 골이 진 옆벽(골마다 한 면은 어둡고 한 면은 밝다) + 매끈한 둥근 윗면
    const N = 28, P = (r, y, i) => { const a = i / (N * 2) * TAU; r += i % 2 ? .26 : 0; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const shell = (seg, step, lip) => {
      const pos = [], tone = [];
      for (let i = 0; i < N * 2; i++) { const a = P(3.76, 2.7, i), b = P(3.76, 2.7, i + 1), c = P(3.56, 7.0, i + 1), d = P(3.56, 7.0, i); pos.push(...a, ...d, ...b, ...d, ...c, ...b); for (let j = 0; j < 6; j++) tone.push(...(i % 2 ? [1, 1, 1, .72] : [.5, .5, .5, 1])); }
      const ribs = new THREE.BufferGeometry(); ribs.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ribs.computeVertexNormals(); ribs.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4));
      const round = Array.from({ length: step + 1 }, (_, i) => { const a = i / step * HP; return [Math.max(.02, 3.68 * Math.cos(a)), 7.42 + 2.58 * Math.sin(a)]; }); round.push([0, 10]);
      const cap = spin(K, [...lip, ...round], seg).toNonIndexed(), n = cap.attributes.position.count; cap.deleteAttribute('uv'); cap.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4));
      return K.mergeGeometries([ribs, cap]);
    };
    const glass = (geo, side, color, opacity, glow) => new THREE.Mesh(geo, std(K, color, .12, 0, { transparent: true, opacity, side, depthWrite: false, vertexColors: true, emissive: '#d00a08', emissiveIntensity: glow }));
    const back = glass(shell(32, 5, [[3.4, 6.96], [3.9, 7.0]]), THREE.BackSide, '#8c070b', .82, .2), front = glass(shell(48, 9, [[3.5, 6.95], [3.94, 6.95, .1], [3.94, 7.28, .12]]), THREE.FrontSide, '#b8080c', .56, .26);
    back.renderOrder = 2; front.renderOrder = 3; front.castShadow = true;
    const out = K.weld(g); out.add(lamp, back, front); return { group: out };
  };
})();
