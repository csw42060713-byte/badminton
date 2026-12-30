/* ============================================================
 * ui.js — 화면 공통 조각 (토스트, 바텀시트, 아이콘, 목록 그리기)
 * 프레임워크 없이 필요한 만큼만 직접 만집니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util;

  var hasDom = typeof document !== 'undefined';

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  var ICONS = {
    log: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/>',
    match: '<circle cx="9" cy="7" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="8" r="2.4"/><path d="M16 14c3 0 5 2.2 5 5"/>',
    community: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6.5A8 8 0 0 1 11 4h2a8 8 0 0 1 8 8z"/>',
    coach: '<path d="M13 4a4 4 0 0 1 4 4v1h2a2 2 0 0 1 0 4h-1.2A6 6 0 0 1 6 13V7a3 3 0 0 1 3-3h4z"/><path d="M10 17v3"/>',
    my: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 3.2C19.5 15.4 12 20 12 20z"/>',
    arrow: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
    fire: '<path d="M12 3s4.5 4 4.5 8a4.5 4.5 0 0 1-9 0c0-1.6.7-3 1.5-4 .3 1.2 1 2 2 2 1.4 0 1-3 1-6z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    send: '<path d="M4 12l16-8-6 16-3-6z"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-3.6-3.6"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    tune: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.4"/><circle cx="8" cy="16" r="2.4"/>',
    camera: '<path d="M4 9h3l1.4-2h7.2L18 9h2v10H4z"/><circle cx="12" cy="13.5" r="3.2"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.6a2 2 0 0 0 0-4h-.8a1.8 1.8 0 0 1 0-3.6H17a4 4 0 0 0 4-4c0-3.4-4-6.4-9-6.4z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.6" r="1"/>',
    trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/><path d="M11 11v6M13 11v6"/>',
    pin: '<path d="M12 21s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/>',
    target: '<circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="12" r="7"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2"/>',
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/>',
    shield: '<path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bolt: '<path d="M13 3L6 13h4.5L10 21l7-10h-4.5z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.4c2.1.7 3.5 2.6 3.5 5.6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.1"/><path d="M20 4v7h-7"/>',
    bell: '<path d="M18 15V10a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 21h4"/>',
    mail: '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
    /* 게스트비 동전 — 동글게 안에 ₩ (bm-v1.40.1) */
    coin: '<circle cx="12" cy="12" r="8.2"/><path d="M9 9l1.4 6 1.6-3.4L13.6 15 15 9"/><path d="M9.8 12.2h4.4"/>',
    /* 화면 돌리기 — 점수판 가로 보기 (bm-v1.48.0) */
    rotate: '<rect x="9" y="2.6" width="6" height="11" rx="1.6"/><path d="M3.4 15.2a9 9 0 0 0 3.4 3.6"/><path d="M3 12.6v3.4h3.4"/><path d="M20.6 8.8a9 9 0 0 0-3.4-3.6"/><path d="M21 11.4V8h-3.4"/>',
    /* 신고 · 차단 (bm-v1.55.0) — 더 보기 점 3개 · 깃발 · 금지 표지 */
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    flag: '<path d="M6 21V4"/><path d="M6 4h9l-1.4 3.2L15 10.5H6z"/>',
    block: '<circle cx="12" cy="12" r="8"/><path d="M6.6 6.6l10.8 10.8"/>',
    /* 자물쇠 — 체험 모드에서 잠긴 단추 (2026-12-11 12:00 점검) */
    lock: '<path d="M5 10.5h14a1.8 1.8 0 0 1 1.8 1.8v6a1.8 1.8 0 0 1-1.8 1.8H5a1.8 1.8 0 0 1-1.8-1.8v-6A1.8 1.8 0 0 1 5 10.5z"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7"/>'
  };

  function icon(name, cls) {
    var body = ICONS[name] || ICONS.spark;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function haptic(ms) { U.haptic(ms); }

  /* ---------- 겹쳐 열린 화면(시트·채팅)과 뒤로 가기 ----------
   * 시트를 열면 기록을 하나 잡아 두고, 뒤로 가기를 누르면 앱을 나가지 않고
   * 시트만 닫습니다. 시트를 닫자마자 채팅 같은 다른 겹침 화면이 열리면
   * 기록을 새로 쌓지 않고 그 기록을 그대로 이어 씁니다(뒤로 가기 한 번에 닫힘). */
  var overlayDepth = 0;
  var pendingPop = null;
  var suppressPopAt = 0;
  var lastSheetBackAt = 0;

  function isOverlayState(s) { return !!(s && s.bmOverlay); }

  function overlayOpen() {
    if (!hasDom) return;
    var held = isOverlayState(typeof history !== 'undefined' ? history.state : null);
    if (overlayDepth === 0) {
      if (pendingPop) {
        clearTimeout(pendingPop);
        pendingPop = null;
        if (!held) { try { history.replaceState({ bmOverlay: 1 }, ''); } catch (e) { /* 무시 */ } }
      } else if (!held) {
        try { history.pushState({ bmOverlay: 1 }, ''); } catch (e) { return; }
      }
    } else if (!held) {
      /* 깊이는 남았는데 기록이 없어진 경우(다른 화면이 먼저 기록을 지웠을 때) 새로 잡아 둡니다 */
      try { history.pushState({ bmOverlay: 1 }, ''); } catch (e) { /* 무시 */ }
    }
    overlayDepth++;
  }

  function overlayClose() {
    if (overlayDepth <= 0) return;
    overlayDepth--;
    if (overlayDepth === 0 && isOverlayState(typeof history !== 'undefined' ? history.state : null)) {
      if (pendingPop) return;
      pendingPop = setTimeout(function () {
        pendingPop = null;
        suppressPopAt = Date.now();
        try { history.back(); } catch (e) { /* 무시 */ }
      }, 0);
    }
  }

  function overlayReset() {
    overlayDepth = 0;
    if (pendingPop) { clearTimeout(pendingPop); pendingPop = null; }
  }

  function backClosedSheet() { return Date.now() - lastSheetBackAt < 500; }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  /* bm-v1.174.0 — Day 23(삭제·초기화 확인 & 되돌리기): 토스트에 한 개짜리 단추를 달 수 있게 넓혔습니다.
   *  · toast('세트를 초기화했어요', 'info', { action: { label: '되돌리기', onAct: fn }, ms: 5200 })
   *  · 단추를 누르거나 시간이 지나면 토스트는 사라지고, 같은 일을 두 번 되돌리지 못합니다.
   *  · bm-v1.229.0 — Day 37(비간섭 토스트 · pointer-events): 토스트 상자·글자 칸은 늘
   *    pointer-events: none 이라 안내 영역 클릭은 아래 버튼으로 그대로 통과하고, [되돌리기]
   *    단추(.toast__act) 하나만 pointer-events: auto 로 눌립니다. 하단 고정 막대(일지 저장 바·
   *    시트 저장 바·전체 점수판 도구 줄·채팅 입력줄)와 같은 높이면 toastLift 로 그 막대 위로 띄웁니다. */
  var TOAST_BARS = '.submit-wrap.savebar, .sheet.is-on .sc__savebar, .sheet.is-on .deco__savebar, ' +
    '.sbfull.is-on .sb__tools, .sbfull.is-on .sb__foot, .dm__composer, .chat__input';
  /* bm-v1.229.0 — Day 37: 토스트가 하단 주요 버튼 막대를 덮지 않게 그 위로 올립니다.
   *  · 기본 위치(CSS bottom: nav-h + safe + 28px)로 재고, 토스트와 가로로 겹치는 막대가
   *    화면 아래쪽 절반에 떠 있으면 그 막대 윗변 + 10px 위로 bottom 을 옮깁니다.
   *  · 막대가 없거나(숨김·화면 밖) 이미 아래에 있으면 아무것도 하지 않습니다(인라인 style 제거). */
  function toastLift(node) {
    node.style.bottom = '';
    if (!hasDom || !window.innerHeight || !window.getComputedStyle) return;
    var vh = window.innerHeight;
    var base = parseFloat(window.getComputedStyle(node).bottom) || 0;
    var box = node.getBoundingClientRect();
    if (!box.width || !box.height) return;
    var need = base;
    /* 전체 점수판·시트·대화 같은 오버레이가 열려 있으면 그 안에서만 막대를 찾습니다
     * (뒤에 깔린 일지 저장 바처럼 눌러지지 않는 막대로 토스트를 불필요하게 올리지 않게). */
    var scope = document.querySelector('.sbfull.is-on') || document.querySelector('.sheet.is-on') ||
      document.querySelector('.chat.is-on') || document.querySelector('.dm:not([hidden])') || document;
    var bars = scope.querySelectorAll(TOAST_BARS);
    for (var i = 0; i < bars.length; i++) {
      var r = bars[i].getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;               /* 숨은 막대 */
      if (r.top >= vh || r.bottom <= 0) continue;               /* 화면 밖 */
      if (r.right <= box.left || r.left >= box.right) continue; /* 가로로 안 겹침 */
      if (r.top < vh * 0.5) continue;                           /* 화면 위쪽 절반까지 차지한 영역은 막대로 보지 않음 */
      if (r.top >= vh - base) continue;                         /* 이미 토스트 아래에 있음 */
      var up = vh - r.top + 10;
      if (up > need) need = up;
    }
    if (need > base) node.style.bottom = Math.round(need) + 'px';
  }
  function toast(msg, kind, opts) {
    if (!hasDom) return;
    if (kind && typeof kind === 'object') { opts = kind; kind = ''; }
    opts = opts || {};
    var act = opts.action && opts.action.label ? opts.action : null;
    var node = $('#toast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'toast';
      node.className = 'toast';
      node.setAttribute('role', 'status');
      document.body.appendChild(node);
    }
    while (node.firstChild) node.removeChild(node.firstChild);
    var msgEl = document.createElement('span');
    msgEl.className = 'toast__msg';
    msgEl.textContent = msg;
    node.appendChild(msgEl);
    if (act) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast__act';
      btn.setAttribute('data-toast-act', '1');
      btn.textContent = act.label;
      btn.addEventListener('click', function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (ev && ev.stopPropagation) ev.stopPropagation();
        toastClear();
        if (typeof act.onAct === 'function') { try { act.onAct(); } catch (e) { /* 무시 */ } }
      });
      node.appendChild(btn);
    }
    node.dataset.kind = kind || 'info';
    /* bm-v1.235.0 preview(2026-12-28 점심) — 화면(코트 점수판 등)이 붙인 토스트만 골라 지우도록 태그 */
    if (opts.tag) node.setAttribute('data-toast-tag', String(opts.tag));
    else node.removeAttribute('data-toast-tag');
    node.classList.toggle('has-act', !!act);
    node.classList.add('is-on');
    toastLift(node);
    if (toastTimer) clearTimeout(toastTimer);
    var ms = opts.ms || (act ? 5200 : kind === 'error' ? 3600 : 2400);
    toastTimer = setTimeout(function () { node.classList.remove('is-on'); }, ms);
  }

  /* 지금 떠 있는 토스트를 곧바로 지움 — 화면이 바뀌어 더는 맞지 않는 안내를 치울 때 씁니다.
   * (bm-v1.163.0 — 코치 피드백 요청 안내가 메시지를 보낸 뒤에도 남아 있던 자리를 보내는 순간 비웁니다) */
  function toastClear() {
    if (!hasDom) return;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    var node = $('#toast');
    if (node) {
      node.classList.remove('is-on'); node.classList.remove('has-act'); node.style.bottom = '';
      /* 2026-12-26 점심 점검 ③ — 숨긴 토스트 안에 옛 안내 문구가 role=status 영역에 그대로 남지 않게 비웁니다 */
      while (node.firstChild) node.removeChild(node.firstChild);
      node.removeAttribute('data-kind');
      node.removeAttribute('data-toast-tag');
    }
  }

  /* 태그가 붙은 토스트만 골라서 지움 — 2026-12-28 점심 점검 ②
   *  · 코트 점수판을 닫을 때 그 화면의 '세트를 초기화했어요 · 되돌리기' 토스트만 정리하고,
   *    다른 화면에서 띄운 안내는 건드리지 않습니다. */
  function toastClearTag(tag) {
    if (!hasDom || tag == null) return;
    var node = $('#toast');
    if (node && node.classList.contains('is-on') && node.getAttribute('data-toast-tag') === String(tag)) toastClear();
  }

  /* ---------- 바텀시트 ---------- */
  /* 시트가 닫힐 때(닫기·배경·뒤로 가기·다른 시트로 교체) 함께 정리할 일을 등록합니다.
   * 1초 카운트다운처럼 시트가 사라진 뒤에도 도는 타이머를 여기서 끕니다. */
  var sheetCleanups = [];

  /* bm-v1.208.0 — Day 32(모달 열기·닫기 Overlay & Back Guard):
   *  시트를 처음 열기 전의 뒤 화면 스크롤 위치를 저장했다가, 닫기(✕)·바깥 클릭·Esc·뒤로 가기
   *  어느 경로로 닫혀도 closeSheetDom 한 곳에서 그 위치를 그대로 되돌립니다.
   *  시트가 열린 채 다른 시트로 교체(openSheet 재호출)될 때는 이미 저장해 둔 원래 위치를
   *  덮어쓰지 않습니다(sheetScroll 이 남아 있으면 saveSheetScroll 는 아무것도 하지 않음). */
  var sheetScroll = null;   /* { y: number, el: Element|null } — 시트가 닫혀 있을 때는 null */

  function saveSheetScroll() {
    if (sheetScroll) return;
    var se = document.scrollingElement || document.documentElement || document.body || null;
    var y = (typeof window !== 'undefined' && typeof window.scrollY === 'number')
      ? window.scrollY : (se && typeof se.scrollTop === 'number' ? se.scrollTop : 0);
    sheetScroll = { y: y, el: se };
  }

  function restoreSheetScroll() {
    if (!sheetScroll) return;
    var y = sheetScroll.y, se = sheetScroll.el;
    sheetScroll = null;
    try {
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, y);
      if (se && typeof se.scrollTop === 'number' && Math.abs(se.scrollTop - y) > 1) se.scrollTop = y;
    } catch (e) { /* 스크롤이 없는 환경 */ }
  }

  function onSheetClose(fn) {
    if (typeof fn !== 'function') return function () {};
    sheetCleanups.push(fn);
    return function () {
      var i = sheetCleanups.indexOf(fn);
      if (i >= 0) sheetCleanups.splice(i, 1);
    };
  }

  function runSheetCleanups() {
    if (!sheetCleanups.length) return;
    var list = sheetCleanups;
    sheetCleanups = [];
    list.forEach(function (fn) { try { fn(); } catch (e) { /* 무시 */ } });
  }

  function closeSheetDom() {
    if (!hasDom) return;
    var root = $('#sheet');
    if (root) {
      root.classList.remove('is-on');
      document.body.classList.remove('no-scroll');
      setTimeout(function () { if (root && root.parentNode) root.parentNode.removeChild(root); }, 220);
    }
    /* bm-v1.208.0 — no-scroll 을 푼 뒤 원래 보던 위치로 되돌립니다(뒤로 가기 popstate 도 여기를 지납니다) */
    restoreSheetScroll();
  }

  function closeSheet() {
    if (!hasDom) return;
    runSheetCleanups();
    closeSheetDom();
    overlayClose();
  }

  function removeSheetNow() {
    if (!hasDom) return;
    Array.prototype.slice.call(document.querySelectorAll('#sheet')).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
  }

  function openSheet(opts) {
    if (!hasDom) return null;
    /* bm-v1.208.0 — 앞서 열린 시트가 있으면 교체입니다: 저장해 둔 원래 스크롤 위치와
     *  겹침 기록(depth·bmOverlay)을 그대로 이어 쓰고 새로 쌓지 않습니다. */
    var replacing = !!sheetScroll;
    saveSheetScroll();
    /* 앞서 열려 있던 시트의 타이머 정리 → 기록은 건드리지 않고 화면만 교체합니다 */
    runSheetCleanups();
    removeSheetNow();
    var wrap = document.createElement('div');
    wrap.id = 'sheet';
    wrap.className = 'sheet';
    wrap.innerHTML =
      '<div class="sheet__backdrop" data-close="1"></div>' +
      '<div class="sheet__panel" role="dialog" aria-modal="true">' +
      '<div class="sheet__grab"></div>' +
      '<div class="sheet__head"><h2>' + U.esc(opts.title || '') + '</h2>' +
      '<button class="iconbtn" data-close="1" aria-label="닫기">' + icon('close') + '</button></div>' +
      '<div class="sheet__body">' + (opts.body || '') + '</div></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('no-scroll');
    if (!replacing) overlayOpen();
    requestAnimationFrame(function () { wrap.classList.add('is-on'); });
    wrap.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) closeSheet();
    });
    if (typeof opts.onMount === 'function') opts.onMount(wrap);
    return wrap;
  }

  function confirmSheet(message, okLabel) {
    return new Promise(function (resolve) {
      var wrap = openSheet({
        title: '확인',
        body: '<p class="sheet__text">' + U.esc(message) + '</p>' +
          '<div class="row gap8 mt16"><button class="btn btn--ghost grow" data-act="no">취소</button>' +
          '<button class="btn grow" data-act="yes">' + U.esc(okLabel || '확인') + '</button></div>'
      });
      if (!wrap) return resolve(false);
      wrap.addEventListener('click', function (ev) {
        var act = ev.target.closest('[data-act]');
        if (!act) return;
        closeSheet();
        resolve(act.getAttribute('data-act') === 'yes');
      });
    });
  }

  /* ---------- 목록 다시 그리기 ---------- */
  function paint(el, html) {
    if (!el) return;
    el.innerHTML = html;
  }

  /* ---------- 폼 도우미 ---------- */
  function chips(name, options, selected, opts) {
    opts = opts || {};
    var set = {};
    (selected || []).forEach(function (v) { set[v] = 1; });
    return '<div class="chips' + (opts.scroll ? ' chips--scroll' : '') + '" data-chipgroup="' + U.esc(name) + '"' + (opts.multi === false ? ' data-single="1"' : '') + '>' +
      options.map(function (o) {
        var value = typeof o === 'string' ? o : o.value;
        var label = typeof o === 'string' ? o : o.label;
        return '<button type="button" class="chip' + (set[value] ? ' is-on' : '') + '" data-chip="' + U.esc(value) + '"' +
          ' aria-pressed="' + (set[value] ? 'true' : 'false') + '">' + U.esc(label) + '</button>';
      }).join('') + '</div>';
  }

  function readChips(groupEl) {
    if (!groupEl) return [];
    return $$('.chip.is-on', groupEl).map(function (c) { return c.getAttribute('data-chip'); });
  }

  function toggleChip(chipEl) {
    var group = chipEl.parentNode;
    var single = group.getAttribute('data-single') === '1';
    if (single) {
      $$('.chip', group).forEach(function (c) {
        c.classList.remove('is-on');
        c.setAttribute('aria-pressed', 'false');
      });
    }
    var on = !chipEl.classList.contains('is-on');
    chipEl.classList.toggle('is-on', on);
    chipEl.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  /* ---------- 아바타 (프로필 사진 · 프레임 · 배경 · 배지) ----------
   * UI.avatar('🏸', 40) 처럼 이모지만 넘기던 예전 호출도 그대로 동작하고,
   * 프로필/매칭프로필 객체를 넘기면 꾸민 모습으로 그립니다. */
  function avatar(input, size, opts) {
    opts = opts || {};
    var D = BM.domain;
    var spec;
    if (typeof input === 'string' || input == null) {
      spec = D ? D.normalizeAvatar({ avatar: input || '🏸' }) : { emoji: input || '🏸', frame: 'basic', bg: 'plain', badge: '' };
    } else {
      spec = D ? D.avatarOf(input) : { emoji: '🏸', frame: 'basic', bg: 'plain', badge: '' };
    }
    var px = Math.max(18, Math.round(size || 40));
    var inner = spec.photo
      ? '<img class="avx__img" src="' + U.esc(spec.photo) + '" alt="" loading="lazy">'
      : '<span class="avx__emoji">' + U.esc(spec.emoji) + '</span>';
    var badge = spec.badge && opts.badge !== false
      ? '<i class="avx__badge" aria-hidden="true">' + U.esc(spec.badge) + '</i>'
      : '';
    return '<span class="avx avx--' + U.esc(spec.frame) + ' avx--bg-' + U.esc(spec.bg) +
      '" data-frame="' + U.esc(spec.frame) + '" data-bg="' + U.esc(spec.bg) +
      '" style="--av:' + px + 'px">' +
      '<span class="avx__inner">' + inner + '</span>' + badge + '</span>';
  }

  /* 활동 상태 배지 — '활동 중'이면 초록 점이 살아 있습니다 */
  function presence(p, opts) {
    p = p || { state: 'none', label: ((BM.labels || {}).status || {}).activityNone || '활동 정보 없음' };
    var cls = 'presence presence--' + U.esc(p.state || 'none');
    if (opts && opts.cls) cls += ' ' + opts.cls;
    var dot = (opts && opts.noDot) ? '' : '<i class="presence__dot" aria-hidden="true"></i>';
    return '<span class="' + cls + '" title="' + U.esc(p.at || '') + '">' + dot + U.esc(p.label || ((BM.labels || {}).status || {}).activityNone || '활동 정보 없음') + '</span>';
  }

  /* 빈 화면 — 글자만 두지 않고 배드민턴 선화 한 장을 먼저 보여 줍니다.
   * 그림이 준비된 kind(log·search·community·coach·send·spark)는 art.js의 SVG를,
   * 그 밖의 kind는 예전처럼 24px 아이콘을 씁니다(부르는 쪽은 그대로). */
  function emptyState(iconName, title, sub, actionHtml) {
    var art = (BM.art && BM.art.empty) ? BM.art.empty(iconName) : '';
    return '<div class="empty' + (art ? ' empty--art' : '') + '">' + (art || icon(iconName || 'spark')) +
      '<p class="empty__t">' + U.esc(title) + '</p>' +
      (sub ? '<p class="empty__s">' + U.esc(sub) + '</p>' : '') +
      (actionHtml || '') + '</div>';
  }

  function stars(n, max) {
    max = max || 5;
    var out = '';
    for (var i = 1; i <= max; i++) out += '<span class="' + (i <= n ? 'star is-on' : 'star') + '">★</span>';
    return out;
  }

  /* 화면에 보여 줄 사람 정보 — 매칭 카드가 있으면 그걸, 없으면 프로필 행을 씁니다 */
  function person(state, key) {
    var D = BM.domain;
    var list = (state && state.data && state.data.matchProfiles) || [];
    var mp = list.filter(function (m) { return m.userKey === key; })[0];
    if (mp) return mp;
    var idx = (state && state.data && state.data.idx) || (D ? D.index([]) : { byType: {} });
    var p = D ? D.profileOf(idx, key) : {};
    return {
      nick: p.nick || '회원', level: p.level || '', discipline: p.discipline || '',
      bio: p.bio || '', theme: p.theme || null
    };
  }

  BM.ui = {
    $: $, $$: $$, icon: icon, toast: toast, toastClear: toastClear, toastClearTag: toastClearTag, haptic: haptic,
    openSheet: openSheet, closeSheet: closeSheet, confirm: confirmSheet,
    onSheetClose: onSheetClose,
    paint: paint, chips: chips, readChips: readChips, toggleChip: toggleChip,
    avatar: avatar, presence: presence, emptyState: emptyState, stars: stars, person: person, hasDom: hasDom,
    overlay: {
      open: overlayOpen, close: overlayClose, reset: overlayReset,
      depth: function () { return overlayDepth; },
      isState: isOverlayState
    },
    backClosedSheet: backClosedSheet
  };

  /* 뒤로 가기: 시트가 열려 있으면 시트만 닫습니다(앱을 나가지 않음) */
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('popstate', function () {
      if (Date.now() - suppressPopAt < 500) return;   /* 우리가 부른 back */
      if (!hasDom || !document.getElementById('sheet')) return;
      lastSheetBackAt = Date.now();
      overlayDepth = Math.max(0, overlayDepth - 1);
      runSheetCleanups();
      closeSheetDom();
    });
  }

  /* bm-v1.208.0 — Day 32: PC Esc 키도 ✕·바깥 클릭·뒤로 가기와 같은 closeSheet 경로로 묶습니다.
   *  · 시트가 열려 있지 않거나, 입력칸·글쓰기(contenteditable)에 커서가 있거나, 한글 조합 중이면 무시합니다.
   *  · ev.preventDefault() 로 app.js 의 다른 Esc 동작(대화방·채팅 서랍)은 건드리지 않습니다. */
  function isTypingEl(el) {
    if (!el) return false;
    var tag = String(el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
      var tp = String(el.type || 'text').toLowerCase();
      return tp !== 'button' && tp !== 'submit' && tp !== 'reset' && tp !== 'checkbox' && tp !== 'radio';
    }
    return !!(el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true'));
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', function (ev) {
      if (!ev || (ev.key !== 'Escape' && ev.key !== 'Esc')) return;
      if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (!hasDom) return;
      var sheet = document.getElementById('sheet');
      if (!sheet || !sheet.classList.contains('is-on')) return;
      if (isTypingEl(document.activeElement)) return;
      ev.preventDefault();
      closeSheet();
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
