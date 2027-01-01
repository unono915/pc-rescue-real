/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 책상: 자작나무 상판(112 × 62 × 2.6) + 흰 분체 도장 철제 다리. 상판 뒤쪽에는 선을 무는 회색 집게가 줄지어 있다.
 * y = 상판 윗면 높이. 상판 가운데는 x = -10. */
(function () {
  const P3 = window.P3 = window.P3 || {};
  const HP = Math.PI / 2;

  /* 곧은 나뭇결: 긴 줄무늬와 짧은 점무늬. 상판 전체를 한 장으로 그려서 되풀이가 없다 */
  function grain(K, W, D) {
    const { THREE } = K, S = 18, c = document.createElement('canvas'); c.width = W * S; c.height = D * S; const g = c.getContext('2d'), r = K.rng(12); g.scale(S, S);
    g.fillStyle = '#dfc7a3'; g.fillRect(0, 0, W, D);
    for (let z = 0; z < D;) { const h = 1.5 + r() * 5, dark = r() < .5, l = g.createLinearGradient(0, z, 0, z + h * 1.8), col = dark ? '176,132,82' : '255,244,220', a = .05 + r() * .1; l.addColorStop(0, `rgba(${col},0)`); l.addColorStop(.5, `rgba(${col},${a})`); l.addColorStop(1, `rgba(${col},0)`); g.fillStyle = l; g.fillRect(0, z, W, h * 1.8); z += h; }
    g.lineCap = 'round';
    for (let i = 0; i < 3300; i++) {                                                 // 긴 결
      const z = r() * D, x = r() * (W + 90) - 90, l = 18 + r() * 70, w = (r() - .5) * .5, dark = r() < .62; g.strokeStyle = dark ? `rgba(158,112,64,${.04 + r() * .11})` : `rgba(255,246,226,${.05 + r() * .14})`; g.lineWidth = .04 + r() * r() * .22;
      g.beginPath(); g.moveTo(x, z); g.bezierCurveTo(x + l * .33, z + w, x + l * .66, z - w * .6, x + l, z + w * .5); g.stroke();
    }
    for (let i = 0; i < 2600; i++) { const z = r() * D, x = r() * W, l = .25 + r() * .9; g.strokeStyle = `rgba(140,96,54,${.08 + r() * .14})`; g.lineWidth = .035 + r() * .03; g.beginPath(); g.moveTo(x, z); g.lineTo(x + l, z + (r() - .5) * .04); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }

  P3.desk = function (K, { y = 54 } = {}) {
    const { THREE } = K, g = new THREE.Group(), W = 112, D = 62, T = 2.6, cx = -10, under = y - T;
    const std = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
    const wood = std('#e4e4e4', .7, 0, { map: grain(K, W, D), vertexColors: true }), steel = std('#d3d6d6', .5, .06), black = std('#2c2d31', .7), grey = std('#a9adb3', .55);
    const add = (geo, mat, x = 0, yy = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); g.add(m); return m; };

    /* ---------- 상판: 결이 있는 윗면 + 둘레를 감싼 띠 ---------- */
    {
      const P = [], N = [], U = [], C = [], tri = (...v) => v.forEach(([p, n, u, c]) => { P.push(...p); N.push(...n); U.push(...u); C.push(...c); });
      const R = 1.1, SEG = 6, E = .3, prof = [[E, 0, 0, 1]]; for (let k = 1; k <= 4; k++) { const a = k / 4 * HP; prof.push([E * (1 - Math.sin(a)), -E * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
      prof.push(...prof.slice().reverse().map(([i, h, a, b]) => [i, -T - h, a, -b]));                        // 둥근 윗모서리 → 옆면 → 둥근 아랫모서리
      const pts = []; let s = 0;
      for (const [sx, sz, a0] of [[-1, -1, HP * 2], [1, -1, HP * 3], [1, 1, 0], [-1, 1, HP]]) for (let k = 0; k <= SEG; k++) { const a = a0 + k / SEG * HP; pts.push([sx * (W / 2 - R), sz * (D / 2 - R), Math.cos(a), Math.sin(a)]); }
      const at = (q, i, h) => [cx + q[0] + q[2] * (R - i), y + h, q[1] + q[3] * (R - i)], band = [.72, .67, .6], turn = pts.reduce((a, q, i) => { const e = at(q, 0, 0), f = at(pts[(i + 1) % pts.length], 0, 0); return a + Math.hypot(e[0] - f[0], e[2] - f[2]); }, 0);   // 한 바퀴 길이: 띠 무늬가 이어지게 맞춘다
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], pa = at(a, 0, 0), pb = at(b, 0, 0), len = Math.hypot(pa[0] - pb[0], pa[2] - pb[2]);
        for (let j = 0; j < prof.length - 1; j++) { const v = (q, k, u) => { const [e, h, no, ny] = prof[k]; return [at(q, e, h), [q[2] * no, ny, q[3] * no], [u / turn * 4, .3 + h / D], band]; }; const A = v(a, j, s), B = v(b, j, s + len), X = v(b, j + 1, s + len), Y = v(a, j + 1, s); tri(A, B, X, A, X, Y); }
        s += len;
        for (const up of [1, -1]) { const v = (q) => { const p = q ? at(q, E, up > 0 ? 0 : -T) : [cx, up > 0 ? y : under, 0]; return [p, [0, up, 0], [(p[0] - cx) / W + .5, .5 - p[2] / D], up > 0 ? [1, 1, 1] : [.62, .56, .5]]; }; up > 0 ? tri(v(), v(b), v(a)) : tri(v(), v(a), v(b)); }
      }
      const geo = new THREE.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]].forEach(([k, a, n]) => geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)));
      add(geo, wood);
    }

    /* ---------- 다리와 가로대 ---------- */
    const tubeBar = (w, h, d, x, yy, z) => add(new K.RoundedBoxGeometry(w, h, d, 1, .32), steel, x, yy, z), lx = W / 2 - 4, foot = 1.5, ry = under - 1.6;
    for (const s of [-1, 1]) {
      const x = cx + s * lx;
      for (const z of [-26, 26]) {
        tubeBar(3.2, under - foot + .05, 3.2, x, (under + foot) / 2 + .02, z);
        add(new THREE.BoxGeometry(2.7, .2, 2.7), black, x, foot - .02, z);                                    // 다리 끝 마개
        add(new THREE.CylinderGeometry(.42, .42, 1.1, 10), grey, x, .95, z); add(new THREE.CylinderGeometry(1.25, 1.6, .6, 18), black, x, .3, z);   // 높이를 맞추는 발
        const bolt = add(new THREE.CylinderGeometry(.5, .58, .16, 14), grey, x, ry, z + Math.sign(z) * 1.67); bolt.rotation.x = Math.sign(z) * HP;
        const hex = add(new THREE.CylinderGeometry(.24, .24, .02, 6), black, x, ry, z + Math.sign(z) * 1.755); hex.rotation.x = HP;
      }
      tubeBar(2.6, 3, 49.2, x, ry, 0);
    }
    tubeBar(lx * 2 - 2.8, 3, 2.6, cx, ry, -26);

    /* ---------- 선 집게: 상판 뒷면에 붙은 받침 + 뒤가 트인 고리 ---------- */
    const hook = new THREE.Shape(); { const o = .72, i = .5, a = .62; hook.absarc(0, 0, o, -HP + a, -HP - a + Math.PI * 2, false); hook.absarc(0, 0, i, -HP - a + Math.PI * 2, -HP + a, true); }
    const ringGeo = new THREE.ExtrudeGeometry(hook, { depth: .8, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -.4).rotateX(-HP).rotateX(Math.PI);
    for (const x of [4, 18.5, 23, 30, 33.5, 38, 41.5]) {
      add(new K.RoundedBoxGeometry(1.7, 1.7, .26, 1, .1), grey, x, y - 1.45, -31.12); add(new THREE.BoxGeometry(.8, .7, 1.1), grey, x, y - 1.85, -31.7);
      const h = add(ringGeo, grey, x, y - 1.9, -32.86); h.rotation.x = -.3;
    }
    return { group: K.weld(g) };
  };
})();
