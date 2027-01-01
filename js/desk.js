/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 창·파일실: 크게 본 화면 속 작은 운영체제 (마우스만 쓴다. 단축키는 단축키 도장에서)
   규칙 (design/rules.md 의 W1~W7)
   W1 최소화(—)는 창을 끄는 게 아니라 작업 표시줄로 내려 두는 것. 작업 표시줄 단추를 누르면 돌아온다. 끄는 것은 ✕.
   W2 창은 겹친다. 맨 앞 창만 다 보인다. 작업 표시줄 단추를 누르면 그 창이 맨 앞으로 온다.
   W3 최대화(▢)는 화면 가득, 다시 누르면(❐) 원래 크기. 제목 표시줄을 두 번 눌러도 같다.
   W4 창은 맨 위 제목 표시줄을 잡고 끌어 옮긴다.
   W5 인터넷에서 받은 파일은 보통 '다운로드' 폴더로 간다.
   W6 저장 창에서 저장 위치(폴더)와 파일 이름을 확인하고 저장한다. 처음 저장할 때는 '저장'도 저장 창을 연다.
   W7 지운 파일은 휴지통에 남는다. 복원하면 원래 자리로 간다. 휴지통을 비우면 되살릴 수 없다.
   W8 창 분할: 제목 표시줄을 잡고 화면 왼쪽·오른쪽 끝까지 끌면 화면 반쪽에 붙는다. 위쪽 끝은 최대화. 붙은 창을 끌어 내리면 원래 크기.
      단축키로는 Win+← / Win+→ (반쪽), Win+↑ (최대화), Win+↓ (원래 크기·내리기).
   단축키 도장 (K1~K7): 아래 화면 키보드의 Ctrl·Alt·Shift·Win 은 한 번 누르면 켜진 채로 있다가 다음 키와 함께 눌린다.
   진짜 키보드의 Ctrl 조합도 받는다. Alt+Tab·Win 조합은 보통 진짜 컴퓨터(운영체제)가 먼저 가져간다.
   그래서 화면 키보드로 연습하거나, 지원하는 브라우저(크롬·엣지 등)에서는 '전체 화면 + 키보드 잠금'으로 진짜 키를 게임이 받게 한다.
   시범(수리 맡기기)이 가짜 마우스 신호로도 움직일 수 있게, 모든 입력은 pointerdown·pointermove·pointerup·contextmenu 로만 받는다. */
