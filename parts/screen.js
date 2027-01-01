/* © 2026 yoonhojiji · 그림(무엇을 어떻게 만드는지): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 모니터에 나오는 화면. 크게 본 화면(#os, css/win-os.css)과 같은 자리·같은 크기로 그린다: 칸은 840×532, canvas 는 그 1.5배(1260×798).
 * 모니터를 누르면 카메라가 다가가고 이 그림 위로 #os 가 겹쳐 나타나므로, #os 의 모양을 바꾸면 여기도 같이 바꾼다. */
(function () {
  'use strict';
  const P3 = window.P3 = window.P3 || {};
  const W = 840, H = 532, BY = 490;                        // BY = 작업 표시줄 윗선
  const FONT = '"Segoe UI Variable Text","Segoe UI","Malgun Gothic","맑은 고딕",sans-serif';   // css 의 --w-font
  const INK = '#1b1b1b', INK2 = '#5f5f5f', ACC = '#0067c0', LINE = 'rgba(0,0,0,.085)', TAU = Math.PI * 2;
  let SC = 1.5;                                             // canvas 점 / 화면 칸

  /* ---------------- 그리기 도우미 ---------------- */
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const snap = (v) => Math.round(v * SC) / SC;              // 점 사이에 걸려 흐려지지 않게
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const box = (g, x, y, w, h, r, fill) => { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const edge = (g, x, y, w, h, r, color) => { rr(g, x + .5, y + .5, w - 1, h - 1, r); g.strokeStyle = color; g.lineWidth = 1; g.stroke(); };
  const rect = (g, x, y, w, h, fill) => { const a = snap(x), b = snap(y); g.fillStyle = fill; g.fillRect(a, b, snap(x + w) - a, snap(y + h) - b); };
  const line = (g, y, x, w, color) => { g.fillStyle = color; g.fillRect(x, snap(y), w, 1 / SC * Math.max(1, Math.floor(SC))); };   // 1px 가는 선
  const dot = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); };
  const grad = (g, x0, y0, x1, y1, ...c) => { const s = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => s.addColorStop(i / (c.length - 1), v)); return s; };
  const shade = (g, color, blur, dx, dy) => { g.shadowColor = color; g.shadowBlur = blur * SC; g.shadowOffsetX = dx * SC; g.shadowOffsetY = dy * SC; };   // 그림자는 배율을 따라가지 않는다
  // 글자 한 줄. y = 글자 밑줄(기준선), o: a 정렬 · w 굵기 · ls 글자 사이. 돌려주는 값은 폭
  function font(g, size, o) { g.font = (o.w || 400) + ' ' + size + 'px ' + FONT; g.letterSpacing = (o.ls === undefined ? -.1 : o.ls) + 'px'; g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; }
  function text(g, s, x, y, size, color, o = {}) { font(g, size, o); g.fillStyle = color; g.fillText(s, x, snap(y)); return g.measureText(s).width; }
  // 폭이 모두 같은 숫자(시계): 오른쪽 끝 x 에서 왼쪽으로 한 글자씩. color 가 없으면 폭만 잰다
  function digits(g, s, x, y, size, color) { let w = 0; const u = wide(g, '0', size); for (const c of [...s].reverse()) { const v = c >= '0' && c <= '9' ? u : wide(g, c, size); if (color) text(g, c, x - w - v / 2, y, size, color, { a: 'center' }); w += v; } return w; }
  const wide = (g, s, size, o = {}) => { font(g, size, o); return g.measureText(s).width; };

  /* ---------------- 아이콘 (js/winui.js 의 그림) ---------------- */
  // 한 번 그린 크기·색은 작은 canvas 로 남겨 둔다. 아직 안 읽힌 그림이 있으면 miss 를 켜서 이번 화면은 남겨 두지 않는다
  const IC = new Map(); let miss = false;
  // (#os 와 똑같이 보이게 가로는 점 아래 몫까지, 세로는 점에 맞춰 그린다)
  function ic(g, n, x, y, s, color) {
    x *= SC; y = Math.ceil(y * SC - .2); s *= SC; const X = Math.floor(x + .01), px = Math.ceil(s) + 1, key = [n, s, (x - X).toFixed(2), color].join('|'); let c = IC.get(key);
    if (!c) {
      c = canvas(px, px); const k = c.getContext('2d', { willReadFrequently: true }); if (window.WINUI) window.WINUI.draw(k, n, x - X, 0, s, color ? 'g' : 'i');
      if (!k.getImageData(0, 0, px, px).data.some(v => v)) { miss = true; return; }
      if (color) { k.globalCompositeOperation = 'source-in'; k.fillStyle = color; k.fillRect(0, 0, px, px); }
      IC.set(key, c);
    }
    g.drawImage(c, X / SC, y / SC, px / SC, px / SC);
  }
  const USED = { i: ['pc', 'trash', 'txt', 'browser', 'note', 'start'], g: ['up1', 'vol', 'mute', 'wifi', 'wifi-off', 'plane', 'min', 'max', 'close', 'plus', 'back', 'fwd', 'reload', 'lock', 'star', 'more', 'save', 'search'] };

  /* ---------------- css/win-os.css 에만 있는 그림: 같은 숫자로 바로 그린다 ---------------- */
  // [모양, 채움색, 선색, 선 굵기, 진하기]
  const R = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const E = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`, C = (x, y, r) => E(x, y, r, r), row = (y, r, r0, r6) => [23, 34, 45, 56, 67, 78, 89].map((x, i) => C(x, y, i ? i === 6 ? r6 : r : r0)).join('');
  const PIC = {
    lan: [['M11 18V11a4 4 0 0 1 4-4h25a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H22M31 32v8M24 41h14M10 36v7M6 19.5v4M14 19.5v4', '', INK, 3.2], ['M3 24h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z', INK]],
    no: [[C(6.5, 6.5, 6), '#d13438', '#fff', 1], ['M4.4 4.4l4.2 4.2M8.6 4.4L4.4 8.6', '', '#fff', 1.5]],
    warn: [['M5.6 1.2a1 1 0 0 1 1.8 0l5 9.3a1 1 0 0 1-.9 1.5H1.5a1 1 0 0 1-.9-1.5z', '#f7b500', '#fff', .8], ['M6.5 4.4v3.4', '', '#2b2000', 1.5], [C(6.5, 10, .9), '#2b2000']],
    none: [[C(16, 16, 12.5) + E(16, 16, 5.5, 12.5) + 'M3.5 16h25', '', '#5f6368', 2.4]],
    school: [[R(0, 0, 32, 32, 7), '#2f6fc4'], ['M16 6l9 6v13H7V12z', '#fff'], ['M13.5 25v-6h5v6z', '#2f6fc4'], [C(16, 13.5, 2.4), '#ff8f6b']],
    search: [[C(16, 16, 16), '#5b4bd6'], [C(14.5, 14.5, 6), '', '#fff', 3], ['M19 19l5 5', '', '#ffd35c', 3.6]],
    library: [[R(0, 0, 32, 32, 7), '#1e8a66'], ['M16 10c-3-2-6.5-2.5-10-2v14c3.5-.5 7 0 10 2 3-2 6.5-2.5 10-2V8c-3.5-.5-7 0-10 2z', '#fff'], [R(15.1, 10, 1.8, 14), '#1e8a66']],
    unplug: [['M3 30h20M109 30h20', '', '#9aa1a9', 5], [R(22, 12, 23, 36, 5) + R(85, 12, 25, 36, 5), '#5f6368'], ['M46 22h9M46 38h9', '', '#5f6368', 5], [R(85, 19.5, 8, 5) + R(85, 35.5, 8, 5), '#fff'], ['M64 21l12 18M76 21L64 39', '', '#d13438', 4.5]],
    fix: [[R(6, 4, 92, 64, 7), '#e8f1fc', '#9dbfe8', 2], ['M6 11a7 7 0 0 1 7-7h78a7 7 0 0 1 7 7v7H6z', '#9dbfe8'], [C(15, 11, 2.5) + C(23, 11, 2.5) + C(31, 11, 2.5), '#fff'], ['M52 26l20 46H32z', '#ff8a3d'], ['M46.3 39h11.4l4 9.3H42.3zM38.3 57.5h27.4l3 7H35.3z', '#fff'], [R(25, 70, 54, 8, 3), '#e06a1c']],
    building: [[E(150, 100, 190, 24), '#5fb26a'], [E(26, 24, 17, 6), '#fff', '', 0, .75], [E(38, 20, 12, 6), '#fff', '', 0, .75], ['M80 38h170v44H80z', '#fff4e2'], ['M80 34h170v5H80zM139 17h52v6h-52z', '#e2725b'], ['M143 23h44v59h-44z', '#ffe9c9'], ['M157 64h16v18h-16z', '#7b5a45'], [C(165, 35, 7.5), '#fff'], ['M165 30.5V35h3.5', '', '#4a4f5a', 1.6],
      ['M89 45h13v10H89zM107 45h13v10h-13zM125 45h12v10h-12zM193 45h12v10h-12zM210 45h13v10h-13zM228 45h13v10h-13zM89 63h13v10H89zM107 63h13v10h-13zM125 63h12v10h-12zM193 63h12v10h-12zM210 63h13v10h-13zM228 63h13v10h-13zM150 48h12v9h-12zM168 48h12v9h-12z', '#6fb1dd']],
    sun: [['M21 3v4M21 35v4M3 21h4M35 21h4M8.3 8.3l2.8 2.8M30.9 30.9l2.8 2.8M8.3 33.7l2.8-2.8M30.9 11.1l2.8-2.8', '', '#f9b233', 3], [C(21, 21, 9.5), '#ffc94d']],
    books: [[R(22, 16, 26, 72, 3), '#e76f51'], [R(50, 8, 30, 80, 3), '#f4a261'], [R(82, 20, 24, 68, 3), '#2a9d8f'], [R(108, 12, 28, 76, 3), '#457bc0'], [R(143, 18, 26, 71, 3), '#8a6fd1', '', 0, 1, [9, 156, 88]], ['M27 26h16v4H27zM55 20h20v4H55zM55 28h20v3H55zM87 32h14v4H87zM113 24h18v4h-18zM113 32h18v3h-18z', '#fff', '', 0, .75], ['M12 90h176', '', '#b98b5e', 5]],
    cal: [[R(8, 12, 94, 78, 8), '#fff', '#cfd6e0', 2], ['M8 20a8 8 0 0 1 8-8h78a8 8 0 0 1 8 8v12H8z', '#e5564e'], [R(28, 5, 6, 14, 3) + R(76, 5, 6, 14, 3), '#8a94a3'], [R(16, 50, 78, 14, 7) + R(16, 68, 78, 14, 7), '#cdeadd'], [row(41, 3, 3, 3), '#a8b1bd'], [row(57, 3, 3.6, 3) + row(75, 3, 3, 3.6), '#1e8a66']],
    // 여기부터는 #os 에 없는 것: 영상 창과 알림에 쓴다
    player: [[R(3, 7, 42, 34, 7), '#f0632f'], [R(3, 7, 42, 9, 4), '#c94a1c'], ['M20 21.5v13a1.5 1.5 0 0 0 2.3 1.3l10-6.500a1.5 1.5 0 0 0 0-2.600l-10-6.500A1.5 1.5 0 0 0 20 21.500z', '#fff']],
    mouse: [[R(13, 4, 22, 40, 11), '#fff', INK, 2.6], ['M24 4v14M13 19h22', '', INK, 2.2], ['M24 9.5v4.5', '', INK, 4.5]],
    keys: [[R(2, 11, 44, 27, 4.5), '#fff', INK, 2.6], ['M9 18.500h.01M16.5 18.500h.01M24 18.500h.01M31.5 18.500h.01M39 18.500h.01M9 25h.01M16.5 25h.01M24 25h.01M31.5 25h.01M39 25h.01M14.5 31.500h19', '', INK, 3.4]]
  };
  function pic(g, n, x, y, k) {
    g.save(); g.translate(x, Math.ceil(y * SC - .2) / SC); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    for (const p of PIC[n]) {
      if (typeof p[0] === 'string') p[0] = new Path2D(p[0]); const [d, fill, stroke, lw, al, rot] = p; g.globalAlpha = al || 1;
      if (rot) { g.translate(rot[1], rot[2]); g.rotate(rot[0] * Math.PI / 180); g.translate(-rot[1], -rot[2]); }
      if (fill) { g.fillStyle = fill; g.fill(d); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(d); }
      if (rot) { g.translate(rot[1], rot[2]); g.rotate(-rot[0] * Math.PI / 180); g.translate(-rot[1], -rot[2]); }
    }
    g.restore();
  }

  /* ---------------- 바탕화면과 작업 표시줄 ---------------- */
  function icon(g, i, name, label) {                         // 왼쪽 위에서 i 번째 바탕 아이콘
    const y = [18, 104.25, 191.2][i]; g.save(); shade(g, 'rgba(0,30,80,.35)', 6, 0, 2); ic(g, name, 34, y, 48); g.restore();
    g.save(); [['rgba(0,20,60,.5)', 7, 0], ['rgba(0,20,60,.9)', 2, 1], ['rgba(0,20,60,.95)', 2, 0]].forEach(([c, b, dy]) => { shade(g, c, b, 2000, dy); text(g, label, 58 - 2000, y + 64, 13, '#fff', { a: 'center' }); }); g.restore();   // 그림자만 먼저
    text(g, label, 58, y + 64, 13, '#fff', { a: 'center' });
  }
  // 늘 같은 것은 한 번만 그려 둔다: 바탕 그림, 뒤가 뿌옇게 비치는 작업 표시줄, 시계, 아이콘 둘
  let base = null;
  function makeBase(w, h) {
    const cv = canvas(w, h), g = cv.getContext('2d'), wall = window.WINUI && window.WINUI.wall, bh = Math.round((H - BY) * SC), by = h - bh; miss = false;
    if (wall) g.drawImage(wall, 0, 0, w, h); else { g.fillStyle = '#2b7cd3'; g.fillRect(0, 0, w, h); miss = true; }
    // 표시줄 자리만 위아래로 뒤집어 이어 붙인 뒤 뿌옇게 (backdrop-filter 와 같은 셈)
    const m = canvas(w, bh * 3), k = m.getContext('2d'); [[-1, 1], [1, 1], [-1, 3]].forEach(([s, n], i) => { k.setTransform(1, 0, 0, s, 0, s < 0 ? bh * (i ? 3 : 1) : bh); k.drawImage(cv, 0, by, w, bh, 0, 0, w, bh); });
    g.save(); g.beginPath(); g.rect(0, by, w, bh); g.clip(); g.filter = `blur(${22 * SC}px) saturate(1.5)`; g.drawImage(m, 0, by - bh); g.filter = 'none'; g.restore();
    g.fillStyle = 'rgba(238,243,250,.86)'; g.fillRect(0, by, w, bh);
    g.scale(w / W, h / H); line(g, BY, 0, W, 'rgba(255,255,255,.5)');
    digits(g, '오후 3:20', 828, 507.7, 12, INK); digits(g, day(), 828, 523.5, 12, INK);
    icon(g, 0, 'pc', '내 PC'); icon(g, 1, 'trash', '휴지통');
    return { cv, w, h, ok: !miss };
  }
  const day = () => window.WINUI ? window.WINUI.date() : new Date().toLocaleDateString('sv');
  // 작업 표시줄의 단추들. app = 열린 앱 그림, x0 = 시작 단추 자리
  function taskbar(g, x0, app, open, tray) {
    ic(g, 'start', x0 + 7.5, 500, 23);
    if (app) {
      const x = x0 + 41; if (open) { box(g, x - 1, 493, 40, 38, 6, 'rgba(0,0,0,.035)'); box(g, x, 494, 38, 36, 5, 'rgba(252,253,255,.9)'); }
      app === 'player' ? pic(g, app, x + 7, 499.5, .5) : ic(g, app, x + 7, 499.5, 24); if (open) box(g, x + 11, 526, 16, 3, 1.5, ACC);
    }
    // 오른쪽: 시계 폭만큼 왼쪽으로 ^ · 가 · 네트워크 · 소리
    const r = 819 - digits(g, day(), 0, 0, 12), n = tray.net ? 69 : 66, l = r - n; ic(g, 'up1', l - 47, 506, 11, INK); text(g, '가', l - 15, 517, 14, INK, { a: 'center' });
    if (tray.net) { tray.net === 'lan' ? pic(g, 'lan', l + 11, 502.5, .375) : ic(g, tray.net, l + 11, 502.5, 18, INK); if (tray.badge) pic(g, tray.badge, l + 21, 511.5, 1); } else pic(g, 'lan', l + 10, 503, 17 / 48);
    ic(g, tray.mute ? 'mute' : 'vol', r - 27, 503, 17, INK);
  }

  /* ---------------- 창 ---------------- */
  function win(g, x, y, w, h) {                              // 그림자(바깥만) → 바탕 → 제목 줄 → 창 단추
    g.save(); g.beginPath(); g.rect(-9, -9, W + 18, H + 18); g.roundRect(x, y, w, h, 8); g.clip('evenodd'); shade(g, 'rgba(0,0,0,.16)', 8, 0, 2); box(g, x, y, w, h, 8, '#000'); shade(g, 'rgba(0,0,0,.3)', 40, 0, 18); box(g, x, y, w, h, 8, '#000'); g.restore();
    box(g, x + 1, y + 1, w - 2, h - 2, 7, '#fff'); box(g, x + 1, y + 1, w - 2, 36, [7, 7, 0, 0], '#e6eefa'); edge(g, x, y, w, h, 7.5, 'rgba(60,70,90,.42)');
    const r = x + w; ic(g, 'min', r - 121, y + 11.5, 15, INK); ic(g, 'max', r - 76, y + 11.5, 15, INK); ic(g, 'close', r - 31, y + 11.5, 15, INK);
  }
  function tab(g, x, y, name, dirty) {                              // 제목 줄 속 탭 하나와 새 탭 +
    const t = snap(y + 7.1); box(g, x + 9, t, 150, y + 37.5 - t, [8, 8, 0, 0], '#fcfcfc'); text(g, name, x + 42, y + 28, 12.5, INK); if (dirty) box(g, x + 137, y + 18, 8, 8, 4, INK); else ic(g, 'close', x + 135.5, y + 16.5, 11, INK); ic(g, 'plus', x + 168, y + 13, 12, INK);
  }

  function notepad(g, st) {
    const x = 170, y = 40, w = 500, r = x + w - 1; win(g, x, y, w, 305); tab(g, x, y, (st.unsaved ? '*' : '') + '감상문.txt', !!st.unsaved); ic(g, 'note', x + 19, y + 14, 16);
    rect(g, x + 1, 77, w - 2, 36, '#fcfcfc'); line(g, 112, x + 1, w - 2, LINE);
    let a = x + 20; ['파일', '편집', '보기'].forEach(s => { a += text(g, s, a, 100, 13, INK) + 24; }); a -= 5; rect(g, a, 85.5, 1, 18, LINE); a += 9;
    const sw = wide(g, '저장', 13, { ls: 0 }) + 49; box(g, a, 80.5, sw, 28, 4, '#d1d1d1'); rect(g, a + 3, 107.5, sw - 6, 1, '#b8b8b8'); box(g, a + 1, 81.5, sw - 2, 26, 3, '#fdfdfd'); ic(g, 'save', a + 11, 86, 17, ACC); text(g, '저장', a + 35, 100, 13, INK, { ls: 0 });
    text(g, 'Ctrl+S 로도 저장돼요', a + sw + 10, 100, 12, INK2);
    // 글: 칸 폭(462)에 맞춰 글자마다 줄을 바꾼다
    text(g, '오늘 과학 시간에 본 영상 감상문', x + 19, 144, 15, INK); let s = '물이 끓는 온도는 높은 산에서 더 낮아진다는 게 신기했다. 다음 시간에는…';
    for (let ty = 195; s; ty += 26) { let n = s.length; while (n > 1 && wide(g, s.slice(0, n), 15) > 462) n--; text(g, s.slice(0, n), x + 19, ty, 15, INK); s = s.slice(n).trim(); }
    box(g, x + 1, 319, w - 2, 25, [0, 0, 7, 7], '#f8f8f8'); line(g, 319, x + 1, w - 2, LINE); text(g, '61자', x + 13, 337, 12, '#5c5c5c');
    a = r - 12; ['UTF-8', 'Windows (CRLF)', '100%'].forEach(t => { a -= wide(g, t, 12); text(g, t, a, 337, 12, '#5c5c5c'); rect(g, a - 15, 324, 1, 16, LINE); a -= 29; });
  }

  // 영상 재생 창: 높은 산에서 물 끓이기
  function video(g, d) {
    const x = 220, y = 27, w = 460, py = y + 37, ph = 259, bot = py + ph; win(g, x, y, w, 37 + ph + 43); pic(g, 'player', x + 12, y + 10, 18 / 48); text(g, '과학 영상', x + 38, y + 23.5, 13, INK);
    g.save(); g.beginPath(); g.rect(x + 1, py, w - 2, ph); g.clip(); g.translate(x, py); g.scale(460 / 690, ph / 388); const PH = 388; g.fillStyle = grad(g, 0, 0, 0, PH, '#3f86d8', '#9ccbf3', '#ffe6cf'); g.fillRect(0, 0, 690, PH);
    const peak = (cx, top, half, c0, c1, snow) => { g.beginPath(); g.moveTo(cx - half, PH); g.lineTo(cx, top); g.lineTo(cx + half, PH); g.fillStyle = c0; g.fill(); g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + half, PH); g.lineTo(cx + half * .1, PH); g.fillStyle = c1; g.fill(); const k = snow / (PH - top) * half; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + k, top + snow); g.lineTo(cx + k * .45, top + snow * .78); g.lineTo(cx + k * .05, top + snow * 1.12); g.lineTo(cx - k * .42, top + snow * .74); g.lineTo(cx - k, top + snow); g.closePath(); g.fillStyle = '#fff'; g.fill(); };
    peak(470, 130, 330, '#7f9cc4', '#6b88b2', 66); peak(215, 60, 300, '#5877a3', '#456289', 96);
    g.beginPath(); g.moveTo(0, PH); g.lineTo(0, 330); g.quadraticCurveTo(300, 288, 690, 340); g.lineTo(690, PH); g.fillStyle = '#4f7a52'; g.fill();
    g.lineCap = 'round'; [0, 1, 2].forEach(i => { const a = 176 + i * 38; g.beginPath(); g.moveTo(a, 222); g.bezierCurveTo(a - 18, 202, a + 18, 186, a, 162); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9; g.stroke(); });
    box(g, 118, 250, 28, 14, 6, '#2c2f36'); box(g, 282, 250, 28, 14, 6, '#2c2f36'); box(g, 140, 238, 148, 98, [6, 6, 22, 22], grad(g, 140, 0, 288, 0, '#f4f6fb', '#c3c9d2', '#8d949f')); box(g, 132, 230, 164, 15, 7, '#dfe3ea'); box(g, 126, 336, 176, 12, 5, '#2c2f36'); [150, 190, 230, 270].forEach(a => { g.beginPath(); g.moveTo(a - 9, 366); g.quadraticCurveTo(a - 9, 350, a, 340); g.quadraticCurveTo(a + 9, 350, a + 9, 366); g.fillStyle = '#ff9d3c'; g.fill(); });
    g.restore();
    // 소리 표시: 물결이 나오면 들리는 것, × 면 안 들리는 것
    const on = d.sound === 'ok', n = on ? 'vol' : 'mute', sx = x + 280, sy = py + 66; box(g, sx, sy, 148, 124, 12, 'rgba(28,28,30,.78)');
    [[0, 54, '#fff'], [54, 50, on ? '#6ee7a8' : '#ff8a7a']].forEach(([a, b, c]) => { g.save(); g.beginPath(); g.rect(sx + 24 + a, sy, b, 124); g.clip(); ic(g, n, sx + 24, sy + 12, 100, c); g.restore(); });
    // 아래 조절 줄
    box(g, x + 1, bot, w - 2, 42, [0, 0, 7, 7], '#202020'); box(g, x + 19, bot + 13, 5, 16, 1.5, '#fff'); box(g, x + 29, bot + 13, 5, 16, 1.5, '#fff'); box(g, x + 56, bot + 19, 290, 4, 2, '#6d6d6d'); box(g, x + 56, bot + 19, 123, 4, 2, '#4cc2ff'); dot(g, x + 179, bot + 21, 8, '#454545'); dot(g, x + 179, bot + 21, 5, '#4cc2ff'); text(g, '1:24 / 3:18', x + w - 18, bot + 25.5, 13, '#fff', { a: 'right' });
  }

  /* ---------------- 브라우저 ---------------- */
  const SITES = { school: { name: '학교 누리집', addr: 'school.hana.kr' }, search: { name: '찾아봐 검색', addr: 'search.hana.kr' }, library: { name: '꿈터 도서관', addr: 'library.hana.kr' } };
  const POSTS = ['[알림] 내일 체육복 챙겨 오기 · 어제', '[급식] 이번 주 식단표 · 2일 전', '[행사] 독서 골든벨 안내 · 3일 전'];
  function browser(g, n, d) {
    const S = (window.SIM && window.SIM.SITES) || SITES, key = S[n.site] ? n.site : 'school', shown = n.shown || (d.net === 'ok' || !d.net ? 'ok' : 'offline'), off = shown === 'offline';
    const x = 112, y = 12, w = 712, x1 = x + 1, w1 = w - 2; win(g, x, y, w, 462); tab(g, x, y, off ? '새 탭' : S[key].name); pic(g, off ? 'none' : key, x + 19, y + 14, .5);
    rect(g, x1, 49, w1, 74, '#fcfcfc'); line(g, 122, x1, w1, LINE);
    const nav = '#3b3b3b'; g.globalAlpha = .36; ic(g, 'back', 129, 61, 16, nav); ic(g, 'fwd', 165, 61, 16, nav); g.globalAlpha = 1; ic(g, 'reload', 201, 61, 16, nav); ic(g, 'more', 791, 61, 16, nav);
    box(g, 233, 55, 542, 28, 14, '#f1f1f1'); ic(g, 'lock', 243, 62.5, 13, INK2); ic(g, 'star', 752, 62.5, 13, INK2); text(g, S[key].addr, 263, 75, 13.5, INK);
    let a = 123; for (const k in SITES) { const bw = wide(g, S[k].name, 12.5, { ls: 0 }) + 43; if (k === key) box(g, a, 92.5, bw, 26, 4, 'rgba(0,0,0,.06)'); pic(g, k, a + 10, 97.5, .5); text(g, S[k].name, a + 33, 111, 12.5, '#2f2f2f', { ls: 0 }); a += bw + 2; }
    g.save(); g.beginPath(); g.roundRect(x1, 123, w1, 350, [0, 0, 7, 7]); g.clip(); (off ? pgOff : shown === 'down' ? pgDown : PAGE[key])(g, n, shown, S[key].name); g.restore();
  }
  function pgOff(g) {
    pic(g, 'unplug', 209, 167, 1); text(g, '인터넷에 연결되어 있지 않아요', 209, 274, 23, '#202124', { w: 600 });
    ['랜선이나 와이파이가 연결됐는지 확인해 보세요', '공유기 불빛을 살펴보세요'].forEach((s, i) => { const y = 314.25 + i * 27; dot(g, 215.5, y - 5, 2.6, '#5f6368'); text(g, s, 229, y, 15, '#5f6368'); });
  }
  function pgDown(g, n, shown, name) {
    g.fillStyle = grad(g, 0, 123, 0, 473, '#f5f9ff', '#ffffff'); g.fillRect(113, 123, 710, 350); pic(g, 'fix', 416, 185, 1);
    text(g, window.SIM.josa(name, '은', '는') + ' 지금 점검 중이에요', 468, 316, 23, '#202124', { w: 600, a: 'center' }); text(g, '잠시 뒤에 다시 찾아와 주세요.', 468, 356.25, 15, '#5f6368', { a: 'center' });
  }
  const PAGE = {
    // 'old'(열어 둔 화면)와 'ok' 는 새 글 줄이 있고 없는 것만 다르다
    school(g, n, shown) {
      g.fillStyle = grad(g, 0, 123, 0, 215, '#3f95e2', '#a9d6f7'); g.fillRect(113, 123, 710, 92); g.save(); g.beginPath(); g.rect(523, 123, 300, 92); g.clip(); pic(g, 'building', 523, 123, 1); g.restore(); pic(g, 'school', 141, 152, 34 / 32);
      g.save(); shade(g, 'rgba(14,60,120,.45)', 3, 0, 1); text(g, '하나중학교 누리집', 187, 177.4, 22, '#fff', { w: 700, ls: -.4 }); g.restore();
      text(g, '알림장', 141, 249, 17, '#1f4f94', { w: 700 }); rect(g, 141, 264.2, 654, 2, '#2f6fc4');
      const fresh = shown === 'ok' && n.newPost, list = fresh ? [n.newPost + ' · 방금', ...POSTS] : POSTS;
      list.forEach((p, i) => {
        const [, k, t, when] = p.match(/^\[(.+?)\] (.+) · (.+)$/) || ['', '', p, ''], y = 266.2 + i * 40, hot = fresh && !i, w = hot ? 700 : 400; if (hot) rect(g, 141, y, 654, 40, '#fff8e6'); line(g, y + 39, 141, 654, '#e6eaf0');
        let x = 151; x += text(g, `[${k}]`, x, y + 24.9, 14.5, hot ? '#d9480f' : '#2f6fc4', { w: 600 }) + 10; x += text(g, t, x, y + 24.9, 14.5, '#23303f', { w });
        if (hot) { box(g, x + 7, y + 11.8, 16, 16, 4, '#e5484d'); text(g, 'N', x + 15, y + 23.8, 11, '#fff', { a: 'center', w }); }
        text(g, when, 785, y + 25.1, 12.5, hot ? '#d9480f' : '#7b8794', { a: 'right', w: hot ? 600 : 400 });
      });
    },
    search(g) {
      const o = { w: 800, ls: -1.5 }, a = wide(g, '찾아봐 ', 34, o), b = wide(g, '검색', 34, o), x = 468 - (a + b) / 2; text(g, '찾아봐', x, 187, 34, '#5b4bd6', o); text(g, '검색', x + a, 187, 34, '#f0803c', o);
      box(g, 238, 207.8, 460, 44, 22, '#5b4bd6'); box(g, 240, 209.8, 400, 40, [20, 0, 0, 20], '#fff'); ic(g, 'search', 658, 219.8, 20, '#ffffff');
      card(g, 221, 275.8, 180, 106); card(g, 415, 275.8, 300, 106); const G = '#6b7280', T = '#23303f'; text(g, '오늘의 날씨', 238, 303.8, 12.5, G, { w: 600 }); pic(g, 'sun', 238, 316.8, 1); text(g, '18℃', 292, 337.3, 20, T, { w: 700 }); text(g, '맑음', 292, 355.8, 13, G);
      text(g, '많이 찾은 말', 432, 303.8, 12.5, G, { w: 600 }); ['과학 탐구 보고서 쓰는 법', '독서 골든벨 기출'].forEach((s, i) => { const y = 335.3 + i * 26; text(g, String(i + 1), 432, y, 14, '#5b4bd6', { w: 700 }); text(g, s, 452, y, 14, T); });
    },
    library(g) {
      g.fillStyle = grad(g, 113, 0, 823, 0, '#1e8a66', '#37a884'); g.fillRect(113, 123, 710, 64); pic(g, 'library', 141, 138, 34 / 32); text(g, '꿈터 도서관', 187, 163.4, 22, '#fff', { w: 700, ls: -.4 });
      [['books', 201, '이번 달 새 책 12권', 141], ['cal', 580, '대출 기간은 2주예요', 475]].forEach(([p, px, s, x]) => { card(g, x, 215, 320, 181.6); pic(g, p, px, 238, 1); text(g, s, x + 160, 367, 16, '#23303f', { w: 600, a: 'center' }); });
    }
  };
  function card(g, x, y, w, h) { g.save(); shade(g, 'rgba(20,30,60,.06)', 3, 0, 1); box(g, x, y, w, h, 10, '#e4e7ee'); g.restore(); box(g, x + 1, y + 1, w - 2, h - 2, 9, '#fff'); }

  /* ---------------- 마우스 화살표와 알림 ---------------- */
  const ARROW = new Path2D('M0 0v17.2l3.9-3.7 2.7 6.3 2.9-1.2-2.7-6.200h5.300z');
  function pointer(g, x, y) { g.save(); g.translate(x, y); g.scale(1.6, 1.6); g.lineJoin = 'round'; shade(g, 'rgba(0,0,0,.35)', 4, 1.5, 2); g.fillStyle = '#fff'; g.fill(ARROW); g.shadowColor = 'transparent'; g.strokeStyle = '#000'; g.lineWidth = 1.2; g.stroke(ARROW); g.restore(); }
  // 오른쪽 아래 알림. 책상 위에서는 이 화면이 280px 쯤으로 작게 보이므로 진짜 알림보다 글자를 훨씬 크게 쓴다
  function toast(g, mouse, keys) {
    const s = [!mouse && !keys ? '마우스·키보드가' : !mouse ? '마우스가' : '키보드가', '연결되지 않았어요'], o = { w: 600, ls: -.5 }, w = Math.max(...s.map(t => wide(g, t, 40, o))) + 136, h = 138, x = W - 12 - w, y = BY - 12 - h;
    g.save(); shade(g, 'rgba(0,0,0,.26)', 32, 0, 8); box(g, x, y, w, h, 8, '#f9f9f9'); g.restore(); edge(g, x - 1, y - 1, w + 2, h + 2, 8.5, 'rgba(0,0,0,.14)');
    if (mouse) pic(g, 'keys', x + 20, y + 32, 1.55); else if (keys) pic(g, 'mouse', x + 20, y + 32, 1.55); else { pic(g, 'keys', x + 20, y + 8, 1.35); pic(g, 'mouse', x + 26, y + 70, 1.1); }
    pic(g, 'no', x + 66, y + 82, 2.5); s.forEach((t, i) => text(g, t, x + 114, y + 60 + i * 50, 40, INK, o));
  }

  function desktop(g, st, d, m) {
    const n = st.net, mouse = d.mouseOk !== false, keys = d.keyboardOk !== false, film = !n && (st.cables || {}).headset !== undefined, doc = !n && !!m.doc && !!(st.unsaved || st.saved);
    g.drawImage(base.cv, 0, 0, W, H);
    if (n) icon(g, 2, 'browser', '브라우저'); else icon(g, 2, 'txt', st.unsaved ? '감상문*' : '감상문');
    if (n && n.browser) browser(g, n, d); if (doc) notepad(g, st); if (film) video(g, d);
    if ((n && n.browser) || doc || film) { const h = base.h - Math.round(BY * SC); g.drawImage(base.cv, 0, base.h - h, base.w, h, 0, H - h / SC, W, h / SC); }   // 창 그림자가 작업 표시줄을 덮지 않게
    const link = n && (n.link === 'wifi' ? d.net === 'airplane' ? 'plane' : d.net === 'no-link' ? 'wifi-off' : 'wifi' : 'lan');
    taskbar(g, n || doc ? 379 : 399.5, n ? 'browser' : doc ? 'note' : film ? 'player' : '', n ? !!n.browser : true, { net: link, badge: n && (d.net === 'no-link' ? 'no' : d.net === 'no-internet' ? 'warn' : ''), mute: d.sound === 'mic' });
    if (!n && (!mouse || !keys)) toast(g, mouse, keys);
    if (mouse) pointer(g, 300, 434);
  }

  /* ---------------- 켜는 중·끄는 중 ---------------- */
  // 점 여섯이 줄지어 도는 고리. css 의 os-spin 과 같은 움직임: [때, 각도]
  const SPIN = [[0, 0], [.12, 150], [.38, 300], [.5, 440], [.72, 610], [.8, 720]];
  function spinner(g, cx, cy, k, t) {
    for (let i = 0; i < 6; i++) {
      const p = (((t - i * 200) % 4600 + 4600) % 4600) / 4600; if (p >= .8) continue; const j = SPIN.findIndex((v, q) => p < SPIN[q + 1][0]), [p0, a0] = SPIN[j], [p1, a1] = SPIN[j + 1]; let u = (p - p0) / (p1 - p0); if (!(j % 2)) u = u * u * (3 - 2 * u);
      const a = (a0 + (a1 - a0) * u + 90) * Math.PI / 180; g.globalAlpha = j === 4 ? 1 - u : 1; dot(g, cx + Math.cos(a) * 21.5 * k, cy + Math.sin(a) * 21.5 * k, 2.5 * k, '#fff');
    }
    g.globalAlpha = 1;
  }
  // k = 크게 본 화면보다 몇 배 크게. 끄는 중은 #os 에서 바로 이어지므로 똑같이, 켜는 중은 책상 위에서만 보이므로 크게
  function busy(g, bg, s, k, t) { rect(g, 0, 0, W, H, bg); spinner(g, W / 2, H / 2 - 28.5 * k, k, t === undefined ? 1000 : t); text(g, s, W / 2, H / 2 + 47.5 * k, 23 * k, '#fff', { a: 'center', ls: 0 }); }

  /* ---------------- 신호 없음: 윈도우가 아니라 모니터가 스스로 띄우는 안내 상자 ---------------- */
  function noSignal(g, st) {
    g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H); const w = 440, h = 196, x = (W - w) / 2, y = (H - h) / 2;
    box(g, x, y, w, h, 3, '#737a86'); box(g, x + 2, y + 2, w - 4, h - 4, 2, grad(g, 0, y, 0, y + h, '#2d323b', '#23272e')); box(g, x + 2, y + 124, w - 4, h - 126, [0, 0, 2, 2], '#171a1f'); rect(g, x + 2, y + 123, w - 4, 1.4, '#4b515c');
    text(g, '신호 없음', W / 2, y + 90, 76, '#fff', { a: 'center', w: 600, ls: -1 }); text(g, '입력: ' + String(st.monInput || 'hdmi').toUpperCase(), W / 2, y + 173, 40, '#d3d8e2', { a: 'center', w: 600 });
  }

  let last = null, warmed = false;
  P3.paintScreen = function (g, w, h, st, d, opt) {
    last = [g, w, h, st, d, opt]; st = st || {}; d = d || {}; opt = opt || {}; SC = w / W;
    // 어떤 화면이든 맨 처음에 바탕을 만들어 둔다: 켜는 중에서 바탕화면으로 넘어갈 때 멈칫하지 않게
    if (!base || !base.ok || base.w !== w || base.h !== h) { base = makeBase(w, h); if (base.ok && !warmed) { warmed = true; setTimeout(warm, 1500); } }
    g.save(); g.scale(w / W, h / H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowColor = 'transparent'; g.lineCap = 'butt'; g.setLineDash([]);
    if (d.screen === 'desktop') desktop(g, st, d, opt.mission || {});
    else if (d.screen === 'nosignal') noSignal(g, st);
    else if (d.screen === 'boot') busy(g, '#000', '켜는 중…', 2, opt.t);
    else if (d.screen === 'shutdown') busy(g, '#00559d', '끄는 중…', 1, opt.t);
    else { g.fillStyle = '#050608'; g.fillRect(0, 0, W, H); }   // 꺼진 화면: 비치는 빛은 재질이 맡는다
    g.restore();
  };

  /* ---------------- 아이콘 읽기 ---------------- */
  // 쓸 그림을 한꺼번에 읽는다. 다 읽으면 WINUI.onload 로 장면이 다시 그린다(걸어 둔 곳이 없는 부품 보기 쪽에서는 여기서 다시 그린다)
  function preload() {
    const g = canvas(1, 1).getContext('2d'); for (const k in USED) USED[k].forEach(n => window.WINUI.draw(g, n, 0, 0, 1, k));
    if (!window.WINUI.onload) window.WINUI.onload = again;
  }
  const again = () => { if (last) P3.paintScreen(...last); };
  // 아이콘과 글꼴은 처음 쓸 때 10ms 넘게 걸린다. 한가할 때 안 보이는 canvas 에 한 장씩 미리 그려서 화면이 바뀔 때 멈칫하지 않게 한다
  function warm() {
    const g = canvas(base.w, base.h).getContext('2d'), D = { net: 'ok', sound: 'ok' }, net = (o) => ({ net: { site: 'school', browser: true, ...o } }), M = { doc: true };
    const L = [[{ unsaved: true }, D], [net({ shown: 'offline' }), { net: 'no-link' }], [net({ newPost: '[과제] 새 글', shown: 'ok' }), D], [net({ site: 'search' }), D], [net({ site: 'library', link: 'wifi' }), D], [net({ shown: 'down', link: 'wifi' }), { net: 'airplane' }], [{ cables: { headset: null } }, { sound: 'mic', mouseOk: false }]];
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60)), step = () => { const a = L.shift(); if (!a) return; g.setTransform(SC, 0, 0, SC, 0, 0); desktop(g, a[0], a[1], M); idle(step); }; idle(step);
  }
  if (window.WINUI) { preload(); P3.screenReady = window.WINUI.ready; }   // 장면을 그리기 전에 읽기 시작한다
})();
