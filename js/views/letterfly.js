/* ============================================================
 * views/letterfly.js — 앱에 들어오면 새 1:1 매칭 요청이 편지지로 날아옵니다 (bm-v1.121.0)
 *
 *  · 트리거: 로그인한 사람이 앱에 들어와 데이터가 다 실린 뒤 **한 번**,
 *    나에게 온 '대기' 요청 중 **이 기기에서 아직 띄우지 않은** 것이 있으면
 *    가장 최근 1건을 봉투 → 편지지 연출로 보여 줍니다.
 *  · 기억: 띄운 요청 id 는 기기 저장소(bm_letter_seen_v1)에 적어 두어
 *    앱을 다시 켜도 같은 편지가 또 날아오지 않습니다.
 *    (닫아도 매칭 > 받은 요청 탭에는 그대로 남아 언제든 다시 볼 수 있어요.)
 *  · 새 요청이 여러 건이면 1건만 띄우고 '외 N건의 새 요청이 더 있어요'를 함께 적습니다.
 *  · 수락/거절은 매칭 화면의 같은 함수(BM.views.matching.acceptRequest)를 그대로 써서
 *    하트 차감·방 생성·실DB 저장 규칙이 목록과 100% 같습니다.
 *
 *  편지지 내용은 매칭 화면과 같은 사람 정보·문구를 씁니다(닉네임·한마디는 모두 U.esc).
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain, UI = BM.ui;

  var SEEN_KEY = 'bm_letter_seen_v1';   /* 이 기기에서 띄운 요청 id 목록 */
  var SEEN_MAX = 80;                    /* 저장소가 무한정 커지지 않게 최근 80개만 */
  var OVERLAY_ID = 'letterfly';
  var RETRY_MAX = 6;
  var RETRY_MS = 1500;

  var shownThisRun = false;   /* 앱을 한 번 켤 때 한 번만 */
  var retries = 0;
  var node = null;            /* 지금 떠 있는 편지지 DOM */
  var openReqId = '';         /* 지금 편지지에 띄운 요청 id */

  /* ---------- 기기 기억 ---------- */
  function seenList() {
    var v = U.readJSON(SEEN_KEY, []);
    if (!v || !v.length) return [];
    var out = [];
    for (var i = 0; i < v.length; i++) {
      var id = String(v[i] == null ? '' : v[i]);
      if (id) out.push(id);
    }
    return out;
  }

  function seenMap() {
    var map = {};
    seenList().forEach(function (id) { map[id] = 1; });
    return map;
  }

  /* 띄운 요청들을 기억합니다 — 같은 요청이 다음에 또 날아오지 않게 */
  function rememberSeen(ids) {
    var list = seenList();
    var map = {};
    list.forEach(function (id) { map[id] = 1; });
    (ids || []).forEach(function (raw) {
      var id = String(raw == null ? '' : raw);
      if (id && !map[id]) { map[id] = 1; list.push(id); }
    });
    if (list.length > SEEN_MAX) list = list.slice(list.length - SEEN_MAX);
    U.writeJSON(SEEN_KEY, list);
    return list;
  }

  /* ---------- 새 요청 골라내기 ---------- */
  function meKeyOf(state) { return (state && state.me && state.me.key) || ''; }

  /* 나에게 와서 아직 답하지 않은('대기') 요청 — 최근 것부터 */
  function pendingIncoming(state) {
    var me = meKeyOf(state);
    if (!me) return [];
    var list = ((state && state.data && state.data.requests) || []).filter(function (r) {
      return String(r.target || '') === String(me) && (r.status || '대기') === '대기';
    });
    return U.sortBy(list, function (r) { return r.createdAt || ''; }, true);
  }

  /* 아직 이 기기에서 띄우지 않은 요청만 */
  function freshIncoming(state, seen) {
    var map = seen || seenMap();
    return pendingIncoming(state).filter(function (r) { return !map[String(r.id)]; });
  }

  /* 이번에 띄울 편지 한 장 — { latest, count, extra, ids } */
  function pick(state, seen) {
    var list = freshIncoming(state, seen);
    return {
      latest: list[0] || null,
      count: list.length,
      extra: Math.max(0, list.length - 1),
      ids: list.map(function (r) { return String(r.id); })
    };
  }

  /* ---------- 편지지 내용 ---------- */
  function personOf(state, key) {
    if (BM.views && BM.views.matching && BM.views.matching.personOf) {
      return BM.views.matching.personOf(state, key) || {};
    }
    var d = (BM.domain && BM.domain.profileOf && state.data && state.data.idx)
      ? (BM.domain.profileOf(state.data.idx, key) || {}) : {};
    return { userKey: key, nick: d.nick || '회원', level: d.level || '', discipline: d.discipline || '',
      region: '', club: '', availability: '', gender: '비공개', bio: d.bio || '', theme: d.theme || null };
  }

  function myMatchProfile(state) {
    var me = meKeyOf(state);
    return ((state && state.data && state.data.matchProfiles) || []).filter(function (m) {
      return m.userKey === me;
    })[0] || state.me || {};
  }

  /* 궁합 점수 — 매칭 목록 카드와 같은 계산·같은 내 값(matching.myProfile)을 씁니다.
   *  bm-v1.198.0 — 2026-12-17 점검: 편지지는 계정 프로필로, 목록은 빈 매칭 카드로 계산해
   *  같은 사람이 51과 35로 갈렸습니다. 이제 한 함수만 봅니다. */
  function fitScore(state, p) {
    var mine = (BM.views && BM.views.matching && BM.views.matching.myProfile)
      ? BM.views.matching.myProfile(state)
      : myMatchProfile(state);
    return D.matchScore(mine, p, mine).score;
  }

  /* 함께 치기 좋은 때 — 시간대·체육관이 겹칠 때만 한 줄 */
  function overlapText(state, otherKey) {
    try {
      var ov = D.matchOverlap(state.data.idx, meKeyOf(state), otherKey, state.me || {});
      return (ov && ov.text) || '';
    } catch (e) { return ''; }
  }

  function levelPill(p) {
    if (BM.views && BM.views.matching && BM.views.matching.gradePill) return BM.views.matching.gradePill(p);
    return '<span class="pill pill--grade">' + U.esc(p.level || '급수 미입력') + '</span>';
  }

  function genderPill(p) {
    if (BM.views && BM.views.matching && BM.views.matching.genderPill) return BM.views.matching.genderPill(p);
    var g = (BM.domain && BM.domain.normalizeGender) ? BM.domain.normalizeGender(p.gender) : (p.gender || '');
    return (g && g !== '비공개') ? '<span class="pill pill--soft">' + U.esc(g) + '</span>' : '';
  }

  function metaLine(p) {
    var parts = [];
    if (p && p.region) parts.push(U.esc(p.region));
    if (p && p.club) parts.push(U.esc(p.club));
    return parts.join(' · ');
  }

  /* 밀랍 인장에 찍힌 하트 — 1:1 매칭의 '하트 2개'와 같은 결이라
   *  작은 크기(20~24px)에서도 한눈에 읽힙니다(셔틀콕 선화는 이 크기에서 뭉갰습니다). */
  var WAX_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 20.8S3.5 15.5 3.5 9.9A4.9 4.9 0 0 1 12 6.2a4.9 4.9 0 0 1 8.5 3.7c0 5.6-8.5 10.9-8.5 10.9z"/>' +
    '</svg>';

  /* 편지지 카드 본문 — 순수 문자열(테스트에서 그대로 검사합니다) */
  function paperHtml(state, r, opts) {
    opts = opts || {};
    var other = r.userKey;
    var p = personOf(state, other);
    var note = String((r.payload && r.payload.note) || '').trim();
    var cost = Number(r.payload && r.payload.heartCost) || D.HEART_RULES.MATCH_COST;
    var extra = Number(opts.extra) || 0;
    var fit = fitScore(state, p);
    var overlap = overlapText(state, other);
    var meta = metaLine(p);

    return '<article class="lfly__paper" role="document">' +
      '<span class="lfly__wax" aria-hidden="true">' + WAX_SVG + '</span>' +
      '<button type="button" class="lfly__x" data-lfly-close aria-label="편지지 닫기">' +
        UI.icon('close') + '</button>' +
      '<p class="lfly__kicker">새 1:1 매칭 요청</p>' +
      '<header class="lfly__head">' +
        '<span class="lfly__av">' + UI.avatar(p, 56) + '</span>' +
        '<div class="lfly__who">' +
          '<div class="lfly__name">' + U.esc(p.nick || '회원') + levelPill(p) + genderPill(p) + '</div>' +
          '<p class="lfly__meta">' + (meta || '지역 미입력') +
            (p.discipline ? ' · ' + U.esc(p.discipline) : '') + '</p>' +
        '</div>' +
        '<div class="lfly__fit"><strong>' + U.esc(String(fit)) + '</strong><span>궁합</span></div>' +
      '</header>' +
      (overlap
        ? '<p class="lfly__when">' + UI.icon('clock') + '<span>' + U.esc(overlap) + '</span></p>'
        : '') +
      (note
        ? '<blockquote class="lfly__note">' + U.esc(note) + '</blockquote>'
        : '<blockquote class="lfly__note is-empty">한마디 없이 보낸 요청이에요.</blockquote>') +
      '<p class="lfly__cost">' + UI.icon('heart') +
        '수락하면 보낸 분의 하트 ' + cost + '개가 차감되고 대화가 열려요.</p>' +
      (extra > 0
        ? '<p class="lfly__more">외 ' + extra + '건의 새 요청이 더 있어요</p>'
        : '') +
      '<div class="lfly__acts">' +
        '<button type="button" class="btn btn--ghost lfly__decline" data-lfly-decline>정중히 거절</button>' +
        '<button type="button" class="btn btn--primary lfly__accept" data-lfly-accept>수락하고 대화 시작</button>' +
      '</div>' +
      '<button type="button" class="lfly__later" data-lfly-close>나중에 보기' +
        '<span class="lfly__later-sub">받은 요청 탭에서 언제든 다시 볼 수 있어요</span></button>' +
      '</article>';
  }

  /* 봉투 — 날아와 착지한 뒤 열립니다 */
  function envelopeHtml() {
    return '<div class="lfly__env" aria-hidden="true">' +
      '<div class="lfly__envbody">' +
        '<span class="lfly__flap"></span>' +
        '<span class="lfly__envline"></span>' +
        '<span class="lfly__addr">셔틀릭스 · 1:1 매칭</span>' +
        '<span class="lfly__envseal">' + WAX_SVG + '</span>' +
      '</div>' +
    '</div>';
  }

  function shellHtml(state, r, opts) {
    return '<div class="lfly__scrim" data-lfly-close></div>' +
      '<div class="lfly__stage">' + envelopeHtml() + paperHtml(state, r, opts) + '</div>';
  }

  /* ---------- 열림/닫힘 ---------- */
  function prefersReduced() {
    try {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function close() {
    if (!node) return;
    var n = node;
    node = null;
    openReqId = '';
    if (typeof window !== 'undefined') window.removeEventListener('popstate', onPop);
    n.classList.remove('is-on');
    document.body.classList.remove('no-scroll');
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 220);
    UI.overlay.close();
  }

  function onPop() {
    /* 뒤로 가기 — 앱을 나가지 않고 편지지만 닫습니다 */
    if (!node) return;
    var n = node;
    node = null;
    openReqId = '';
    UI.overlay.reset();
    window.removeEventListener('popstate', onPop);
    n.classList.remove('is-on');
    document.body.classList.remove('no-scroll');
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 220);
  }

  function isOpen() { return !!node; }
  function currentId() { return openReqId; }

  function lockButtons(host, label) {
    if (!host) return;
    Array.prototype.slice.call(host.querySelectorAll('[data-lfly-accept],[data-lfly-decline]')).forEach(function (b) {
      b.disabled = true;
    });
    var acc = host.querySelector('[data-lfly-accept]');
    if (acc && label) acc.textContent = label;
  }

  /* 편지지 한 장 띄우기 — state 와 요청 행을 받습니다 */
  function open(ctx, r, opts) {
    if (typeof document === 'undefined' || !r) return null;
    opts = opts || {};
    if (node) return node;                 /* 이미 떠 있으면 두 번 그리지 않습니다 */
    var state = ctx.store.state;
    var old = document.getElementById(OVERLAY_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    node = document.createElement('div');
    node.id = OVERLAY_ID;
    node.className = 'lfly';
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-modal', 'true');
    node.setAttribute('aria-label', '새 1:1 매칭 편지지');
    node.innerHTML = shellHtml(state, r, opts);
    document.body.appendChild(node);
    document.body.classList.add('no-scroll');
    openReqId = String(r.id);

    /* 이 편지 한 장 + 함께 알린 새 요청들을 이 기기에서 띄운 것으로 기록 */
    rememberSeen([String(r.id)].concat(opts.ids || []));

    var reduced = prefersReduced();
    node.classList.toggle('is-static', reduced);
    UI.overlay.open();
    window.addEventListener('popstate', onPop);

    requestAnimationFrame(function () {
      if (!node) return;
      node.classList.add('is-on');
      /* 봉투가 날아와 착지한 뒤 펼쳐집니다(모션 줄이기면 바로 펼친 상태) */
      if (reduced) node.classList.add('is-open');
      else setTimeout(function () { if (node) node.classList.add('is-open'); }, 800);
    });

    node.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-lfly-accept]')) {
        ev.preventDefault();
        accept(ctx);
        return;
      }
      if (ev.target.closest('[data-lfly-decline]')) {
        ev.preventDefault();
        decline(ctx);
        return;
      }
      if (ev.target.closest('[data-lfly-close]')) {
        ev.preventDefault();
        /* bm-v1.214.0 — 봉투가 날아와 착지·펼침 전(초기 약 0.8초)에는 바깥 어두운 배경(scrim) 탭을 무시합니다.
         *  실폰에서 놀라 화면을 누를 때 편지지가 사라지지 않게 하고, 펼친 뒤에는 ✕·나중에 보기·배경 모두 정상 동작합니다.
         *  모션 줄이기(is-static)는 바로 펼친 상태라 예외 없이 닫힙니다. */
        var onScrim = !!ev.target.closest('.lfly__scrim');
        if (onScrim && node && !node.classList.contains('is-open') && !node.classList.contains('is-static')) return;
        close();
      }
    });

    /* 열리자마자 낭독기·키보드가 편지지 안으로 오게 */
    var focusTarget = node.querySelector('[data-lfly-close]');
    if (focusTarget && focusTarget.focus) {
      try { focusTarget.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
    }
    UI.haptic(8);
    return node;
  }

  /* 수락 — 매칭 화면과 같은 함수(하트 차감·방 생성·실DB 저장 규칙 동일) */
  function accept(ctx) {
    var id = openReqId;
    if (!id || !node) return;
    lockButtons(node, '여는 중…');
    var req = ((ctx.store.state.data.requests) || []).filter(function (x) { return String(x.id) === id; })[0] || {};
    var other = req.userKey || '';
    close();
    if (BM.views && BM.views.matching && BM.views.matching.acceptRequest) {
      BM.views.matching.acceptRequest(ctx, id);
    } else if (ctx.actions && ctx.actions.respondMatch) {
      var res = ctx.actions.respondMatch(id, '수락');
      if (res && res.ok && res.roomId) {
        ctx.actions.openChat(res.roomId, other);
        ctx.actions.markChatRead(res.roomId, other);
      }
    }
  }

  /* 정중히 거절 — 같은 거절 규칙 */
  function decline(ctx) {
    var id = openReqId;
    if (!id || !node) return;
    lockButtons(node);
    close();
    if (BM.views && BM.views.matching && BM.views.matching.declineRequest) {
      BM.views.matching.declineRequest(ctx, id);
    } else if (ctx.actions && ctx.actions.respondMatch) {
      ctx.actions.respondMatch(id, '거절');
    }
  }

  /* ---------- 앱 진입 트리거 ---------- */
  /* 다른 화면이 떠 있으면 겹치지 않게 미룹니다 */
  function blocked() {
    if (typeof document === 'undefined') return 'nodom';
    var b = document.body;
    if (!b) return 'nodom';
    if (b.classList.contains('is-gate') || b.classList.contains('is-onboarding')) return 'gated';
    /* bm-v1.198.0 — 2026-12-17 점검: 앱을 켜자마자 일지 메모·글쓰기·채팅을 치고 있으면
     *  편지지가 커서를 빼앗고 쓰던 글을 가렸습니다. 입력 중에는 띄우지 않고,
     *  입력칸에서 손을 던 뒤(다음 시도)에 날아오게 합니다. */
    var ae = document.activeElement;
    if (ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)) return 'typing';
    if (document.getElementById('sheet')) return 'sheet';
    if (document.querySelector('.gympage') || document.querySelector('.bgp.is-on') ||
        document.querySelector('.sbfull') || document.getElementById('letterfly')) return 'overlay';
    var dm = document.getElementById('dm');
    if (dm && !dm.hidden) return 'chat';
    return '';
  }

  function maybeShow(ctx, opts) {
    opts = opts || {};
    if (typeof document === 'undefined') return { ok: false, reason: 'nodom' };
    if (!ctx || !ctx.store || !ctx.store.state) return { ok: false, reason: 'nostore' };
    if (shownThisRun && !opts.force) return { ok: false, reason: 'shown' };
    var state = ctx.store.state;
    if (!meKeyOf(state)) return { ok: false, reason: 'no_login' };

    var why = blocked();
    if (why === 'gated' || why === 'nodom') return { ok: false, reason: why };
    if (why) {
      /* 시트·다른 겹침 화면은 잠깐 뒤에 다시 (온보딩·채팅 중에는 조용히 넘어갑니다) */
      if (why !== 'chat' && retries < RETRY_MAX) {
        retries++;
        setTimeout(function () { if (ctx && ctx.store) maybeShow(ctx); }, RETRY_MS);
      }
      return { ok: false, reason: why };
    }

    var picked = pick(state);
    if (!picked.latest) return { ok: false, reason: 'none' };

    shownThisRun = true;
    retries = 0;
    open(ctx, picked.latest, { extra: picked.extra, ids: picked.ids });
    return { ok: true, id: String(picked.latest.id), extra: picked.extra, count: picked.count };
  }

  /* 테스트·로그아웃 때 초기화 */
  function reset() {
    shownThisRun = false;
    retries = 0;
    if (node) { try { close(); } catch (e) { /* 무시 */ } }
  }

  BM.letterFly = {
    SEEN_KEY: SEEN_KEY,
    seenList: seenList,
    rememberSeen: rememberSeen,
    pendingIncoming: pendingIncoming,
    freshIncoming: freshIncoming,
    pick: pick,
    paperHtml: paperHtml,
    shellHtml: shellHtml,
    maybeShow: maybeShow,
    open: open,
    close: close,
    accept: accept,
    decline: decline,
    isOpen: isOpen,
    currentId: currentId,
    reset: reset
  };
  BM.views = BM.views || {};
  BM.views.letterfly = BM.letterFly;
})(typeof globalThis !== 'undefined' ? globalThis : this);
