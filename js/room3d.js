/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) */
/* 딸깍! PC 구조대 — 햇빛 드는 학교 컴퓨터실. 출동하는 책상도, 구역 지도의 자리 여덟 개도 이 방 안에 있다.
 *
 * 방의 빛(창으로 든 해, 천장 등, 벽과 바닥에서 되비친 빛, 책상 밑 그늘)은 미리 계산해 그림으로 구워 두었다(lib/room.js, tools/room/).
 * 여기서는 그 그림을 진짜 치수의 벽·바닥·옆자리 책상에 붙여 그리기만 하므로, 어느 쪽으로 돌려 봐도 이어지고 느린 컴퓨터에서도 가볍다.
 *  - 먼 곳: 작게 그려서 사진처럼 흐리게 한 뒤 맨 뒤에 깐다 (초점은 늘 주인공에)
 *  - 가까운 바닥: 또렷하게 덧그리고, 멀어지면서 흐린 바닥으로 스며든다. 가장 가까운 가구(265cm)에 닿기 전에 끝나야 한다
 *  - 구역 지도는 방 자체가 주인공이라 흐리지 않고 통째로 그린다(drawAll)
 * 단위 1 = 1cm, 좌표는 책상 장면과 같다. */
(function () {
  'use strict';
  const K = window.K3; if (!K || !K.ROOM) return;
  const { THREE } = K, R = K.ROOM, [X0, X1, Z0, Z1, HH] = R.box, bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const ROOM = window.ROOM3 = { ready: null };
  let env = null, tex = {}, scene, parts = {}, rt = [], quad, passes, cam1;

  /* ---------- 바닥: 타일 무늬 × 구운 빛 + 창이 비친 은은한 윤기 ---------- */
  const FLOOR_V = 'varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
  const FLOOR_F = `
    #define ENVMAP_TYPE_CUBE_UV
    #include <common>
    #include <cube_uv_reflection_fragment>
    uniform sampler2D tile, light, envMap, deco; uniform float range, gain, gloss; uniform vec4 fade, box; varying vec3 vP;
    void main(){
      vec2 l = vec2((vP.x - (${X0}.)) / ${X1 - X0}., 1. - (vP.z - (${Z0}.)) / ${Z1 - Z0}.);
      vec3 L = texture2D(light, l).rgb * range, V = normalize(cameraPosition - vP), A = texture2D(tile, vP.xz / 120.).rgb;
      if (box.z > 0.) { vec2 q = (vP.xz - box.xy) / box.zw; A *= texture2D(deco, vec2(q.x, 1. - q.y)).rgb; }   // 바닥에 붙인 안내 테이프
      vec3 o = clamp(vP, vec3(${X0 + 1}., 0., ${Z0 + 1}.), vec3(${X1 - 1}., 0., ${Z1 - 1}.)), d = reflect(-V, vec3(0., 1., 0.)), far = (mix(vec3(${X0}., 0., ${Z0}.), vec3(${X1}., ${HH}., ${Z1}.), step(0., d)) - o) / (d + 1e-5); float t = min(min(far.x, far.y), far.z);
      float F = .03 + .5 * pow(1. - max(V.y, 0.), 4.), dim = smoothstep(.05, .4, L.g);
      L = min(L, 1.) + max(L - 1., 0.) * .62;                       // 햇빛이 든 자리도 타일이 보이게 누른다
      vec3 c = A * L * gain + textureCubeUV(envMap, normalize(o + d * t - vec3(5., 72., 6.)), .3).rgb * F * gloss * dim;
      float a = fade.w > 0. ? 1. - smoothstep(fade.z, fade.w, distance(vP.xz, fade.xy)) : 1.;
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const floors = {};
  function floorMat(light, near) {
    const h = env.image.height, mip = Math.log2(h) - 2;
    return new THREE.ShaderMaterial({ vertexShader: FLOOR_V, fragmentShader: FLOOR_F, transparent: near, depthWrite: !near, defines: { CUBEUV_TEXEL_WIDTH: 1 / (3 * Math.max(Math.pow(2, mip), 112)), CUBEUV_TEXEL_HEIGHT: 1 / h, CUBEUV_MAX_MIP: mip + '.0' },
      uniforms: { tile: { value: tex.tile }, light: { value: tex[light] }, envMap: { value: env }, range: { value: R.scale[light] }, gain: { value: ROOM.gain * (light === 'map' ? 1.12 : 1) }, gloss: { value: ROOM.gloss }, deco: { value: null }, box: { value: new THREE.Vector4() }, fade: { value: new THREE.Vector4(0, 0, 0, near ? 1 : 0) } } });
  }
  ROOM.gain = 1.3; ROOM.gloss = .7;

  /* ---------- 흐리게: 렌즈처럼 동그랗게 번지는 두 번의 훑기 ---------- */
  const FULL_V = 'varying vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (n, extra) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: !!extra, uniforms: { map: { value: null }, r: { value: new THREE.Vector2() } }, vertexShader: FULL_V, fragmentShader: n ? `
    uniform sampler2D map; uniform vec2 r; varying vec2 vU;
    void main(){ vec3 s = vec3(0.); for (int i = 0; i < ${n}; i++) { float k = (float(i) + .5) / ${n}., a = float(i) * 2.39996; s += min(texture2D(map, vU + vec2(cos(a), sin(a)) * sqrt(k) * r).rgb, vec3(3.)); } gl_FragColor = vec4(s / ${n}., 1.); }` : `
    #include <common>
    uniform sampler2D map; varying vec2 vU;
    void main(){ gl_FragColor = vec4(texture2D(map, vU).rgb, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (rand(gl_FragCoord.xy) - .5) / 200.; }` });

  function shell(k, o = {}) {
    const p = new Int16Array(bytes(R.geo[k].p)), u = new Uint16Array(bytes(R.geo[k].u)), g = new THREE.BufferGeometry(), f = new Float32Array(p.length); for (let i = 0; i < f.length; i++) f[i] = p[i] / 60;
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex[k], ...o })); m.material.color.setScalar(R.scale[k] * ROOM.gain); parts[k] = m; scene.add(m); return m;
  }

  /* 벽 위로 이어 붙이는 부분의 색: 벽 맨 윗줄을 넓게 고른 것. 한 줄을 그대로 늘이면 세로 줄무늬가 생긴다 */
  function above(im) {
    const n = 12, a = document.createElement('canvas'), o = document.createElement('canvas'), h = im.height, k = Math.max(2, Math.round(h * .008)), g = a.getContext('2d', { willReadFrequently: true }), q = o.getContext('2d'); a.width = im.width; a.height = k; o.width = n; o.height = 4;
    for (let i = 0; i < 4; i++) { g.drawImage(im, 0, Math.round(h * (1 - (i + .975) / 4)), im.width, k, 0, 0, im.width, k); for (let x = 0; x < n; x++) { const w = im.width / n | 0, d = g.getImageData(x * w, 0, w, k).data, s = [0, 0, 0]; for (let j = 0; j < d.length; j += 4) for (let c = 0; c < 3; c++) s[c] += d[j + c]; q.fillStyle = `rgb(${s.map(v => Math.round(v * 4 / d.length)).join()})`; q.fillRect(x, i, 1, 1); } }
    const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
  }

  function split(from, to, test) {
    const m = parts[from], g = m.geometry, P = g.attributes.position, U = g.attributes.uv, out = [[[], []], [[], []]];
    for (let i = 0; i < P.count; i += 3) { const [p, u] = out[+test((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3)]; for (let k = i; k < i + 3; k++) { p.push(P.getX(k), P.getY(k), P.getZ(k)); u.push(U.array[k * 2], U.array[k * 2 + 1]); } }
    out.forEach(([p, u], i) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(u), 2, true)); if (i) { parts[to] = new THREE.Mesh(q, m.material); scene.add(parts[to]); } else m.geometry = q; });
  }

  /* envTex: 방의 빛을 담은 반사 그림(장면들이 함께 쓴다) */
  ROOM.init = (envTex) => {
    env = envTex; scene = new THREE.Scene(); scene.background = new THREE.Color('#fbfaf6'); cam1 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const load = Object.keys(R.tex).map(k => { const im = new Image(), t = tex[k] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = k === 'tile' ? 8 : 1; if (k === 'tile') t.wrapS = t.wrapT = THREE.RepeatWrapping; im.src = R.tex[k]; return im.decode().then(() => { t.needsUpdate = true; }); });
    ROOM.ready = Promise.all(load).then(() => { for (const k of ['wall', 'wallm']) tex['tall' + k] = above(tex[k].image); parts.tall.material.map = tex.tallwall; parts.tall.material.needsUpdate = true; });
    shell('wall'); shell('furn'); shell('win');
    split('furn', 'seats', (x, z) => x < X0 + 190 && z > Z0 + 120);   // 벽 쪽 옆자리들: 지도에서는 뺀다
    split('furn', 'front', (x, z) => z < Z0 + 60);                    // 앞벽의 화이트보드와 수납장: 카메라가 앞벽 너머로 나가면 뒷면이 까맣게 막아서므로 뺀다
    { // 높은 곳에서 내려다보거나 세로로 긴 화면일 때 방 밖이 보이지 않게 벽을 위로 이어 붙인다
      const P = [], U = [], up = 900, L = [[[X0, Z0], [X1, Z0], 0, 1], [[X1, Z1], [X0, Z1], 1, 0], [[X0, Z1], [X0, Z0], 1, 0], [[X1, Z0], [X1, Z1], 0, 1]];
      L.forEach(([a, b, u0, u1], i) => { const v = 1 - (i + .5) / 4; [[a, HH, u0], [b, HH, u1], [b, up, u1], [a, HH, u0], [b, up, u1], [a, up, u0]].forEach(([q, y, u]) => { P.push(q[0], y, q[1]); U.push(.01 + u * .98, v); }); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); parts.tall = new THREE.Mesh(g, parts.wall.material.clone()); scene.add(parts.tall);
    }
    const flat = new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2);   // 방보다 넓게: 가까운 쪽 벽은 그리지 않으므로 그 너머까지 바닥이 이어져 보인다
    for (const k of ['desk', 'map', 'empty']) { const m = floors[k] = new THREE.Mesh(flat, floorMat(k, false)); m.visible = false; scene.add(m); }
    // 창밖: 눈부시게 밝은 하늘
    const sky = parts.sky = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0 + 600, HH + 300).rotateY(-Math.PI / 2).translate(X1 + 17, HH / 2, (Z0 + Z1) / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.4, 2.6) })); scene.add(sky);
    passes = [pass(26), pass(12)]; quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), passes[0]); quad.frustumCulled = false;
    rt = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: false }));
    return ROOM.ready;
  };
  /* 장면에 넣을 두 가지: 맨 뒤에 까는 흐린 방, 또렷한 가까운 바닥 */
  ROOM.stage = (light) => {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass(0, true)); back.frustumCulled = false; back.renderOrder = -20; back.material.uniforms.map.value = rt[0].texture;
    const near = new THREE.Mesh(floors[light].geometry, floorMat(light, true)); near.renderOrder = -10; near.position.y = -.03;
    const g = new THREE.Group(); g.add(back, near); g.near = near; g.light = light; return g;
  };
  /* 바닥에 붙인 것(안내 테이프)을 그 빛의 바닥에 얹는다. box = [x0, z0, 너비, 깊이] */
  ROOM.deco = (light, tex, box) => { const u = floors[light].material.uniforms; u.deco.value = tex; u.box.value.set(...box); };
  /* 방 전체를 또렷하게 그리고 그 안에 장면을 그대로 들여놓는다 (구역 지도) */
  ROOM.drawAll = (renderer, world, light, cam, over) => wide(cam, over, () => {
    pick(light, cam); const shadow = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(null); renderer.render(scene, cam);
    renderer.shadowMap.needsUpdate = shadow; renderer.autoClear = false; renderer.render(world, cam); renderer.autoClear = true;
  });
  /* 지도를 처음 열 때 멈칫하지 않게: 그 빛에 쓰는 그림들, 셰이더 준비 */
  ROOM.maps = (light) => [tex[light], tex.wallm, tex.tallwallm, tex.win, floors[light].material.uniforms.deco.value].filter(Boolean);
  ROOM.warm = (renderer, light, cam) => { pick(light, cam); return renderer.compileAsync(scene, cam); };
  const pick = (light, cam) => { for (const k in floors) floors[k].visible = k === light; parts.win.visible = parts.sky.visible = light === 'desk' || cam.position.x < X1 - 10; parts.seats.visible = light === 'desk'; parts.front.visible = cam.position.z > Z0 + 4; const w = light === 'desk' ? 'wall' : 'wallm'; parts.wall.material.map = tex[w]; if (tex['tall' + w]) parts.tall.material.map = tex['tall' + w]; };
  const wide = (cam, over, f) => { const v = { ...cam.view }; if (over) { cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY - over, v.width, v.height + over * 2); cam.updateProjectionMatrix(); } f(); if (over) { cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); cam.updateProjectionMatrix(); } };
  /* 한 장 그리기: 방을 작게 그려 흐린 뒤 맨 뒤에 깔고, 그 위에 장면을 그린다.
     over = 무대 위아래로 더 보이는 높이, blur = 번지는 반지름(화면 높이에 대한 비율), at·r = 또렷한 바닥의 가운데와 반지름 */
  ROOM.draw = (renderer, world, stage, cam, over, { blur, at, r }) => {
    const w = renderer.domElement.width, h = renderer.domElement.height, H = Math.min(400, Math.round(h * .45)), W = Math.round(H * w / h); if (rt[0].width !== W || rt[0].height !== H) rt.forEach(t => t.setSize(W, H));
    wide(cam, over, () => {
    pick(stage.light, cam);
    stage.near.material.uniforms.fade.value.set(at[0], at[1], r[0], r[1]);
    const shadow = renderer.shadowMap.needsUpdate; renderer.setRenderTarget(rt[0]); renderer.render(scene, cam);
    passes.forEach((p, i) => { const k = i ? .34 : 1; p.uniforms.map.value = rt[i].texture; p.uniforms.r.value.set(blur * k * H / W, blur * k); quad.material = p; renderer.setRenderTarget(rt[1 - i]); renderer.render(quad, cam1); });
    renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = shadow; renderer.render(world, cam);
    });
  };
  ROOM._ = { get scene() { return scene; }, parts, floors, tex };
})();
