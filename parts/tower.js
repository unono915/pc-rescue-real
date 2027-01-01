/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 본체: 미들 타워. 폭 19 × 높이 37 × 깊이 40 cm, 원점은 바닥 한가운데, 앞이 +z, 뒤판이 -z.
 * 뒤판 배치(뒤에서 볼 때 왼쪽이 +x): 위 = 파워, 왼쪽 = 메인보드 단자판, 오른쪽 = 배기 팬, 아래 = 확장 슬롯(그래픽카드) */
(function () {
  const P3 = window.P3 = window.P3 || {};
  P3.tower = function (K) {
    const { THREE } = K, R = Math.PI / 2, group = new THREE.Group(), C = new THREE.Color();

    /* ---------- 재질: 색은 꼭짓점에 담고, 질감이 다른 것만 나눈다 ---------- */
    const std = (roughness, metalness, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...o });
    const grain = K.bake(256, [[3, 5, 5, 3], [8, 3, 90, 2]], (i, u, v, f) => { const t = 238 + f[0][i] * 8 + f[1][i] * 9; return [t, t, t, .5]; }).map; grain.repeat.set(.085, .085);
    const MAT = {
      coat: std(.86, 0),                                              // 분체 도장 강판, 검은 플라스틱, 고무
      sheet: std(.44, .34, { map: grain }),                            // 아연도금 강판, 단자판
      metal: std(.27, .78),                                            // 도금 쇠: 단자 테두리, 나사, 철망
      plas: std(.42, 0),                                               // 색 플라스틱, 금색 접점, 팬 날개
      dark: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })   // 구멍 속: 안으로 갈수록 어두워진다
    };
    /* 같은 재질끼리 한 메시로 모은다. 얇은 철판과 날개는 제 그림자가 제 앞면에 얼룩지므로 그림자를 드리우지 않는다(바닥 그림자는 겉 상자가 맡는다). color 는 색 하나 또는 (x,y,z) => 색 */
    const kit = () => {
      const by = {};
      return {
        add(mat, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
          let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups();
          const n = g.attributes.position.count, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), P = g.attributes.position; if (typeof color !== 'function') C.set(color);
          for (let i = 0; i < n; i++) { if (typeof color === 'function') C.set(color(P.getX(i), P.getY(i), P.getZ(i))); col.set([C.r, C.g, C.b], i * 3); }
          if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
          const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i)), X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); uv.set(c >= a && c >= b ? [X, Y] : a >= b ? [Z, Y] : [X, Z], i * 2); }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); (by[mat] = by[mat] || []).push(g);
        },
        build(into) { for (const k in by) { const m = new THREE.Mesh(K.mergeGeometries(by[k]), MAT[k]); m.castShadow = k === 'coat' || k === 'metal'; m.receiveShadow = k !== 'plas'; m.name = k; into.add(m); } return into; }
      };
    };

    /* ---------- 모양 ---------- */
    const rect = (x, y, w, h, r = .1) => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]];
    const span = (x0, y0, x1, y1, r) => rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, r);
    const shape = p => K.rounded(p, THREE.Shape), hole = p => K.rounded(p, THREE.Path);
    const disc = (r, x = 0, y = 0, S = THREE.Path, n = 32) => new S(Array.from({ length: n }, (_, i) => new THREE.Vector2(x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r)));
    /* 두께 d 의 판. z 0 → d, 앞뒤 모서리를 b 만큼 깎아 빛을 받게 한다 */
    const slab = (outer, d, b = .04, holes = [], { seg = 1, curve = 4 } = {}) => { const s = Array.isArray(outer) ? shape(outer) : outer; s.holes.push(...holes); return new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: curve }).translate(0, 0, b); };
    const bx = (w, h, d, r = .05, s = 1) => r ? new K.RoundedBoxGeometry(w, h, d, s, r) : new THREE.BoxGeometry(w, h, d);
    const rod = (r, h, s = 16, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s).rotateX(R);
    /* 구멍 속: 윤곽을 따라 안으로 들어가는 벽과 바닥 */
    const well = (s, d, z0 = .02, cs = 5) => {
      const p = s.getPoints(cs), pos = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; pos.push(a.x, a.y, z0, b.x, b.y, z0, b.x, b.y, d, a.x, a.y, z0, b.x, b.y, d, a.x, a.y, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const cap = new THREE.ShapeGeometry(s, cs).toNonIndexed().translate(0, 0, d); cap.deleteAttribute('uv'); return K.mergeGeometries([g, cap]);
    };
    const depthTint = (from, d, to = '#060607') => { const a = new THREE.Color(from), b = new THREE.Color(to); return (x, y, z) => a.clone().lerp(b, Math.min(1, Math.sqrt(Math.max(0, z) / d))); };

    /* ---------- 글자: 여러 조각을 한 장에 모아 그린다. back 이면 뒤에서 읽힌다 ---------- */
    const decals = (items, res = 84) => {
      const W = Math.max(...items.map(i => i.w)), H = items.reduce((a, i) => a + i.h, 0); let top = 0; const geo = [];
      const m = K.print(W, H, g => { for (const i of items) { g.save(); g.translate(0, top); i.draw(g, i.w, i.h); g.restore(); i.v = top; top += i.h; } }, { res });
      for (const i of items) { const q = new THREE.PlaneGeometry(i.w, i.h), uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) * i.w / W, 1 - (i.v + (1 - uv.getY(k)) * i.h) / H); if (i.tilt) q.rotateZ(i.tilt); if (i.back !== false) q.rotateY(Math.PI); geo.push(q.translate(i.x, i.y, i.z)); }
      m.geometry.dispose(); m.geometry = K.mergeGeometries(geo); return m;
    };
    const INK = '#1f2127', fit = (g, s, size, w) => { g.save(); g.font = `800 100px ${K.FONT}`; const k = g.measureText(s).width / 100; g.restore(); return Math.min(size, (w - .06) / k); };
    /* left = 뒤에서 볼 때 글자가 시작하는 자리(+x 쪽) */
    const word = (s, left, y, w, size, z, color = INK) => ({ w, h: size * 1.2, x: left - w / 2, y, z, draw: (g, W, H) => K.write(g, s, .03, H / 2, fit(g, s, size, W), color) });
    const wordC = (s, x, y, w, size, z, color = INK) => ({ w, h: size * 1.2, x, y, z, draw: (g, W, H) => K.write(g, s, W / 2, H / 2, fit(g, s, size, W), color, 'center') });

    /* ---------- 단자 자리 (장면이 쓰는 값) ---------- */
    const Z = -20.3, ports = {}, port = (id, x, y, roll, kind) => { ports[id] = { p: [x, y, Z], n: [0, 0, -1], roll, kind }; };
    port('mb-usb1', 7.3, 26.1, R, 'usb'); port('mb-usb2', 5.2, 26.1, R, 'usb'); port('mb-usb3', 7.3, 23, R, 'usb'); port('mb-usb4', 5.2, 23, R, 'usb');
    port('mb-lan', 6.25, 19.5, R, 'lan'); port('mb-hdmi', 6.25, 15.9, R, 'hdmi'); port('jack-green', 6.25, 12.9, 0, 'jack'); port('jack-pink', 6.25, 10.8, 0, 'jack');
    port('pc-power', -3.6, 32.6, 0, 'pc-power'); port('gpu-hdmi', 5.6, 5.4, 0, 'hdmi'); port('gpu-dp', 1.9, 5.4, 0, 'dp');

    /* 단자 윤곽(단자 좌표). 랜 단자는 걸쇠가 들어가는 홈이 +y 쪽에 있다 */
    const LANHOLE = (k = 0) => [[-.8 - k, -.6 - k, .05], [.8 + k, -.6 - k, .05], [.8 + k, .6 + k, .05], [.31 + k, .6 + k, .03], [.31 + k, .8 + k, .05], [-.31 - k, .8 + k, .05], [-.31 - k, .6 + k, .03], [-.8 - k, .6 + k, .05]];
    const outline = (kind, grow, r = .09) => kind === 'lan' ? rect(0, .1, 1.9 + (grow - .2) * 2, 1.7 + (grow - .2) * 2, .1) : P3.CONN[kind].shell.map(([x, y]) => [x + Math.sign(x) * grow, y + Math.sign(y) * grow, r]);
    const cut = (id, grow) => { const { p, roll, kind } = ports[id], c = Math.cos(roll), s = Math.sin(roll); return kind === 'jack' ? disc(.5, p[0], p[1]) : hole(outline(kind, grow).map(([x, y, r]) => [p[0] + x * c - y * s, p[1] + x * s + y * c, r])); };
    /* 단자 하나: 테두리 + 깊은 속 + 혀와 접점. 단자 좌표 +z 가 안쪽 */
    const socket = (k, id) => {
      const { p, roll, kind } = ports[id], A = (m, g, c, x = 0, y = 0, z = 0) => k.add(m, g.clone().translate(x, y, z), c, ...p, 0, 0, roll), STEEL = '#e3e6ea', GOLD = '#e8b545', BLK = '#1d1e22';
      if (kind === 'jack') { A('plas', slab(disc(.57, 0, 0, THREE.Shape), .4, .08, [disc(.28)], { seg: 2 }), id === 'jack-green' ? '#57b884' : '#ef8fb0'); A('dark', well(disc(.265, 0, 0, THREE.Shape), 1.6, .1, 1), depthTint('#3c3d42', 1)); return; }
      if (kind === 'pc-power') {
        A('coat', slab(outline(kind, .36, .16), .45, .09, [hole(outline(kind, .1, .1))], { seg: 2 }), '#202125'); A('dark', well(shape(outline(kind, .085, .1)), 1.55, .1), depthTint('#2f3035', 1.3));
        for (const [x, y] of [[0, .3], [-.74, -.24], [.74, -.24]]) A('metal', bx(.2, .56, 1.15, .05), STEEL, x, y, .95); return;
      }
      if (kind === 'lan') {
        A('metal', slab(outline(kind, .2), .5, .05, [hole(LANHOLE())]), STEEL); A('dark', well(shape(LANHOLE(-.015)), 1.35, .08), depthTint('#4b4d53', 1));
        for (let i = 0; i < 8; i++) A('plas', bx(.075, .05, .95, 0).rotateX(-.42), GOLD, (i - 3.5) * .165, -.26, .62);       // 접점 8개: 바닥에서 비스듬히 올라온 스프링
        A('plas', bx(.38, .2, .1, .04), '#4c5b52', -.62, .8, 0); A('plas', bx(.38, .2, .1, .04), '#6a5b45', .62, .8, 0); return;
      }
      A('metal', slab(outline(kind, .18, .13), .5, .035, [hole(outline(kind, .07))]), STEEL); A('dark', well(shape(outline(kind, .055)), 1.35, .06), depthTint('#5a5c62', .9));
      if (kind === 'usb') { A('plas', bx(1.2, .22, 1.1, .04), '#2f6fe0', 0, .13, .72); [-.42, -.14, .14, .42].forEach(x => A('plas', bx(.15, .05, .9, 0), GOLD, x, 0, .66)); }
      else { const w = kind === 'dp' ? 1.5 : 1.36; A('plas', bx(w, .2, .95, .04), BLK, 0, .02, .75); for (let i = 0; i < 9; i++) A('plas', bx(.07, .24, .7, 0), GOLD, (i - 4) * w / 10, .02, .64); }
    };

    /* 십자 나사: 앞면이 -z 를 본다 */
    const screwAt = (k, x, y, z, r = .32) => { k.add('metal', rod(r, .2, 18, r * .8).rotateY(Math.PI), '#dfe2e6', x, y, z - .1); for (const a of [.4, .4 + R]) k.add('dark', new THREE.PlaneGeometry(r * 1.05, r * .24).rotateZ(a), '#4a4c52', x, y, z - .206); };
    /* 구멍 무늬: 살짝 띄운 어두운 면. 아래가 밝아 뚫린 판처럼 보인다 */
    const hexVent = (k, x, y, z, r) => k.add('dark', new THREE.CircleGeometry(r, 6).rotateZ(R / 3), (a, b) => b < -r * .8 ? '#43454a' : '#141518', x, y, z);
    const slit = (k, x, y, z, w, h) => { const g = new THREE.ShapeGeometry(shape(rect(0, 0, w, h, h / 2)), 3); k.add('dark', g, '#f4f6f8', x, y - .035, z + .004); k.add('dark', g, '#17181b', x, y, z); };

    /* ================= 겉 상자 ================= */
    const B = kit(), COAT = '#2a2b30', IN = '#0a0a0c';
    B.add('coat', bx(18.4, 34.9, 34.8, 0), IN, 0, 18.75, .2);                                   // 속(빛이 새지 않는 검은 상자)
    B.add('coat', bx(19, 1, 37.56, .26, 3), COAT, 0, 36.43, -1.42);                             // 윗판
    B.add('coat', bx(19, .6, 37.56, .16, 2), COAT, 0, 1.2, -1.42);                              // 바닥판
    for (const s of [1, -1]) {
      B.add('coat', slab(rect(0, 0, 37.3, 34.32, .2), .4, .08, [], { seg: 2 }), COAT, s * 9.5, 18.7, -1.4, 0, -s * R);                    // 옆판
      B.add('coat', slab(rect(0, 0, 30, 27, 1.7), .3, .14, [], { seg: 3, curve: 8 }), COAT, s * 9.63, 18.7, -1.2, 0, -s * R);              // 눌러 돋운 면
      B.add('coat', slab(rect(0, 0, .9, 34.32, .12), .6, .07, [], { seg: 2 }), COAT, s * 9.04, 18.7, -20.2);                               // 뒤로 접힌 옆판 날개
      for (const y of [33.6, 4.6]) { // 손으로 돌리는 나사
        B.add('metal', slab(K.splineShape(14, .405, .45), .5, .06), '#d9dce1', s * 9.04, y, -20.72); B.add('metal', rod(.3, .06, 18), '#eef0f3', s * 9.04, y, -20.73); B.add('metal', rod(.5, .06, 20), '#c4c8ce', s * 9.04, y, -20.22);
        for (const a of [.3, .3 + R]) B.add('dark', new THREE.PlaneGeometry(.36, .08).rotateZ(a), '#4a4c52', s * 9.04, y, -20.765);
      }
      for (const z of [15, -15.5]) B.add('coat', K.turned([[0, 0], [1.05, 0, .1], [1.2, .95], [0, .95]], 22), '#1b1c1f', s * 7.4, 0, z);   // 고무 발
    }

    /* ================= 앞판 ================= */
    const FRONT = '#2c2d32', FACE = '#313237';
    B.add('coat', slab(rect(0, 18.95, 19, 36, .75), 2.55, .26, [hole(rect(0, 18.95, 17.5, 34.5, .45))], { seg: 4, curve: 6 }), FRONT, 0, 0, 17.5);
    B.add('coat', slab(rect(0, 18.95, 17.34, 34.34, .4), .7, .07, [hole(rect(0, 33.9, 14.7, 1.8, .16)), disc(1.65, 0, 30, THREE.Path, 56), hole(rect(0, 12.9, 14.6, 18.4, .5)), hole(rect(-2.35, 26.5, 1.3, .56, .06)), hole(rect(-.55, 26.5, 1.3, .56, .06)), disc(.3, 1.15, 26.5), disc(.3, 2.35, 26.5)], { seg: 2, curve: 5 }), FACE, 0, 0, 19.28);
    B.add('dark', new THREE.PlaneGeometry(17.4, 34.4), '#08080a', 0, 18.95, 18.9);
    // DVD 드라이브: 쟁반 앞면, 이음새, 꺼냄 단추, 비상 구멍
    B.add('coat', slab(rect(0, 33.9, 14.56, 1.66, .13), .5, .06, [], { seg: 2 }), '#2a2b2f', 0, 0, 19.52);
    B.add('dark', new THREE.PlaneGeometry(14.3, .05), '#0d0d0f', 0, 33.42, 20.025);
    B.add('coat', slab(rect(5.95, 33.86, 1.35, .46, .1), .16, .05, [], { seg: 2 }), '#45474d', 0, 0, 19.98); B.add('dark', new THREE.CircleGeometry(.07, 10), '#050506', 4.55, 33.86, 20.03); B.add('plas', bx(.42, .12, .04, 0), '#5d6167', 3.7, 33.86, 20.02);
    // 앞쪽 USB 2개와 소리 구멍 2개
    for (const x of [-2.35, -.55]) { B.add('plas', bx(.96, .15, .5, .03), '#2b539e', x, 26.58, 19.6); B.add('metal', slab(rect(x, 26.5, 1.27, .53, .06), .3, .02, [hole(rect(x, 26.5, 1.13, .4, .05))]), '#c9ccd2', 0, 0, 19.62); }
    for (const x of [1.15, 2.35]) B.add('metal', slab(disc(.28, x, 26.5, THREE.Shape), .3, .03, [disc(.17, x, 26.5)], {}), '#aeb2b9', 0, 0, 19.66);
    // 전원 버튼 둘레와 불빛 둘레
    B.add('metal', K.turned([[1.28, 0], [1.6, 0], [1.6, .42, .1], [1.28, .42, .08], [1.28, 0]], 48).rotateX(R), '#a9adb5', 0, 30, 19.9);
    B.add('coat', K.turned([[.3, 0], [.5, 0], [.5, .12, .05], [.3, .12, .04], [.3, 0]], 28).rotateX(R), '#1c1d20', 5.4, 30, 19.95);

    // 아래쪽 흡기 망: 잔구멍은 반복 무늬로 그려 멀리서도 어른거리지 않는다
    const pitch = .56, tile = document.createElement('canvas'); tile.width = 128; tile.height = 222; {
      const g = tile.getContext('2d'); g.fillStyle = '#34353a'; g.fillRect(0, 0, 128, 222);
      for (const [x, y] of [[64, 55.5], [0, 166.5], [128, 166.5]]) { g.fillStyle = '#4b4d54'; g.beginPath(); g.arc(x, y + 3, 45, 0, 7); g.fill(); g.fillStyle = '#0b0b0d'; g.beginPath(); g.arc(x, y - 1, 43, 0, 7); g.fill(); }
    }
    const meshTex = new THREE.CanvasTexture(tile); meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.colorSpace = THREE.SRGBColorSpace; meshTex.anisotropy = 8; meshTex.repeat.set(14.7 / pitch, 18.5 / (pitch * Math.sqrt(3)));
    const intake = new THREE.Mesh(new THREE.PlaneGeometry(14.7, 18.5), new THREE.MeshStandardMaterial({ map: meshTex, roughness: .62, metalness: .1 })); intake.position.set(0, 12.9, 19.62); intake.receiveShadow = true; group.add(intake);

    /* ================= 뒤판 ================= */
    const ZINC = '#d3d7dc', FX = -3.6, FY = 19.5;
    B.add('sheet', slab(rect(0, 18.7, 17.12, 34.4, .15), .16, .03, [disc(4.6, FX, FY, THREE.Path, 56), hole(span(-4.8, 1.68, 8.25, 7.66, .2)), hole(span(2.3, 9.9, 8.05, 27.9, .1)), hole(span(-8, 28.9, 4.2, 35.4, .1))], {}), ZINC, 0, 0, -20);
    B.add('sheet', slab(rect(0, 18.7, 17.12, 34.4, .15), .2, .06, [hole(rect(0, 18.7, 16.86, 34.12, .12))], { seg: 2 }), ZINC, 0, 0, -20.15);          // 접힌 테두리
    const seam = (x0, y0, x1, y1) => { const s = shape(span(x0 - .07, y0 - .07, x1 + .07, y1 + .07, .2)); s.holes.push(hole(span(x0 + .1, y0 + .1, x1 - .1, y1 - .1, .1))); B.add('dark', new THREE.ShapeGeometry(s, 4), '#2c2e33', 0, 0, -20.012); };

    // 파워(전원 공급 장치): 따로 끼운 판, 나사 4개, 벌집 구멍, 3구 단자, 스위치
    seam(-8.24, 28.62, 4.5, 35.76);
    { const g = slab(span(-8.24, 28.62, 4.5, 35.76, .18), .2, .05, [cut('pc-power', .3), hole(rect(-7.2, 32.6, 1.6, 2.7, .1))], { seg: 2 }); B.add('sheet', g, '#bfc4ca', 0, 0, -20.17); }
    for (const [x, y] of [[-7.9, 35.4], [4.12, 35.4], [4.12, 29], [-7.9, 29]]) screwAt(B, x, y, -20.17, .26);
    for (let r = 0; r < 11; r++) for (let c = 0; c < 9; c++) { const x = -1.32 + c * .58 + (r % 2) * .29, y = 29.7 + r * .5; if (x > 3.75 || ((r === 0 || r === 10) && (c < 1 || x > 3.1))) continue; hexVent(B, x, y, -20.185, .27); }
    socket(B, 'pc-power');
    B.add('coat', slab(rect(-7.3, 32.6, 1.72, 2.85, .16), .42, .08, [hole(rect(-7.3, 32.6, 1.3, 2.36, .08))], { seg: 2 }), '#202125', 0, 0, -20.32); B.add('dark', new THREE.PlaneGeometry(1.5, 2.5), '#08080a', -7.3, 32.6, -19.95);

    // 메인보드 단자판
    seam(2, 9.6, 8.28, 28.2);
    const onBoard = Object.keys(ports).filter(i => /^(mb|jack)/.test(i));
    B.add('sheet', slab(span(2, 9.6, 8.28, 28.2, .15), .18, .05, onBoard.map(i => cut(i, .1)), { seg: 2 }), '#f3f5f7', 0, 0, -20.16); onBoard.forEach(i => socket(B, i));

    // 배기 팬: 날개 7장, 둥근 철망, 나사 4개
    B.add('dark', well(disc(4.6, 0, 0, THREE.Shape, 56), 2.4, .1, 1), depthTint('#4a4c52', 1.8, '#0b0b0d'), FX, FY, -20);
    B.add('plas', K.turned([[0, 0], [1.5, 0], [1.5, .9, .14], [0, .9]], 36).rotateX(-R), '#2c2d32', FX, FY, -18.3);
    { const pos = [], nr = 6, nt = 4, at = (i, j) => { const r = 1.42 + (4.38 - 1.42) * i / nr, t = j / nt, a = .16 * (r - 1.4) + (t - .5) * (.86 - .05 * r), z = (t - .5) * 1.15 + .12 * Math.sin(t * Math.PI); return [Math.cos(a) * r, Math.sin(a) * r, z]; };
      const idx = [], M = nt + 1; for (const side of [0, 1]) { const o = pos.length / 3; for (let i = 0; i <= nr; i++) for (let j = 0; j <= nt; j++) { const p = at(i, j); pos.push(p[0], p[1], p[2] + side * .1); } for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const a = o + i * M + j, b = a + M; side ? idx.push(a, b + 1, b, a, a + 1, b + 1) : idx.push(a, b, b + 1, a, b + 1, a + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); for (let k = 0; k < 7; k++) B.add('plas', g, '#5b5e66', FX, FY, -18.7, 0, 0, k * Math.PI * 2 / 7 + .2); }
    for (const r of [.75, 1.6, 2.45, 3.3, 4.15]) B.add('metal', new THREE.TorusGeometry(r, .09, 6, 28 + Math.round(r * 6)), '#d9dce1', FX, FY, -20.24);
    B.add('metal', new THREE.TorusGeometry(4.85, .1, 6, 60), '#d9dce1', FX, FY, -20.12);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * R, c = Math.cos(a), s = Math.sin(a), sx = FX + c * 5.72, sy = FY + s * 5.72; B.add('metal', new THREE.CylinderGeometry(.09, .09, 4.62, 7).rotateZ(a - R), '#d9dce1', FX + c * 3.06, FY + s * 3.06, -20.11); B.add('metal', new THREE.TorusGeometry(.36, .09, 6, 16), '#d9dce1', sx, sy, -20.1); screwAt(B, sx, sy, -20.08, .3); }

    for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) for (const [c0, dy, dz] of [['#f4f6f8', -.03, .004], ['#17181b', 0, 0]]) B.add('dark', new THREE.CircleGeometry(.18, 14), c0, -7.55 + c * .68 + (r % 2) * .34, 10.3 + r * .62 + dy, -20.012 + dz);   // 바람 구멍

    // 확장 슬롯 3칸. 위 두 칸이 그래픽카드 자리
    B.add('dark', new THREE.PlaneGeometry(13.2, 6.4), '#0b0b0d', 1.7, 4.8, -19.2);
    const SLOT = [6.66, 4.66, 2.66], SX0 = -4.7, SX1 = 8.16;
    const cover = (k, y, h = 1.86) => { k.add('sheet', slab(span(SX0, y - h / 2, SX1, y + h / 2, .14), .14, .04), '#dfe2e6', 0, 0, -20.04); k.add('dark', new THREE.PlaneGeometry(.05, h - .1), '#83878e', -3.72, y, -20.05); for (let i = 0; i < 8; i++) slit(k, -2.5 + i * 1.33, y, -20.052, .98, .46); screwAt(k, -4.22, y, -20.04, .28); };
    cover(B, SLOT[2]);

    // 글자
    const LB = -20.172, LP = -20.182, LS = -20.012, X0 = 4.86, LW = 2.62;
    group.add(decals([
      word('메인보드', 8.25, 29.4, 3.6, .98, LS), word('USB', 4.3, 24.95, 2.2, .98, LB), word('랜선', X0, 19.5, LW, 1, LB), word('HDMI', X0, 15.9, LW, .96, LB), word('이어폰', X0, 12.9, LW, .96, LB), word('마이크', X0, 10.8, LW, .96, LB),
      wordC('전원', -3.6, 34.6, 2.4, 1, LP), wordC('스위치', -7.02, 34.5, 2.4, .84, LP)
    ]));
    B.build(group);

    /* ================= 그래픽카드 / 빈 슬롯 덮개 ================= */
    const G = kit(), gpu = new THREE.Group(), E = kit(), blank = new THREE.Group(), gy0 = SLOT[1] - .93, gy1 = SLOT[0] + .93, ym = 5.66;
    G.add('sheet', slab([[SX1, gy0, .14], [SX1, gy1, .14], [SX0, gy1, .14], [SX0, ym + .13, .1], [-3.95, ym + .13, .1], [-3.95, ym - .13, .1], [SX0, ym - .13, .1], [SX0, gy0, .14]], .16, .045, [cut('gpu-hdmi', .12), cut('gpu-dp', .12)], { seg: 2 }), '#e9ebee', 0, 0, -20.12);
    socket(G, 'gpu-hdmi'); socket(G, 'gpu-dp'); for (const i of [0, 1]) screwAt(G, -4.28, SLOT[i], -20.12, .28);
    for (let r = 0; r < 4; r++) slit(G, -1.5, 4.36 + r * .86, -20.135, 3, .4); G.build(gpu);
    gpu.add(decals([word('그래픽카드', 8.25, 8.72, 4.6, .98, LS), wordC('HDMI', 5.6, 6.82, 2.7, .92, -20.132), wordC('DP', 1.9, 6.82, 2, .92, -20.132)]));
    cover(E, SLOT[0]); cover(E, SLOT[1]); E.build(blank); blank.add(decals([word('그래픽카드 없음 (빈 칸 덮개)', 8.25, 8.72, 11, .98, LS)])); blank.visible = false; group.add(gpu, blank);

    /* ================= 움직이는 것 ================= */
    // 전원 버튼
    const own = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: '#ff7a6b', emissiveIntensity: 0, ...o });
    const solo = (parts, mat) => { const m = new THREE.Mesh(K.mergeGeometries(parts.map(([g, c]) => K.paint(g, c))), mat); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
    const btn = solo([[K.turned([[0, 0], [1.2, 0], [1.2, .62, .14], [0, .62]], 56).rotateX(R), '#3b3d43'], [new THREE.RingGeometry(.44, .57, 40, 1, R + .62, Math.PI * 2 - 1.24).translate(0, -.04, .626), '#f1f2f4'], [new THREE.PlaneGeometry(.13, .56).translate(0, .33, .627), '#f1f2f4']], own()); btn.position.set(0, 30, 19.78);
    // 전원 불빛
    const led = new THREE.Mesh(new THREE.SphereGeometry(.31, 24, 10, 0, Math.PI * 2, 0, R).scale(1, .4, 1).rotateX(R), new THREE.MeshStandardMaterial({ color: '#2f4236', roughness: .25, emissive: '#1ee06a', emissiveIntensity: 0 })); led.position.set(5.4, 30, 19.99); group.add(led);
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; { const g = hc.getContext('2d'), l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(80,250,140,.75)'); l.addColorStop(.3, 'rgba(60,240,125,.26)'); l.addColorStop(1, 'rgba(60,240,120,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(5.4, 30, 20.16); halo.visible = false; halo.raycast = () => { }; group.add(halo);
    // 파워 스위치: 가운데가 꺾인 시소. I(켜짐)가 위, O(꺼짐)가 아래
    const TILT = .25, END = -1.13 * Math.tan(TILT), RZ = -20.23, half = (y, geo) => geo.rotateY(Math.PI).translate(0, 0, -.012).rotateX(y > 0 ? -TILT : TILT).translate(0, y, -Math.abs(y) * Math.tan(TILT));
    const rocker = solo([[K.profile([[0, 0], [END, 1.13], [.7, 1.0], [.7, -1.0], [END, -1.13]], 1.22, '#fff', { bevel: .05 }), '#2b2c31'], [half(.6, new THREE.PlaneGeometry(.15, .66)), '#ffffff'], [half(-.6, new THREE.RingGeometry(.23, .36, 32)), '#ffffff']], own({ roughness: .6 })); rocker.position.set(-7.3, 32.6, RZ);
    // 눌린 쪽 글자(켜짐 I, 꺼짐 O)는 또렷하게, 반대쪽은 흐리게: 멀리서도 켜졌는지 보인다
    const ink = rocker.geometry.attributes.color, nI = 6, nO = 32 * 6, marks = on => { for (let i = 0; i < nI + nO; i++) { C.set((i < nI) === on ? '#ffffff' : '#8a8d94'); ink.setXYZ(ink.count - nI - nO + i, C.r, C.g, C.b); } ink.needsUpdate = true; };

    /* ================= 실험용 번호와 고장 딱지 ================= */
    const USB = ['mb-usb1', 'mb-usb2', 'mb-usb3', 'mb-usb4'];
    const lab = decals(USB.map((id, i) => ({ w: 1.06, h: 1.06, x: ports[id].p[0] - 1.05, y: ports[id].p[1] + .86, z: -20.178, draw: (g, w) => { g.beginPath(); g.arc(w / 2, w / 2, .5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = .05; g.strokeStyle = '#a9adb4'; g.beginPath(); g.arc(w / 2, w / 2, .475, 0, 7); g.stroke(); K.write(g, i + 1, w / 2, w / 2, .84, INK, 'center'); } })), 110); lab.material.depthTest = false; lab.renderOrder = 4; lab.visible = false; group.add(lab);
    const tag = new THREE.Group(), TW = 1.95, TH = 1.16, card = new THREE.Mesh(bx(TW, TH, .07, .03), new THREE.MeshStandardMaterial({ color: '#ffa336', roughness: .6 })); card.castShadow = card.receiveShadow = true;
    const TEXT = decals([{ w: TW, h: TH, x: 0, y: 0, z: -.042, draw: (g, w, h) => { g.lineWidth = .05; g.strokeStyle = 'rgba(80,38,0,.55)'; g.strokeRect(.09, .09, w - .18, h - .18); K.write(g, '고장', w / 2, h / 2, fit(g, '고장', .94, w - .24), '#3b1c00', 'center'); } }], 110); tag.add(card, TEXT); tag.visible = false; group.add(tag);
    // 1·2번은 바로 위, 3번은 바로 아래, 4번은 오른쪽 아래에 붙인다(이웃 플러그와 겹치지 않는 자리)
    const TAG = { 'mb-usb1': [7.35, 28.1], 'mb-usb2': [4.95, 28.1], 'mb-usb3': [7.3, 21.4], 'mb-usb4': [3.15, 22.4] };

    const now = { gpu: true, psu: true, lab: false, tag: null }, REST = 19.78, pressed = { psu: 0 };
    const pose = () => { rocker.rotation.x = (now.psu ? 1 : -1) * TILT; rocker.position.z = RZ + pressed.psu * .07; };
    const set = s => { Object.assign(now, s); gpu.visible = now.gpu !== false; blank.visible = !gpu.visible; lab.visible = !!now.lab; const t = TAG[now.tag]; tag.visible = !!t; if (t) { tag.position.set(t[0], t[1], -20.21); tag.rotation.z = .05; } marks(!!now.psu); pose(); };
    set({});
    return {
      group, ports,
      hot: { pcPower: { p: [0, 30, 20.4], n: [0, 0, 1], r: 24 }, psu: { p: [-7.3, 32.6, -20.4], n: [0, 0, -1], r: 18 } },
      look: { gpu: [-3.6, 3.2, 8.6, 8], board: [2, 9.6, 9, 28.2] },
      led(v) { led.material.emissiveIntensity = v ? 1.35 : 0; halo.visible = !!v; },
      press(id, k) { if (id === 'pcPower') btn.position.z = REST - k * .24; else if (id === 'psu') { pressed.psu = k; pose(); } },
      glow(id, v) { const m = id === 'pcPower' ? btn : id === 'psu' ? rocker : null; if (m) m.material.emissiveIntensity = v ? (id === 'psu' ? .3 : .38) : 0; },
      set
    };
  };
})();
