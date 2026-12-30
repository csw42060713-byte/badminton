/* ============================================================
 * views/gyms.js — 체육관 지도 화면 (지도 + 자주 가는 체육관)
 *
 *  어디서 열리나
 *   · 1:1 매칭 > 찾기 맨 위 '체육관 지도' 카드
 *   · 커뮤니티 '게스트 모집'의 '어디 체육관' 칸 옆 '지도에서 고르기'
 *
 *  무엇을 하나
 *   · 지도를 열면 전국 배드민턴 체육관 120곳이 처음부터 핀으로 찍혀 있습니다(v1.44.0).
 *   · 권역 칩(전체·서울·경기·인천·강원·제주·충청·전라·경상)과 검색창으로 원하는 지역을
 *     바로 좁혀 볼 수 있습니다(칩을 누르면 그 권역에 맞춰 지도도 이동).
 *   · 핀·카드의 별을 눌러 '자주 가는 체육관'을 등록/해제하면 이 기기에 저장됩니다.
 *     (계정마다 따로 · 서버로 보내지 않음)
 *   · '즐겨찾기만 보기'로 지도와 목록을 즐겨찾기만 남겨 볼 수 있습니다.
 *   · 카드의 '주 체육관으로'는 MY 프로필의 주 체육관 이름을 채웁니다.
 *   · '내 위치 기준'을 누르면 위치를 한 번만 받아 내 위치에서 가까운 순으로 정렬하고
 *     카드에 '약 X.X km'를 붙이며 지도를 내 위치 쪽으로 옮깁니다.
 *     위치를 거부하거나 위치를 못 쓰는 환경에서는 조용히 기본 목록을 그대로 보여 줍니다.
 *   · open(ctx, { focus: id }) / openVenue(ctx, id)는 그 체육관을 지도 가운데 두고
 *     이름·동네·주소·코트 수를 맨 위에 띄웁니다. 커뮤니티 모집글·MY·매칭 프로필의
 *     체육관 이름(data-gym-open)을 눌렀을 때 이 화면으로 이어집니다.
 *   · open(ctx, { onPick })은 '체육관 고르기'입니다 — 고른 곳을 onPick(v)로 돌려주고,
 *     고르는 화면에서는 검색·권역 → 목록 → 지도 순으로 올리고 관계없는 카드를 접습니다.
 *     닫힐 때(고르기·취소·뒤로 가기)는 onClose()로 알려 약속 잡기 시트가 돌아옵니다
 *     (12/12 12:00 점검).
 *
 *  내 집 반경 5km · 동네 동호인 · 운동 상태 (2026-11-21 추가, js/nearby.js)
 *   · '내 집'을 기준으로 반경 5km 원을 지도에 그리고, 그 안의 동호인을 사람 아이콘으로 찍습니다.
 *     내 집은 '내 집 바꾸기'(현재 위치·동네 프리셋·지도에서 찍기)로 이 기기에만 저장합니다.
 *   · 사람마다 파란 불: 지금 운동 중이거나 운동 가능 시간이면 켜지고,
 *     운동이 끝났거나 운동 가능 시간이 아니면 꺼집니다.
 *   · 내 상태 카드에서 '운동 중'·'지금 운동 가능'을 켜고 끄고, 운동 가능 시간대를 고릅니다.
 *   · 지도 안에서 게스트 모집 글을 보고, 그 자리에서 모집 글을 올릴 수 있습니다.
 *
 *  동네 동호인 → 바로 매칭·대화 (2026-11-23 저녁 사용성 점검)
 *   · 전에는 사람을 누르면 지도만 옮기고 "정하늘 · 운동 가능 시간" 토스트만 떴습니다.
 *   · 이제 누른 사람 아래에 '선택한 동호인' 카드가 열리고, 그 자리에서
 *       매칭 요청  → 매칭 탭의 프로필 시트(하트·편지지 흐름 그대로)
 *       1:1 채팅   → 이미 대화할 수 있는 사이(친구·매칭 성사·승인 코치)일 때
 *       프로필 보기 → 그 사람 카드(지도 화면 안) / 실제 프로필이면 매칭 프로필 시트
 *     로 이어집니다. 매칭 탭의 함수(js/views/matching.js)를 그대로 재사용합니다.
 *   · 지도에 보이는 예시 동호인은 실제 계정이 없으므로, 카드에서 그 사실을 밝히고
 *     '매칭에서 동호인 찾기'로 보냅니다(없는 요청을 보내지 않습니다).
 *
 *  오프라인·타일 실패
 *   · Leaflet 을 못 불러오면 좌표를 % 위치로 계산한 핀 지도를 그립니다(핀·카드 그대로).
 *   · 타일만 실패하면 지도 바탕에 안내 한 줄을 띄우고 핀은 그대로 둡니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, UI = BM.ui, D = BM.domain;

  function G() { return BM.gyms; }
  function N() { return BM.nearby; }

  /* 파란 불 색 — 앱 테마와 상관없이 '운동 중·운동 가능'을 같은 색으로 읽게 합니다 */
  var LIVE = '#3b82f6';

  var page = null;             /* 지금 열린 화면 DOM */
  var ctxRef = null;
  var optsRef = {};            /* { onPick, now } */
  var model = {
    scope: 'guest', onlyFav: false, query: '', region: 'all', club: '', geo: null, geoState: 'idle', focus: '',
    home: null, posts: [], profiles: [], now: null,
    onlyLit: false, recruitOpen: false, draft: null, pickHome: false, person: '',
    peopleAll: false,       /* '동네 동호인'에서 5km 밖까지 전국으로 펼쳤는지 (2026-12-30 12:00 점검 ③) */
    farOpen: false,          /* '그 밖 N건'을 펼쳤는지 (2026-12-10 12:00 점검) */
    radiusAll: false,       /* 목록에 전국을 다 펼쳤는지 (2026-12-06 점심 점검 ①) */
    suggestOpen: false      /* 검색 후보 목록이 열려 있는지 (bm-v1.82.0) */
  };
  var map = null;              /* Leaflet 지도 */
  var markerLayer = null;
  var meLayer = null;          /* 내 위치 점 */
  var homeLayer = null;        /* 내 집 점 + 반경 5km 원 */
  var peopleLayer = null;      /* 동네 동호인 */
  var routeLayer = null;       /* 내 위치 → 고른 체육관 경로선 · 방향 화살표 (bm-v1.82.0) */
  var histHeld = false;
  var tileBroken = false;

  /* ---------- HTML 조각 ---------- */
  function star(fav) { return fav ? '★' : '☆'; }

  /* 프로필·모집글의 체육관 이름 → 지도로 이어지는 작은 링크.
   * 등록된 체육관과 이어지지 않으면 빈 문자열을 돌려주고, 부르는 쪽이 글자만 보여 줍니다. */
  function gymLink(name) {
    if (!name) return '';
    var v = G().matchVenue(name);
    if (!v) return '';
    return '<button type="button" class="gymlink" data-gym-open="' + U.esc(v.id) + '"' +
      ' aria-label="' + U.esc(v.name + ' ' + v.area + ' · 지도에서 보기') + '">' +
      UI.icon('pin') + '<span>' + U.esc(String(name)) + '</span><i>지도</i></button>';
  }

  /* 이름이 등록된 체육관과 이어지면 링크, 아니면 글자 그대로 */
  function linkOrText(name) {
    if (!name) return '';
    return gymLink(name) || U.esc(String(name));
  }

  /* 커뮤니티 '🏟️ 체육관 후기'의 체육관 이름 — 목록(120곳)에 없어도 후기로 모아 볼 수 있게 (bm-v1.132.0)
   *  · 목록에 있는 곳: 지금처럼 지도 핀(주소·코트 수)으로
   *  · 목록에 없는 곳: 누르면 지도 검색이 이 이름으로 열리고, 그 이름의 후기들이 한 카드에 모입니다 */
  function reviewLink(name) {
    var n = String(name == null ? '' : name).trim();
    if (!n) return '';
    if (gymLink(n)) return gymLink(n);
    return '<button type="button" class="gymlink" data-gym-review-open="' + U.esc(n) + '"' +
      ' aria-label="' + U.esc(n + ' 후기를 지도에서 모아 보기') + '">' +
      UI.icon('pin') + '<span>' + U.esc(n) + '</span><i>후기</i></button>';
  }

  /* 받침에 따라 '을/를', '으로/로'를 골라 '을(를)' 같은 어색한 표기를 없앱니다 */
  function hasBatchim(word) {
    var s = String(word || '');
    var code = s.charCodeAt(s.length - 1);
    if (!(code >= 0xac00 && code <= 0xd7a3)) return false;
    return (code - 0xac00) % 28 !== 0;
  }
  function eul(word) { return word + (hasBatchim(word) ? '을' : '를'); }

  function favSectionHtml(m) {
    var favs = G().favorites(m.scope);
    var items = favs.map(function (id) { return G().get(id); }).filter(Boolean);
    var body;
    if (items.length) {
      body = '<div class="chips gymfav__chips">' + items.map(function (v) {
        return '<button type="button" class="gymchip" data-gym-jump="' + U.esc(v.id) + '">' +
          '<b>★</b>' + U.esc(v.name) + '</button>';
      }).join('') + '</div>';
    } else {
      body = '<p class="gymfav__empty">' + UI.icon('pin') +
        '<span>카드나 핀의 <b>☆</b>를 누르면 여기에 모여요.</span></p>';
    }
    return '<section class="gymfav">' +
      '<div class="gymfav__head"><h3>자주 가는 체육관</h3>' +
      (items.length ? '<span class="pill pill--ok">' + items.length + '곳</span>' : '') + '</div>' +
      body + '</section>';
  }

  /* ---------- 내 위치 기준 (가까운 순) ----------
   * 위치는 이 버튼을 눌렀을 때 한 번만 받고, 서버로 보내지 않습니다. */
  function geoHtml(m) {
    var on = !!m.geo;
    var busy = m.geoState === 'locating';
    var label = busy ? '위치 확인 중…' : (on ? '가까운 순' : '내 위치 기준');
    var note = on
      ? '내 위치에서 가까운 순 · 해제하려면 한 번 더'
      : (m.geoState === 'off' ? '위치를 허용하면 가까운 순으로 보여 드려요' : '허용하면 가까운 곳부터 보여 드려요');
    return '<div class="gymgeo" data-gymgeo>' +
      '<button type="button" class="gymgeo__b' + (on ? ' is-on' : '') + '"' +
      ' data-gym-geo aria-pressed="' + (on ? 'true' : 'false') + '"' + (busy ? ' disabled' : '') + '>' +
      UI.icon('target') + label + '</button>' +
      '<span class="gymgeo__n">' + U.esc(note) + '</span></div>';
  }

  /* 모집글·프로필에서 체육관 이름을 눌러 들어왔을 때 맨 위에 띄우는 요약 */
  function focusHtml(m) {
    var v = m.focus ? G().get(m.focus) : null;
    if (!v) return '';
    var meta = [v.area, v.courts ? '코트 ' + v.courts + '면' : ''].filter(Boolean).join(' · ');
    return '<section class="gymfocus" data-gym-focuscard="' + U.esc(v.id) + '">' +
      '<div class="gymfocus__t">' +
      '<span class="pill pill--ok">지도에서 찾은 체육관</span>' +
      '<h3>' + U.esc(v.name) + '</h3>' +
      '<p class="gymfocus__meta">' + U.esc(meta) + '</p>' +
      (v.addr ? '<p class="gymfocus__row">' + UI.icon('pin') + '<span>' + U.esc(v.addr) + '</span></p>' : '') +
      (v.hours ? '<p class="gymfocus__row">' + UI.icon('clock') + '<span>' + U.esc(v.hours) + '</span></p>' : '') +
      '</div>' +
      '<button type="button" class="linkbtn gymfocus__all" data-gym-focus-clear>전체 지도</button>' +
      '</section>';
  }

  /* ============================================================
   * 내 집 · 반경 5km 동네 동호인 · 운동 상태 (2026-11-21)
   * ============================================================ */
  function nowOf(m) {
    if (m && m.now instanceof Date) return m.now;
    if (m && typeof m.now === 'string') {
      var d = new Date(m.now);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  }

  function homeOf(m) { return (m && m.home) || N().home(m && m.scope, m && m.profile); }

  /* 내 집을 따로 정하지 않았을 때 기준으로 삼을 프로필 — 내 매칭 카드의 주 체육관·동네가
   * 먼저고, 없으면 계정 프로필(me)의 주 체육관·지역입니다(2026-12-19 12:00 점검 ②). */
  function homeProfileOf(state, scope) {
    var me = (state && state.me) || {};
    var key = scope || me.key || '';
    var card = ((state && state.data && state.data.matchProfiles) || []).filter(function (p) {
      return p && p.userKey === key;
    })[0] || null;
    return {
      club: (card && card.club) || me.club || '',
      region: (card && card.region) || me.region || ''
    };
  }

  /* 목록 정렬에 쓰는 '내 집' — 예시 기준점(망원동)도 기준 위치로 씁니다.
   * 2026-12-02 점검: '내 집 · 망원동'(예시)을 잡아 둔 상태에서 목록이 등록 순(광장동부터)으로
   * 남아 가까운 구장이 맨 아래에 묻혔습니다. 이제 기준점이 있으면 늘 가까운 순으로 정렬합니다. */
  function sortHome(m) {
    return homeOf(m) || null;
  }

  function lamp(live) { return '<i class="lamp' + (live ? ' lamp--live' : '') + '" aria-hidden="true"></i>'; }

  function initial(name) {
    var s = String(name == null ? '' : name).trim();
    return s ? s.charAt(0) : '?';
  }

  /* 켜고 끄는 스위치 — MY의 스위치와 같은 동작(role="switch") */
  function switchHtml(label, on, attr) {
    return '<button type="button" class="mswitch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' +
      (on ? 'true' : 'false') + '" ' + attr + ' aria-label="' + U.esc(label) + ' ' + (on ? '끄기' : '켜기') + '">' +
      '<i aria-hidden="true"></i><span>' + U.esc(label) + '</span></button>';
  }

  function rangesHtml(st) {
    /* 한 번에 하나만 눌린 상태로 그립니다 — 요일까지 같은 프리셋 하나만 is-on */
    var cur = N().rangeOf(st);
    return N().RANGES.map(function (r) {
      var on = !!cur && cur.id === r.id;
      return '<button type="button" class="mchip' + (on ? ' is-on' : '') + '" data-mystat-range="' +
        U.esc(r.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(r.label) + '</button>';
    }).join('');
  }

  /* 내 상태 카드 — 지금 내 불이 켜졌는지, 왜 켜졌는지(운동 중 / 운동 가능 시간) */
  function myStatHtml(m) {
    var st = N().myStatus(m.scope);
    var status = N().statusOf(N().meAsPerson(st), nowOf(m));
    return '<section class="mystat' + (status.lit ? ' is-lit' : '') + '" data-gymmystat>' +
      '<div class="mystat__top">' +
      '<span class="mystat__lamp">' + lamp(status.lit) + '</span>' +
      '<div class="mystat__t"><b>내 상태 · ' + (status.lit ? '파란 불 켜짐' : '불 꺼짐') + '</b>' +
      '<p data-mystat-line>' + U.esc(status.label) + (status.range ? ' · ' + U.esc(status.range) : '') + '</p></div>' +
      '<span class="mystat__pill" data-mystat-pill>' + U.esc(status.lit ? '켜짐' : '꺼짐') + '</span>' +
      '</div>' +
      '<div class="mystat__sw">' +
      switchHtml('운동 중', !!st.working, 'data-mystat-work') +
      switchHtml('지금 운동 가능', !!st.freeNow, 'data-mystat-free') +
      '</div>' +
      '<div class="mystat__ranges" data-mystat-ranges>' + rangesHtml(st) + '</div>' +
      '</section>';
  }

  /* 내 집(기준 위치) 줄 — 반경 5km 원의 중심 */
  function homeRowHtml(m) {
    var h = homeOf(m);
    var label = (h && h.label) || '기준 위치';
    var auto = !!(h && !h.demo && (h.basis === 'club' || h.basis === 'region'));
    var badge = h && h.demo ? '<span class="gymhome__demo">예시</span>'
      : (auto ? '<span class="gymhome__auto" data-home-basis="' + U.esc(h.basis) + '">' +
        (h.basis === 'club' ? '주 체육관 기준' : '프로필 동네 기준') + '</span>' : '');
    var sub = auto && h.basis === 'club' && h.venueName
      ? '주 체육관 <b>' + U.esc(h.venueName) + '</b> 근처 · 반경 <b>5km</b>'
      : (auto ? '프로필 지역 기준 · 반경 <b>5km</b>' : '이 집 반경 <b>5km</b> · 지도에 원으로 표시');
    return '<section class="gymhome' + (auto ? ' is-auto' : '') + '" data-gymhome>' +
      '<span class="gymhome__ic" aria-hidden="true">🏠</span>' +
      '<div class="gymhome__t"><b>내 집 · ' + U.esc(label) + ' ' + badge + '</b>' +
      '<p>' + sub + '</p></div>' +
      '<button type="button" class="btn btn--ghost btn--sm gymhome__b" data-gym-home>내 집 바꾸기</button>' +
      '</section>';
  }

  /* 반경 안 동호인 (상태 포함) — 지도·목록·안내가 같은 계산을 씁니다
   * 2026-12-30 12:00 점검 ③ — '전국 동호인 모두 보기'를 위해 거리순 전체(all)도 함께 돌려줍니다. */
  function peopleOf(m) {
    var origin = homeOf(m);
    var list = N().all({ me: { key: m.scope }, data: { matchProfiles: (m && m.profiles) || [] } });
    var all = N().allNear(list, origin).map(function (p) {
      p.status = N().statusOf(p, nowOf(m));
      return p;
    });
    var inside = all.filter(function (p) { return p.dist <= N().RADIUS_KM; });
    return { inside: inside, all: all, outside: all.length - inside.length, home: origin };
  }

  /* 지금 목록에 보여 줄 범위 — 5km 안(기본) 또는 5km 밖까지 전국 */
  function peopleScope(m, pack) {
    return (m && m.peopleAll) ? pack.all : pack.inside;
  }

  /* 동호인 한 명 — 지도 바로 위에 가로로 늘어놓는 카드 (불 켜짐/꺼짐이 한눈에) */
  function personRowHtml(p, m) {
    var st = p.status;
    var on = !!(m && m.person === p.id);
    return '<button type="button" class="nearp' + (st.lit ? ' is-lit' : '') + (on ? ' is-focus' : '') +
      '" data-gym-person="' + U.esc(p.id) + '" aria-expanded="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="' + U.esc(p.name + ' ' + st.label) + '">' +
      '<span class="nearp__top"><span class="nearp__av">' + U.esc(initial(p.name)) + '</span>' +
      '<span class="nearp__t"><b>' + U.esc(p.name) + '</b>' +
      '<small>' + U.esc(p.level || '동호인') + ' · ' + U.esc(G().distLabel(p.dist)) + '</small></span></span>' +
      '<span class="nearp__s is-' + st.key + '">' + lamp(st.lit) + U.esc(st.label) + '</span>' +
      '</button>';
  }

  /* 고른 동호인 — 이 자리에서 바로 매칭 요청·1:1 대화·프로필로 이어집니다 (2026-11-23)
   *  · 매칭 탭의 함수(js/views/matching.js)를 그대로 씁니다: 매칭 요청은 프로필 시트(하트·편지지),
   *    대화는 이미 대화할 수 있는 사이일 때만 보입니다.
   *  · 지도에 보이는 예시 동호인은 실제 계정이 없으므로 없는 요청을 보내지 않습니다.
   *    2026-12-12 아침 점검 ① — 카드 아래에 이미 '예시 동호인'이라 적혀 있는데도
   *    [매칭 요청]이 활성으로 떠 있어, 눌러 보면 '예시 동호인이에요' 안내 모달만 한 번 더
   *    열렸다 닫혔습니다. 이제 예시 프로필에는 [매칭 요청] 대신 그 사실을 밝힌
   *    [예시 프로필 · 실제 동호인 찾기] 한 단추만 두고, 누르면 1:1 매칭 찾기로 보냅니다.
   *    실제 프로필이 있는 동호인의 [매칭 요청]은 예전 그대로입니다. */
  function personActHtml(p, m) {
    var st = p.status || N().statusOf(p, nowOf(m));
    var real = !!p.userKey;
    var ctx = ctxRef;
    var M = BM.views && BM.views.matching;
    var canChat = !!(real && ctx && M && M.canChatWith && M.canChatWith(ctx, p.userKey));
    var meta = [p.level || '동호인', p.gym || p.area, p.dist != null ? G().distLabel(p.dist) : '']
      .filter(Boolean).join(' · ');
    var acts = !real
      ? '<button type="button" class="btn btn--primary btn--sm grow" data-gym-find-mates="' + U.esc(p.id) + '">' +
        UI.icon('search') + '예시 프로필 · 실제 동호인 찾기</button>'
      : '<button type="button" class="btn btn--primary btn--sm grow" data-gym-match="' + U.esc(p.id) + '">' +
        UI.icon('heart') + '매칭 요청</button>' +
        (canChat
          ? '<button type="button" class="btn btn--ghost btn--sm grow" data-gym-chat="' + U.esc(p.id) + '">' +
            UI.icon('community') + '1:1 채팅</button>'
          : '<button type="button" class="btn btn--ghost btn--sm grow" data-gym-profile="' + U.esc(p.id) + '">' +
            UI.icon('search') + '프로필 보기</button>');
    var hint = !real
      ? '실제 동호인이 프로필을 올리면 이 자리에서 <b>매칭 요청</b>이 열려요'
      : (canChat ? '바로 1:1 대화를 할 수 있는 사이예요'
        : '매칭이 성사되면 1:1 대화가 열려요 · 수락 시 하트 ' + D.HEART_RULES.MATCH_COST + '개 차감');
    return '<div class="nearact" data-gymact="' + U.esc(p.id) + '">' +
      '<div class="nearact__top">' +
      '<span class="nearact__av' + (st.lit ? ' is-lit' : '') + '">' + U.esc(initial(p.name)) + '</span>' +
      '<div class="nearact__t"><b>' + U.esc(p.name) + '</b><p>' + U.esc(meta) + '</p></div>' +
      '<button type="button" class="nearact__x" data-gym-person-close aria-label="접기">' + UI.icon('close') + '</button>' +
      '</div>' +
      '<p class="nearact__st is-' + st.key + '">' + lamp(st.lit) + U.esc(st.label) +
        (st.range ? ' · ' + U.esc(st.range) : '') + '</p>' +
      (p.note ? '<p class="nearact__note">‘' + U.esc(p.note) + '’</p>' : '') +
      '<div class="nearact__acts">' + acts + '</div>' +
      '<p class="nearact__hint">' + hint + '</p>' +
      '</div>';
  }

  /* 반경 5km 밖 동호인 넓혀 보기 토글 — 아래 체육관 목록의 [전국 N곳 모두 보기] 와 같은 모양·동선
   * (2026-12-30 12:00 점검 ③) */
  function nearPeopleToggleHtml(m, pack) {
    if (m && m.peopleAll) {
      return '<button type="button" class="nearall" data-gym-people-all aria-pressed="true">' +
        UI.icon('pin') + '<span>반경 5km 이내만 보기</span><i>' + pack.inside.length + '명</i></button>';
    }
    if (!pack.outside) return '';
    return '<button type="button" class="nearall" data-gym-people-all aria-pressed="false">' +
      UI.icon('pin') + '<span>전국 동호인 모두 보기</span><i>5km 밖 ' + pack.outside + '명</i></button>';
  }

  function nearHtml(m) {
    var pack = peopleOf(m);
    var allMode = !!(m && m.peopleAll);
    var scopeList = allMode ? pack.all : pack.inside;
    var lit = scopeList.filter(function (p) { return p.status.lit; }).length;
    var working = scopeList.filter(function (p) { return p.status.working; }).length;
    /* 보여 줄 동호인이 하나도 없으면 '불 켜진 사람만'은 아무것도 바꾸지 못하므로 누를 수 없게 둡니다.
     * 켰는데 0명이 된 경우(불이 모두 꺼진 경우)는 끌 수 있어야 하므로 그대로 활성입니다. */
    var canFilter = scopeList.length > 0;
    var onlyOn = !!(m && m.onlyLit && canFilter);
    var rows = onlyOn ? scopeList.filter(function (p) { return p.status.lit; }) : scopeList;
    var head = '<div class="near__head">' +
      '<h3>' + (allMode ? '전국' : '반경 5km') + ' 동네 동호인 <span class="near__demo">예시</span></h3>' +
      '<button type="button" class="mchip near__only' + (onlyOn ? ' is-on' : '') + '" data-gym-onlylit' +
      ' aria-pressed="' + (onlyOn ? 'true' : 'false') + '"' +
      (canFilter ? '' : ' disabled aria-disabled="true" title="' +
        (allMode ? '동네 동호인이 아직 없어요' : '반경 5km 안에 동호인이 없어요') + '"') + '>' +
      lamp(true) + '불 켜진 사람만</button>' +
      '</div>' +
      '<p class="near__sum" data-near-sum>파란 불 <b>' + lit + '명</b> · 운동 중 ' + working + '명' +
      (allMode
        ? (pack.outside ? ' · 5km 밖 ' + pack.outside + '명 포함' : '')
        : (pack.outside ? ' · 5km 밖 ' + pack.outside + '명은 뺐어요' : '')) + '</p>' +
      nearPeopleToggleHtml(m, pack);
    var body;
    if (rows.length) {
      body = '<div class="nearlist">' + rows.map(function (p) { return personRowHtml(p, m); }).join('') + '</div>';
    } else if (!canFilter) {
      /* 원래 보여 줄 동호인이 0명 — '불 켜진 사람만'과는 상관없이 아무도 없다는 것을 알려 줍니다 */
      var noneMsg = allMode
        ? '아직 보여 줄 동네 동호인이 없어요.'
        : (pack.outside
          ? '반경 5km 안에는 아직 동호인이 없어요 · 전국 동호인 ' + pack.outside + '명은 위 버튼으로 볼 수 있어요.'
          : '반경 5km 안에 등록된 동호인이 아직 없어요.');
      body = '<p class="near__empty" data-near-empty="none">' + U.esc(noneMsg) + '</p>';
    } else {
      /* 불 켜진 사람만 켰는데 지금 불이 켜진 사람이 없는 경우 — 끄면 몇 명이 보이는지 알려 줍니다 */
      body = '<p class="near__empty" data-near-empty="filtered">' + lamp(true) +
        '지금 불이 켜진 동호인이 없어요 · 불 켜진 사람만 보기를 끄면 ' + scopeList.length + '명이 보여요.</p>';
    }
    return '<section class="near" data-gymnear>' + head + body + '</section>';
  }

  /* 고른 사람(카드) — 지금 고른 사람을 반경 안에서 다시 찾아 줍니다 */
  function pickedOf(m) {
    if (!m || !m.person) return null;
    var pack = peopleOf(m);
    return peopleScope(m, pack).filter(function (p) { return p.id === m.person; })[0] || null;
  }

  function actHostHtml(m) {
    var p = pickedOf(m);
    return p ? personActHtml(p, m) : '';
  }

  /* ---------- 지도 안 게스트 모집 ----------
   * 반경 5km 안 체육관의 모집 글을 지도 화면에서 바로 보고,
   * 그 자리에서 모집 글을 올립니다(커뮤니티 '게스트 모집'과 같은 글). */
  function recruitsOf(m) {
    var origin = homeOf(m);
    var list = [];
    ((m && m.posts) || []).forEach(function (p) {
      var mt = p && p.meet;
      if (!D.meetFilled(mt)) return;
      var v = mt.place ? G().matchVenue(mt.place) : null;
      /* 2026-12-22 (Day 33) — 일시가 지난 모집은 active 개수('모집 N건' · 카드 배지)에서 빼고 '종료'로 구분합니다 */
      list.push({ post: p, meet: mt, venue: v, dist: v ? G().distanceKm(origin, v) : null, ended: D.meetEnded(mt) });
    });
    list.sort(function (a, b) { return String(b.post.createdAt || '').localeCompare(String(a.post.createdAt || '')); });
    return list;
  }

  function recruitCardHtml(r, m, far) {
    var p = r.post, mt = r.meet;
    var meKey = m.scope || '';
    var mine = !!(p.userKey && meKey && String(p.userKey) === String(meKey));
    var st = D.meetStatus((m.idx || null), p, meKey);
    var closed = !!(st && st.closed);
    var ended = !!r.ended && !closed;
    /* 2026-12-14 12:00 점검 ① — 모집 글 쓰기에서 고른 급수를 카드에서도 읽게 */
    var meta = [
      mt.level ? '급수 ' + mt.level : '',
      mt.cap ? mt.cap + '명' : '',
      st && st.cap ? st.count + '/' + st.cap : '',
      D.meetFeeText(mt)
    ].filter(Boolean).join(' · ');
    return '<article class="rcard' + (far ? ' rcard--far' : '') + '" data-gym-recruit-card="' + U.esc(p.id) + '">' +
      '<div class="rcard__top">' +
      '<b>' + U.esc((r.venue && r.venue.name) || mt.place || '체육관 미정') + '</b>' +
      (r.dist != null ? '<span class="rcard__dist">' + U.esc(G().distLabel(r.dist)) + '</span>' : '') +
      /* 2026-12-10 12:00 점검 — 반경 밖(또는 등록 체육관과 이어지지 않는) 모집 글은 한 눈에 구분되게 */
      (far && r.dist == null ? '<span class="rcard__dist is-unknown">위치 미등록</span>' : '') +
      (closed ? '<span class="pill pill--closed">마감</span>' : (ended ? '<span class="pill pill--ended">' + U.esc(D.MEET.endedLabel) + '</span>' : (mine ? '<span class="pill">내 글</span>' : ''))) +
      '</div>' +
      '<p class="rcard__row">' + UI.icon('clock') + '<span>' + U.esc(mt.when || '일시는 문의해서 정해요') + '</span></p>' +
      (meta ? '<p class="rcard__row">' + UI.icon('users') + '<span>' + U.esc(meta) + '</span></p>' : '') +
      (p.text ? '<p class="rcard__text">' + U.esc(D.tidyDayGap(p.text)) + '</p>' : '') +
      '<div class="rcard__act">' +
      (ended && !mine
        ? '<button type="button" class="btn btn--ghost btn--sm vite__btn--wait" data-gym-recruit-ended="' + U.esc(p.id) + '" disabled aria-disabled="true">' +
          UI.icon('clock') + U.esc(D.MEET.endedLabel) + '</button>'
        : '<button type="button" class="btn btn--primary btn--sm" data-gym-recruit-open="' + U.esc(p.id) + '">' +
          (mine ? '단체방 열기' : (closed ? '대기 문의' : '참여 문의')) + '</button>') +
      (r.venue ? '<button type="button" class="btn btn--ghost btn--sm" data-gym-view="' + U.esc(r.venue.id) + '">지도에서 보기</button>' : '') +
      '</div></article>';
  }

  /* 모집 급수 칩 (2026-12-14 12:00 점검 ①)
   *  · 커뮤니티 '게스트 모집'에는 있는 '모집 급수'가 지도 안 모집 글 쓰기 폼에는
   *    없어, 지도에서 초심·C조 같은 조건을 적을 수 없었습니다.
   *  · 같은 칩(무관·초심·D조·C조·B조 이상)을 원터치로 — 한 개만 켜지고, 같은 칩을 다시 누르면 풀립니다. */
  function recruitLevelChips(cur) {
    var v = String(cur || '');
    var single = D.MEET.levelChips.map(function (lv) {
      var val = lv === '무관' ? '' : lv;
      var on = val === v;
      return '<button type="button" class="mchip' + (on ? ' is-on' : '') + '" data-gymrec-levelval="' + U.esc(val) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(lv) + '</button>';
    }).join('');
    /* 2026-12-16 점심 점검 ③ — 인접 급수 범위 칩(초심~D조 · D조~C조 · C조~B조 · B조~A조 이상) */
    var ranges = (D.MEET.levelRanges || []).map(function (rv) {
      var on = rv === v;
      return '<button type="button" class="mchip mchip--range' + (on ? ' is-on' : '') + '" data-gymrec-levelval="' + U.esc(rv) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(rv) + '</button>';
    }).join('');
    return single + '<span class="rform__lab-inline" aria-hidden="true">범위</span>' + ranges;
  }

  function recruitFormHtml(m) {
    var d = (m && m.draft) || {};
    /* 내 집에서 가까운 체육관 4곳 — 반경 밖이어도 골라서 모집할 수 있습니다 */
    var gyms = G().nearby(G().all(), homeOf(m)).slice(0, 4);
    return '<div class="rform" data-gymrecform>' +
      '<label class="rform__f"><span>어디 체육관</span>' +
      '<input type="text" maxlength="30" data-gymrec="place" enterkeyhint="next" placeholder="동네 체육관 이름" value="' +
      U.esc(d.place || '') + '"></label>' +
      '<div class="chips rform__chips">' + gyms.map(function (v) {
        return '<button type="button" class="mchip' + (d.place === v.name ? ' is-on' : '') + '" data-gymrec-place="' +
          U.esc(v.name) + '" aria-pressed="' + (d.place === v.name ? 'true' : 'false') + '">' + U.esc(v.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="rform__grid">' +
      '<label class="rform__f"><span>언제</span>' +
      '<input type="text" maxlength="30" data-gymrec="when" enterkeyhint="next" placeholder="오늘 20:30" value="' +
      U.esc(d.when || '') + '"></label>' +
      '<label class="rform__f"><span>몇 명</span>' +
      '<input type="text" inputmode="numeric" maxlength="3" data-gymrec="cap" enterkeyhint="done" placeholder="4" value="' +
      U.esc(d.cap || '') + '"></label>' +
      '</div>' +
      '<p class="rform__lab">' + U.esc(D.MEET.levelLabel) + '</p>' +
      '<div class="chips rform__chips" data-gymrec-level>' + recruitLevelChips(d.level) + '</div>' +
      '<p class="rform__lab">게스트비</p>' +
      '<div class="chips rform__chips" data-gymrec-fee>' + D.MEET.feeChips.map(function (f) {
        var on = String(d.fee || '') === f;
        return '<button type="button" class="mchip' + (on ? ' is-on' : '') + '" data-gymrec-feeval="' + U.esc(f) +
          '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(f) + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="btn btn--primary rform__go" data-gym-recruit-post>' + UI.icon('bolt') + '모집 올리기</button>' +
      '</div>';
  }

  function recruitHtml(m) {
    var all = recruitsOf(m);
    var inside = all.filter(function (r) { return r.venue && r.dist != null && r.dist <= N().RADIUS_KM; });
    var outside = all.filter(function (r) { return inside.indexOf(r) < 0; });
    /* 2026-12-22 (Day 33) — active 모집과 지난 모집을 갈라, 개수('반경 5km 안 모집 N건')에는 active 만 세고
     * 지난 모집은 접어 둔 '지난 모집 N건'으로 남깁니다 */
    var insideOpen = inside.filter(function (r) { return !r.ended; });
    var insidePast = inside.filter(function (r) { return r.ended; });
    var outsideOpen = outside.filter(function (r) { return !r.ended; });
    var far = outsideOpen.length;
    var body = insideOpen.length
      ? '<div class="recruit__list">' + insideOpen.map(function (r) { return recruitCardHtml(r, m); }).join('') + '</div>'
      : (insidePast.length
        ? '<p class="recruit__empty">' + UI.icon('bolt') + '<span>지금 모집 중인 글이 없어요. 첫 모집 글을 올려 보세요.</span></p>'
        : '<p class="recruit__empty">' + UI.icon('bolt') + '<span>반경 5km 안에 올라온 모집 글이 아직 없어요. 첫 모집 글을 올려 보세요.</span></p>');
    /* 지난 모집 — 지우지 않고 접어 둔 '지난 기록'으로 남깁니다 */
    var pastHtml = insidePast.length
      ? '<details class="recruit__past" data-recruit-past>' +
        '<summary>지난 모집 ' + insidePast.length + '건</summary>' +
        '<div class="recruit__list recruit__list--past">' +
        insidePast.map(function (r) { return recruitCardHtml(r, m); }).join('') + '</div></details>'
      : '';
    /* 2026-12-10 12:00 점검 — '그 밖 N건'을 숫자로만 두지 않고, 그 자리에서 펼쳐 봅니다.
     *  (커뮤니티 탭으로 나가지 않아도 반경 밖 모집을 확인하고 그 글의 방으로 바로 들어감) */
    var farHtml = '';
    if (far) {
      farHtml = '<button type="button" class="mchip recruit__far' + (m.farOpen ? ' is-on' : '') + '"' +
        ' data-gym-far aria-pressed="' + (m.farOpen ? 'true' : 'false') + '">' +
        (m.farOpen ? '그 밖 접기' : '그 밖 ' + far + '건 보기') +
        '<i class="recruit__farn">' + far + '</i></button>' +
        (m.farOpen
          ? '<p class="recruit__farhead">반경 5km 밖 모집 · 가까운 곳부터 보여요</p>' +
            '<div class="recruit__list recruit__list--far" data-recruit-far>' +
            outsideOpen.map(function (r) { return recruitCardHtml(r, m, true); }).join('') + '</div>'
          : '');
    }
    return '<section class="recruit" data-gymrecruit>' +
      '<div class="recruit__head"><h3>' + UI.icon('bolt') + '지도 안 게스트 모집</h3>' +
      '<button type="button" class="btn btn--primary btn--sm recruit__new" data-gym-recruit-new>' +
      (m.recruitOpen ? '닫기' : '모집 글 쓰기') + '</button></div>' +
      '<p class="recruit__sum" data-recruit-sum>반경 5km 안 모집 <b>' + insideOpen.length + '건</b>' +
      (far ? ' · 그 밖 ' + far + '건' : '') +
      (insidePast.length ? ' · 지난 모집 ' + insidePast.length + '건' : '') + '</p>' +
      (m.recruitOpen ? recruitFormHtml(m) : '') +
      body + pastHtml + farHtml + '</section>';
  }

  function segHtml(m) {
    var list = G();
    var favCount = list.favorites(m.scope).length;
    return '<div class="gymseg">' +
      '<div class="seg seg--wide" role="group" aria-label="체육관 보기">' +
      '<button type="button" class="seg__btn' + (m.onlyFav ? '' : ' is-on') + '" data-gym-filter="all" aria-pressed="' + (m.onlyFav ? 'false' : 'true') + '">전체</button>' +
      '<button type="button" class="seg__btn' + (m.onlyFav ? ' is-on' : '') + '" data-gym-filter="fav" aria-pressed="' + (m.onlyFav ? 'true' : 'false') + '">즐겨찾기만' +
      (favCount ? ' ' + favCount : '') + '</button>' +
      '</div></div>';
  }

  /* ---------- 권역 칩 · 검색 (bm-v1.44.0) ----------
   * 120곳이 되면서 '내가 갈 동네'를 한 번에 좁히는 줄이 필요해졌습니다.
   * 칩 숫자는 지금 조건(즐겨찾기만·검색) 안에서 세어, 누르기 전에 몇 곳인지 보입니다. */
  function regionChipsHtml(m) {
    var G0 = G();
    var counts = G0.regionCounts(G0.filter(G0.all(), {
      onlyFav: m.onlyFav, favorites: G0.favorites(m.scope), query: m.query
    }));
    return '<div class="gymregions" data-gymregion role="group" aria-label="권역 고르기">' +
      G0.REGIONS.map(function (def) {
        var on = (m.region || 'all') === def.key;
        return '<button type="button" class="gymregion' + (on ? ' is-on' : '') + '"' +
          ' data-gym-region="' + U.esc(def.key) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          U.esc(def.label) + '<i>' + (counts[def.key] || 0) + '</i></button>';
      }).join('') + '</div>';
  }

  function searchHtml(m) {
    /* × 버튼은 늘 그리고 CSS 로 숨깁니다 — 글자를 칠 때마다 다시 그리지 않아도 되게 */
    return '<label class="gymsearch' + (m.query ? ' has-q' : '') + '">' + UI.icon('search') +
      '<input type="search" data-gym-search value="' + U.esc(m.query) + '"' +
      ' placeholder="동네·체육관 이름으로 찾기" aria-label="체육관 검색"' +
      ' autocomplete="off" enterkeyhint="search">' +
      '<button type="button" class="gymsearch__x" data-gym-search-clear aria-label="검색어 지우기">' + UI.icon('close') + '</button>' +
      '</label>';
  }

  /* ============================================================
   * 진짜 지도 앱처럼 — 방향 · 거리 · 예상 시간 · 길찾기 (bm-v1.82.0)
   *  승우 님: "지도 쓰기좀 불편한거 같아 내가 체육관치면 내위치에서 가는뱡향도
   *           알려주고 하면 좋을거 같아 진짜 지도 앱처럼"
   *   · 출발점: 위치를 허용했으면 '내 위치', 아니면 '내 집'(기준 위치)을 씁니다.
   *   · 방위(8방위)는 두 좌표의 대권 방위각으로 계산합니다(북쪽 기준 시계 방향).
   *   · 예상 시간은 직선거리에 도로 보정(×1.28)을 한 뒤 평균 속도로 나눈 '대략' 값입니다.
   *     (도보 4.4km/h · 차량 24km/h+2분 · 대중교통 18km/h+6분 — 지도 앱처럼 어림값)
   *   · 길찾기 버튼은 네이버 지도·카카오맵·구글 지도 길찾기 링크를 그대로 엽니다.
   * ============================================================ */
  var DIR8 = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
  var DEFAULT_BASE = { lat: 37.2455, lng: 127.0565, label: '수원 영통 · 망포동' };

  function bearingDeg(from, to) {
    var a = G().pointOf(from), b = G().pointOf(to);
    if (!a || !b) return null;
    var p1 = a.lat * Math.PI / 180, p2 = b.lat * Math.PI / 180;
    var dl = (b.lng - a.lng) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    var deg = Math.atan2(y, x) * 180 / Math.PI;
    return (deg + 360) % 360;
  }

  /* 0°(북) ~ 315° 를 8방위 이름으로 — '북동쪽 1.8km' 처럼 읽습니다 */
  function dir8(deg) {
    if (deg == null || !isFinite(deg)) return '';
    return DIR8[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  }

  function metersLabel(km) {
    var k = Number(km);
    if (!isFinite(k) || k < 0) return '';
    if (k < 1) return Math.max(10, Math.round(k * 100) * 10) + ' m';
    return k.toFixed(1) + ' km';
  }

  function minLabel(min) {
    var m = Math.max(1, Math.round(Number(min) || 1));
    if (m < 60) return m + '분';
    var h = Math.floor(m / 60), r = m % 60;
    return h + '시간' + (r ? ' ' + r + '분' : '');
  }

  /* 출발점 — 위치를 허용했으면 내 위치, 아니면 내 집(기준 위치) */
  function meStart(m) {
    if (m && m.geo) return { lat: m.geo.lat, lng: m.geo.lng, label: '내 위치', live: true };
    var h = homeOf(m);
    if (h && isFinite(h.lat) && isFinite(h.lng)) {
      return { lat: h.lat, lng: h.lng, label: '내 집' + (h.label ? ' · ' + h.label : ''), live: false };
    }
    return { lat: DEFAULT_BASE.lat, lng: DEFAULT_BASE.lng, label: '기본 기준 · ' + DEFAULT_BASE.label, live: false };
  }

  /* 두 점 사이 방향·거리·예상 시간 (테스트·화면이 같은 함수를 씁니다) */
  function routeInfo(from, to) {
    var a = G().pointOf(from), b = G().pointOf(to);
    if (!a || !b) return null;
    var km = G().distanceKm(a, b);
    if (km == null) return null;
    var bearing = bearingDeg(a, b);
    var road = km * 1.28;                                  /* 직선 → 도로 어림값 */
    var walk = Math.max(1, Math.round(road / 4.4 * 60));
    var drive = Math.max(3, Math.round(road / 24 * 60) + 2);
    var transit = Math.max(5, Math.round(road / 18 * 60) + 6);
    return {
      km: km, roadKm: Math.round(road * 10) / 10,
      bearing: bearing, dir: dir8(bearing),
      distance: metersLabel(km),
      walk: walk, drive: drive, transit: transit,
      walkText: '약 ' + minLabel(walk),
      driveText: '약 ' + minLabel(drive),
      transitText: '약 ' + minLabel(transit)
    };
  }

  /* 길찾기 링크 — 네이버 지도 · 카카오맵 · 구글 지도 (앱에서도 그 브라우저 지도가 열립니다) */
  function navLinks(from, v) {
    var s = from || {}, t = v || {};
    var name = encodeURIComponent(String(t.name || '체육관'));
    var start = encodeURIComponent(String(s.label || '내 위치').replace(/\s*·\s*/g, ' '));
    return {
      naver: 'https://map.naver.com/p/directions/' + s.lng + ',' + s.lat + ',' + t.lng + ',' + t.lat + '/-/walk',
      kakao: 'https://map.kakao.com/link/from/' + start + ',' + s.lat + ',' + s.lng + '/to/' + name + ',' + t.lat + ',' + t.lng,
      google: 'https://www.google.com/maps/dir/?api=1&origin=' + s.lat + ',' + s.lng +
        '&destination=' + t.lat + ',' + t.lng + '&travelmode=transit'
    };
  }

  /* ============================================================
   * 검색어·필터 풀기 — 한곳 관리 (bm-v1.183.0 · Day 25)
   *  · 전에는 '검색어 지우기'(× 버튼·후보 상자)와 '검색·필터 초기화'(목록 빈 상태 단추)가
   *    각자 `query·reviewName·suggestOpen` 과 검색칸 값을 따로 지워, 한쪽만 고치면 다른 쪽이
   *    어긋날 수 있었습니다. 이제 두 길 모두 이 함수 하나를 지나갑니다.
   *  · opts.region === false 이면 권역을, opts.focus === false 이면 들여다보던 체육관을 남깁니다
   *    (× 버튼은 검색어만 지우고 보던 권역·체육관은 그대로 — 예전 동작 그대로).
   * ============================================================ */
  function clearSearchFilters(m, opts) {
    if (!m) return m;
    var o = opts || {};
    m.query = '';
    m.reviewName = '';
    m.suggestOpen = false;
    if (o.region !== false) m.region = 'all';
    if (o.focus !== false) m.focus = '';
    /* 검색칸 글자와 has-q 도 함께 — 다음 refresh 가 칸을 다시 그리지 않아도 되게 */
    var host = page && page.querySelector('.gymsearch');
    var box = page && page.querySelector('[data-gym-search]');
    if (box) box.value = '';
    if (host) host.classList.remove('has-q');
    return m;
  }

  /* 검색 후보 — 한 글자만 쳐도 '체육관 이름 · 동네'로 바로 보여 줍니다 */
  /* 검색어에 맞는 '후기로만 남은 곳' (bm-v1.132.0)
   *  · 후기에 직접 적은 이름이 120곳 목록에 없으면, 지도는 찾지 못한다는 말만 했습니다.
   *  · 검색어에 맞는 후기 이름을 후보에 함께 보여 주고, 누르면 그 후기들을 모아 보여 줍니다. */
  function reviewSuggestRows(m, q) {
    var list = G().findReviewGyms((m && m.posts) || [], q, 3);
    if (!list.length) return '';
    return '<p class="gymsug__lab">후기로 남은 곳 · 지도 목록(120곳)에 없어요</p>' +
      list.map(function (e) {
        return '<button type="button" class="gymsug__row gymsug__row--review" role="option" aria-selected="false"' +
          ' data-gym-review-pick="' + U.esc(e.name) + '">' +
          '<i class="gymsug__pin" aria-hidden="true">' + UI.icon('pin') + '</i>' +
          '<b>' + U.esc(e.name) + '</b>' +
          '<span>후기에서 적힌 곳 · ' + e.count + '건</span>' +
          '<em>후기</em></button>';
      }).join('');
  }

  function suggestHtml(m) {
    if (!m || !m.suggestOpen) return '';
    var q = String(m.query || '').trim();
    if (!q) return '';
    var from = meStart(m);
    var list = G().filter(G().all(), { query: q }).slice(0, 6);
    var rvRows = reviewSuggestRows(m, q);
    /* bm-v1.183.0 — 결과 0건이면 이 후보 상자는 접습니다(Day 25 '한곳 관리).
     *  · 전에는 여기 '찾은 체육관이 없어요 + [검색 지우기]' 가 뜨고 그 아래 목록에도
     *    `UI.emptyState`('검색 결과가 없어요 + [검색·필터 초기화]')가 서서, 같은 안내와
     *    초기화 단추가 두 겹으로 보였습니다. 이제 결과 0건일 때 이유·초기화 단추는
     *    목록의 `UI.emptyState` 한곳에서만 보여 주고, 검색칸 × 버튼은 그대로 남습니다. */
    if (!list.length && !rvRows) return '';
    var rows = list.map(function (v) {
      var d = G().distanceKm(from, v);
      return '<button type="button" class="gymsug__row" role="option" aria-selected="false"' +
        ' data-gymsug="' + U.esc(v.id) + '">' +
        '<i class="gymsug__pin" aria-hidden="true">' + UI.icon('pin') + '</i>' +
        '<b>' + U.esc(v.name) + '</b>' +
        '<span>' + U.esc([v.area, v.courts ? '코트 ' + v.courts + '면' : ''].filter(Boolean).join(' · ')) + '</span>' +
        '<em>' + (d != null ? U.esc(metersLabel(d)) : '') + '</em>' +
        '</button>';
    }).join('');
    return '<div class="gymsug" data-gymsug role="listbox" aria-label="검색 후보">' + rows + rvRows +
      '<p class="gymsug__hint">' + (list.length ? '체육관을 누르면 지도가 그 곳으로 이동해요'
        : '후기를 누르면 그 곳 후기를 모아 보여 드려요') + '</p></div>';
  }

  /* ---------- 후기로만 남은 체육관 — 안내 카드 (bm-v1.132.0) ----------
   * 후기 이름을 골랐을 때, 지도에 핀을 찍지 못한다는 사실과 그 곳 후기(최대 3건)를
   * 한 카드로 보여 줍니다. 후기 본문 앞의 구조화 두 줄은 덜어 내고 사람이 쓴 말만 짧게. */
  function reviewExcerpt(p) {
    var raw = String((p && p.text) || '');
    var lines = raw.split('\n');
    if (lines.length && lines[0].indexOf('🏟️ ') === 0) lines.shift();
    var sum = D.gymReviewText(p && p.gym);
    if (sum && lines.length && lines[0].trim() === sum) lines.shift();
    var out = lines.join(' ').replace(/\s+/g, ' ').trim();
    return out.length > 90 ? out.slice(0, 90) + '…' : out;
  }

  function reviewToneChip(label, v) {
    var tone = v === '좋아요' ? ' is-good' : (v === '아쉬워요' ? ' is-bad' : '');
    return '<span class="gymreviewpanel__chip' + tone + '">' + U.esc(label) + ' ' + U.esc(v) + '</span>';
  }

  function reviewPanelHtml(m) {
    var name = String((m && m.reviewName) || '').trim();
    if (!name) return '';
    var hit = null;
    G().reviewGyms((m && m.posts) || []).forEach(function (e) {
      if (!hit && (e.name === name || e.key === G().normName(name))) hit = e;
    });
    if (!hit) return '';
    var fields = (D.GYM_REVIEW && D.GYM_REVIEW.fields) || [];
    var items = hit.posts.slice(0, 3).map(function (p) {
      var chips = fields.filter(function (f) { return p.gym && p.gym[f.key]; }).map(function (f) {
        return reviewToneChip(f.label, p.gym[f.key]);
      }).join('');
      var body = reviewExcerpt(p);
      return '<li class="gymreviewpanel__item">' +
        '<p class="gymreviewpanel__who"><b>' + U.esc(p.nick || '동호인') + '</b>' +
        '<span>' + U.esc(String(p.at || '').slice(0, 10)) + '</span></p>' +
        (chips ? '<div class="gymreviewpanel__rows">' + chips + '</div>' : '') +
        (body ? '<p class="gymreviewpanel__text">' + U.esc(body) + '</p>' : '') +
        '</li>';
    }).join('');
    return '<section class="gymreviewpanel" data-gym-review-panel="' + U.esc(hit.key) + '">' +
      '<p class="gymreviewpanel__t"><b>🏟️ ' + U.esc(hit.name) + '</b>' +
      '<span>지도 목록에 없는 곳 · 후기 ' + hit.count + '건</span></p>' +
      '<p class="gymreviewpanel__note">후기에서 적힌 이름이에요. 아직 지도 좌표·주소가 없어 핀을 찍지는 못했어요. ' +
      '같은 곳을 다녀온 동호인의 후기로 대신 알려 드려요.</p>' +
      '<ul class="gymreviewpanel__list">' + items + '</ul>' +
      (hit.count > 3 ? '<p class="gymreviewpanel__note">최근 3건만 보여 드려요 · 모두 ' + hit.count + '건</p>' : '') +
      '<div class="gymreviewpanel__acts">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-gym-review-close="1">목록으로 돌아가기</button></div>' +
      '</section>';
  }

  /* 지도 위 경로선 (오프라인 핀 지도용) — 두 점이 모두 보일 때만 */
  function routeOverlayHtml(m) {
    var v = m && m.focus ? G().get(m.focus) : null;
    if (!v) return '';
    var from = meStart(m);
    var h = homeOf(m);
    if (!h) return '';
    var box = homeBox(h);
    var p1 = boxPos(box, from.lat, from.lng);
    var p2 = boxPos(box, v.lat, v.lng);
    if (!p1 || !p2) return '';
    var deg = bearingDeg(from, v) || 0;
    var ax = p1.x + (p2.x - p1.x) * 0.6, ay = p1.y + (p2.y - p1.y) * 0.6;
    return '<svg class="gymroute__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '"' +
      ' vector-effect="non-scaling-stroke" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="6 5"/></svg>' +
      '<span class="gymroute__arrow" style="left:' + ax.toFixed(2) + '%;top:' + ay.toFixed(2) + '%;transform:translate(-50%,-50%) rotate(' + Math.round(deg) + 'deg)" aria-hidden="true">▲</span>';
  }

  /* 선택한 체육관까지의 길찾기 카드 — 방향 · 거리 · 예상 시간 · 원탭 길찾기 */
  function routeCardHtml(m) {
    var v = m && m.focus ? G().get(m.focus) : null;
    if (!v) {
      return '<section class="gymroute is-idle" data-gym-routecard>' +
        '<p class="gymroute__idleline">' + UI.icon('pin') +
        '<span>체육관을 <b>검색</b>하거나 지도에서 <b>핀</b>을 누르면 내 위치에서 <b>어느 방향 · 얼마나 걸리는지</b> 바로 알려드려요.</span></p>' +
        '</section>';
    }
    var from = meStart(m);
    var info = routeInfo(from, v);
    var links = navLinks(from, v);
    if (!info) {
      return '<section class="gymroute" data-gym-routecard="' + U.esc(v.id) + '">' +
        '<p class="gymroute__idleline">' + UI.icon('pin') + '<span>' + U.esc(v.name) + '</span></p></section>';
    }
    var noGeo = !m.geo;
    return '<section class="gymroute" data-gym-routecard="' + U.esc(v.id) + '" data-gym-route-dir="' + U.esc(info.dir) + '">' +
      '<div class="gymroute__top">' +
      '<div class="gymroute__t">' +
      '<span class="pill pill--ok">' + UI.icon('target') + '여기서 출발</span>' +
      '<h3>' + U.esc(v.name) + '</h3>' +
      '<p>' + U.esc([v.area, v.courts ? '코트 ' + v.courts + '면' : ''].filter(Boolean).join(' · ')) + '</p>' +
      '</div>' +
      '<button type="button" class="gymroute__x" data-gym-focus-clear aria-label="길찾기 닫기">' + UI.icon('close') + '</button>' +
      '</div>' +
      '<div class="gymroute__sum">' +
      '<div class="gymroute__dir">' +
      '<i class="gymroute__compass" style="transform:rotate(' + Math.round(info.bearing) + 'deg)" aria-hidden="true">▲</i>' +
      '<b data-gym-route-dirtext>' + U.esc(info.dir + ' ' + info.distance) + '</b>' +
      '<span>' + U.esc(from.label + '에서 직선') + '</span>' +
      '</div>' +
      '<ul class="gymroute__times">' +
      '<li><i aria-hidden="true">🚶</i><span>도보</span><b>' + U.esc(info.walkText) + '</b></li>' +
      '<li><i aria-hidden="true">🚗</i><span>차량</span><b>' + U.esc(info.driveText) + '</b></li>' +
      '<li><i aria-hidden="true">🚌</i><span>대중교통</span><b>' + U.esc(info.transitText) + '</b></li>' +
      '</ul>' +
      '</div>' +
      (noGeo
        ? '<p class="gymroute__geo">' + UI.icon('target') +
          '<span>' + (m.geoState === 'off'
            ? '위치를 허용하면 <b>지금 내 자리</b>에서 방향·거리를 알려드려요.'
            : '<b>내 집</b> 기준으로 계산했어요 · 위치를 허용하면 지금 내 자리에서 알려드려요.') + '</span>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-gym-gps>내 위치</button></p>'
        : '') +
      '<a class="btn btn--primary gymroute__go" href="' + U.esc(links.naver) + '" target="_blank" rel="noopener"' +
      ' data-gym-nav="' + U.esc(v.id) + '" aria-label="' + U.esc(v.name + '까지 길찾기 열기') + '">' +
      UI.icon('pin') + '길찾기<span aria-hidden="true">↗</span></a>' +
      '<div class="gymroute__apps">' +
      '<a href="' + U.esc(links.naver) + '" target="_blank" rel="noopener">네이버 지도</a>' +
      '<a href="' + U.esc(links.kakao) + '" target="_blank" rel="noopener">카카오맵</a>' +
      '<a href="' + U.esc(links.google) + '" target="_blank" rel="noopener">구글 지도</a>' +
      '</div>' +
      '<p class="gymroute__hint">예상 시간은 직선거리로 계산한 어림값이에요 · 실제 도로 사정에 따라 달라요</p>' +
      '</section>';
  }

  /* 지도 우측 아래 '내 위치(GPS)' 버튼 */
  function gpsBtnHtml(m) {
    var busy = m.geoState === 'locating';
    return '<button type="button" class="gymgps' + (m.geo ? ' is-on' : '') + (busy ? ' is-busy' : '') + '"' +
      ' data-gym-gps aria-label="내 위치(GPS)로 지도 맞추기"' + (busy ? ' disabled' : '') + '>' +
      UI.icon('target') + '<span>' + (busy ? '찾는 중…' : '내 위치') + '</span></button>';
  }

  /* 오프라인(Leaflet 없음) 핀 지도 — 체육관 + 내 집 + 반경 5km 원 + 동호인을 % 위치로 */
  function homeBox(h, km) {
    var dLat = (km || N().RADIUS_KM) / 111.32;
    var dLng = (km || N().RADIUS_KM) / (111.32 * Math.cos((h.lat || 37.5) * Math.PI / 180));
    return { latMin: h.lat - dLat, latMax: h.lat + dLat, lngMin: h.lng - dLng, lngMax: h.lng + dLng };
  }

  function boxPos(box, lat, lng, raw) {
    var x = ((lng - box.lngMin) / (box.lngMax - box.lngMin)) * 100;
    var y = ((box.latMax - lat) / (box.latMax - box.latMin)) * 100;
    if (!raw && (x < -4 || x > 104 || y < -4 || y > 104)) return null;
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  }

  function nearPinsHtml(m) {
    var h = homeOf(m);
    if (!h) return '';
    var box = homeBox(h);
    var out = '<span class="gymring" aria-hidden="true"></span>';
    var hp = boxPos(box, h.lat, h.lng);
    if (hp) {
      out += '<span class="gymhome-pin is-flat" style="left:' + hp.x + '%;top:' + hp.y + '%" aria-hidden="true">🏠</span>';
    }
    var pack = peopleOf(m);
    var allMode = !!m.peopleAll;
    out += peopleScope(m, pack).filter(function (p) { return !m.onlyLit || p.status.lit; }).map(function (p) {
      var pos = boxPos(box, p.lat, p.lng, allMode);
      if (!pos) return '';
      return '<button type="button" class="gymp is-flat' + (p.status.lit ? ' is-lit' : '') +
        (m.person === p.id ? ' is-sel' : '') + '"' +
        ' style="left:' + pos.x + '%;top:' + pos.y + '%" data-gym-person="' + U.esc(p.id) + '"' +
        ' aria-label="' + U.esc(p.name + ' ' + p.status.label) + '"><i>' + U.esc(initial(p.name)) + '</i></button>';
    }).join('');
    return out;
  }

  function pinsHtml(m) {
    var list = visible(m);
    var h = homeOf(m);
    var pts;
    if (h) {
      /* 내 집 반경 5km와 같은 좌표계로 찍습니다 — 밖에 있는 체육관은 지도 밖으로 나가 가려집니다 */
      var box = homeBox(h);
      pts = list.map(function (v) {
        var p = boxPos(box, v.lat, v.lng, true);
        return { id: v.id, x: p.x, y: p.y };
      });
    } else {
      pts = list.length ? G().project(list) : [];
    }
    var pins = pts.map(function (p) {
      var v = G().get(p.id) || {};
      var fav = G().isFav(m.scope, p.id);
      return '<button type="button" class="gympin' + (fav ? ' is-fav' : '') + '"' +
        ' style="left:' + p.x + '%;top:' + p.y + '%"' +
        ' data-gym-pin="' + U.esc(p.id) + '" aria-label="' + U.esc(v.name) + '">' +
        (fav ? '<b>★</b>' : '<i class="gypin__dot"></i>') + '</button>';
    }).join('');
    /* 사람 아이콘은 체육관 핀 위에 (오프라인) */
    return pins + nearPinsHtml(m);
  }

  function cardHtml(v, m) {
    var fav = G().isFav(m.scope, v.id);
    var meta = [v.area, v.courts ? '코트 ' + v.courts + '면' : ''].filter(Boolean).join(' · ');
    var dist = (v.dist != null) ? '<span class="gymcard__dist">' + U.esc(G().distLabel(v.dist)) + '</span>' : '';
    var tags = (v.tags || []).map(function (t) {
      return '<span class="pill pill--ghost">' + U.esc(t) + '</span>';
    }).join('');
    var myGym = m.club ? G().matchVenue(m.club) : null;
    if (myGym && myGym.id === v.id) tags = '<span class="pill">내 주 체육관</span>' + tags;
    /* 이 체육관의 모집 글 수 — 카드에서 바로 모집을 열 수 있게 (일시가 지난 글은 빼고 셉니다) */
    var recCount = recruitsOf(m).filter(function (r) { return !r.ended && r.venue && r.venue.id === v.id; }).length;
    if (recCount) tags = '<span class="pill pill--live">모집 ' + recCount + '</span>' + tags;
    return '<article class="gymcard' + (fav ? ' is-fav' : '') + (m.focus === v.id ? ' is-focus' : '') + '" data-gym-card="' + U.esc(v.id) + '">' +
      '<div class="gymcard__head">' +
      '<div class="gymcard__t">' +
      '<h3>' + U.esc(v.name) + '</h3>' +
      '<p class="gymcard__meta">' + U.esc(meta) + dist + '</p>' +
      (tags ? '<div class="gymcard__tags">' + tags + '</div>' : '') +
      '</div>' +
      '<button type="button" class="gymstar' + (fav ? ' is-on' : '') + '" data-gym-fav="' + U.esc(v.id) + '"' +
      ' aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' +
      (fav ? '자주 가는 체육관에서 빼기' : '자주 가는 체육관으로 등록') + '">' + star(fav) + '</button>' +
      '</div>' +
      (v.addr ? '<p class="gymcard__row"><span>주소</span>' + U.esc(v.addr) + '</p>' : '') +
      (v.hours ? '<p class="gymcard__row"><span>운영</span>' + U.esc(v.hours) + '</p>' : '') +
      (v.fee ? '<p class="gymcard__row"><span>요금</span>' + U.esc(v.fee) + '</p>' : '') +
      (v.tel ? '<p class="gymcard__row"><span>문의</span>' + U.esc(v.tel) + '</p>' : '') +
      '<div class="gymcard__act">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-gym-view="' + U.esc(v.id) + '">' +
      UI.icon('pin') + '지도에서 보기</button>' +
      (optsRef.onPick
        ? '<button type="button" class="btn btn--primary btn--sm" data-gym-pick="' + U.esc(v.id) + '">이 체육관으로</button>'
        : '<button type="button" class="btn btn--ghost btn--sm" data-gym-club="' + U.esc(v.id) + '">주 체육관으로</button>') +
      '</div>' +
      '<button type="button" class="gymcard__rec" data-gym-recruit-gym="' + U.esc(v.id) + '">' +
      UI.icon('users') + '이 체육관에서 게스트 모집' + (recCount ? ' · ' + recCount + '건' : '') + '</button>' +
      '</article>';
  }

  /* 목록 위 한 줄 — 어떤 순서·범위로 보여 주는지 (등록 순으로 보이던 문제를 눈으로 확인) */
  function listSortHtml(m, rv) {
    var list = (rv && rv.list) || visible(m);
    var h = m.geo ? null : sortHome(m);
    var homeName = h ? (h.demo ? '예시 내 집(' + (h.label || '망원동') + ')' :
      ((h.basis === 'club' || h.basis === 'region') && h.label ? '내 집(' + h.label + ')' : '내 집')) : '';
    var label;
    var limited = !!(rv && rv.active && !m.radiusAll && !rv.capped);
    if (m.geo) label = limited ? '내 위치 반경 ' + rv.km + 'km 이내' : '내 위치에서 가까운 순';
    else if (rv && rv.capped) label = '반경 ' + rv.km + 'km 안에 없어 가장 가까운 ' + list.length + '곳';
    else if (limited) label = homeName + ' 반경 ' + rv.km + 'km 이내';
    else if (h) label = homeName + '에서 가까운 순';
    else label = '등록 순';
    var first = h && list.length && list[0].dist != null ? ' · 가장 가까운 곳 ' + G().distLabel(list[0].dist) : '';
    return '<p class="gymlist__sort" data-gymlist-sort>' + UI.icon('pin') +
      '<span>' + U.esc(label + first + ' · ' + list.length + '곳') + '</span></p>';
  }

  /* ============================================================
   * 반경 5km 목록 필터 (2026-12-06 점심 점검 ①)
   *  · 지도 위에는 '반경 5km · 가까운 순'이라고 적혀 있는데 목록은 전국 120곳이
   *    한꺼번에 펼쳐져, 190km 밖 체육관까지 스크롤해야 했습니다.
   *  · 이제 목록은 반경 5km 안만 먼저 보여 주고, 목록 아래 토글로 전국을 펼칩니다.
   *  · 5km 안이 한 곳도 없으면 가장 가까운 5곳을 보여 주고 그 사실을 적습니다.
   *  · 내 집(기준 위치)이 없어 거리를 못 구하면 예전처럼 전체를 그대로 보여 줍니다.
   * ============================================================ */
  var RADIUS_FALLBACK = 5;     /* 5km 안이 0곳일 때 보여 줄 가장 가까운 곳 수 */

  /* 어디선가 '이 체육관'을 눌러 들어왔으면 그 카드는 범위와 상관없이 맨 앞에 남깁니다
   * (부산 체육관 후기 → 지도로 왔는데 목록에 그 집이 없으면 길을 잃습니다) */
  function keepFocus(m, out, all) {
    if (!m || !m.focus) return out;
    if (out.some(function (v) { return v.id === m.focus; })) return out;
    var f = all.filter(function (v) { return v.id === m.focus; })[0];
    return f ? [f].concat(out) : out;
  }

  function radiusView(m, list) {
    var km = Math.max(1, Number(N().RADIUS_KM) || 5);
    var measured = list.length && list[0].dist != null;
    if (!measured) {
      return { list: list, active: false, all: list.length, inside: list.length, km: km, capped: false };
    }
    var inside = list.filter(function (v) { return v.dist != null && v.dist <= km; });
    if (m && m.radiusAll) {
      return { list: list, active: true, all: list.length, inside: inside.length, km: km, capped: false };
    }
    if (!inside.length) {
      return { list: keepFocus(m, list.slice(0, RADIUS_FALLBACK), list), active: true, all: list.length, inside: 0, km: km, capped: true };
    }
    return { list: keepFocus(m, inside, list), active: true, all: list.length, inside: inside.length, km: km, capped: false };
  }

  /* 목록 위 토글 — [전국 N곳 모두 보기] ↔ [반경 5km 이내만 보기] */
  function radiusToggleHtml(m, rv) {
    if (!rv || !rv.active || rv.capped) return '';
    var far = Math.max(0, rv.all - rv.inside);
    /* 2026-12-14 12:00 점검 ② — aria-pressed 는 '지금 전국을 펼쳐 두었는지'를 말합니다.
     *  · 예전에는 눌러서 펼친 뒤에도 false, 처음 5km만 보일 때 true 로 거꾸로 적혀 있었습니다.
     *  · 펼친 상태(true) = [반경 5km 이내만 보기], 접힌 상태(false) = [전국 N곳 모두 보기] */
    if (m.radiusAll) {
      return '<button type="button" class="gymradius" data-gym-radius aria-pressed="true">' +
        UI.icon('pin') + '<span>반경 ' + rv.km + 'km 이내만 보기</span><i>' + rv.inside + '곳</i></button>';
    }
    if (!far) return '';
    return '<button type="button" class="gymradius" data-gym-radius aria-pressed="false">' +
      UI.icon('pin') + '<span>전국 ' + rv.all + '곳 모두 보기</span><i>5km 밖 ' + far + '곳</i></button>';
  }

  function listHtml(m) {
    var all = visible(m);
    if (!all.length) {
      /* bm-v1.178.0 — Day 24 빈 상태: 왜 비었는지 한 줄 + 바로 누를 다음 행동 단추 1개.
       *  · 즐겨찾기만 보기에서 비었으면 [전체 체육관 보기](예전 그대로),
       *  · 검색어·권역 때문에 비었으면 [검색·필터 초기화] — 누르면 검색어·권역이 함께 풀려 목록이 돌아옵니다. */
      if (m.onlyFav) {
        return UI.emptyState('search', '즐겨찾기한 체육관이 없어요',
          '카드나 핀의 별을 눌러 자주 가는 체육관을 등록해 보세요.',
          '<button type="button" class="btn btn--ghost btn--sm mt8" data-gym-filter="all">전체 체육관 보기</button>');
      }
      var narrowed = !!(m.query || (m.region && m.region !== 'all') || m.focus);
      return UI.emptyState('search',
        m.query ? '‘' + m.query + '’ 검색 결과가 없어요' : '조건에 맞는 체육관이 없어요',
        narrowed ? '검색어나 권역을 바꿔서 다시 찾아보세요.' : '다른 조건으로 다시 찾아보세요.',
        narrowed ? '<button type="button" class="btn btn--ghost btn--sm mt8" data-gym-reset="1">검색·필터 초기화</button>' : '');
    }
    var rv = radiusView(m, all);
    var list = rv.list;
    /* 범위 토글은 목록 맨 위(정렬 줄 바로 아래) — 전국을 펼친 뒤에도 120장을 다 내리지 않고
     * 바로 '반경 5km 이내만 보기'로 되돌릴 수 있게 합니다. */
    return listSortHtml(m, rv) + radiusToggleHtml(m, rv) +
      '<div class="gymcards">' + list.map(function (v) { return cardHtml(v, m); }).join('') + '</div>';
  }

  /* flex 안에서는 <b> 마다 gap 이 붙어 '12곳 이'처럼 벌어지므로 글은 한 덩어리로 감쌉니다 */
  function noteText(html) { return UI.icon('pin') + '<span>' + html + '</span>'; }

  function mapNoteInner(m) {
    var list = visible(m);
    if (m.geo) {
      var near = list.length && list[0].dist != null ? G().distLabel(list[0].dist) : '';
      return noteText('내 위치에서 가까운 순' + (near ? ' · 가장 가까운 곳 <b>' + U.esc(near) + '</b>' : '') +
        ' · ' + list.length + '곳');
    }
    if (m.onlyFav) return noteText('자주 가는 체육관 <b>' + list.length + '곳</b>만 지도에 보여요' +
      (sortHome(m) ? ' · 내 집에서 가까운 순' : ''));
    var pack = peopleOf(m);
    /* 내 집을 정해 두었을 때만 반경 5km 안 동호인 수를 셉니다 */
    var mine = homeOf(m) ? '동호인 <b>' + pack.inside.length + '명</b> · 파란 불 <b>' +
      pack.inside.filter(function (p) { return p.status.lit; }).length + '명</b>' : '';
    var head = '';
    if (list.length !== G().count() && !m.geo) {
      var where = (G().regionDef(m.region).match ? G().regionDef(m.region).label : '');
      head = m.query ? '검색 결과 <b>' + list.length + '곳</b>' : where + ' <b>' + list.length + '곳</b>만';
      head += ' 지도에 보여요' + (where && m.query ? ' · ' + where : '');
    }
    if (!head) {
      var seoul = list.filter(function (v) { return v.region === '서울'; }).length;
      head = '전국 배드민턴 <b>' + list.length + '곳</b>이 지도에 보여요 · 서울 ' + seoul + '곳';
      /* 내 집 5km로 보고 있으면 지도에는 그 근처만 보입니다 — 지도는 늘 전국 핀입니다 */
      if (mine) head = '지도 핀 전국 <b>' + list.length + '곳</b> · 서울 ' + seoul + '곳';
    }
    /* 내 집을 정해 두면 체육관 목록도 집 앞부터 — 정렬 이유를 한 줄로 알려 줍니다
     * (예시 기준점이면 '예시'라고 밝혀 실제 내 집으로 오해하지 않게) */
    var h = sortHome(m);
    var base = h ? (h.demo ? '예시 내 집(' + (h.label || '망원동') + ')' : '내 집') + ' 반경 5km · 가까운 순' : '';
    return noteText(base ? base + ' · ' + mine + ' · ' + head : (mine ? '내 집 반경 5km · ' + mine + ' · ' + head : head));
  }

  /* 지도 범례 — 파란 불이 무엇을 뜻하는지 한 줄로 */
  function legendHtml() {
    return '<span>' + lamp(true) + '운동 중 · 운동 가능 시간</span>' +
      '<span>' + lamp(false) + '운동 끝 · 운동 시간 아님</span>';
  }

  function segHost(m) { return '<div data-gymseg>' + segHtml(m) + '</div>'; }

  function bodyHtml(m) {
    /* 내 상태·내 집·동네 동호인 → 즐겨찾기 → 검색·권역 → 내 위치 → 지도 → 모집 → 목록
     * (반경 5km 기능과 권역 칩·검색을 함께 살린 순서)
     *  12/12 12:00 점검 — 약속 잡기의 '지도에서 고르기'로 열었을 때는 지도를 고르는 화면이라
     *  검색·권역 → 목록 → 지도 순으로 올리고, 관계없는 카드는 CSS(.gympage--picking)로 접습니다. */
    var intro = '<div data-gymfocus>' + focusHtml(m) + '</div>' +
      '<div data-gymmystat>' + myStatHtml(m) + '</div>' +
      '<div data-gymhome>' + homeRowHtml(m) + '</div>' +
      '<div data-gymnear>' + nearHtml(m) + '</div>' +
      /* 고른 동호인 카드 — 예전에는 화면 맨 아래에 따로 떠 있어 '눌렀는데 안 열린 것 같다'는
       *  점검(12-06 12:00)이 있었습니다. 이제 동네 동호인 바로 아래에 붙여 흐름 안에 둡니다. */
      '<div class="gymacthost" data-gymacthost>' + actHostHtml(m) + '</div>' +
      '<div data-gymfavs>' + favSectionHtml(m) + '</div>' + segHost(m) +
      '<div class="gymfilters">' + searchHtml(m) +
      '<div data-gymsuggest>' + suggestHtml(m) + '</div>' +
      '<div data-gymreviewhost>' + reviewPanelHtml(m) + '</div>' +
      '<div data-gymreghost>' + regionChipsHtml(m) + '</div></div>' +
      '<div data-gymgeohost>' + geoHtml(m) + '</div>';
    var mapBox = '<div class="gymmapwrap">' +
      /* 지도 상자(data-gymmap)는 다시 그려도 그대로 둡니다 — Leaflet 인스턴스가 그 안에 살아 있습니다 */
      '<div class="gymmap' + (m.focus ? ' has-route' : '') + '" data-gymmap>' +
      '<div class="gymmap__fallback" data-gympins aria-hidden="true">' + pinsHtml(m) + '</div>' +
      /* 오프라인 핀 지도용 경로선 — Leaflet 이 뜨면 숨깁니다 */
      '<div class="gymfroute" data-gymfroute aria-hidden="true">' + routeOverlayHtml(m) + '</div>' +
      gpsBtnHtml(m) +
      '</div>' +
      '<p class="gymmap__note" data-gymnote>' + mapNoteInner(m) + '</p>' +
      '<p class="gymmap__legend" data-gymlegend>' + legendHtml() + '</p>' +
      '</div>';
    var tail = '<div data-gymrouthost>' + routeCardHtml(m) + '</div>' +
      '<div data-gymrecruit>' + recruitHtml(m) + '</div>';
    var listBox = '<div data-gymlist>' + listHtml(m) + '</div>';
    var hint = '<p class="hint gympage__hint">체육관 정보는 공개 자료를 정리한 것이고, 운영 시간·요금은 바뀔 수 있어요. ' +
      '가기 전에 전화로 한 번 확인하는 게 좋아요.</p>';
    if (optsRef.onPick) return intro + listBox + mapBox + tail + hint;
    return intro + mapBox + tail + listBox + hint;
  }

  function headHtml(m) {
    var picking = !!optsRef.onPick;
    return '<header class="gympage__hdr">' +
      '<button type="button" class="iconbtn" data-gym-close aria-label="닫기">' +
      '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      '<div class="gympage__t"><b>' + (picking ? '체육관 고르기' : '체육관 지도') + '</b>' +
      '<span>전국 배드민턴 ' + G().count() + '곳 · 7개 권역</span></div>' +
      '<button type="button" class="gympage__all" data-gym-all>전체 보기</button>' +
      '</header>';
  }

  /* 화면에 보일 체육관 (가까운 순 · 즐겨찾기 먼저, 즐겨찾기만 보기·검색 반영)
   * 특정 체육관으로 들어왔으면 그 카드가 맨 앞에 옵니다. */
  function visible(m) {
    var favs = G().favorites(m.scope);
    var list = G().filter(G().all(), {
      onlyFav: m.onlyFav, favorites: favs, query: m.query, region: m.region
    });
    /* 정렬 순서: '내 위치 기준' 거리 → 내 집에서 가까운 순 → 즐겨찾기 먼저 + 등록 순
     * 내 집을 정해 두면 지도 아래 목록도 집 앞 체육관이 위로 올라옵니다(2026-11-22).
     * 즐겨찾기는 목록 위 '자주 가는 체육관' 줄과 별 표시로 그대로 남습니다. */
    var home = sortHome(m);
    var out;
    if (m.geo) out = G().nearby(list, m.geo);
    else if (home) out = G().nearby(list, home);
    else out = G().withFavoritesFirst(list, favs);
    if (m.focus) {
      for (var i = 1; i < out.length; i++) {
        if (out[i].id === m.focus) { out.unshift(out.splice(i, 1)[0]); break; }
      }
    }
    return out;
  }

  /* 바깥에서 그대로 그려 볼 수 있는 순수 렌더 (테스트용)
   *  now·posts·profiles·home 을 넘기면 그 값으로 그립니다(시간에 기대지 않는 검사용). */
  function render(m) {
    var mm = {
      scope: (m && m.scope) || 'guest', onlyFav: !!(m && m.onlyFav),
      query: (m && m.query) || '', club: (m && m.club) || '',
      region: (m && m.region) || 'all',
      geo: (m && m.geo) || null, geoState: (m && m.geoState) || 'idle',
      focus: (m && m.focus) || '',
      home: (m && m.home) || null, profile: (m && m.profile) || null, posts: (m && m.posts) || [],
      profiles: (m && m.profiles) || [], idx: (m && m.idx) || null,
      now: (m && m.now) || null, onlyLit: !!(m && m.onlyLit),
      recruitOpen: !!(m && m.recruitOpen),
      farOpen: !!(m && m.farOpen),
      draft: (m && m.draft) || null,
      person: (m && m.person) || '',
      peopleAll: !!(m && m.peopleAll),
      radiusAll: !!(m && m.radiusAll),
      reviewName: (m && m.reviewName) || '',
      suggestOpen: !!(m && m.suggestOpen)
    };
    return headHtml(mm) + '<div class="gympage__body" data-gymbody>' + bodyHtml(mm) + '</div>';
  }

  /* ---------- 지도 ---------- */
  function leaflet() {
    return (typeof window !== 'undefined' && window.L && window.L.map) ? window.L : null;
  }

  function mapHost() { return page ? page.querySelector('[data-gymmap]') : null; }

  function markerIcon(fav) {
    var L = leaflet();
    return L.divIcon({
      className: 'gypin-wrap',
      html: '<span class="gypin' + (fav ? ' is-fav' : '') + '">' +
        (fav ? '<b>★</b>' : '<i class="gypin__dot"></i>') + '</span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
  }

  function initMap() {
    var host = mapHost();
    if (!host) return;
    var L = leaflet();
    if (!L) { host.classList.add('is-static'); return; }   /* Leaflet 없음 → % 핀 지도 그대로 */
    host.classList.add('is-live');
    map = L.map(host, {
      zoomControl: false, attributionControl: true, scrollWheelZoom: false,
      minZoom: 5, maxZoom: 18, worldCopyJump: false,
      /* 전국이 한 화면에 차도록 소수 줌을 허용합니다(정수 줌이면 5와 6 사이에서 한참 작아짐) */
      zoomSnap: 0.25, zoomDelta: 0.5
    });
    map.attributionControl.setPrefix(false);
    /* 오른쪽 아래는 '내 위치(GPS)' 버튼 자리 — 저작권 표기는 왼쪽 아래로 */
    try { map.attributionControl.setPosition('bottomleft'); } catch (e) { /* 위치를 못 옮겨도 지도는 그대로 */ }
    /* bm-v1.82.0 — 오른쪽 아래는 '내 위치(GPS)' 버튼 자리라 확대/축소는 위로 옮겼습니다 */
    L.control.zoom({ position: 'topright' }).addTo(map);
    var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '지도 © OpenStreetMap'
    });
    tiles.on('tileerror', function () {
      if (tileBroken) return;
      tileBroken = true;
      host.classList.add('is-notiles');
    });
    tiles.addTo(map);
    homeLayer = L.layerGroup().addTo(map);
    markerLayer = L.layerGroup().addTo(map);
    peopleLayer = L.layerGroup().addTo(map);
    routeLayer = L.layerGroup().addTo(map);
    /* 지도에서 '내 집 찍기' 모드일 때만 누른 자리를 내 집으로 */
    map.on('click', onMapClick);
    fitHome();
    /* 화면을 열 때 맞춘 구도(내 집 반경 5km)를 기준으로 삼습니다 */
    lastFitKey = viewKey();
    syncHome();
    syncMarkers();
    syncPeople();
    syncMe();
    syncRoute();
  }

  /* ---------- 경로선 · 방향 화살표 (bm-v1.82.0) ---------- */
  function routeArrowIcon(deg) {
    var L = leaflet();
    return L.divIcon({
      className: 'gyroute-arrow-wrap',
      html: '<span class="gyroute-arrow" style="transform:rotate(' + Math.round(deg) + 'deg)">▲</span>',
      iconSize: [22, 22], iconAnchor: [11, 11]
    });
  }

  /* 고른 체육관까지 지도 위에 직선 경로 + 방향 화살표를 그립니다 */
  function syncRoute() {
    var L = leaflet();
    if (!L || !map || !routeLayer) return;
    routeLayer.clearLayers();
    var v = model.focus ? G().get(model.focus) : null;
    if (!v) return;
    var from = meStart(model);
    var a = G().pointOf(from), b = G().pointOf(v);
    if (!a || !b) return;
    routeLayer.addLayer(L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
      color: '#ffffff', weight: 8, opacity: 0.55, lineCap: 'round', interactive: false
    }));
    routeLayer.addLayer(L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
      color: LIVE, weight: 4, opacity: 0.95, dashArray: '10 8', lineCap: 'round', interactive: false
    }));
    var deg = bearingDeg(a, b) || 0;
    var mid = [a.lat + (b.lat - a.lat) * 0.6, a.lng + (b.lng - a.lng) * 0.6];
    routeLayer.addLayer(L.marker(mid, {
      icon: routeArrowIcon(deg), keyboard: false, interactive: false, zIndexOffset: 500
    }));
  }

  /* 출발점과 도착점이 모두 보이게 (고른 체육관이 화면 가운데 오도록) */
  function fitRoute() {
    var L = leaflet();
    if (!L || !map) return;
    var v = model.focus ? G().get(model.focus) : null;
    if (!v) return;
    var from = meStart(model);
    var a = G().pointOf(from), b = G().pointOf(v);
    if (!a || !b) return;
    if (Math.abs(a.lat - b.lat) < 0.0004 && Math.abs(a.lng - b.lng) < 0.0004) {
      map.setView([b.lat, b.lng], 16, { animate: true });
      return;
    }
    map.fitBounds(L.latLngBounds([[a.lat, a.lng], [b.lat, b.lng]]).pad(0.32), { animate: true, maxZoom: 16 });
  }

  /* ---------- 내 집 점 · 반경 5km 원 ---------- */
  function homeIcon() {
    var L = leaflet();
    return L.divIcon({
      className: 'gymhome-wrap',
      html: '<span class="gymhome-pin">🏠</span>',
      iconSize: [30, 30], iconAnchor: [15, 15]
    });
  }

  function syncHome() {
    var L = leaflet();
    if (!L || !map || !homeLayer) return;
    homeLayer.clearLayers();
    var h = homeOf(model);
    if (!h) return;
    homeLayer.addLayer(L.circle([h.lat, h.lng], {
      radius: N().RADIUS_KM * 1000,
      color: LIVE, weight: 1.6, opacity: 0.85, dashArray: '7 7',
      fillColor: LIVE, fillOpacity: 0.07, interactive: false
    }));
    homeLayer.addLayer(L.marker([h.lat, h.lng], {
      icon: homeIcon(), title: '내 집 · ' + (h.label || '기준 위치'),
      keyboard: false, interactive: false, zIndexOffset: 400
    }));
  }

  /* ---------- 동네 동호인 (사람 아이콘) ---------- */
  function personIcon(p) {
    var L = leaflet();
    var on = !!(model && model.person === p.id);
    return L.divIcon({
      className: 'gymp-wrap',
      html: '<span class="gymp' + (p.status && p.status.lit ? ' is-lit' : '') + (on ? ' is-sel' : '') + '"><i>' +
        U.esc(initial(p.name)) + '</i></span>',
      iconSize: [30, 30], iconAnchor: [15, 15]
    });
  }

  function syncPeople() {
    var L = leaflet();
    if (!L || !map || !peopleLayer) return;
    peopleLayer.clearLayers();
    var pack = peopleOf(model);
    peopleScope(model, pack).forEach(function (p) {
      if (model.onlyLit && !p.status.lit) return;
      var mk = L.marker([p.lat, p.lng], {
        icon: personIcon(p), title: p.name + ' · ' + p.status.label,
        riseOnHover: true, zIndexOffset: 300, interactive: !model.pickHome
      });
      mk.on('click', function () { raisePerson(p.id); });
      peopleLayer.addLayer(mk);
    });
  }

  /* 내 집 반경 5km가 한 화면에 들어오게 */
  function fitHome() {
    var L = leaflet();
    if (!L || !map) return;
    var h = homeOf(model);
    if (!h) { fitSeoul(); return; }
    var box = homeBox(h, N().RADIUS_KM * 0.87);
    map.fitBounds([[box.latMin, box.lngMin], [box.latMax, box.lngMax]], { animate: false });
  }

  /* 지도를 누르면 내 집으로 (모델이 '내 집 찍기'일 때만) */
  function onMapClick(e) {
    if (!model.pickHome || !e || !e.latlng) return;
    applyHome({ lat: e.latlng.lat, lng: e.latlng.lng, label: '지도에서 고른 곳' }, '내 집을 지도에서 고른 곳으로 정했어요');
  }

  /* 내 위치 점 — 위치를 허용했을 때만, 지도 위에 하나 */
  function syncMe() {
    var L = leaflet();
    if (!L || !map) return;
    if (meLayer) { try { map.removeLayer(meLayer); } catch (e) { /* 무시 */ } meLayer = null; }
    if (!model.geo) return;
    meLayer = L.layerGroup().addTo(map);
    meLayer.addLayer(L.marker([model.geo.lat, model.geo.lng], {
      icon: L.divIcon({
        className: 'gyme-wrap',
        html: '<span class="gyme"><i></i></span>',
        iconSize: [20, 20], iconAnchor: [10, 10]
      }),
      title: '내 위치', keyboard: false, interactive: false, zIndexOffset: -200
    }));
  }

  /* 내 위치 + 가까운 체육관이 한 화면에 들도록 (먼 곳까지 담아 너무 멀어지지 않게) */
  function fitNear() {
    var L = leaflet();
    if (!L || !map || !model.geo) return;
    var pts = [[model.geo.lat, model.geo.lng]].concat(visible(model).slice(0, 8).map(function (v) {
      return [v.lat, v.lng];
    }));
    if (pts.length === 1) { map.setView(pts[0], 13, { animate: true }); return; }
    map.fitBounds(L.latLngBounds(pts).pad(0.14), { animate: true, maxZoom: 12 });
  }

  function syncMarkers() {
    var L = leaflet();
    if (!L || !map || !markerLayer) return;
    markerLayer.clearLayers();
    visible(model).forEach(function (v) {
      var fav = G().isFav(model.scope, v.id);
      /* '지도에서 찍기' 중에는 핀이 클릭을 가로채지 않게 눌리지 않도록 둡니다 (내 집을 찍을 수 있게) */
      var mk = L.marker([v.lat, v.lng], {
        icon: markerIcon(fav), title: v.name, riseOnHover: true, interactive: !model.pickHome
      });
      mk.on('click', function () { raiseCard(v.id); });
      markerLayer.addLayer(mk);
    });
  }

  function fitAll() {
    var L = leaflet();
    if (!L || !map) return;
    var list = visible(model);
    if (!list.length) return;
    if (list.length === 1) { map.setView([list[0].lat, list[0].lng], 14, { animate: true }); return; }
    map.fitBounds(L.latLngBounds(list.map(function (v) { return [v.lat, v.lng]; })).pad(0.16),
      { animate: true, maxZoom: 13 });
  }

  /* 지금 화면에 보이는 체육관이 모두 들어오게 (권역·검색·가까운 순 그대로) */
  function fitVisible(animate) {
    var L = leaflet();
    if (!L || !map) return;
    var list = visible(model);
    if (!list.length) return;
    if (list.length === 1) { map.setView([list[0].lat, list[0].lng], 14, { animate: !!animate }); return; }
    map.fitBounds(L.latLngBounds(list.map(function (v) { return [v.lat, v.lng]; })).pad(0.1),
      { animate: !!animate, maxZoom: 13 });
  }

  /* 예전 이름 — 부르는 곳이 많아 그대로 둡니다(이제 전국/권역 기준) */
  function fitSeoul() { fitVisible(false); }

  function focusVenue(id) {
    var v = G().get(id);
    if (!v) return;
    if (model.focus !== id) { model.focus = id; refresh(); }
    if (map) {
      map.setView([v.lat, v.lng], 15, { animate: true });
      var host = mapHost();
      if (host && host.scrollIntoView) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    raiseCard(id);
  }

  /* 카드로도 시선을 옮깁니다(핀을 눌렀을 때) */
  function raiseCard(id) {
    if (!page) return;
    var card = page.querySelector('[data-gym-card="' + id + '"]');
    if (!card) return;
    Array.prototype.forEach.call(page.querySelectorAll('.gymcard.is-focus'), function (n) {
      n.classList.remove('is-focus');
    });
    card.classList.add('is-focus');
    if (card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* 사람을 눌렀을 때 — 그 사람 위치로 지도를 옮기고, 화면 아래에 바로 할 수 있는 일을 엽니다.
   *  (2026-11-23: 전에는 토스트만 떴지만, 이제 매칭 요청·1:1 대화·프로필 버튼이 열립니다)
   *  화면을 움직이지 않고 지도·목록 어느 쪽에서 눌러도 보이도록 아래에 고정합니다. */
  function raisePerson(id) {
    if (!page) return;
    var same = model.person === String(id || '');
    model.person = same ? '' : String(id || '');
    /* 가로로 넘겨 보던 사람 목록의 위치는 그대로 둡니다 */
    var before = page.querySelector('.nearlist');
    var sx = before ? before.scrollLeft : 0;
    UI.haptic(6);
    refresh();
    var after = page.querySelector('.nearlist');
    if (after && sx) after.scrollLeft = sx;
    if (!model.person) return;
    /* 카드가 동네 동호인 바로 아래에 열리므로, 120곳 목록까지 내려와 있던 사람도
     * 누른 즉시 카드가 보이도록 그 자리로 스크롤합니다(12-06 12:00 점검 ②). */
    var act = page.querySelector('.nearact');
    if (act && act.scrollIntoView) act.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var pack = peopleOf(model);
    var p = peopleScope(model, pack).filter(function (x) { return x.id === id; })[0];
    if (p && map) map.setView([p.lat, p.lng], 14, { animate: true });
  }

  function closePerson() {
    model.person = '';
    UI.haptic(4);
    refresh();
  }

  function personById(id) {
    var pack = peopleOf(model);
    return peopleScope(model, pack).filter(function (p) { return p.id === id; })[0] || null;
  }

  /* 1:1 매칭에서 실제 동호인 찾기 — 예시 프로필 단추와 '동네 동호인' 시트가 같이 씁니다.
   * 지도 시트를 닫고 매칭 탭을 열어, 하트·편지지 흐름이 있는 진짜 동호인 목록으로 보냅니다. */
  function findRealMates(ctx) {
    UI.closeSheet();
    close();
    var c = ctx || ctxRef;
    if (c && c.actions && c.actions.setTab) c.actions.setTab('matching');
    UI.toast('매칭에서 실제 동호인을 찾아보세요');
  }

  /* 매칭 요청 — 실제 프로필이면 매칭 탭의 프로필 시트(하트·편지지 흐름)를 그대로,
   * 예시 동호인이면 그 사실을 밝히는 카드를 띄웁니다(없는 요청을 보내지 않음). */
  function matchPerson(id, ctx, intent) {
    var p = personById(id);
    if (!p) return;
    var M = BM.views && BM.views.matching;
    if (p.userKey && M && M.matchWith) {
      M.matchWith(ctx || ctxRef, p.userKey);
      return;
    }
    personSheet(p, ctx || ctxRef, intent);
  }

  /* 1:1 대화 — 매칭 탭과 같은 규칙(친구·매칭 성사·승인 코치)일 때만 열립니다.
   * 대화 화면(DM)은 지도 화면보다 아래 z 순서라, 지도를 먼저 닫고 열어야 보입니다. */
  function chatPerson(id, ctx) {
    var p = personById(id);
    if (!p || !p.userKey) return;
    var M = BM.views && BM.views.matching;
    if (!M || !M.openChatWith) return;
    var c = ctx || ctxRef;
    if (M.canChatWith && !M.canChatWith(c, p.userKey)) {
      UI.toast('아직 대화할 수 있는 사이가 아니에요. 매칭이 성사되면 열려요', 'error');
      return;
    }
    /* 대화 화면(DM)은 지도 화면보다 아래 z 순서라, 지도를 먼저 닫고 엽니다 */
    close();
    var res = M.openChatWith(c, p.userKey);
    if (!res || !res.ok) UI.toast('대화를 열지 못했어요', 'error');
  }

  /* 동네 동호인 카드 — 예시 동호인의 상태·한마디와, 실제 동호인은 어떻게 이어지는지 */
  function personSheet(p, ctx, intent) {
    var st = p.status || N().statusOf(p, nowOf(model));
    var meta = [p.level || '동호인', p.gym || p.area, p.dist != null ? G().distLabel(p.dist) : '']
      .filter(Boolean).join(' · ');
    var body = '<div class="gymperson">' +
      '<div class="gymperson__top">' +
      '<span class="nearact__av' + (st.lit ? ' is-lit' : '') + '">' + U.esc(initial(p.name)) + '</span>' +
      '<div class="gymperson__t"><b>' + U.esc(p.name) + '</b><p>' + U.esc(meta) + '</p></div>' +
      '<span class="nearp__s is-' + st.key + '">' + lamp(st.lit) + U.esc(st.label) + '</span></div>' +
      (st.range ? '<p class="gymperson__row">' + UI.icon('clock') + '<span>운동 가능 시간 · ' + U.esc(st.range) + '</span></p>' : '') +
      (p.note ? '<p class="gymperson__note">‘' + U.esc(p.note) + '’</p>' : '') +
      '<div class="pp__note pp__note--info">' + UI.icon('alert') +
      '<span>지도에 보이는 <b>예시 동호인</b>이에요. 실제 동호인이 프로필을 올리면 이 자리에 나타나고, ' +
      '<b>매칭 요청</b>·<b>1:1 대화</b>가 바로 열립니다.</span></div>' +
      '<button type="button" class="btn btn--primary btn--big mt8" data-gym-find-mates>' + UI.icon('search') + '매칭에서 동호인 찾기</button>' +
      '</div>';
    var title = intent === 'match' ? p.name + ' 님에게 매칭 요청' : p.name + ' 님 · 동네 동호인';
    var wrap = UI.openSheet({ title: title, body: body });
    if (!wrap) return;
    wrap.addEventListener('click', function (ev) {
      if (!ev.target.closest('[data-gym-find-mates]')) return;
      ev.preventDefault();
      findRealMates(ctx);
    });
  }

  /* 내 집 바꾸기 — 저장(이 기기) 후 지도·목록을 다시 */
  function applyHome(point, msg) {
    model.home = N().saveHome(model.scope, point || {});
    model.pickHome = false;
    UI.haptic(10);
    toastLater(msg || '내 집을 바꿨어요');
    refresh();
    syncHome();
    syncPeople();
    fitHome();
  }

  /* 화면 갱신 뒤에 토스트(다시 그리면서 사라지지 않게 locate 뒤에) */
  function toastLater(msg) {
    if (typeof UI.toast === 'function') UI.toast(msg);
  }

  /* 내 상태 스위치·시간대 */
  function toggleMine(patch) {
    N().saveMyStatus(model.scope, patch);
    UI.haptic(8);
    refresh();
    syncPeople();
    /* 헤더의 '매칭 ON / 휴식 중' 배지도 바로 따라가게 (bm-v1.82.0) */
    if (BM.app && BM.app.paintChrome) BM.app.paintChrome();
  }

  function pickRange(id) {
    var r = N().RANGES.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    N().saveMyStatus(model.scope, { rangeId: r.id, days: r.days, from: r.from, to: r.to });
    UI.haptic(8);
    UI.toast('운동 가능 시간을 ‘' + r.label + '’로 바꿨어요');
    refresh();
    syncPeople();
    if (BM.app && BM.app.paintChrome) BM.app.paintChrome();
  }

  /* '내 집 정하기' 시트 — 지역·동네·체육관 이름 찾기 · 현재 위치 · 서울 동네 프리셋 · 지도에서 찍기
   *  2026-12-12 아침 점검 ② — 서울 9개 동네 칩만 있어 서울 밖(화성 동탄·수원·부산 등)
   *  동호인은 동네 이름으로 기준점을 바꿀 수 없었습니다. 앱에 이미 담긴 전국 체육관
   *  120곳(이름·지역·주소·좌표)과 서울 동네를 함께 찾는 검색창을 넣어,
   *  고른 곳을 바로 '내 집' 기준점으로 씁니다(기존 칩·현재 위치·지도에서 찍기도 그대로). */
  function homeHitHtml(r) {
    return '<button type="button" class="homehit" data-home-hit="' + U.esc(r.id) + '">' +
      '<span class="homehit__k homehit__k--' + (r.kind === '동네' ? 'dong' : 'gym') + '">' +
        U.esc(r.kind) + '</span>' +
      '<span class="homehit__t"><b>' + U.esc(r.name) + '</b>' +
        '<small>' + U.esc(r.sub) + '</small></span>' +
      UI.icon('arrow', 'homehit__go') + '</button>';
  }

  function homeResultsHtml(query, hits) {
    var q = String(query || '').trim();
    if (!q) return '';
    var list = hits || [];
    if (!list.length) {
      return '<p class="homefind__no">‘' + U.esc(q) + '’로 찾은 동네·체육관이 없어요. ' +
        '지역 이름(동탄·수원·부산)이나 체육관 이름으로 다시 찾아보세요.</p>';
    }
    return '<div class="homefind__list" data-home-list>' + list.map(homeHitHtml).join('') + '</div>';
  }

  function openHomeSheet() {
    var h = homeOf(model);
    var body = '<p class="sheet__text">지도에 그릴 기준점이에요. 이 집에서 <b>반경 5km</b> 안의 동호인을 보여 드려요.' +
      (h && h.demo ? ' 지금은 예시 기준점(<b>' + U.esc(h.label || '망원동') + '</b>)이에요.' : '') + '</p>' +
      '<p class="sheet__lab">지역·동네 찾기</p>' +
      '<div class="gymsearch homefind__box">' + UI.icon('search') +
        '<input type="search" data-home-search autocomplete="off" enterkeyhint="search"' +
        ' placeholder="동네·지역·체육관 (예: 동탄, 수원, 부산)" aria-label="동네·지역·체육관 이름으로 기준 위치 찾기">' +
        '<button type="button" class="gymsearch__x" data-home-search-x aria-label="찾은 글자 지우기">' +
          UI.icon('close') + '</button>' +
      '</div>' +
      '<p class="homefind__hint">서울 밖도 찾아요 · 앱에 담긴 전국 ' + (G() && G().count ? G().count() : 120) +
        '곳 체육관 이름·지역으로 찾을 수 있어요</p>' +
      '<div data-home-results></div>' +
      '<p class="sheet__lab">서울 자주 가는 동네</p>' +
      '<div class="chips homepick">' + N().PLACES.map(function (pl) {
        var on = h && h.label === pl.label;
        return '<button type="button" class="mchip' + (on ? ' is-on' : '') + '" data-home-place="' + U.esc(pl.label) +
          '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(pl.label) + '</button>';
      }).join('') + '</div>' +
      '<div class="row gap8 mt16">' +
      '<button type="button" class="btn btn--ghost grow" data-home-now>현재 위치로</button>' +
      '<button type="button" class="btn grow" data-home-pickmap>지도에서 찍기</button>' +
      '</div>';
    var wrap = UI.openSheet({ title: '내 집(기준 위치) 정하기', body: body });
    if (!wrap) return;
    /* 찾은 후보 — 이 시트를 닫을 때까지 같은 목록을 씁니다 */
    var hits = {};
    var input = wrap.querySelector('[data-home-search]');
    var resHost = wrap.querySelector('[data-home-results]');
    var box = wrap.querySelector('.homefind__box');
    function paintResults() {
      var q = input ? input.value : '';
      var list = N().searchPlaces(q, 8);
      hits = {};
      list.forEach(function (r) { hits[r.id] = r; });
      if (resHost) resHost.innerHTML = homeResultsHtml(q, list);
      if (box) box.classList.toggle('has-q', !!(q && String(q).trim()));
      if (resHost) resHost.hidden = !String(q || '').trim();
    }
    function takeHit(id) {
      var r = hits[id];
      if (!r) return;
      UI.closeSheet();
      var msg = r.kind === '동네'
        ? '내 집을 ‘' + r.label + '’로 바꿨어요'
        : '내 집을 ‘' + r.label + '’(' + r.name + ')으로 바꿨어요';
      applyHome({ lat: r.lat, lng: r.lng, label: r.label || r.name }, msg);
    }
    wrap.addEventListener('input', function (ev) {
      if (!ev.target.closest('[data-home-search]')) return;
      paintResults();
    });
    wrap.addEventListener('keydown', function (ev) {
      if (!ev.target.closest('[data-home-search]') || ev.key !== 'Enter') return;
      ev.preventDefault();
      var first = resHost && resHost.querySelector('[data-home-hit]');
      if (first) takeHit(first.getAttribute('data-home-hit'));
    });
    wrap.addEventListener('click', function (ev) {
      var hit = ev.target.closest('[data-home-hit]');
      if (hit) { ev.preventDefault(); takeHit(hit.getAttribute('data-home-hit')); return; }
      if (ev.target.closest('[data-home-search-x]')) {
        ev.preventDefault();
        if (input) { input.value = ''; input.focus(); }
        paintResults();
        return;
      }
      var chip = ev.target.closest('[data-home-place]');
      if (chip) {
        var label = chip.getAttribute('data-home-place');
        var pl = N().PLACES.filter(function (x) { return x.label === label; })[0];
        UI.closeSheet();
        if (pl) applyHome({ lat: pl.lat, lng: pl.lng, label: pl.label }, '내 집을 ‘' + pl.label + '’로 바꿨어요');
        return;
      }
      if (ev.target.closest('[data-home-now]')) {
        UI.closeSheet();
        locate(function (pos) {
          if (!pos) { UI.toast('위치를 확인하지 못했어요. 동네로 골라 주세요', 'error'); return; }
          applyHome({ lat: pos.lat, lng: pos.lng, label: '현재 위치' }, '내 집을 현재 위치로 정했어요');
        });
        return;
      }
      if (ev.target.closest('[data-home-pickmap]')) {
        model.pickHome = true;
        UI.closeSheet();
        UI.toast('지도를 살짝 눌러 내 집을 정하세요');
        var host = mapHost();
        if (host && host.scrollIntoView) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
        refresh();
      }
    });
  }

  /* ---------- 지도 안 게스트 모집 ---------- */
  function openRecruitForm(place) {
    model.recruitOpen = true;
    model.draft = model.draft || { place: '', when: '', cap: '', fee: '', level: '' };
    if (place) model.draft.place = place;
    UI.haptic(6);
    refresh();
    var form = page && page.querySelector('[data-gymrecform]');
    if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* 모집 글 올리기 — 커뮤니티 '게스트 모집'과 같은 글(본문 없이 모집 칸만으로도 올라감) */
  function postRecruit(ctx) {
    var d = model.draft || {};
    var meet = {
      when: String(d.when || '').trim(), cap: String(d.cap || '').trim(),
      place: String(d.place || '').trim(), fee: String(d.fee || '').trim(),
      level: String(d.level || '').trim()
    };
    if (!D.meetFilled(D.normalizeMeet(meet))) {
      UI.toast('언제·어디·몇 명 중 하나는 채워 주세요', 'error');
      return;
    }
    if (!ctx || !ctx.actions) return;
    var res = ctx.actions.createPost('', D.MEET.topic, meet);
    if (!res || !res.ok) {
      UI.toast(res && res.reason === 'locked' ? '잠시 뒤 다시 눌러 주세요' : '모집 글을 올리지 못했어요', 'error');
      return;
    }
    var st = ctx.store && ctx.store.state;
    model.posts = (st && st.data && st.data.posts) || model.posts;
    model.recruitOpen = false;
    model.draft = { place: meet.place, when: '', cap: '', fee: '', level: '' };
    UI.haptic(10);
    UI.toast('게스트 모집 글을 올렸어요');
    refresh();
  }

  /* 참여 문의 — 커뮤니티와 같은 단체방을 엽니다(내 글은 방장으로) */
  function joinRecruit(id, ctx) {
    if (!ctx || !ctx.actions) return;
    var st = ctx.store && ctx.store.state;
    if (!st || !st.me || !st.me.key) { UI.toast('로그인하면 단체방에서 대화할 수 있어요', 'error'); return; }
    var post = ((st.data && st.data.posts) || []).filter(function (x) { return String(x.id) === String(id); })[0];
    if (!post) { UI.toast('모집 글을 찾지 못했어요', 'error'); return; }
    /* 2026-12-22 (Day 33) — 일시가 지난 모집 글은 다른 사람은 열지 않고 지난 모집임을 알립니다(글쓴이는 단체방을 열 수 있음) */
    if (post.meet && D.meetEnded(post.meet) && String(post.userKey || '') !== String(st.me.key)) {
      UI.toast('일시가 지난 모집이에요 · 참여 신청을 받지 않아요');
      return;
    }
    var mine = String(post.userKey || '') === String(st.me.key);
    var draft = '';
    if (!mine) {
      var C = BM.views.community || {};
      var status = D.meetStatus(st.data.idx, post, st.me.key);
      draft = (status && status.closed && C._waitDraft) ? C._waitDraft(post) : (C._inquiryDraft ? C._inquiryDraft(post) : '');
    }
    var res = ctx.actions.openGroupChat(id, draft);
    if (!res || !res.ok) { UI.toast('이 글의 단체방을 찾지 못했어요', 'error'); return; }
    ctx.actions.markChatRead(res.roomId, '');
    UI.haptic(8);
    close();
  }

  /* ---------- 다시 그리기 (지도 상자는 그대로, 글자·핀만) ---------- */
  function refresh() {
    if (!page) return;
    function put(sel, html) {
      var node = page.querySelector(sel);
      if (node) node.innerHTML = html;
    }
    put('[data-gymfocus]', focusHtml(model));
    put('[data-gymmystat]', myStatHtml(model));
    put('[data-gymhome]', homeRowHtml(model));
    put('[data-gymnear]', nearHtml(model));
    put('[data-gymrecruit]', recruitHtml(model));
    put('[data-gymfavs]', favSectionHtml(model));
    put('[data-gymseg]', segHtml(model));
    put('[data-gymreghost]', regionChipsHtml(model));
    put('[data-gymgeohost]', geoHtml(model));
    put('[data-gymsuggest]', suggestHtml(model));
    put('[data-gymreviewhost]', reviewPanelHtml(model));
    put('[data-gymrouthost]', routeCardHtml(model));
    put('[data-gymfroute]', routeOverlayHtml(model));
    put('[data-gympins]', pinsHtml(model));
    put('[data-gymnote]', mapNoteInner(model));
    put('[data-gymlist]', listHtml(model));
    put('[data-gymacthost]', actHostHtml(model));
    syncMarkers();
    syncHome();
    syncPeople();
    syncMe();
    syncRoute();
    if (map && !model.geo && !model.focus) fitVisibleAfterChange();
  }

  /* 보기(전체/즐겨찾기만)·권역·검색이 바뀌면 그 결과가 다 들어오게 지도를 맞춥니다 */
  var lastFitKey = '';
  /* 지금 보고 있는 조건 — 이 값이 그대로면(내 상태 토글·모집 올리기 같은 갱신) 지도를 다시 맞추지 않습니다.
   * (내 집 반경 5km 로 보던 화면이 전국 120곳으로 갑자기 멀어지지 않게) */
  function viewKey() {
    var list = visible(model);
    return (model.onlyFav ? 'fav' : 'all') + ':' + (model.region || 'all') + ':' +
      (model.query || '') + ':' + (model.geo ? 'geo' : '') + ':' +
      (list.length <= 12 ? list.map(function (v) { return v.id; }).join(',') : list.length);
  }

  function fitVisibleAfterChange() {
    var list = visible(model);
    var key = viewKey();
    if (key === lastFitKey) return;
    lastFitKey = key;
    if (!list.length) return;
    fitVisible(true);
  }

  /* ---------- 열기 / 닫기 ---------- */
  function destroy() {
    if (map) { try { map.remove(); } catch (e) { /* 무시 */ } }
    map = null;
    markerLayer = null;
    meLayer = null;
    homeLayer = null;
    peopleLayer = null;
    routeLayer = null;
    tileBroken = false;
    if (page && page.parentNode) page.parentNode.removeChild(page);
    page = null;
    /* 지도를 연 쪽(약속 잡기 시트 등)이 돌아올 준비를 할 수 있게 한 번 알려 줍니다 */
    var doneClose = optsRef.onClose;
    optsRef = {};
    if (typeof doneClose === 'function') {
      try { doneClose(); } catch (e) { /* 무시 */ }
    }
    /* 시트 위에 올려 열었을 때는 시트가 아직 스크롤을 잡고 있으므로 그대로 둡니다 */
    if (typeof document !== 'undefined' && !document.getElementById('sheet')) {
      document.body.classList.remove('no-scroll');
    }
    if (typeof window !== 'undefined') window.removeEventListener('popstate', onPop);
  }

  function onPop() {
    if (!page) return;
    histHeld = false;
    UI.overlay.reset();
    var ctx = ctxRef;
    destroy();
    if (ctx && ctx.repaint) ctx.repaint();
  }

  function close() {
    if (!page) return;
    var held = histHeld;
    histHeld = false;
    var ctx = ctxRef;
    destroy();
    if (held) UI.overlay.close();
    if (ctx && ctx.repaint) ctx.repaint();
  }

  function scoped(scope) { return String(scope || 'guest').toLowerCase(); }

  /* 위치를 한 번만 받습니다 — 실패·거부·미지원은 모두 null 로 돌려줍니다(조용한 폴백). */
  function locate(cb) {
    var done = false;
    function finish(r) { if (done) return; done = true; cb(r); }
    var geo = (typeof navigator !== 'undefined') ? navigator.geolocation : null;
    if (!geo || typeof geo.getCurrentPosition !== 'function') { finish(null); return; }
    var timer = setTimeout(function () { finish(null); }, 10000);
    try {
      geo.getCurrentPosition(function (pos) {
        clearTimeout(timer);
        var p = G().pointOf({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        finish(p);
      }, function () {
        clearTimeout(timer);
        finish(null);
      }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
    } catch (e) {
      clearTimeout(timer);
      finish(null);
    }
  }

  /* '내 위치 기준' 버튼 — 켜면 가까운 순, 다시 누르면 해제 */
  function toggleGeo() {
    if (model.geoState === 'locating') return;
    if (model.geo) {
      model.geo = null;
      model.geoState = 'idle';
      UI.haptic(6);
      refresh();
      fitSeoul();
      return;
    }
    model.geoState = 'locating';
    refresh();
    locate(function (pos) {
      if (!page) return;
      if (!pos) {
        /* 거부·미지원·시간 초과 — 목록은 그대로 두고 안내 문구만 부드럽게 */
        model.geo = null;
        model.geoState = 'off';
        refresh();
        return;
      }
      model.geo = pos;
      model.geoState = 'on';
      UI.haptic(8);
      refresh();
      fitNear();
    });
  }

  function open(ctx, options) {
    if (typeof document === 'undefined') return null;
    if (page) close();
    ctxRef = ctx || null;
    optsRef = options || {};
    lastFitKey = '';
    var me = (ctx && ctx.store && ctx.store.state && ctx.store.state.me) || {};
    var st = (ctx && ctx.store && ctx.store.state) || null;
    var focusId = optsRef.focus ? String(optsRef.focus) : '';
    var focusVenue = focusId ? G().get(focusId) : null;
    /* v1.132 — 후기 이름으로 열면 검색창에도 그 이름이 보이게 */
    var reviewInit = String(optsRef.review || '').trim();
    var scopeNow = scoped(me.key);
    /* 2026-12-19 12:00 점검 ② — 내 집을 따로 정하지 않았으면 프로필의 주 체육관·동네 기준 */
    var homeProfile = homeProfileOf(st, me.key);
    model = {
      scope: scopeNow, onlyFav: false, query: reviewInit, region: 'all', club: homeProfile.club || me.club || '',
      geo: null, geoState: 'idle', focus: focusId,
      home: N().home(scopeNow, homeProfile), profile: homeProfile,
      posts: (st && st.data && st.data.posts) || [],
      profiles: (st && st.data && st.data.matchProfiles) || [],
      idx: (st && st.data && st.data.idx) || null,
      now: optsRef.now || null,
      onlyLit: false, recruitOpen: !!optsRef.recruitOpen,
      peopleAll: false,
      farOpen: false,
      draft: { place: focusVenue ? focusVenue.name : '', when: '', cap: '', fee: '', level: '' },
      pickHome: false, person: '', reviewName: reviewInit, suggestOpen: false
    };

    page = document.createElement('div');
    page.id = 'gympage';
    page.className = 'gympage' + (optsRef.onPick ? ' gympage--picking' : '');
    /* 시트(모집글 작성·프로필 꾸미기) 위에서 연 경우 시트보다 위에 띄웁니다 */
    if (document.getElementById('sheet')) page.style.zIndex = '96';
    page.setAttribute('role', 'dialog');
    page.setAttribute('aria-modal', 'true');
    page.setAttribute('aria-label', optsRef.onPick ? '체육관 고르기' : '체육관 지도');
    page.innerHTML = render(model);
    document.body.appendChild(page);
    document.body.classList.add('no-scroll');
    if (!histHeld) { histHeld = true; UI.overlay.open(); }
    if (typeof window !== 'undefined') window.addEventListener('popstate', onPop);
    bind(page, ctx);
    requestAnimationFrame(function () { if (page) page.classList.add('is-on'); });
    initMap();
    /* 모집글·프로필에서 특정 체육관으로 들어왔을 때 — 지도를 그 곳에 두고 요약을 위에 */
    if (model.focus) {
      var fv = G().get(model.focus);
      if (map) {
        map.setView([fv.lat, fv.lng], 15, { animate: false });
        syncRoute();
        if (optsRef.focus) setTimeout(function () { if (page) fitRoute(); }, 60);
      }
    }
    return page;
  }

  /* 다른 화면의 체육관 이름에서 이어지는 입구 */
  function openVenue(ctx, id) {
    var v = G().get(id);
    if (!v) return null;
    return open(ctx, { focus: v.id });
  }

  /* 후기로만 남은 체육관 — 지도 검색을 그 이름으로 열고 후기 카드를 보여 줍니다 (bm-v1.132.0) */
  function openReview(ctx, name) {
    var n = String(name == null ? '' : name).trim();
    if (!n) return null;
    return open(ctx, { review: n });
  }

  /* 검색 후보에서 '후기로 남은 곳'을 고를 때 — 검색어를 그 이름으로 두고 카드를 엽니다 */
  function pickReview(name) {
    var n = String(name == null ? '' : name).trim();
    if (!n || !page) return;
    model.reviewName = n;
    model.query = n;
    model.suggestOpen = false;
    model.focus = '';
    var box = page.querySelector('[data-gym-search]');
    if (box) box.value = n;
    var host = page.querySelector('.gymsearch');
    if (host && host.classList) host.classList.add('has-q');
    UI.haptic(6);
    refresh();
    var panel = page.querySelector('.gymreviewpanel');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function clearReview() {
    model.reviewName = '';
    model.query = '';
    model.suggestOpen = false;
    if (page) {
      var box = page.querySelector('[data-gym-search]');
      if (box) box.value = '';
      var host = page.querySelector('.gymsearch');
      if (host && host.classList) host.classList.remove('has-q');
    }
    UI.haptic(6);
    refresh();
  }

  /* ---------- 동작 ---------- */
  function toggleFav(id, ctx) {
    var res = G().toggle(model.scope, id);
    if (!res.ok) return;
    UI.haptic(8);
    var v = G().get(id);
    UI.toast(res.added
      ? eul(v ? v.name : '체육관') + ' 자주 가는 곳에 담았어요'
      : '자주 가는 체육관에서 뺐어요');
    /* 즐겨찾기만 보기 중에 마지막 하나를 빼면 목록이 비므로 전체로 돌아옵니다 */
    if (model.onlyFav && !res.favorites.length) model.onlyFav = false;
    refresh();
  }

  function setClub(id, ctx) {
    var v = G().get(id);
    if (!v || !ctx || !ctx.actions) return;
    var before = (ctx.store && ctx.store.state && ctx.store.state.me && ctx.store.state.me.club) || '';
    ctx.actions.saveProfile({ club: v.name });
    UI.haptic(10);
    UI.toast(before === v.name ? '이미 주 체육관이에요' : '주 체육관을 ‘' + v.name + '’' + (hasBatchim(v.name) ? '으로' : '로') + ' 바꿨어요');
    refresh();
  }

  function pick(id) {
    var v = G().get(id);
    if (!v) return;
    if (typeof optsRef.onPick === 'function') {
      optsRef.onPick(v);
      close();
    }
  }

  /* 체육관 하나를 '길찾기 대상'으로 고릅니다 — 지도에 경로선·방향 화살표를 그리고 카드에 방향·시간 */
  function selectVenue(id, opts) {
    var v = G().get(id);
    if (!v) return;
    opts = opts || {};
    model.focus = v.id;
    model.suggestOpen = false;
    UI.haptic(6);
    refresh();
    if (map) { syncRoute(); fitRoute(); }
    if (opts.scroll !== false && page) {
      var host = mapHost();
      if (host && host.scrollIntoView) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else {
        var card = page.querySelector('[data-gym-routecard]');
        if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    if (opts.card) raiseCard(v.id);
  }

  /* 지도 오른쪽 아래 '내 위치(GPS)' — 한 번만 위치를 받아 지도·경로를 내 자리로 */
  function locateNow() {
    if (model.geoState === 'locating') return;
    model.geoState = 'locating';
    UI.haptic(6);
    refresh();
    locate(function (pos) {
      if (!page) return;
      if (!pos) {
        model.geoState = 'off';
        refresh();
        UI.toast('위치를 받지 못했어요 · 브라우저 위치 권한을 확인해 주세요', 'error');
        return;
      }
      model.geo = pos;
      model.geoState = 'on';
      UI.haptic(8);
      refresh();
      if (map) {
        if (model.focus) { syncRoute(); fitRoute(); }
        else map.setView([pos.lat, pos.lng], 15, { animate: true });
      }
      UI.toast('내 위치를 찾았어요 · 여기서부터 방향과 거리를 알려드려요');
    });
  }

  function bind(root, ctx) {
    /* 모집 글 작성 칸은 화면을 다시 그려도 값이 남게 모델에 적어 둡니다 */
    root.addEventListener('input', function (ev) {
      var f = ev.target.closest('[data-gymrec]');
      if (!f) return;
      model.draft = model.draft || { place: '', when: '', cap: '', fee: '', level: '' };
      model.draft[f.getAttribute('data-gymrec')] = f.value;
    });

    root.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-gym-close]')) { ev.preventDefault(); close(); return; }

      /* 검색 후보 — 누르면 그 체육관으로 지도 이동 + 길찾기 카드 (bm-v1.82.0) */
      var rpick = ev.target.closest('[data-gym-review-pick]');
      if (rpick) {
        ev.preventDefault();
        pickReview(rpick.getAttribute('data-gym-review-pick'));
        return;
      }
      if (ev.target.closest('[data-gym-review-close]')) {
        ev.preventDefault();
        clearReview();
        return;
      }
      var sug = ev.target.closest('[data-gymsug]');
      if (sug) {
        ev.preventDefault();
        var sv = G().get(sug.getAttribute('data-gymsug'));
        if (!sv) return;
        model.query = sv.name;
        var box0 = page && page.querySelector('[data-gym-search]');
        if (box0) box0.value = sv.name;
        var host0 = page && page.querySelector('.gymsearch');
        if (host0) host0.classList.add('has-q');
        selectVenue(sv.id, { scroll: true, card: false });
        return;
      }
      /* 후보 바깥을 누르면 후보만 접습니다(검색어·목록은 그대로) */
      if (model.suggestOpen && !ev.target.closest('.gymfilters')) {
        model.suggestOpen = false;
        var sg = page && page.querySelector('[data-gymsuggest]');
        if (sg) sg.innerHTML = '';
      }

      /* 지도 '내 위치(GPS)' 버튼 · 길찾기 카드의 내 위치 */
      if (ev.target.closest('[data-gym-gps]')) { ev.preventDefault(); locateNow(); return; }

      /* ---- 내 상태 (운동 중 · 운동 가능 시간) ---- */
      if (ev.target.closest('[data-mystat-work]')) {
        ev.preventDefault();
        toggleMine({ working: !N().myStatus(model.scope).working });
        return;
      }
      if (ev.target.closest('[data-mystat-free]')) {
        ev.preventDefault();
        var freeNow = !N().myStatus(model.scope).freeNow;
        toggleMine({ freeNow: freeNow });
        UI.toast(freeNow ? '지금 운동 가능으로 켰어요 · 지도에 내 불이 켜져요' : '지금 운동 가능을 껐어요');
        return;
      }
      var mrange = ev.target.closest('[data-mystat-range]');
      if (mrange) { ev.preventDefault(); pickRange(mrange.getAttribute('data-mystat-range')); return; }

      /* ---- 내 집 · 반경 5km ---- */
      if (ev.target.closest('[data-gym-home]')) { ev.preventDefault(); openHomeSheet(); return; }
      if (ev.target.closest('[data-gym-onlylit]')) {
        ev.preventDefault();
        /* 보여 줄 동호인이 없으면 누를 수 없게 두었습니다(비활성) — 여기서도 한 번 더 막습니다 */
        var litPack = peopleOf(model);
        if (!peopleScope(model, litPack).length) return;
        model.onlyLit = !model.onlyLit;
        UI.haptic(6);
        refresh();
        return;
      }
      /* 동네 동호인 — 5km 밖까지 전국으로 넓혀 보기 ↔ 다시 5km 이내만 (2026-12-30 12:00 점검 ③) */
      if (ev.target.closest('[data-gym-people-all]')) {
        ev.preventDefault();
        model.peopleAll = !model.peopleAll;
        UI.haptic(6);
        refresh();
        return;
      }

      /* ---- 동네 동호인 ---- */
      var person = ev.target.closest('[data-gym-person]');
      if (person) { ev.preventDefault(); raisePerson(person.getAttribute('data-gym-person')); return; }
      if (ev.target.closest('[data-gym-person-close]')) { ev.preventDefault(); closePerson(); return; }
      var matchBtn = ev.target.closest('[data-gym-match]');
      if (matchBtn) { ev.preventDefault(); matchPerson(matchBtn.getAttribute('data-gym-match'), ctx, 'match'); return; }
      var chatBtn = ev.target.closest('[data-gym-chat]');
      if (chatBtn) { ev.preventDefault(); chatPerson(chatBtn.getAttribute('data-gym-chat'), ctx); return; }
      var profBtn = ev.target.closest('[data-gym-profile]');
      if (profBtn) { ev.preventDefault(); matchPerson(profBtn.getAttribute('data-gym-profile'), ctx, 'profile'); return; }
      var findMates = ev.target.closest('[data-gym-find-mates]');
      if (findMates) { ev.preventDefault(); findRealMates(ctx); return; }

      /* ---- 지도 안 게스트 모집 ---- */
      if (ev.target.closest('[data-gym-far]')) {
        ev.preventDefault();
        model.farOpen = !model.farOpen;
        UI.haptic(6);
        refresh();
        return;
      }
      if (ev.target.closest('[data-gym-recruit-new]')) {
        ev.preventDefault();
        if (model.recruitOpen) { model.recruitOpen = false; refresh(); }
        else { openRecruitForm(model.focus && G().get(model.focus) ? G().get(model.focus).name : ''); }
        return;
      }
      var recGym = ev.target.closest('[data-gym-recruit-gym]');
      if (recGym) {
        ev.preventDefault();
        var rv = G().get(recGym.getAttribute('data-gym-recruit-gym'));
        openRecruitForm(rv ? rv.name : '');
        return;
      }
      var recPlace = ev.target.closest('[data-gymrec-place]');
      if (recPlace) {
        ev.preventDefault();
        model.draft = model.draft || {};
        model.draft.place = recPlace.getAttribute('data-gymrec-place') || '';
        var inp = page && page.querySelector('[data-gymrec="place"]');
        if (inp) inp.value = model.draft.place;
        Array.prototype.forEach.call(page.querySelectorAll('[data-gymrec-place]'), function (n) {
          var on = n === recPlace;
          n.classList.toggle('is-on', on);
          n.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        UI.haptic(6);
        return;
      }
      /* 모집 급수 칩 — 한 개만 켜지고, 같은 칩을 다시 누르면 풀립니다 (2026-12-14 12:00 점검 ①) */
      var recLevel = ev.target.closest('[data-gymrec-levelval]');
      if (recLevel) {
        ev.preventDefault();
        var lv = recLevel.getAttribute('data-gymrec-levelval') || '';
        model.draft = model.draft || {};
        model.draft.level = (String(model.draft.level || '') === lv) ? '' : lv;
        Array.prototype.forEach.call(page.querySelectorAll('[data-gymrec-levelval]'), function (n) {
          var on = String(n.getAttribute('data-gymrec-levelval') || '') === String(model.draft.level || '');
          n.classList.toggle('is-on', on);
          n.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        UI.haptic(6);
        return;
      }
      var recFee = ev.target.closest('[data-gymrec-feeval]');
      if (recFee) {
        ev.preventDefault();
        var fee = recFee.getAttribute('data-gymrec-feeval') || '';
        model.draft = model.draft || {};
        model.draft.fee = model.draft.fee === fee ? '' : fee;
        Array.prototype.forEach.call(page.querySelectorAll('[data-gymrec-feeval]'), function (n) {
          var on = n.getAttribute('data-gymrec-feeval') === model.draft.fee;
          n.classList.toggle('is-on', on);
          n.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        UI.haptic(6);
        return;
      }
      if (ev.target.closest('[data-gym-recruit-post]')) { ev.preventDefault(); postRecruit(ctx); return; }
      var recOpen = ev.target.closest('[data-gym-recruit-open]');
      if (recOpen) { ev.preventDefault(); joinRecruit(recOpen.getAttribute('data-gym-recruit-open'), ctx); return; }

      var fav = ev.target.closest('[data-gym-fav]');
      if (fav) { ev.preventDefault(); toggleFav(fav.getAttribute('data-gym-fav'), ctx); return; }

      var filter = ev.target.closest('[data-gym-filter]');
      if (filter) {
        ev.preventDefault();
        model.onlyFav = filter.getAttribute('data-gym-filter') === 'fav';
        UI.haptic(6);
        refresh();
        return;
      }

      var all = ev.target.closest('[data-gym-all]');
      if (all) { ev.preventDefault(); UI.haptic(6); fitAll(); return; }

      /* 목록 범위 토글 — 반경 5km 이내 ↔ 전국 120곳 (12-06 12:00 점검 ①) */
      if (ev.target.closest('[data-gym-radius]')) {
        ev.preventDefault();
        model.radiusAll = !model.radiusAll;
        UI.haptic(6);
        refresh();
        return;
      }

      /* 권역 칩 — 누르면 그 권역만 남기고 지도를 그 권역에 맞춥니다 */
      var reg = ev.target.closest('[data-gym-region]');
      if (reg) {
        ev.preventDefault();
        var key = reg.getAttribute('data-gym-region') || 'all';
        if (model.region !== key) {
          model.region = key;
          model.focus = '';
          UI.haptic(6);
          refresh();
        }
        return;
      }

      /* bm-v1.178.0 — Day 24 빈 상태의 [검색·필터 초기화] — 검색어·권역·들여다보던 체육관을 한 번에 풉니다
       * bm-v1.183.0 — Day 25: 지우는 일은 clearSearchFilters 한 함수가 맡습니다(× 버튼과 같은 길) */
      if (ev.target.closest('[data-gym-reset]')) {
        ev.preventDefault();
        clearSearchFilters(model);
        UI.haptic(6);
        UI.toast('검색·필터를 풀었어요');
        refresh();
        return;
      }

      /* × 버튼·후보 상자의 '검색 지우기' — 검색어만 지우고 보던 권역·체육관은 그대로 */
      if (ev.target.closest('[data-gym-search-clear]')) {
        ev.preventDefault();
        clearSearchFilters(model, { region: false, focus: false });
        UI.haptic(6);
        refresh();
        return;
      }

      var geoBtn = ev.target.closest('[data-gym-geo]');
      if (geoBtn) { ev.preventDefault(); toggleGeo(); return; }

      if (ev.target.closest('[data-gym-focus-clear]')) {
        ev.preventDefault();
        model.focus = '';
        model.suggestOpen = false;
        refresh();
        fitSeoul();
        return;
      }

      var jump = ev.target.closest('[data-gym-jump]');
      if (jump) { ev.preventDefault(); focusVenue(jump.getAttribute('data-gym-jump')); return; }

      var pin = ev.target.closest('[data-gym-pin]');
      if (pin) {
        ev.preventDefault();
        var pid = pin.getAttribute('data-gym-pin');
        if (optsRef.onPick) { pick(pid); return; }
        /* 핀을 누르면 그 체육관까지의 방향·거리·시간이 바로 뜨고 지도도 함께 맞춰집니다 */
        selectVenue(pid, { scroll: false, card: false });
        raiseCard(pid);
        return;
      }

      var view = ev.target.closest('[data-gym-view]');
      if (view) { ev.preventDefault(); selectVenue(view.getAttribute('data-gym-view'), { scroll: true }); return; }

      var club = ev.target.closest('[data-gym-club]');
      if (club) { ev.preventDefault(); setClub(club.getAttribute('data-gym-club'), ctx); return; }

      var pickBtn = ev.target.closest('[data-gym-pick]');
      if (pickBtn) { ev.preventDefault(); pick(pickBtn.getAttribute('data-gym-pick')); return; }
    });

    /* 검색 — 한 글자 치고 바로 거르되, 줄마다 다시 그리지 않게 120ms 만 기다립니다 */
    var searchTimer = null;
    root.addEventListener('input', function (ev) {
      var box = ev.target.closest && ev.target.closest('[data-gym-search]');
      if (!box) return;
      var val = box.value || '';
      var host = box.closest('.gymsearch');
      if (host) host.classList.toggle('has-q', !!val);
      if (searchTimer) clearTimeout(searchTimer);
      model.suggestOpen = true;
      searchTimer = setTimeout(function () {
        searchTimer = null;
        if (!page) return;
        /* 입력 칸은 그대로 두고 목록·핀·안내만 바꿉니다(커서가 날아가지 않게) */
        model.query = val;
        /* v1.132 — 다른 이름을 치기 시작하면 '후기로 남은 곳' 카드는 접습니다 */
        if (model.reviewName && String(val).trim() !== model.reviewName) model.reviewName = '';
        model.suggestOpen = !!String(val).trim();
        refresh();
      }, 120);
    });
    root.addEventListener('search', function (ev) {
      var box = ev.target.closest && ev.target.closest('[data-gym-search]');
      if (!box) return;
      model.query = box.value || '';
      refresh();
    });
  }

  BM.views = BM.views || {};
  BM.views.gyms = {
    render: render,
    open: open,
    openVenue: openVenue,
    openReview: openReview,
    close: close,
    isOpen: function () { return !!page; },
    visible: visible,
    focusVenue: focusVenue,
    /* bm-v1.183.0 — 검색어·필터 풀기는 이 함수 하나 (테스트가 같은 함수를 부릅니다) */
    clearSearchFilters: clearSearchFilters,
    /* bm-v1.82.0 — 방향·거리·시간·길찾기 (테스트가 같은 함수를 씁니다) */
    routeInfo: routeInfo, bearingDeg: bearingDeg, dir8: dir8, metersLabel: metersLabel,
    minLabel: minLabel, navLinks: navLinks, meStart: meStart, selectVenue: selectVenue,
    link: gymLink,
    linkOrText: linkOrText,
    reviewLink: reviewLink
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
