/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 지도의 책상 위 물건: 클립보드. 단위 1 = 1cm, 원점은 바닥 한가운데, +z 가 보는 쪽 */
(function () {
  const P3 = window.P3 = window.P3 || {};
  const HP = Math.PI / 2, RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, soft = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

  /* ---------------- 모양 도구 ---------------- */
  /* 점 수가 같은 고리들을 아래·바깥 → 위·안으로 잇는다. 고리는 나아가는 쪽에서 볼 때 반시계 방향. 끝은 부채꼴로 막는다 */
  function skin(K, rings, { top = false, bottom = false } = {}) {
    const g = new K.THREE.BufferGeometry(), I = [], n = rings[0].length, last = (rings.length - 1) * n;
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < n; j++) { const a = k * n + j, b = k * n + (j + 1) % n; I.push(a, b, b + n, a, b + n, a + n); }
    for (let j = 1; j < n - 1; j++) { if (top) I.push(last, last + j, last + j + 1); if (bottom) I.push(0, j + 1, j); }
    g.setAttribute('position', new K.THREE.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /* u, v 를 0..1 로 훑는 면. at(u, v) → [x, y, z], v 가 커지면 앞(+z)으로 온다. uv 는 그림판의 네모 [x0, y0, x1, y1] */
  function sheet(K, nu, nv, at, uv) {
    const P = [], T = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; P.push(...at(u, v)); T.push(mix(uv[0], uv[2], u), 1 - mix(uv[1], uv[3], v)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, c = a + nu + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } }
    const g = new K.THREE.BufferGeometry(), F = K.THREE.Float32BufferAttribute; g.setAttribute('position', new F(P, 3)); g.setAttribute('uv', new F(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const mesh = (K, g, m) => { const o = new K.THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  /* ================ 클립보드 ================
   * 나무 판 + 종이 세 장 + 포스트잇 + 은색 집게. 집게가 물린 쪽이 먼 쪽(-z) */
  const BW = 23, Z0 = -14.8, Z1 = 16, BT = .6, PW = 19.6, PD = 26.9, PZ = -11.75, NOTE = 6.6, AW = PW + NOTE + 1; // 판, 종이, 포스트잇, 그림판 너비
  function wood(K) {
    const w = BW, h = Z1 - Z0, p = K.print(w, h, g => {
      g.fillStyle = '#8f6440'; g.fillRect(0, 0, w, h); const r = K.rng(11); g.lineCap = 'round';
      for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h * 1.4 - h * .4, l = 5 + r() * 18, k = (r() - .5) * .5; g.strokeStyle = r() < .6 ? `rgba(88,50,24,${.06 + r() * .16})` : `rgba(222,172,118,${.05 + r() * .14})`; g.lineWidth = .04 + r() * r() * .22; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + k, y + l * .33, x - k, y + l * .66, x + k * .6, y + l); g.stroke(); }
    }, { res: 26 }), map = p.material.map; p.geometry.dispose(); p.material.dispose(); return map;
  }
  /* 종이와 포스트잇을 한 장에 그린다: 왼쪽 = 맨 위 종이, 오른쪽 위 = 포스트잇, 오른쪽 아래 = 아래에 깔린 종이의 색 */
  function page(K) {
    const p = K.print(AW, PD, g => {
      const r = K.rng(23), bar = (x, y, w, h, c, q = h / 2) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
      g.fillStyle = '#f1ede4'; g.fillRect(0, 0, AW, PD); g.save(); g.translate(0, -1.25);
      bar(1.7, 4.7, 11.2, 1.7, '#474b63', .3); bar(1.7, 7.15, 6.2, .45, '#a9acb4');
      bar(6.42, 9.9, 6.06, 1.64, '#ffd61a', .22); bar(1.3, 15.02, 17, 1.6, '#a2d5f7', .22); // 형광펜: 낱말 하나(노랑), 줄 하나(하늘)
      const line = (y, x1, c = '#80848f') => { let x = 1.7; while (x < x1 - .8) { const w = Math.min(x1 - x, 1.5 + r() * 3); bar(x, y, w, .6, c, .16); x += w + .42; } };
      line(8.72, 17.9); bar(1.7, 10.42, 2.6, .6, '#80848f', .16); bar(4.72, 10.42, 1.5, .6, '#80848f', .16); bar(6.9, 10.42, 5.1, .56, '#4a4636', .16); bar(12.8, 10.42, 2.9, .6, '#80848f', .16); bar(16.1, 10.42, 1.8, .6, '#80848f', .16);
      line(12.12, 13); line(15.52, 17.8, '#4f6b86'); line(17.22, 17.9); line(18.92, 10.2); line(20.62, 10.6); line(22.32, 9.8); line(24.02, 10.6); line(25.72, 10.2); g.restore();
      const x = PW + .7; g.fillStyle = '#f3e4a0'; g.fillRect(PW + .5, 0, NOTE + .5, NOTE + .3); const s = g.createLinearGradient(0, 0, 0, NOTE); s.addColorStop(0, 'rgba(190,150,50,.16)'); s.addColorStop(.2, 'rgba(190,150,50,0)'); g.fillStyle = s; g.fillRect(PW + .5, 0, NOTE + .5, NOTE);
      g.strokeStyle = '#6a5a3a'; g.lineWidth = .3; g.lineCap = g.lineJoin = 'round'; for (const [y, l] of [[1.9, 4.6], [3.3, 4], [4.7, 2.4]]) { g.beginPath(); g.moveTo(x + .9, y); for (let q = .5; q <= l; q += .5) g.quadraticCurveTo(x + .9 + q - .25, y + (r() - .5) * .5, x + .9 + q, y + (r() - .5) * .16); g.stroke(); }
      g.fillStyle = '#d3ccbd'; g.fillRect(PW + .5, 9, NOTE + .5, PD - 9);
    }, { res: 44 }), map = p.material.map; p.geometry.dispose(); p.material.dispose(); return map;
  }
  /* 옆모습 [z, 높이] 를 따라 휜 철판. 뒤(-z) → 앞으로 잇는다. shape(z) → [너비, 가운데 솟음], tip = 뒤 끝의 둥글기 */
  function plate(K, pts, t, seg, tip, shape) {
    const V3 = K.THREE.Vector3, curve = new K.THREE.CatmullRomCurve3(pts.map(p => new V3(0, p[1], p[0])), false, 'centripetal'), L = curve.getLength(), c = new V3(), d = new V3(), rings = [];
    for (const k of [...[0, .015, .05, .12, .22, .36, .55, .78].map(k => k * tip / L), ...Array.from({ length: seg + 1 }, (_, i) => tip / L + (1 - tip / L) * i / seg)]) {
      curve.getPointAt(k, c); curve.getTangentAt(k, d); const s = k * L, [wide, a] = shape(c.z), w = wide / 2 - (s < tip ? tip - Math.sqrt(tip * tip - (tip - s) ** 2) : 0), q = t / 2, at = (x, o) => [x, c.y + d.z * o - a * (x / w) ** 2, c.z - d.y * o], ring = [at(w, 0)];
      for (let j = 0; j <= 10; j++) ring.push(at((w - q) * (1 - j / 5), q)); ring.push(at(-w, 0)); for (let j = 0; j <= 4; j++) ring.push(at((w - q) * (j / 2 - 1), -q)); rings.push(ring);
    }
    return skin(K, rings, { top: true, bottom: true });
  }
  function clip(K) {
    const { THREE } = K, y = BT, AZ = -12.75, AY = y + .86, STEEL = '#c2c7cf', SPRING = '#9298a3', out = [], add = (g, c) => out.push(K.paint(g, c));
    // 받침판과 납작못
    { const s = K.rounded([[-6.1, 11.2, .3], [6.1, 11.2, .3], [6.1, 14.5, .7], [-6.1, 14.5, .7]]); add(new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelOffset: -.07, bevelSegments: 2, curveSegments: 5 }).rotateX(-HP).translate(0, y + .05, 0), STEEL); }
    for (const x of [-5.25, 5.25]) add(new THREE.SphereGeometry(.42, 16, 5, 0, Math.PI * 2, 0, HP).scale(1, .5, 1).translate(x, y + .18, -13.7), '#eceef2');
    // 받침판에서 접어 올린 귀, 축, 용수철
    for (const x of [-4.55, 4.55]) { const s = new THREE.Shape(); s.moveTo(-.85, 0); s.lineTo(.85, 0); s.lineTo(.55, .8); s.absarc(0, .76, .55, 0, Math.PI); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelOffset: -.04, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -.05).rotateY(HP).translate(x, y + .1, AZ), STEEL); add(new THREE.CylinderGeometry(.2, .26, .16, 14).rotateZ(-Math.sign(x) * HP).translate(x + Math.sign(x) * .16, AY, AZ), '#eceef2'); }
    { const p = [], n = 23, L = 8.7; for (let i = 0; i < n; i++) for (const [k, r] of [[.05, .33], [.32, .43], [.68, .43]]) p.push(new THREE.Vector2(r, -L / 2 + (i + k) * L / n)); add(new THREE.LatheGeometry(p, 12).rotateZ(HP).translate(0, AY, AZ), SPRING); }
    // 손잡이와 턱이 한 장으로 이어진 철판: 끝은 둥글고, 축을 넘어가며 넓어져 종이를 누르고, 앞 끝은 말려 올라간다
    add(plate(K, [[-16, 3.02], [-14.5, 2.56], [-13, 2.28], [-11.9, 1.68], [-11, 1.02], [-10.5, .97], [-10.12, 1.3]], .13, 28, 1.3, z => { const k = soft((z + 13.35) / 2); return [mix(5.8, 12.4, k), mix(.2, 0, k)]; }), STEEL);
    return out;
  }
  P3.clipboard = function (K) {
    const { THREE } = K, group = new THREE.Group(), D = Z1 - Z0, zc = (Z0 + Z1) / 2;
    // 나무 판: 모서리를 둥글게 깎았다
    const s = K.rounded([[-BW / 2, -D / 2, 1.7], [BW / 2, -D / 2, 1.7], [BW / 2, D / 2, 1.7], [-BW / 2, D / 2, 1.7]]), b = new THREE.ExtrudeGeometry(s, { depth: BT - .3, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelOffset: -.15, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, .15).rotateX(-HP);
    { const P = b.attributes.position, U = b.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / BW + .5, .5 - P.getZ(i) / D); } b.translate(0, 0, zc);
    group.add(mesh(K, b, new THREE.MeshStandardMaterial({ map: wood(K), roughness: .58 })));
    // 종이: 집게를 중심으로 조금씩 벌어진 세 장. 맨 위 장은 앞쪽 모서리가 살짝 들린다
    const list = [], blank = [(PW + 1) / AW, .5, (AW - .5) / AW, .9], paper = (y, a, dx, curl, uv) => {
      const c = Math.cos(a * RAD), n = Math.sin(a * RAD), lift = (u, v) => curl * (.95 * soft((v - .8) / .2 * .62 + (.2 - u) / .2 * .5 - .12) + .1 * soft((v - .6) / .4)), at = (u, v, o = 0) => { const x = (u - .5) * PW, z = v * PD; return [x * c + z * n + dx, y + lift(u, v) - o, z * c - x * n + PZ]; };
      const [nu, nv] = curl ? [14, 18] : [1, 1]; list.push(sheet(K, nu, nv, at, uv));
      for (const [m, f] of [[nu, (k, o) => at(k, 1, o)], [nv, (k, o) => at(0, k, o)], [nv, (k, o) => at(1, 1 - k, o)]]) list.push(sheet(K, m, 1, (k, o) => f(k, o * .07), blank)); // 종이 두께
    };
    paper(BT + .08, -1.7, .1, 0, blank); paper(BT + .16, 1.5, -.1, 0, blank); paper(BT + .25, 0, 0, 1, [0, 0, PW / AW, 1]);
    // 포스트잇: 위쪽만 붙어 있어 아래 끝이 말려 올라온다
    { const a = -5 * RAD, x0 = (PW + .7) / AW; list.push(sheet(K, 8, 10, (u, v) => { const x = (u - .5) * NOTE, z = (v - .5) * NOTE, k = Math.max(0, v - .45) / .55; return [5.2 + x * Math.cos(a) + z * Math.sin(a), BT + .3 + .1 * v + k ** 2.4 * (.55 + .35 * u), 9.6 + z * Math.cos(a) - x * Math.sin(a) - k ** 3 * .25]; }, [x0, 0, x0 + NOTE / AW, NOTE / PD])); }
    group.add(mesh(K, K.mergeGeometries(list), new THREE.MeshStandardMaterial({ map: page(K), roughness: .82, side: THREE.DoubleSide })));
    group.add(K.fuse(clip(K), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .78 })));
    return { group };
  };
})();
