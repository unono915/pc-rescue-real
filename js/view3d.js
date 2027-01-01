/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 게임 화면과 3D 현장(scene3d.js)을 잇는다: 어느 화면에서 어떤 시점을 보일지, 현장 위에 뜨는 이름표·힌트 고리·돌려 보기 단추.
 * 규칙(sim.js)·출동(missions.js)·판정은 건드리지 않는다. */
(function () {
  'use strict';
  const S3 = window.S3, SIM = window.SIM, SCR = window.SCREENS, V3 = window.V3 = {};
  const $ = (s) => document.querySelector(s), old = { map: SCR.drawMap }, MAP = window.MAP3;
  const clear = (svg) => { while (svg.firstChild) svg.removeChild(svg.firstChild); };
  let M = null, tags = [], layer = null, osOpen = false;

  /* ---------- 화면마다 시점 ---------- */
  function desk(svg, st, d, pose, mission) {
    clear(svg); M = null; paintTags(); S3.show(true); S3.sync(st, d, { key: pose + Math.random(), mission }); S3.setPose(pose, 0); S3.snap();
  }
  let last = null;
  SCR.drawTitle = (svg) => { const st = SIM.create({}); desk(svg, st, SIM.derive(st), 'title', {}); };
  SCR.drawResult = (svg, st, d) => { const m = last || {}; if (m.then && st.net) st = { ...st, net: { ...st.net, browser: false } }; const s2 = m.drill && !m.then ? SIM.create({}) : st; desk(svg, s2, m.drill && !m.then ? SIM.derive(s2) : d, 'result', m); };

  /* 구역 지도: 컴퓨터실(map3d.js) 위에 이름표와 누를 자리를 얹는다. 그림이 멈춘 컴퓨터에서는 평면 그림 지도 */
  const smap = $('#svg-map'); let zones = [], turned = false, first = true;
  const pos = (e) => { const r = $('#stage').getBoundingClientRect(), sc = window.STAGE.sc; return [(e.clientX - r.left) / sc, (e.clientY - r.top) / sc]; };
  const later = (f) => { if (S3._.ready) f(); else { let done = false; const g = () => { if (!done && S3._.ready) { done = true; f(); } else if (!done) requestAnimationFrame(g); }; g(); } }; // 물건을 다 만든 뒤에
  const ready = (f) => later(() => { if (MAP.built) f(); else requestAnimationFrame(() => requestAnimationFrame(f)); }); // 지도를 아직 못 만들었으면 '준비 중' 표시를 먼저 띄우고 만든다
  SCR.drawMap = (svg, list, save, selected, onPick, info) => {
    M = null; svg.classList.toggle('v3', !S3.lost); if (S3.lost) { plain(); S3.show(false); return old.map(svg, list, save, selected, onPick); }
    clear(svg); S3.show(true, 'map'); zones = list.map(z => z.id); const jump = first; first = false; refocus(); reach();
    ready(() => { if ($('#scr-map').classList.contains('on')) MAP.show('map', { selected, lock: info.lock, jump }); });
    MAP.order().forEach(id => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); n.setAttribute('data-zone', id); n.setAttribute('fill', 'transparent'); n.setAttribute('class', 'zone-hot');
      n.addEventListener('mouseenter', () => MAP.hover(id)); n.addEventListener('mouseleave', () => MAP.hover(null)); n.addEventListener('click', (e) => { if (!turned) onPick(under(e)); }); svg.appendChild(n);
    });
    pointed = null; hulls(); return { labels: list.map(z => ({ z, pos: MAP.label(z.id) })), signs: [], px: true };
  };
  /* 책상이 겹쳐 보이는 곳에서는 정말로 보이는 물건의 자리를 고른다. 가리킬 때도 누를 때도 같은 기준 */
  let pointed = null, asked = 0; const under = (e) => { const id = e.target.dataset && e.target.dataset.zone; return id ? MAP.pick(...pos(e)) || id : null; };
  const point = (id) => { if (id === pointed) return; for (const [z, t] of [[pointed, 'mouseleave'], [id, 'mouseenter']]) { const n = z && smap.querySelector(`[data-zone="${z}"]`); if (n) n.dispatchEvent(new MouseEvent(t)); } pointed = id; };
  for (const t of ['mouseenter', 'mouseleave']) smap.addEventListener(t, (e) => { if (e.isTrusted && !S3.lost && e.target !== smap) e.stopPropagation(); }, true);   // 테두리만 보고 정하는 원래 신호는 막고, 위의 기준으로 다시 보낸다
  smap.addEventListener('pointermove', (e) => { if (S3.lost || e.buttons || e.pointerType === 'touch') return; cancelAnimationFrame(asked); asked = requestAnimationFrame(() => point(under(e))); });
  smap.addEventListener('pointerleave', () => { cancelAnimationFrame(asked); point(null); });
  /* 글쇠로 고르면 이름표와 안내판이 새로 그려지므로, 고르던 자리에 초점을 되돌린다 */
  const refocus = () => { const a = document.activeElement; if (!a || !a.matches('#map-labels .pill:focus-visible, #map-guide .grow:focus-visible')) return; const sel = a.matches('.pill') ? '#map-labels .pill' : '#map-guide .grow', i = [...document.querySelectorAll(sel)].indexOf(a); queueMicrotask(() => { const n = document.querySelectorAll(sel)[i]; if (n) n.focus({ preventScroll: true }); }); };
  /* 화면이 4:3 이거나 세로로 길면 방이 무대 위아래까지 이어진다. 그 자리에서도 끌고 누를 수 있게 한다 */
  const reach = () => { const o = S3.over || 0, W = window.STAGE.W; smap.style.top = -o + 'px'; smap.style.height = 800 + o * 2 + 'px'; smap.setAttribute('viewBox', `0 ${-o} ${W} ${800 + o * 2}`); smap.setAttribute('preserveAspectRatio', 'none'); };
  const plain = () => { smap.style.top = smap.style.height = ''; smap.removeAttribute('viewBox'); smap.removeAttribute('preserveAspectRatio'); };
  const hulls = () => smap.querySelectorAll('[data-zone]').forEach(n => n.setAttribute('points', MAP.hull(n.dataset.zone).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')));
  SCR.drawZoneBg = (svg, id, info) => { clear(svg); M = null; if (S3.lost || !id) { S3.show(false); return; } S3.show(true, 'map'); ready(() => { if ($('#scr-zone').classList.contains('on')) MAP.show('zone', { id, lock: !!(info && info.lock) }); }); };
  later(() => setTimeout(MAP.warm, 700));
  /* 지도를 돌리거나 다가가면 이름표와 누를 자리도 따라간다. 책상이 보이는 동안 이름표는 화면 안에 붙들어 두고, 로고·단추·안내판과 겹치면 감춘다 */
  const rect = (n) => { const r = n.getBoundingClientRect(), o = $('#stage').getBoundingClientRect(), k = window.STAGE.sc; return r.width ? [(r.left - o.left) / k, (r.top - o.top) / k, (r.right - o.left) / k, (r.bottom - o.top) / k] : null; };
  S3.onFrame(() => {
    if (!$('#scr-map').classList.contains('on') || S3.lost || !zones.length) return; const pills = [...$('#map-labels').querySelectorAll('.pill')], guide = rect($('#map-guide')), cam = rect($('#v3-mapcam'));
    const wall = MAP.zoomed ? [guide, ...[...document.querySelectorAll('#scr-map .hud.top > *')].map(rect)].filter(Boolean) : [], edge = guide ? guide[0] : window.STAGE.W;
    const top = -(S3.over || 0), foot = 800 - top; $('#scr-map').classList.toggle('near', MAP.near);
    pills.forEach((n, i) => {
      let [x, y] = MAP.label(zones[i]), off = false;
      if (MAP.zoomed) {
        const w = n.offsetWidth / 2 + 6, h = n.offsetHeight / 2 + 4, [cx, cy] = MAP.spot(zones[i]); off = cx < 0 || cx > edge || cy < top + 20 || cy > foot || (top > -40 && cy < 60);
        if (!off) { x = Math.max(w, Math.min(edge - w, x)); y = Math.max((top > -40 ? 74 : top + 6) + h, Math.min(foot - 4 - h, y)); if (cam && x - w < cam[2] && y + h > cam[1] && y - h < cam[3]) x = cam[2] + w; off = wall.some(r => x - w < r[2] && x + w > r[0] && y - h < r[3] && y + h > r[1]); }
      }
      const l = x.toFixed(1) + 'px', t = y.toFixed(1) + 'px'; if (n.style.left !== l) n.style.left = l; if (n.style.top !== t) n.style.top = t; n.classList.toggle('off', off);
    }); hulls();
  });
  { // 끌어서 돌려 보고 휠로 다가간다. 다가간 뒤에는 끌면 옮겨 가고, 오른쪽 단추로 끌면 돌아간다. 끌었을 때는 누른 것으로 치지 않는다
    let p = null; const pts = new Map(); let pinch = 0, mid = null;
    const down = (e) => { turned = pts.size > 0; pts.set(e.pointerId, pos(e)); p = { a: pos(e), b: pos(e) }; pinch = 0; };
    for (const n of [smap, $('#map-labels')]) n.addEventListener('pointerdown', down); $('#scr-map').addEventListener('contextmenu', (e) => e.preventDefault());   // 이름표에서 시작해도 돌아간다
    $('#map-labels').addEventListener('click', (e) => { if (turned && e.detail) e.stopPropagation(); }, true);
    { const vv = window.visualViewport, f = () => $('#scr-map').classList.toggle('big', vv.scale > 1.01); if (vv) { vv.addEventListener('resize', f); f(); } }   // 쪽이 커진 채로 왔으면 오므려서 되돌릴 수 있게
    window.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || S3.lost) return; const q = pos(e); pts.set(e.pointerId, q);
      if (pts.size > 1) { const two = [...pts.keys()].slice(-2); if (!two.includes(e.pointerId)) return; const [a, b] = two.map(k => pts.get(k)), l = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { if (MAP.near) MAP.pan(mid, m); MAP.zoom(l / pinch, ...m); } pinch = l; mid = m; return; }
      if (!turned && Math.hypot(q[0] - p.a[0], q[1] - p.a[1]) > 7) { turned = true; point(null); MAP.hover(null); smap.classList.add('turning'); } if (turned) { if (MAP.near && !(e.buttons & 2)) MAP.pan(p.b, q); else MAP.turn(q[0] - p.b[0], q[1] - p.b[1]); } p.b = q;
    });
    const up = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; smap.classList.remove('turning'); const l = [...pts.values()][0]; if (l) p = { a: l, b: l }; };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    $('#scr-map').addEventListener('wheel', (e) => { if (e.target.closest('#map-guide') || S3.lost) return; e.preventDefault(); MAP.zoom(Math.exp(-e.deltaY * .0013), ...pos(e)); }, { passive: false });
    // 이름표나 안내판 줄을 가리켜도 그 책상에 흰 테두리가 뜬다
    const rows = () => { const Z = window.DATA.ZONES, R = Object.keys(window.DATA.ROADS); return [...Z.filter(z => z.road === 'base'), ...R.flatMap(r => Z.filter(z => z.road === r)), ...Z.filter(z => z.road === 'end')].map(z => z.id); };
    for (const [box, cls, ids] of [['#map-labels', '.pill', () => zones], ['#map-guide', '.grow', rows]]) {
      $(box).addEventListener('mouseover', (e) => { const n = e.target.closest(cls); if (n && !S3.lost) MAP.hover(ids()[[...$(box).querySelectorAll(cls)].indexOf(n)]); }); $(box).addEventListener('mouseout', (e) => { if (e.target.closest(cls)) MAP.hover(null); });
    }
  }

  /* 출동 화면: 상태가 바뀔 때마다 부른다 */
  let shown = null;
  V3.draw = (svg, mission, d) => {
    const first = shown !== mission; M = shown = mission; last = M.m; S3.show(true);
    if (!svg.firstChild) { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('width', '100%'); r.setAttribute('height', '100%'); r.setAttribute('fill', 'transparent'); svg.appendChild(r); }
    if (M.drill) { const st = SIM.create({}); S3.sync(st, SIM.derive(st), { key: 'drill', mission: {} }); } else S3.sync(M.st, d, { key: M, mission: M.m });
    const pose = M.drill || osOpen ? 'screen' : M.view;
    if (first) { S3.setPose(pose, 0); S3.snap(); } else if (S3.view !== pose) S3.setPose(pose, pose === 'screen' || S3.view === 'screen' ? 620 : 1000);
    if (!M.drill) mirror(d); paintTags();
  };
  /* 크게 본 화면을 열고 닫으면 카메라가 진짜 모니터 앞으로 다가갔다 돌아온다 */
  new MutationObserver(() => {
    const v = $('#os').classList.contains('on'); if (v === osOpen) return; osOpen = v; $('#scr-mission').classList.toggle('os-open', v);
    if (M && !M.done && !M.drill) { S3.setPose(v ? 'screen' : M.view, 620); if (v) mirror(SIM.derive(M.st)); paintTags(); }
  }).observe($('#os'), { attributes: true, attributeFilter: ['class'] });

  /* 소리 출동: 모니터에 떠 있던 영상 창과 소리 표시가 크게 봐도 그대로 있게, 그려 둔 그림에서 그 자리만 옮겨 온다 */
  const film = document.createElement('canvas'); film.id = 'v3-film'; film.width = 690; film.height = 510; $('.os-icons').after(film);
  const film2 = document.createElement('canvas'); film2.id = 'v3-film2'; film2.width = 60; film2.height = 57; $('.os-taskbar').append(film2);   // 작업 표시줄에 뜬 영상 단추
  const speaker = $('.os-taskbar .w-sys .wg-vol, .os-taskbar .w-sys .wg-mute');
  function mirror(d) {
    const has = !!M && !M.net && M.st.cables.headset !== undefined; film.style.display = film2.style.display = has ? 'block' : 'none';
    if (has && S3._.ready) { film.getContext('2d').drawImage(S3._.paper, 330, 40, 690, 510, 0, 0, 690, 510); film2.getContext('2d').drawImage(S3._.paper, 658.5, 739.5, 60, 57, 0, 0, 60, 57); }
    if (speaker) { speaker.classList.toggle('wg-mute', has && d.sound === 'mic'); speaker.classList.toggle('wg-vol', !(has && d.sound === 'mic')); }
  }

  /* ---------- 현장 위 이름표와 힌트 고리 (카메라를 따라 움직인다) ---------- */
  function paintTags() {
    if (!layer) { layer = document.createElement('div'); layer.id = 'v3-tags'; $('#svg-scene').after(layer); }
    layer.innerHTML = ''; tags = []; if (!M || M.drill || osOpen) return;
    const add = (cls, text, at, dx = 0, dy = 0, what = null) => { const n = document.createElement('div'); n.className = cls; n.textContent = text; layer.appendChild(n); tags.push({ n, at, dx, dy, what }); return n; };
    const n = M.st.net;
    if (M.view === 'back') {
      for (const id of Object.keys(M.st.cables)) if (SIM.CABLE_INFO[id] && !M.st.cables[id] && !(M.drag && M.drag.id === id)) add('v3-tag', SIM.CABLE_INFO[id].name, () => S3.at('tail-' + id), 0, 24, 'tail-' + id).dataset.cable = id;
      add('v3-tag dim', '멀티탭', () => S3.spot('strip'), 0, 0, 'strip'); if (M.st.cables.lan !== undefined) add('v3-tag dim', '공유기에서 옴', () => S3.ropeEdge('lan'), 66, 0, 'lan');
    } else if (n) {
      add('v3-tag dim', '공유기', () => S3.spot('router'), 0, 0, 'router'); add('v3-tag dim', M.m.mate || '옆 친구', () => S3.spot('others'), 0, 0, 'others');
      if (n.router === 'off') { const left = Math.ceil((SIM.ROUTER_WAIT - Math.min(SIM.ROUTER_WAIT, n.routerT)) / 1000); add('v3-tag ' + (left > 0 ? 'wait' : 'go'), left > 0 ? `기다리는 중… ${left}` : '이제 켜도 돼요!', () => S3.at('router'), 0, -46); }
    }
    const OS = ['reload', 'neticon', 'browser', 'search'], ring = (id) => { const t = OS.includes(id) ? 'screen' : id; if (S3.at(t) && (M.view === 'front' || t === 'tap')) add('v3-ring', '', () => S3.at(t)); };
    if (M.flash) ring(M.flash); if (M.target && M.target !== 'viewBack' && M.target !== 'tell') ring(M.target);
    follow();
  }
  function follow() { for (const t of tags) { const p = t.at(); if (!p) continue; if (t.what) t.n.classList.toggle('gone', S3.covered(t.what)); t.n.style.transform = `translate(${(p[0] + t.dx).toFixed(1)}px,${(p[1] + t.dy).toFixed(1)}px) translate(-50%,-50%)`; } }
  // 이름표를 잡아도 그 선이 잡힌다
  V3.pick = (e, x, y) => { const t = tags.find(({ n }) => { if (!n.dataset.cable) return false; const r = n.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); return t && S3._.ready && !S3.lost ? { hot: null, look: null, port: null, cable: t.n.dataset.cable } : S3.pick(x, y); };
  paintTags(); S3.onFrame(follow); S3.onReady(paintTags); V3.tags = paintTags;
  const veil = document.createElement('div'); veil.id = 'v3-wait'; veil.innerHTML = '<i></i>현장 준비 중'; $('#gl').after(veil);
  S3.onDead(() => {
    document.body.classList.add('v3-lost'); if ($('#scr-map').classList.contains('on')) window.__app.goMap();   // 지도는 평면 그림으로 이어 쓴다
    veil.className = 'dead'; veil.innerHTML = '그림이 멈췄어요. <button class="btn chip btn-chip">다시 열기</button>';
    veil.lastChild.onclick = () => location.replace(location.pathname + ($('#scr-mission').classList.contains('on') && shown ? `?go=${shown.zone.id}-${shown.idx + 1}` : ''));
  });

  /* ---------- 돌려 보기 단추 ---------- */
  const cam = document.createElement('div'); cam.id = 'v3-cam';
  cam.innerHTML = '<button title="가까이">＋</button><button title="멀리">－</button><button title="처음 자리로">⟲</button>'; $('.toolbar').after(cam);
  { const c = cam.cloneNode(true); c.id = 'v3-mapcam'; $('#map-guide').before(c); c.children[0].onclick = () => MAP.nudge(1.35); c.children[1].onclick = () => MAP.nudge(1 / 1.35); c.children[2].onclick = () => MAP.reset(); }
  const [plus, minus, home] = cam.children; plus.onclick = () => S3.zoom(1.35); minus.onclick = () => S3.zoom(1 / 1.35); home.onclick = () => S3.reset();

  /* 타이틀에서도 책상을 돌려 볼 수 있다 */
  for (const id of ['#svg-title', '#svg-result']) {
    const s = $(id); let p = null; s.addEventListener('pointerdown', (e) => { p = [e.clientX, e.clientY]; s.setPointerCapture(e.pointerId); });
    s.addEventListener('pointermove', (e) => { if (!p) return; S3.turn((e.clientX - p[0]) / window.STAGE.sc, (e.clientY - p[1]) / window.STAGE.sc); p = [e.clientX, e.clientY]; }); s.addEventListener('pointerup', () => { p = null; }); s.addEventListener('pointercancel', () => { p = null; });
  }
  // 살펴볼 수 있는 구멍 이름 (누르는 것이 아니라 이름만 알려 준다)
  V3.portName = (id, st) => ({ 'mb-lan': '랜선 구멍', 'mb-hdmi': '메인보드 HDMI 구멍', 'gpu-hdmi': '그래픽카드 HDMI 구멍', 'gpu-dp': '그래픽카드 DP 구멍', 'jack-green': '초록 구멍 (이어폰)', 'jack-pink': '분홍 구멍 (마이크)', 'pc-power': '본체 전원 구멍', headset: '이어폰 (선은 책상 뒤로 이어져요)' })[id] || (id.includes('usb') ? 'USB 구멍' + (st.lab ? ' ' + SIM.portNo(id) + '번' : '') : '');
})();
