/* ============================================================
 * app.js — 앱 시작, 인증 게이트(시작화면), 탭 이동, 화면 다시 그리기
 *
 *  첫 진입: 로그인 세션이 없으면 하단 탭바를 숨기고 시작화면(게이트)만 보여 줍니다.
 *  로그인/가입/둘러보기 후: 저장소를 만들고 일지 & AI 화면으로 들어갑니다.
 *  신규 가입자: 첫 로그인 직후 10초 온보딩(닉네임·급수·종목·지역)을 한 화면에서 받습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain, UI = BM.ui;

  var TABS = [
    { id: 'log', label: '일지 & AI', icon: 'log' },
    { id: 'matching', label: '1:1 매칭', icon: 'match' },
    { id: 'community', label: '커뮤니티', icon: 'community' },
    { id: 'coach', label: '코치', icon: 'coach' },
    { id: 'my', label: 'MY', icon: 'my' }
  ];

  /* 2026-12-07 저녁 점검 — 탭마다 주소(#/matching)가 있는데, 줄여 쓴 주소(#/match)로
   * 들어오면 그 탭이 아닌 '일지 & AI'로 떨어졌습니다. 자주 쓰는 다른 이름을 받아 줍니다. */
  var TAB_ALIAS = { match: 'matching', matches: 'matching', logs: 'log', board: 'community', me: 'my' };
  function tabAlias(id) {
    var s = String(id == null ? '' : id).trim().toLowerCase();
    return TAB_ALIAS[s] || s;
  }

  var store = null;
  var ctx = null;
  var currentTab = null;
  var painting = false;
  var pendingRepaint = false;
  var lastMountedTab = null;   /* 탭이 바뀔 때만 화면 전환 모션을 켭니다 */
  var gated = false;      /* 시작화면·온보딩 중에는 일반 화면 갱신을 멈춥니다 */
  var booting = false;    /* 앱 진입 중 — 첫 화면은 enterApp 의 .then 에서 한 번만 그립니다(bm-v1.182.0) */

  /* 스플래시 — 새 로고 타일을 너무 빨리 걷어내면 화면이 깜빡이므로,
     ①준비가 끝나도 최소 SPLASH_MIN_MS는 보이게 두고
     ②끝난 뒤에는 CSS 페이드(340ms)로 부드럽게 사라집니다. */
  var SPLASH_MIN_MS = 420;
  var splashShownAt = Date.now();
  var splashOff = false;
  var splashGuard = null;   /* init()이 오래 걸릴 때만 스플래시를 걷는 안전망(bm-v1.182.0) */

  function el(id) { return document.getElementById(id); }

  /* 테마별 크롬 색 — CSS의 --bg 값과 같게 유지합니다 */
  var THEME_CHROME = { th_def: '#f6f8f6', th_night: '#080b0a', th_court: '#06170f', th_sakura: '#fff8fa' };

  function tabMeta(id) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i];
    return TABS[0];
  }

  function viewOf(tabId) {
    var map = { log: BM.views.log, matching: BM.views.matching, community: BM.views.community, coach: BM.views.coach, my: BM.views.my };
    return map[tabId] || BM.views.log;
  }

  /* ---------- 상단/하단 크롬 ---------- */
  function paintChrome(state) {
    var title = el('hdrTitle');
    if (title) title.textContent = tabMeta(state.ui.tab).label;
    /* bm-v1.80.0 — 오른쪽 미니 라켓(운동 상태 연동) */
    if (BM.racketcustom && BM.racketcustom.paintHeader) BM.racketcustom.paintHeader(state);
    var hearts = el('hdrHearts');
    if (hearts) hearts.innerHTML = UI.icon('heart') + '<span>' + (state.data.hearts ? state.data.hearts.balance : 0) + '</span>';
    /* bm-v1.82.0 — 상단 '내 상태' 배지: 작은 초록 점 하나 대신 글자로
     *   매칭 ON(초록) / 휴식 중(회색) — 처음 보는 사람도 바로 뜻을 알게.
     *   같은 알약이 저장 중(.is-busy)·동기화 오류(.is-error)도 계속 알려 줍니다. */
    var pill = el('matchPill');
    if (pill) {
      var pOn = false, pRange = '', pWork = false;
      if (BM.nearby) {
        var pScope = (state.me && state.me.key) || 'guest';
        var pSt = BM.nearby.myStatus(pScope);
        var pStatus = BM.nearby.statusOf(BM.nearby.meAsPerson(pSt), new Date());
        pOn = !!pStatus.lit;
        pWork = !!pStatus.working;
        pRange = pStatus.range && pStatus.range !== pStatus.label ? pStatus.range : (pStatus.label || '');
      }
      /* 2026-12-02 점검 — 체육관 지도에서 '운동 중'을 켜면 헤더 배지도 '운동 중'으로.
       * 예전에는 늘 '매칭 ON'이라 지도의 상태를 바꿔도 헤더가 따라오지 않았습니다. */
      var pLabel = pWork ? '운동 중' : (pOn ? '매칭 ON' : '휴식 중');
      pill.className = 'matchpill' + (pOn ? ' is-on' : ' is-off') + (pWork ? ' is-work' : '') +
        (state.syncState === 'syncing' ? ' is-busy' : state.syncState === 'error' ? ' is-error' : '');
      pill.innerHTML = '<i class="matchpill__dot" aria-hidden="true"></i><b>' + pLabel + '</b>';
      var pWhy = pWork ? '지금 운동 중' : (pOn ? '지금 매칭 가능' : '지금은 휴식 중');
      var pSync = state.syncState === 'syncing' ? ' · 저장 중' : state.syncState === 'error' ? ' · 동기화 재시도 대기' : '';
      pill.title = pWhy + (pRange ? ' · ' + pRange : '') + pSync + ' · 눌러서 내 상태 바꾸기';
      pill.setAttribute('aria-label', '내 상태 ' + pLabel +
        (pRange ? ', ' + pRange : '') + ' · 눌러서 체육관 지도에서 내 상태 바꾸기');
    }
    var nav = el('tabbar');
    if (nav) {
      Array.prototype.forEach.call(nav.querySelectorAll('[data-tab]'), function (b) {
        var on = b.getAttribute('data-tab') === state.ui.tab;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-current', on ? 'page' : 'false');
      });
      var matchBtn = nav.querySelector('[data-tab="matching"]');
      if (matchBtn) {
        var badge = matchBtn.querySelector('.nav__badge');
        /* 매칭 탭 배지: 안 읽은 메시지 + 나에게 온 대기 중인 요청
         * 2026-12-07 저녁 점검 — 숫자만으로는 '안 읽은 메시지 1'인지 '받은 요청 1'인지
         * 알 수 없어, 읽고 나와도 배지가 남는 것처럼 보였습니다.
         * → 어느 쪽인지 이름을 붙이고(aria-label·title), 메시지가 없고 요청만 남았을 때는
         *   색을 달리해 '새 메시지' 배지로 오해하지 않게 합니다.
         * bm-v1.158.0 — 세는 식은 domain.chromeCounts 한 곳에 모읍니다(헤더 채팅 배지와 같은 숫자). */
        var counts = D.chromeCounts ? D.chromeCounts(state) : null;
        var meKey = state.me && state.me.key;
        var pendingReq = counts ? counts.pending : (state.data.requests || []).filter(function (r) {
          return r.target === meKey && r.status === '대기';
        }).length;
        var unreadMsg = counts ? counts.unread : (state.data.unread || 0);
        var unread = unreadMsg + pendingReq;
        if (badge) {
          badge.textContent = unread > 9 ? '9+' : String(unread);
          badge.hidden = !unread;
          badge.className = 'nav__badge' + (unreadMsg ? ' is-msg' : ' is-req');
        }
        var why = [];
        if (unreadMsg) why.push('새 메시지 ' + unreadMsg + '개');
        if (pendingReq) why.push('받은 매칭 요청 ' + pendingReq + '개');
        var navLabel = '1:1 매칭' + (why.length ? ' · ' + why.join(' · ') : '');
        matchBtn.setAttribute('aria-label', navLabel);
        matchBtn.setAttribute('title', navLabel);
      }
    }
    var theme = (state.me && state.me.theme && state.me.theme.theme) || 'th_def';
    if (document.documentElement.getAttribute('data-theme') !== theme) {
      document.documentElement.setAttribute('data-theme', theme);
    }
    /* 안드로이드 크롬 주소창·작업 전환기 색도 테마를 따라갑니다.
       (예전에는 항상 #080b0a라 밝은 테마에서 검정 띠가 남았습니다) */
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && THEME_CHROME[theme] && themeMeta.getAttribute('content') !== THEME_CHROME[theme]) {
      themeMeta.setAttribute('content', THEME_CHROME[theme]);
    }
    /* 상단 오른쪽 채팅 아이콘: 안 읽은 메시지 + 친구 요청 배지 */
    var chatBtn = el('hdrChat');
    if (chatBtn) {
      var chatBadge = el('hdrChatBadge');
      var meNow = state.me && state.me.key;
      var cCounts = D.chromeCounts ? D.chromeCounts(state) : null;
      var pendingMatch = cCounts ? cCounts.pending : (state.data.requests || []).filter(function (r) {
        return r.target === meNow && r.status === '대기';
      }).length;
      var friendReq = (state.data.friendRequests || []).length;
      var unreadNow = cCounts ? cCounts.unread : (state.data.unread || 0);
      var total = unreadNow + friendReq + pendingMatch;
      if (chatBadge) {
        chatBadge.textContent = total > 9 ? '9+' : String(total);
        chatBadge.hidden = !total;
      }
      chatBtn.classList.toggle('has-unread', !!total);
      var chatOpen = !!(state.ui && state.ui.chatOpen);
      chatBtn.classList.toggle('is-open', chatOpen);
      chatBtn.setAttribute('aria-expanded', chatOpen ? 'true' : 'false');
      chatBtn.title = chatOpen ? '채팅 닫기' : '채팅 열기' + (total ? ' · 새 소식 ' + total + '건' : '');
      /* 2026-12-08 12:00 점검 — 배지는 0인데 aria-label 은 늘 '안 읽은 메시지'로 남아
       * 화면('새 메시지 없음')과 읽어 주는 이름이 어긋나던 문제. 지금 숫자에 맞춰 함께 씁니다. */
      var chatWhy = [];
      if (unreadNow) chatWhy.push('안 읽은 메시지 ' + unreadNow + '개');
      if (friendReq) chatWhy.push('친구 요청 ' + friendReq + '건');
      if (pendingMatch) chatWhy.push('받은 매칭 요청 ' + pendingMatch + '개');
      chatBtn.setAttribute('aria-label', '1:1 채팅' +
        (chatWhy.length ? ' · ' + chatWhy.join(' · ') : ' · 새 메시지 없음') +
        (chatOpen ? ' · 닫기' : ' · 열기'));
    }
    /* 코치 탭: 관리자에게만 도착한 멘토 신청 배지 */
    var coachBtn = nav && nav.querySelector('[data-tab="coach"]');
    if (coachBtn) {
      var coachBadge = coachBtn.querySelector('.nav__badge');
      var pendingMentor = (state.data.isAdmin && state.data.mentorPending) || 0;
      if (coachBadge) {
        coachBadge.textContent = pendingMentor > 9 ? '9+' : String(pendingMentor);
        coachBadge.hidden = !pendingMentor;
      }
    }
  }

  /* ---------- 저장 직후 '방금 쓴 오늘 운동 그대로 공유' (bm-v1.80.0 → 2026-11-30 정리) ----------
   * 예전에는 화면 아래(#saveShare)와 AI 분석 카드 안에 같은 배너가 두 번 떴습니다.
   * 2026-11-30 사용성 점검 지적대로 한 곳(AI 분석 카드 안, JS views/log.js shareNowHtml)만 남기고
   * 아래 바는 걷어냈습니다 — 저장 직후에도 AI 분석을 가리지 않습니다. */

  /* bm-v1.114.0 — 아래 공유 바가 '저장하고 AI 분석' 고정 바를 덮지 않게, 저장 바의 실제 높이를
   * 재서 바로 위에 띄웁니다. (예전엔 92px 로 고정이라 저장 버튼 위쪽을 가렸습니다) */
  function placeSaveShare(bar) {
    if (typeof document === 'undefined' || !bar) return;
    var sb = document.querySelector('.submit-wrap.savebar');
    if (!sb) {
      bar.style.bottom = '';
      return;
    }
    var r = sb.getBoundingClientRect();
    if (!r.height) { bar.style.bottom = ''; return; }
    var gap = Math.round(window.innerHeight - r.top + 8);
    if (gap > 0) bar.style.bottom = gap + 'px';
    /* 저장 바가 스크롤·키보드로 다시 그려질 때도 한 번 더 맞춥니다 */
    if (typeof requestAnimationFrame === 'function' && !bar.__placed) {
      bar.__placed = true;
      requestAnimationFrame(function () {
        var rr = sb.getBoundingClientRect();
        if (rr.height) {
          var g2 = Math.round(window.innerHeight - rr.top + 8);
          if (g2 > 0) bar.style.bottom = g2 + 'px';
        }
      });
    }
  }

  /* ---------- 안드로이드 뒤로 가기 ----------
   * 채팅(DM)을 열면 겹침 기록을 하나 잡아 두고, 뒤로 가기를 누르면 앱을 닫지 않고
   * 채팅만 닫습니다(설치형 앱과 같은 동작). 시트도 같은 기록을 함께 씁니다. */
  var dmHist = false;
  function dmPushHistory() {
    if (dmHist) return;
    dmHist = true;
    UI.overlay.open();
  }
  function dmPopHistory() {
    if (!dmHist) return;
    dmHist = false;
    UI.overlay.close();
  }

  /* ---------- 서랍에서 다른 탭으로 옮겨 가기 (bm-v1.131.0) ----------
   * 채팅 서랍의 '1:1 매칭 → 받은 요청에서 보기'를 누르면 서랍만 닫히고 그 탭에 머물렀습니다.
   * 서랍을 닫는 순간 겹침 기록을 되돌리는 back이 한 박자 뒤에 오고, 그 back의 옛 hash(#/log)가
   * 방금 옮긴 탭을 도로 켜 버렸기 때문입니다. 그래서 옮길 탭을 여기 적어 두고,
   *   · 되돌림 back이 오면 popstate에서 마저 적용하고 hash도 지금 탭으로 맞춥니다.
   *   · back이 없으면(시트 같은 다른 겹침 화면 위에서 서랍을 여닫은 경우) 그 자리에서 적용합니다. */
  var navAfterDrawer = null;

  function drawerTab(tab, matchTab) {
    if (!store) return;
    var willPop = false;
    try {
      willPop = !!(UI.overlay && UI.overlay.isState && UI.overlay.depth() === 1 && UI.overlay.isState(history.state));
    } catch (e) { willPop = false; }
    navAfterDrawer = { tab: tab, matchTab: matchTab || '' };
    if (store.state.ui.chatOpen) store.actions.closeChats();
    else if (store.state.ui.chatRoom) store.actions.closeChat();
    if (!willPop) { applyDrawerNav(); return; }
    /* back이 어떤 이유로 오지 않으면(다른 화면이 기록을 먼저 지운 경우) 마저 적용합니다.
     * 겹침 기록이 아직 남아 있으면 back이 오는 중이므로 popstate에 맡깁니다 — 그 전에 옮기면
     * back이 옛 hash(#/log)로 돌아가 방금 옮긴 탭을 도로 켜기 때문입니다. */
    if (typeof setTimeout === 'function') {
      setTimeout(function () {
        if (!navAfterDrawer) return;
        var held = false;
        try { held = !!(UI.overlay && UI.overlay.isState && UI.overlay.isState(history.state)); } catch (e) { held = false; }
        if (held) return;
        applyDrawerNav();
      }, 600);
    }
  }

  function applyDrawerNav() {
    var nav = navAfterDrawer;
    navAfterDrawer = null;
    if (!nav || !store) return;
    if (nav.matchTab) store.actions.setMatchTab(nav.matchTab);
    store.actions.setTab(nav.tab);
    /* 되돌림 back이 남긴 옛 hash를 지금 탭으로 맞춥니다 (bm-v1.204.0 — 겹침 기록 보존·OAuth 해시 차단) */
    if (location.hash !== '#/' + nav.tab) {
      if (BM.tabHash) BM.tabHash.sync(nav.tab);
      else { try { history.replaceState(null, '', '#/' + nav.tab); } catch (e) { /* 무시 */ } }
    }
  }

  /* ---------- 1:1 채팅(DM) 패널 ---------- */
  var markingRead = false;
  function paintDm(state) {
    var host = el('dm');
    if (!host) return;
    var open = !!(state.ui && state.ui.chatOpen && state.ready && !gated);
    if (!open) {
      dmPopHistory();
      if (!host.hidden) {
        host.hidden = true;
        host.innerHTML = '';
        host.__dmHtml = '';
        host.dataset.sig = '';
        document.body.classList.remove('no-scroll');
      }
      return;
    }
    var active = document.activeElement;
    /* 2026-12-07 저녁 점검 — 대화방을 열어 둔 채로 새 메시지가 오면, 방을 나갔다 다시 들어와야
     * 배지가 사라졌습니다. 화면에 보이는 방이면 그 자리에서 읽음으로 남깁니다. */
    if (!markingRead && state.ui.chatRoom) {
      var openThread = (state.data.threads || []).filter(function (t) {
        return String(t.roomId) === String(state.ui.chatRoom);
      })[0];
      if (openThread && openThread.unread) {
        markingRead = true;
        try { store.actions.markChatRead(openThread.roomId, openThread.other || ''); }
        catch (e) { /* 읽음 표시 실패는 화면을 막지 않습니다 */ }
        markingRead = false;
      }
    }
    var keep = null;
    /* 입력 중인 글은 다시 그려도 그대로 남깁니다(새 소식 폴링으로 화면이 갱신될 때) */
    var liveInput = host.querySelector('[data-dm-input]');
    if (liveInput && (liveInput.value || (active && active === liveInput))) {
      keep = {
        value: liveInput.value,
        pos: liveInput.selectionStart,
        focused: !!(active && active === liveInput)
      };
    }
    host.hidden = false;
    dmPushHistory();
    BM.views.chat.bind(host, ctx);
    BM.views.chat.render(host, state);
    host.dataset.sig = state.ui.chatRoom ? 'room:' + state.ui.chatRoom : 'list';
    if (keep) {
      var inp = host.querySelector('[data-dm-input]');
      if (inp) {
        inp.value = keep.value;
        if (keep.focused) {
          inp.focus();
          try { inp.setSelectionRange(keep.pos, keep.pos); } catch (e) { /* noop */ }
        }
      }
    }
    document.body.classList.add('no-scroll');
  }

  /* ---------- v1.20: 새 메시지·요청 알림 ----------
   * 순서: 앱 안 배너(보고 있을 때) → 브라우저 알림(다른 탭·백그라운드)
   *       → 짧은 진동 · 작은 띵음. 모두 MY > 알림·편지지의 '새 메시지 알림'을 따릅니다.
   * 알림은 '직전 확인 이후 새로 들어온 것'만 씁니다(처음 열 때 지난 메시지는 제외). */
  var notifyTimer = null;
  var lastNotifiedAt = '';
  var notifyClosedSig = '';   /* 배너를 닫은 소식 — 같은 소식으로 다시 띄우지 않습니다 */

  function notifEnabled() {
    return !!(store && store.state.prefs && store.state.prefs.notify !== false);
  }

  function notifItemOf(state) {
    var inbox = (state && state.inbox) || {};
    var all = [].concat(inbox.messages || [], inbox.requests || [], inbox.friendRequests || []);
    if (!all.length) return null;
    return all.slice().sort(function (a, b) { return String(a.at || '') < String(b.at || '') ? -1 : 1; })[all.length - 1];
  }

  function notifText(item) {
    if (!item) return '';
    if (item.kind === 'message') return (item.nick || '회원') + '님에게서 새 메시지가 왔어요';
    if (item.kind === 'match') return (item.nick || '회원') + '님이 1:1 매칭을 요청했어요';
    if (item.kind === 'guest') return (item.nick || '회원') + '님이 게스트 참여를 신청했어요';
    return (item.nick || '회원') + '님이 친구 요청을 보냈어요';
  }

  function hideNotify() {
    var bar = el('notifbar');
    if (!bar || bar.hidden) return;
    if (bar.dataset.sig) notifyClosedSig = bar.dataset.sig;
    bar.hidden = true;
    bar.innerHTML = '';
    if (document.body) document.body.classList.remove('has-notif');
  }

  function paintNotify(state) {
    var bar = el('notifbar');
    if (!bar) return;
    var item = (state && state.ready && !gated && notifEnabled()) ? notifItemOf(state) : null;
    /* 지금 보고 있는 방의 메시지는 배너로 또 알리지 않습니다 */
    if (item && item.kind === 'message' && state.ui.chatOpen && String(state.ui.chatRoom) === String(item.roomId)) item = null;
    if (!item) { hideNotify(); return; }
    var sig = item.kind + '|' + (item.roomId || item.id) + '|' + item.at;
    if (sig === notifyClosedSig) { hideNotify(); return; }   /* 이미 닫은 소식 */
    if (bar.dataset.sig === sig && !bar.hidden) return;
    bar.dataset.sig = sig;
    var sub = item.kind === 'message'
      ? U.truncate((BM.domain && BM.domain.chatTextPreview) ? BM.domain.chatTextPreview(item.text) : (item.text || ''), 40)
      : (item.kind === 'match' ? '눌러서 받은 요청 보기'
        : (item.kind === 'guest' ? '눌러서 신청 편지지 보기' : '눌러서 확인하기'));
    bar.className = 'notifbar notifbar--' + (item.kind === 'message' ? 'msg' : 'req');
    bar.innerHTML =
      '<button type="button" class="notifbar__body" data-notif-open>' +
      '<span class="notifbar__dot" aria-hidden="true"></span>' +
      '<span class="notifbar__text"><strong>' + U.esc(notifText(item)) + '</strong>' +
      (sub ? '<span>' + U.esc(sub) + '</span>' : '') + '</span></button>' +
      '<button type="button" class="iconbtn notifbar__x" data-notif-close aria-label="알림 닫기">' + UI.icon('close') + '</button>';
    bar.hidden = false;
    if (document.body) document.body.classList.add('has-notif');
    if (notifyTimer) clearTimeout(notifyTimer);
    notifyTimer = setTimeout(hideNotify, 8000);
  }

  function openNotifItem(item) {
    if (!item || !store) return;
    hideNotify();
    UI.haptic(8);
    if (item.kind === 'message') {
      store.actions.openChat(item.roomId, item.from || '');
      store.actions.markChatRead(item.roomId, item.from || '');
      return;
    }
    if (item.kind === 'match') {
      store.actions.closeChats();
      store.actions.setTab('matching');
      store.actions.setMatchTab('in');
      return;
    }
    store.actions.openChats();
  }

  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC();
      var osc = ac.createOscillator(), gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ac.destination);
      var t = ac.currentTime;
      /* bm-v1.227.0 — 알림 삑 소리 상향: 0.06(-24dBFS · 사실상 무음) → 0.22(-13dBFS) */
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.start(t);
      osc.stop(t + 0.18);
      setTimeout(function () { try { ac.close(); } catch (e) { /* 무시 */ } }, 500);
    } catch (e) { /* 무음·자동재생 차단 브라우저 */ }
  }

  function browserNotify(item) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;
    var title = '셔틀릭스 · ' + notifText(item);
    var options = {
      body: item.kind === 'message' ? U.truncate((BM.domain && BM.domain.chatTextPreview) ? BM.domain.chatTextPreview(item.text) : (item.text || ''), 90) : '앱을 열어 확인해 보세요.',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: 'bm-' + (item.roomId || item.id || 'news'),
      data: { roomId: item.roomId || '', kind: item.kind }
    };
    /* 안드로이드 크롬은 new Notification() 대신 서비스워커 알림만 됩니다 */
    try {
      if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg && typeof reg.showNotification === 'function') return reg.showNotification(title, options);
        }).catch(function () { /* 권한·지원 문제는 조용히 넘어감 */ });
        return;
      }
    } catch (e) { /* 서비스워커 없이도 아래로 시도 */ }
    try {
      var n = new Notification(title, options);
      n.onclick = function () { try { window.focus(); } catch (e) { /* 무시 */ } openNotifItem(item); try { n.close(); } catch (e) { /* 무시 */ } };
    } catch (e) { /* 알림을 못 띄우는 브라우저 */ }
  }

  function onIncoming(state) {
    var inbox = (state && state.inbox) || null;
    if (!inbox || !inbox.total || !inbox.at || inbox.at === lastNotifiedAt) return;
    lastNotifiedAt = inbox.at;
    if (!notifEnabled()) return;
    var item = notifItemOf(state);
    if (!item) return;
    UI.haptic(35);
    beep();
    browserNotify(item);
  }

  function askNotifyPermission() {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission !== 'default') return;
    try {
      var p = Notification.requestPermission();
      if (p && typeof p.catch === 'function') p.catch(function () { /* 사용자가 닫음 */ });
    } catch (e) { /* 구형 브라우저 */ }
  }

  /* ---------- v1.20: 새 소식 폴링 · 활동 시각 ----------
   * 45초마다 새 메시지를 확인하고(탭이 숨겨져 있어도 알림을 위해 계속),
   * 1분마다 내 활동 시각을 갱신합니다(시트에는 3분에 한 번만 씁니다). */
  var pollTimer = null;
  var heartTimer = null;

  /* ---------- Escape 키로 겹쳐 열린 화면 닫기 (2026-12-07 저녁 점검) ----------
   *  데스크톱 브라우저·키보드에서 1:1 채팅 서랍이 Escape 로 닫히지 않아
   *  마우스로만 닫을 수 있었습니다. 위에 열린 것부터 한 번에 하나씩 닫습니다.
   *    ① 바텀시트(js/ui.js 의 keydown 리스너가 닫음) ② 대화방(방 → 목록) ③ 채팅 서랍
   *  bm-v1.208.0 — 바텀시트 Esc 닫기는 js/ui.js 한 곳으로 옮겨 입력칸·한글 조합 가드와
   *  스크롤 복원을 같은 closeSheet 경로로 묶었습니다. 여기서는 그 밖의 겹침만 닫습니다.
   *  편지지·점수판처럼 자기 닫기를 스스로 관리하는 화면이 위에 있으면 건드리지 않습니다. */
  function bindEscapeClose() {
    if (typeof document === 'undefined' || bindEscapeClose.bound) return;
    bindEscapeClose.bound = true;
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' && ev.key !== 'Esc') return;
      if (ev.defaultPrevented || !store || gated || !store.state.ready) return;
      var lfly = document.getElementById('letterfly');
      if (lfly && lfly.classList.contains('is-open')) return;   /* 편지지는 자기 방식으로 닫힙니다 */
      var ui = store.state.ui || {};
      if (ui.chatOpen && ui.chatRoom) {
        ev.preventDefault();
        store.actions.closeChat();          /* 대화방 → 대화 목록 */
        return;
      }
      if (ui.chatOpen) {
        ev.preventDefault();
        store.actions.closeChats();         /* 대화 목록(서랍) → 본 화면 */
      }
    });
  }

  /* ---------- '화면이 안 움직입니다' 안전망 (bm-v1.189.0) ----------
   * 승우 님 제보: "안움직여지고 느려".
   *  · 전체화면 패널(시트·점수판·편지지·리포트·체육관·초보자 안내)이 body 에 걸어 두는
   *    no-scroll 은 패널이 정상으로 닫힐 때만 풀립니다. 그 사이 예외가 나거나 다른 경로로
   *    패널이 사라지면 no-scroll 만 남아 페이지가 통째로 굳습니다(손가락으로 밀어도 그대로).
   *  · 패널이 하나도 없는데 no-scroll 이 남아 있으면 조용히 풀어 줍니다. */
  var OVERLAY_SEL = '#sheet, #sbfull, #letterfly, #reportPanel, #beginnerPanel, #gympage, .bgp.is-on, .sheet.is-on';
  function releaseStuckNoScroll() {
    if (typeof document === 'undefined' || !document.body) return false;
    if (!document.body.classList.contains('no-scroll')) return false;
    if (document.querySelector(OVERLAY_SEL)) return false;
    document.body.classList.remove('no-scroll');
    return true;
  }

  function startWatchers() {
    bindEscapeClose();
    if (typeof setInterval !== 'function') return;
    if (!pollTimer) {
      pollTimer = setInterval(function () {
        if (!store || gated || !store.state.ready) return;
        store.actions.poll();
      }, 45000);
    }
    if (!heartTimer) {
      heartTimer = setInterval(function () {
        if (!store || gated || !store.state.ready) return;
        if (typeof document !== 'undefined' && document.hidden) return;   /* 숨은 탭은 활동으로 치지 않음 */
        store.actions.touchActivity();
      }, 60000);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState !== 'visible') return;
        releaseStuckNoScroll();
        if (!store || gated || !store.state.ready) return;
        store.actions.touchActivity();
        store.actions.poll();
      });
      /* 탭을 옮길 때도 한 번 — 패널이 남아 있으면 잠금은 그대로 둡니다 */
      window.addEventListener('hashchange', function () { releaseStuckNoScroll(); });
    }
  }

  /* ---------- 오프라인 · 동기화 안내 막대 ----------
   * 기기 저장 모드에서는 저장 자체가 기기에서 이루어지므로 아무 말도 하지 않고,
   * 시트(서버) 모드에서 보낼 것이 남았거나 연결이 끊겼을 때만 짧게 알려 줍니다.
   * (체험·게스트 모드에 '저장 중… N건 남음'이 뜨던 문제의 원인)
   * bm-v1.58.0 — 영구 실패로 막힌 저장은 원인을 한 줄로 보여 주고, 인증 만료는
   * '로그인 세션이 만료됐어요'로 바로 알 수 있게 했습니다. */
  function netBarText(state) {
    var needsNet = state.mode === 'sheets' || state.mode === 'supabase';
    if (!needsNet) return null;
    var queued = (state.queue && state.queue.length) || 0;
    var skipped = (state.syncBlocked && state.syncBlocked.length) || 0;
    var offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    if (offline) {
      return { kind: 'off', text: '오프라인 상태예요 · 기록은 기기에 저장되고, 연결되면 자동으로 보내요.', retry: queued > 0 };
    }
    if (state.syncState === 'error' && queued) {
      if (state.syncErrorKind === 'auth') {
        return { kind: 'warn', text: '로그인 세션이 만료됐어요. MY에서 다시 로그인해 주세요.', retry: true };
      }
      var why = state.syncError ? String(state.syncError) : '';
      return {
        kind: 'warn',
        text: '저장 ' + queued + '건을 보내지 못했어요. ' + (why || '잠시 뒤 자동으로 다시 시도합니다.'),
        retry: true
      };
    }
    if (!queued && skipped && state.syncState !== 'syncing') {
      return {
        kind: 'warn',
        text: '저장 ' + skipped + '건은 서버가 받지 못해 건너뛰었어요 · MY › 데이터에서 확인',
        retry: true, blocked: true
      };
    }
    if (state.syncState === 'syncing' && queued) {
      return { kind: 'busy', text: '저장 중… ' + queued + '건 남음', retry: false };
    }
    return null;
  }

  function paintNetBar(state) {
    var bar = el('netbar');
    if (!bar) return;
    var info = state && state.ready && !gated ? netBarText(state) : null;
    if (!info) {
      if (!bar.hidden) {
        bar.hidden = true;
        bar.innerHTML = '';
        bar.className = 'netbar';
        if (document.body) document.body.classList.remove('has-netbar');
      }
      return;
    }
    var sig = info.kind + '|' + info.text + '|' + (info.retry ? 1 : 0) + '|' + (info.blocked ? 1 : 0);
    if (bar.dataset.sig === sig) return;
    bar.dataset.sig = sig;
    bar.className = 'netbar netbar--' + info.kind;
    bar.innerHTML = '<span class="netbar__t">' + U.esc(info.text) + '</span>' +
      (info.retry ? '<button type="button" class="netbar__btn" data-net-retry' +
        (info.blocked ? ' data-net-dead="1"' : '') + '>다시 시도</button>' : '');
    bar.hidden = false;
    if (document.body) document.body.classList.add('has-netbar');
  }

  function bindNetBar() {
    var bar = el('netbar');
    if (bar) {
      bar.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-net-retry]');
        if (!btn || !store) return;
        UI.haptic(6);
        if (btn.getAttribute('data-net-dead') === '1' && store.actions.retryBlocked) {
          UI.toast('건너뛴 저장을 다시 보내는 중이에요');
          store.actions.retryBlocked();
          return;
        }
        UI.toast('다시 보내는 중이에요');
        store.actions.retrySync();
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', function () {
        if (store) { paintNetBar(store.state); if (store.state.queue && store.state.queue.length) store.actions.retrySync(); }
        UI.toast('다시 연결됐어요');
      });
      window.addEventListener('offline', function () { if (store) paintNetBar(store.state); });
    }
  }

  /* ---------- 모바일 키보드: 입력창이 가려지지 않게 ----------
   * 안드로이드 WebView/크롬에서 키보드가 올라오면 화면 높이가 줄어 입력창이 가려집니다.
   * 포커스를 받은 입력 요소를 잠시 뒤 가운데로 스크롤하고, 하단 여백을 키보드 높이만큼 띄웁니다. */
  function bindKeyboardScroll() {
    if (typeof document === 'undefined') return;
    /* 손가락 입력 기기에서만 스크롤을 옮깁니다 (데스크톱에서 클릭할 때 화면이 튀지 않게) */
    var coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { coarse = false; }
    document.addEventListener('focusin', function (ev) {
      if (!coarse) return;
      var t = ev.target;
      if (!t || !t.tagName) return;
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      setTimeout(function () {
        if (typeof t.scrollIntoView !== 'function') return;
        try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 구형 브라우저 */ }
      }, 260);
    });
    if (typeof window === 'undefined' || !window.visualViewport) return;
    var vv = window.visualViewport;
    var apply = function () {
      var gap = Math.max(0, Math.round((window.innerHeight || 0) - vv.height - (vv.offsetTop || 0)));
      var open = gap > 80;
      document.documentElement.style.setProperty('--kbd', open ? gap + 'px' : '0px');
      if (document.body) document.body.classList.toggle('kb-open', open);
    };
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    apply();
  }

  /* ---------- 화면 그리기 ---------- */
  function mountView(tabId) {
    var main = el('main');
    if (!main || !store || !store.state.ready) return;
    var view = viewOf(tabId);
    painting = true;
    currentTab = tabId;
    var enter = tabId !== lastMountedTab;
    lastMountedTab = tabId;
    main.innerHTML = '<div class="view' + (enter ? ' is-enter' : '') + '" data-view="' + tabId + '">' + view.render(store.state) + '</div>';
    var host = main.querySelector('[data-view]');
    if (view.mount) view.mount(host, ctx);
    painting = false;
    main.scrollTop = 0;
    window.scrollTo(0, 0);
    if (pendingRepaint) { pendingRepaint = false; mountView(tabId); }
  }

  function updateView() {
    var main = el('main');
    var host = main && main.querySelector('[data-view]');
    if (!host) return;
    var view = viewOf(currentTab);
    if (view.update) view.update(host, store.state, ctx);
  }

  function onChange(state) {
    if (!state.ready || gated) { paintNetBar(state); return; }
    paintChrome(state);
    paintNetBar(state);
    paintDm(state);
    paintNotify(state);
    onIncoming(state);
    /* bm-v1.76.0 — 줄 교체 시기가 됐을 때 하루 한 번만 브라우저 알림(허용한 사람에게만) */
    if (BM.gear && BM.gear.notifyIfDue) BM.gear.notifyIfDue(state);
    if (painting) return;
    if (state.ui.tab !== currentTab) {
      if (booting) return;    /* 진입 중에는 아래 enterApp 의 mountView 가 한 번만 그립니다 */
      /* 2026-12-26 점심 점검 ③ — 탭을 옮기면 이전 탭의 일회성 토스트(#toast · role=status)가
       * 새 화면 아래에 그대로 남지 않게 지웁니다. (탭을 바꾼 뒤 새로 띄우는 안내는 그대로 보입니다) */
      if (typeof UI !== 'undefined' && UI.toastClear) UI.toastClear();
      mountView(state.ui.tab);
      if (location.hash !== '#/' + state.ui.tab) {
        /* bm-v1.204.0 — OAuth 해시는 덮어쓰지 않고, 겹침 기록(bmOverlay)은 그대로 보존 */
        if (BM.tabHash) BM.tabHash.sync(state.ui.tab);
        else { try { history.replaceState(null, '', '#/' + state.ui.tab); } catch (e) { /* 무시 */ } }
      }
      return;
    }
    updateView();
  }

  function repaint() {
    if (gated) return;
    if (painting) { pendingRepaint = true; return; }
    /* 같은 화면을 다시 그릴 때는 보던 위치를 지킵니다.
     * (MY처럼 긴 화면에서 꾸미기·테마를 누를 때마다 맨 위로 튀던 문제) */
    var main = el('main');
    var y = (typeof window !== 'undefined' && window.scrollY) || 0;
    var mt = main ? main.scrollTop : 0;
    mountView(currentTab || (store && store.state.ui.tab) || 'log');
    if (main) main.scrollTop = mt;
    if (y && typeof window !== 'undefined') window.scrollTo(0, y);
  }

  /* 저장하면서 '이번 주 약점 3회' 스탬프가 채워졌으면 저장 토스트에 한 조각 덧붙입니다.
   * (스탬프 계산은 domain.weekChallenge 순수 함수 — 화면은 다시 그려서 따라옵니다)
   * 첫 일지로 챌린지가 새로 열린 경우도 0 → 1로 채워진 것이라 같이 알려 줍니다. */
  function challengeToast(before, records) {
    var after = BM.domain.weekChallenge(records || [], {});
    if (!after.active) return '';
    var same = !!(before && before.active && before.weakness === after.weakness);
    var was = same ? before.count : 0;
    if (after.count <= was) return '';
    if (after.done && !(same && before.done)) return ' 🎉 이번 주 ' + after.weakness + ' ' + after.goal + '회 달성!';
    return ' · 이번 주 ' + after.weakness + ' ' + Math.min(after.count, after.goal) + '/' + after.goal;
  }

  /* ---------- 저장 버튼(연타 잠금 + 즉시 피드백) ---------- */
  function saveLogWithFeedback(btn) {
    if (!store) return { ok: false, reason: 'no_store' };
    if (!btn) return store.actions.saveLog();
    if (btn.dataset.busy === '1') return;         /* 손가락 연타: 즉시 무시 */
    btn.dataset.busy = '1';
    btn.classList.add('is-busy');
    var label = btn.querySelector('span');
    var editing = !!(store.state.ui && store.state.ui.editLogId);
    if (label) label.textContent = editing ? '수정 중…' : '저장 중…';
    UI.haptic(12);

    var chBefore = BM.domain.weekChallenge(store.state.data.records || [], {});
    /* bm-v1.135.0 — 저장하면 초안을 비웁니다(예전 keepDraft: true 는 방금 쓴 값을
     * 폼에 남겨 두어 같은 날 일지를 한 번 더 저장하기 쉬웠습니다). */
    var res = store.actions.saveLog();
    if (res.ok) {
      /* bm-v1.80.0 — 저장 순간, 라켓이 스매시처럼 터지며 오늘 운동 수치가 퍼지는 짧은 연출(0.88초) */
      if (!res.updated && BM.racketcustom && BM.racketcustom.burst) {
        BM.racketcustom.burst({
          state: store.state,
          record: (store.state.ui && store.state.ui.lastSavedLog) || null,
          level: 'prime'
        });
      }
      if (label) label.textContent = res.updated ? '수정됨 ✓' : '저장됨 ✓';
      UI.toast((res.updated ? '일지를 수정했어요. 같은 기록이 그대로 갱신됐어요.' : '일지를 저장했어요. AI 분석을 준비했어요.') +
        challengeToast(chBefore, store.state.data.records));
      setTimeout(function () {
        btn.dataset.busy = '0';
        btn.classList.remove('is-busy');
        if (label) label.textContent = '저장하고 AI 분석';
        /* bm-v1.135.0 — 저장·수정 저장 모두 화면을 다시 그려
         * 입력칸을 빈 새 일지로 돌리고(수정이면 수정 모드 해제),
         * 방금 저장한 값이 폼에 남지 않게 합니다.
         * 새 저장은 스매시 연출(0.88초)이 끝난 뒤에 그립니다. */
        repaint();
      }, res.updated ? 520 : 900);
      setTimeout(function () {
        var an = el('main') && el('main').querySelector('[data-region="analysis"]');
        if (an && an.scrollIntoView) an.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return res;
    } else {
      btn.dataset.busy = '0';
      btn.classList.remove('is-busy');
      if (label) label.textContent = '저장하고 AI 분석';
      if (res.reason === 'locked') UI.toast('잠시만요, 이미 저장 중이에요');
      /* 2026-12-29 06:00 점검 ① — 버튼 아래 안내와 같은 말로 (운동 시간·컨디션 외에 훈련·메모도 저장 조건) */
      else if (res.reason === 'blank') UI.toast('오늘 운동 시간·컨디션·훈련·메모 중 하나만 남겨 주세요');
      /* bm-v1.149.0 — Day 18: 화면이 버튼을 잠그지만, 다른 길로 들어온 값도 같은 말로 */
      else if (res.reason === 'date') UI.toast('오늘 이후 날짜는 남길 수 없어요');
      else if (res.reason === 'minutes') UI.toast('운동 시간은 5~300분 사이로 적어 주세요');
      else if (res.reason === 'note') UI.toast('메모는 300자까지 적을 수 있어요');
    }
    return res;
  }

  /* ---------- 저장소 고르기 (v1.24) ----------
   * 기본은 Supabase 실시간 서버(서울). MY > 데이터 연결에서 구글 시트로 바꿀 수 있고,
   * 로그인 없이 둘러보기(guest)는 지금처럼 이 기기에만 저장합니다. */
  function makeApi(session) {
    var signed = !!(session && session.kind !== 'guest');
    var backend = BM.api.backendFor(session);
    if (backend === 'sheets' && signed) {
      var saved = BM.api.savedSession() || {};
      return BM.api.createSheets({ url: saved.url, token: saved.token });
    }
    var prof = (session && session.profile) || {};
    if (backend === 'supabase' && signed) {
      return BM.api.createSupabase({
        meKey: BM.auth.meKeyFor(session),
        /* 로그인 세션(access_token)을 실어 보내 본인 행 수정·삭제가 진짜 PATCH/DELETE로 통과하게 합니다 */
        token: BM.auth.accessToken,
        me: {
          email: session.email || '',
          nick: session.name || prof.nick || '',
          level: prof.level || '',
          discipline: prof.discipline || '',
          region: prof.region || '',
          club: prof.club || ''
        }
      });
    }
    var ident = signed ? {
      email: session.email || '',
      nick: session.name || prof.nick || '',
      level: prof.level || '',
      discipline: prof.discipline || '',
      region: prof.region || '',
      club: prof.club || ''
    } : null;
    return BM.api.createLocal({ latency: 120, rowsKey: BM.auth.rowsKeyFor(session), meKey: BM.auth.meKeyFor(session), me: ident });
  }

  /* MY > 데이터 연결: 서버(Supabase) ↔ 구글 시트 전환 */
  function switchBackend(kind) {
    if (!store) return Promise.resolve({ ok: false, message: '앱을 먼저 열어 주세요.' });
    var session = BM.auth.session();
    if (!session || session.kind === 'guest') {
      return Promise.resolve({ ok: false, needLogin: true, message: '로그인하면 실시간 서버에 연결돼요.' });
    }
    if (kind === 'sheets') {
      var saved = BM.api.savedSession();
      if (!saved || !saved.token || !saved.url) return Promise.resolve({ ok: false, needConnect: true, message: 'sheet' });
    }
    U.writeJSON(BM.api.BACKEND_KEY, kind === 'sheets' ? 'sheets' : 'supabase');
    var api = makeApi(session);
    store._replaceApi(api);
    U.writeJSON('bm_mode_v1', api.mode);
    return store.actions.reload().then(function () {
      if (api.mode === 'supabase') store.actions.listen();
      paintNetBar(store.state);
      return { ok: true, mode: api.mode };
    }).catch(function (err) {
      return { ok: false, mode: api.mode, message: (err && err.message) || '저장소를 바꾸지 못했어요.' };
    });
  }

  /* ---------- 실제 시트 연결 ---------- */
  function connectSheets(url, email, password, nick) {
    var api = BM.api.createSheets({ url: url });
    return api.login({ email: email, password: password, nick: nick, create: true }).then(function (res) {
      BM.auth.saveBridgeUrl(url);
      if (BM.auth.session()) BM.auth.signInEmailAccount({ email: email, name: (res.me && res.me.nick) || nick, token: res.token, source: 'sheets' });
      store._replaceApi(api);
      U.writeJSON('bm_mode_v1', 'sheets');
      U.writeJSON(BM.api.BACKEND_KEY, 'sheets');
      return store.actions.reload().then(function () {
        return { ok: true, me: res.me };
      });
    }).catch(function (err) {
      return { ok: false, message: (err && err.message) || '연결하지 못했어요.' };
    });
  }

  /* ---------- 계정 삭제(탈퇴) ----------
   * 1) 시트(서버)에 있는 내 기록 삭제 (브리지 deleteAccount, 본인 토큰 필요)
   * 2) 이 기기에 남은 세션·캐시·프로필·계정 기록 삭제
   * 3) 시작화면으로 돌아갑니다.
   * 서버 삭제가 실패하면 이 기기 데이터도 지우지 않습니다(반쪽 탈퇴 방지).
   */
  var ACCOUNT_LOCAL_KEYS = ['bm_queue_v1', 'bm_queue_dead_v1', 'bm_cache_v1', 'bm_mode_v1', 'bm_dedupe_v1', 'bm_seen_v1', 'bm_letter_seen_v1'];

  function wipeAccountLocal(sess) {
    if (!sess) return;
    U.storage.removeItem(BM.auth.rowsKeyFor(sess));
    ACCOUNT_LOCAL_KEYS.forEach(function (k) { U.storage.removeItem(k); });
    /* 초보자 4주 루틴 체크·표시 선택도 이 계정 것만 지웁니다 */
    if (BM.routine && BM.auth.meKeyFor) {
      U.storage.removeItem(BM.routine.keyFor(BM.auth.meKeyFor(sess)));
      U.storage.removeItem(BM.routine.prefKeyFor(BM.auth.meKeyFor(sess)));
    }
    var profiles = U.readJSON(BM.auth.PROFILE_KEY, {}) || {};
    var idKey = BM.auth.identityKey(sess);
    if (profiles[idKey]) {
      delete profiles[idKey];
      U.writeJSON(BM.auth.PROFILE_KEY, profiles);
    }
    if (sess.kind === 'email' && sess.email) {
      var accounts = U.readJSON(BM.auth.ACCOUNTS_KEY, {}) || {};
      var email = String(sess.email).toLowerCase();
      if (accounts[email]) {
        delete accounts[email];
        U.writeJSON(BM.auth.ACCOUNTS_KEY, accounts);
      }
    }
  }

  function deleteAccount() {
    var sess = BM.auth.session();
    if (!sess) return Promise.resolve({ ok: false, message: '로그인 정보가 없어요.' });
    if (!store) return Promise.resolve({ ok: false, message: '잠시 뒤 다시 시도해 주세요.' });
    return store.actions.deleteAccount().then(function (res) {
      if (!res || res.ok === false) {
        var msg = (res && res.message) || '탈퇴를 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        if (res && res.code === 'unauthorized') msg = '로그인 세션이 만료됐어요. 다시 로그인한 뒤 탈퇴해 주세요.';
        return { ok: false, message: msg };
      }
      wipeAccountLocal(sess);
      var guest = sess.kind === 'guest';
      var serverGone = !!(res && res.authDeleted);
      /* bm-v1.92.0 — 서버 계정이 이미 지워진 탈퇴라면 /auth/v1/logout 을 부르지 않습니다.
       * (부르면 403 user_not_found 만 남습니다) 기기 세션만 비우고 시작화면으로 돌아갑니다. */
      signOut(serverGone);
      UI.toast(guest ? '이 기기에 저장된 기록을 모두 지웠어요' : '탈퇴가 완료됐어요. 그동안 함께해서 즐거웠어요!');
      return { ok: true, removed: (res && res.removed) || 0, authDeleted: serverGone };
    }).catch(function (err) {
      return { ok: false, message: (err && err.message) || '탈퇴를 처리하지 못했어요.' };
    });
  }

  /* ---------- 시작화면(게이트) ---------- */
  function hideSplash() {
    if (splashGuard) { clearTimeout(splashGuard); splashGuard = null; }
    var sp = el('splash');
    if (!sp || splashOff) return;      /* showGate → enterApp처럼 두 번 불러도 한 번만 */
    splashOff = true;
    var left = SPLASH_MIN_MS - (Date.now() - splashShownAt);
    if (left > 0) {
      setTimeout(function () { sp.classList.add('is-off'); }, left);
    } else {
      sp.classList.add('is-off');
    }
  }

  function setNav(on) {
    var nav = el('tabbar');
    if (nav) nav.hidden = !on;
    if (!on) {
      var dm = el('dm');
      if (dm) { dm.hidden = true; dm.innerHTML = ''; }
      document.body.classList.remove('no-scroll');
    }
  }

  function showGate() {
    gated = true;
    currentTab = null;
    dmHist = false;
    /* 남아 있는 겹침 화면 기록을 정리합니다(탈퇴·로그아웃 뒤 뒤로 가기로 앱을 나가지 않게) */
    if (UI.overlay && UI.overlay.reset) UI.overlay.reset();
    document.body.classList.add('is-gate');
    document.body.classList.remove('is-onboarding');
    setNav(false);
    hideSplash();
    /* 시작화면은 특정 탭의 주소를 남기지 않습니다 (bm-v1.204.0 — OAuth 콜백 해시는 건드리지 않음) */
    if (location.hash && location.hash !== '#/' && !(BM.tabHash && BM.tabHash.isOAuthHash(location.hash))) {
      try { history.replaceState(null, '', '#/'); } catch (e) { /* 무시 */ }
    }
    var host = el('main');
    if (!host || !BM.views.start) return;
    BM.views.start.reset();
    BM.views.start.mount(host, {
      onDone: function () {
        var s = BM.auth.session();
        if (s) enterApp(s);
      }
    });
  }

  function showOnboarding(session) {
    gated = true;
    document.body.classList.add('is-onboarding');
    setNav(false);
    var host = el('main');
    if (!host) return;
    BM.views.start.mountOnboarding(host, {
      /* v1.56 — 지금 적용된 테마(me.theme.theme)를 넘겨 시작 화면의 '앱 분위기'에 미리 골라 둡니다 */
      theme: (store.state.me && store.state.me.theme && store.state.me.theme.theme) || 'th_def',
      onComplete: function (patch) {
        store.actions.saveProfile({
          nick: patch.nick, level: patch.level, discipline: patch.discipline,
          gender: patch.gender || '비공개',
          region: patch.region || '', club: patch.club || '',
          role: patch.role || ''
        });
        /* v1.56 — 시작에서 고른 앱 분위기(테마)를 저장소에 바로 반영합니다.
         *  MY › 테마와 같은 저장이라 하단 탭·모든 화면이 즉시 그 테마로 바뀝니다.
         *  bm-v1.57.0 — 테마는 모두 무료라 하트 확인 없이 그대로 적용됩니다. */
        var wantTheme = patch.theme || '';
        var nowTheme = (store.state.me && store.state.me.theme && store.state.me.theme.theme) || 'th_def';
        if (wantTheme && wantTheme !== nowTheme) store.actions.setTheme(wantTheme);
        /* v1.40 — 고른 유형에 맞춰 일지 첫머리를 준비합니다:
         *  초보는 4주 루틴을 켜고, 선수는 7대 훈련 기록을 기본으로 보여 줍니다. */
        var roleDef = BM.domain.roleById(patch.role);
        if (roleDef) {
          store.actions.setRoutinePref(roleDef.routine ? true : false);
          store.actions.setProPref(roleDef.pro ? true : null);
        }
        store.actions.saveMatchProfile({
          region: patch.region || '', level: patch.level, discipline: patch.discipline,
          club: patch.club || '', availability: '', experience: '', bio: '', avatar: '🏸',
          gender: patch.gender || '비공개'
        });
        BM.auth.markOnboarded(patch);
        /* v1.26 — 온보딩 값(급수·종목·지역)을 내 계정 행에도 반영 */
        if (BM.auth.hasSupabaseAuth()) BM.auth.ensureAccount({ nick: patch.nick, level: patch.level, discipline: patch.discipline, region: patch.region, club: patch.club });
        document.body.classList.remove('is-onboarding');
        setNav(true);
        store.actions.setTab('log');
        gated = false;
        paintChrome(store.state);
        mountView('log');
        if (BM.tabHash) BM.tabHash.sync('log');
        else { try { history.replaceState(null, '', '#/log'); } catch (e) { /* 무시 */ } }
        U.writeJSON('bm_seen_v1', true);
        UI.haptic(16);
        UI.toast(patch.nick + '님, 준비됐어요! ' + (roleDef
          ? (roleDef.id === 'beginner' ? '4주 루틴부터 같이 시작해요.'
            : roleDef.id === 'player' ? '7대 훈련으로 오늘을 남겨 보세요.'
              : roleDef.id === 'coach' ? '코치 탭에서 선수 피드백을 볼 수 있어요.'
                : '오늘 일지를 남겨 보세요.')
          : '오늘 일지를 남겨 보세요.'));
      }
    });
  }

  /* ---------- 앱 진입 ---------- */
  function enterApp(session) {
    gated = false;
    dmHist = false;          /* 새 저장소·계정에서는 겹침 기록을 새로 잡습니다 */
    document.body.classList.remove('is-gate');
    document.body.classList.remove('is-onboarding');
    setNav(true);
    /* bm-v1.182.0 — 스플래시는 '첫 화면이 다 그려진 뒤'에 걷습니다.
     *  예전에는 init() 전에 걷어서 스플래시 → 스켈레톤 → 본화면 순으로 화면이 두 번 그려졌고,
     *  그게 '들어갈 때 두 번 로딩되는' 것처럼 보였습니다.
     *  init()이 네트워크 지연 등으로 오래 걸릴 때만 2.5초 안전망이 스플래시를 걷습니다. */
    splashGuard = setTimeout(hideSplash, 2500);
    /* 진입 중에는 첫 화면을 .then 에서 한 번만 그립니다.
     * (init()이 ready 로 바뀌며 알리는 순간에도 그리면, 아래 mountView 와 겹쳐 같은 화면을 두 번 그립니다) */
    booting = true;
    /* 시작화면/온보딩 리스너를 떼어 냅니다(본문 클릭과 겹치지 않게) */
    if (BM.views.start && BM.views.start.unmount) BM.views.start.unmount();

    var api = makeApi(session);
    store = BM.store.createStore({ api: api });
    ctx = {
      store: store,
      actions: store.actions,
      saveLog: saveLogWithFeedback,
      goDrawerTab: drawerTab,
      connectSheets: connectSheets,
      switchBackend: switchBackend,
      deleteAccount: deleteAccount,
      repaint: repaint,
      refresh: repaint,
      signOut: signOut,
      auth: BM.auth,
      push: BM.push || null
    };
    BM.app.ctx = ctx;
    store.subscribe(onChange);

    var startRaw = (location.hash || '').replace('#/', '') || 'log';
    /* bm-v1.204.0 — OAuth 콜백 해시(#access_token=…·#error=…)는 탭으로 오해하지 않고 주소도 건드리지 않습니다 */
    if (BM.tabHash && BM.tabHash.isOAuthHash(location.hash)) startRaw = 'log';
    var startTab = tabAlias(startRaw);
    var startAliased = startTab !== startRaw;
    /* bm-v1.77.0 — 푸시 알림이 '#/chat/<방>' 으로 열어 준 경우: 채팅 목록 + 그 방까지 연다 */
    var startRoom = '';
    var roomHit = /^chat\/([A-Za-z0-9_-]{1,40})$/.exec(String(startTab));
    if (roomHit) { startRoom = roomHit[1]; startTab = 'matching'; startAliased = false; }
    if (!TABS.some(function (t) { return t.id === startTab; })) { startTab = 'log'; startAliased = false; }
    store.state.ui.tab = startTab;
    /* 줄여 쓴 주소(#/match)는 매칭 탭으로 열고, 주소도 정식 이름으로 맞춥니다.
     * bm-v1.204.0 — OAuth 해시는 덮어쓰지 않고, 겹침 기록(bmOverlay)이 있으면 그대로 보존합니다. */
    if (startAliased && !(BM.tabHash && BM.tabHash.isOAuthHash(location.hash))) {
      if (BM.tabHash && history.state && history.state.bmOverlay) BM.tabHash.sync(startTab);
      else {
        try { history.replaceState(null, '', '#/' + startTab); } catch (e) { /* 무시 */ }
      }
    }

    store.actions.init().then(function () {
      if (!store) { booting = false; return; }
      /* bm-v1.59.0 — 구글 로그인 때 받은 토큰이 앱보다 늦게 도착한 경우,
       * 401로 대기열에 남은 첫 저장을 한 번 더 보냅니다(js/auth.js takeSyncRetry). */
      if (BM.auth.takeSyncRetry && BM.auth.takeSyncRetry() && store.state.queue && store.state.queue.length) {
        store.actions.retrySync();
      }
      paintChrome(store.state);
      paintDm(store.state);
      /* v1.24 — 실시간 서버면 시작하자마자 구독합니다(온보딩 중에도 쌓임) */
      if (store.state.mode === 'supabase') store.actions.listen();
      var s = BM.auth.session();
      if (BM.auth.needsOnboarding(s, store.state.me)) {
        booting = false;
        showOnboarding(s);
        hideSplash();          /* 온보딩 첫 화면이 그려진 뒤에 걷습니다 */
        return;
      }
      mountView(store.state.ui.tab);
      booting = false;
      if (startRoom) {
        var thread = (store.state.data.threads || []).filter(function (x) { return String(x.roomId) === startRoom; })[0];
        if (thread) {
          store.actions.openChats();
          store.actions.openChat(startRoom, thread.other || '');
        }
      }
      paintNetBar(store.state);
      /* 첫 화면이 다 그려졌습니다 — 이제 스플래시를 걷어야 스켈레톤이 보이지 않습니다. */
      hideSplash();
      startWatchers();
      resumePush();
      if (store.state.syncError) UI.toast(store.state.syncError, 'error');
      if (!U.readJSON('bm_seen_v1', false)) welcome();
      /* bm-v1.121.0 — 앱에 들어오면 새 1:1 매칭 요청을 편지지로 한 번 띄웁니다.
       *  데이터가 다 실리고 첫 화면이 그려진 뒤(1.1초)에, 다른 시트·온보딩이 떠 있으면
       *  그게 끝난 뒤에(views/letterfly.js 가 잠시 미룹니다) 가장 최근 1건만 보여 줍니다. */
      setTimeout(function () {
        if (!store || !BM.letterFly) return;
        BM.letterFly.maybeShow(ctx);
      }, 1100);
    });
  }

  /* ---------- 계정 전환 ----------
   * skipRemote: 서버 계정이 이미 없는 경우(탈퇴 직후) — 서버 로그아웃 요청을 건너뜁니다. */
  function signOut(skipRemote) {
    var sess = BM.auth.session();
    if (store) store.actions.stopListening();
    if (BM.letterFly && BM.letterFly.reset) BM.letterFly.reset();
    if (sess && sess.kind !== 'guest') {
      var saved = BM.api.savedSession();
      if (saved && saved.url && saved.token) {
        try { BM.api.createSheets({ url: saved.url, token: saved.token }).logout(); } catch (e) { /* 무시 */ }
      }
      U.storage.removeItem(BM.api.SESSION_KEY);
    }
    if (skipRemote && BM.auth.signOutLocal) BM.auth.signOutLocal();
    else BM.auth.signOut();
    var dm = el('dm');
    if (dm) { dm.hidden = true; dm.innerHTML = ''; }
    store = null;
    ctx = null;
    BM.app.ctx = null;
    showGate();
  }

  function welcome() {
    U.writeJSON('bm_seen_v1', true);
    var sess = BM.auth.session();
    var guest = !sess || sess.kind === 'guest';
    UI.openSheet({
      title: (guest ? '체험 모드로 시작해요' : '준비가 끝났어요') + ' 🏸',
      body: '<p class="sheet__text">' + (guest
          ? '이 기기에만 저장돼요. 일지를 저장하면 <b>AI가 드릴과 이번 주 루틴</b>을 만들어 줘요.'
          : '<b>' + U.esc((sess && sess.name) || '회원') + '</b>님, 오늘 일지부터 남겨 보세요.') + '</p>' +
        '<button class="btn btn--primary btn--big mt16" data-close>일지 쓰러 가기</button>'
    });
  }

  /* 보상형 광고 결과 훅 (모바일 앱 WebView)
   *  window.BM.app.onRewardAdResult(ok, adUnit, txId)
   *  · 거래 ID(txId)를 그대로 js/ads.js 로 넘깁니다 — 같은 시청 건이 두 번 적립되지 않게.
   *    (BM.ads.onRewardAdResult 가 기다리는 재생에 결과를 넘기거나 바로 지급합니다) */
  function onRewardAdResult(rewarded, adUnit, txId) {
    if (BM.ads && typeof BM.ads.onRewardAdResult === 'function') {
      return BM.ads.onRewardAdResult(rewarded, adUnit, txId);
    }
    var resolve = BM.app && BM.app.pendingRewardAd;
    if (BM.app) BM.app.pendingRewardAd = null;
    if (typeof resolve === 'function') {
      resolve({ rewarded: !!rewarded, adUnit: adUnit || 'heart_reward', txId: txId || '' });
    } else if (rewarded && store) {
      store.actions.watchAd({ verified: true, adUnit: adUnit, txId: txId || '' });
    }
  }

  /* ---------- 서비스워커 ----------
   * bm-v1.182.0 — 새 버전이 활성화돼도 지금 보고 있는 화면을 새로고침하지 않습니다.
   *  예전에는 controllerchange에서 location.reload()를 불러, 새 버전을 배포한 날에는
   *  앱을 열자마자 스플래시가 한 번 더 뜨며 '두 번 로딩'처럼 보였습니다.
   *  sw.js는 화면(HTML)·코드(JS)·스타일(CSS)을 네트워크 우선으로 받으므로, 새 워커는
   *  조용히 제어권만 넘겨받고 새 화면은 다음에 앱을 열 때 자연스럽게 반영됩니다.
   *  (그래서 새로고침 뒤에 남던 스플래시·편지지·입력 중 화면도 함께 없어졌습니다) */
  function noteNewVersion() {
    /* 화면에는 알리지 않고, 점검·테스트가 확인할 수 있게 표시만 남깁니다. */
    try { document.documentElement.setAttribute('data-sw-fresh', '1'); } catch (e) { /* 무시 */ }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      /* 첫 설치 때는 제어자가 없었다가 생기는 것뿐이므로 그대로 넘어갑니다.
       * 그 뒤의 controllerchange = 새 버전이 넘어온 순간 — 새로고침 없이 표시만 남깁니다. */
      if (!hadController) { hadController = true; return; }
      noteNewVersion();
    });
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function activate(worker) {
        if (!worker) return;
        try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* 무시 */ }
      }
      /* 이미 대기 중인 새 버전이 있으면 바로 넘깁니다 */
      if (reg.waiting && navigator.serviceWorker.controller) activate(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', function () {
          if (next.state === 'installed' && navigator.serviceWorker.controller) activate(next);
        });
      });
      /* 앱으로 돌아올 때마다 새 버전을 확인합니다 */
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState !== 'visible') return;
        try { reg.update(); } catch (e) { /* 무시 */ }
      });
    }).catch(function () { /* 오프라인 캐시는 없어도 동작 */ });
  }

  /* ---------- 하단 탭/해시 (한 번만 연결) ---------- */
  /* bm-v1.182.0 — 손가락이 탭에 닿는 순간(pointerdown) 그 탭을 먼저 켭니다.
   *  화면을 다 그린 뒤에 불이 켜지던 때보다 '눌렸다'는 느낌이 먼저 오고,
   *  화면 전환 자체는 예전처럼 click에서 합니다(상태는 언제나 click이 정답입니다). */
  function lightTab(id) {
    var nav = el('tabbar');
    if (!nav) return;
    Array.prototype.forEach.call(nav.querySelectorAll('[data-tab]'), function (b) {
      var on = b.getAttribute('data-tab') === id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  function bindChrome() {
    /* bm-v1.198.0 — 2026-12-17 전 기능 10회 점검에서 발견:
     *  매칭을 수락하면 1:1 대화방이 바로 열리는데(편의 기능), 그 상태에서 아래 탭을 누르면
     *  머리글만 '커뮤니티'로 바뀌고 대화 화면이 그대로 덮여 있었습니다(아래 탭 줄까지 가려
     *  탭을 옮겼는데 화면이 그대로인 것처럼 보였습니다). 탭을 옮길 때는 대화를 먼저 닫고,
     *  대화를 닫는 겹침 기록의 back이 끝난 뒤에 옮길 탭을 적용합니다(아래 탭에서 고른 탭이
     *  back의 옛 hash 에 되돌려지지 않게 — 서랍 바로가기와 같은 방식). */
    var navAfterChat = null;

    function applyChatNav() {
      var id = navAfterChat;
      navAfterChat = null;
      if (!id || !store) return;
      store.actions.setTab(id);
      if (BM.tabHash) BM.tabHash.sync(id);
      else { try { history.replaceState(null, '', '#/' + id); } catch (e) { /* 무시 */ } }
      setTimeout(function () { if (store) store.actions.touchActivity(); }, 0);
    }

    /* 대화가 열려 있었으면 닫고 '나중에 옮길 탭'을 적어 둡니다. 닫을 게 없었으면 false */
    function leaveChatForTab(id) {
      if (!store || !store.state || !store.state.ui) return false;
      if (!store.state.ui.chatOpen) return false;
      navAfterChat = id;
      store.actions.closeChats();
      /* back이 오지 않는 경우(겹침 기록이 없을 때)를 대비해 한 박자 뒤에 마저 적용 */
      setTimeout(function () { if (navAfterChat) applyChatNav(); }, 420);
      return true;
    }

    var nav = el('tabbar');
    if (nav) {
      nav.addEventListener('pointerdown', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-tab]') : null;
        if (!btn || !store || gated) return;
        lightTab(btn.getAttribute('data-tab'));
      }, { passive: true });
      /* 탭을 짚었다가 손을 옆으로 미뤄 취소되면 원래 탭으로 돌립니다 */
      nav.addEventListener('pointercancel', function () {
        if (store && !gated) paintChrome(store.state);
      });
      nav.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-tab]');
        if (!btn || !store || gated) return;
        var id = btn.getAttribute('data-tab');
        UI.haptic(6);
        if (leaveChatForTab(id)) return;      /* 대화를 닫은 back 뒤에 옮깁니다 */
        store.actions.setTab(id);
        /* '마지막 활동' 기록은 새 화면을 그린 다음 틱에 남깁니다.
         * (같은 순간에 부르면 방금 그린 화면을 한 번 더 계산하게 됩니다) */
        setTimeout(function () { if (store) store.actions.touchActivity(); }, 0);
      });
    }
    var heartsBtn = el('hdrHearts');
    if (heartsBtn) heartsBtn.addEventListener('click', function () {
      if (!store || gated) return;
      if (leaveChatForTab('my')) return;
      store.actions.setTab('my');
    });

    /* bm-v1.82.0 — 상단 '매칭 ON / 휴식 중' 배지: 체육관 지도의 내 상태 카드로 */
    var matchPill = el('matchPill');
    if (matchPill) matchPill.addEventListener('click', function () {
      if (!store || gated) return;
      UI.haptic(6);
      if (BM.views && BM.views.gyms) BM.views.gyms.open(ctx);
    });

    /* bm-v1.80.0 — 상단 오른쪽 미니 라켓: 꾸미기 시트 */
    var racketBtn = el('hdrRacket');
    if (racketBtn) racketBtn.addEventListener('click', function () {
      if (!store || gated) return;
      UI.haptic(6);
      if (BM.racketcustom) BM.racketcustom.openSheet(ctx);
    });

    /* 상단 오른쪽 채팅(DM) 아이콘 */
    var chatBtn = el('hdrChat');
    if (chatBtn) chatBtn.addEventListener('click', function () {
      if (!store || gated) return;
      UI.haptic(6);
      /* 알림을 켜 둔 사람이 채팅을 처음 열 때 브라우저 알림 권한을 자연스럽게 물어봅니다 */
      if (notifEnabled()) askNotifyPermission();
      if (store.state.ui.chatOpen) store.actions.closeChats();
      else store.actions.openChats();
    });

    /* 새 소식 배너 — 누르면 해당 방·받은 요청으로, X를 누르면 닫습니다 */
    var notif = el('notifbar');
    if (notif) notif.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-notif-close]')) { ev.preventDefault(); hideNotify(); return; }
      if (ev.target.closest('[data-notif-open]')) {
        ev.preventDefault();
        if (store) openNotifItem(notifItemOf(store.state));
      }
    });

    /* 안드로이드 뒤로 가기: 시트를 닫은 back이면 채팅은 그대로 두고,
     * 채팅이 열려 있으면 채팅만 닫습니다 */
    window.addEventListener('popstate', function () {
      if (UI.backClosedSheet && UI.backClosedSheet()) return;
      /* 서랍 바로가기 — 서랍을 닫은 back이 끝난 뒤에 옮길 탭을 적용합니다 */
      if (navAfterDrawer) { applyDrawerNav(); return; }
      if (store && store.state.ui.chatOpen) {
        /* dmHist 는 paintDm 의 dmPopHistory 가 정리합니다(겹침 기록 깊이도 함께) */
        store.actions.closeChats();
      }
    });

    window.addEventListener('hashchange', function () {
      if (!store || gated) return;
      /* bm-v1.204.0 — OAuth 콜백 해시(#access_token=…·#error=…)는 탭으로 오해하지 않습니다 */
      if (BM.tabHash && BM.tabHash.isOAuthHash(location.hash)) return;
      var raw = (location.hash || '').replace('#/', '');
      var id = tabAlias(raw);
      if (!TABS.some(function (t) { return t.id === id; })) return;
      /* 대화를 닫은 back 이면 옛 hash 로 탭을 되릴지 않고, 고른 탭을 적용합니다 */
      if (navAfterChat) { applyChatNav(); return; }
      store.actions.setTab(id);
      /* #/match 처럼 줄여 쓴 주소도 정식 주소로 바꿔 둡니다(같은 탭에 머무는 경우 포함) */
      if (id !== raw) {
        if (BM.tabHash) BM.tabHash.sync(id);
        else { try { history.replaceState(null, '', '#/' + id); } catch (e) { /* 무시 */ } }
      }
    });
  }

  /* ---------- 체육관 이름 → 지도 (어느 화면에서든) ----------
   * 프로필·모집글의 체육관 이름을 누르면 지도 화면이 그 체육관을 가운데 두고 열립니다.
   * 캡처 단계에서 먼저 받아, 글 카드가 통째로 누르는 시트(프로필·편지)가 같이 열리지 않게 합니다. */
  function bindGymLinks() {
    if (typeof document === 'undefined') return;
    document.addEventListener('click', function (ev) {
      var node = ev.target && ev.target.closest ? ev.target.closest('[data-gym-open]') : null;
      /* bm-v1.132.0 — 후기에 직접 적은 체육관 이름(120곳 목록에 없는 곳)도
       * 지도 검색을 그 이름으로 열고 그 곳 후기를 모아 보여 줍니다. */
      var rv = !node && ev.target && ev.target.closest ? ev.target.closest('[data-gym-review-open]') : null;
      if (!node && !rv) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (!BM.app.ctx || !BM.views || !BM.views.gyms) return;
      UI.haptic(6);
      if (node) BM.views.gyms.openVenue(BM.app.ctx, node.getAttribute('data-gym-open'));
      else BM.views.gyms.openReview(BM.app.ctx, rv.getAttribute('data-gym-review-open'));
    }, true);
  }

  /* ---------- 실시간 푸시 알림 (bm-v1.57.0) ----------
   * 서비스워커(sw.js)가 푸시를 받아 알림을 띄우고, 알림을 누르면:
   *   · 앱 창이 이미 열려 있으면 postMessage로 그 화면으로 이동
   *   · 아니면 openWindow('./#/matching') 처럼 해시를 붙여 새로 엽니다(startTab이 그 탭으로).
   * Firebase 키가 연결돼 있고 스위치를 켜 둔 사람은 앱을 열 때마다 조용히 다시 구독합니다. */
  function bindPushRoute() {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
    if (typeof navigator.serviceWorker.addEventListener !== 'function') return;
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var data = ev.data || {};
      if (!data || data.type !== 'BM_PUSH_OPEN') return;
      if (BM.push && BM.push.go) BM.push.go(data.url, BM.app.ctx);
    });
  }

  function resumePush() {
    if (!store || !BM.push) return;
    /* bm-v1.77.0 — 이 기기에 저장된 푸시 토큰을 서버에 다시 맞춥니다(재로그인·계정 변경 대비) */
    if (BM.push.syncToken) {
      try { BM.push.syncToken().catch(function () { /* 서버가 아직 없으면 조용히 */ }); } catch (e) { /* 무시 */ }
    }
    if (!BM.push.autoEnable) return;
    var prefs = store.state.prefs || {};
    if (prefs.push !== true) return;
    BM.push.autoEnable(prefs).catch(function () { /* 키가 없거나 지원 안 하면 조용히 */ });
  }

  /* ---------- 시작 ---------- */
  function boot() {
    bindChrome();
    bindNetBar();
    bindKeyboardScroll();
    bindGymLinks();
    bindPushRoute();
    /* bm-v1.77.0 — 스토어 앱(TWA·웹뷰)이 푸시 토큰을 넘길 통로(window.ShuttlixPush)를
     * 로그인·온보딩보다 먼저 열어 둡니다. 앱이 언제 토큰을 넘겨도 받을 수 있게. */
    if (BM.push && BM.push.installBridge) BM.push.installBridge();
    /* 비밀번호 재설정 메일 링크로 돌아온 경우(#access_token=…&type=recovery):
       세션을 먼저 받아 두고 시작화면에서 새 비밀번호를 정하게 합니다. */
    var ready = BM.auth.bootstrapRecovery ? BM.auth.bootstrapRecovery() : Promise.resolve(null);
    Promise.resolve(ready).catch(function () { return null; }).then(function (rec) {
      var sess = BM.auth.session();
      if (sess) enterApp(sess);
      else showGate();
      if (rec && rec.recovery) {
        UI.toast('새 비밀번호를 정해 주세요');
        if (BM.views.start && BM.views.start.openRecovery) BM.views.start.openRecovery();
      }
    });
    registerSW();
  }

  /* bm-v1.82.0 — 내 상태(매칭 ON/휴식 중)를 바꾼 화면이 헤더 배지를 바로 다시 그리게 */
  function paintChromeNow() { if (store && store.state && !gated) paintChrome(store.state); }

  BM.app = { boot: boot, repaint: repaint, paintChrome: paintChromeNow, TABS: TABS, ctx: ctx, onRewardAdResult: onRewardAdResult, pendingRewardAd: null, signOut: signOut, netBarText: netBarText, version: 'v1.237.0' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