(function () {
  'use strict';
  const T = window.TRAIN;
  const { div, DBL_MS, W, H, L } = T.h;
  const TB = 42, WH = H - TB;        // 작업 표시줄 높이, 창이 쓸 수 있는 높이
  const KBH = 152, KU = 34;          // 단축키 도장: 화면 키보드 칸 높이, 키 한 칸 크기
  const KROWS = [
    [['Tab', 'Tab', 1.5], ...'QWERTYUIOP'.split('').map(L), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps Lock', 1.8], ...'ASDFGHJKL'.split('').map(L), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'Enter ↵', 2.2]],
    [['ShiftLeft', 'Shift', 1.9], ...'ZXCVBNM'.split('').map(L), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'Shift', 1.1], ['ArrowUp', '↑', 1], [null, '', 1]],
    [['ControlLeft', 'Ctrl', 1.5], ['MetaLeft', '<i class="w-win"></i>Win', 1.3], ['AltLeft', 'Alt', 1.3], ['Lang2', '한자', 1.1], ['Space', 'Space', 4.5], ['Lang1', '한/영', 1.3], ['ControlRight', 'Ctrl', 1], ['ArrowLeft', '←', 1], ['ArrowDown', '↓', 1], ['ArrowRight', '→', 1]]
  ];
  const MOD = { ControlLeft: 'ctrl', ControlRight: 'ctrl', AltLeft: 'alt', AltRight: 'alt', ShiftLeft: 'shift', ShiftRight: 'shift', MetaLeft: 'win', MetaRight: 'win' };
  const MODKEY = { ctrl: 'ControlLeft', alt: 'AltLeft', shift: 'ShiftLeft', win: 'MetaLeft' };
  const keyName = (c) => c.startsWith('Key') ? c.slice(3) : ({ Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' })[c] || c;
  // 글자 단위: 첫 글자(공백 아닌) 자리와, 마지막 글자 다음 자리
  const edges = (s) => { s = String(s || ''); const a = Math.max(0, s.search(/\S/)); let b = s.length; while (b > 0 && /\s/.test(s[b - 1])) b--; return [a, b]; };
  const range = (sel) => [Math.min(sel.a, sel.b), Math.max(sel.a, sel.b)];
  // 두 번 딸깍으로 고르는 낱말: 글자·숫자·_ 가 이어진 곳 (띄어쓰기, 쉼표, - . / 같은 기호에서 끊긴다)
  const isW = (c) => /[\p{L}\p{N}_]/u.test(c || '');
  function wordAt(s, i) {
    if (i >= s.length || s[i] === '\n') { if (i > 0 && isW(s[i - 1])) i--; else return null; }
    let a = i, b = i + 1;
    if (isW(s[i])) { while (a > 0 && isW(s[a - 1])) a--; while (b < s.length && isW(s[b])) b++; }
    else if (/[ \t]/.test(s[i])) { while (a > 0 && /[ \t]/.test(s[a - 1])) a--; while (b < s.length && /[ \t]/.test(s[b])) b++; }
    return [a, b];
  }
  // 세 번 딸깍으로 고르는 줄: 줄바꿈과 줄바꿈 사이
  function lineAt(s, i) { let a = i, b = i; while (a > 0 && s[a - 1] !== '\n') a--; while (b < s.length && s[b] !== '\n') b++; return [a, b]; }
  const I = window.WINUI.icon, G = window.WINUI.glyph;
  const FOLDERS = { desktop: [I('desktop'), '바탕 화면'], docs: [I('docs'), '문서'], down: [I('down'), '다운로드'], pics: [I('pics'), '사진'], usb: [I('usb'), 'USB (E:)'], trash: [I('trash'), '휴지통'] };
  const SIDE = ['desktop', 'docs', 'down', 'pics', 'usb'];
  const APP = { explorer: [I('explorer'), '파일 탐색기'], browser: [I('browser'), '브라우저'], note: [I('note'), '메모장'], err: [I('err'), '학습앱'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ficon = (n) => I(window.WINUI.fileIcon(n));

  /* 작은 운영체제 한 벌. spec.on(ev, arg, os) 로 출동이 일을 듣고, spec.done(os) 가 참이면 해결. */
  function makeOS(api, spec) {
    const FOLDER = Object.assign({}, FOLDERS, spec.folders); // 사건에 따라 폴더 이름을 바꿔 쓴다 (예: USB 자리 → 제출함)
    const fs = Object.assign({ desktop: [], docs: [], down: [], pics: [], usb: [], trash: [] }, JSON.parse(JSON.stringify(spec.files || {})));
    const wins = {}, closed = {};
    let order = [], menu = null, last = { key: null, t: 0 }, drag = null, sel = null, selDrag = null, fileDrag = null, boxDrag = null, clicks = null;
    const root = div('d-desk k-desk', null, api.screen);
    const wh = WH - (spec.kb ? KBH : 0), rootH = H - (spec.kb ? KBH : 0);
    if (spec.kb) { root.style.bottom = KBH + 'px'; root.classList.add('kb'); }
    const os = { fs, wins, api, root, dlg: null, flags: {}, mods: { ctrl: false, alt: false, shift: false, win: false }, fsel: new Set(), clip: null, switcher: null, snip: null, toastMsg: null };
    const on = (ev, arg) => spec.on ? spec.on(ev, arg, os) : undefined; // false 를 돌려주면 되돌릴 수 없는 일(비우기·영구 삭제)을 막는다

    /* 글을 고칠 수 있는 메모장 (spec.edit). spec.texts = { '폴더/이름': 저장된 글 }
       파일마다 저장된 글이 따로 있어, 옮기고 복사하고 지우면 글도 함께 간다. 저장 안 한 글은 메모장 탭에만 있다. */
    const texts = os.texts = Object.assign({}, spec.texts), DOC = ['file', 'saved', 'text', 'undo', 'dirty', 'sel', 'caret', 'scroll'];
    const tabsOf = () => { const w = wins.note || closed.note; if (!w || !w.tabs) return []; DOC.forEach(k => { w.tabs[w.tab][k] = w[k]; }); return w.tabs; };
    os.docs = tabsOf;
    function showTab(i) { const w = wins.note; w.tab = i; DOC.forEach(k => { w[k] = w.tabs[i][k]; }); w.text = w.text || ''; w.shown = null; }
    function newTab(o) { const w = wins.note; if (w.tabs) tabsOf(); else w.tabs = []; w.tabs.push(Object.assign({ text: '' }, o)); showTab(w.tabs.length - 1); }
    os.openDoc = (folder, name) => {
      const disk = texts[folder + '/' + name] || '';
      if (!wins.note) os.open('note', closed.note ? {} : spec.noteAt); else { wins.note.min = false; focus('note'); }
      const i = tabsOf().findIndex(t => t.file === name && t.saved === folder);
      if (i < 0) newTab({ file: name, saved: folder, text: disk });
      else { const t = wins.note.tabs[i]; if (!t.dirty && t.text !== disk) Object.assign(t, { text: disk, sel: null, caret: null, undo: [] }); showTab(i); }
    };
    // 파일이 자리를 옮길 때 글도 따라간다. 열어 둔 탭은 옮겨 간 파일을 계속 가리킨다
    const tkey = (f, n, was) => f === 'trash' ? `trash/${was}/${n}` : `${f}/${n}`;
    function carry(n, from, to, copy, was) {
      if (!spec.edit) return;
      const a = tkey(from, n, was), t = texts[a] != null ? texts[a] : Object.keys(texts).filter(k => k.startsWith('trash/') && k.endsWith('/' + n)).map(k => texts[k])[0];
      texts[tkey(to, n, from)] = t || '';
      if (copy) return;
      delete texts[a];
      if (from !== 'trash' && to !== 'trash') { tabsOf().forEach(d => { if (d.file === n && d.saved === from) d.saved = to; }); const w = wins.note || closed.note; if (w && w.tabs) w.saved = w.tabs[w.tab].saved; }
    }
    os.moveFile = (n, from, to) => { fs[from] = fs[from].filter(x => x !== n); if (!fs[to].includes(n)) fs[to].push(n); carry(n, from, to); };
    // 저장: 지금 글을 파일에 적는다 (그사이 파일이 옮겨지거나 지워졌으면 그 자리에 다시 생긴다)
    function keep(w) {
      if (!spec.edit) return;
      if (!fs[w.saved].includes(w.file)) fs[w.saved].push(w.file);
      texts[w.saved + '/' + w.file] = w.text;
      const cur = tabsOf()[w.tab]; w.tabs = w.tabs.filter(t => t === cur || t.file !== w.file || t.saved !== w.saved); w.tab = w.tabs.indexOf(cur); // 같은 파일을 덮어썼으면 옛 탭은 닫는다
    }
    const area = () => root.querySelector('.k-ta');
    // 진짜 글 상자(textarea)의 커서와 고른 곳을 게임 단축키가 쓰는 꼴로 옮겨 둔다
    function readArea() {
      const ta = area(), w = wins.note; if (!ta || !w || document.activeElement !== ta) return;
      const a = ta.selectionStart, b = ta.selectionEnd;
      w.sel = a === b ? null : { key: 'note', a, b }; w.caret = { key: 'note', i: b };
    }
    function wireArea(el, w) {
      const ta = el.querySelector('.k-ta');
      ta.value = w.text || '';
      const c = w.caret ? w.caret.i : ta.value.length, r = w.sel ? range(w.sel) : [c, c];
      ta.setSelectionRange(r[0], r[1]);
      const grab = () => { if (ta.isConnected && top() === 'note' && !os.dlg && !os.switcher) ta.focus({ preventScroll: true }); };
      grab(); setTimeout(grab, 0); // 누르기가 끝나며 초점이 빠져나가므로 한 번 더
      let at = 0;
      ta.addEventListener('input', () => {
        const now = performance.now();
        if (now - at > 700) (w.undo = w.undo || []).push(w.text || ''); // 잇달아 쓴 글은 한 번에 되돌린다
        at = now;
        w.text = ta.value; w.dirty = true; readArea(); api.touch();
        // 한글 조합이 끊기지 않게 화면을 다시 그리지 않고 * 표시만 바꾼다
        const tb = el.querySelector('.k-tab.on .k-tt'); if (tb) tb.textContent = spec.edit ? tabText(w, true) : tabName(w, true);
        const sb = el.querySelector('.w-count'); if (sb) sb.textContent = (w.text || '').length + '자';
      });
      ta.addEventListener('keyup', readArea); ta.addEventListener('select', readArea);
      ta.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (top() !== 'note') { focus('note'); el.style.zIndex = 40; on('front', 'note'); }
        window.addEventListener('pointerup', () => setTimeout(() => { if (!ta.isConnected) return; readArea(); if (el.style.zIndex === '40') after(); }, 0), { once: true });
      });
      ta.addEventListener('contextmenu', (e) => { e.preventDefault(); readArea(); const [x, y] = localXY(e); editMenu(x, y); });
      el.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); readArea(); tabsOf(); showTab(+t.dataset.tab); focus('note'); after(); if (!w.max && !w.full) { drag = { id: 'note', sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, moved: false, snap: w.snap || null, side: null }; trackDrag(); } }));
    }
    const NB = (k) => `<b class="w-nb w-nb-${k}"${k === 'fwd' ? '' : ` data-x="${k}"`}>${G(k)}</b>`; // 주소 줄의 작은 단추
    const capBtns = (id, w) => `<span class="d-win-btns"><b data-w="min" data-k="btn-min-${id}" title="최소화">${G('min')}</b><b data-w="max" data-k="btn-max-${id}" title="${w.max ? '이전 크기로' : '최대화'}">${G(w.max ? 'restore' : 'max')}</b><b data-w="close" class="x" data-k="btn-close-${id}" title="닫기">${G('close')}</b></span>`;
    // 맨 윗줄: 탐색기·브라우저·메모장은 윈도우 11처럼 탭이 제목 표시줄에 들어간다
    function titleBar(id, w, icon, title) {
      if (id === 'err') return `<span class="w-ttl">${icon}<em class="k-tt">${esc(title)}</em></span>`;
      const tabs = id === 'note' && spec.edit
        ? `<div class="k-tabs">${tabsOf().map((t, i) => `<span class="k-tab${i === w.tab ? ' on' : ''}" data-tab="${i}" data-k="tab-${esc(t.file || '새 글')}" title="${esc(t.file || '제목 없음')}">${APP.note[0]}<em class="k-tt">${esc(tabText(t, t.dirty))}</em></span>`).join('')}</div>`
        : `<span class="k-tab on">${icon}<em class="k-tt">${esc(title)}</em>${w.max || w.snap || w.x + w.w <= W ? `<b class="w-tabx${id === 'note' && w.dirty ? ' dirty' : ''}" data-x="tabx" title="탭 닫기">${G('close')}</b>` : ''}</span>`;
      return `${tabs}<b class="w-plus" data-x="tab">${G('plus')}</b><i class="w-drag"></i>`;
    }
    // 탭이 셋 이상이면, 같은 낱말로 시작하는 이름은 그 낱말을 줄여 서로 다른 뒷부분이 보이게 한다
    const tabText = (t, dirty) => { const all = tabsOf().map(x => tabName(x)), n = tabName(t), h = n.split(' ')[0] + ' '; return (dirty ? '*' : '') + (t.file && all.length > 2 && n.length > h.length && all.filter(x => x.startsWith(h)).length > 1 ? '…' + n.slice(h.length) : n); };
    const tabName = (t, dirty) => (dirty ? '*' : '') + (t.file || '제목 없음').replace(/\.txt$/, '');
    function runMenu(mm, act) { mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (ev.button !== 0) return; closeMenu(); act(it.dataset.m); after(); })); }
    const KEYS = { undo: 'Ctrl+Z', cut: 'Ctrl+X', copy: 'Ctrl+C', paste: 'Ctrl+V', all: 'Ctrl+A' };
    function editMenu(x, y) { focus('note'); runMenu(openMenu(x, y, [['undo', '실행 취소'], ['-'], ['cut', '잘라내기'], ['copy', '복사'], ['paste', '붙여넣기'], ['-'], ['all', '모두 선택']]), k => shortcut(KEYS[k])); }

    const top = () => { for (let i = order.length - 1; i >= 0; i--) if (!wins[order[i]].min) return order[i]; return null; };
    os.top = top;
    const scale = () => api.screen.getBoundingClientRect().width / 868;
    function tapTwice(key, single, double) {
      const now = performance.now();
      if (last.key === key && now - last.t < DBL_MS) { last = { key: null, t: 0 }; double(); }
      else { last = { key, t: now }; if (single) single(); }
    }
    function after() { render(); api.touch(); if (spec.done && spec.done(os)) { api.goal(spec.goal(os)); api.ok(spec.okMsg || null, 'plug'); api.win(); return; } api.goal(spec.goal(os)); api.refreshHint(); }
    os.after = after;

    os.open = (id, o) => {
      const base = closed[id] || { id, x: 120, y: 40, w: 460, h: 300, text: '' };
      wins[id] = Object.assign({}, base, o || {}, { id, min: (o && o.min) || false, max: (o && o.max) || false });
      delete closed[id];
      order = order.filter(x => x !== id).concat(id);
    };
    const focus = (id) => { order = order.filter(x => x !== id).concat(id); };
    function winAct(id, a) {
      const w = wins[id]; if (!w) return;
      if (a === 'min') { w.min = true; on('min', id); }
      else if (a === 'max' && w.snap && !w.max) { w.snap = null; w.max = true; focus(id); on('max', id); }
      else if (a === 'max') { w.max = !w.max; focus(id); on(w.max ? 'max' : 'unmax', id); }
      else if (a === 'close') { closed[id] = w; delete wins[id]; order = order.filter(x => x !== id); on('close', id); }
      after();
    }
    function taskbar(id) {
      const w = wins[id];
      if (!w) { os.open(id, id === 'explorer' ? { folder: 'docs', x: 70, y: 30, w: 640, h: Math.min(380, wh - 38) } : {}); on('openApp', id); }
      else if (w.min) { w.min = false; focus(id); on('restore', id); }
      else if (top() === id) { w.min = true; on('min', id); }
      else { focus(id); on('front', id); }
      after();
    }
    function closeMenu() { if (menu) { menu.remove(); menu = null; } }
    function openMenu(x, y, items) {
      closeMenu();
      const note = items.some(i => i[0] === 'quit' || i[0] === 'undo'), NK = { save: 'Ctrl+S', undo: 'Ctrl+Z', cut: 'Ctrl+X', copy: 'Ctrl+C', paste: 'Ctrl+V', all: 'Ctrl+A' }; // 메모장 메뉴는 그림 없이 글과 단축키
      const row = ([k, t]) => k === '-' ? '<hr>' : `<div data-k="menu-${k}" data-m="${k}">${note ? '' : window.WINUI.menuIcon(k)}<span>${t}</span>${note && NK[k] ? `<em class="w-key">${NK[k]}</em>` : ''}</div>`;
      const acts = items.some(i => i[0] === 'rename') ? ['cut', 'copy', 'rename', 'del'].map(k => items.find(i => i[0] === k)).filter(Boolean) : [];
      menu = div('d-menu k-menu', (acts.length ? `<section class="w-acts">${acts.map(row).join('')}</section><hr>` : '') + items.filter(i => !acts.length || (i[0] !== '-' && !acts.includes(i))).map(row).join(''), root);
      menu.style.left = Math.max(2, Math.min(x, W - menu.offsetWidth - 4)) + 'px'; menu.style.top = Math.max(2, Math.min(y, wh - menu.offsetHeight - 4)) + 'px';
      return menu;
    }
    const localXY = (e) => { const r = api.screen.getBoundingClientRect(), sc = scale(); return [(e.clientX - r.left) / sc - 14, (e.clientY - r.top) / sc - 14]; };

    /* 끌기는 창(window) 전체에서 따라간다: 화면 키보드 위나 화면 밖으로 나가도 끊기지 않게 */
    let tracking = false;
    function trackDrag() {
      if (tracking) return; tracking = true;
      const mv = (e) => onMove(e);
      const up = (e) => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); tracking = false; endDrag(e); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    }
    function onMove(e) {
      if (!root.isConnected) return;
      if (fileDrag) { fileMove(e); return; }
      if (boxDrag) { boxMove(e); return; }
      if (selDrag) { selMove(e); return; }
      if (os.snip && os.snip.a) { snipMove(e); return; }
      if (!drag) return;
      // 제목 표시줄을 잡고 움직인다 (W4)
      const w = wins[drag.id]; if (!w) return;
      const sc = scale(), [lx, ly] = localXY(e);
      const el = root.querySelector(`[data-k="win-${drag.id}"]`); // 앞으로 가져오며 다시 그려졌을 수 있다
      // 반쪽에 붙은 창을 끌어 내면 원래 크기로 (잡은 자리는 손 밑에 그대로)
      if (drag.snap) {
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
        const r = (lx - (drag.snap === 'L' ? 0 : W / 2)) / (W / 2);
        w.snap = null; drag.snap = null;
        drag.x = lx - r * w.w; drag.y = 0; drag.sx = e.clientX; drag.sy = e.clientY;
        if (el) { el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; }
      }
      w.x = Math.max(-(w.w - 90), Math.min(W - 90, drag.x + (e.clientX - drag.sx) / sc));
      w.y = Math.max(0, Math.min(wh - 34, drag.y + (e.clientY - drag.sy) / sc));
      if (el) { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; }
      drag.moved = true;
      // 화면 끝에 닿으면 붙을 자리를 미리 보여 준다 (W8)
      const side = lx <= 8 ? 'L' : lx >= W - 8 ? 'R' : ly <= 3 ? 'T' : null;
      if (side !== drag.side) {
        drag.side = side;
        let pv = root.querySelector('.k-snapprev');
        if (!side) { if (pv) pv.remove(); }
        else {
          if (!pv) { pv = div('k-snapprev', null, root); if (el) el.style.zIndex = 46; }
          pv.style.left = (side === 'R' ? W / 2 : 0) + 'px'; pv.style.width = (side === 'T' ? W : W / 2) + 'px'; pv.style.height = wh + 'px';
        }
      }
    }
    function endDrag(e) {
      if (!root.isConnected) { selDrag = drag = fileDrag = boxDrag = null; return; }
      if (fileDrag) { fileEnd(); return; }
      if (boxDrag) { boxEnd(); return; }
      if (selDrag) { const d = selDrag; selDrag = null; on('select', d); after(); return; }
      if (os.snip && os.snip.a) { snipEnd(e); return; }
      if (!drag) return; const d = drag; drag = null;
      const pv = root.querySelector('.k-snapprev'); if (pv) pv.remove();
      const w = wins[d.id];
      if (d.side && w) {
        if (d.side === 'T') { w.max = true; on('max', d.id); }
        else { w.snap = d.side; on('snap', { id: d.id, side: d.side }); }
        after(); return;
      }
      if (d.moved) { on('move', d.id); after(); }
    }
    root.addEventListener('pointerdown', (e) => {
      if (menu && !e.target.closest('.k-menu')) closeMenu();
      if (e.button === 0 && e.target === root) { sel = null; root.querySelectorAll('.d-icon.sel').forEach(n => n.classList.remove('sel')); }
    });

    function render() {
      closeMenu();
      if (spec.edit && wins.note && !wins.note.tabs) newTab({}); // 빈 메모장을 켜면 새 글
      root.innerHTML = '';
      // 바탕화면 아이콘: 휴지통 + 바탕화면 파일
      const icons = [['trash', '휴지통']].concat(fs.desktop.map(n => ['f', n]));
      icons.forEach(([k, name], i) => {
        const art = k === 'trash' ? I('trash') : ficon(name);
        const n = div('d-icon' + (k === 'trash' && fs.trash.length ? ' full' : '') + (sel === 'icon-' + name ? ' sel' : ''), `${art}<span>${esc(name)}</span>`, root);
        n.dataset.k = 'icon-' + (k === 'trash' ? 'trash' : name);
        n.style.left = (16 + Math.floor(i / 4) * 104) + 'px'; n.style.top = (14 + (i % 4) * 104) + 'px';
        n.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          tapTwice('icon-' + name, () => { sel = 'icon-' + name; root.querySelectorAll('.d-icon.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel'); },
            () => { if (k === 'trash') { os.open('explorer', { folder: 'trash', x: 90, y: 30, w: 640, h: Math.min(380, wh - 38) }); on('folder', 'trash'); after(); } else { on('openFile', { name, folder: 'desktop' }); after(); } });
        });
      });
      // 창 (뒤 → 앞)
      order.forEach((id, zi) => {
        const w = wins[id];
        const el = div('d-win k-win' + (top() === id ? ' on' : '') + (w.max ? ' max' : w.snap ? ' snap' : ''), null, root);
        el.dataset.k = 'win-' + id;
        if (w.min) el.style.display = 'none';
        if (w.full) { el.classList.add('full'); el.style.left = '0px'; el.style.top = '0px'; el.style.width = W + 'px'; el.style.height = rootH + 'px'; }
        else if (w.max) { el.style.left = '0px'; el.style.top = '0px'; el.style.width = W + 'px'; el.style.height = wh + 'px'; }
        else if (w.snap) { el.style.left = (w.snap === 'L' ? 0 : W / 2) + 'px'; el.style.top = '0px'; el.style.width = (W / 2) + 'px'; el.style.height = wh + 'px'; }
        else { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; }
        el.style.zIndex = 10 + zi;
        const title = id === 'explorer' ? FOLDER[w.folder][1] : id === 'note' ? `${w.dirty ? '*' : ''}${w.file || '제목 없음'}` : (w.title || '브라우저');
        el.innerHTML = `<div class="d-win-title" data-k="title-${id}">${titleBar(id, w, id === 'explorer' ? FOLDER[w.folder][0] : APP[id][0], title)}${capBtns(id, w)}</div>
          <div class="k-body">${body(w)}</div>`;
        el.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('[data-w], .k-ta')) return;
          if (spec.edit && !el.isConnected) return; // 방금 파일이 열려 메모장이 앞에 왔다. 탐색기를 다시 앞으로 가져오지 않는다
          let ch = false;
          if (w.sel && !e.target.closest('.k-sel')) { w.sel = null; ch = true; }
          if (top() !== id) { focus(id); on('front', id); ch = true; }
          if (ch) after();
        });
        const tt = el.querySelector('.d-win-title');
        tt.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('[data-w],[data-x]')) return;
          tapTwice('title-' + id, () => { if (!w.max && !w.full) { drag = { id, sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, moved: false, snap: w.snap || null, side: null }; trackDrag(); } }, () => { drag = null; winAct(id, 'max'); });
        });
        el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.button === 0) winAct(id, b.dataset.w); }));
        wire(el, w);
        el.querySelectorAll('[data-x]').forEach(b => b.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return; const x = b.dataset.x;
          if (x === 'tabx' && (w.max || w.snap || w.x + w.w <= W)) { e.stopPropagation(); winAct(id, 'close'); return; }
          if (x === 'tabx') { api.tip('창이 화면 밖으로 나가 있어요. 제목 표시줄을 잡고 먼저 안쪽으로 끌어와요.'); return; }
          if (spec.edit && x === 'tab' && id === 'note') { e.stopPropagation(); readArea(); newTab({}); focus('note'); after(); return; }
          if ((spec.edit || spec.free) && id === 'explorer' && x === 'del') { // 휴지통 단추
            e.stopPropagation(); focus('explorer'); const ns = [...os.fsel].filter(n => fs[w.folder].includes(n)); if (!ns.length) { api.tip('먼저 파일을 골라요.'); return; }
            ns.forEach(n => { fs[w.folder] = fs[w.folder].filter(y => y !== n); fs.trash.push({ name: n, from: w.folder }); carry(n, w.folder, 'trash'); on('deleteFile', n); }); os.fsel.clear(); after(); return;
          }
          if ((spec.edit || spec.free) && id === 'explorer' && KEYS[x]) { e.stopPropagation(); focus('explorer'); shortcut(KEYS[x]); after(); return; }
          api.tip(spec.kb && KEYS[x] ? '이번엔 단추 대신 단축키로 해 봐요!' : '그 단추는 이번 출동에서 쓰지 않아요.');
        }));
        const fl = id === 'explorer' && !w.min && el.querySelector('.k-list');
        if (fl) { if (w.lsAt === w.folder) fl.scrollTop = w.ls; w.lsAt = w.folder; w.ls = fl.scrollTop; fl.addEventListener('scroll', () => { if (fl.isConnected) w.ls = fl.scrollTop; }); }
        if (id === 'note' && spec.edit) wireArea(el, w);
        // 글이 창보다 길면 굴려(스크롤) 본다. 다시 그려도 보던 자리를 지키고, 글이 바뀌면 커서가 보이게 따라간다
        const nt = id === 'note' && !w.min && el.querySelector('.k-text, .k-ta');
        if (nt) {
          nt.scrollTop = w.scroll || 0;
          const c = nt.querySelector('.k-caret');
          if (c && w.shown != null && w.shown !== w.text) {
            const line = parseFloat(getComputedStyle(nt).lineHeight) || 24;
            if (c.offsetTop - nt.offsetTop < nt.scrollTop) nt.scrollTop = c.offsetTop - nt.offsetTop - 6;
            else if (c.offsetTop - nt.offsetTop + line > nt.scrollTop + nt.clientHeight) nt.scrollTop = c.offsetTop - nt.offsetTop + line - nt.clientHeight + 6;
          }
          w.shown = w.text; w.scroll = nt.scrollTop;
          nt.addEventListener('scroll', () => { if (nt.isConnected) w.scroll = nt.scrollTop; });
        }
      });
      // 저장 창 (W6)
      if (os.dlg) drawDialog();
      if (os.switcher) drawSwitcher();
      if (os.snip) drawSnip();
      if (os.toastMsg) div('k-toast' + (spec.toastR ? ' r' : ''), toastHtml(os.toastMsg), root);
      // 작업 표시줄 (전체 화면 창이 맨 앞이면 숨는다)
      if (top() && wins[top()].full) return;
      const tb = div('d-taskbar k-taskbar', `<span class="d-start" data-k="start" title="시작"><span class="wi wi-start"></span></span>
        <span class="k-apps">${(spec.pinned || ['explorer', 'browser', 'note']).map(id => `<b class="k-app${wins[id] ? ' run' : ''}${top() === id ? ' on' : ''}" data-k="tb-${id}" aria-label="${APP[id][1]}">${APP[id][0]}<small>${APP[id][1]}</small></b>`).join('')}</span>
        <span class="d-clock">${window.WINUI.tray(spec.tray)}</span>`, root);
      tb.querySelectorAll('.k-app').forEach(b => b.addEventListener('pointerdown', (e) => { if (e.button === 0) taskbar(b.dataset.k.slice(3)); }));
      tb.querySelector('.w-tray').addEventListener('pointerdown', (e) => { if (e.button === 0) api.tip('그 단추는 이번 출동에서 쓰지 않아요.'); });
      tb.querySelector('.d-start').addEventListener('pointerdown', (e) => { if (e.button === 0) api.tip('이번 출동은 시작 단추 없이도 돼요. 화면 아래 작업 표시줄과 창을 살펴봐요.'); });
    }

    /* 파일 끌어 놓기: 왼쪽 폴더 목록·바탕화면·휴지통 위에 놓으면 옮긴다 (휴지통에서 꺼내면 복원) */
    function dropAt(e) {
      const t = document.elementsFromPoint(e.clientX, e.clientY).find(n => api.screen.contains(n)), d = fileDrag;
      if (!t || !root.contains(t)) return {};
      let to = null, el = null;
      const s = t.closest('.k-exp [data-f]');
      if (s) { to = s.dataset.f; el = s; }
      else if (t.closest('[data-k="icon-trash"]')) { to = 'trash'; el = t.closest('[data-k="icon-trash"]'); }
      else if (t === root || t.closest('.d-icon')) to = 'desktop';
      return to && to !== d.from ? { to, el } : {};
    }
    function fileMove(e) {
      const d = fileDrag;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.moved = true; closeMenu();
        d.ghost = div('k-ghost', `${ficon(d.names[0])}<span>${d.names.length > 1 ? `파일 ${d.names.length}개` : esc(d.names[0])}</span>`, root);
      }
      const [x, y] = localXY(e);
      d.ghost.style.left = (x + 10) + 'px'; d.ghost.style.top = (y + 10) + 'px';
      const t = dropAt(e);
      if (d.dropEl !== (t.el || null)) { if (d.dropEl) d.dropEl.classList.remove('k-drop'); d.dropEl = t.el || null; if (d.dropEl) d.dropEl.classList.add('k-drop'); }
      root.classList.toggle('k-drop-desk', t.to === 'desktop');
      d.drop = t.to || null;
    }
    function fileEnd() {
      const d = fileDrag; fileDrag = null;
      if (d.ghost) d.ghost.remove();
      if (d.dropEl) d.dropEl.classList.remove('k-drop');
      root.classList.remove('k-drop-desk');
      if (!d.moved) {
        // 끌지 않고 눌렀다 떼면 그 파일 하나만 고른다
        if (d.keep) { os.fsel = new Set([d.name]); root.querySelectorAll('.k-file.sel').forEach(x => { if (x.dataset.n !== d.name) x.classList.remove('sel'); }); }
        return;
      }
      if (!d.drop) { api.touch(); return; }
      const { names, from } = d, to = d.drop;
      if (from === 'trash') {
        names.forEach(n => { const i = fs.trash.findIndex(t => t.name === n); if (i < 0) return; const t = fs.trash.splice(i, 1)[0]; if (!fs[to].includes(n)) fs[to].push(n); carry(n, 'trash', to, false, t.from); on('restoreFile', Object.assign({}, t, { to, drag: true })); });
      } else if (to === 'trash') {
        names.forEach(n => { fs[from] = fs[from].filter(x => x !== n); fs.trash.push({ name: n, from }); carry(n, from, 'trash'); on('deleteFile', n); });
      } else {
        names.forEach(n => { os.moveFile(n, from, to); });
        on('dragFiles', { names, from, to });
      }
      if (os.stopped) return;
      os.fsel.clear();
      toast(`${from === 'trash' ? '♻️' : to === 'trash' ? '🗑️' : '📁'} ${names.length > 1 ? `파일 ${names.length}개를` : `‘${esc(names[0])}’ 파일을`} ${window.SIM.josa(FOLDER[to][1], '으로', '로')} ${from === 'trash' ? '복원했어요' : '옮겼어요'}`);
      after();
    }

    // 빈 곳에서 끌어 네모 안에 든 파일을 고른다 (끌지 않고 누르면 고른 것을 푼다)
    function boxFiles() { return [...root.querySelectorAll('[data-k="win-explorer"] .k-file')]; }
    function boxMove(e) {
      const d = boxDrag;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
      d.moved = true;
      const [lx, ly] = localXY(e);
      let bx = root.querySelector('.k-box'); if (!bx) bx = div('k-box', null, root);
      bx.style.left = Math.min(d.lx, lx) + 'px'; bx.style.top = Math.min(d.ly, ly) + 'px';
      bx.style.width = Math.abs(lx - d.lx) + 'px'; bx.style.height = Math.abs(ly - d.ly) + 'px';
      const x1 = Math.min(d.sx, e.clientX), x2 = Math.max(d.sx, e.clientX), y1 = Math.min(d.sy, e.clientY), y2 = Math.max(d.sy, e.clientY);
      os.fsel = new Set();
      boxFiles().forEach(n => {
        const r = n.getBoundingClientRect(), hit = r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1;
        n.classList.toggle('sel', hit); if (hit) os.fsel.add(n.dataset.n);
      });
    }
    function boxEnd() {
      const d = boxDrag; boxDrag = null;
      const bx = root.querySelector('.k-box'); if (bx) bx.remove();
      const w = wins.explorer; if (!w) return;
      if (!d.moved) { if (os.fsel.size) { os.fsel.clear(); after(); } return; }
      const names = fs[w.folder].filter(n => os.fsel.has(n));
      on('boxSelect', { names, folder: w.folder });
      if (names.length && names.length === fs[w.folder].length) on('selectAll', 'box');
      after();
    }

    function body(w) {
      if (w.id === 'note') {
        if (spec.edit) return `<div class="k-menubar"><span data-k="note-file" data-mb="file">파일</span><span data-k="note-edit" data-mb="edit">편집</span><span data-mb="view">보기</span><b class="w-gear" data-x="gear">${G('gear')}</b></div><textarea class="k-ta" data-k="note-ta" spellcheck="false" autocomplete="off" aria-label="메모장 글"></textarea>${w.dense && (w.text || '').split('\n').length > 9 ? '' : `<div class="w-status"><span class="w-count">${(w.text || '').length}자</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>`}`;
        return `<div class="k-menubar"><span data-k="note-file" data-mb="file">파일</span><span data-k="note-edit" data-mb="edit">편집</span><span data-mb="view">보기</span><b class="w-gear" data-x="gear">${G('gear')}</b></div>${selBlock(w, 'note', w.text, 'k-text')}${w.dense && (w.text || '').split('\n').length > 9 ? '' : `<div class="w-status"><span class="w-count">${(w.text || '').length}자</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>`}`;
      }
      if (w.id === 'browser') {
        if (w.video) return `<div class="k-video">${w.video}</div>`;
        const board = w.board ? `<div class="k-board"><div class="k-board-h">✏️ 질문 올리기 <small>— 선생님께</small></div>
          <div class="k-board-box${w.boardFocus ? ' on' : ''}" data-k="board-box">${w.boardImg ? `<span class="k-shot${w.boardImg.ok ? ' ok' : ''}"><i class="w-mini">${w.boardImg.ok ? I('err', 20) : ''}</i>${w.boardImg.ok ? '오류 창 사진' : '다른 곳을 찍은 사진'}</span>` : (w.boardFocus ? '<i class="k-caret"></i>' : '여기를 누르고 붙여 넣어요')}</div>
          <b class="k-btn main" data-k="board-send">올리기</b></div>` : '';
        return `<div class="w-nav">${NB('back')}${NB('fwd')}${NB('reload')}<div class="k-addr">${G('lock')}<span>${esc(w.url || '')}</span>${NB('star')}</div>${NB('more')}</div><div class="k-page">${w.page || ''}${w.quote != null ? selBlock(w, 'quote', w.quote, 'k-quote') : ''}</div>${board}${w.dl ? `<div class="k-dlbar"><small>다운로드</small>${ficon(w.dl)}<span><b>${esc(w.dl)}</b><br>다운로드 완료</span></div>` : ''}`;
      }
      if (w.id === 'err') return `<div class="k-err"><b>${I('err', 44)}</b><div><b class="k-err-h">학습앱이 응답하지 않습니다</b><br>오류 코드: <code>LX-404</code><br><small>문제가 계속되면 선생님께 알려 주세요.</small></div></div>`;
      const f = w.folder, list = f === 'trash' ? fs.trash : fs[f].map(name => ({ name }));
      return `<div class="w-nav">${NB('back')}${NB('fwd')}${NB('up')}${NB('reload')}<div class="k-addr">${FOLDER[f][0]}${G('right1', 10)}<span>${FOLDER[f][1]}</span></div><div class="w-find" data-x="find">${FOLDER[f][1]} 검색${G('search', 13)}</div></div>
        <div class="w-cmd">${f === 'trash' ? (fs.trash.length ? `<b class="k-tbtn" data-k="trash-empty">${G('del')}휴지통 비우기</b>` : `<b class="k-tbtn off">${G('del')}휴지통 비우기</b>`) : `<b data-x="new" class="w-new">${G('plus')}새로 만들기${G('down1', 9)}</b><hr>${['cut', 'copy', 'paste', 'rename', 'share', 'del'].map(k => `<b data-x="${k}">${G(k)}</b>`).join('')}`}<hr><b data-x="sort">${G('sort')}정렬${G('down1', 9)}</b><b data-x="view">${G('view')}보기${G('down1', 9)}</b><b data-x="more">${G('more')}</b></div>
        <div class="k-exp"><div class="k-side">${SIDE.map(s => `<div class="k-side-i${f === s ? ' on' : ''}" data-k="side-${s}" data-f="${s}">${FOLDER[s][0]} ${FOLDER[s][1]}</div>`).join('')}
          <div class="k-side-i${f === 'trash' ? ' on' : ''}" data-k="side-trash" data-f="trash">${FOLDER.trash[0]} ${FOLDER.trash[1]}</div></div>
        <div class="k-main">
          <div class="k-list">${list.length ? list.map(x => `<div class="k-file${os.fsel.has(x.name) ? ' sel' : ''}${os.clip && os.clip.cut && os.clip.from === f && os.clip.names && os.clip.names.includes(x.name) ? ' cut' : ''}" data-k="file-${esc(x.name)}" data-n="${esc(x.name)}">${ficon(x.name)}<span>${esc(x.name)}</span>${x.from ? `<em>원래 위치: ${FOLDER[x.from][1]}</em>` : ''}</div>`).join('') : '<div class="k-empty">이 폴더는 비어 있습니다.</div>'}</div></div></div><div class="w-status"><span>${list.length}개 항목</span></div>`;
    }

    function wire(el, w) {
      el.querySelectorAll('.k-sel').forEach(blk => blk.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (e.target === blk && e.offsetX >= blk.clientWidth) return; // 스크롤 막대
        const key = blk.dataset.sel, s = String(textOf(w, key) || ''), h = hit(blk, e);
        // 줄 끝(줄바꿈 글자)을 누르면 그 줄 끝에, 글 아래 빈 곳을 누르면 글 맨 끝에 커서
        let at = h ? (s[h.i] === '\n' ? h.i : h.after ? h.i + 1 : h.i) : s.length;
        const chs = blk.querySelectorAll('.ch'), lastR = chs.length && chs[chs.length - 1].getBoundingClientRect();
        if (lastR && e.clientY > lastR.bottom + 2) at = s.length;
        // 빠르게 두 번 = 낱말, 세 번 = 그 줄 통째로 (화면이 다시 그려져도 세도록 창·글·글자 자리로 센다)
        const now = performance.now(), ci = h ? h.i : s.length;
        const n = clicks && clicks.id === w.id && clicks.key === key && now - clicks.t < DBL_MS && Math.abs(clicks.i - ci) <= 1 ? Math.min(3, clicks.n + 1) : 1;
        clicks = { id: w.id, key, i: ci, t: now, n };
        if (n >= 2) {
          const r = n === 2 ? wordAt(s, ci) : lineAt(s, Math.min(ci, s.length));
          selDrag = null;
          w.sel = r && r[1] > r[0] ? { key, a: r[0], b: r[1] } : null; w.caret = { key, i: r ? r[1] : at };
          on(n === 2 ? 'pickWord' : 'pickLine', { id: w.id, key, text: selText(w) });
          after();
          return;
        }
        // 한 번 누르기는 커서만 옮긴다. 끌어야 고른다
        w.sel = null; w.caret = { key, i: at }; selDrag = { id: w.id, key, a: at };
        blk.querySelectorAll('.ch.on').forEach(x => x.classList.remove('on'));
        const c = blk.querySelector('.k-caret'); if (c) c.remove();
        if (key === 'note') { const n = blk.querySelector(`.ch[data-i="${at}"]`); const ci = document.createElement('i'); ci.className = 'k-caret'; if (n) blk.insertBefore(ci, n); else blk.appendChild(ci); }
        trackDrag();
      }));
      if (spec.kb) el.querySelectorAll('.k-sel').forEach(blk => blk.addEventListener('contextmenu', () => api.tip('이번엔 메뉴 대신 단축키로 해 봐요! 고른 뒤 Ctrl + C, 붙일 곳에서 Ctrl + V.')));
      if (w.id === 'browser' && w.board) {
        el.querySelector('[data-k=board-box]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; w.boardFocus = true; focus('browser'); on('boardFocus'); after(); });
        el.querySelector('[data-k=board-send]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); on('send', w.boardImg); after(); });
      }
      if (w.id === 'note') {
        el.querySelectorAll('[data-mb]').forEach(m => m.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          if (spec.edit) {
            e.preventDefault(); readArea(); // 글 상자에서 고른 곳을 잃지 않게
            if (m.dataset.mb === 'edit') { const r = m.getBoundingClientRect(), [x, y] = localXY({ clientX: r.left, clientY: r.bottom }); editMenu(x, y); return; }
          }
          if (spec.kb && m.dataset.mb === 'edit') { api.tip('이번엔 메뉴 대신 단축키로 해 봐요! 아래 화면 키보드를 써도 돼요.'); return; }
          if (m.dataset.mb !== 'file') { api.tip('저장은 ‘파일’ 메뉴에 있어요.'); return; }
          const r = m.getBoundingClientRect(), [x, y] = localXY({ clientX: r.left, clientY: r.bottom });
          const mm = openMenu(x, y, [['new', '새 탭'], ['openf', '열기'], ['save', '저장'], ['saveas', '다른 이름으로 저장'], ['-'], ['quit', '끝내기']]);
          mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation(); if (ev.button !== 0) return;
            const k = it.dataset.m; closeMenu();
            if (spec.edit && k === 'new') { newTab({}); after(); }
            else if (spec.edit && k === 'quit') winAct('note', 'close');
            else if (spec.edit && k === 'openf') api.tip('파일 탐색기에서 파일을 두 번 딸깍하면 열려요.');
            else if (k === 'save' && w.file) { w.dirty = false; keep(w); on('saved', { folder: w.saved, name: w.file }); after(); }
            else if (k === 'save' || k === 'saveas') { os.dlg = { folder: spec.saveDefault || 'docs', name: w.file || spec.saveName || '제목 없음.txt' }; on('dialog'); after(); }
            else api.tip('그 메뉴가 아니에요. ‘저장’이나 ‘다른 이름으로 저장’을 찾아봐요.');
          }));
        }));
        return;
      }
      if (w.id !== 'explorer') return;
      el.querySelectorAll('[data-f]').forEach(s => s.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); w.folder = s.dataset.f; os.fsel.clear(); focus('explorer'); on('folder', w.folder); after(); }));
      if (spec.edit) el.querySelector('.k-list').addEventListener('contextmenu', (e) => { // 빈 곳에서 오른쪽 클릭 → 붙여넣기
        if (e.target.closest('.k-file') || w.folder === 'trash') return;
        e.preventDefault(); focus('explorer'); const [x, y] = localXY(e); runMenu(openMenu(x, y, [['paste', '붙여넣기']]), () => shortcut('Ctrl+V'));
      });
      const empty = el.querySelector('[data-k=trash-empty]');
      if (empty) empty.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); if (on('emptyTrash') !== false && !os.stopped) { fs.trash = []; after(); } });
      const lst = el.querySelector('.k-list');
      if (lst && w.folder !== 'trash') lst.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('.k-file') || (e.target === lst && e.offsetX >= lst.clientWidth)) return;
        const [lx, ly] = localXY(e);
        boxDrag = { sx: e.clientX, sy: e.clientY, lx, ly, moved: false };
        trackDrag();
      });
      el.querySelectorAll('.k-file').forEach(n => {
        const name = n.dataset.n, inTrash = w.folder === 'trash';
        n.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          // 여러 개 고른 파일 중 하나를 잡으면, 고른 것 전부를 함께 끈다
          const keep = !inTrash && os.fsel.has(name) && os.fsel.size > 1;
          tapTwice('file-' + name, () => { if (keep) return; os.fsel = new Set([name]); el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel'); api.refreshHint(); },
            () => { if (inTrash) api.tip('휴지통 안의 파일은 바로 열 수 없어요. 오른쪽 클릭하거나, 밖으로 끌어 놓아요.'); else { on('openFile', { name, folder: w.folder }); after(); } });
          const names = keep ? [...os.fsel].filter(x => fs[w.folder].includes(x)) : [name];
          fileDrag = { name, names, keep, from: w.folder, sx: e.clientX, sy: e.clientY, moved: false, ghost: null, drop: null, dropEl: null };
          trackDrag();
        });
        n.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          os.fsel = new Set([name]); el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel');
          const [x, y] = localXY(e);
          const mm = openMenu(x, y, inTrash ? [['restore', '복원'], ['-'], ['purge', '영구 삭제']] : [['openf', '열기'], ...(spec.edit ? [['cut', '잘라내기'], ['copy', '복사']] : []), ['-'], ['del', '삭제'], ['rename', '이름 바꾸기']]);
          mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation(); if (ev.button !== 0) return;
            const k = it.dataset.m; closeMenu();
            if (k === 'restore') { const i = fs.trash.findIndex(t => t.name === name); const t = fs.trash.splice(i, 1)[0]; if (!spec.edit || !fs[t.from].includes(t.name)) fs[t.from].push(t.name); carry(name, 'trash', t.from, false, t.from); on('restoreFile', t); after(); }
            else if (k === 'purge') { if (on('purge', name) !== false && !os.stopped) { fs.trash = fs.trash.filter(t => t.name !== name); after(); } }
            else if (k === 'openf') { on('openFile', { name, folder: w.folder }); after(); }
            else if (k === 'del') { fs[w.folder] = fs[w.folder].filter(x => x !== name); fs.trash.push({ name, from: w.folder }); carry(name, w.folder, 'trash'); on('deleteFile', name); after(); }
            else if (k === 'cut' || k === 'copy') { focus('explorer'); shortcut(KEYS[k]); after(); }
            else api.tip('이번 출동에서는 그 메뉴가 필요 없어요.');
          }));
          api.touch();
        });
      });
    }

    function drawDialog() {
      const d = os.dlg, note = wins.note, isTxt = (n) => /\.txt$/.test(n);
      const box = div('k-dlg' + (spec.kb ? ' kb' : ''), `<div class="d-win-title"><span class="w-ttl">${APP.note[0]}<em>다른 이름으로 저장</em></span><span class="d-win-btns"><b class="x" data-k="dlg-x" title="닫기">${G('close')}</b></span></div>
        <div class="k-dlg-body"><div class="k-side">${SIDE.map(s => `<div class="k-side-i${d.folder === s ? ' on' : ''}" data-k="dlg-side-${s}" data-f="${s}">${FOLDER[s][0]} ${FOLDER[s][1]}</div>`).join('')}</div>
          <div class="k-main"><div class="k-where">저장 위치: <b>${FOLDER[d.folder][0]}${FOLDER[d.folder][1]}</b></div>
            <div class="k-list small">${fs[d.folder].some(isTxt) ? fs[d.folder].filter(isTxt).map(n => `<div class="k-file dim">${ficon(n)}<span>${esc(n)}</span></div>`).join('') : `<div class="k-empty">${fs[d.folder].length ? '일치하는 항목이 없습니다.' : '이 폴더는 비어 있습니다.'}</div>`}</div>
            <label class="k-name">파일 이름 <input data-k="dlg-name" value="${esc(d.name)}" spellcheck="false"></label>
            <div class="k-name w-type">파일 형식 <span>텍스트 문서 (*.txt)${G('down1', 10)}</span></div>
            <div class="k-dlg-btns"><b data-k="dlg-save" class="k-btn main">저장</b><b data-k="dlg-cancel" class="k-btn">취소</b></div></div></div>`, root);
      box.querySelectorAll('[data-f]').forEach(s => s.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; d.name = box.querySelector('input').value; d.folder = s.dataset.f; on('dlgFolder', d.folder); after(); }));
      box.querySelector('[data-k=dlg-cancel]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; os.dlg = null; on('dlgCancel'); after(); });
      box.querySelector('[data-k=dlg-x]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; os.dlg = null; on('dlgCancel'); after(); });
      box.querySelector('.w-type span').addEventListener('pointerdown', () => api.tip('파일 형식은 그대로 두면 돼요.'));
      box.querySelector('.k-where b').addEventListener('pointerdown', () => api.tip('저장 위치는 왼쪽 목록에서 폴더를 눌러 바꿔요.'));
      box.querySelector('[data-k=dlg-save]').addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        let name = box.querySelector('input').value.trim() || '제목 없음';
        if (!/\.[a-z]+$/i.test(name)) name += '.txt';
        if (!fs[d.folder].includes(name)) fs[d.folder].push(name);
        if (note) { note.file = name; note.saved = d.folder; note.dirty = false; keep(note); }
        os.dlg = null;
        on('saved', { folder: d.folder, name });
        after();
      });
    }

    /* ---------- 글자 고르기 (끌어서 파랗게) ---------- */
    function selBlock(w, key, text, cls) {
      const s = String(text || ''), sel = w.sel && w.sel.key === key ? range(w.sel) : null, [fa, fb] = edges(s);
      const mk = (spec.marks && spec.marks(os, w, key, s)) || {}; // 출동이 짚을 글자 (힌트·시범용 data-k)
      // 메모장이 맨 앞이고 고른 글자가 없으면 깜빡이는 커서(글자가 들어갈 자리)를 보여 준다
      const ci = key === 'note' && !sel && top() === w.id ? Math.min(s.length, w.caret && w.caret.key === key ? w.caret.i : s.length) : -1;
      let h = '';
      for (let i = 0; i < s.length; i++) {
        if (i === ci) h += '<i class="k-caret"></i>';
        const mark = mk[i] ? ` data-k="${mk[i]}"` : i === fa ? ` data-k="${key}-first"` : i === fb - 1 ? ` data-k="${key}-last"` : '';
        h += `<span class="ch${sel && i >= sel[0] && i < sel[1] ? ' on' : ''}" data-i="${i}"${mark}>${esc(s[i])}</span>`;
      }
      if (ci === s.length) h += '<i class="k-caret"></i>';
      return `<div class="${cls}${w.dense ? ' dense' : ''} k-sel" data-sel="${key}">${h}</div>`;
    }
    // 마우스에서 가장 가까운 글자와, 그 글자의 오른쪽 절반인지
    function hit(blk, e) {
      let best = null, bd = 1e12;
      blk.querySelectorAll('.ch').forEach(sp => {
        const r = sp.getBoundingClientRect(); if (!r.width && !r.height) return;
        const dx = e.clientX < r.left ? r.left - e.clientX : e.clientX > r.right ? e.clientX - r.right : 0;
        const dy = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0;
        const d = dy * 100000 + dx; if (d < bd) { bd = d; best = { i: +sp.dataset.i, after: e.clientX > r.left + r.width / 2 }; }
      });
      return best;
    }
    function selMove(e) {
      const w = wins[selDrag.id]; if (!w) return;
      const blk = root.querySelector(`[data-k="win-${selDrag.id}"] [data-sel="${selDrag.key}"]`); if (!blk) return;
      const h = hit(blk, e); if (!h) return;
      // 앞으로 끌면 손 밑 글자까지, 뒤로 끌면 손 밑 글자부터 고른다
      const b = h.i >= selDrag.a ? h.i + 1 : h.i;
      w.sel = b === selDrag.a ? null : { key: selDrag.key, a: selDrag.a, b };
      const [lo, hi] = w.sel ? range(w.sel) : [-1, -1];
      blk.querySelectorAll('.ch').forEach(sp => sp.classList.toggle('on', +sp.dataset.i >= lo && +sp.dataset.i < hi));
      const c = blk.querySelector('.k-caret'); if (c) c.style.display = w.sel ? 'none' : '';
    }
    const textOf = (w, key) => key === 'note' ? w.text : w.quote;
    const selText = (w) => { if (!w.sel) return ''; const [lo, hi] = range(w.sel); return String(textOf(w, w.sel.key) || '').slice(lo, hi); };
    os.selText = selText;
    os.fullSel = (w, key) => { if (!w || !w.sel || w.sel.key !== key) return false; const [fa, fb] = edges(textOf(w, key)); const [lo, hi] = range(w.sel); return lo <= fa && hi >= fb; };
    // 메모장 글 바꾸기: 고른 글자(없으면 커서 자리)를 ins 로 바꾼다
    function noteReplace(w, ins) {
      const s = w.text || '', [lo, hi] = w.sel && w.sel.key === 'note' ? range(w.sel) : (() => { const c = Math.min(s.length, w.caret && w.caret.key === 'note' ? w.caret.i : s.length); return [c, c]; })();
      (w.undo = w.undo || []).push(s);
      w.text = s.slice(0, lo) + ins + s.slice(hi); w.sel = null; w.caret = { key: 'note', i: lo + ins.length }; w.dirty = true;
    }
    const TICON = { '📋': [G('paste'), '클립보드'], '✂️': [G('cut'), '캡처 도구'], '🔔': [G('bell'), '알림'], '💾': [I('note'), '메모장'], '📁': [I('explorer'), '파일 탐색기'], '🗑️': [I('trash'), '휴지통'], '♻️': [I('trash'), '휴지통'] };
    const toastHtml = (m) => { const k = Object.keys(TICON).find(x => m.startsWith(x)); return k ? `<small>${TICON[k][0]}${TICON[k][1]}</small><span>${m.slice(k.length).trim()}</span>` : `<span>${m}</span>`; };
    // 알림은 혼자 사라진다 (화면 전체를 다시 그리지 않아 끌던 것이 끊기지 않게)
    function toast(msg) { os.toastMsg = msg; api.after(1900, () => { if (os.toastMsg === msg) { os.toastMsg = null; const t = root.querySelector('.k-toast'); if (t) t.remove(); } }); }
    os.toast = toast;

    /* ---------- 단축키 ---------- */
    function shortcut(name) {
      const t = top(), w = t && wins[t];
      if (name === 'Ctrl+C' || name === 'Ctrl+X') {
        const cut = name === 'Ctrl+X';
        if (t === 'explorer') {
          const names = [...os.fsel].filter(n => fs[w.folder].includes(n));
          if (!names.length) { api.tip('먼저 파일을 골라요. 모두 고르려면 Ctrl + A!'); return; }
          os.clip = { type: 'files', names, from: w.folder, cut };
          toast(`📋 파일 ${names.length}개를 ${cut ? '잘라' : '복사해'} 두었어요 (아직 눈에는 안 보여요)`);
        } else if (w && w.sel && selText(w).trim()) {
          if (cut && t !== 'note') { api.tip('웹 페이지 글은 잘라 낼 수 없어요. 복사(Ctrl + C)만 돼요.'); return; }
          os.clip = { type: 'text', text: selText(w).trim() };
          if (cut && t === 'note') noteReplace(w, '');
          toast(`📋 글자를 ${cut ? '잘라' : '복사해'} 두었어요 (아직 눈에는 안 보여요)`);
        } else { api.tip(`${cut ? '잘라 낼' : '복사할'} 것을 먼저 골라요. 글자는 끌어서 파랗게!`); return; }
        on('copy', { cut, clip: os.clip });
      } else if (name === 'Ctrl+V') {
        const c = os.clip;
        if (!c) { api.tip('복사한 게 없어요. 먼저 Ctrl + C (또는 Ctrl + X)!'); return; }
        if (c.type === 'files') {
          if (t !== 'explorer') { api.tip('파일은 파일 탐색기의 폴더 안에 붙여 넣어요.'); return; }
          if (w.folder === c.from) { api.tip('같은 폴더예요. 옮겨 갈 폴더를 먼저 열어요.'); return; }
          if (w.folder === 'trash') { api.tip('휴지통에는 붙여 넣지 않아요.'); return; }
          c.names.forEach(n => { if (!fs[w.folder].includes(n)) fs[w.folder].push(n); carry(n, c.from, w.folder, !c.cut); });
          if (c.cut) { fs[c.from] = fs[c.from].filter(n => !c.names.includes(n)); os.clip = null; }
          os.fsel = new Set(c.names);
          on('pasteFiles', { to: w.folder, clip: c });
        } else if (t === 'browser' && w.board) {
          if (!w.boardFocus) { api.tip('붙여 넣을 칸을 먼저 눌러요.'); return; }
          if (c.type !== 'image') { api.tip('여기엔 화면 사진을 붙여 넣어요.'); return; }
          w.boardImg = c; on('pasteImg', c);
        } else if (t === 'note') {
          if (c.type !== 'text') { api.tip('메모장에는 사진을 붙일 수 없어요. 게시판 글쓰기 칸에 붙여요.'); return; }
          noteReplace(w, c.text);
          on('paste', { into: 'note', clip: c });
        } else { api.tip('여기에는 붙여 넣을 수 없어요. 붙여 넣을 창을 먼저 눌러요.'); return; }
      } else if (name === 'Ctrl+Z') {
        if (t === 'note' && w.undo && w.undo.length) { w.text = w.undo.pop(); w.sel = null; w.caret = null; w.dirty = true; on('undo', w.undo.length); }
        else { api.tip('되돌릴 게 없어요.'); return; }
      } else if (name === 'Ctrl+A') {
        if (t === 'explorer' && w.folder !== 'trash') { os.fsel = new Set(fs[w.folder]); on('selectAll', 'files'); }
        else if (t === 'note') { const n = (w.text || '').length; if (n) w.sel = { key: 'note', a: 0, b: n }; on('selectAll', 'note'); }
        else if (t === 'browser' && w.quote != null) { w.sel = { key: 'quote', a: 0, b: w.quote.length }; on('selectAll', 'quote'); }
        else { api.tip('여기서는 모두 고를 게 없어요.'); return; }
      } else if (name === 'Ctrl+S') {
        if (t !== 'note') { api.tip('저장할 글이 있는 창(메모장)을 먼저 눌러요.'); return; }
        if (w.file && w.saved) { w.dirty = false; keep(w); toast('💾 저장했어요!'); on('saved', { folder: w.saved, name: w.file, key: true }); }
        else { os.dlg = { folder: spec.saveDefault || 'docs', name: spec.saveName || '제목 없음.txt' }; on('dialog'); }
      } else if (name === 'Win+D') {
        const vis = order.filter(id => !wins[id].min);
        if (vis.length) { os.peek = vis; vis.forEach(id => { wins[id].min = true; }); on('showDesktop'); }
        else if (os.peek) { os.peek.forEach(id => { if (wins[id]) wins[id].min = false; }); os.peek = null; on('restoreAll'); }
      } else if (/^Win\+[←→↑↓]$/.test(name)) {
        if (!w || w.full) { api.tip('먼저 옮길 창을 눌러 맨 앞으로 가져와요.'); return; }
        const a = name.slice(-1);
        if (a === '←' || a === '→') {
          const sd = a === '←' ? 'L' : 'R', op = sd === 'L' ? 'R' : 'L';
          w.max = false; w.snap = w.snap === op ? null : sd;
          on('snap', { id: t, side: w.snap, key: true });
        } else if (a === '↑') { if (!w.max) { w.max = true; on('max', t); } }
        else if (w.max) { w.max = false; on('unmax', t); }
        else if (w.snap) { w.snap = null; on('snap', { id: t, side: null, key: true }); }
        else { w.min = true; on('min', t); }
      } else if (name === 'Win+Shift+S') {
        os.snip = { a: null, b: null }; on('snipStart');
      } else if (name === 'Esc') {
        if (os.snip) { os.snip = null; api.tip('화면 캡처를 그만뒀어요.'); }
        else if (os.switcher) { os.switcher = null; os.mods.alt = false; paintMods(); }
      } else if (name === 'Backspace' || name === 'Delete') {
        if (t === 'note') {
          if (w.sel) noteReplace(w, '');
          else { const c = Math.min((w.text || '').length, w.caret && w.caret.key === 'note' ? w.caret.i : (w.text || '').length); if (name === 'Backspace' && c > 0) { w.sel = { key: 'note', a: c - 1, b: c }; noteReplace(w, ''); } else return; }
          on('delete', 'text');
        }
      } else if (spec.edit && t === 'note' && /^[A-Z]$/.test(name)) {
        api.tip('글자는 진짜 키보드로 바로 써요. 글 속을 누르면 커서가 깜빡여요.');
      } else if (/^[A-Z]$/.test(name) || name === 'Tab') {
        api.tip(`${name} 키만 누르면 단축키가 아니에요. Ctrl(또는 Alt·Win)을 먼저 누른 채로 눌러요.`);
        on('plainKey', name);
      } else if (name.includes('+')) api.tip(`이번 출동에서는 ${name.replace(/\+/g, ' + ')} 키를 쓰지 않아요.`);
    }

    /* Alt + Tab: Alt 를 누른 채 Tab 을 누를 때마다 다음 창, Alt 를 놓으면 그 창으로 */
    function altTab() {
      if (!os.switcher) {
        const list = order.slice().reverse();
        if (list.length < 2) { api.tip('바꿀 창이 하나뿐이에요.'); return; }
        os.switcher = { list, i: 1 };
      } else os.switcher.i = (os.switcher.i + 1) % os.switcher.list.length;
      on('switching', os.switcher.list[os.switcher.i]);
    }
    function pickSwitch(id) {
      const sw = os.switcher; if (!sw) return;
      const pick = id || sw.list[sw.i];
      os.switcher = null; os.mods.alt = false; paintMods();
      if (wins[pick]) { wins[pick].min = false; focus(pick); }
      on('switch', pick); after();
    }
    function drawSwitcher() {
      const sw = os.switcher;
      const box = div('k-switch', `<div class="k-switch-cap">Alt 를 누른 채 Tab 으로 고르고, Alt 를 놓으면 그 창으로!</div><div class="k-switch-row">${sw.list.map((id, i) => {
        const w = wins[id], nm = id === 'explorer' ? FOLDER[w.folder][1] : id === 'note' ? (w.file || '메모장') : (w.title || APP[id][1]);
        return `<div class="k-sw${i === sw.i ? ' on' : ''}" data-k="sw-${id}" data-id="${id}"><b>${APP[id][0]}<span>${esc(nm)}</span></b><div class="w-thumb"></div></div>`; }).join('')}</div>`, root);
      const size = (w) => w.full ? [W, rootH] : w.max ? [W, wh] : w.snap ? [W / 2, wh] : [w.w, w.h];
      const k0 = Math.min(118, (W - 90 - sw.list.length * 32) / sw.list.reduce((a, id) => { const s = size(wins[id]); return a + s[0] / s[1]; }, 0));
      box.querySelectorAll('.k-sw').forEach(c => {
        const [tw, th] = size(wins[c.dataset.id]), t = c.querySelector('.w-thumb'), n = root.querySelector(`[data-k="win-${c.dataset.id}"]`).cloneNode(true);
        [n, ...n.querySelectorAll('*')].forEach(x => { ['data-k', 'title', 'id'].forEach(a => x.removeAttribute(a)); x.classList.remove('hint-glow'); });
        const ta = n.querySelector('.k-ta'); if (ta) ta.value = wins.note.text || '';
        t.style.width = Math.round(tw * k0 / th) + 'px'; t.style.height = Math.round(k0) + 'px';
        n.style.cssText = `left:0;top:0;width:${tw}px;height:${th}px;transform:scale(${k0 / th});transform-origin:0 0`; t.appendChild(n);
      });
      box.querySelectorAll('[data-id]').forEach(c => c.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.stopPropagation(); pickSwitch(c.dataset.id); } }));
    }

    /* Win + Shift + S: 화면을 끌어서 네모로 찍는다 */
    function drawSnip() {
      const ov = div('k-snip', '<div class="k-sniprect"></div><div class="k-snipbar"><i class="w-mode"></i><span>찍을 곳을 <b>끌어서</b> 네모로 골라요</span><b class="w-snipx" data-k="snip-x" title="그만두기">' + G('close') + '</b></div>', root);
      ov.querySelector('.k-snipbar').addEventListener('pointerdown', (ev) => { ev.stopPropagation(); if (ev.button === 0 && ev.target.closest('.w-snipx')) { shortcut('Esc'); after(); } });
      const e = wins.err;
      if (e && !e.min) {
        div('k-snipa', '', ov).dataset.k = 'snip-a'; div('k-snipa', '', ov).dataset.k = 'snip-b';
        const [a, b] = ov.querySelectorAll('.k-snipa');
        a.style.left = (e.x - 10) + 'px'; a.style.top = (e.y - 10) + 'px'; b.style.left = (e.x + e.w + 10) + 'px'; b.style.top = (e.y + e.h + 10) + 'px';
      }
      if (os.snip.a) snipPaint();
      ov.addEventListener('pointerdown', (ev) => { if (ev.button !== 0) return; ev.stopPropagation(); os.snip.a = os.snip.b = snipPt(ev); snipPaint(); trackDrag(); });
    }
    const snipPt = (ev) => { const [x, y] = localXY(ev); return [Math.max(0, Math.min(W, x)), Math.max(0, Math.min(rootH, y))]; };
    const snipBox = () => { const [x1, y1] = os.snip.a, [x2, y2] = os.snip.b; return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }; };
    function snipPaint() { const rect = root.querySelector('.k-sniprect'); if (!rect) return; const r = snipBox(); Object.assign(rect.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
    function snipMove(ev) { os.snip.b = snipPt(ev); snipPaint(); }
    function snipEnd(ev) {
      if (ev && ev.clientX != null) os.snip.b = snipPt(ev);
      const r = snipBox(), e = wins.err; os.snip = null;
      if (r.w < 30 || r.h < 30) { api.tip('너무 작게 찍혔어요. 다시 Win + Shift + S 하고 넓게 끌어요.'); after(); return; }
      let ok = false;
      if (e && !e.min) { const ix = Math.max(0, Math.min(r.x + r.w, e.x + e.w) - Math.max(r.x, e.x)), iy = Math.max(0, Math.min(r.y + r.h, e.y + e.h) - Math.max(r.y, e.y)); ok = ix * iy >= e.w * e.h * 0.7; }
      os.clip = { type: 'image', ok };
      toast('✂️ 찍었어요! 붙여 넣으면(Ctrl + V) 사진이 나와요');
      on('snipped', ok); after();
    }

    /* ---------- 화면 키보드 ---------- */
    let kb = null, lastReal = 0;
    function paintMods() { if (!kb) return; Object.keys(MOD).forEach(c => { if (kb[c]) kb[c].classList.toggle('on', !!os.mods[MOD[c]]); }); }
    function showNow(txt) { const n = api.screen.querySelector('[data-k=kb-now]'); if (n) n.innerHTML = txt; }
    const modsNow = () => { const m = os.mods, l = [m.ctrl && 'Ctrl', m.win && 'Win', m.alt && 'Alt', m.shift && 'Shift'].filter(Boolean); return l.length ? `<b>${l.join(' + ')}</b> + <span class="k-q">?</span>` : '화면 키보드'; };
    function press(code, ev) {
      if (os.stopped) return;
      const m = MOD[code];
      if (m) {
        if (ev) {
          if (m !== 'alt' && m !== 'win') return;
          if (keysLocked()) { ev.preventDefault(); showNow(`<b>${m === 'win' ? 'Win' : 'Alt'}</b> + <span class="k-q">?</span>`); return; }
          os.realAt = performance.now();
          if (performance.now() - lastReal > 4000) { lastReal = performance.now(); api.tip(`진짜 키보드의 Alt·Win 은 진짜 컴퓨터가 먼저 가져가요(진짜 창이 바뀌어요!). ${CAN_LOCK ? '<b>⛶ 진짜 키로 연습</b>을 누르면 전체 화면에서 진짜 키도 돼요. 아니면' : '이번엔'} 아래 화면 키보드를 눌러요.`); }
          return;
        }
        os.mods[m] = !os.mods[m];
        if (m === 'alt' && !os.mods.alt && os.switcher) { pickSwitch(); showNow(modsNow()); return; }
        paintMods(); showNow(modsNow()); api.touch(); on('mod', m); api.refreshHint(); return;
      }
      const k = { ctrl: os.mods.ctrl || !!(ev && ev.ctrlKey), alt: os.mods.alt || !!(ev && ev.altKey), shift: os.mods.shift || !!(ev && ev.shiftKey), win: os.mods.win || !!(ev && ev.metaKey) };
      if (ev && (k.ctrl || k.alt || k.win)) ev.preventDefault();
      const name = [k.ctrl && 'Ctrl', k.win && 'Win', k.alt && 'Alt', k.shift && 'Shift', keyName(code)].filter(Boolean).join('+');
      if (ev && !k.ctrl && !k.alt && !k.win && !/^Key[A-Z]$|^Tab$|^Escape$|^Backspace$|^Delete$/.test(code)) return;
      api.touch();
      showNow(`<b>${name.replace(/\+/g, ' + ')}</b>`);
      if (k.alt && code === 'Tab') { altTab(); after(); return; }
      os.mods.ctrl = os.mods.shift = os.mods.win = false; if (!os.switcher) os.mods.alt = false; paintMods();
      shortcut(name);
      on('key', name);
      after();
    }
    os.press = press; os.pickSwitch = () => pickSwitch(); os.showNow = showNow;
    function buildKeys() {
      const pan = div('k-kbpanel', `<div class="k-kbinfo"><div class="k-kbnow" data-k="kb-now">화면 키보드</div>
        <div class="k-kbtip">Ctrl·Win·Alt·Shift 는 누르면 <b class="k-on">켜진 채</b> 기다려요.<br>진짜 키보드는 <b>누른 채</b> 글자 키!</div>
        ${CAN_LOCK ? '<b class="k-full" data-k="kb-full"></b>' : ''}</div>`, api.screen);
      const fb = pan.querySelector('.k-full');
      if (fb) { paintFull(fb); fb.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); if (keysLocked()) document.exitFullscreen(); else lockKeys(os); }); }
      kb = api.keyboard(pan, KU, W - 15 * KU - 12, 8, KROWS);
      realOS = os;
      Object.keys(kb).forEach(c => {
        kb[c].dataset.k = 'key-' + c;
        kb[c].addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); if (spec.edit) readArea(); kb[c].classList.add('press'); setTimeout(() => kb[c].classList.remove('press'), 200); press(c, null); });
      });
      api.onKey((e) => {
        if (e.repeat || (e.target && e.target.tagName === 'INPUT')) return;
        const code = e.code || (/^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : ['Tab', 'Escape', 'Backspace', 'Delete'].includes(e.key) ? e.key : '');
        if (spec.edit && top() === 'note' && !os.dlg && !MOD[code] && code !== 'Escape') {
          // 글쓰기: 그냥 누른 글자·지우기·방향키는 글 상자가 받고, Ctrl 조합만 게임 단축키로 넘긴다
          const ta = area();
          if (e.isComposing && !e.ctrlKey) return;
          if (code === 'Tab') { e.preventDefault(); return; }
          if (!(e.ctrlKey || e.altKey || e.metaKey || os.mods.ctrl || os.mods.alt || os.mods.win)) { if (ta && document.activeElement !== ta) ta.focus({ preventScroll: true }); return; }
          readArea();
        }
        if (code) press(code, e);
      });
    }

    if (spec.setup) spec.setup(os);
    api.goal(spec.goal(os));
    api.setHint(() => { const k = spec.hint && spec.hint(os); return k ? [].concat(k).map(x => api.screen.querySelector(`[data-k="${x}"]`)) : null; });
    if (spec.kb) buildKeys();
    render();
    return os;
  }

  /* 진짜 Win·Alt 키 연습: 크롬·엣지 같은 브라우저는 '전체 화면 + 키보드 잠금'일 때만
     Win·Alt+Tab 을 운영체제보다 먼저 웹페이지에 넘겨 준다. (Ctrl+Alt+Del 처럼 끝내 못 받는 키도 있다)
     나갈 때는 Esc 를 꾹 누른다. */
  const CAN_LOCK = !!(navigator.keyboard && navigator.keyboard.lock && document.documentElement.requestFullscreen);
  let lockOn = false;
  const keysLocked = () => lockOn && !!document.fullscreenElement;
  const realSub = () => keysLocked() ? '진짜 키보드로 눌러도 돼요 (전체 화면)' : CAN_LOCK ? '아래 화면 키보드로 · 또는 ⛶ 진짜 키로 연습' : '아래 화면 키보드로 눌러요';
  function paintFull(b) {
    if (!b) return;
    const on = keysLocked();
    b.classList.toggle('on', on);
    b.innerHTML = on ? window.WINUI.glyph('check', 14) + ' 진짜 Win·Alt 키도 돼요 <small>나가기: Esc 꾹</small>' : '⛶ 진짜 Win·Alt 키로 연습 <small>(전체 화면)</small>';
  }
  async function lockKeys(os) {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await navigator.keyboard.lock();
      lockOn = true;
      os.api.tip('이제 진짜 키보드의 Win·Alt 도 게임 속 화면이 받아요! 끝나면 Esc 를 꾹 눌러 전체 화면에서 나가요.');
    } catch (err) {
      lockOn = false;
      os.api.tip('이 브라우저에서는 진짜 Win·Alt 키를 받을 수 없어요. 아래 화면 키보드로 연습해요.');
    }
    paintFull(document.querySelector('#drill-screen [data-k=kb-full]'));
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && lockOn) { lockOn = false; try { navigator.keyboard.unlock(); } catch (e) { /* 이미 풀림 */ } }
    paintFull(document.querySelector('#drill-screen [data-k=kb-full]'));
  });
  // Alt 를 놓으면 고른 창으로 (Alt + Tab). 진짜 키보드는 keyup 으로만 알 수 있다
  window.addEventListener('keyup', (e) => {
    const o = liveOS(); if (!o || (e.key !== 'Alt' && e.code !== 'AltLeft' && e.code !== 'AltRight')) return;
    e.preventDefault();
    if (o.switcher) o.pickSwitch(); else if (keysLocked()) o.showNow('화면 키보드');
  }, true);

  /* 진짜 키보드의 Win·Alt 조합은 운영체제가 먼저 가져가 게임 창이 가려질 수 있다.
     그 직후 창이 포커스를 잃었다가 돌아오면, 무슨 일이 있었는지 알려 준다. */
  let realOS = null;
  const liveOS = () => realOS && realOS.root.isConnected && !realOS.stopped ? realOS : null;
  window.addEventListener('blur', () => { const o = liveOS(); if (o && o.realAt && performance.now() - o.realAt < 1500) o.leftByKey = true; });
  window.addEventListener('focus', () => {
    const o = liveOS(); if (!o || !o.leftByKey) return;
    o.leftByKey = false;
    o.api.tip(`방금 진짜 컴퓨터의 화면이 바뀌었죠? 그게 바로 그 단축키가 하는 일이에요! 게임 속 화면에서 하려면 ${CAN_LOCK ? '<b>⛶ 진짜 키로 연습</b>(전체 화면)을 누르거나 ' : ''}아래 화면 키보드를 눌러요.`);
  });
  const deskDrill = (spec) => (api) => makeOS(api, spec);
  const D = T.DRILLS;
  const NOTE = (file, text, o) => Object.assign({ file, text, saved: 'docs', x: 150, y: 50, w: 470, h: 300 }, o);
  const stepLine = (done, n, html) => `${done ? '✅' : n} ${html}`;

  // 1. 사라진 창 = 최소화 (W1)
  D.winMin = deskDrill({
    setup(os) {
      os.open('note', NOTE('독서 감상문.txt', '제목: 어린 왕자를 읽고\n\n어린 왕자는 자기 별의 장미를 떠나 여러 별을 여행한다.\n나는 여우가 한 말이 가장 기억에 남는다…', { min: true }));
      os.open('browser', { title: '꿈터 도서관', url: 'library.hana.kr', page: '<h4>📚 이달의 추천 책</h4><p>어린 왕자 · 마당을 나온 암탉 · 아몬드</p>', x: 150, y: 24, w: 560, h: 330 });
    },
    goal: (os) => stepLine(os.wins.note && !os.wins.note.min, '1️⃣', '사라진 <b>메모장</b> 창 다시 띄우기'),
    done: (os) => os.wins.note && !os.wins.note.min && os.top() === 'note',
    okMsg: '돌아왔어요! 꺼진 게 아니라 아래로 내려가 있었어요.',
    hint: () => 'tb-note',
    on(ev, a, os) {
      if (ev === 'close' && a === 'browser') os.api.tip('브라우저를 닫아도 메모장은 안 나와요. 화면 맨 아래를 봐요.');
      if (ev === 'openApp' && a === 'explorer') os.api.tip('파일을 찾지 않아도 돼요. 창은 아래 작업 표시줄에 있어요.');
    }
  });

  // 2. 뒤에 숨은 창 (W2)
  D.winBehind = deskDrill({
    setup(os) {
      os.open('browser', { title: '찾아봐 검색', url: 'search.hana.kr', page: '<h4>🔎 화산이 폭발하는 까닭</h4><p>땅속 깊은 곳의 마그마가…</p>', x: 250, y: 90, w: 400, h: 250 });
      os.open('explorer', { folder: 'docs', x: 40, y: 14, w: 760, h: 450 });
      os.fs.docs.push('과학 보고서.hwp', '모둠 발표.txt');
    },
    goal: (os) => stepLine(os.top() === 'browser', '1️⃣', '숨은 <b>브라우저</b> 창을 맨 앞으로'),
    done: (os) => os.top() === 'browser',
    okMsg: '찾았어요! 다른 창 뒤에 숨어 있었어요.',
    hint: () => 'tb-browser'
  });

  // 3. 창 크게 = 최대화 (W3)
  D.winMax = deskDrill({
    setup(os) {
      os.open('note', NOTE('과학 보고서.txt', '1. 실험 주제: 물이 끓는 온도는 언제나 같을까?\n2. 준비물: 비커, 온도계, 알코올램프, 물\n3. 실험 과정: 물을 비커에 담고 1분마다 온도를 잰다. 처음에는 온도가 빠르게 오르다가…\n4. 알게 된 점: 물이 끓기 시작하면 온도가 더 오르지 않았다.', { x: 330, y: 150, w: 250, h: 150 }));
    },
    goal: (os) => stepLine(os.wins.note && os.wins.note.max, '1️⃣', '메모장 창을 <b>화면 가득</b> 키우기'),
    done: (os) => os.wins.note && os.wins.note.max,
    okMsg: '화면 가득 커졌어요! 글이 다 보여요.',
    hint: () => 'btn-max-note',
    on(ev, a, os) {
      if (ev === 'close' && a === 'note') os.api.wrong('✕는 창을 닫아요! 작업 표시줄의 <i class="wi wi-note"></i> 메모장을 눌러 다시 열고, ▢ 를 눌러요.');
      if (ev === 'min' && a === 'note') os.api.tip('—는 창을 아래로 내려요. 작업 표시줄에서 다시 꺼내고, 크게 하는 단추는 ▢ 예요.');
    }
  });

  // 4. 화면 밖으로 나간 창 옮기기 (W4)
  D.winDrag = deskDrill({
    setup(os) { os.open('note', NOTE('모둠 발표.txt', '모둠 발표 순서\n1. 인사\n2. 조사한 내용\n3. 느낀 점', { x: 640, y: 120, w: 420, h: 260 })); },
    goal: (os) => stepLine(os.flags.moved, '1️⃣', '<b>제목 표시줄</b>을 끌어 창을 안쪽으로') + '<br>' + stepLine(!os.wins.note, '2️⃣', '✕ 눌러 창 닫기'),
    done: (os) => !os.wins.note,
    okMsg: '창을 데려와서 닫았어요!',
    hint: (os) => os.wins.note && (os.wins.note.x + os.wins.note.w > W && !os.wins.note.max) ? 'title-note' : 'btn-close-note',
    on(ev, a, os) { if ((ev === 'move' || ev === 'max') && a === 'note') { const w = os.wins.note; if (w.max || w.x + w.w <= W) os.flags.moved = true; } }
  });

  // 5. 받은 파일은 다운로드 폴더 (W5)
  const DOWN = {
    files: { down: ['가정통신문.hwp', '과학 학습지.hwp', '체험학습 사진.png'], docs: ['독서 감상문.txt', '모둠 발표.txt'], pics: ['운동회.png'] },
    setup(os) { os.open('browser', { title: '하나중학교 누리집', url: 'school.hana.kr', page: '<h4>🏫 과학 자료실</h4><p>📎 과학 학습지.hwp <u>내려받기</u></p>', dl: '과학 학습지.hwp', x: 160, y: 40, w: 520, h: 300 }); },
    goal: (os) => stepLine(os.wins.explorer, '1️⃣', '<i class="wi wi-explorer"></i> <b>파일 탐색기</b> 열기') + '<br>' + stepLine(os.flags.downSeen, '2️⃣', '받은 파일이 가는 폴더 찾기') + '<br>' + stepLine(os.flags.opened, '3️⃣', '<b>과학 학습지</b>를 두 번 눌러 열기'),
    done: (os) => os.flags.opened,
    okMsg: '학습지가 열렸어요! 받은 파일은 다운로드 폴더에 있어요.',
    hint: (os) => !os.wins.explorer || os.wins.explorer.min ? 'tb-explorer' : os.wins.explorer.folder !== 'down' ? 'side-down' : 'file-과학 학습지.hwp',
    on(ev, a, os) {
      if (ev === 'folder' && a === 'down') os.flags.downSeen = true;
      if (ev === 'folder' && a !== 'down' && a !== 'trash') os.api.tip(`${FOLDERS[a][1]} 폴더에는 없어요. 인터넷에서 받은 파일은 어디로 갈까요?`);
      if (ev === 'openFile') { if (a.name === '과학 학습지.hwp') os.flags.opened = true; else os.api.tip(`그건 ‘${a.name}’이에요. 과학 학습지를 찾아요.`); }
    }
  };
  D.winDown = deskDrill(DOWN);

  // 6. 저장 위치 확인 (W6)
  D.winSave = deskDrill({
    files: { docs: ['모둠 발표.txt'], down: ['가정통신문.hwp'] },
    saveDefault: 'down', saveName: '독서 감상문.txt',
    setup(os) { os.open('note', NOTE(null, '제목: 마당을 나온 암탉을 읽고\n\n잎싹은 알을 품고 싶어서 마당을 나왔다.\n나도 하고 싶은 일이 생기면 용기를 내고 싶다.', { saved: null, x: 120, y: 40, w: 520, h: 320 })); },
    goal: (os) => stepLine(os.flags.dialog, '1️⃣', '<b>파일</b> 메뉴 → 다른 이름으로 저장') + '<br>' + stepLine(os.fs.docs.includes('독서 감상문.txt'), '2️⃣', '저장 위치를 <b>문서</b>로 바꾸고 저장'),
    done: (os) => os.fs.docs.includes('독서 감상문.txt'),
    okMsg: '문서 폴더에 저장됐어요! 저장 위치를 확인했어요.',
    hint: (os) => !os.dlg ? 'note-file' : os.dlg.folder !== 'docs' ? 'dlg-side-docs' : 'dlg-save',
    on(ev, a, os) {
      if (ev === 'dialog') os.flags.dialog = true;
      if (ev === 'saved' && a.folder !== 'docs') os.api.wrong(`‘${FOLDERS[a.folder][1]}’ 폴더에 저장됐어요! 저장 창 위쪽의 저장 위치를 먼저 봐요. 파일 → 다른 이름으로 저장으로 다시 해요.`);
    }
  });

  // 7. 휴지통에서 복원 (W7)
  D.winTrash = deskDrill({
    files: { trash: [{ name: '옛날 그림.png', from: 'pics' }, { name: '수학 숙제.hwp', from: 'desktop' }] },
    goal: (os) => stepLine(os.wins.explorer && os.wins.explorer.folder === 'trash' || os.flags.back, '1️⃣', '<b>휴지통</b> 열기 (두 번 딸깍)') + '<br>' + stepLine(os.flags.back, '2️⃣', '수학 숙제 <b>복원</b>하기<div class="tr-sub">오른쪽 클릭 → 복원, 또는 바탕화면으로 끌어 놓기</div>'),
    done: (os) => os.fs.desktop.includes('수학 숙제.hwp'),
    okMsg: '복원됐어요! 바탕화면에 수학 숙제가 돌아왔어요.',
    hint: (os) => !os.wins.explorer || os.wins.explorer.folder !== 'trash' ? 'icon-trash' : 'file-수학 숙제.hwp',
    on(ev, a, os) {
      if (ev === 'restoreFile') {
        if (a.name !== '수학 숙제.hwp') os.api.tip('그건 다른 파일이에요. 수학 숙제를 복원해요.');
        else if (a.to && a.to !== 'desktop') os.api.tip(`수학 숙제가 ${window.SIM.josa(FOLDERS[a.to][1], '으로', '로')} 갔어요. 원래 자리는 바탕화면! 거기로 끌어 놓아요.`);
        else os.flags.back = true;
      }
      if (ev === 'emptyTrash' || (ev === 'purge' && a === '수학 숙제.hwp')) { os.stopped = true; os.api.fail('휴지통을 비워서 수학 숙제가 영영 사라졌어요… 휴지통 안 파일은 오른쪽 클릭 → 복원!'); }
    }
  });
  // 8. 창 분할: 제목 표시줄을 화면 왼쪽·오른쪽 끝까지 끌어 반쪽씩 (W8)
  const REPORT_PAGE = '<h4>📊 우리 동네 횡단보도 조사</h4><p>신호 시간: <b>20초</b><br>건너는 데 걸린 시간(평균): <b>24초</b><br>할머니·어린이는 더 오래 걸렸어요.</p>';
  const splitOK = (os) => { const b = os.wins.browser, n = os.wins.note; return !!(b && n && !b.min && !n.min && !b.max && !n.max && b.snap && n.snap && b.snap !== n.snap); };
  D.winSnap = deskDrill({
    setup(os) {
      os.open('browser', { title: '조사 자료', url: 'data.hana.kr/road', page: REPORT_PAGE, x: 90, y: 24, w: 520, h: 330 });
      os.open('note', NOTE('조사 보고서.txt', '조사 결과:\n', { x: 300, y: 80, w: 460, h: 300 }));
    },
    goal: (os) => stepLine(splitOK(os) || !!(os.wins.browser && os.wins.browser.snap) || !!(os.wins.note && os.wins.note.snap), '1️⃣', '<b>브라우저</b> 제목 표시줄을 잡고 화면 <b>왼쪽 끝</b>까지 끌기<div class="tr-sub">끝에 닿아 반투명한 자리가 보이면 손을 떼요</div>') + '<br>' + stepLine(splitOK(os), '2️⃣', '<b>메모장</b>은 화면 <b>오른쪽 끝</b>까지 끌기'),
    done: splitOK,
    okMsg: '두 창이 반씩 나란히! 자료를 보면서 쓸 수 있어요.',
    hint(os) {
      const b = os.wins.browser, n = os.wins.note;
      if (!b || b.min) return 'tb-browser'; if (!n || n.min) return 'tb-note';
      if (!b.snap) return 'title-browser';
      return 'title-note';
    },
    on(ev, a, os) {
      reopen(ev, a, os);
      if (ev === 'max') os.api.tip('위쪽 끝에 놓으면 화면 가득(최대화)이 돼요. ❐ 로 되돌리고, 이번엔 왼쪽·오른쪽 끝에 붙여요.');
      if (ev === 'snap' && a.side) { const o = os.wins[a.id === 'note' ? 'browser' : 'note']; if (o && o.snap === a.side) os.api.tip('두 창이 같은 쪽에 붙었어요. 하나는 반대쪽 끝으로 끌어요!'); }
      if (ev === 'move' && !os.flags.nudged) { os.flags.nudged = true; os.api.tip('조금 더! 마우스가 화면 <b>끝에 닿을 때까지</b> 끌어요.'); }
    }
  });

  /* ================= 단축키 도장 (K1~K7) ================= */
  const keyDrill = (spec) => deskDrill(Object.assign({ kb: true }, spec));
  // 다음에 눌러야 할 키: 아직 안 켠 Ctrl·Alt·Win·Shift 먼저, 그다음 글자 키
  const need = (os, mods, key) => { for (const m of mods) if (!os.mods[m]) return 'key-' + MODKEY[m]; return 'key-' + key; };
  // 쓰던 창을 닫았을 때: 작업 표시줄에서 다시 열 수 있다고 알려 준다
  const reopen = (ev, a, os) => { if (ev === 'close' && APP[a]) os.api.tip(`창을 닫았어요. 작업 표시줄의 ${APP[a][0]} ${APP[a][1]} 단추를 누르면 다시 열려요.`); };
  const QUOTE = '“가장 중요한 것은 눈에 보이지 않아.”';

  // 1. 복사·붙여넣기 Ctrl+C, Ctrl+V
  D.kbCopy = keyDrill({
    setup(os) {
      os.open('note', NOTE('독서 감상문.txt', '인상 깊은 문장: ', { x: 456, y: 34, w: 372, h: 270 }));
      os.open('browser', { title: '꿈터 도서관', url: 'library.hana.kr/book/12', page: '<h4>📖 어린 왕자 — 오늘의 문장</h4>', quote: QUOTE, x: 14, y: 14, w: 430, h: 250 });
    },
    goal: (os) => stepLine(os.flags.copied, '1️⃣', '문장을 골라 <b>Ctrl + C</b> (복사)<div class="tr-sub">끝까지 끌거나, 문장 위를 빠르게 세 번 딸깍</div>') + '<br>' + stepLine(false, '2️⃣', '메모장을 누르고 <b>Ctrl + V</b> (붙여넣기)'),
    done: (os) => os.wins.note && os.wins.note.text.includes(QUOTE),
    okMsg: '한 글자도 안 틀리고 옮겨졌어요!',
    hint(os) {
      const b = os.wins.browser; if (!b || b.min) { if (!os.flags.copied) return 'tb-browser'; } if (!os.wins.note || os.wins.note.min) return 'tb-note';
      if (!os.flags.copied) return os.fullSel(b, 'quote') && os.top() === 'browser' ? need(os, ['ctrl'], 'KeyC') : ['quote-first', 'quote-last'];
      return os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyV');
    },
    on(ev, a, os) {
      reopen(ev, a, os);
      if (ev === 'copy') { if (a.clip.text === QUOTE) os.flags.copied = true; else os.api.tip('문장 일부만 복사됐어요. 문장 위를 빠르게 세 번 딸깍하거나, 처음 “ 부터 끝 ” 까지 끌어서 고른 뒤 다시 Ctrl + C!'); }
      if (ev === 'paste' && !os.wins.note.text.includes(QUOTE)) os.api.tip('일부만 붙었어요. Ctrl + Z 로 되돌리고, 문장 전체를 다시 복사해요.');
    }
  });

  // 2. 되돌리기 Ctrl+Z (여러 번)
  const REPORT = '1. 실험 주제: 소금물은 맹물보다 늦게 얼까?\n2. 준비물: 컵 2개, 소금, 물, 냉동실\n3. 알게 된 점: 소금물이 더 늦게 얼었다.';
  D.kbUndo = keyDrill({
    setup(os) { os.open('note', NOTE('과학 보고서.txt', 'ㅋㅋㅋㅋㅋㅋㅋㅋ', { undo: [REPORT, ''], dirty: true, x: 150, y: 24, w: 520, h: 290 })); },
    goal: (os) => stepLine(!!os.wins.note && os.wins.note.text === REPORT, '1️⃣', '<b>Ctrl + Z</b> 로 지워진 글 되돌리기<div class="tr-sub">한 번에 한 걸음씩 돌아가요</div>'),
    done: (os) => !!os.wins.note && os.wins.note.text === REPORT,
    okMsg: '보고서가 그대로 돌아왔어요!',
    hint: (os) => os.wins.note && !os.wins.note.min ? need(os, ['ctrl'], 'KeyZ') : 'tb-note',
    on(ev, a, os) { reopen(ev, a, os); if (ev === 'undo' && a > 0) os.api.tip('조금 돌아왔어요! 한 번 더 Ctrl + Z.'); }
  });

  // 3. 저장 Ctrl+S
  D.kbSave = keyDrill({
    setup(os) {
      os.open('note', NOTE('수행평가 보고서.txt', '우리 동네 문제 해결 보고서\n\n1. 문제: 학교 앞 횡단보도 신호가 너무 짧다.\n2. 조사: 아침 8시에 신호 시간을 재 보았다.\n3. 제안: …', { dirty: true, x: 140, y: 24, w: 540, h: 290 }));
      os.toastMsg = '🔔 컴퓨터실 수업이 곧 끝나요. 저장하세요!';
    },
    goal: (os) => stepLine(!!os.wins.note && !os.wins.note.dirty, '1️⃣', '<b>Ctrl + S</b> 로 바로 저장하기<div class="tr-sub">제목 앞 * 표시 = 아직 저장 안 됨</div>'),
    done: (os) => !!os.wins.note && !os.wins.note.dirty,
    okMsg: '저장 끝! 제목 앞 * 가 사라졌어요.',
    hint: (os) => os.wins.note && !os.wins.note.min ? need(os, ['ctrl'], 'KeyS') : 'tb-note',
    on(ev, a, os) { reopen(ev, a, os); if (ev === 'saved' && !a.key) os.api.tip('메뉴로도 되지만, 다음엔 Ctrl + S 한 번이면 돼요!'); }
  });

  // 4. 모두 고르고 잘라 옮기기 Ctrl+A, Ctrl+X, Ctrl+V
  const PICS = ['체험학습1.png', '체험학습2.png', '체험학습3.png', '체험학습4.png', '체험학습5.png', '체험학습6.png'];
  const MOVE = {
    files: { pics: PICS.slice(), docs: ['독서 감상문.txt'] },
    setup(os) { os.open('explorer', { folder: 'pics', x: 30, y: 10, w: 780, h: 316 }); },
    goal: (os) => stepLine(os.flags.all, '1️⃣', '사진 폴더에서 모두 고르기: <b>Ctrl + A</b><div class="tr-sub">빈 곳부터 사진을 모두 덮게 끌어도 돼요</div>') + '<br>' + stepLine(os.flags.cut, '2️⃣', '<b>Ctrl + X</b> (잘라 내기)') + '<br>' + stepLine(false, '3️⃣', '<b>USB</b> 폴더를 열고 <b>Ctrl + V</b><div class="tr-sub">모두 고른 뒤 왼쪽 USB 로 끌어 놓아도 돼요</div>'),
    done: (os) => PICS.every(n => os.fs.usb.includes(n)) && !PICS.some(n => os.fs.pics.includes(n)),
    okMsg: '사진 6장이 한 번에 USB로 옮겨졌어요!',
    hint(os) {
      const w = os.wins.explorer; if (!w || w.min) return 'tb-explorer';
      const at = SIDE.find(f => f !== 'usb' && PICS.some(n => os.fs[f].includes(n))) || 'pics'; // 사진이 지금 있는 폴더
      if (!os.flags.cut) return w.folder !== at ? 'side-' + at : need(os, ['ctrl'], PICS.every(n => os.fsel.has(n) || !os.fs[at].includes(n)) ? 'KeyX' : 'KeyA');
      return w.folder !== 'usb' ? 'side-usb' : need(os, ['ctrl'], 'KeyV');
    },
    on(ev, a, os) {
      reopen(ev, a, os);
      if (ev === 'selectAll') os.flags.all = true;
      if (ev === 'copy') { const np = a.clip.names.filter(n => PICS.includes(n)).length; if (a.cut && np === PICS.length) os.flags.cut = true; else if (!a.cut) os.api.tip('Ctrl + C 는 ‘복사’라 사진 폴더에도 그대로 남아요. 옮기려면 Ctrl + X!'); else os.api.tip(`사진 ${np}장만 골랐어요. Ctrl + A 나 빈 곳부터 끌어서 전부 골라요.`); }
      if (ev === 'boxSelect' && a.folder === 'pics' && a.names.length && a.names.length < PICS.length) os.api.tip(`${a.names.length}장만 골랐어요. 6장을 모두 덮게 더 넓게 끌어요.`);
      if (ev === 'pasteFiles' && !a.clip.cut) os.api.tip('복사본이 생겼어요. 사진 폴더에도 남아 있으니, 옮기려면 잘라 내기(Ctrl + X)를 써요.');
      if (ev === 'dragFiles') {
        if (a.to !== 'usb') os.api.tip(`${window.SIM.josa(FOLDERS[a.to][1], '으로', '로')} 옮겨졌어요. USB 로 끌어 놓아야 해요.`);
        else if (a.names.length < PICS.length && os.fs.pics.length) os.api.tip(`${a.names.length}장만 옮겼어요. 모두 고른 다음(Ctrl + A 나 끌어서) 옮기면 한 번에 옮겨져요!`);
      }
      if (ev === 'pasteFiles' && a.to !== 'usb') { os.flags.cut = false; os.api.tip(`${FOLDERS[a.to][1]} 폴더에 붙었어요! USB 폴더에 붙여야 해요.`); }
    }
  };
  D.kbMove = keyDrill(MOVE);

  // 5. 바탕화면 보기 Win+D
  D.kbDesk = keyDrill({
    files: { desktop: ['수행평가.hwp', '시간표.png'], docs: ['독서 감상문.txt', '모둠 발표.txt'] },
    setup(os) {
      os.open('explorer', { folder: 'docs', x: 10, y: 8, w: 600, h: 300 });
      os.open('note', NOTE('할 일.txt', '오늘 할 일\n- 수행평가 파일 열기\n- 모둠 발표 자료 보기', { x: 60, y: 20, w: 560, h: 290 }));
      os.open('browser', { title: '하나중학교 누리집', url: 'school.hana.kr', page: '<h4>🏫 알림장</h4><p>수행평가 파일은 바탕화면에 있어요.</p>', x: 110, y: 30, w: 640, h: 296 });
    },
    goal: (os) => stepLine(os.flags.peek, '1️⃣', '<b>Win + D</b> 로 바탕화면 보기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.opened, '2️⃣', '<b>수행평가</b>를 두 번 딸깍'),
    done: (os) => os.flags.opened,
    okMsg: '창을 하나씩 안 줄여도 바탕화면이 나왔어요!',
    hint: (os) => Object.values(os.wins).some(w => !w.min) ? need(os, ['win'], 'KeyD') : 'icon-수행평가.hwp',
    on(ev, a, os) {
      if (ev === 'showDesktop') os.flags.peek = true;
      if (ev === 'restoreAll') os.api.tip('Win + D 를 한 번 더 누르면 창이 다시 돌아와요. 바탕화면이 보일 때 수행평가를 열어요.');
      if (ev === 'openFile') { if (a.name === '수행평가.hwp') os.flags.opened = true; else os.api.tip('그건 시간표예요. 수행평가를 찾아요.'); }
      if (ev === 'min' && !os.flags.peek) os.api.tip('하나씩 줄여도 되지만, Win + D 한 번이면 모두 한꺼번에 내려가요!');
    }
  });

  // 6. 창 바꾸기 Alt+Tab
  D.kbSwitch = keyDrill({
    setup(os) {
      os.open('note', NOTE('영어 숙제.txt', 'My Dream\n\nI want to be a ...', { x: 120, y: 24, w: 520, h: 280 }));
      os.open('explorer', { folder: 'docs', x: 60, y: 14, w: 600, h: 300 });
      os.open('browser', { title: '우주 다큐 영상', full: true, video: '<div>▶ 우주 다큐멘터리<br><small>전체 화면으로 보는 중 — 화면이 꽉 차서 작업 표시줄이 안 보여요</small></div>' });
    },
    goal: (os) => stepLine(!!os.switcher || os.flags.done, '1️⃣', '<b>Alt</b> 를 누른 채 <b>Tab</b> 으로 창 고르기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.done, '2️⃣', '<b>메모장</b>에서 Alt 를 놓기'),
    done: (os) => { const ok = os.top() === 'note'; if (ok) os.flags.done = true; return ok; },
    okMsg: '영어 숙제 창으로 왔어요!',
    hint(os) {
      if (!os.switcher) return need(os, ['alt'], 'Tab');
      return os.switcher.list[os.switcher.i] === 'note' ? 'key-AltLeft' : ['key-Tab', 'sw-note'];
    },
    on(ev, a, os) { if (ev === 'switch' && a !== 'note') os.api.tip('다른 창으로 갔어요. 다시 Alt 를 켜고 Tab 을 눌러 메모장을 골라요.'); }
  });

  // 7. 화면 캡처 Win+Shift+S → Ctrl+V
  const SNIP = {
    pinned: ['explorer', 'browser', 'note', 'err'], // 오류 창도 작업 표시줄에서 다시 띄운다
    setup(os) {
      os.open('browser', { title: '학급 게시판', url: 'class.hana.kr/2-3/ask', page: '', board: true, x: 420, y: 10, w: 408, h: 318 });
      os.open('err', { title: '학습앱 - 오류', x: 30, y: 60, w: 360, h: 170 });
    },
    goal: (os) => stepLine(os.clip && os.clip.type === 'image' && os.clip.ok || os.flags.pasted, '1️⃣', '<b>Win + Shift + S</b> → 오류 창을 끌어서 찍기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.pasted, '2️⃣', '글쓰기 칸을 누르고 <b>Ctrl + V</b>') + '<br>' + stepLine(os.flags.sent, '3️⃣', '<b>올리기</b>'),
    done: (os) => os.flags.sent,
    okMsg: '선생님께 오류 화면이 전달됐어요!',
    hint(os) {
      const b = os.wins.browser, e = os.wins.err;
      if (os.snip) return ['snip-a', 'snip-b'];
      if (!(os.clip && os.clip.type === 'image' && os.clip.ok) && !os.flags.pasted) return !e || e.min ? 'tb-err' : need(os, ['win', 'shift'], 'KeyS');
      if (!b || b.min) return 'tb-browser';
      if (!os.flags.pasted) return b.boardFocus && os.top() === 'browser' ? need(os, ['ctrl'], 'KeyV') : 'board-box';
      return 'board-send';
    },
    on(ev, a, os) {
      reopen(ev, a, os);
      if (ev === 'snipped' && !a) os.api.tip(!os.wins.err || os.wins.err.min ? '오류 창이 화면에 없어요. 작업 표시줄의 ⚠️ 학습앱 단추로 다시 띄우고 찍어요.' : '오류 창이 다 안 찍혔어요. 다시 Win + Shift + S, 오류 창보다 조금 넓게 끌어요.');
      if (ev === 'pasteImg') { if (a.ok) os.flags.pasted = true; else os.api.tip('다른 곳 사진이 붙었어요. 오류 창을 다시 찍어 붙여요.'); }
      if (ev === 'send') {
        if (!a) os.api.tip('아직 사진을 안 붙였어요.');
        else if (!a.ok) os.api.wrong('오류 창이 아닌 사진을 올리려 했어요. 오류 창을 다시 찍어요.');
        else os.flags.sent = true;
      }
    }
  };
  D.kbSnip = keyDrill(SNIP);

  // 8. 창 분할 단축키 Win + ← / →
  D.kbSnap = keyDrill({
    setup(os) {
      os.open('browser', { title: '조사 자료', url: 'data.hana.kr/road', page: REPORT_PAGE, x: 60, y: 20, w: 520, h: 300 });
      os.open('note', NOTE('발표 대본.txt', '발표 대본\n1. 우리 동네 횡단보도 신호는 20초예요.\n', { x: 300, y: 50, w: 460, h: 270 }));
    },
    goal: (os) => stepLine(!!(os.wins.note && os.wins.note.snap) || splitOK(os), '1️⃣', '맨 앞 <b>메모장</b>에서 <b>Win + →</b> (오른쪽 반쪽)<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(splitOK(os), '2️⃣', '<b>브라우저</b>를 눌러 앞으로 → <b>Win + ←</b> (왼쪽 반쪽)'),
    done: splitOK,
    okMsg: '단축키 두 번으로 창 분할 끝!',
    hint(os) {
      const b = os.wins.browser, n = os.wins.note;
      if (!n || n.min) return 'tb-note'; if (!b || b.min) return 'tb-browser';
      if (!n.snap) return os.top() === 'note' ? need(os, ['win'], 'ArrowRight') : 'title-note';
      const k = n.snap === 'R' ? 'ArrowLeft' : 'ArrowRight';
      return os.top() === 'browser' ? need(os, ['win'], k) : 'title-browser';
    },
    on(ev, a, os) {
      reopen(ev, a, os);
      if (ev === 'snap' && !a.key && !os.flags.dragTip) { os.flags.dragTip = true; os.api.tip('끌어서 붙여도 돼요! 그래도 이번엔 <b>Win + 방향키</b>도 써 봐요.'); }
      if (ev === 'snap' && a.side) { const o = os.wins[a.id === 'note' ? 'browser' : 'note']; if (o && o.snap === a.side) os.api.tip('두 창이 같은 쪽이에요. 다른 창을 앞으로 가져와 반대쪽 방향키!'); }
      if (ev === 'min') os.api.tip('Win + ↓ 는 창을 아래로 내려요. 작업 표시줄 단추로 다시 띄워요.');
      if (ev === 'max') os.api.tip('Win + ↑ 는 화면 가득(최대화)! 반쪽은 ← 와 → 예요. Win + ↓ 로 되돌려요.');
    }
  });
  /* ================= 종합 출동의 화면 속 사건 =================
     앞 구역에서 한 일을 다시 시키지 않는다. 배운 규칙으로 처음 보는 문제를 푼다.
     푸는 순서는 정하지 않고, 마지막 상태(done)로만 본다: 끌기·단축키·메뉴 어느 길이든 된다. */
  const CASE_GOAL = () => '<div class="tr-sub">정해진 순서는 없어요. 🎯 처럼 되기만 하면 돼요.<br>끌기, 오른쪽 클릭, 단축키… 배운 것 중에서 골라 써요.</div>';
  const inFolder = (os, f) => os.wins.explorer && !os.wins.explorer.min && os.wins.explorer.folder === f;
  // 파일 하나를 from 에서 to 로 옮기거나 복사하는 다음 손짓 (힌트가 짚는다)
  function nextMove(os, name, from, to, key) {
    if (!os.wins.explorer || os.wins.explorer.min) return 'tb-explorer';
    if (os.top() !== 'explorer') return 'tb-explorer'; // 제목 줄은 다른 창에 가려질 수 있다
    if (os.clip && os.clip.type === 'files' && os.clip.from === from && os.clip.names.includes(name)) return inFolder(os, to) ? need(os, ['ctrl'], 'KeyV') : 'side-' + to;
    if (!inFolder(os, from)) return 'side-' + from;
    return os.fsel.has(name) ? need(os, ['ctrl'], key) : 'file-' + name;
  }

  const CASE = T.CASE = {}; // 사건 수첩(missions.js 의 steps)이 묻는 것

  // 사건 3: 완성된 보고서 하나 내기. 파일 이름도, 어떻게 만들었는지도 묻지 않고 저장된 글만 본다.
  // 다 갖춘 파일 찾기 · 빠진 것 써넣기 · 다른 파일에서 복사해 붙이기 · 새로 쓰기 모두 된다
  const VT = '제목: 급식을 남기는 까닭\n', VR = '결과: 가장 큰 까닭은 “양이 많아서”였다.';
  const VER = {
    'desktop/보고서 최종.txt': VT + '모둠원: 하람, 도윤, 서진, 윤아\n조사 방법: 설문지 60장\n결과: ',
    'docs/보고서 진짜최종.txt': VT + '모둠원: 하람, 도윤, 서진\n조사 방법: 설문지 60장\n' + VR,
    'docs/보고서 최종 수정.txt': VT + '모둠원: 하람, 도윤, 서진, 윤아\n조사 방',
    'down/보고서 (1).txt': VT + '모둠원: 하람, 도윤, 서진, 윤아\n조사 방법: 설문지 60장\n' + VR
  };
  const VDIR = ['desktop', 'docs', 'down', 'pics'];
  // 빠진 것을 말로 돌려준다 (다 있으면 빈 줄). 띄어쓰기와 순서는 보지 않는다
  function verMiss(text) {
    const t = String(text || '').normalize('NFC').replace(/[\s“”"'‘’]/g, ''), who = ['하람', '도윤', '서진', '윤아'].filter(n => !t.includes(n));
    return [who.length ? '모둠원 ' + who.join(', ') : '', /양이?(너무|아주)?많/.test(t) ? '' : '조사 결과(가장 큰 까닭)'].filter(Boolean).join(', 그리고 ');
  }
  // 열어 보거나 고쳐서, 다 갖춘 줄 알 수 있게 된 파일
  const verReady = (os) => { for (const f of VDIR) for (const n of os.fs[f]) if (os.flags.seen.has(n) && !verMiss(os.texts[f + '/' + n])) return [f, n]; return null; };
  CASE.ready = (os) => !!verReady(os) || os.fs.usb.length > 0;
  D.caseVersion = keyDrill({
    edit: true, texts: VER, noteAt: { x: 438, y: 6, w: 394, h: 326 }, saveName: '우리 모둠 보고서.txt',
    folders: { usb: [I('folder'), '제출함'] },
    files: { desktop: ['보고서 최종.txt'], docs: ['보고서 진짜최종.txt', '보고서 최종 수정.txt'], down: ['보고서 (1).txt'] },
    setup(os) { os.flags.seen = new Set(); os.open('explorer', { folder: 'docs', x: 6, y: 6, w: 428, h: 326 }); },
    goal: () => '<div class="tr-sub">방법은 자유! 🎯 처럼 되기만 하면 돼요.<br>메모장에는 진짜 키보드로 <b>글을 쓸 수도</b> 있어요.</div>',
    done: (os) => os.fs.usb.some(n => !verMiss(os.texts['usb/' + n])),
    okMsg: '선생님: “다 들어 있네. 잘 받았어!”',
    hint(os) {
      const r = verReady(os), n = os.wins.note, seen = os.flags.seen;
      if (r) return nextMove(os, r[1], r[0], 'usb', 'KeyC');
      const d = os.docs().findIndex(t => t.dirty && !verMiss(t.text));
      if (d >= 0) return !n || n.min ? 'tb-note' : n.tab !== d ? 'tab-' + (n.tabs[d].file || '새 글') : os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyS');
      if (n && !n.min && seen.size >= 2) return ['note-ta', 'side-down', 'side-desktop'];
      if (!os.wins.explorer || os.wins.explorer.min) return 'tb-explorer';
      const here = os.fs[os.wins.explorer.folder].find(x => !seen.has(x)); if (here) return 'file-' + here;
      const f = VDIR.find(x => os.fs[x].some(y => !seen.has(y))); return f ? 'side-' + f : 'note-ta';
    },
    on(ev, a, os) {
      if (ev === 'openFile') { os.flags.seen.add(a.name); os.openDoc(a.folder, a.name); }
      if (ev === 'saved') os.flags.seen.add(a.name);
      if (ev === 'purge' || ev === 'emptyTrash') { os.api.wrong('보고서를 영영 지우면 되살릴 수 없어요! 그냥 두어도 괜찮아요.'); return false; }
      // 제출함에 넣거나 저장하면 선생님이 바로 확인하고, 빠진 것이 있으면 돌려보낸다
      const got = ev === 'pasteFiles' && a.to === 'usb' ? [a.clip.names, a.clip.from, !a.clip.cut] : ev === 'dragFiles' && a.to === 'usb' ? [a.names, a.from]
        : ev === 'restoreFile' && (a.to || a.from) === 'usb' ? [[a.name], 'docs'] : ev === 'saved' && a.folder === 'usb' ? [[a.name], 'docs', false, true] : null;
      if (!got) return;
      const [names, from, copied, fresh] = got, miss = verMiss(os.texts['usb/' + names[0]]);
      if (names.length === 1 && !miss) return;
      const tabs = os.docs(), dirty = names.length === 1 && tabs.some(t => t.dirty && t.file === names[0] && !verMiss(t.text));
      names.forEach(n => {
        if (copied) { os.fs.usb = os.fs.usb.filter(x => x !== n); delete os.texts['usb/' + n]; return; }
        if (fresh && os.fs.docs.includes(n)) { // 문서에 같은 이름이 있으면 덮어쓰지 않게 이름에 번호를 붙인다
          let i = 2, m; do m = n.replace(/(\.\w+)$/, ` (${i++})$1`); while (os.fs.docs.includes(m));
          os.fs.usb = os.fs.usb.map(x => x === n ? m : x); os.texts['usb/' + m] = os.texts['usb/' + n]; delete os.texts['usb/' + n];
          tabs.forEach(t => { if (t.file === n && t.saved === 'usb') t.file = m; }); os.wins.note.file = m; os.flags.seen.add(m); n = m;
        }
        os.moveFile(n, 'usb', from);
      });
      os.api.wrong('선생님: “' + (names.length > 1 ? '한 모둠에 파일은 하나만 받아요. 돌려보낼게.”' : dirty ? '아직 다 안 들어 있는데?” 메모장 제목 앞에 * 가 있어요. 저장 안 한 글은 파일에 없어요.' : '빠진 게 있네: ' + miss + '. 돌려보낼게.”' + (fresh ? ' 문서 폴더에 두었어요.' : '')));
    }
  });

  // 사건 4: 인터넷 없이 보고서 전하기. 저장 안 한 글은 파일에 없고, 이 컴퓨터에도 보고서가 남아야 한다.
  // USB에 든 글로만 본다: 저장하고 복사하기 · 다른 이름으로 USB에 바로 저장하기 · 옮긴 뒤 되가져오기 모두 된다 (파일 이름도 묻지 않는다)
  const LOCAL = '우리 동네 조사.txt', OLD = '우리 동네 조사\n1. 버스 정류장이 학교에서 멀다.\n2. 횡단보도 신호가 짧다.';
  const flat = (t) => String(t || '').normalize('NFC').replace(/\s/g, '');
  const isNew = (t) => flat(t).includes('10초');
  const findNew = (os, dirs) => { for (const f of dirs) for (const n of os.fs[f]) if (isNew(os.texts[f + '/' + n])) return [f, n]; return null; };
  const onPC = (os) => VDIR.some(f => os.fs[f].some(n => flat(os.texts[f + '/' + n]).includes('버스정류장')));
  CASE.saved = (os) => !!findNew(os, VDIR.concat('usb'));
  CASE.both = (os) => !!findNew(os, ['usb']) && onPC(os);
  D.caseOffline = keyDrill({
    edit: true, tray: { net: `<span class="w-netbad">${G('lan')}<i class="os-bdg warn"></i></span>` }, texts: { ['docs/' + LOCAL]: OLD }, noteAt: { x: 330, y: 8, w: 490, h: 280 }, saveName: LOCAL,
    files: { docs: [LOCAL, '수학 오답 노트.hwp'], usb: ['지난 발표.hwp'] },
    setup(os) { os.openDoc('docs', LOCAL); const w = os.wins.note; w.text = OLD + '\n3. (방금 씀) 신호를 10초 늘리자고 제안한다.'; w.dirty = true; w.undo = []; },
    goal: CASE_GOAL,
    done: CASE.both,
    okMsg: '방금 쓴 글까지 USB에 쏙!',
    hint(os) {
      const u = findNew(os, ['usb']), c = findNew(os, VDIR), n = os.wins.note;
      if (u) return nextMove(os, u[1], 'usb', 'docs', 'KeyC');
      if (c) return nextMove(os, c[1], c[0], 'usb', 'KeyC');
      return !n || n.min ? 'tb-note' : os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyS');
    },
    on(ev, a, os) {
      if (ev === 'openFile') { if (/\.txt$/.test(a.name)) os.openDoc(a.folder, a.name); else os.api.tip('그건 열어 보지 않아도 돼요. ‘우리 동네 조사’를 찾아요.'); }
      if (ev === 'purge' && /\.txt$/.test(a)) { os.api.wrong('영구 삭제하면 되살릴 수 없어요! 휴지통에서 복원해요.'); return false; }
      if (ev === 'emptyTrash' && os.fs.trash.some(t => /\.txt$/.test(t.name))) { os.api.wrong('휴지통에 보고서가 있어요! 비우기 전에 복원해요.'); return false; }
      const put = (ev === 'pasteFiles' && a.to === 'usb' && a.clip.names) || (ev === 'dragFiles' && a.to === 'usb' && a.names);
      if (!(put && put.some(n => /\.txt$/.test(n))) && ev !== 'saved') return;
      const inUsb = !!findNew(os, ['usb']);
      if (inUsb && !onPC(os)) os.api.tip('USB에는 새 글이 들어 있어요. 그런데 이 컴퓨터에는 보고서가 없어졌어요. 양쪽에 다 있으려면?');
      else if (put && !inUsb) os.api.tip('USB에 넣었어요. 그런데 메모장 제목 앞의 * 는 무슨 뜻이었죠? 방금 쓴 글도 들어갔을까요?');
      else if (ev === 'saved' && !inUsb && os.fs.usb.some(n => /\.txt$/.test(n))) os.api.tip('저장했어요! 그런데 USB에 든 건 저장하기 전 글이에요. 새 파일로 다시 넣어요.');
    }
  });

  // 사건 5: 함께 쓰는 컴퓨터에 내 것 남기지 않기. 복사는 원본이, 삭제는 휴지통이 남는다
  const MINE = (n) => n.startsWith('은채');
  const TAKE = ['은채 자기소개서.hwp', '은채 증명사진.png'];
  const OTHERS = [['docs', '2반 청소 당번.hwp'], ['down', '도서관 안내.hwp']], OTRASH = '3반 발표 자료.hwp';
  const PCF = ['desktop', 'docs', 'down', 'pics'];
  D.caseTrace = keyDrill({
    free: true,
    files: { docs: [TAKE[0], '2반 청소 당번.hwp'], down: [TAKE[1], '도서관 안내.hwp'], trash: [{ name: '은채 상담 신청서.hwp', from: 'docs' }, { name: OTRASH, from: 'desktop' }] },
    setup(os) { os.open('explorer', { folder: 'docs', x: 130, y: 8, w: 640, h: 318 }); },
    goal: CASE_GOAL,
    done: (os) => TAKE.every(n => os.fs.usb.includes(n)) && !PCF.some(f => os.fs[f].some(MINE)) && !os.fs.trash.some(t => MINE(t.name))
      && OTHERS.every(([f, n]) => os.fs[f].includes(n)) && (os.fs.trash.some(t => t.name === OTRASH) || os.fs.desktop.includes(OTRASH)),
    okMsg: '내 것은 챙기고, 흔적은 깨끗이!',
    hint(os) {
      const lost = os.fs.trash.find(t => OTHERS.some(o => o[1] === t.name)); if (lost) return inFolder(os, 'trash') ? 'file-' + lost.name : 'side-trash';
      const trashed = os.fs.trash.find(t => TAKE.includes(t.name) && !os.fs.usb.includes(t.name)); if (trashed) return inFolder(os, 'trash') ? 'file-' + trashed.name : 'side-trash';
      const n = TAKE.find(x => !os.fs.usb.includes(x)); if (n) return nextMove(os, n, PCF.find(f => os.fs[f].includes(n)) || 'docs', 'usb', 'KeyX');
      if (!os.wins.explorer || os.wins.explorer.min) return 'tb-explorer';
      const f = PCF.find(x => os.fs[x].some(MINE)); if (f) return inFolder(os, f) ? 'file-' + os.fs[f].find(MINE) : 'side-' + f;
      const t = os.fs.trash.find(x => MINE(x.name)); return !t ? null : inFolder(os, 'trash') ? 'file-' + t.name : 'side-trash';
    },
    on(ev, a, os) {
      const safe = (n) => !TAKE.includes(n) || os.fs.usb.includes(n);
      if (ev === 'emptyTrash') {
        if (os.fs.trash.some(t => !MINE(t.name))) { os.api.wrong('잠깐! 휴지통에는 다른 사람 파일도 있어요. 몽땅 비우면 그것까지 영영 사라져요.'); return false; }
        if (os.fs.trash.some(t => !safe(t.name))) { os.api.wrong('잠깐! 아직 USB에 안 담은 내 파일이 휴지통에 있어요.'); return false; }
      }
      if (ev === 'purge') {
        if (!MINE(a)) { os.api.wrong('그건 다른 사람 파일이에요. 되살릴 수 없게 지우면 안 돼요!'); return false; }
        if (!safe(a)) { os.api.wrong('아직 USB에 없는 파일이에요. 영구 삭제하면 되살릴 수 없어요!'); return false; }
      }
      if ((ev === 'deleteFile' && !MINE(a)) || (ev === 'dragFiles' && a.names.some(n => !MINE(n)))) os.api.tip('그건 다른 사람 파일이에요. 원래 자리에 돌려놓아요.');
      if (ev === 'pasteFiles' && a.to === 'usb' && a.clip.names.some(n => !MINE(n))) os.api.tip(a.clip.cut ? '다른 사람 파일까지 옮겼어요. 원래 자리에 돌려놓아요.' : '다른 사람 파일은 가져가지 않아요.');
    }
  });

  /* ================= 복붙 연습실 (clip-1 ~ clip-7) =================
     할 때마다 글이 바뀐다. make() 가 { src, note, items } 를 만든다.
     note.text 의 {1} {2}… 자리가 빈칸(____)이고, items[i].want 를 옮겨 그 줄을 채우면 된다.
     how: word(두 번 딸깍) · line(세 번 딸깍) · drag(끌기) · cut(메모장 안에서 줄을 잘라 옮기기)
     어떻게 골랐는지가 아니라 무엇이 옮겨졌는지로 본다 (끌어서 골라도 맞으면 된다). */
  const BL = '____';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const linesOf = (t) => String(t || '').split('\n');
  const bestOf = (id) => { try { const s = window.__app.save(); return (s.best && s.best[id]) || 0; } catch (e) { return 0; } };
  const PART = {
    word: '낱말 일부만 골라졌어요. 낱말 위를 빠르게 두 번 딸깍!',
    line: '한 낱말만 골라졌어요. 줄 통째로는 빠르게 세 번 딸깍!',
    code: '- . / 나 띄어쓰기에서 낱말이 끊겨서 일부만 골라졌어요. 줄 통째로는 빠르게 세 번 딸깍!',
    drag: '일부만 골라졌어요. 필요한 부분의 처음부터 끝까지 끌어요.',
    cut: '줄 일부만 골라졌어요. 줄 위를 빠르게 세 번 딸깍!'
  };
  const MORE = {
    word: '필요 없는 글자까지 골라졌어요. 낱말 하나만 고르려면 두 번 딸깍!',
    drag: '필요 없는 글자까지 골라졌어요. 필요한 부분만 끌어요(이름표·괄호는 빼고).'
  };

  function clipDrill(o) {
    const srcId = (it) => it.how === 'cut' ? 'note' : 'browser';
    const srcKey = (it) => it.how === 'cut' ? 'note' : 'quote';
    const noteText = (os) => (os.wins.note && os.wins.note.text) || '';
    const tight = (t) => String(t || '').replace(/\s/g, ''); // 빈칸 옆 띄어쓰기가 함께 지워져도 맞은 것으로 본다
    const hasLine = (os, t) => linesOf(noteText(os)).some(l => tight(l) === tight(t));
    const isDone = (os, it) => hasLine(os, it.expect) && !(it.how === 'cut' && hasLine(os, it.want));
    const left = (os) => os.task.items.filter(it => !isDone(os, it));
    const next = (os) => left(os)[0];
    const doneN = (os) => os.task.items.length - left(os).length;
    // 글 속 자리: [줄의 시작 위치, 줄]
    function findLine(t, test) { let at = 0; for (const l of linesOf(t)) { if (test(l)) return [at, l]; at += l.length + 1; } return null; }
    const slotLine = (os, it) => findLine(noteText(os), l => norm(l).startsWith(norm(it.pre)));
    function blankAt(os, it) { const f = findLine(noteText(os), l => norm(l).startsWith(norm(it.pre)) && l.includes(BL)); return f ? f[0] + f[1].indexOf(BL) : -1; }
    function srcAt(os, it) {
      if (it.how === 'cut') { const f = findLine(noteText(os), l => norm(l) === norm(it.want)); return f ? f[0] + f[1].search(/\S/) : -1; }
      const q = String((os.wins.browser && os.wins.browser.quote) || ''), w = it.want; let i = q.indexOf(w);
      while (i >= 0 && it.how === 'word' && (isW(q[i - 1]) || isW(q[i + w.length]))) i = q.indexOf(w, i + 1);
      return i < 0 ? q.indexOf(w) : i;
    }
    const timeNow = (os) => Math.floor((performance.now() - os.t0) / 1000);

    const spec = {
      kb: true, toastR: o.toastR,
      setup(os) {
        const t = o.make(), tl = linesOf(t.note.text);
        const items = t.items.map((x, i) => {
          const l = tl.find(y => y.includes(`{${i + 1}}`)), [pre, post] = l.split(`{${i + 1}}`);
          return Object.assign({}, x, { pre, post, expect: pre + x.want + post, label: x.label || norm(pre).replace(/[:.]$/, '') });
        });
        os.task = { items };
        os.t0 = performance.now();
        os.open('note', NOTE(t.note.file, t.note.text.replace(/\{\d+\}/g, BL), Object.assign({ x: 424, y: 6, w: 408, h: 326, dense: true }, t.note.win)));
        if (t.src) os.open('browser', Object.assign({ title: t.src.title, url: t.src.url, page: `<h4>${t.src.head}</h4>`, quote: t.src.text, x: 8, y: 6, w: 408, h: 326, dense: true }, t.src.win));
        if (o.timed) { const tick = () => { os.api.goal(spec.goal(os)); os.api.after(1000, tick); }; os.api.after(1000, tick); }
      },
      goal(os) {
        const its = os.task.items, n = doneN(os);
        let h = `<b>${o.title}</b><div class="tr-sub">${o.sub}</div>`;
        h += `<div style="margin-top:6px">옮긴 것 <b>${n}</b> / ${its.length}`;
        if (o.timed) { const b = bestOf(o.id); h += ` · ⏱ <b>${timeNow(os)}</b>초${b ? ` <span class="tr-sub" style="display:inline">(최고 ${b}초)</span>` : ''}`; }
        h += '</div>';
        if (o.list) h += its.map(it => `${isDone(os, it) ? '✅' : '⬜'} ${it.label}`).join(' &nbsp;');
        return h;
      },
      done: (os) => left(os).length === 0,
      okMsg: o.okMsg,
      // 지금 옮길 것의 처음·끝 글자, 그리고 그 빈칸에 표시 (힌트와 수리 맡기기 시범이 짚는다)
      marks(os, w, key) {
        const it = next(os); if (!it) return null;
        const m = {};
        if (w.id === srcId(it) && key === srcKey(it)) { const i = srcAt(os, it); if (i >= 0) { m[i + it.want.length - 1] = 'src-next-e'; m[i] = 'src-next'; } } // 한 글자 낱말(붓)은 처음 표시가 이긴다
        if (w.id === 'note' && key === 'note') { const b = blankAt(os, it); if (b >= 0) { m[b] = 'dst-next'; m[b + BL.length - 1] = 'dst-next-e'; } }
        return m;
      },
      hint(os) {
        const it = next(os), n = os.wins.note; if (!it) return null;
        if (!n || n.min) return 'tb-note'; // 메모장이 닫히면 무엇을 옮겼는지도 알 수 없으니 먼저 연다
        const cut = it.how === 'cut', sw = os.wins[srcId(it)];
        const have = os.clip && os.clip.type === 'text' && norm(os.clip.text) === norm(it.want) && !(cut && hasLine(os, it.want));
        if (!have) {
          if (!sw || sw.min) return 'tb-browser';
          const picked = sw && sw.sel && sw.sel.key === srcKey(it) && norm(os.selText(sw)) === norm(it.want);
          return picked && os.top() === srcId(it) ? need(os, ['ctrl'], cut ? 'KeyX' : 'KeyC') : ['src-next', 'src-next-e'];
        }
        const b = blankAt(os, it);
        const onBlank = n.sel && n.sel.key === 'note' && range(n.sel)[0] === b && os.selText(n) === BL;
        return onBlank && os.top() === 'note' ? need(os, ['ctrl'], 'KeyV') : ['dst-next', 'dst-next-e'];
      },
      on(ev, a, os) {
        reopen(ev, a, os);
        const before = os.flags.dn || 0, now = doneN(os), cand = left(os);
        os.flags.dn = now;
        if (now > before && now < os.task.items.length) os.api.ok(null, 'plug');
        if (ev === 'copy' && a.clip.type === 'text') {
          const c = norm(a.clip.text);
          const exact = cand.find(x => norm(x.want) === c);
          if (exact) {
            if (exact.how === 'cut' && !a.cut) os.api.tip('복사(C)하면 원래 줄이 그대로 남아요. 옮기려면 잘라 내기 Ctrl + X!');
            else if (o.once && os.flags.copied && !os.flags.onceTold) { os.flags.onceTold = true; os.api.tip('또 복사하지 않아도 돼요! 복사한 글은 다른 걸 복사하기 전까지 남아 있어서, Ctrl + V 만 누르면 돼요.'); }
            os.flags.copied = true;
            return;
          }
          const part = cand.find(x => norm(x.want).includes(c));
          if (part) { os.api.tip(PART[part.code ? 'code' : part.how]); return; }
          const more = cand.find(x => c.includes(norm(x.want)));
          if (more) { os.api.tip(MORE[more.how === 'drag' ? 'drag' : 'word']); return; }
          return;
        }
        if (ev === 'paste') {
          if (now > before) return;
          // 방금 붙인 줄만 본다 (다른 칸의 지난 잘못을 탓하지 않게)
          const nt = os.wins.note, l = nt.text.slice(nt.text.lastIndexOf('\n', nt.caret.i - a.clip.text.length - 1) + 1).split('\n')[0];
          const x = cand.find(y => norm(l).startsWith(norm(y.pre)));
          if (x) {
            if (l.includes('_')) { os.api.tip('빈칸 ____ 이 그대로 남았어요. Ctrl + Z 로 되돌리고, 빈칸을 두 번 딸깍해 고른 뒤 붙여 넣어요.'); return; }
            const w = tight(x.want), L = tight(l), got = L.slice(tight(x.pre).length, L.length - tight(x.post).length);
            os.api.tip(got === w ? '자리는 맞아요! 그런데 원래 줄이 그대로 남아 있어요. Ctrl + Z 로 되돌리고, 옮길 줄을 Ctrl + X 로 잘라요.'
              : tight(a.clip.text) === w ? '복사한 글은 맞아요! 그런데 이 칸에 다른 글자가 더 있어요. Ctrl + Z 로 되돌리고, 빈칸 ____ 에 한 번만 붙여 넣어요.'
              : got.includes(w) ? `맞는 글인데 필요 없는 글자까지 붙었어요. Ctrl + Z 로 되돌리고 ‘${esc(x.want)}’만 골라 복사해요.`
              : got && w.includes(got) ? '글이 일부만 붙었어요. Ctrl + Z 로 되돌리고, 처음부터 끝까지 골라 다시 복사해요.'
              : `‘${x.label}’ 칸에 다른 글이 들어갔어요. Ctrl + Z 로 되돌려요.`);
            return;
          }
          os.api.tip('붙일 자리가 아니에요. Ctrl + Z 로 되돌리고, 빈칸 ____ 을 두 번 딸깍해 고른 뒤 붙여 넣어요.');
          return;
        }
        if (ev === 'select' && !os.flags.slowTold) {
          const w = os.wins[a.id], t = w && norm(os.selText(w)); if (!t) return;
          const x = cand.find(y => norm(y.want) === t && (y.how === 'word' || y.how === 'line'));
          if (x) { os.flags.slowTold = true; os.api.tip(x.how === 'word' ? '끌어도 되지만, 낱말 하나는 두 번 딸깍이 더 빨라요!' : '끌어도 되지만, 줄 통째로는 세 번 딸깍이 더 빨라요!'); }
        }
      }
    };
    return keyDrill(spec);
  }
  // 받는 글 칸 만들기: [이름표, …] → "이름표{1}\n이름표{2}…"
  const slots = (labels) => labels.map((l, i) => `${l}{${i + 1}}`).join('\n');
  const rcode = (n, set) => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('');

  // 1. 두 번 딸깍 = 낱말 하나
  D.clipWord = clipDrill({
    id: 'clip-1', title: '준비물 네 가지를 빈칸으로', sub: '낱말 위 <b>두 번 딸깍</b> → <b>Ctrl + C</b> → 빈칸 ____ <b>두 번 딸깍</b> → <b>Ctrl + V</b>',
    okMsg: '네 개 모두 쉼표 없이 깔끔하게!',
    make() {
      const P = pick([
        { head: '🏫 가정통신문', url: 'school.hana.kr/notice/31', title: '11월 체험학습 안내', top: '장소: 푸른숲 생태공원', end: '모이는 시각: 오전 8시 40분', name: '체험학습', all: ['도시락', '물병', '우비', '필기도구', '돗자리'] },
        { head: '🧪 과학실 안내', url: 'school.hana.kr/sci/7', title: '소금물 얼리기 실험', top: '장소: 2층 과학실', end: '실험 뒤 정리: 모둠별로', name: '실험', all: ['비커', '온도계', '소금', '스포이트', '보안경'] },
        { head: '🎨 미술 시간 안내', url: 'school.hana.kr/art/12', title: '가을 풍경 그리기', top: '장소: 미술실', end: '완성 작품은 복도에 걸어요', name: '미술', all: ['물감', '붓', '팔레트', '스케치북', '물통'] }
      ]);
      const its = shuffle(P.all).slice(0, 4);
      return {
        src: { title: P.head.slice(2), url: P.url, head: P.head, text: [P.title, P.top, '준비물: ' + its.join(', '), P.end].join('\n') },
        note: { file: P.name + ' 준비물.txt', text: `${P.name} 준비물 챙기기\n` + slots(['1. ', '2. ', '3. ', '4. ']) },
        items: its.map(w => ({ want: w, how: 'word' }))
      };
    }
  });

  // 2. 한 번 복사, 여러 번 붙이기
  D.clipOnce = clipDrill({
    id: 'clip-2', once: true, title: '모둠 이름을 네 군데에', sub: '모둠 이름을 <b>한 번만</b> 복사 → 빈칸마다 두 번 딸깍 → <b>Ctrl + V</b><br>복사한 글은 계속 남아 있어요',
    okMsg: '한 번 복사로 네 군데 모두!',
    make() {
      const name = pick(['반딧불이탐험대', '초록지구지킴이', '별빛과학수사대', '무지개발명단', '한빛꼬마기자단']);
      return {
        src: { title: '모둠 게시판', url: 'class.hana.kr/team/3', head: '📌 우리 모둠 소식', text: `우리 모둠 이름이 정해졌어요!\n모둠 이름: ${name}\n모둠원: 하람, 도윤, 서진, 윤아\n발표 날: 금요일 3교시` },
        note: { file: '모둠 과제.txt', text: '모둠 과제 준비\n' + slots(['표지 제목: ', '1쪽 머리글: ', '발표 첫 장: ', '마무리: 지금까지 ']).replace('{4}', '{4} 모둠이었습니다.') },
        items: [1, 2, 3, 4].map(() => ({ want: name, how: 'word' }))
      };
    }
  });

  // 3. 세 번 딸깍 = 한 줄(문장) 통째로
  D.clipLine = clipDrill({
    id: 'clip-3', title: '수칙 세 문장 옮기기', sub: '문장 위 <b>세 번 딸깍</b> → Ctrl + C → 빈칸 두 번 딸깍 → Ctrl + V',
    okMsg: '긴 문장도 세 번 딸깍으로 통째로!',
    make() {
      const P = pick([
        { 실험실: ['실험 중에는 보안경을 쓴다.', '약품은 손으로 만지지 않는다.', '끝나면 손을 비누로 씻는다.'], 운동장: ['공을 차기 전에 주변을 살핀다.', '철봉은 한 사람씩 탄다.', '더운 날에는 물을 자주 마신다.'] },
        { 도서관: ['읽은 책은 제자리에 꽂는다.', '작은 목소리로 말한다.', '빌린 책은 기한 안에 돌려준다.'], 급식실: ['줄을 서서 차례를 기다린다.', '먹을 만큼만 받는다.', '다 먹은 식판은 정리한다.'] }
      ]);
      const cats = shuffle(Object.keys(P)), want = pick(cats), mine = shuffle(P[want]);
      const text = [].concat(...cats.map(c => [c + '에서'].concat(c === want ? mine : shuffle(P[c])))).join('\n');
      return {
        src: { title: '생활 수칙', url: 'school.hana.kr/rules', head: '📋 생활 수칙', text },
        note: { file: want + ' 수칙.txt', text: `${want} 수칙 (세 문장 모두)\n` + slots(['1. ', '2. ', '3. ']) },
        items: mine.map(w => ({ want: w, how: 'line' }))
      };
    }
  });

  // 4. 잘라 내서 순서 맞추기 (Ctrl + X)
  D.clipCut = clipDrill({
    id: 'clip-4', toastR: true /* 알림이 왼쪽 아래 빈칸을 가리지 않게 */, title: '뒤죽박죽 순서 바로잡기', sub: '줄 위 <b>세 번 딸깍</b> → <b>Ctrl + X</b>(잘라 내기) → 번호 옆 빈칸 두 번 딸깍 → Ctrl + V',
    okMsg: '다시 치지 않고 순서만 쏙쏙!',
    make() {
      const P = pick([
        { name: '라면 끓이기', s: ['냄비에 물 550ml를 붓는다.', '물이 끓으면 면과 스프를 넣는다.', '4분 동안 더 끓인다.', '불을 끄고 그릇에 담는다.'] },
        { name: '손 씻기', s: ['손에 물을 묻힌다.', '비누 거품을 골고루 낸다.', '손가락 사이까지 30초 동안 문지른다.', '흐르는 물에 헹구고 닦는다.'] },
        { name: '씨앗 심기', s: ['화분에 흙을 담는다.', '씨앗을 심고 흙을 살짝 덮는다.', '물을 흠뻑 준다.', '햇빛이 드는 곳에 둔다.'] }
      ]);
      let mix; do { mix = shuffle(P.s); } while (mix.join() === P.s.join());
      return {
        note: { file: P.name + '.txt', text: `${P.name} (뒤죽박죽)\n${mix.join('\n')}\n▼ 바른 순서\n` + slots(['1. ', '2. ', '3. ', '4. ']), win: { x: 110, w: 620 } },
        items: P.s.map(w => ({ want: w, how: 'cut' }))
      };
    }
  });

  // 5. 코드·주소·번호는 줄 통째로
  D.clipCode = clipDrill({
    id: 'clip-5', title: '코드·주소·번호 옮기기', sub: '줄 위 <b>세 번 딸깍</b> → Ctrl + C → 빈칸 두 번 딸깍 → Ctrl + V<br>두 번 딸깍은 - . / 띄어쓰기에서 끊겨요',
    okMsg: '한 글자도 안 틀리고 옮겼어요!',
    make() {
      const S = 'ABCDEFGHJKLMNOPQRSTUVWXYZ0123456789';
      const code = [rcode(3, S), rcode(3, S), rcode(3, S)].join('-');
      const url = 'class.hana.kr/' + pick(['p', 'r', 'go']) + '/' + rcode(2, 'abcdefghjkmnpqrstuvwxyz') + rcode(3, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789');
      const meet = [rcode(3, '123456789'), rcode(4, '0123456789'), rcode(4, '0123456789')].join(' ');
      return {
        src: { title: '온라인 수업', url: 'class.hana.kr/today', head: '💻 오늘의 온라인 수업', text: `참여 코드\n${code}\n자료 주소\n${url}\n화상 회의 번호\n${meet}` },
        note: { file: '수업 참여 메모.txt', text: '수업 참여 메모\n' + slots(['참여 코드: ', '자료 주소: ', '회의 번호: ']) },
        items: [code, url, meet].map(w => ({ want: w, how: 'line', code: true }))
      };
    }
  });

  // 6. 알맞은 고르기 골라 쓰기: 낱말·줄·일부
  D.clipForm = clipDrill({
    id: 'clip-6', list: true, title: '안내문 보고 신청서 채우기', sub: '낱말 하나 <b>두 번 딸깍</b> · 줄 전체 <b>세 번 딸깍</b> · 줄의 일부 <b>끌기</b>',
    okMsg: '방법을 골라 가며 신청서 완성!',
    make() {
      const P = pick([
        { head: '🔭 하늘별 과학 캠프', place: '하늘별천문대', date: '12월 6일 토요일', when: '(오전 10시 출발)', bring: '따뜻한 겉옷과 개인 물병', where: '과학실', who: '김별 선생님' },
        { head: '🧑‍🔧 진로 체험의 날', place: '미래직업체험관', date: '11월 28일 금요일', when: '(오후 1시 출발)', bring: '학생증과 필기도구', where: '교무실', who: '한빛 선생님' },
        { head: '📚 가을 독서 캠프', place: '별빛도서관', date: '10월 18일 토요일', when: '(오전 9시 시작)', bring: '읽고 싶은 책 한 권', where: '도서실', who: '이솔 선생님' }
      ]);
      return {
        src: { title: '행사 안내', url: 'school.hana.kr/event', head: P.head, text: `장소: ${P.place}\n날짜: ${P.date} ${P.when}\n준비물\n${P.bring}\n문의: ${P.where} ${P.who}` },
        note: { file: '신청서.txt', text: '참가 신청서\n' + slots(['장소: ', '날짜: ', '준비물: ', '문의할 분: ']) },
        items: [{ want: P.place, how: 'word', label: '장소' }, { want: P.date, how: 'drag', label: '날짜' }, { want: P.bring, how: 'line', label: '준비물' }, { want: P.who, how: 'drag', label: '문의할 분' }]
      };
    }
  });

  // 7. 시간 도전: 여섯 칸 (낱말 셋, 문장 둘, 코드 하나)
  D.clipRace = clipDrill({
    id: 'clip-7', timed: true, title: '여섯 칸 빨리 채우기', sub: '낱말은 <b>두 번</b>, 문장·코드는 <b>세 번</b> 딸깍. 다시 하면 글이 바뀌어요',
    okMsg: '여섯 칸 끝!',
    make() {
      const words = shuffle(['무지개', '고슴도치', '해바라기', '징검다리', '소나기', '도토리', '반딧불이', '두더지', '바람개비', '민들레', '다람쥐', '눈사람', '조약돌', '달팽이', '부엉이']).slice(0, 3);
      const sents = shuffle(['바람이 불면 나뭇잎이 춤을 춘다.', '개미는 겨울을 위해 먹이를 모은다.', '달은 스스로 빛을 내지 못한다.', '물은 0도에서 얼기 시작한다.', '지구는 하루에 한 바퀴 돈다.', '꿀벌은 춤으로 길을 알려 준다.', '고래는 물고기가 아니라 포유류다.', '봄이 오면 개구리가 잠에서 깬다.'])
        .filter(s => !words.some(w => s.includes(w))).slice(0, 2);
      const code = rcode(3, 'ABCDEFGHJKMNPQRSTUVWXYZ') + '-' + rcode(3, '23456789ABCDEFGHJK');
      return {
        src: { title: '받아쓰기', url: 'class.hana.kr/dict/5', head: '✏️ 오늘의 받아쓰기', text: `오늘의 낱말\n① ${words[0]}   ② ${words[1]}   ③ ${words[2]}\n오늘의 문장\n${sents[0]}\n${sents[1]}\n비밀 코드\n${code}` },
        note: { file: '받아쓰기 정리.txt', text: '받아쓰기 정리\n' + slots(['낱말 ①: ', '낱말 ②: ', '낱말 ③: ', '문장 1: ', '문장 2: ', '비밀 코드: ']) },
        items: words.map(w => ({ want: w, how: 'word' })).concat(sents.map(s => ({ want: s, how: 'line' })), [{ want: code, how: 'line', code: true }])
      };
    }
  });

})();
