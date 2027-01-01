/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 훈련소: 크게 그린 모니터 안에서 마우스·키보드를 직접 써 보는 훈련.
   판정 원칙
   - 왼쪽/오른쪽 버튼은 pointerdown(button 0)과 contextmenu 이벤트로 가른다 (오른쪽을 두 번 세지 않게).
   - 키는 e.code(키의 자리)로 판정한다. 한글 입력 상태에서도 e.key 는 'Process'가 될 수 있기 때문.
   - 한/영·Caps Lock 은 키를 직접 잡지 않고, 실제 입력칸에 써진 글자로 알아본다. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const W = 840, H = 532;            // 화면 안쪽 크기
  const DBL_MS = 650;                // 더블클릭 허용 간격 (기본 설정보다 조금 넉넉하게)
  const DRAG_PX = 6;                 // 이만큼 움직여야 끌기로 본다

  let cur = null;     // 진행 중인 훈련 { drill, api, timers, rafs }
  let kbMap = null;   // 화면 속 키보드 (code → 칸)

  const div = (cls, html, parent) => {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    if (parent) parent.appendChild(d);
    return d;
  };
  const screenEl = () => $('#drill-screen');
  // 화면 밖 좌표 → 화면 안쪽 좌표
  function local(e) {
    const r = screenEl().getBoundingClientRect();
    const sc = r.width / 868;
    return { x: (e.clientX - r.left) / sc - 14, y: (e.clientY - r.top) / sc - 14 };
  }
  const I = window.WINUI.icon, G = window.WINUI.glyph;
  // 꾸밈 단추(data-x): 눌러도 훈련과 상관없다고 짧게 알려 준다
  const quiet = (api, root) => root.querySelectorAll('[data-x]').forEach(b => b.addEventListener('pointerdown', (e) => { if (e.button === 0) api.tip(b.dataset.x || '그 단추는 이번 훈련에서 쓰지 않아요.'); }));
  const capBtns = (max) => `<span class="d-win-btns"><b data-x title="최소화">${G('min')}</b><b data-x title="${max ? '이전 크기로' : '최대화'}">${G(max ? 'restore' : 'max')}</b><b class="x" data-x title="닫기">${G('close')}</b></span>`;
  const taskbar = (apps, on) => `<div class="d-taskbar t-bar"><b class="d-start" data-x title="시작"><span class="wi wi-start"></span></b><span class="k-apps">${apps.map(([ic, name]) => `<b class="k-app${on === ic ? ' run on' : ''}" data-x aria-label="${name}">${I(ic)}<small>${name}</small></b>`).join('')}</span><span class="d-clock" data-x>${window.WINUI.tray()}</span></div>`;
  const nav = (...ks) => ks.map(k => `<b class="w-nb w-nb-${k}"${k === 'fwd' ? '' : ' data-x'}>${G(k)}</b>`).join('');   // 주소 줄의 작은 단추
  const PINNED = [['explorer', '파일 탐색기'], ['browser', '브라우저'], ['note', '메모장']];
  const gameBar = (ic, name) => `<div class="t-cap">${I(ic)}<span>${name}</span>${capBtns(true)}</div>`;   // 화면 가득 채운 게임의 제목 줄
  // 화면 속 키보드를 마우스로 누르면 알려 준다 (쓰던 칸의 커서는 그대로 둔다)
  const keyTip = (api) => { const kb = api.screen.querySelector('.kb'); kb.addEventListener('mousedown', (e) => e.preventDefault()); kb.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest('.kb-key')) api.tip('진짜 키보드에서 눌러요! 화면 속 키보드는 자리를 알려 주는 그림이에요.'); }); };
  const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
  const LATIN = /[A-Za-z]/;

  /* ---------------- 마우스 그림 (훈련 목표 칸) ---------------- */
  const MOUSE_SVG = `<div class="mouse-dia"><svg viewBox="0 0 80 110" width="62" height="86">
    <path d="M40 5C16 5 7 25 7 52v20c0 22 14 34 33 34s33-12 33-34V52C73 25 64 5 40 5z" fill="#fff" stroke="#A9A1C2" stroke-width="3"/>
    <path id="md-L" d="M38 8C19 9 10 26 10 50h28z" fill="#F3F0FA"/>
    <path id="md-R" d="M42 8c19 1 28 18 28 42H42z" fill="#F3F0FA"/>
    <rect id="md-W" x="35" y="17" width="10" height="23" rx="5" fill="#D8CEF2"/></svg>
    <div class="md-say" id="md-say">눌러 보세요</div></div>`;
  function flashMouse(part) {
    const p = document.getElementById('md-' + part);
    const say = document.getElementById('md-say');
    if (!p) return;
    p.classList.add('lit'); clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove('lit'), 320);
    if (say) say.textContent = { L: '왼쪽 버튼!', R: '오른쪽 버튼!', W: '휠(바퀴)!' }[part];
  }

  /* ---------------- 화면 속 키보드 ---------------- */
  const KO = { Q: 'ㅂ', W: 'ㅈ', E: 'ㄷ', R: 'ㄱ', T: 'ㅅ', Y: 'ㅛ', U: 'ㅕ', I: 'ㅑ', O: 'ㅐ', P: 'ㅔ', A: 'ㅁ', S: 'ㄴ', D: 'ㅇ', F: 'ㄹ', G: 'ㅎ', H: 'ㅗ', J: 'ㅓ', K: 'ㅏ', L: 'ㅣ', Z: 'ㅋ', X: 'ㅌ', C: 'ㅊ', V: 'ㅍ', B: 'ㅠ', N: 'ㅜ', M: 'ㅡ' };
  const L = (ch) => ['Key' + ch, `${ch}<small>${KO[ch]}</small>`, 1];
  const ROWS = [
    [['Escape', 'Esc', 1]],
    [['Backquote', '`', 1], ...'1234567890'.split('').map(n => ['Digit' + n, n, 1]), ['Minus', '-', 1], ['Equal', '=', 1], ['Backspace', '← Backspace', 2]],
    [['Tab', 'Tab', 1.5], ...'QWERTYUIOP'.split('').map(L), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps Lock', 1.8], ...'ASDFGHJKL'.split('').map(L), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'Enter ↵', 2.2]],
    [['ShiftLeft', 'Shift', 2.4], ...'ZXCVBNM'.split('').map(L), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'Shift', 2.6]],
    [['ControlLeft', 'Ctrl', 1.4], ['AltLeft', 'Alt', 1.4], ['Lang2', '한자', 1.2], ['Space', 'Space (스페이스)', 7.4], ['Lang1', '한/영', 1.2], ['ControlRight', 'Ctrl', 2.4]]
  ];
  const ARROWS = [['ArrowUp', '↑', 1, 1, 4], ['ArrowLeft', '←', 1, 0, 5], ['ArrowDown', '↓', 1, 1, 5], ['ArrowRight', '→', 1, 2, 5]];
  function buildKeyboard(parent, U, left, top, rows) {
    const box = div('kb', null, parent);
    box.style.left = left + 'px'; box.style.top = top + 'px';
    const map = {};
    const put = (code, label, w, x, y) => {
      const k = div('kb-key', label, box);
      k.style.left = (x * U) + 'px'; k.style.top = (y * U) + 'px';
      k.style.width = (w * U - 4) + 'px'; k.style.height = (U - 4) + 'px';
      k.style.fontSize = Math.round(U * (label.length > 6 ? 0.3 : 0.38)) + 'px';
      map[code] = k;
    };
    (rows || ROWS).forEach((row, y) => { let x = 0; row.forEach(([c, l, w]) => { if (c) put(c, l, w, x, y); x += w; }); }); // c 가 없으면 빈칸
    if (!rows) ARROWS.forEach(([c, l, w, x, y]) => put(c, l, w, 15.6 + x, y));
    box.style.width = ((rows ? 15 : 18.6) * U) + 'px'; box.style.height = ((rows || ROWS).length * U) + 'px';
    return map;
  }
  const KEY_NAME = (code) => {
    if (code.startsWith('Key')) return code.slice(3);
    return { Space: 'Space(스페이스)', Enter: 'Enter', Backspace: 'Backspace', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift', Tab: 'Tab', CapsLock: 'Caps Lock', Lang1: '한/영' }[code] || code.replace('Digit', '');
  };
  function kbFlash(code, cls) {
    if (!kbMap || !kbMap[code]) return;
    const k = kbMap[code];
    const c = cls || 'press';
    k.classList.add(c); clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove(c), 260);
  }

  /* ---------------- 훈련 시작·정리 ---------------- */
  function start(mission, ctx) {
    stop();
    const sc = screenEl();
    sc.innerHTML = ''; sc.className = 'drill-screen';
    kbMap = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    $('#m-looks-h').textContent = mission.desk ? '📋 할 일' : '🎯 훈련 목표';
    $('#m-looks').innerHTML = '<div id="tr-goal" class="tr-goal"></div>' + (mission.mouse ? MOUSE_SVG : '');
    const c = { timers: [], rafs: [], hint: false, hintEl: () => null, onKey: null };
    const api = {
      screen: sc,
      goal: (html) => { const g = document.getElementById('tr-goal'); if (g) g.innerHTML = html; },
      ok: (msg, sfx) => { ctx.ok(msg, sfx); refreshHint(); },
      wrong: (msg) => { ctx.wrong(msg); refreshHint(); },
      tip: (msg) => ctx.tip(msg),
      touch: () => ctx.touch(),
      win: () => { if (cur === c) { ctx.win(); halt(); } },
      fail: (msg) => { if (cur === c) { ctx.fail(msg); halt(); } },
      after: (ms, fn) => { const t = setTimeout(() => { if (cur === c) fn(); }, ms); c.timers.push(t); return t; },
      clear: (t) => clearTimeout(t),
      loop: (fn) => {
        let last = performance.now();
        const step = (now) => { if (cur !== c) return; const dt = Math.min(80, now - last) / 1000; last = now; fn(dt); c.rafs[0] = requestAnimationFrame(step); };
        c.rafs[0] = requestAnimationFrame(step);
      },
      keyboard: (parent, U, left, top, rows) => { kbMap = buildKeyboard(parent, U, left, top, rows); return kbMap; },
      setHint: (fn) => { c.hintEl = fn; },
      onKey: (fn) => { c.onKey = fn; },
      refreshHint: () => refreshHint()
    };
    c.api = api;
    cur = c;
    const make = DRILLS[mission.drill];
    if (make) c.os = make(api, mission);
  }
  function halt() { if (!cur) return; cur.timers.forEach(clearTimeout); cur.rafs.forEach(cancelAnimationFrame); cur = null; }
  function stop() { halt(); }
  const active = () => !!cur;

  // 힌트: 짚어 줄 것을 반짝이게 (움직이는 풍선도 따라가도록 요소에 직접 붙인다)
  function point() { if (!cur) return; cur.hint = true; refreshHint(); }
  function refreshHint() {
    if (!cur) return;
    document.querySelectorAll('#drill-screen .hint-glow').forEach(n => n.classList.remove('hint-glow'));
    if (!cur.hint) return;
    const t = cur.hintEl();
    (Array.isArray(t) ? t : [t]).forEach(n => n && n.classList.add('hint-glow'));
  }

  /* 입력은 한 번만 묶는다: 마우스 그림 불빛, 키보드 불빛, 키를 훈련에 넘기기 */
  function bind() {
    const sc = screenEl();
    sc.addEventListener('contextmenu', (e) => { e.preventDefault(); if (cur) flashMouse('R'); });
    sc.addEventListener('pointerdown', (e) => { if (!cur) return; if (e.button === 0) flashMouse('L'); else if (e.button === 1) { e.preventDefault(); flashMouse('W'); } });
    sc.addEventListener('wheel', () => { if (cur) flashMouse('W'); }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (!cur || !$('#scr-mission').classList.contains('on')) return;
      const inInput = e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      // 눌린 버튼이 Space·Enter 로 다시 눌리거나 화면이 움직이지 않게
      if (!inInput && ['Space', 'Enter', 'NumpadEnter', 'Backspace', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      kbFlash(e.code);
      if (kbMap && kbMap.CapsLock) kbMap.CapsLock.classList.toggle('on', !!(e.getModifierState && e.getModifierState('CapsLock')));
      if (cur.onKey) cur.onKey(e);
    }, true);
  }

  /* ---------------- 훈련 종류 ---------------- */
  const DRILLS = {};

  // 1·2. 풍선 터뜨리기 (왼쪽 / 왼쪽·오른쪽 섞어서)
  function balloonDrill(api, mixed) {
    const goalN = mixed ? 10 : 8;
    const SIDES = 'LRRLRLLRLRRL';
    const COLORS = ['#FF9A8B', '#FFC46B', '#9ED9B8', '#C7B4F2', '#8EC5F0'];
    let popped = 0, made = 0;
    const live = [];
    const sky = div('d-sky', gameBar('t-balloon', '풍선 터뜨리기'), api.screen); quiet(api, sky);
    const goal = () => api.goal(`🎈 터뜨린 풍선 <b>${popped}</b> / ${goalN}` +
      (mixed ? '<div class="tr-sub">풍선에 적힌 버튼으로 눌러요</div>' : '<div class="tr-sub">왼쪽 버튼으로 딸깍!</div>'));
    goal();
    function spawn() {
      const side = mixed ? SIDES[made % SIDES.length] : 'L';
      const b = div('balloon', `<span class="b-str"></span>${mixed ? `<span class="b-tag">${side === 'L' ? '◀ 왼쪽' : '오른쪽 ▶'}</span>` : ''}`, sky);
      b.style.background = mixed ? (side === 'L' ? '#FF9A8B' : '#8EC5F0') : COLORS[made % COLORS.length];
      const o = { el: b, side, x: 60 + ((made * 233) % (W - 180)), y: H - 110 + (made % 3) * 60, v: (mixed ? 36 : 46) + (made % 4) * 6 };
      made++;
      b.addEventListener('pointerdown', (e) => { if (e.button === 0) hit(o, 'L'); });
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); hit(o, 'R'); });
      live.push(o);
    }
    function hit(o, side) {
      if (o.gone) return;
      if (o.side !== side) {
        o.el.classList.remove('shake'); void o.el.offsetWidth; o.el.classList.add('shake');
        api.wrong(side === 'R' ? '오른쪽 버튼을 눌렀어요 — 이 풍선은 왼쪽 버튼!' : '왼쪽 버튼을 눌렀어요 — 이 풍선은 오른쪽 버튼!');
        return;
      }
      o.gone = true; o.el.classList.add('pop');
      setTimeout(() => o.el.remove(), 260);
      live.splice(live.indexOf(o), 1);
      popped++; goal();
      if (popped >= goalN) { api.ok(null, 'success'); api.win(); return; }
      api.ok(null, 'plug');
      if (made < goalN + 20) spawn();
    }
    for (let i = 0; i < 3; i++) spawn();
    api.setHint(() => { const o = live.slice().sort((a, b) => a.y - b.y).find(x => x.y < H - 40); return o && o.el; });
    let hintTick = 0;
    api.loop((dt) => {
      live.forEach(o => {
        o.y -= o.v * dt;
        if (o.y < -120) o.y = H + 40;     // 놓쳐도 다시 올라온다
        o.el.style.transform = `translate(${o.x}px, ${o.y}px)`;
      });
      hintTick += dt; if (hintTick > 0.5) { hintTick = 0; api.refreshHint(); }
    });
  }
  DRILLS.balloonL = (api) => balloonDrill(api, false);
  DRILLS.balloonLR = (api) => balloonDrill(api, true);

  // 바탕화면 공통 (아이콘 + 작업 표시줄)
  function desktop(api, on) { // on: 열려 있는 앱 [그림, 이름]
    const d = div('d-desk t-desk', taskbar(on ? PINNED.concat([on]) : PINNED, on && on[0]), api.screen);
    quiet(api, d);
    return d;
  }
  function icon(parent, name, kind, x, y) {
    const n = div('d-icon', `${I(kind)}<span>${name}</span>`, parent);
    n.style.left = x + 'px'; n.style.top = y + 'px';
    return n;
  }
  const select = (parent, n) => { parent.querySelectorAll('.d-icon.sel').forEach(x => x.classList.remove('sel')); if (n) n.classList.add('sel'); };

  // 3. 더블클릭으로 폴더 열기 → ✕ 로 닫기
  DRILLS.dblclick = (api) => {
    const d = desktop(api);
    const names = ['사진', '숙제', '음악'];
    const icons = names.map((nm, i) => icon(d, nm, 'folder', 26, 24 + i * 108));
    icon(d, '휴지통', 'trash', 26, 348);
    let step = 1, last = null, loneT = 0, lone = 0, win = null;
    const goal = () => api.goal(`${step > 1 ? '✅' : '1️⃣'} ‘숙제’ 폴더 열기<br>${step > 2 ? '✅' : '2️⃣'} 창 닫기 (✕)`);
    goal();
    icons.forEach((n, i) => {
      n.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || step !== 1) return;
        select(d, n);
        const now = performance.now();
        if (last && last.n === n && now - last.t < DBL_MS) { api.clear(loneT); last = null; open(i); return; }
        api.clear(loneT);
        last = { n, t: now };
        loneT = api.after(DBL_MS, () => {
          last = null; lone++;
          if (lone === 1) api.tip('파랗게 골라지기만 했어요. 열려면 왼쪽 버튼을 빠르게 두 번! 딸깍딸깍');
          else api.wrong('한 번만 눌렀어요. 쉬지 말고 빠르게 두 번 딸깍딸깍!');
        });
      });
      n.addEventListener('contextmenu', (e) => { e.preventDefault(); if (step === 1) api.wrong('오른쪽 버튼은 메뉴를 열어요. 폴더는 왼쪽 버튼 두 번으로 열어요.'); });
    });
    function open(i) {
      if (names[i] !== '숙제') { api.wrong(`그건 ‘${names[i]}’ 폴더예요. ‘숙제’ 폴더를 열어요.`); return; }
      step = 2; goal();
      win = div('d-win t-exp', `<div class="d-win-title"><span class="k-tab on">${I('folder')}<em class="k-tt">숙제</em><b class="w-tabx" data-w="close" title="탭 닫기">${G('close')}</b></span><b class="w-plus" data-x>${G('plus')}</b><i class="w-drag"></i><span class="d-win-btns"><b data-w="min" title="최소화">${G('min')}</b><b data-w="max" title="최대화">${G('max')}</b><b data-w="close" class="x" title="닫기">${G('close')}</b></span></div>
        <div class="k-body"><div class="w-nav">${nav('back', 'fwd', 'up', 'reload')}<div class="k-addr">${I('desktop')}${G('right1', 10)}바탕 화면${G('right1', 10)}<span>숙제</span></div><div class="w-find">숙제 검색${G('search', 13)}</div></div>
        <div class="w-cmd"><b data-x>${G('plus')}새로 만들기${G('down1', 9)}</b><hr>${['cut', 'copy', 'paste', 'rename', 'share', 'del'].map(k => `<b data-x>${G(k)}</b>`).join('')}<hr><b data-x>${G('sort')}정렬${G('down1', 9)}</b><b data-x>${G('view')}보기${G('down1', 9)}</b><b data-x>${G('more')}</b></div>
        <div class="k-exp"><div class="k-side">${[['desktop', '바탕 화면'], ['docs', '문서'], ['down', '다운로드'], ['pics', '사진'], ['usb', 'USB (E:)'], ['trash', '휴지통']].map(([k, t]) => `<div class="k-side-i${k === 'desktop' ? ' on' : ''}" data-x="그 폴더는 이번 훈련에서 열지 않아도 돼요.">${I(k)}<span>${t}</span></div>`).join('')}</div>
        <div class="k-main"><div class="k-list">${['수학 익힘책 풀이.hwp', '과학 보고서.hwp', '모둠 사진.png'].map(t => `<div class="k-file">${I(window.WINUI.fileIcon(t))}<span>${t}</span></div>`).join('')}</div></div></div>
        <div class="w-status"><span>3개 항목</span></div></div>`, d);
      quiet(api, win); d.querySelector('.k-app').classList.add('run', 'on');   // 작업 표시줄에도 열린 표시
      win.querySelectorAll('.k-file').forEach(f => { // 파일은 골라지기만 한다
        f.addEventListener('pointerdown', () => { win.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); f.classList.add('sel'); });
        f.addEventListener('dblclick', () => api.tip('파일은 열지 않아도 돼요. 이제 창을 닫아 봐요.'));
      });
      win.querySelectorAll('[data-w]').forEach(b => b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const w = b.getAttribute('data-w');
        if (w === 'close') { win.remove(); step = 3; goal(); api.ok(null, 'click'); api.win(); }
        else api.tip(w === 'min' ? '그건 ‘최소화(—)’ 버튼이에요. 창을 닫는 건 ✕!' : '그건 ‘최대화(▢)’ 버튼이에요. 창을 닫는 건 ✕!');
      }));
      api.ok('열렸어요! 이제 창을 닫아 봐요.', 'plug');
    }
    api.setHint(() => step === 1 ? icons[1] : win && win.querySelector('.x'));
  };

  // 4. 오른쪽 클릭 메뉴로 새 폴더 만들고 이름 바꾸기
  DRILLS.rightclick = (api) => {
    const d = desktop(api);
    icon(d, '내 PC', 'pc', 26, 24); icon(d, '휴지통', 'trash', 26, 132);
    const spot = div('d-spot', '빈 곳', d); // 힌트 때 보여 줄 빈 자리
    let step = 1, menu = null, sub = null, input = null, leftTry = 0, at = { x: 420, y: 200 }, latinTold = false;
    const goal = () => api.goal(`${step > 1 ? '✅' : '1️⃣'} 빈 곳에서 오른쪽 클릭 → 새로 만들기 → 폴더<br>${step > 2 ? '✅' : '2️⃣'} 이름을 <b>모둠과제</b>로 쓰고 Enter`);
    goal();
    const closeMenu = () => { if (menu) menu.remove(); menu = null; sub = null; api.refreshHint(); };
    d.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (step !== 1 || e.target.closest('.d-menu')) return;
      if (e.target.closest('.d-icon')) { api.tip('아이콘 위가 아니라 아무것도 없는 빈 곳에서 오른쪽 클릭!'); return; }
      closeMenu();
      const p = local(e); at = p;
      menu = div('d-menu', `<div data-m="view">${G('t-grid')}보기<em>${G('right1', 11)}</em></div><div data-m="sort">${G('sort')}정렬 기준<em>${G('right1', 11)}</em></div><div data-m="refresh">${G('reload')}새로 고침</div><hr>
        <div data-m="new" class="has-sub">${G('t-new')}새로 만들기<em>${G('right1', 11)}</em></div><hr><div data-m="disp">${G('t-disp')}디스플레이 설정</div><div data-m="me">${G('t-brush')}개인 설정</div>`, d);
      menu.style.left = Math.min(p.x, W - 380) + 'px'; menu.style.top = Math.min(p.y, H - 290) + 'px';
      const nw = menu.querySelector('[data-m=new]');
      const openSub = () => {
        if (sub) return;
        sub = div('d-menu d-sub', `<div data-s="folder">${I('folder')}폴더</div><div data-s="txt">${I('txt')}텍스트 문서</div><div data-s="bmp">${I('png')}비트맵 이미지</div>`, menu);
        sub.style.left = '186px'; sub.style.top = (nw.offsetTop - 6) + 'px';
        sub.querySelectorAll('[data-s]').forEach(s => s.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation(); if (ev.button !== 0) return;
          const k = s.getAttribute('data-s');
          if (k !== 'folder') { api.wrong(k === 'txt' ? '그건 텍스트 문서예요. 📁 폴더를 골라요.' : '그건 그림 파일이에요. 📁 폴더를 골라요.'); return; }
          makeFolder();
        }));
        api.touch(); api.refreshHint();
      };
      nw.addEventListener('pointerenter', openSub);
      nw.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); if (ev.button === 0) openSub(); });
      menu.querySelectorAll('[data-m]:not(.has-sub)').forEach(m => m.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation(); if (ev.button !== 0) return;
        api.tip('그 메뉴가 아니에요. ‘새로 만들기’에 마우스를 올려 봐요.');
      }));
      api.ok('메뉴가 열렸어요! 오른쪽 클릭은 “여기서 뭘 할까?” 메뉴예요.', 'look');
    });
    d.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.d-menu') || e.target.tagName === 'INPUT') return;
      if (menu) { closeMenu(); return; }   // 다른 곳을 누르면 메뉴는 닫힌다
      if (step !== 1 || e.target.closest('.d-icon,[data-x]')) return;
      leftTry++;
      if (leftTry === 1) api.tip('왼쪽 클릭은 고르기만 해요. 메뉴는 오른쪽 버튼으로 열어요!');
      else api.wrong('왼쪽 버튼을 눌렀어요 — 메뉴는 오른쪽 버튼!');
    });
    function makeFolder() {
      closeMenu(); step = 2; goal();
      spot.remove();
      const n = icon(d, '', 'folder', Math.min(Math.max(at.x - 42, 130), W - 120), Math.min(Math.max(at.y - 30, 10), H - 170));
      n.classList.add('sel');
      n.querySelector('span').outerHTML = '<input class="d-rename" value="새 폴더" maxlength="12">';
      input = n.querySelector('input');
      setTimeout(() => { input.focus(); input.select(); }, 30);
      input.addEventListener('input', () => {
        api.touch();
        if (!latinTold && LATIN.test(input.value)) { latinTold = true; api.tip('영어로 써지고 있어요! [한/영] 키를 한 번 누르고, 지운 뒤 다시 써요.'); }
      });
      // 한글은 Enter 를 누르는 순간 글자가 완성되므로 손을 뗄 때 확인한다
      input.addEventListener('keyup', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') check(); });
      api.ok('새 폴더가 생겼어요! 이름이 파랗게 골라져 있으니 바로 써요.', 'plug');
    }
    function check() {
      if (step !== 2) return;
      const v = input.value.trim();
      if (v === '모둠과제') { step = 3; goal(); input.blur(); input.outerHTML = '<span>모둠과제</span>'; api.ok(null, 'click'); api.win(); return; }
      if (v === '새 폴더' || v === '') { api.tip('이름을 지우고 ‘모둠과제’라고 써요.'); input.select(); return; }
      if (LATIN.test(v)) api.wrong(`영어로 써졌어요(“${v}”). [한/영] 키로 한글로 바꿔요.`);
      else api.wrong(`이름이 달라요: “${v}”. ‘모둠과제’로 써요.`);
      input.focus(); input.select();
    }
    api.setHint(() => step === 2 ? input : (sub ? sub.querySelector('[data-s=folder]') : menu ? menu.querySelector('[data-m=new]') : spot));
  };

  // 5. 끌어서 휴지통에 버리기
  DRILLS.drag = (api) => {
    const d = desktop(api);
    const files = [
      { name: '낙서.png', kind: 'png', x: 150, y: 50, junk: true },
      { name: '연습.txt', kind: 'txt', x: 340, y: 200, junk: true },
      { name: '숙제.hwp', kind: 'hwp', x: 120, y: 290, junk: false },
      { name: '복사본(1).txt', kind: 'txt', x: 560, y: 70, junk: true }
    ];
    const trash = icon(d, '휴지통', 'trash', 700, 330);
    let trashed = 0, lone = 0;
    const goal = () => api.goal('휴지통으로 끌어다 버릴 파일<br>' +
      files.filter(f => f.junk).map(f => `${f.done ? '✅' : '⬜'} ${f.name}`).join('<br>') + '<div class="tr-sub">숙제.hwp 는 남겨 둬요!</div>');
    goal();
    const overTrash = (x, y) => x > 690 && x < 800 && y > 320 && y < 430;
    files.forEach(f => {
      const n = icon(d, f.name, f.kind, f.x, f.y);
      f.el = n;
      let drag = null;
      n.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        select(d, n);
        const p = local(e);
        drag = { sx: p.x, sy: p.y, ox: f.x, oy: f.y, moving: false };
        n.setPointerCapture(e.pointerId);
      });
      n.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const p = local(e);
        if (!drag.moving && Math.hypot(p.x - drag.sx, p.y - drag.sy) < DRAG_PX) return;
        drag.moving = true; n.classList.add('lift');
        // 화면 밖으로 끌어도 사라지지 않게 화면 안에 붙잡아 둔다
        f.x = Math.max(0, Math.min(W - 96, drag.ox + p.x - drag.sx)); f.y = Math.max(0, Math.min(H - 42 - 96, drag.oy + p.y - drag.sy));
        n.style.left = f.x + 'px'; n.style.top = f.y + 'px';
        trash.classList.toggle('drop', overTrash(p.x, p.y));
        api.touch();
      });
      n.addEventListener('pointerup', (e) => {
        if (!drag) return;
        const dr = drag; drag = null; n.classList.remove('lift'); trash.classList.remove('drop');
        if (!dr.moving) {
          lone++;
          if (lone <= 2) api.tip('골랐어요. 이번엔 왼쪽 버튼을 꾹 누른 채로 휴지통까지 끌고 가서 손을 떼요.');
          return;
        }
        const p = local(e);
        if (!overTrash(p.x, p.y)) return;          // 다른 곳에 놓으면 그 자리로 옮겨진다
        if (!f.junk) {
          f.x = dr.ox; f.y = dr.oy; n.style.left = f.x + 'px'; n.style.top = f.y + 'px';
          api.wrong('앗! 숙제는 버리면 안 돼요. 제자리로 돌려놨어요.');
          return;
        }
        f.done = true; n.remove(); trashed++;
        trash.classList.add('full'); goal();
        if (trashed >= 3) { api.ok(null, 'success'); api.win(); } else api.ok('휴지통에 쏙! 🗑️', 'unplug');
      });
      n.addEventListener('contextmenu', (e) => { e.preventDefault(); api.wrong('오른쪽 버튼을 눌렀어요 — 끌 때는 왼쪽 버튼을 꾹!'); });
    });
    api.setHint(() => { const f = files.find(x => x.junk && !x.done); return f ? [f.el, trash] : null; });
  };

  // 6. 휠로 내려 읽고, 다시 올라가 답 찾기
  DRILLS.wheel = (api) => {
    const d = desktop(api, ['docs', '문서 보기']);
    const para = (t) => `<p>${t}</p>`;
    const win = div('d-win d-letter', `<div class="d-win-title"><span class="w-ttl">${I('docs')}<em>가정통신문 — 체험학습 안내</em></span>${capBtns()}</div>
      <div class="k-menubar"><span data-x>파일</span><span data-x>편집</span><span data-x>보기</span></div>
      <div class="d-scroll" id="tr-scroll"><div class="t-page"><h3>🌳 숲 체험학습 안내</h3>
      ${para('학부모님, 안녕하세요. 다음 주 수요일에 2학년 숲 체험학습이 있습니다.')}
      ${para('아침 8시 40분까지 운동장에 모여 버스를 타고 출발합니다. 늦지 않도록 도와주세요.')}
      ${para('숲에서는 나무 이름 찾기, 곤충 관찰, 모둠별 지도 그리기를 합니다.')}
      ${para('비가 많이 오면 학교에서 과학 실험 활동으로 바꾸어 진행합니다.')}
      <p class="d-key" id="tr-key">🎒 준비물: <b>도시락과 물</b> (편한 운동화를 신고 오세요)</p>
      ${para('돌아오는 시간은 오후 2시 30분쯤이며, 평소처럼 하교합니다.')}
      ${para('숲에서 꽃이나 나뭇가지를 꺾지 않도록 집에서도 한 번 이야기해 주세요.')}
      ${para('궁금한 점은 담임 선생님께 알림장으로 물어봐 주세요.')}
      ${para('늘 학교를 믿고 함께해 주셔서 고맙습니다.')}
      <div class="d-quiz"><b>✏️ 확인 문제</b><br>체험학습 준비물은 무엇이었나요?
        <div class="d-ans"><button data-a="0">우산과 장화</button><button data-a="1">도시락과 물</button><button data-a="2">체육복과 줄넘기</button></div></div></div></div>
      <div class="w-status"><span>1 / 1쪽</span><span>100%</span></div>`, d);
    quiet(api, win);
    const box = win.querySelector('#tr-scroll');
    let bottom = false, done = false, wheels = 0;
    const goal = () => api.goal(`${bottom ? '✅' : '1️⃣'} 휠을 굴려 맨 아래까지 내리기<br>${done ? '✅' : '2️⃣'} 확인 문제 맞히기` +
      '<div class="tr-sub">답을 잊었다면 휠을 위로 굴려 다시 찾아요</div>');
    goal();
    box.addEventListener('wheel', () => { wheels++; api.touch(); }, { passive: true });
    box.addEventListener('scroll', () => {
      api.touch();
      if (!bottom && box.scrollTop + box.clientHeight >= box.scrollHeight - 6) { bottom = true; goal(); api.ok(wheels ? '맨 아래까지 내려왔어요!' : '맨 아래까지 왔어요! 다음엔 가운데 휠도 굴려 봐요.', 'look'); }
    });
    win.querySelectorAll('[data-a]').forEach(b => b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || done) return;
      if (b.getAttribute('data-a') === '1') { done = true; goal(); b.classList.add('right'); api.ok(null, 'success'); api.win(); }
      else { b.classList.add('nope'); api.wrong('아니에요! 휠을 위로 굴려서 ‘준비물’을 다시 찾아봐요.'); }
    }));
    api.setHint(() => bottom ? win.querySelector('#tr-key') : box);
  };

  // 7. 떨어지는 키 잡기 (키의 자리 e.code 로 판정)
  DRILLS.keys = (api, mission) => {
    const SEQ = ['Space', 'Enter', 'KeyF', 'KeyJ', 'Backspace', 'ArrowUp', 'KeyA', 'ArrowDown', 'Space', 'KeyK', 'ArrowLeft', 'KeyS', 'Enter', 'ArrowRight', 'KeyL', 'Escape', 'KeyD', 'Backspace', 'KeyH', 'Space'];
    const goalN = 15, FLOOR = 292;
    const zone = div('d-fall', gameBar('t-keys', '떨어지는 키 잡기') + '<div class="d-floor"></div>', api.screen); quiet(api, zone);
    div('t-kbd', null, api.screen);
    const kb = api.keyboard(api.screen, 38, 66, 300); keyTip(api);
    let caught = 0, made = 0, wait = 0.4, lastTip = 0;
    const live = [];
    const goal = () => api.goal(`⌨️ 잡은 키 <b>${caught}</b> / ${goalN}<div class="tr-sub">떨어지는 키를 바닥에 닿기 전에 눌러요<br>놓친 키 ✋ ${mission.maxWrong}개면 다시!</div>`);
    goal();
    const capLabel = (code) => code.startsWith('Key') ? `${code.slice(3)}<small>${KO[code.slice(3)]}</small>` : KEY_NAME(code);
    function spawn() {
      const code = SEQ[made % SEQ.length];
      const wide = ['Space', 'Enter', 'Backspace', 'Escape'].includes(code);
      const el = div('d-cap' + (wide ? ' wide' : ''), capLabel(code), zone);
      const used = live.map(o => o.x);
      let x = 70 + ((made * 197) % (W - 240));
      if (used.some(u => Math.abs(u - x) < 150)) x = (x + 330) % (W - 200) + 40;
      live.push({ code, el, x, y: -60, v: Math.min(78, 40 + caught * 2.4) });
      made++;
    }
    api.onKey((e) => {
      if (e.repeat) return;
      api.touch();
      const hits = live.filter(o => o.code === e.code).sort((a, b) => b.y - a.y);
      if (hits.length) {
        const o = hits[0];
        live.splice(live.indexOf(o), 1);
        o.el.classList.add('pop'); setTimeout(() => o.el.remove(), 260);
        if (kb[e.code]) { kb[e.code].classList.add('good'); setTimeout(() => kb[e.code] && kb[e.code].classList.remove('good'), 300); }
        caught++; goal();
        if (caught >= goalN) { api.ok(null, 'success'); api.win(); } else api.ok(null, 'plug');
        return;
      }
      if (live.length && performance.now() - lastTip > 1400) {
        lastTip = performance.now();
        const t = live.slice().sort((a, b) => b.y - a.y)[0];
        api.tip(`그건 ${KEY_NAME(e.code)} 키예요. 떨어지는 건 ${KEY_NAME(t.code)}!`);
      }
    });
    api.setHint(() => live.map(o => kb[o.code]).concat(live.map(o => o.el)));
    let hintTick = 0;
    api.loop((dt) => {
      wait -= dt;
      const maxLive = caught < 4 ? 1 : 2;
      if (wait <= 0 && live.length < maxLive) { spawn(); wait = caught < 4 ? 0.6 : 1.4; }
      for (let i = live.length - 1; i >= 0; i--) {
        const o = live[i];
        o.y += o.v * dt;
        o.el.style.transform = `translate(${o.x}px, ${o.y}px)`;
        if (o.y > FLOOR - 56) {
          live.splice(i, 1); o.el.classList.add('miss'); setTimeout(() => o.el.remove(), 400);
          api.wrong(`${KEY_NAME(o.code)} 키를 놓쳤어요!`);
          if (!cur) return;
        }
      }
      hintTick += dt; if (hintTick > 0.3) { hintTick = 0; api.refreshHint(); }
    });
  };

  // 8. 로그인: 한/영, Caps Lock, Shift
  DRILLS.login = (api) => {
    const ID = 'hana2026', PW = 'Go!2026';
    const web = div('t-web', `<div class="d-win-title"><span class="k-tab on">${I('browser')}<em class="k-tt">우리 학교 누리집</em><b class="w-tabx" data-x title="탭 닫기">${G('close')}</b></span><b class="w-plus" data-x>${G('plus')}</b><i class="w-drag"></i>${capBtns(true)}</div>
      <div class="w-nav">${nav('back', 'fwd', 'reload')}<div class="k-addr">${G('lock')}<span>school.hana.kr/login</span>${nav('star')}</div>${nav('more')}</div><div class="t-site"></div>`, api.screen);
    quiet(api, web);
    const form = div('d-login', `<div class="d-login-h">🏫 우리 학교 누리집 로그인</div>
      <label>아이디<input id="tr-id" autocomplete="off" spellcheck="false" maxlength="20"></label>
      <label>비밀번호 <small>(연습이라 글자가 보여요)</small><input id="tr-pw" autocomplete="off" spellcheck="false" maxlength="20"></label>
      <div class="d-caps" id="tr-caps">⇪ Caps Lock 이 켜져 있어요 — 대문자만 써져요</div>
      <button id="tr-go">로그인</button>`, web.querySelector('.t-site'));
    div('t-kbd low', null, api.screen);
    api.keyboard(api.screen, 32, 122, 334); keyTip(api);
    const id = form.querySelector('#tr-id'), pw = form.querySelector('#tr-pw');
    let okId = false, hangulNow = false, upperTold = false;
    const goal = () => api.goal(`아이디: <b>${ID}</b><br>비밀번호: <b>${PW}</b><div class="tr-sub">G 와 ! 는 Shift 를 누른 채로 눌러요</div>`);
    goal();
    setTimeout(() => id.focus(), 60);
    const caps = (e) => { const on = !!(e.getModifierState && e.getModifierState('CapsLock')); form.querySelector('#tr-caps').classList.toggle('on', on); };
    [id, pw].forEach(inp => {
      inp.addEventListener('keydown', caps);
      inp.addEventListener('input', () => {
        api.touch();
        const h = HANGUL.test(inp.value);
        if (h && !hangulNow) api.tip('한글로 써지고 있어요! [한/영] 키를 한 번 누르고, 지운 다음 다시 써요.');
        hangulNow = h;
        if (inp === id && !upperTold && /[A-Z]/.test(id.value)) { upperTold = true; api.tip('아이디는 소문자예요. Caps Lock 불이 켜져 있으면 한 번 눌러 꺼요.'); }
      });
      inp.addEventListener('keyup', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (inp === id && !pw.value) pw.focus(); else submit(); } });
    });
    form.querySelector('#tr-go').addEventListener('click', submit);
    function submit() {
      const a = id.value.trim(), b = pw.value.trim();
      if (a !== ID) {
        api.wrong(a ? `아이디가 달라요. 지금은 “${a}”` + (HANGUL.test(a) ? ' — 한글이에요! [한/영] 키' : /[A-Z]/.test(a) ? ' — 대문자예요! Caps Lock' : '') : '아이디 칸이 비어 있어요.');
        id.focus(); id.select(); return;
      }
      okId = true;
      if (b !== PW) {
        api.wrong(b ? `비밀번호가 달라요. 지금은 “${b}” — G 와 ! 는 Shift 를 누른 채로!` : '비밀번호 칸이 비어 있어요.');
        pw.focus(); pw.select(); return;
      }
      api.ok(null, 'success'); api.win();
    }
    api.setHint(() => {
      const keys = ['ShiftLeft', 'ShiftRight', 'Lang1', 'CapsLock'].map(c => kbMap && kbMap[c]);
      return [okId || id.value.trim() === ID ? pw : id].concat(keys);
    });
  };

  /* 인터넷 상황실 훈련: 인터넷이 오는 길을 직접 끊어 보고(끊은 곳 → 누가 안 되나), 거꾸로 맞혀 본다(누가 안 되나 → 끊긴 곳) */
  DRILLS.netRoad = (api) => {
    const P = { me: [105, 105], pal: [105, 305], router: [350, 205], out: [545, 205], school: [735, 105], search: [735, 305], lan: [228, 155] };
    const root = div('nr', `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"></svg><div class="d-win-title"><span class="w-ttl">${I('t-net')}<em>인터넷이 오는 길</em></span>${capBtns(true)}</div>${taskbar([['t-net', '인터넷이 오는 길']], 't-net')}`, api.screen), svg = root.firstChild;
    quiet(api, root);
    const line = (a, b, dash) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); [['x1', P[a][0]], ['y1', P[a][1]], ['x2', P[b][0]], ['y2', P[b][1]], ['stroke', dash ? '#7FC8A9' : a === 'me' ? '#E9B949' : '#B9B2CE'], ['stroke-width', 7], ['stroke-linecap', 'round']].forEach(([k, v]) => l.setAttribute(k, v)); if (dash) l.setAttribute('stroke-dasharray', '2 14'); svg.appendChild(l); return l; };
    const lanLine = line('me', 'router'); line('pal', 'router', true); line('router', 'out'); line('out', 'school'); line('out', 'search');
    const node = (k, ic, name, cls) => { const b = document.createElement('button'); b.className = 'nr-n ' + (cls || ''); b.dataset.k = k; b.innerHTML = `<i>${ic}</i>${name}<span class="nr-x">${G('close')}</span>`; b.style.left = P[k][0] + 'px'; b.style.top = P[k][1] + 'px'; b.addEventListener('click', () => { api.touch(); onNode(k); }); root.appendChild(b); return b; };
    const N = { me: node('me', I('pc'), '내 컴퓨터'), pal: node('pal', I('t-phone'), '옆 친구'), router: node('router', I('t-router'), '공유기'), out: node('out', I('browser'), '바깥 인터넷'), school: node('school', I('t-school'), '학교 누리집'), search: node('search', I('t-search'), '검색 사이트'), lan: node('lan', I('t-lan'), '랜선', 'wire') };
    const wifi = div('nr-tag', G('wifi') + '와이파이', root); wifi.style.left = '228px'; wifi.style.top = '262px';
    const chips = {};
    ['me', 'pal'].forEach(d => { const c = div('nr-chips', '', root); c.style.left = P[d][0] + 'px'; c.style.top = (P[d][1] + 60) + 'px'; chips[d] = c; });
    const go = document.createElement('button'); go.className = 'nr-go'; root.appendChild(go);
    const say = div('nr-say', '', root);
    const slots = div('nr-slots', '', root);
    const RULE = { lan: [I('t-lan') + '랜선이 빠지면', '나만 안 돼요'], router: [I('t-router') + '공유기가 멈추면', '모두 안 돼요'], school: [I('t-school') + '사이트가 멈추면', '그 사이트만 안 돼요'] };
    const found = {};
    const drawSlots = () => { slots.innerHTML = Object.keys(RULE).map(k => `<div class="${found[k] ? 'on' : ''}">${RULE[k][0]}<b>${found[k] ? RULE[k][1] : '?'}</b></div>`).join(''); };
    drawSlots();

    const STEPS = [
      { goal: '<b>▶ 사이트 열기</b>를 눌러요.<div class="tr-sub">내가 누른 것이 어디를 지나 사이트까지 다녀오는지 봐요.</div>' },
      { cut: 'lan', goal: '<b>' + I('t-lan') + ' 랜선</b>을 눌러 빼 봐요.<div class="tr-sub">누가 안 될까요? 나? 옆 친구?</div>', say: '<b>나만</b> 안 돼요! 옆 친구는 와이파이로 이어져서 잘 돼요.' },
      { cut: 'router', goal: '<b>' + I('t-router') + ' 공유기</b>를 눌러 꺼 봐요.<div class="tr-sub">이번엔 누가 안 될까요?</div>', say: '<b>모두</b> 안 돼요! 랜선도 와이파이도 공유기를 지나가니까요.' },
      { cut: 'school', goal: '<b>' + I('t-school') + ' 학교 누리집</b>을 눌러 멈춰 봐요.<div class="tr-sub">검색 사이트는 어떻게 될까요?</div>', say: '<b>그 사이트만</b> 안 돼요! 검색 사이트는 잘 열려요.' }
    ];
    let step = 0, mode = 'free', broken = null, trips = [], rounds = [], round = 0;
    const fails = (dev, site) => broken === 'router' || broken === 'out' || (broken === 'lan' && dev === 'me') || (broken === 'school' && site === 'school');
    const showCut = (k) => { Object.keys(N).forEach(x => N[x].classList.toggle('cut', x === k)); lanLine.setAttribute('opacity', k === 'lan' ? 0.25 : 1); };
    const clearChips = (t) => { chips.me.innerHTML = chips.pal.innerHTML = t || ''; };
    const results = () => ['me', 'pal'].forEach(d => { chips[d].innerHTML = [['school', I('t-school')], ['search', I('t-search')]].map(([s, i]) => fails(d, s) ? `<b class="bad">${i} ✕</b>` : `<b class="ok">${i} ○</b>`).join(''); });
    // 사이트를 여는 요청이 길을 따라갔다 온다. 끊긴 곳에서 멈춘다
    function send(done) {
      clearChips(); mode = 'busy'; go.style.display = 'none';
      trips = [];
      ['me', 'pal'].forEach(d => ['school', 'search'].forEach(s => {
        let pts = [P[d], P.router, P.out, P[s]], stopAt = null;
        if (broken === 'lan' && d === 'me') { pts = [P.me, P.lan]; stopAt = 1; } else if (broken === 'router') { pts = [P[d], P.router]; stopAt = 1; } else if (broken === 'school' && s === 'school') stopAt = 1;
        if (!stopAt) pts = pts.concat([P.out, P.router, P[d]]);
        const e = div('nr-p', I(s === 'school' ? 't-school' : 't-search'), root);
        trips.push({ e, pts, i: 0, t: 0, off: (d === 'me' ? -8 : 8) + (s === 'school' ? -10 : 10), stop: !!stopAt });
      }));
      trips.done = done;
    }
    api.loop((dt) => {
      if (!trips.length) return;
      let live = 0;
      trips.forEach(p => {
        if (p.end) return;
        live++;
        const a = p.pts[p.i], b = p.pts[p.i + 1]; p.t += dt * 330 / Math.hypot(b[0] - a[0], b[1] - a[1]);
        const k = Math.min(1, p.t);
        p.e.style.left = (a[0] + (b[0] - a[0]) * k) + 'px'; p.e.style.top = (a[1] + (b[1] - a[1]) * k + p.off) + 'px';
        if (p.t >= 1) { p.i++; p.t = 0; if (p.i >= p.pts.length - 1) { p.end = true; if (p.stop) { p.e.innerHTML = G('close'); p.e.classList.add('boom'); } else p.e.remove(); } }
      });
      if (!live) { const f = trips.done; trips = []; f(); }
    });
    const wipe = () => root.querySelectorAll('.nr-p').forEach(n => n.remove());
    const button = (t, fn) => { go.textContent = t; go.style.display = 'block'; go.onclick = () => { api.touch(); fn(); }; api.refreshHint(); };
    function begin() {
      wipe(); broken = null; showCut(null); clearChips(); say.innerHTML = ''; mode = 'cut';
      api.goal(`<b>${step + 1}/5</b> ${STEPS[step].goal}`);
      if (step === 0) button('▶ 사이트 열기', () => { api.ok(null); send(() => { results(); say.innerHTML = '컴퓨터 → 공유기 → 바깥 인터넷 → 사이트. <b>이 길</b>이 다 이어져야 열려요.'; button('다음 ▶', () => { step = 1; begin(); }); }); });
      else { go.style.display = 'none'; api.refreshHint(); }
    }
    function startRounds() {
      mode = 'guess'; wipe(); showCut(null);
      if (!rounds.length) { rounds = ['lan', 'router', 'school']; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rounds[i], rounds[j]] = [rounds[j], rounds[i]]; } }
      broken = rounds[round]; mode = 'busy'; go.style.display = 'none';
      api.goal(`<b>5/5</b> 이번엔 거꾸로! (${round + 1}/3)<br>누가 안 되는지 보고 <b>끊긴 곳</b>을 눌러요.<div class="tr-sub">아래 표를 보면서 해도 돼요.</div>`);
      say.innerHTML = '어디가 끊겼을까요?'; clearChips('<b>…</b>');
      api.after(900, () => { results(); mode = 'guess'; api.refreshHint(); });
    }
    function onNode(k) {
      if (mode === 'cut') {
        const want = STEPS[step].cut;
        if (!want) { api.tip('먼저 ▶ 사이트 열기를 눌러 봐요.'); return; }
        if (k !== want) { api.tip(`이번에는 ${{ lan: '🔗 랜선을', router: '📡 공유기를', school: '🏫 학교 누리집을' }[want]} 눌러 봐요.`); return; }
        broken = k; showCut(k); api.ok(null, 'unplug');
        send(() => { results(); found[k] = true; drawSlots(); say.innerHTML = STEPS[step].say; button(step < 3 ? '다음 ▶' : '맞혀 보기 ▶', () => { step++; if (step < 4) begin(); else startRounds(); }); });
      } else if (mode === 'guess') {
        const hit = k === broken || (broken === 'router' && k === 'out');
        if (!hit) {
          api.wrong(k === 'search' ? '검색 사이트는 멀쩡해요. ○ 와 ✕ 를 다시 봐요.' : k === 'me' || k === 'pal' ? '기기 말고, 길에서 끊긴 곳을 찾아봐요.' : broken === 'lan' ? '옆 친구는 잘 돼요. 나만 지나가는 곳은 어디일까요?' : broken === 'router' ? '나도 옆 친구도 안 돼요. 둘 다 지나가는 곳은 어디일까요?' : '검색 사이트는 잘 열려요. 안 되는 것은 하나뿐이에요.');
          return;
        }
        showCut(k); mode = 'busy';
        say.innerHTML = `맞아요! ${broken === 'router' ? '<b>모두</b> 안 되면 공유기나 바깥 인터넷이에요.' : broken === 'lan' ? '<b>나만</b> 안 되면 내 컴퓨터 쪽이에요.' : '<b>한 사이트만</b> 안 되면 그 사이트예요.'}`;
        api.ok(null, 'success'); round++;
        api.after(1700, () => { if (round >= 3) api.win(); else startRounds(); });
      }
    }
    api.setHint(() => go.style.display !== 'none' ? go : mode === 'cut' || mode === 'guess' ? N[mode === 'cut' ? STEPS[step].cut : broken] : null);
    begin();
  };

  const os = () => (cur && cur.os) || null; // 화면 속 운영체제 (종합 출동 사건 수첩이 읽는다)
  window.TRAIN = { start, stop, active, point, os, bind, flashMouse, DRILLS, h: { div, DBL_MS, W, H, L } };
  window.__train = { get cur() { return cur; } };
})();
