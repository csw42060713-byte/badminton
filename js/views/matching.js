/* ============================================================
 * views/matching.js — 1:1 매칭 (찾기 · 받은 요청 · 보낸 요청 · 대화)
 *
 * 흐름: 찾기 탭에서 급수·지역·종목·성별로 좁히고, 카드를 누르면 상대 프로필을
 *      확인한 뒤 '요청 보내기'(하트 2)로 신청합니다. 확인 없이 바로 신청되지 않습니다.
 *      받은 요청은 목록에서 바로 수락/거절할 수 있고, 수락하면 채팅방이 열립니다.
 *      보낸 요청은 대기/수락/거절 상태가 그대로 보입니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;
  var UI = BM.ui;
  var LB = BM.labels;
  BM.views = BM.views || {};

  var noteDrafts = {};   /* 선수별 '한마디' 임시 저장 */

  /* ============================================================
   * 입력값 사전 검증 (bm-v1.149.0 · Day 18 코딩 팁)
   *  · 이 화면의 입력은 사람이 직접 쓰는 글(한마디·클럽·소개)뿐입니다 — 날짜·숫자 칸이 없어
   *    '지나간 날짜·음수'는 해당 없고, '빈칸(한마디는 선택)'은 그대로 두되 너무 긴 글은 막습니다.
   *  · 한마디 60자 · 클럽 20자 · 소개 80자 — 넘으면 바로 옆에 한 줄을 적고
   *    보내기/저장 버튼을 disabled 로 잠급니다(서버 액션도 같은 규칙으로 다시 막음).
   * ============================================================ */
  var NOTE_MAX = 60, CLUB_MAX = 20, BIO_MAX = 80;

  function lenOf(v) { return String(v == null ? '' : v).replace(/^\s+|\s+$/g, '').length; }

  function noteIssue(v) {
    var n = lenOf(v);
    return n > NOTE_MAX ? '한마디는 ' + NOTE_MAX + '자까지예요 (지금 ' + n + '자)' : '';
  }

  function noteCount(v) {
    var n = lenOf(v);
    return n > NOTE_MAX ? noteIssue(v) : (n + ' / ' + NOTE_MAX + '자');
  }

  function cardIssues(c) {
    c = c || {};
    var out = { club: '', bio: '', blocking: [], hint: '' };
    if (lenOf(c.club) > CLUB_MAX) {
      out.club = '클럽은 ' + CLUB_MAX + '자까지 적을 수 있어요';
      out.blocking.push(out.club);
    }
    if (lenOf(c.bio) > BIO_MAX) {
      out.bio = '소개는 ' + BIO_MAX + '자까지 적을 수 있어요';
      out.blocking.push(out.bio);
    }
    out.hint = out.blocking.join(' · ');
    return out;
  }

  function meKey(state) { return (state.me && state.me.key) || ''; }

  /* 내 매칭 카드 — 카드가 없거나 비어 있는 칸은 계정 프로필 값으로 채웁니다.
   *  bm-v1.198.0 — 2026-12-17 점검: 카드를 만들기 전에는 이 함수가 {} 를 돌려주어
   *  목록의 궁합이 모두 35로 같았고, 같은 사람이 편지지에서는 51로 보였습니다(계정 프로필로 계산).
   *  이제 두 화면이 같은 값(내 계정 급수·종목·지역·클럽)을 씨서 계산합니다.
   *  카드에 적은 값이 있으면 언제나 카드가 이깁니다. */
  function myProfile(state) {
    var me = state.me || {};
    var card = (state.data.matchProfiles || []).filter(function (m) { return m.userKey === me.key; })[0] || {};
    return {
      level: card.level || me.level || '',
      discipline: card.discipline || me.discipline || '',
      region: card.region || me.region || '',
      club: card.club || me.club || '',
      availability: card.availability || '',
      experience: card.experience || '',
      style: card.style || me.style || '',
      gender: card.gender || ''
    };
  }

  function profileOf(state, key) {
    return (state.data.matchProfiles || []).filter(function (m) { return m.userKey === key; })[0] || null;
  }

  /* 매칭 카드가 없어도 프로필 행은 있으므로, 카드가 없으면 프로필로 대신합니다 */
  function personOf(state, key) {
    var p = profileOf(state, key);
    if (p) return p;
    var d = D.profileOf(state.data.idx, key) || {};
    return {
      userKey: key, nick: d.nick || '회원', level: d.level || '', discipline: d.discipline || '',
      region: '', club: '', availability: '', experience: '', bio: d.bio || '',
      gender: '비공개', style: D.normalizeStyle(d.theme && d.theme.style), theme: d.theme || null
    };
  }

  function latest(list) {
    return U.sortBy(list, function (r) { return r.createdAt || ''; }, true)[0] || null;
  }

  function statusOf(state, p) {
    var me = meKey(state);
    var requests = state.data.requests || [];
    var mine = latest(requests.filter(function (r) { return r.userKey === me && r.target === p.userKey; }));
    var incoming = latest(requests.filter(function (r) {
      return r.target === me && r.userKey === p.userKey && r.status === '대기';
    }));
    var acceptedIn = latest(requests.filter(function (r) {
      return r.target === me && r.userKey === p.userKey && r.status === '수락';
    }));
    var fs = D.friendState(state.data.idx, me, p.userKey);
    var thread = (state.data.threads || []).filter(function (t) { return t.other === p.userKey; })[0];
    var room = (state.data.rooms || []).filter(function (r) { return r.other === p.userKey; })[0];
    return {
      mine: mine,
      incoming: incoming,
      incomingAccepted: acceptedIn,
      friend: fs,
      accepted: (mine && mine.status === '수락') || !!acceptedIn,
      canChat: D.canChatWith(state.data.idx, me, p.userKey),
      room: room,
      roomId: (thread && thread.roomId) || (fs.state === 'friends' && fs.acceptId) ||
        (room && room.roomId) || (mine && mine.status === '수락' && mine.id) || (acceptedIn && acceptedIn.id) || ''
    };
  }

  function pendingIncoming(state) {
    var me = meKey(state);
    return U.sortBy((state.data.requests || []).filter(function (r) {
      return r.target === me && r.status === '대기';
    }), function (r) { return r.createdAt || ''; }, true);
  }

  /* 수락한 지 얼마 안 된 편지 — 목록에서 사라지지 않고 '1:1 대화하기'로 이어 줍니다 */
  function acceptedIncoming(state, limit) {
    var me = meKey(state);
    return U.sortBy((state.data.requests || []).filter(function (r) {
      return r.target === me && r.status === '수락';
    }), function (r) { return r.createdAt || ''; }, true).slice(0, limit || 3);
  }

  function sentRequests(state) {
    var me = meKey(state);
    /* bm-v1.114.0 — 내가 취소한 요청은 보낸 목록에서 조용히 걷어냅니다(행은 남겨 기록 보존) */
    return U.sortBy((state.data.requests || []).filter(function (r) { return r.userKey === me && r.status !== '취소'; }),
      function (r) { return r.createdAt || ''; }, true);
  }

  /* 함께 치기 좋은 때 — 받은·보낸 요청 카드의 한 줄 (bm-v1.114.0) */
  function overlapLine(state, otherKey) {
    var ov = D.matchOverlap(state.data.idx, meKey(state), otherKey, state.me || {});
    if (!ov.text) return '';
    return '<p class="rq__fit' + (ov.tone === 'good' ? ' is-good' : '') + '">' +
      UI.icon('clock') + U.esc(ov.text) + '</p>';
  }

  /* ---------- 필터 ---------- */
  function filterOf(state) {
    return state.ui.matchFilter || {};
  }

  function activeFilterCount(state) {
    return D.activeFilters(filterOf(state)).length;
  }

  /* 처음 들어오면 아무 조건도 고르지 않은 '안내' 상태입니다.
   * 급수·지역·종목·성별을 고르거나 검색어를 넣거나 '전체'를 누르면 목록이 나옵니다. */
  function searchStarted(state) {
    return D.matchSearchActive(filterOf(state), state.ui.matchStarted);
  }

  function sortOf(state) {
    return state.ui.matchSort === 'recent' ? 'recent' : 'score';
  }

  /* '전체 선수 보기'로 들어온 상태인지 — 이때만 14일 넘게 쉬는 선수까지 보입니다 */
  function showsResting(state) {
    return !!(state && state.ui && state.ui.matchShowRest);
  }

  /* 정렬 버튼 — 지금 고른 기준이 눌린 상태로 뚜렷이 보이게 aria-pressed까지 맞춥니다 */
  function sortSeg(state) {
    return '<div class="sortseg" role="group" aria-label="정렬 기준">' +
      '<button type="button" class="sortseg__b' + (sortOf(state) === 'score' ? ' is-on' : '') + '"' +
      ' data-sort="score" aria-pressed="' + (sortOf(state) === 'score' ? 'true' : 'false') + '">궁합순</button>' +
      '<button type="button" class="sortseg__b' + (sortOf(state) === 'recent' ? ' is-on' : '') + '"' +
      ' data-sort="recent" aria-pressed="' + (sortOf(state) === 'recent' ? 'true' : 'false') + '">최근순</button>' +
      '</div>';
  }

  function tabOf(state) {
    var t = state.ui.matchTab;
    return (t === 'in' || t === 'out' || t === 'chat') ? t : 'find';
  }

  function valueOf(f, key) {
    var v = f[key];
    return v && v !== '전체' ? v : '';
  }

  /* 필터 버튼 + 펼친 칩 묶음. 상태가 바뀌면 이 영역만 다시 그립니다. */
  function filterBar(state) {
    return '<div class="fwrap" data-region="filters" data-sig="' + U.esc(filterSig(state)) + '">' +
      filterBarOnly(state) + '</div>';
  }

  function filterSig(state) {
    var f = filterOf(state);
    return [f.level || '', f.gender || '', f.region || '', f.discipline || '',
      state.ui.matchFilterOpen || '', searchStarted(state) ? '1' : '0'].join('|');
  }

  function searchBar(state) {
    var q = filterOf(state).query || '';
    return '<div class="searchbar' + (q ? ' is-filled' : '') + '">' +
      '<span class="searchbar__ico">' + UI.icon('search') + '</span>' +
      '<input type="search" data-search-input enterkeyhint="search" autocomplete="off" spellcheck="false"' +
      ' placeholder="닉네임, 지역, 클럽으로 찾기" aria-label="플레이어 검색" value="' + U.esc(q) + '">' +
      '<button type="button" class="searchbar__clear" data-act="clear-search" aria-label="검색어 지우기"' +
      (q ? '' : ' hidden') + '>' + UI.icon('close') + '</button>' +
      '</div>';
  }

  function genderPill(p) {
    var g = D.normalizeGender(p.gender);
    if (!g || g === '비공개') return '';
    return '<span class="pill pill--gender pill--' + (g === '여성' ? 'f' : 'm') + '">' + U.esc(g) + '</span>';
  }

  function gradePill(p) {
    return '<span class="pill pill--grade">' + U.esc(p.level || LB.gradeMissing) + '</span>';
  }

  /* 지역 · 주 체육관 — 체육관 이름이 등록된 체육관과 이어지면 눌러서 지도를 엽니다 */
  function metaHtml(p) {
    var parts = [];
    if (p && p.region) parts.push(U.esc(p.region));
    if (p && p.club) parts.push((BM.views && BM.views.gyms && BM.views.gyms.link(p.club)) || U.esc(p.club));
    return parts.join(' · ');
  }

  /* '주 체육관' 칸 — 이름을 누르면 지도로 (지역·주소·코트 수 확인) */
  function clubHtml(p) {
    var club = p && p.club;
    if (!club) return '<span class="muted">미입력</span>';
    var link = (BM.views && BM.views.gyms) ? BM.views.gyms.link(club) : '';
    return link || U.esc(club);
  }

  /* ---------- 목록 카드 ---------- */
  /* bm-v1.201.0 (Day 30) — 하트 숫자는 js/ads.js heartSummary 한곳에서만 셉니다.
   *  · 예전에는 이 파일에서만 잔액을 7번 읽고, 화면마다 '몇 개 부족'을 따로 계산했습니다.
   *  · ads 모듈을 못 읽은 아주 오래된 캐시에서도 화면이 멈추지 않게 같은 값을 그대로 세는 대비책만 둡니다. */
  function heartSummaryOf(src) {
    if (BM.ads && typeof BM.ads.heartSummary === 'function') return BM.ads.heartSummary(src);
    var st = (src && src.state) || src || {};
    var h = (st.data && st.data.hearts) || st.hearts || st || {};
    var cost = Math.max(1, Number(D.HEART_RULES.MATCH_COST) || 2);
    var gift = Math.max(1, Number(D.HEART_RULES.GIFT_COST) || 1);
    var bal = Math.max(0, Number(h.balance) || 0);
    return {
      balance: bal, matchCost: cost, giftCost: gift,
      canAfford: function (n) { return bal >= Math.max(0, Number(n) || cost); },
      shortOf: function (n) { return Math.max(0, (Math.max(0, Number(n) || cost)) - bal); }
    };
  }

  /* bm-v1.80.0 — 다른 사람의 커스텀 라켓 한 자루 (급수·지역 옆에 작게)
   *  bm-v1.87.0 — 탭하면 그 사람 라켓 구경 시트(응원 · 1:1 매칭)로 이어집니다 */
  function racketMini(state, userKey) {
    if (!BM.racketcustom) return '';
    return '<button type="button" class="pcard__rk" data-rk-person="' + U.esc(userKey) + '"' +
      ' aria-label="커스텀 라켓 구경">' +
      BM.racketcustom.personHtml(state, userKey) + '</button>';
  }

  /* 2026-12-13 06:00 — 목록 카드와 프로필 모달이 같은 말을 쓰도록 한 곳에서 만듭니다.
   * 2026-12-23 저녁 점검 ① — 예전에는 '전체 선수 보기'에선 '휴식 중', 기본 추천에 남은
   *  친구·대화 중인 분은 '오래전'이라 같은 상태가 두 이름이었습니다. 이제 배지 글자는
   *  어디서나 공통 라벨의 '휴식 중' 하나만 쓰고, 왜 목록에 남았는지는 title(이유)로만 덧붙입니다.
   * 2026-12-19 12:00 점검 ③ — '오래전'인데도 왜 목록에 있는지 배지 옆에 이유를 붙입니다
   *  (친구는 이미 '친구' 배지가 있고, 1:1 대화 중·요청 중만 덧붙입니다). */
  function keepTag(state, p, opts) {
    if (!state || !p) return '';
    var idx = state.data && state.data.idx;
    var fs = (idx && D.friendState) ? D.friendState(idx, meKey(state), p.userKey) : null;
    if (fs && fs.state === 'friends') return '';        /* '친구' 배지가 이미 이유를 말합니다 */
    var st = statusOf(state, p);
    /* 2026-12-27 18:00 점검 ③ — 기본 추천 '친구 · 대화 중인 분' 묶음 안에서는 구역 제목이
     *  이미 대화 중인 분이라고 알려 주므로 카드에 '대화 중' 배지를 겹쳐 붙이지 않습니다.
     *  (받은 요청·요청 중은 제목에 없는 내용이라 그대로 둡니다) */
    if (st.canChat || st.room) {
      if (opts && opts.keptGroup) return '';
      return '<span class="pill pill--keep" title="1:1 대화 중인 상대라 활동이 오래돼도 함께 보여요">대화 중</span>';
    }
    if (st.incoming) return '<span class="pill pill--keep" title="받은 매칭 요청이 있어 활동이 오래돼도 함께 보여요">받은 요청</span>';
    if (st.mine && st.mine.status && st.mine.status !== '거절' && st.mine.status !== '취소') {
      return '<span class="pill pill--keep" title="보낸 매칭 요청이 있어 활동이 오래돼도 함께 보여요">요청 중</span>';
    }
    return '';
  }

  function restBadge(state, p, opts) {
    if (!D.isInactiveProfile(p)) return '';
    /* 2026-12-21 06:00 점검 ② — '전체 선수 보기'에서도 이미 대화 중인 상대는
     * '휴식 중'만 남기지 않고 '대화 중' 이유 배지를 함께 붙여, 기본 추천 화면과
     * 같은 기준으로 대화 중인 상대를 알아볼 수 있게 합니다.
     * 2026-12-23 저녁 점검 ① — 배지 글자·클래스는 어느 목록에서나 하나로 통일합니다.
     * 기본 추천에 남은 친구·대화 중인 분만 말풍선(title)으로 이유를 알려 줍니다.
     * 2026-12-27 18:00 점검 ③ — 묶음 제목과 겹치는 '대화 중' 배지는 묶음 안 카드에서 뺍니다(opts.keptGroup). */
    var keptReason = !showsResting(state);
    var title = keptReason ? LB.quietTitle(D.INACTIVE_HIDE_DAYS) : LB.restTitle(D.INACTIVE_HIDE_DAYS);
    return '<span class="pill pill--rest" title="' + U.esc(title) + '">' + LB.status.rest + '</span>' + keepTag(state, p, opts);
  }

  function playerCard(p, state, opts) {
    var st = statusOf(state, p);
    var mp = myProfile(state);
    var scored = D.matchScore(mp, p, mp);
    var key = U.esc(p.userKey);
    var meta = metaHtml(p);
    var quiet = D.isInactiveProfile(p);
    var restBadgeHtml = restBadge(state, p, opts);
    var spec = [p.availability, p.experience].filter(Boolean).join(' · ');

    var action;
    if (st.incoming) {
      action = '<button class="btn btn--primary btn--sm" data-open-profile="' + key + '">' +
        '받은 요청 확인</button>';
    } else if (st.canChat && st.roomId) {
      action = '<button class="btn btn--primary btn--sm" data-open-chat="' + U.esc(st.roomId) + '" data-other="' + key + '">' +
        '채팅하기' + (st.room && st.room.unread ? ' <i class="badge">' + st.room.unread + '</i>' : '') + '</button>';
    } else if (st.mine && st.mine.status !== '거절' && st.mine.status !== '취소') {
      action = '<span class="pcard__state">보낸 요청 · ' + U.esc(st.mine.status) + '</span>';
    } else {
      action = '<button class="btn btn--ghost btn--sm" data-open-profile="' + key + '">' +
        '프로필 보고 요청하기</button>';
      /* 2026-12-29 18:00 점검 ② — 카드마다 '수락 시 하트 N개 차감 · 보유 M개'를 되풀이해
       *  카드가 길고 산만했습니다. 바로 위 내 카드의 '하트 M · 수락하면 보낸 분 하트 N개 차감'과
       *  프로필·요청 확인 시트의 안내로 충분히 전달되므로 목록 카드에서는 덧붙이지 않습니다. */
    }

    /* bm-v1.120.0 — 카드 한 장이 한눈에 읽히도록 3단으로 정리했습니다.
     *  상단: 프로필(사진·닉네임·급수·성별) + 오른쪽 궁합 점수
     *  중단: 한 줄 소개와 태그(종목·스타일·가능 시간·궁합 이유)
     *  하단: 응원·하트 안내·매칭 버튼 (구분선으로 살짝 나눔) */
    return '<article class="pcard' + (quiet ? ' pcard--rest' : '') + '" data-player="' + key + '" data-open-profile="' + key + '">' +
      '<div class="pcard__top">' + UI.avatar(p, 50) +
      '<div class="pcard__id"><div class="pcard__name">' + U.esc(p.nick) +
      gradePill(p) + genderPill(p) +
      (st.friend.state === 'friends' ? '<span class="pill pill--friend">친구</span>' : '') +
      restBadgeHtml + '</div>' +
      '<p class="pcard__meta">' + racketMini(state, p.userKey) + (meta || LB.regionMissing) + '</p></div>' +
      '<div class="pcard__side"><div class="fit"><strong>' + scored.score + '</strong><span>궁합</span></div></div></div>' +
      '<div class="pcard__mid">' +
      (p.discipline || p.style || spec ? '<p class="pcard__spec" data-rk-person="' + key + '">' +
        (p.discipline ? '<span class="eventchip is-on">' + U.esc(p.discipline) + '</span>' : '') +
        (p.style ? '<span class="pill pill--style">' + U.esc(p.style) + '</span>' : '') +
        (spec ? '<span class="pcard__spec-t">' + U.esc(spec) + '</span>' : '') + '</p>' : '') +
      (p.bio ? '<p class="pcard__bio">' + U.esc(p.bio) + '</p>' : '') +
      (scored.reasons.length ? '<p class="pcard__why">' + U.esc(scored.reasons.slice(0, 2).join(' · ')) + '</p>' : '') +
      '</div>' +
      '<div class="pcard__act">' +
      /* bm-v1.79.0 — 요청 전에도 부담 없이 건네는 '응원 하트 1개'(카드 안에서 바로)
       * 2026-11-30 — 💛가 단순 좋아요인지 하트를 쓰는지 몰랐던 지적: 잃는 하트 수를 버튼에 표시
       * bm-v1.120.0 — 상단에서 액션 줄 왼쪽으로 옮겨 시선이 위→아래로 흐르게
       * bm-v1.124.0 — 출시 전 축소 정리(기획 제안 ④): 요청·대화만 또렷하게 남기고
       *  응원 하트는 화면에서 숨깁니다. 보내기 함수(giftHeart)와 기록은 그대로예요. */
      '<button type="button" class="cheerbtn cheerbtn--sm" hidden data-cheer="' + key + '"' +
      ' aria-label="' + U.esc(p.nick) + '님에게 응원 하트 ' + D.HEART_RULES.GIFT_COST + '개 보내기">' +
      '<span class="cheerbtn__ico" aria-hidden="true">💛</span>응원<i class="cheerbtn__cost">-' + D.HEART_RULES.GIFT_COST + '</i></button>' +
      action + '</div></article>';
  }

  /* ---------- 결과 계산 ---------- */
  /* 조건에 맞는 카드 전부 (14일 미접속 숨김 전) */
  function matchedPlayers(state) {
    return D.filterPlayers(state.data.matchProfiles || [], filterOf(state), { excludeKey: meKey(state) });
  }

  /* bm-v1.59.0 — 최근 14일 안에 활동한 사람만 목록에 남깁니다.
   * 본인·친구·대화 중인 상대는 대화가 끊기지 않게 그대로 둡니다(js/domain.js).
   * 2026-12-04 — '전체 선수 보기'로 들어왔을 때는 쉬고 있는 선수까지 그대로 보여 줍니다. */
  function sortedPlayers(state) {
    var mp = myProfile(state);
    var pool = matchedPlayers(state);
    if (!showsResting(state)) pool = D.withoutInactive(pool, state.data.idx, meKey(state));
    var list = pool.map(function (p) { return { p: p, s: D.matchScore(mp, p, mp).score }; });
    if (sortOf(state) === 'recent') {
      list.sort(function (a, b) {
        var A = a.p.createdAt || '', B = b.p.createdAt || '';
        if (A !== B) return A < B ? 1 : -1;
        return b.s - a.s;
      });
    } else {
      list.sort(function (a, b) { return b.s - a.s; });
    }
    return list;
  }

  function visiblePlayers(state) {
    return sortedPlayers(state).map(function (x) { return x.p; });
  }

  function resultsSig(state) {
    var f = filterOf(state);
    var reqs = (state.data.requests || []).map(function (r) { return r.id + ':' + r.status; }).join(',');
    var rooms = (state.data.rooms || []).map(function (r) { return r.roomId + ':' + r.unread; }).join(',');
    /* 14일 미접속으로 숨는 사람이 바뀌면 목록도 다시 그립니다 (bm-v1.59.0) */
    var acts = (state.data.matchProfiles || []).map(function (p) {
      return (p.userKey || '') + ':' + (p.activityAt || '');
    }).join(',');
    return [f.level || '', f.gender || '', f.region || '', f.discipline || '', f.query || '',
      searchStarted(state) ? '1' : '0', showsResting(state) ? '1' : '0',
      sortOf(state), (state.data.matchProfiles || []).length, reqs, rooms, acts,
      (state.me && state.me.nick) || '', (state.me && state.me.theme && state.me.theme.avatar) || ''].join('|');
  }

  /* bm-v1.84.0 — 조건을 고르기 전 첫 화면에도 선수를 바로 보여 줍니다.
   *  · 예전에는 '전체를 누르세요' 안내 카드만 있어 빈 화면처럼 보였습니다.
   *  · 내 동네(지역) → 비슷한 급수 → 궁합 점수 순으로 6명을 먼저 추립니다. */
  function recommendPlayers(state, max) {
    var mp = myProfile(state);
    var me = (state && state.me) || {};
    var f = filterOf(state);
    var reg = f.region || mp.region || me.region || '';
    var lvl = D.normalizeGrade(f.level || mp.level || me.level || '');
    var list = sortedPlayers(state).map(function (x) {
      var near = 0;
      if (reg && x.p.region && x.p.region === reg) near += 2;
      if (lvl && D.normalizeGrade(x.p.level) === lvl) near += 1;
      return { p: x.p, near: near, s: x.s };
    });
    list.sort(function (a, b) {
      if (a.near !== b.near) return b.near - a.near;
      return b.s - a.s;
    });
    return list.slice(0, Math.max(1, max || 6)).map(function (x) { return x.p; });
  }

  /* 2026-12-29 18:00 점검 ① — 추천에 남은 분이 모두 오래 쉬는 친구·대화 중인 분뿐일 때
   *  '추천 2명 찾음'은 새로 활동한 추천이 2명 있는 것처럼 읽혀, 바로 아래 안내
   *  ('최근 14일 안에 새로 활동한 추천 선수는 없어요')와 어긋났습니다.
   *  이때는 새 활동 추천 0명과 친구·대화 중인 분 N명을 나눠 적습니다. */
  function recommendBar(state, rec) {
    var active = (rec && rec.active) ? rec.active.length : 0;
    var kept = (rec && rec.kept) ? rec.kept.length : 0;
    var head = groupsAllKept(rec)
      ? '<span class="resultbar__line"><span class="resultbar__rec">추천</span> <b>0</b>명</span>' +
        '<span class="resultbar__kept">친구·대화 중인 분 <b>' + kept + '</b>명</span>'
      : '<span class="resultbar__rec">추천</span> <b>' + (active + kept) + '</b>명 찾음';
    return '<div class="resultbar resultbar--rec">' +
      '<p>' + head + '</p>' +
      sortSeg(state) + '</div>';
  }

  /* 추천 목록을 '최근 활동'과 '오래전이지만 친구·대화 중이라 함께 보여 주는 분'으로 나눕니다 */
  function splitRecommended(state, list) {
    var active = [], kept = [];
    (list || []).forEach(function (p) {
      (D.isInactiveProfile(p) ? kept : active).push(p);
    });
    return { active: active, kept: kept };
  }

  /* 조건을 고르기 전 첫 화면 — 추천 선수 목록 (없을 때만 안내) */
  function defaultHtml(state) {
    var list = recommendPlayers(state, 6);
    if (!list.length) {
      var nobody = !(state.data.matchProfiles || []).some(function (p) { return p.userKey !== meKey(state); });
      var hidden = D.inactiveHiddenCount(matchedPlayers(state), state.data.idx, meKey(state));
      return (nobody
        ? UI.emptyState('search', '아직 등록된 선수가 없어요',
          '첫 번째 선수가 되어 보세요. 내 카드를 만들면 여기에 상대가 나타나요.',
          '<button type="button" class="btn btn--primary btn--sm mt8" data-act="edit-match">내 매칭 카드 만들기</button>')
        : UI.emptyState('search', hidden ? '지금은 다들 잠시 쉬는 중이에요' : '조건에 맞는 플레이어가 없어요',
          hidden
            ? LB.recentEmpty(D.INACTIVE_HIDE_DAYS)
            : '급수·지역 조건을 바꿔 보세요.',
          '<button type="button" class="btn btn--ghost btn--sm mt8" data-act="reset-filter">조건 초기화</button>')) +
        '<p class="resultbar__quiet">조건을 고르면 그 조건에 맞춰 다시 찾아드려요.</p>';
    }
    /* 2026-12-19 12:00 점검 ③ — '최근 14일 안에 활동한 분들만 보여 드려요' 안내 바로 아래
     * 추천 2명이 모두 '오래전' 배지가 붙은 경우가 있었습니다. 두 기준을 섞지 않도록
     * 최근 활동한 추천을 먼저 보여 주고, 오래전이지만 함께 남은 친구·대화 중인 분은
     * 따로 묶어 제목을 붙입니다. */
    var groups = splitRecommended(state, list);
    var cards = groups.active.map(function (p) { return playerCard(p, state); }).join('');
    if (groups.kept.length) {
      cards += '<p class="pcardgroup" data-rec-group="kept"><b>' + U.esc(LB.keptTitle) + '</b>' +
        '<span>' + U.esc(LB.keptSub) + '</span></p>' +
        /* 2026-12-27 18:00 점검 ③ — 묶음 제목이 이미 '친구 · 대화 중인 분'이라
         * 카드의 '대화 중' 배지는 겹치지 않게 뺍니다(휴식 중 배지는 유지). */
        groups.kept.map(function (p) { return playerCard(p, state, { keptGroup: true }); }).join('');
    }
    return recommendBar(state, groups) + inactiveNote(state, groups) +
      '<div class="pcards pcards--rec">' + cards + '</div>' +
      '<p class="resultbar__quiet">내 동네 · 비슷한 급수를 먼저 보여 드려요 · ‘전체 선수 보기’를 누르면 쉬고 있는 선수까지 모두 볼 수 있어요</p>';
  }

  /* bm-v1.59.0 — 14일 미접속으로 숨긴 사람이 있으면 목록 아래에 조용히 알려 줍니다.
   * (숨김은 탐색 목록에서만 — 친구·대화방은 그대로)
   * 2026-12-04 — '전체 선수 보기'에서는 감추지 않고 함께 보여 주므로, 안내도
   * '감추었다'가 아니라 '함께 보고 있고 휴식 중 표시가 붙는다'로 바뀝니다.
   * 2026-12-19 12:00 — 첫 추천 화면에 남은 추천이 모두 오래전 친구·대화 중인 분일 때는
   * '최근 14일 안에 활동한 분들만 보여 드려요'를 먼저 적지 않습니다(바로 아래 카드와
   * 어긋나 보이던 문제). 최근 활동한 추천이 있을 때는 기존 안내 그대로입니다. */
  function inactiveNote(state, rec) {
    var hidden = D.inactiveHiddenCount(matchedPlayers(state), state.data.idx, meKey(state));
    var days = D.INACTIVE_HIDE_DAYS;
    var hasKept = !!(rec && rec.kept && rec.kept.length);
    /* 친구·대화 중인 분은 대화가 끼지 않게 계속 보여 주므로, 안내도 그 예외까지 적습니다
     * 2026-12-27 18:00 점검 ③ — 바로 아래 '친구 · 대화 중인 분' 구역 제목·설명이 같은 말을
     *  해 주므로, 묶음이 보이는 화면에서는 상단 안내에서 그 문장을 덜어 반복을 줄입니다.
     *  (묶음이 없을 때는 예전처럼 상단 안내에 함께 적습니다) */
    if (showsResting(state)) {
      return '<p class="resultbar__quiet" data-rest-note>전체 선수를 보여 드려요' +
        (hidden ? ' · 오래 쉬고 있는 <b>' + hidden + '명</b>은 이름 옆에 <b>' + LB.status.rest + '</b> 표시가 붙어요' : '') +
        '</p>';
    }
    if (rec && groupsAllKept(rec)) {
      return '<p class="resultbar__quiet" data-rec-note="kept">최근 ' + days + '일 안에 새로 활동한 추천 선수는 없어요' +
        (hidden ? ' · ' + U.esc(LB.keptHidden(hidden)) : '') + '</p>';
    }
    return '<p class="resultbar__quiet">' + U.esc(LB.recentOnly(days)) +
      (hasKept ? '' : ' · ' + U.esc(LB.keptNote)) +
      (hidden ? ' · ' + U.esc(LB.keptHidden(hidden)) : '') + '</p>';
  }

  function groupsAllKept(rec) {
    return !!(rec && rec.kept && rec.kept.length && !(rec.active && rec.active.length));
  }

  function resultsHtml(state) {
    if (!searchStarted(state)) return defaultHtml(state);
    var players = visiblePlayers(state);
    var active = D.activeFilters(filterOf(state));
    var q = String(filterOf(state).query || '').trim();
    var f = filterOf(state);
    /* 예전에 저장된 프로필에는 성별이 없습니다. 필터 결과가 비었을 때 이유를 알려줍니다. */
    var anyGender = (state.data.matchProfiles || []).some(function (p) {
      return D.normalizeGender(p.gender) !== '비공개';
    });
    /* 아직 아무도 없을 때는 '조건' 문제가 아니므로 첫 행동을 알려 줍니다 */
    var nobody = !(state.data.matchProfiles || []).some(function (p) { return p.userKey !== meKey(state); });
    /* 14일 미접속으로 모두 숨었을 때는 '조건' 문제가 아니므로 그 이유를 알려 줍니다 */
    var hidden = D.inactiveHiddenCount(matchedPlayers(state), state.data.idx, meKey(state));
    var allQuiet = !players.length && hidden > 0;
    var emptySub = nobody
      ? '첫 번째 선수가 되어 보세요. 내 카드를 만들면 여기에 상대가 나타나요.'
      : (allQuiet
        ? LB.recentEmpty(D.INACTIVE_HIDE_DAYS)
        : (f.gender && f.gender !== '전체' && !anyGender
          ? '아직 성별을 공개한 플레이어가 없어요. 상대가 프로필에서 성별을 공개하면 여기에 보여요.'
          : (q ? '다른 낱말로 찾아보거나 조건을 풀어 보세요.' : '급수·지역 조건을 바꿔 보세요.')));

    return '<div class="resultbar">' +
      '<p>' +
      (q ? '<span class="resultbar__q">“' + U.esc(q) + '” 검색 결과</span><span class="resultbar__dot">·</span>' : '') +
      '<b>' + players.length + '</b>명 찾음' +
      (active.length ? ' <span class="muted">· 조건 ' + active.length + '개</span>' : '') +
      '</p>' +
      sortSeg(state) + '</div>' +
      (players.length ? inactiveNote(state) : '') +
      (players.length
        ? '<div class="pcards">' + players.map(function (p) { return playerCard(p, state); }).join('') + '</div>'
        : UI.emptyState('search', nobody ? '아직 등록된 선수가 없어요' : (allQuiet ? '지금은 다들 잠시 쉬는 중이에요' : '조건에 맞는 플레이어가 없어요'), emptySub,
          nobody
            ? '<button type="button" class="btn btn--primary btn--sm mt8" data-act="edit-match">내 매칭 카드 만들기</button>'
            : '<button type="button" class="btn btn--ghost btn--sm mt8" data-act="reset-filter">조건 초기화</button>'));
  }

  /* ---------- 체육관 지도 입구 ----------
   * 지도 화면은 js/views/gyms.js 가 그리고, 여기서는 들어가는 카드만 그립니다.
   * 자주 가는 체육관을 등록해 두면 이 줄에 이름이 바로 보입니다. */
  function gymEntry(state) {
    var G = BM.gyms;
    if (!G || !BM.views || !BM.views.gyms) return '';
    var scope = meKey(state) || 'guest';
    var favs = G.favorites(scope);
    var names = favs.map(function (id) { var v = G.get(id); return v && v.name; }).filter(Boolean);
    var sub = names.length
      ? '자주 가는 곳 ' + names.length + '곳 · ' + names.slice(0, 2).join(', ') + (names.length > 2 ? ' 외' : '')
      : '전국 체육관 ' + G.count() + '곳 · 권역·이름으로 찾기';
    /* 내 집 반경 5km 안 동호인 — 지도에 들어가지 않아도 몇 명인지 보이게 (2026-11-21) */
    var near = (BM.nearby && BM.nearby.summary) ? BM.nearby.summary(state) : null;
    var nearChip = (near && near.people.length)
      ? '<i class="gymentry__near">반경 5km · 파란 불 ' + near.lit + '</i>'
      : '';
    return '<section class="card card--flush gymentry">' +
      '<button type="button" class="gymentry__b" data-act="open-gym-map">' +
      '<span class="gymentry__ic" aria-hidden="true">' + UI.icon('pin') + '</span>' +
      '<span class="gymentry__t"><b>체육관 지도</b><small>' + U.esc(sub) + '</small></span>' +
      '<span class="gymentry__go">' + nearChip +
      (favs.length ? '<i class="gymentry__n">★ ' + favs.length + '</i>' : '') +
      UI.icon('arrow') + '</span></button></section>';
  }

  /* ---------- 찾기 탭 ---------- */
  /* ---------- 친구 코드 초대 칩 (bm-v1.79.0) ----------
   * 매칭 찾기 맨 위에 내 코드(#XXXX)를 두어, 코트에서 만난 동호인에게 바로 건네게 합니다.
   * 코드를 아는 사람끼리만 친구가 되고(친구 코드 규칙 그대로), 친구가 되면 1:1 대화가 열립니다.
   * 복사는 화면 어디서든 [data-code-copy] 하나로 처리합니다(js/views/friends.js bindCopy). */
  function inviteBar(state) {
    var F = BM.views && BM.views.friends;
    if (!F) return '';
    var code = F.myCode(state);
    if (!code) return '';
    /* 2026-12-21 06:00 점검 ① — 내 코드만 크게 보이던 줄에 받은 코드 입력칸을 붙여,
     * 친구에게 받은 코드를 여기서 바로 넣어 친구 요청까지 보낼 수 있게 합니다.
     * 코드 찾기·요청 규칙은 친구 추가 시트와 같은 store.sendFriendRequestByCode 를 씁니다. */
    return '<section class="invitebar" data-region="invite">' +
      '<div class="invitebar__top">' +
      '<div class="invitebar__l">' +
      '<span class="invitebar__k">친구 코드 초대</span>' +
      '<b class="invitebar__v">' + U.esc((state.me && state.me.nick) || '나') + '<i>#' + U.esc(code) + '</i></b>' +
      '<span class="invitebar__s">코드로 친구가 되면 1:1 대화를 바로 할 수 있어요</span>' +
      '</div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-code-copy="' + U.esc(F.myCodeText(state)) + '">복사</button>' +
      '</div>' +
      '<form class="invitebar__form" data-invite-form>' +
      '<input type="text" data-invite-code autocomplete="off" spellcheck="false" autocapitalize="characters"' +
      ' inputmode="text" maxlength="16" placeholder="받은 친구 코드 (예: A7K2)" aria-label="받은 친구 코드">' +
      '<button type="submit" class="btn btn--primary btn--sm" data-invite-add>코드로 추가</button>' +
      '</form>' +
      '<p class="invitebar__msg" data-invite-msg role="status" aria-live="polite" hidden></p>' +
      '</section>';
  }

  /* 친구 코드로 요청한 결과를 초대 줄 안내 한 줄로 바꿉니다 (테스트·재사용) */
  function inviteResultOutcome(state, res) {
    var F = BM.views && BM.views.friends;
    var who = (res && res.target && res.target.nick) ? res.target.nick + '님' : '친구';
    if (res && res.ok) {
      return { text: who + '에게 친구 요청을 보냈어요 · 수락하면 1:1 대화를 바로 할 수 있어요', tone: 'ok', openSheet: false };
    }
    switch (res && res.reason) {
      case 'already':
        return { text: '이미 친구예요 · 대화 목록에서 1:1 대화를 이어 가세요', tone: 'ok', openSheet: false };
      case 'sent':
        return { text: '이미 친구 요청을 보냈어요 · 상대의 수락을 기다리는 중이에요', tone: '', openSheet: false };
      case 'received':
        return { text: '상대가 먼저 친구 요청을 보냈어요 · 열린 창에서 수락해 주세요', tone: '', openSheet: true };
      case 'ambiguous':
        return { text: '같은 코드를 쓰는 회원이 여러 명이에요 · 열린 창에서 골라 주세요', tone: '', openSheet: true };
      case 'self':
        return { text: '내 코드예요 · 친구에게 ‘' + (F ? F.myCodeText(state) : '') + '’ 코드를 알려 주세요', tone: 'warn', openSheet: false };
      case 'bad_code':
        return { text: '코드는 영문·숫자 4자리예요 · 예: A7K2', tone: 'warn', openSheet: false };
      case 'notfound':
        return { text: (res && res.code ? '#' + res.code + ' ' : '') + '코드를 쓰는 회원을 찾지 못했어요 · 4자리를 다시 확인해 주세요', tone: 'warn', openSheet: false };
      case 'locked':
        return { text: '잠시 후 다시 시도해 주세요', tone: '', openSheet: false };
      default:
        return { text: '친구 요청을 보내지 못했어요 · 잠시 후 다시 시도해 주세요', tone: 'warn', openSheet: false };
    }
  }

  function showInviteMsg(el, text, tone) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.className = 'invitebar__msg' + (tone ? ' is-' + tone : '');
  }

  function findTab(state) {
    return gymEntry(state) + inviteBar(state) + '<section class="card">' +
      '<header class="card__head"><h2>플레이어 찾기</h2></header>' +
      searchBar(state) + filterBar(state) +
      '<div data-region="results" data-sig="' + U.esc(resultsSig(state)) + '">' + resultsHtml(state) + '</div>' +
      '</section>';
  }

  /* ---------- 요청 목록 ---------- */
  /* 받은 1:1 매칭 요청 = 편지지 카드.
   * 보낸 사람의 급수·종목·한마디와 수락/거절이 한 장에 담기게 합니다.
   * (과한 장식 없이 스포츠 앱 톤 — 얇은 테두리, 급수 배지, 한 줄 인사말) */
  function letterHtml(state, r, opts) {
    opts = opts || {};
    var other = r.userKey;
    var p = personOf(state, other);
    var note = (r.payload && r.payload.note) || '';
    /* 2026-12-22 (bm-v1.212.0) — 목록 카드의 한 줄 정보는 지도 링크 없이 짧게(지역·체육관·종목·가능 시간).
     *  지도 링크는 상세 편지지에서 그대로 누를 수 있고, 카드에서는 320px 에서도 글자가 덜 잘립니다. */
    var meta = [p.region, p.club, p.discipline, p.availability].filter(Boolean).join(' · ');
    var cost = Number(r.payload && r.payload.heartCost) || D.HEART_RULES.MATCH_COST;
    var status = r.status || '대기';
    var accepted = status === '수락';
    var acts;
    if (accepted) {
      /* 수락한 편지는 그 자리에서 1:1 대화방으로 이어 줍니다 */
      acts = '<div class="letter__acts">' +
        '<button type="button" class="btn btn--primary btn--sm" data-open-chat="' + U.esc(r.id) + '"' +
        ' data-other="' + U.esc(other) + '">1:1 대화하기</button></div>';
    } else if (status !== '대기') {
      acts = '<div class="letter__acts"><span class="rq__status is-off">' + U.esc(status) + '</span></div>';
    } else {
      acts = '<div class="letter__acts">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-decline="' + U.esc(r.id) + '">거절</button>' +
        '<button type="button" class="btn btn--primary btn--sm" data-accept="' + U.esc(r.id) + '">수락</button>' +
        '</div>';
    }
    return '<article class="letter' + (opts.compact ? ' letter--compact' : '') + (accepted ? ' letter--done' : '') + '"' +
      ' data-letter="' + U.esc(r.id) + '" data-open-letter="' + U.esc(r.id) + '"' +
      ' data-from="' + U.esc(other) + '">' +
      '<div class="letter__top">' +
      '<span class="letter__av">' + UI.avatar(p, opts.compact ? 44 : 52) + '</span>' +
      '<div class="letter__who">' +
      '<div class="letter__name">' + U.esc(p.nick) + gradePill(p) + genderPill(p) + '</div>' +
      '<p class="letter__meta">' + U.esc(meta || LB.regionMissing) + '</p></div>' +
      '<span class="letter__stamp">' + (accepted ? '수락함' : '매칭 요청') + '</span></div>' +
      (note
        ? '<p class="letter__note">' + U.esc(note) + '</p>'
        : '<p class="letter__note letter__note--empty">한마디 없이 보낸 요청이에요.</p>') +
      (accepted ? '' : '<p class="letter__rule">' + UI.icon('heart') +
        '수락하면 보낸 분의 하트 ' + cost + '개가 차감되고 1:1 대화가 열려요.</p>') +
      acts +
      '<button type="button" class="letter__open" data-open-letter="' + U.esc(r.id) + '">' +
      '눌러서 편지지 열기' + UI.icon('arrow', 'letter__arrow') + '</button>' +
      '</article>';
  }

  /* 보낸 요청의 상태 배지 (bm-v1.126.0)
   *  · 12-02 06:00 점검: 이미 수락돼 대화 탭에서 채팅 중인 요청도 '보낸 요청'에
   *    아무 표시 없이 남아, 답을 기다리는 요청과 구분되지 않았습니다.
   *  · 수락/대기/거절을 배지로 또렷하게 나눠, 답을 기다리는 요청과 이미 열린 대화를
   *    한눈에 구분합니다. (배지는 그 상태에 맞는 버튼 바로 위에 붙습니다) */
  function sentPill(status) {
    if (status === '수락') return '<span class="pill pill--ok">수락됨</span>';
    if (status === '거절') return '<span class="pill pill--ghost">거절됨</span>';
    return '<span class="pill pill--wait">대기 중</span>';
  }

  function sentHint(status) {
    if (status === '수락') return ' · 대화가 열려 있어요';
    if (status === '거절') return ' · 상대가 거절했어요';
    return ' · 상대의 답을 기다려요';
  }

  /* 보낸 요청 머리글 — 탭 배지는 '대기'만 세므로, 목록 머리글은 상태별로 나눠 적습니다 */
  function reqCountLabel(list, kind) {
    if (kind !== 'out') return list.length + '건';
    var wait = 0, ok = 0, no = 0;
    list.forEach(function (r) {
      if (r.status === '수락') ok++;
      else if (r.status === '거절') no++;
      else wait++;
    });
    var parts = [];
    if (wait) parts.push('대기 ' + wait);
    if (ok) parts.push('수락 ' + ok);
    if (no) parts.push('거절 ' + no);
    return parts.join(' · ') || '0건';
  }

  function reqRow(state, r, kind) {
    var other = kind === 'in' ? r.userKey : r.target;
    var p = personOf(state, other);
    var note = (r.payload && r.payload.note) || '';
    var status = r.status || '대기';
    var act;
    if (kind === 'in') {
      act = '<button type="button" class="btn btn--ghost btn--sm" data-decline="' + U.esc(r.id) + '">거절</button>' +
        '<button type="button" class="btn btn--primary btn--sm" data-accept="' + U.esc(r.id) + '">수락</button>';
    } else if (status === '수락') {
      act = '<button type="button" class="btn btn--ghost btn--sm" data-open-chat="' + U.esc(r.id) + '" data-other="' + U.esc(other) + '">' +
        '채팅하기</button>';
    } else if (status === '대기') {
      /* bm-v1.114.0 — 잘못 보낸 요청을 상대가 거절할 때까지 기다리지 않고 되돌립니다 */
      act = '<button type="button" class="btn btn--ghost btn--sm" data-cancel-match="' + U.esc(r.id) + '">요청 취소</button>';
    } else {
      act = '<span class="rq__status' + (status === '거절' ? ' is-off' : status === '수락' ? ' is-ok' : '') + '">' +
        U.esc(status) + '</span>';
    }
    return '<li class="rq" data-open-profile="' + U.esc(other) + '">' + UI.avatar(p, 44) +
      '<div class="rq__mid">' +
      '<div class="rq__name">' + U.esc(p.nick) + gradePill(p) +
      (p.discipline ? '<span class="rq__disc">' + U.esc(p.discipline) + '</span>' : '') + '</div>' +
      (note ? '<p class="rq__note">' + U.esc(note) + '</p>' : '') +
      overlapLine(state, other) +
      '<p class="rq__meta">' + U.esc(U.timeAgo(r.createdAt) || '') +
      (kind === 'in' ? ' · 수락하면 대화가 열려요' : sentHint(status)) + '</p></div>' +
      /* 보낸 요청은 상태 배지를 버튼 바로 위에 — 배지와 그 배지에 맞는 버튼이 나란히 보입니다 */
      '<div class="rq__act' + (kind === 'out' ? ' rq__act--col' : '') + '">' +
      (kind === 'out' ? sentPill(status) : '') + act + '</div></li>';
  }

  /* 받은 요청 — 편지지 형식(기본)이면 편지지 카드, 꺼 두었으면 일반 요청 카드 */
  function reqList(state, kind) {
    var list = kind === 'in' ? pendingIncoming(state) : sentRequests(state);
    var letter = !(state.prefs && state.prefs.letter === false);
    if (kind === 'in' && !letter) {
      var simple = list.concat(acceptedIncoming(state));
      if (!simple.length) {
        return UI.emptyState('community', '받은 요청이 없어요', '요청을 보내면 상대가 수락할 때 대화가 열려요.',
          '<button type="button" class="btn btn--ghost btn--sm mt8" data-match-tab="find">플레이어 찾기</button>');
      }
      return '<ul class="rqlist rqlist--simple">' + simple.map(function (r) { return simpleRequestRow(state, r); }).join('') + '</ul>';
    }
    if (!list.length) {
      return kind === 'in'
        ? acceptedBlock(state) || UI.emptyState('community', '받은 요청이 없어요', '요청을 보내면 상대가 수락할 때 대화가 열려요.',
          '<button type="button" class="btn btn--ghost btn--sm mt8" data-match-tab="find">플레이어 찾기</button>')
        : UI.emptyState('send', '보낸 요청이 없어요', '마음에 드는 상대의 프로필을 보고 요청을 보내보세요.',
          '<button type="button" class="btn btn--ghost btn--sm mt8" data-match-tab="find">플레이어 찾기</button>');
    }
    if (kind === 'in') {
      return '<div class="letters">' + list.map(function (r) { return letterHtml(state, r); }).join('') + '</div>' +
        acceptedBlock(state);
    }
    return '<ul class="rqlist">' + list.map(function (r) { return reqRow(state, r, kind); }).join('') + '</ul>';
  }

  /* 편지지 형식을 꺼 둔 사람이 받는 요청 — 군더더기 없는 한 줄 카드 */
  function simpleRequestRow(state, r) {
    var other = r.userKey;
    var p = personOf(state, other);
    var note = (r.payload && r.payload.note) || '';
    var status = r.status || '대기';
    var act;
    if (status === '대기') {
      act = '<button type="button" class="btn btn--ghost btn--sm" data-decline="' + U.esc(r.id) + '">거절</button>' +
        '<button type="button" class="btn btn--primary btn--sm" data-accept="' + U.esc(r.id) + '">수락</button>';
    } else if (status === '수락') {
      act = '<button type="button" class="btn btn--ghost btn--sm" data-open-chat="' + U.esc(r.id) + '" data-other="' + U.esc(other) + '">채팅하기</button>';
    } else {
      act = '<span class="rq__status is-off">' + U.esc(status) + '</span>';
    }
    return '<li class="rq rq--simple" data-open-profile="' + U.esc(other) + '">' + UI.avatar(p, 44) +
      '<div class="rq__mid">' +
      '<div class="rq__name">' + U.esc(p.nick) + gradePill(p) +
      (p.discipline ? '<span class="rq__disc">' + U.esc(p.discipline) + '</span>' : '') + '</div>' +
      (note ? '<p class="rq__note">' + U.esc(note) + '</p>' : '') +
      '<p class="rq__meta">' + U.esc(U.timeAgo(r.createdAt) || '방금') +
      UI.presence(D.presenceOf(state.data.idx, other), { cls: 'presence--row' }) + '</p></div>' +
      '<div class="rq__act">' + act + '</div></li>';
  }

  /* 수락한 편지 묶음 — 누르면 편지지가 열리고, 버튼으로 바로 대화방에 들어갑니다 */
  function acceptedBlock(state) {
    var list = acceptedIncoming(state);
    if (!list.length) return '';
    return '<div class="letters letters--done">' +
      '<p class="letters__cap">' + UI.icon('check') + '수락한 요청</p>' +
      list.map(function (r) { return letterHtml(state, r); }).join('') + '</div>';
  }

  function reqTab(state, kind) {
    var list = kind === 'in' ? pendingIncoming(state) : sentRequests(state);
    return '<section class="card" data-region="reqbody" data-sig="' + reqSig(state, kind) + '">' +
      '<header class="card__head"><h2>' + (kind === 'in' ? '받은 요청' : '보낸 요청') + '</h2>' +
      '<span class="muted sm">' + reqCountLabel(list, kind) + '</span></header>' +
      reqList(state, kind) + '</section>';
  }

  function reqSig(state, kind) {
    return kind + '|' + (state.prefs && state.prefs.letter === false ? 'simple' : 'letter') + '|' +
      (state.data.requests || []).map(function (r) {
        return r.id + ':' + r.status;
      }).join(',') + '|' + (state.data.matchProfiles || []).length;
  }

  /* ---------- 대화 탭 ---------- */
  /* 2026-12-22 점심 점검 ① — 1:1 채팅 서랍(views/chat.js threadRow)과 같은 배지·미리보기·삭제 규칙.
   *  서랍에선 내 메시지에 '나: ' 접두어와 '매칭' 배지, 단체방 인원(N명)·방 삭제가 보이는데
   *  매칭 → 대화 탭에는 빠져 두 목록이 다른 말을 했습니다. */
  var listConfirm = { roomId: '' };   /* 대화 목록 안 인라인 삭제 확인 (서랍 listConfirm 과 같은 규칙) */

  function roomKindPill(kind) {
    if (kind === 'friend') return '<span class="pill pill--friend">친구</span>';
    if (kind === 'match') return '<span class="pill pill--ghost">매칭</span>';
    if (kind === 'coach') return '<span class="pill pill--ok">코치</span>';
    if (kind === 'group') return '<span class="pill pill--ok dmroom__group">단체</span>';
    return '';
  }

  function postOf(state, postId) {
    return (state.data.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0] || null;
  }

  function roomList(state) {
    var rooms = state.data.threads || [];
    if (!rooms.length) {
      return UI.emptyState('community', '대화가 없어요', '매칭이 성사되면 여기서 바로 대화할 수 있어요.',
        '<button type="button" class="btn btn--ghost btn--sm mt8" data-match-tab="find">플레이어 찾기</button>');
    }
    var me = meKey(state);
    return '<ul class="roomlist">' + rooms.map(function (r) {
      var group = r.kind === 'group';
      /* 2026-12-27 18:00 점검 ① — 일시가 지난 모집의 단체방은 '종료' 배지·무채색 톤, 안내 문구로 구분 */
      var endedGroup = !!(group && r.ended);
      var rp = group ? null : personOf(state, r.other);
      /* 2026-12-07 저녁 점검 — 어떤 대화에 새 메시지가 왔는지 행에서 바로 보이게.
       *  예전에는 오른쪽 숫자 배지만 있어 목록만 훑어서는 알기 어려웠습니다. */
      var nu = r.unread || 0;
      var who = group ? (r.title || D.MEET.roomLabel) : (rp && rp.nick) || '회원';
      /* 서랍과 같은 미리보기 — 내가 보낸 말은 '나: ', 단체방 다른 사람 말은 '닉: ' */
      var last = r.last || null;
      var preview = last
        ? (last.userKey === me ? '나: ' : (group ? (last.nick || '') + ': ' : '')) + D.chatTextPreview(last.text)
        : (endedGroup ? '종료된 모집 방이에요' : '대화를 시작해 보세요');
      /* 글쓴이(모집 글 작성자)만 단체방을 목록에서 지울 수 있습니다 — 서랍과 같은 인라인 확인 */
      var gpost = group ? postOf(state, r.postId || r.roomId) : null;
      var mineGroup = !!(group && gpost && String(gpost.userKey || '') === String(me));
      var confirming = mineGroup && String(listConfirm.roomId) === String(r.roomId);
      /* 2026-12-27 18:00 점검 ② — 코치와 매칭 방으로 열렸어도 일지 피드백 대화면 '코치' 배지(서랍과 같은 기준) */
      var kp = roomKindPill(D.isCoachThread(state.data.idx, r, me) ? 'coach' : r.kind);
      var rpres = group ? null : D.chatPresenceOf(state.data.idx, r.other, r.messages, meKey(state));
      return '<li class="room' + (group ? ' room--group' : '') + (endedGroup ? ' room--ended' : '') + (nu ? ' is-new' : '') + '"' +
        ' data-open-chat="' + U.esc(r.roomId) + '" data-other="' + U.esc(r.other) + '"' +
        (endedGroup ? ' title="종료된 모집 방이에요 · 대화 내역만 볼 수 있어요"' : '') +
        (nu ? ' aria-label="' + U.esc(who + ' · 새 메시지 ' + nu + '개 · 눌러서 읽기') + '"' : '') + '>' +
        (group
          ? '<span class="dmgroupav dmgroupav--sm" aria-hidden="true">' + UI.icon('users') + '</span>'
          : UI.avatar(rp, 42)) +
        '<div class="room__mid"><strong>' +
        (nu ? '<i class="room__dot" aria-hidden="true"></i>' : '') +
        U.esc(who) +
        (group ? ' <span class="dmroom__n">' + (r.memberCount || 0) + '명</span>' : '') +
        (!group && rp.level ? ' <span class="pill pill--grade">' + U.esc(rp.level) + '</span>' : '') +
        (kp ? ' ' + kp : '') +
        (endedGroup ? ' <span class="pill pill--ended chatend" title="일시가 지난 모집의 단체방이에요">' + U.esc(D.MEET.endedLabel) + '</span>' : '') +
        /* 2026-12-24 18:00 점검 — 1:1 채팅 서랍과 같은 모양: 7일(OLD_DAYS)+ 대화는 이름 옆 '휴식 중' 배지로 */
        (rpres && rpres.rest ? ' <span class="pill pill--rest" title="' + U.esc(rpres.at || '') + '">' + U.esc(rpres.label) + '</span>' : '') +
        '</strong>' +
        '<p' + (nu ? ' class="is-new"' : '') + '>' +
        U.esc(U.truncate(preview, 34)) + '</p>' +
        /* 새 메시지가 있으면 그 줄에 '새 메시지 N개'를 (활동 시각 대신), 없으면 활동 표시.
         * 2026-12-19 18:00 점검 — 대화 목록은 마지막 말풍선 시각을 보여 주는데 배지툴팁만 사람의
         * 최근 활동 시각(11/17)을 보여 줘 기준이 어긋났습니다. 1:1 서랍·대화방 상단과
         * 같은 규칙(D.chatPresenceOf — 방 안 마지막 말풍선까지 함께 봅니다)으로 맞춥니다. */
        (nu ? '<span class="room__new">새 메시지 ' + nu + '개</span>'
          : (rpres && !rpres.rest ? UI.presence(rpres, { cls: 'presence--row' }) : '')) +
        (confirming
          ? '<div class="dmroom__delbar" data-roomdel-bar>' +
            '<p class="dmroom__delbar-t">단체방을 삭제할까요? <b>모집 글도 함께</b> 내려가고 되돌릴 수 없어요.</p>' +
            '<div class="row gap8">' +
            '<button type="button" class="btn btn--ghost btn--sm grow" data-roomdel-no>' + U.esc(D.MEET.deleteNoLabel) + '</button>' +
            '<button type="button" class="btn btn--danger btn--sm grow" data-roomdel-yes="' + U.esc(r.roomId) + '">' +
            UI.icon('trash') + U.esc(D.MEET.deleteLabel) + '</button>' +
            '</div></div>'
          : '') + '</div>' +
        '<div class="room__right"><time>' + U.esc(D.chatListTime(r.at)) + '</time>' +
        (nu ? '<span class="badge">' + (nu > 9 ? '9+' : nu) + '</span>' : '') +
        (mineGroup && !confirming
          ? '<button type="button" class="dmroom__del" data-room-del="' + U.esc(r.roomId) + '"' +
            ' aria-label="' + U.esc(D.MEET.deleteLabel) + '" title="' + U.esc(D.MEET.deleteLabel) + '">' + UI.icon('trash') + '</button>'
          : '') + '</div></li>';
    }).join('') + '</ul>';
  }

  function chatTab(state) {
    var nu = state.data.unread || 0;
    var hasRooms = !!(state.data.threads || []).length;
    return '<section class="card" data-region="reqbody" data-sig="' + roomsSig(state) + '">' +
      '<header class="card__head"><h2>대화</h2>' +
      (nu
        ? '<span class="badge badge--new">새 메시지 ' + nu + '개</span>'
        : (hasRooms ? '<span class="card__headnote">모두 읽었어요</span>' : '')) + '</header>' +
      roomList(state) + '</section>';
  }

  function roomsSig(state) {
    return (state.data.threads || []).map(function (r) {
      return r.roomId + ':' + r.unread + ':' + r.at + ':' + (r.kind || '') + ':' + (r.memberCount || 0) +
        ':' + (r.ended ? '1' : '0') + ':' + (D.isCoachThread(state.data.idx, r, meKey(state)) ? 'c' : '') +
        ':' + ((r.last && r.last.userKey) || '') + ':' + ((r.last && r.last.nick) || '') + ':' + ((r.last && r.last.text) || '');
    }).join(',') + '|del:' + listConfirm.roomId;
  }

  /* ---------- 탭 줄 ---------- */
  function tabCounts(state) {
    var me = meKey(state);
    var reqs = state.data.requests || [];
    return {
      'in': reqs.filter(function (r) { return r.target === me && r.status === '대기'; }).length,
      out: reqs.filter(function (r) { return r.userKey === me && r.status === '대기'; }).length,
      chat: (state.data.threads || []).length,
      /* 2026-12-07 저녁 점검 — '대화 1'이 안 읽음 1처럼 보였습니다.
       * 이제 새 메시지 수와 대화방 수를 따로 세고, 화면에는 새 메시지가 있을 때만
       * 숫자를 알림 색으로 강조하고 없으면 옅은 '대화 수'로 씁니다. */
      newMsgs: state.data.unread || 0
    };
  }

  function tabsSig(state) {
    var c = tabCounts(state);
    return tabOf(state) + '|' + c['in'] + '|' + c.out + '|' + c.chat + '|' + c.newMsgs;
  }

  function tabButtons(state) {
    var now = tabOf(state);
    var c = tabCounts(state);
    function b(id, label, n, opt) {
      opt = opt || {};
      return '<button type="button" role="tab" class="mtab' + (now === id ? ' is-on' : '') +
        (opt.cls ? ' ' + opt.cls : '') + '"' +
        ' data-match-tab="' + id + '" aria-selected="' + (now === id ? 'true' : 'false') + '"' +
        (opt.aria ? ' aria-label="' + U.esc(opt.aria) + '"' : '') + '>' + label +
        (n ? '<i class="mtab__n' + (opt.nCls ? ' ' + opt.nCls : '') + '">' + n + '</i>' : '') + '</button>';
    }
    /* 새 메시지가 있으면 그 수를 알림 색으로, 없으면 대화방 수를 옅게 */
    var chatN = c.newMsgs || c.chat;
    var chatAria = '대화 ' + c.chat + '개 · ' + (c.newMsgs ? '새 메시지 ' + c.newMsgs + '개' : '새 메시지 없음');
    return b('find', '찾기') +
      b('in', '받은 요청', c['in'], { aria: '받은 요청 ' + c['in'] + '개' }) +
      b('out', '보낸 요청', c.out, { aria: '보낸 요청 ' + c.out + '개' }) +
      b('chat', '대화', chatN, {
        nCls: c.newMsgs ? 'is-new' : 'is-count',
        cls: c.newMsgs ? 'has-new' : '',
        aria: chatAria
      });
  }

  function statusTabs(state) {
    return '<div class="mtabs" role="tablist" aria-label="매칭 상태" data-region="tabs" data-sig="' +
      U.esc(tabsSig(state)) + '">' + tabButtons(state) + '</div>';
  }

  /* ---------- 프로필 시트(요청 전 확인) ---------- */
  /* bm-v1.80.0 — 상대의 커스텀 라켓 + 친구 코드로 초대 (요청 흐름은 아래 그대로) */
  function racketSheetRow(state, p) {
    if (!BM.racketcustom) return '';
    var c = BM.racketcustom.customFor(state, p.userKey);
    var mine = !!(state.me && state.me.key === p.userKey);
    var codeText = (BM.views && BM.views.friends && BM.views.friends.myCodeText)
      ? BM.views.friends.myCodeText(state) : '';
    return '<div class="pp__racket" data-racket="' + U.esc(p.userKey) + '">' +
      '<span class="pp__racketart">' + BM.racketcustom.svg(c, { level: 'prime' }) + '</span>' +
      '<div class="pp__rackettx">' +
      '<b>' + (BM.racketcustom.hasCustom(c) ? '커스텀 라켓' : '라켓') + '</b>' +
      '<span>' + U.esc(BM.racketcustom.specLabel(c)) + '</span>' +
      '</div>' +
      /* 2026-12-23 저녁 점검 ② — '친구 코드 초대'만으로는 내 코드를 복사하는 건지 상대를
       *  바로 추가하는 건지 헷갈렸습니다. 하는 일을 버튼 글자·말풍선·아래 한 줄에 그대로 적고,
       *  복사한 코드를 보내면 서로 친구로 연결된다는 설명을 붙입니다. */
      (!mine && codeText
        ? '<button type="button" class="btn btn--ghost btn--sm pp__invite" data-code-copy="' + U.esc(codeText) + '"' +
          ' title="내 친구 코드 ' + U.esc(codeText) + ' 복사 — 복사해서 ' + U.esc(p.nick) + '님에게 보내면 친구로 추가할 수 있어요"' +
          ' aria-label="내 친구 코드 복사 — 복사해서 ' + U.esc(p.nick) + '님에게 보내면 친구로 추가할 수 있어요">내 친구 코드 복사</button>'
        : '') +
      '</div>' +
      (!mine && codeText
        ? '<p class="pp__invitehint" data-invite-hint>' + UI.icon('users') +
          '복사한 코드를 ' + U.esc(p.nick) + '님에게 보내면 서로 친구로 연결돼요</p>'
        : '');
  }

  function profileBody(state, p) {
    var st = statusOf(state, p);
    var mp = myProfile(state);
    var scored = D.matchScore(mp, p, mp);
    var sum = heartSummaryOf(state);
    var cost = sum.matchCost;
    var balance = sum.balance;
    var key = U.esc(p.userKey);
    var sent = st.mine && st.mine.status !== '거절' && st.mine.status !== '취소' ? st.mine : null;
    var short = !sum.canAfford(cost);
    var canRequest = !st.incoming && !st.canChat && !sent;
    /* 편지지 형식을 꺼 둔 사람은 한마디만 적어 바로 보내는 일반 요청 카드로 */
    var letterOn = !(state.prefs && state.prefs.letter === false);

    var footer;
    if (st.incoming) {
      var incNote = (st.incoming.payload && st.incoming.payload.note) || '';
      footer = (incNote ? '<p class="pp__quote">' + U.esc(incNote) + '</p>' : '') +
        '<div class="pp__note pp__note--info">' + UI.icon('heart') + '상대가 먼저 요청했어요. 수락하면 보낸 분의 하트 ' + cost + '개가 차감되고 바로 대화할 수 있어요.</div>' +
        '<div class="row gap8 mt8">' +
        '<button class="btn btn--ghost grow" data-decline="' + U.esc(st.incoming.id) + '">거절</button>' +
        '<button class="btn btn--primary grow" data-accept="' + U.esc(st.incoming.id) + '">수락하고 대화하기</button></div>';
    } else if (st.canChat) {
      footer = '<div class="pp__note pp__note--ok">' + UI.icon('check') +
        (st.friend.state === 'friends' ? '친구예요. 바로 1:1 대화를 할 수 있어요.' : '매칭이 성사됐어요. 바로 1:1 대화를 할 수 있어요.') + '</div>' +
        (st.roomId ? '<button class="btn btn--primary btn--big mt8" data-open-chat="' + U.esc(st.roomId) + '" data-other="' + key + '">채팅 시작</button>' : '');
    } else if (sent) {
      footer = '<div class="pp__note">' + UI.icon('clock') + '보낸 요청이에요 · 상태 <b>' + U.esc(sent.status) + '</b></div>' +
        (sent.status === '대기'
          ? '<div class="row gap8 mt8">' +
            '<button class="btn btn--ghost grow" data-cancel-match="' + U.esc(sent.id) + '">요청 취소</button>' +
            '<button class="btn btn--primary grow" data-close>닫기</button></div>'
          : '<button class="btn btn--ghost btn--big mt8" data-close>닫기</button>');
    } else {
      /* 한마디는 여기서 적고, 편지지 형식이 켜져 있으면 '요청 보내기'가
       * 봉투 미리보기(편지지 작성 시트)로 이어집니다. 꺼져 있으면 바로 보내요. */
      footer = '<label class="flabel">한마디 남기기 <span class="muted">(선택)</span>' +
        '<input type="text" data-note maxlength="' + NOTE_MAX + '" placeholder="토요일 오전 어떠세요?" aria-invalid="' + (noteIssue(noteDrafts[p.userKey]) ? 'true' : 'false') + '" value="' + U.esc(noteDrafts[p.userKey] || '') + '"></label>' +
        '<p class="field__hint' + (noteIssue(noteDrafts[p.userKey]) ? ' is-warn' : '') + '" data-note-count>' + U.esc(noteCount(noteDrafts[p.userKey])) + '</p>' +
        /* 2026-12-13 06:00 — 하트 안내는 위쪽 한 줄로 합칩니다(같은 말이 두 번 나오던 중복 제거).
         *  모자란 경우는 위 줄의 'N개 부족'과 아래 '하트 충전하기' 버튼이 이미 알려 줍니다. */
        '<div class="row gap8 mt8">' +
        '<button class="btn btn--ghost grow" data-close>닫기</button>' +
        (short
          ? '<button class="btn btn--primary grow" data-charge-hearts="' + key + '">하트 충전하기</button>'
          : '<button class="btn btn--primary grow" data-send-request="' + key + '"' +
            (noteIssue(noteDrafts[p.userKey]) ? ' disabled aria-disabled="true"' : '') + '>' +
            (letterOn ? UI.icon('mail') : '') + '요청 보내기</button>') +
        '</div>' +
        (short ? '' : '<p class="hint mt8">' + (letterOn
          ? '편지지 형식이 켜져 있어요. 요청 보내기를 누르면 상대에게 갈 편지지를 미리 보고 보낼 수 있어요.'
          : '편지지 형식이 꺼져 있어 요청이 바로 전송돼요. MY > 알림·편지지에서 다시 켤 수 있어요.') + '</p>');
    }

    /* bm-v1.79.0 — 어느 상태(요청 전·보냄·수락·친구)에서든 부담 없이 건네는 '💛 응원 하트 1개'.
     * 1:1 매칭(수락 시 2하트)보다 가벼운 인사라 확인 창 없이 한 번에 보내고,
     * 하트가 모자라면 토스트 대신 공용 충전 시트(출석·광고)가 바로 열립니다. */
    footer += '<button type="button" class="cheerbtn cheerbtn--wide mt8" hidden data-cheer-sheet="' + key + '"' +
      ' aria-label="' + U.esc(p.nick) + '님에게 응원 하트 ' + D.HEART_RULES.GIFT_COST + '개 보내기">' +
      '<span class="cheerbtn__ico" aria-hidden="true">💛</span>' +
      '<span class="cheerbtn__t">응원 하트 ' + D.HEART_RULES.GIFT_COST + '개 보내기</span>' +
      '<span class="cheerbtn__s">부담 없이 마음만 전해요</span></button>';

    return '<div class="pp" data-profile="' + key + '">' +
      '<div class="pp__head">' + UI.avatar(p, 72) +
      '<div class="pp__id"><div class="pp__name">' + U.esc(p.nick) + '</div>' +
      /* 2026-12-13 06:00 — 목록 카드와 같은 배지('휴식 중')를 씁니다.
       *  · 쉬는 중이면 아래 활동 표시도 생략해 서로 다른 두 말이 겹치지 않게 합니다. */
      '<div class="pp__pills">' + gradePill(p) + genderPill(p) + restBadge(state, p) + '</div>' +
      '<p class="pp__meta">' + (p.region ? U.esc(p.region) : LB.regionMissing) + '</p>' +
      (D.isInactiveProfile(p) ? '' : UI.presence(D.presenceOf(state.data.idx, p.userKey), { cls: 'presence--profile' })) +
      '</div></div>' +
      /* bm-v1.80.0 — 상대의 커스텀 라켓 → 바로 매칭 요청·친구 코드 초대 */
      racketSheetRow(state, p) +
      '<p class="pp__match">궁합 <b>' + scored.score + '</b>' +
      (scored.reasons.length ? '<span class="pp__why"> · ' + U.esc(scored.reasons.slice(0, 3).join(' · ')) + '</span>' : '') + '</p>' +
      /* 2026-12-13 06:00 — 하트 소모 안내는 여기 한 곳만 둡니다(아래 요청 칸의 같은 줄은 걷어 냄).
       *  요청 버튼까지 스크롤하지 않아도 보이게 맨 위에 둡니다. */
      (canRequest
        ? '<p class="pp__cost pp__cost--top">' + UI.icon('heart') + '매칭 요청 · <b>수락 시 하트 ' + cost + '개 차감</b> · 보유 <b class="' + (short ? 'down' : 'up') + '">' + balance + '개</b>' +
          (short ? '<span class="warn"> · ' + (cost - balance) + '개 부족</span>' : '') + '</p>'
        : '') +

      '<dl class="pp__spec">' +
      '<div><dt>주력 종목</dt><dd>' + (p.discipline
        ? '<span class="eventchip eventchip--lg is-on">' + U.esc(p.discipline) + '</span>'
        : '<span class="muted">미입력</span>') + '</dd></div>' +
      '<div><dt>플레이 스타일</dt><dd>' + (p.style
        ? '<span class="pill pill--style">' + U.esc(p.style) + '</span>'
        : '<span class="muted">미입력</span>') + '</dd></div>' +
      '<div><dt>급수</dt><dd>' + U.esc(p.level || LB.missing) + '</dd></div>' +
      '<div><dt>주 체육관</dt><dd>' + clubHtml(p) + '</dd></div>' +
      '<div><dt>경력</dt><dd>' + U.esc(p.experience || LB.missing) + '</dd></div>' +
      '<div><dt>가능 시간</dt><dd>' + U.esc(p.availability || LB.missing) + '</dd></div>' +
      '</dl>' +

      (p.bio ? '<p class="pp__bio">' + U.esc(p.bio) + '</p>' : '') +
      /* v1.38: 1:1 매칭 화면에서는 편지지(매칭 요청)만 보냅니다.
       *  친구 추가는 친구 코드를 아는 사람끼리만(채팅 목록 + → 친구 추가) 가능합니다. */
      '<div class="pp__foot">' + footer + '</div></div>';
  }

  /* ---------- 이: 요청 보내기 (편지지 / 바로 보내기) ----------
   * requestMatch는 그대로(하트는 수락 시 차감)이고, 보내는 모양만 설정을 따릅니다. */
  function releaseRequest(ctx, p, note, opts) {
    opts = opts || {};
    var res = ctx.actions.requestMatch(p.userKey, note);
    UI.closeSheet();
    /* bm-v1.75.0 — 서버(Supabase)는 하트 2개 보유 여부를 서버에서 확인해 결과가 Promise 로 옴 */
    return U.when(res, function (res) {
      res = res || { ok: false, reason: 'error' };
      if (res.ok) {
        delete noteDrafts[p.userKey];   /* 보낸 한마디는 임시 저장에서도 닦습니다 */
        UI.toast((opts.letter ? '편지지를 보냈어요. ' : (opts.oneOff ? '편지지 없이 요청을 보냈어요. ' : '요청을 보냈어요. ')) +
          '상대가 수락하면 하트 ' + (res.cost || D.HEART_RULES.MATCH_COST) + '개가 차감되고 대화가 열려요.');
      } else if (res.reason === 'hearts') {
        /* bm-v1.119.0 — 광고·출석으로 하트를 채우면 '원래 하려던 매칭 신청'을 그 자리에서 이어 보냅니다
         *  (예전엔 프로필로 되돌아가 같은 요청을 다시 눌러야 했습니다).
         *  · 하트 차감은 수락 때 그대로 — 보내는 것 자체는 돈이 들지 않습니다. */
        openHeartSheet(ctx, p.userKey, {
          need: D.HEART_RULES.MATCH_COST,
          continueLabel: '요청 다시 보내기',
          why: '1:1 매칭 요청에는 <b>하트 ' + D.HEART_RULES.MATCH_COST + '개</b>가 필요해요. 상대가 수락할 때 차감돼요.',
          onContinue: function () { releaseRequest(ctx, p, note, opts); }
        });
      } else if (res.reason === 'already') UI.toast('이미 요청한 상대예요.');
      else if (res.reason === 'note') UI.toast('한마디는 60자까지 보낼 수 있어요');
      else if (res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
      else if (res.reason === 'offline' || res.reason === 'login') UI.toast(res.message || '인터넷에 연결되면 보낼 수 있어요', 'error');
      else UI.toast('요청을 보내지 못했어요', 'error');
      return res;
    });
  }

  /* 봉투 모양 미리보기 — 적는 즉시 미리보기에 반영됩니다.
   * 2026-12-23 저녁 점검 ③ — 선수 프로필에서 이미 '한마디'를 적고 [요청 보내기]를 눌렀으면
   *  (opts.fromProfile) 여기서 같은 60자 입력칸을 한 번 더 보여 주지 않고, 적어 둔 한마디를
   *  봉투에 그대로 담아 미리 보여 줍니다. 한마디를 고치려면 [한마디 고치기]로 프로필로 돌아갑니다.
   *  라켓 구경 시트처럼 적을 칸이 없던 곳에서 열 때만(opts 없음) 여기서 한마디를 적습니다. */
  function letterComposeBody(state, p, note, opts) {
    opts = opts || {};
    var fromProfile = !!opts.fromProfile;
    var me = myProfile(state);
    var sum = heartSummaryOf(state);
    var cost = sum.matchCost;
    var balance = sum.balance;
    var key = U.esc(p.userKey);
    var bad = noteIssue(note);
    return '<div class="env" data-env>' +
      '<div class="env__top"><span class="env__stamp">매칭 요청</span>' +
      '<span class="env__to">' + U.esc(p.nick) + '님에게</span></div>' +
      '<p class="env__note" data-env-note>' + (note ? U.esc(note) : '<span class="muted">한마디를 적어 보내 보세요.</span>') + '</p>' +
      '<div class="env__foot">' + U.esc((me && me.nick) || '나') + ' · 수락 시 보낸 분의 하트 ' + cost + '개 차감</div>' +
      '</div>' +
      (fromProfile
        ? '<p class="env__from" data-env-from>' + UI.icon('edit') +
          '<span>프로필에서 적은 한마디를 그대로 담았어요' + (note ? '' : ' · 한마디는 비워 두어도 보낼 수 있어요') + '</span>' +
          '<button type="button" class="linkbtn" data-letter-editnote>한마디 고치기</button></p>'
        : '<label class="flabel mt8">한마디 <span class="muted">(선택 · ' + NOTE_MAX + '자)</span>' +
          '<input type="text" data-note maxlength="' + NOTE_MAX + '" placeholder="토요일 오전 어떠세요?" aria-invalid="' + (bad ? 'true' : 'false') + '" value="' + U.esc(note) + '"></label>' +
          '<p class="field__hint' + (bad ? ' is-warn' : '') + '" data-note-count>' + U.esc(noteCount(note)) + '</p>') +
      '<p class="pp__cost">보유 하트 <b class="' + (balance < cost ? 'down' : 'up') + '">' + balance + '개</b>' +
      (balance < cost ? ' <span class="warn">' + (cost - balance) + '개 부족 · 광고 한 번이면 +1</span>' : '') + '</p>' +
      (balance < cost
        ? '<button type="button" class="btn btn--ghost btn--big mt8" data-letter-ad>광고 보고 하트 +1</button>'
        : '') +
      '<div class="row gap8 mt8">' +
      '<button type="button" class="btn btn--ghost grow" data-close>취소</button>' +
      '<button type="button" class="btn btn--primary grow" data-letter-send="' + key + '"' +
        (bad ? ' disabled aria-disabled="true"' : '') + '>편지 보내기</button></div>' +
      /* 2026-12-23 저녁 점검 ③ — 예전에는 이 버튼이 전역 '편지지 형식' 설정까지 꺼 버려서,
       *  한 번만 간단히 보내려던 사람도 다음 요청부터 편지지가 사라졌습니다.
       *  이제 설정은 그대로 두고 이 요청 하나만 바로 보내는 1회성 발송입니다. */
      '<button type="button" class="linkbtn mt8" data-letter-off="' + key + '"' +
        (bad ? ' disabled aria-disabled="true"' : '') + '>이번만 편지지 없이 바로 보내기</button>' +
      '<p class="hint mt8" data-letter-offhint>편지지 형식 설정은 그대로 두고, 이 요청만 편지지 없이 보내요.</p>';
  }

  function openLetterCompose(ctx, p, opts) {
    var state = ctx.store.state;
    var note = noteDrafts[p.userKey] || '';
    UI.openSheet({
      title: '편지지로 요청 보내기',
      body: letterComposeBody(state, p, note, opts),
      onMount: function (wrap) {
        var input = wrap.querySelector('[data-note]');
        var preview = wrap.querySelector('[data-env-note]');
        if (input) {
          input.addEventListener('input', function () {
            noteDrafts[p.userKey] = input.value;
            if (preview) {
              preview.innerHTML = input.value ? U.esc(input.value) : '<span class="muted">한마디를 적어 보내 보세요.</span>';
            }
            /* bm-v1.149.0 — 60자를 넘으면 보내기 두 길을 모두 잠그고 그 자리에 한 줄 */
            var bad = noteIssue(input.value);
            var cnt = wrap.querySelector('[data-note-count]');
            if (cnt) { cnt.textContent = noteCount(input.value); cnt.classList.toggle('is-warn', !!bad); }
            input.setAttribute('aria-invalid', bad ? 'true' : 'false');
            Array.prototype.forEach.call(wrap.querySelectorAll('[data-letter-send],[data-letter-off]'), function (b) {
              b.disabled = !!bad; b.setAttribute('aria-disabled', bad ? 'true' : 'false');
            });
          }, { passive: true });
        }
        wrap.addEventListener('click', function (ev) {
          var send = ev.target.closest('[data-letter-send]');
          if (send) {
            ev.preventDefault();
            if (send.disabled) return;
            releaseRequest(ctx, p, input ? input.value : note, { letter: true });
            return;
          }
          var off = ev.target.closest('[data-letter-off]');
          if (off) {
            ev.preventDefault();
            if (off.disabled) return;
            /* 전역 편지지 설정은 건드리지 않고 이 요청만 바로 보냅니다 */
            releaseRequest(ctx, p, input ? input.value : note, { letter: false, oneOff: true });
            return;
          }
          if (ev.target.closest('[data-letter-editnote]')) {
            ev.preventDefault();
            UI.closeSheet();
            openProfile(p, ctx);
            return;
          }
          /* 하트가 모자를 때 안내 옆에서 바로 광고로 — 채운 뒤 이 편지지로 돌아옵니다 */
          if (ev.target.closest('[data-letter-ad]')) {
            ev.preventDefault();
            if (input) noteDrafts[p.userKey] = input.value;
            adOneTap(ctx, function () { openLetterCompose(ctx, p); });
            return;
          }
          if (ev.target.closest('[data-close]')) {
            ev.preventDefault();
            UI.closeSheet();
          }
        });
      }
    });
  }

  /* 하트 선물 — 모자라면 공용 충전 시트로 이어 주고, 채우면 다시 선물할 수 있게 합니다 */
  function sendGift(ctx, p) {
    UI.confirm('하트 ' + D.HEART_RULES.GIFT_COST + '개를 ' + p.nick + '님에게 선물할까요?').then(function (ok) {
      if (!ok) return;
      var r = ctx.actions.giftHeart(p.userKey);
      U.when(r, function (r) {
        r = r || { ok: false, reason: 'error' };
        if (r.ok) { UI.closeSheet(); UI.toast('하트를 선물했어요'); return; }
        if (r.reason === 'hearts') {
          openHeartSheet(ctx, '', {
            need: D.HEART_RULES.GIFT_COST,
            why: '하트 선물에는 <b>하트 ' + D.HEART_RULES.GIFT_COST + '개</b>가 필요해요.',
            continueLabel: '다시 선물하기',
            onContinue: function () { sendGift(ctx, p); }
          });
          return;
        }
        UI.toast(r.message || '선물하지 못했어요', 'error');
      });
    });
  }

  /* ---------- 응원 하트 1개 (bm-v1.79.0) ----------
   * 1:1 매칭 신청(수락 시 하트 2개)과 달리, 부담 없이 마음만 건네는 1하트 응원입니다.
   *  · 하트 차감은 기존 store.giftHeart → 서버 RPC(heart_spend 'gift')가 맡습니다(새 RPC 없음).
   *  · 하트가 모자라면 토스트로 끝내지 않고 공용 충전 시트(출석 · 광고)를 바로 열고,
   *    채운 뒤 그 자리에서 응원을 이어 보냅니다. */
  function cheerSend(ctx, p, opts) {
    opts = opts || {};
    var need = Math.max(1, Number(D.HEART_RULES.GIFT_COST) || 1);
    function charge(introText) {
      openHeartSheet(ctx, p.userKey, {
        need: need,
        title: '응원 하트 충전',
        why: introText || ('응원 하트는 <b>하트 ' + need + '개</b>로 보내요.'),
        continueLabel: p.nick + '님에게 응원 보내기',
        onContinue: function () { cheerSend(ctx, p, opts); }
      });
    }
    /* bm-v1.201.0 — 잔액 판단도 heartSummary 한곳에서(예전에는 이 자리에서만 잔액을 셈) */
    if (!heartSummaryOf(ctx.store.state).canAfford(need)) { charge(); return null; }
    var r = ctx.actions.giftHeart(p.userKey);
    return U.when(r, function (res) {
      res = res || { ok: false, reason: 'error' };
      if (res.ok) {
        UI.haptic(10);
        UI.toast('💛 ' + p.nick + '님에게 응원 하트를 보냈어요');
        if (opts.close) UI.closeSheet();
        return res;
      }
      if (res.reason === 'hearts') { charge(); return res; }
      if (res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
      else if (res.reason === 'self') UI.toast('나에게는 보낼 수 없어요');
      else if (res.reason === 'offline' || res.reason === 'login') UI.toast(res.message || '인터넷에 연결되면 보낼 수 있어요', 'error');
      else UI.toast('응원을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요', 'error');
      return res;
    });
  }

  /* ---------- 상대 라켓 구경 시트 (bm-v1.87.0) ----------
   *  · 매칭 카드·커뮤니티 글의 미니 라켓(스펙 배지)을 탭하면 열리는 가벼운 미리보기.
   *  · 상대가 꾸민 라켓(바디 · 등급 · 효과 · 줄 상태)을 보여 주고,
   *    그 안에서 바로 '💛 응원 하트 1개' · '1:1 매칭 신청'으로 이어집니다.
   *  · 하트는 기존 서버 RPC(gift · match)만 씁니다(새 RPC 없음). */
  function peekBody(state, p) {
    var rc = BM.racketcustom;
    var info = rc.peekOf(state, p.userKey);
    var key = U.esc(p.userKey);
    var mine = !!(state.me && state.me.key === p.userKey);
    var st = statusOf(state, p);
    var shop = info.rarity;
    var rows = [
      ['바디', info.body.name + ' · ' + info.body.note],
      ['등급', shop.name],
      ['효과', info.effectName || '없음'],
      ['꾸민 파츠', info.specLabel || '아직 기본 라켓이에요'],
      ['줄 상태', info.gearText]
    ].map(function (r) {
      return '<div><dt>' + U.esc(r[0]) + '</dt><dd>' + U.esc(r[1]) + '</dd></div>';
    }).join('');

    var acts;
    if (mine) {
      acts = '<button type="button" class="btn btn--primary btn--big" data-peek-mine="1">내 라켓 꾸미기</button>';
    } else if (st.canChat) {
      acts = '<div class="row gap8">' +
        '<button type="button" class="btn btn--ghost grow" hidden data-peek-cheer="' + key + '">💛 응원 하트 ' + D.HEART_RULES.GIFT_COST + '개</button>' +
        '<button type="button" class="btn btn--primary grow" data-peek-chat="' + key + '"' +
        (st.roomId ? ' data-peek-room="' + U.esc(st.roomId) + '"' : '') + '>1:1 대화하기</button></div>';
    } else {
      acts = '<div class="row gap8">' +
        '<button type="button" class="btn btn--ghost grow" hidden data-peek-cheer="' + key + '">💛 응원 하트 ' + D.HEART_RULES.GIFT_COST + '개</button>' +
        '<button type="button" class="btn btn--primary grow" data-peek-match="' + key + '">1:1 매칭 신청</button></div>' +
        '<p class="hint mt8">매칭은 상대가 수락할 때 하트 ' + D.HEART_RULES.MATCH_COST + '개가 차감돼요.</p>';
    }

    return '<div class="peek" data-racket-peek="' + key + '">' +
      '<div class="peek__top">' +
        '<span class="peek__art">' + rc.svg(info.custom, { level: info.level }) + '</span>' +
        '<div class="peek__who">' +
          '<div class="peek__name">' + U.esc(p.nick) + gradePill(p) + genderPill(p) + '</div>' +
          '<p class="peek__meta">' + (metaHtml(p) || LB.regionMissing) + '</p>' +
          /* 2026-12-04 — 내 라켓이면 상단 헤더와 같은 문장으로 상태를 적어,
           * 글 옆 아이콘·구경 시트·헤더가 서로 다른 말을 하지 않게 합니다. */
          (mine ? '<p class="peek__meta" data-peek-self="1">' + U.esc(rc.selfStatusText(state)) + '</p>' : '') +
          '<span class="rkrar rkrar--' + shop.id + '">' + U.esc(shop.name) + ' 등급</span>' +
        '</div></div>' +
      '<dl class="pp__spec peek__spec">' + rows + '</dl>' +
      '<div class="peek__acts">' + acts + '</div>' +
      '</div>';
  }

  function openRacketPeek(ctx, userKey) {
    if (!BM.racketcustom) return null;
    var state = ctx.store.state;
    var p = profileOf(state, userKey) || personOf(state, userKey);
    if (!p || !p.userKey) { UI.toast('라켓 주인을 찾지 못했어요', 'error'); return null; }
    return UI.openSheet({
      title: '🏸 ' + (p.nick || '이 사람') + '님의 라켓',
      body: peekBody(state, p),
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          if (ev.target.closest('[data-peek-mine]')) {
            ev.preventDefault();
            UI.closeSheet();
            BM.racketcustom.openSheet(ctx);
            return;
          }
          if (ev.target.closest('[data-peek-cheer]')) {
            ev.preventDefault();
            cheerSend(ctx, p);
            return;
          }
          if (ev.target.closest('[data-peek-chat]')) {
            ev.preventDefault();
            var roomId = ev.target.closest('[data-peek-chat]').getAttribute('data-peek-room') || (statusOf(ctx.store.state, p).roomId || '');
            UI.closeSheet();
            if (!roomId) { UI.toast('대화방을 찾지 못했어요', 'error'); return; }
            ctx.actions.openChat(roomId, p.userKey);
            ctx.actions.markChatRead(roomId, p.userKey);
            return;
          }
          if (ev.target.closest('[data-peek-match]')) {
            ev.preventDefault();
            UI.closeSheet();
            var letterOn = !(ctx.store.state.prefs && ctx.store.state.prefs.letter === false);
            if (letterOn) openLetterCompose(ctx, p);
            else releaseRequest(ctx, p, noteDrafts[p.userKey] || '', { letter: false });
            return;
          }
        });
      }
    });
  }

  function openProfile(p, ctx) {
    UI.openSheet({
      title: '선수 프로필',
      body: profileBody(ctx.store.state, p),
      onMount: function (wrap) {
        if (BM.views.profile) BM.views.profile.bind(wrap, ctx);
        /* 시트는 body 에 붙으므로 화면(root)의 복사 위임이 닿지 않습니다.
         * 프로필 안 [내 친구 코드 복사]가 실제로 복사되도록 여기서 직접 묶습니다. */
        if (BM.views.friends && BM.views.friends.bindCopy) BM.views.friends.bindCopy(wrap);
        wrap.addEventListener('click', function (ev) {
          var send = ev.target.closest('[data-send-request]');
          if (send) {
            ev.preventDefault();
            var input = wrap.querySelector('[data-note]');
            var note = input ? input.value : (noteDrafts[p.userKey] || '');
            noteDrafts[p.userKey] = note;
            if (send.disabled) return;
            /* 편지지 형식이 켜져 있으면 바로 보내지 않고 봉투 미리보기(작성 시트)를 거칩니다 */
            var letterOn = !(ctx.store.state.prefs && ctx.store.state.prefs.letter === false);
            if (letterOn) {
              UI.closeSheet();
              /* 프로필에서 적은 한마디를 그대로 봉투에 담습니다 — 편지지 시트에서 또 적지 않게 */
              openLetterCompose(ctx, p, { fromProfile: true });
              return;
            }
            releaseRequest(ctx, p, note, { letter: false });
            return;
          }
          var charge = ev.target.closest('[data-charge-hearts]');
          if (charge) {
            ev.preventDefault();
            var inputNow = wrap.querySelector('[data-note]');
            if (inputNow) noteDrafts[p.userKey] = inputNow.value;
            UI.closeSheet();
            openHeartSheet(ctx, p.userKey);
            return;
          }
          if (ev.target.closest('[data-close]')) {
            ev.preventDefault();
            UI.closeSheet();
            return;
          }
          var cancelBtn = ev.target.closest('[data-cancel-match]');
          if (cancelBtn) {
            ev.preventDefault();
            UI.closeSheet();
            cancelSentRequest(ctx, cancelBtn.getAttribute('data-cancel-match'));
            return;
          }
          var accept = ev.target.closest('[data-accept]');
          if (accept) {
            ev.preventDefault();
            UI.closeSheet();
            acceptRequest(ctx, accept.getAttribute('data-accept'));
            return;
          }
          var decline = ev.target.closest('[data-decline]');
          if (decline) {
            ev.preventDefault();
            UI.closeSheet();
            declineRequest(ctx, decline.getAttribute('data-decline'));
            return;
          }
          var chat = ev.target.closest('[data-open-chat]');
          if (chat) {
            ev.preventDefault();
            UI.closeSheet();
            ctx.actions.openChat(chat.getAttribute('data-open-chat'), chat.getAttribute('data-other'));
            ctx.actions.markChatRead(chat.getAttribute('data-open-chat'), chat.getAttribute('data-other'));
            return;
          }
          var gift = ev.target.closest('[data-gift-in-sheet]');
          if (gift) {
            ev.preventDefault();
            ev.stopPropagation();
            sendGift(ctx, p);
            return;
          }
          /* 응원 하트 1개 — 프로필 시트를 닫지 않고 그 자리에서 보냅니다 */
          if (ev.target.closest('[data-cheer-sheet]')) {
            ev.preventDefault();
            cheerSend(ctx, p);
            return;
          }
        });
        var input = wrap.querySelector('[data-note]');
        /* bm-v1.149.0 — 입력하는 즉시 글자 수·경고·버튼 잠금을 그 자리에서(부분 갱신, Day 14) */
        function syncNote() {
          if (!input) return;
          noteDrafts[p.userKey] = input.value;
          var bad = noteIssue(input.value);
          var cnt = wrap.querySelector('[data-note-count]');
          if (cnt) {
            cnt.textContent = noteCount(input.value);
            cnt.classList.toggle('is-warn', !!bad);
          }
          input.setAttribute('aria-invalid', bad ? 'true' : 'false');
          var sendNow = wrap.querySelector('[data-send-request]');
          if (sendNow) { sendNow.disabled = !!bad; sendNow.setAttribute('aria-disabled', bad ? 'true' : 'false'); }
        }
        if (input) input.addEventListener('input', syncNote, { passive: true });
      }
    });
  }

  /* ---------- 편지지 상세 ----------
   * 목록의 편지지 카드를 누르면 열리는 풀 카드 뷰.
   * 보낸 사람 프로필·플레이 스타일·주 체육관·한마디 전문과 수락/거절을 한 화면에 담습니다. */
  function letterBody(state, r) {
    var p = personOf(state, r.userKey);
    var note = (r.payload && r.payload.note) || '';
    var cost = Number(r.payload && r.payload.heartCost) || D.HEART_RULES.MATCH_COST;
    var status = r.status || '대기';
    var accepted = status === '수락';
    var key = U.esc(p.userKey);

    var footer;
    if (accepted) {
      footer = '<div class="pp__note pp__note--ok">' + UI.icon('check') +
        '<span>수락한 요청이에요. 바로 1:1 대화를 할 수 있어요.</span></div>' +
        '<button class="btn btn--primary btn--big mt8" data-open-chat="' + U.esc(r.id) + '" data-other="' + key + '">1:1 대화방 열기</button>';
    } else if (status !== '대기') {
      footer = '<div class="pp__note">' + UI.icon('clock') + '<span>이미 ' + U.esc(status) + '한 요청이에요.</span></div>';
    } else {
      footer = '<div class="pp__note pp__note--info">' + UI.icon('heart') +
        '<span>수락하면 보낸 분 하트 <b>' + cost + '개 차감</b> · 바로 1:1 대화가 열려요.</span></div>' +
        '<div class="row gap8 mt8">' +
        '<button class="btn btn--ghost grow" data-decline="' + U.esc(r.id) + '">거절</button>' +
        '<button class="btn btn--primary grow" data-accept="' + U.esc(r.id) + '">수락하고 대화하기</button></div>';
    }

    return '<div class="lettermail" data-letter-sheet="' + U.esc(r.id) + '">' +
      '<div class="lettermail__top">' + UI.avatar(p, 64) +
      '<div class="lettermail__who">' +
      '<div class="lettermail__name">' + U.esc(p.nick) + gradePill(p) + genderPill(p) + '</div>' +
      '<p class="lettermail__meta">' + (metaHtml(p) || LB.regionMissing) + '</p>' +
      '<span class="lettermail__stamp">' + (accepted ? '수락한 편지' : '매칭 요청 편지') + '</span></div></div>' +
      '<div class="lettermail__note">' +
      (note ? U.esc(note) : '<span class="muted">한마디 없이 보낸 요청이에요.</span>') + '</div>' +
      overlapLine(state, r.userKey) +
      '<p class="lettermail__cap">보낸 분 정보</p>' +
      '<dl class="pp__spec">' +
      '<div><dt>급수</dt><dd>' + U.esc(p.level || LB.missing) + '</dd></div>' +
      '<div><dt>주력 종목</dt><dd>' + (p.discipline
        ? '<span class="eventchip eventchip--lg is-on">' + U.esc(p.discipline) + '</span>'
        : '<span class="muted">미입력</span>') + '</dd></div>' +
      '<div><dt>플레이 스타일</dt><dd>' + (p.style
        ? '<span class="pill pill--style">' + U.esc(p.style) + '</span>'
        : '<span class="muted">미입력</span>') + '</dd></div>' +
      '<div><dt>주 체육관</dt><dd>' + clubHtml(p) + '</dd></div>' +
      '<div><dt>가능 시간</dt><dd>' + U.esc(p.availability || LB.missing) + '</dd></div>' +
      '<div><dt>경력</dt><dd>' + U.esc(p.experience || LB.missing) + '</dd></div>' +
      '</dl>' +
      (p.bio ? '<p class="pp__bio">' + U.esc(p.bio) + '</p>' : '') +
      (U.timeAgo(r.createdAt)
        ? '<p class="lettermail__at">' + UI.icon('clock') + U.esc(U.timeAgo(r.createdAt)) + ' 도착</p>'
        : '') +
      '<div class="lettermail__foot">' + footer + '</div>' +
      '<button type="button" class="linkbtn lettermail__more" data-open-profile="' + key + '">프로필 자세히 보기</button>' +
      '</div>';
  }

  function openLetterSheet(ctx, reqId) {
    var state = ctx.store.state;
    var r = (state.data.requests || []).filter(function (x) { return String(x.id) === String(reqId); })[0];
    if (!r) { UI.toast('요청을 찾지 못했어요', 'error'); return; }
    UI.openSheet({
      title: '받은 편지지',
      body: letterBody(state, r),
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          var accept = ev.target.closest('[data-accept]');
          if (accept) {
            ev.preventDefault();
            UI.closeSheet();
            acceptRequest(ctx, accept.getAttribute('data-accept'));
            return;
          }
          var decline = ev.target.closest('[data-decline]');
          if (decline) {
            ev.preventDefault();
            UI.closeSheet();
            declineRequest(ctx, decline.getAttribute('data-decline'));
            return;
          }
          var chat = ev.target.closest('[data-open-chat]');
          if (chat) {
            ev.preventDefault();
            UI.closeSheet();
            var roomId = chat.getAttribute('data-open-chat');
            var other = chat.getAttribute('data-other');
            if (!roomId) return;
            ctx.actions.openChat(roomId, other);
            if (other) ctx.actions.markChatRead(roomId, other);
            return;
          }
          var prof = ev.target.closest('[data-open-profile]');
          if (prof) {
            ev.preventDefault();
            var p = personOf(ctx.store.state, prof.getAttribute('data-open-profile'));
            UI.closeSheet();
            if (p) openProfile(p, ctx);
            return;
          }
        });
      }
    });
  }

  /* ---------- 수락/거절 ---------- */
  function acceptRequest(ctx, reqId) {
    var req = (ctx.store.state.data.requests || []).filter(function (r) { return r.id === reqId; })[0] || {};
    var res = ctx.actions.respondMatch(reqId, '수락');
    if (!res || !res.ok) {
      if (res && res.reason === 'done') UI.toast('이미 처리한 요청이에요');
      else UI.toast('잠시 후 다시 시도해 주세요', 'error');
      return;
    }
    UI.haptic(12);
    if (res.short > 0) {
      UI.toast('수락했어요 · 보낸 분 하트가 ' + res.charged + '개뿐이라 ' + res.charged + '개만 차감했어요.');
    } else if (res.charged > 0) {
      UI.toast('수락했어요 · 보낸 분 하트 ' + res.charged + '개 차감');
    } else {
      UI.toast('수락했어요. 대화를 시작해 보세요.');
    }
    if (res.roomId) {
      ctx.actions.openChat(res.roomId, req.userKey || '');
      ctx.actions.markChatRead(res.roomId, req.userKey || '');
    }
  }

  /* 보낸 요청 취소 — bm-v1.114.0. 한 번 더 물어보고 '취소'로 바꿉니다(하트는 차감 전이라 그대로). */
  function cancelSentRequest(ctx, reqId) {
    var req = (ctx.store.state.data.requests || []).filter(function (r) { return String(r.id) === String(reqId); })[0] || {};
    var who = req.target ? D.displayName(ctx.store.state.data.idx, req.target) : '';
    UI.confirm('보낸 요청을 취소할까요?' + (who ? ' ' + who + '님에게는 가지 않아요.' : ''), '요청 취소').then(function (ok) {
      if (!ok) return;
      var res = ctx.actions.cancelMatch(reqId);
      if (res && res.ok) {
        UI.haptic(10);
        UI.toast('보낸 요청을 취소했어요');
      } else if (res && res.reason === 'done') {
        UI.toast('이미 ' + res.status + '된 요청이에요');
      } else {
        UI.toast('잠시 후 다시 시도해 주세요', 'error');
      }
    });
  }

  function declineRequest(ctx, reqId) {
    var res = ctx.actions.respondMatch(reqId, '거절');
    if (!res || !res.ok) { UI.toast('잠시 후 다시 시도해 주세요', 'error'); return; }
    UI.toast('요청을 거절했어요.');
  }

  /* ---------- 하트 1탭 충전 (bm-v1.47.0) ----------
   * '광고 보고 +1' — 하트가 모자랄 때 안내 옆에서 바로 광고로 이어집니다.
   * 재생·적립·안내 문구는 BM.ads.watchForHeart 한 곳이 맡고, 끝나면 화면만 다시 그립니다. */
  function adOneTap(ctx, after) {
    if (!BM.ads || typeof BM.ads.watchForHeart !== 'function') {
      UI.toast('지금은 광고를 볼 수 없어요', 'error');
      return;
    }
    BM.ads.watchForHeart(ctx).then(function (res) {
      if (res && res.ok) { if (after) after(res); return; }
      if (res && res.reason === 'limit') UI.toast('오늘 몫을 모두 받았어요. 내일 다시 만나요!');
      else if (res && res.reason === 'cooldown') UI.toast(res.retryAfter + '초 뒤에 다시 시도해 주세요');
      else if (res && res.reason === 'duplicate') UI.toast('이미 받은 광고예요');
      else if (res && res.reason === 'busy') UI.toast('광고를 준비하고 있어요. 잠시만요');
      else if (res && res.reason === 'cancel') UI.toast('광고를 끝까지 봐야 하트를 받을 수 있어요');
      else if (res && res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
      else UI.toast('지금은 광고를 볼 수 없어요. 잠시 후 다시 시도해 주세요');
      if (after) after(res);
    });
  }

  /* ---------- 하트 충전(공용 시트) ----------
   * 출석·광고·실시간 쿨타임은 js/ads.js 의 openHeartSheet 하나가 맡습니다.
   * 매칭뿐 아니라 하트 선물·유료 테마·프레임/배지 해금에서도 같은 시트가 열립니다. */
  function openHeartSheet(ctx, backKey, opts) {
    opts = opts || {};
    var sum = heartSummaryOf(ctx.store.state);
    var balance = sum.balance;
    var need = Math.max(1, Math.round(Number(opts.need) || sum.matchCost));
    var back = backKey || '';
    var p = back ? profileOf(ctx.store.state, back) : null;
    var short = Math.max(0, need - balance);
    var why = opts.why || (need >= D.HEART_RULES.MATCH_COST
      ? '1:1 매칭은 <b>상대가 수락할 때</b> 하트 ' + need + '개가 차감돼요.'
      : '하트 선물에는 <b>하트 ' + need + '개</b>가 필요해요.');
    var intro = function (s) {
      return '<p class="sheet__text">' + why + ' 지금 <b>' + s.balance + '개</b> 있어요.' +
        (s.balance < need ? ' <span class="warn">' + (need - s.balance) + '개 부족</span>' : '') + '</p>';
    };

    if (BM.ads && typeof BM.ads.openHeartSheet === 'function') {
      return BM.ads.openHeartSheet(ctx, {
        need: need,
        title: opts.title || '하트 충전',
        intro: intro,
        continueLabel: opts.continueLabel || (p ? '프로필로 돌아가기' : '닫기'),
        onContinue: opts.onContinue || (p ? function () { openProfile(p, ctx); } : null)
      });
    }
    /* 광고 모듈을 못 읽은 환경(아주 오래된 캐시)에서는 안내만 남깁니다 */
    UI.toast('하트가 ' + short + '개 부족해요. MY에서 충전해 주세요', 'error');
    return null;
  }

  /* ---------- 내 매칭 카드 ---------- */
  function myCardSig(state) {
    var mp = myProfile(state);
    return [heartSummaryOf(state).balance, mp.level, mp.discipline,
      mp.region, D.normalizeGender(mp.gender), (state.me && state.me.nick) || ''].join('|');
  }

  function myCardInner(state) {
    var mp = myProfile(state);
    var me = state.me || {};
    var sum = heartSummaryOf(state);
    var balance = sum.balance;
    var cost = sum.matchCost;
    var ready = !!(mp.level && mp.discipline && mp.region);
    var meta = [D.normalizeGender(mp.gender) === '비공개' ? '' : D.normalizeGender(mp.gender),
      mp.discipline, D.normalizeStyle(mp.style), mp.region].filter(Boolean);

    return '<div class="mycard">' + UI.avatar(mp.rowId ? mp : me, 46) +
      '<div class="mycard__id">' +
      '<div class="mycard__name">' + U.esc(me.nick || '회원') + (mp.level ? gradePill(mp) : '') + '</div>' +
      '<p class="mycard__meta">' + U.esc(meta.length ? meta.join(' · ') : '매칭 카드가 아직 없어요') + '</p></div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="edit-match">' + (mp.level || mp.region ? '수정' : '만들기') + '</button></div>' +
      (ready ? '' : '<p class="mycard__hint">급수·종목·지역을 등록하면 맞는 상대부터 보여드려요.</p>') +
      '<div class="mycard__hearts">하트 <b>' + balance + '</b><span>· 수락하면 <b>보낸 분</b> 하트 ' + cost + '개 차감</span>' +
      (balance < cost ? '<span class="warn">' + (cost - balance) + '개 부족</span>' : '') +
      '</div>' +
      /* 하트가 모자랄 때 — 안내 바로 밑에서 광고 한 번으로 +1 (bm-v1.47.0) */
      (balance < cost
        ? '<div class="row gap8 mt8">' +
          '<button type="button" class="btn btn--primary btn--sm grow" data-act="ad-heart">' + UI.icon('spark') + '광고 보고 하트 +1</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-act="charge-hearts">충전</button></div>'
        : '');
  }

  function myCard(state) {
    return '<section class="card card--match"><div data-region="mycard" data-sig="' +
      U.esc(myCardSig(state)) + '">' + myCardInner(state) + '</div></section>';
  }

  /* ---------- 화면 ---------- */
  var view = {
    title: '1:1 매칭',
    /* bm-v1.149.0 — 입력값 검증(테스트·점검용): 한마디 60자 · 클럽 20자 · 소개 80자 */
    noteIssue: noteIssue,
    noteCount: noteCount,
    cardIssues: cardIssues,
    NOTE_MAX: NOTE_MAX,
    CLUB_MAX: CLUB_MAX,
    BIO_MAX: BIO_MAX,

    render: function (state) {
      var tab = tabOf(state);
      var body;
      if (tab === 'in') body = reqTab(state, 'in');
      else if (tab === 'out') body = reqTab(state, 'out');
      else if (tab === 'chat') body = chatTab(state);
      else body = findTab(state);

      return myCard(state) + statusTabs(state) + body;
    },

    mount: function (root, ctx) {
      root.addEventListener('click', function (ev) {
        /* 체육관 지도 (찾기 탭 맨 위 카드) */
        if (ev.target.closest('[data-act="open-gym-map"]')) {
          ev.preventDefault();
          if (BM.views && BM.views.gyms) BM.views.gyms.open(ctx);
          UI.haptic(6);
          return;
        }

        /* 탭 */
        var tab = ev.target.closest('[data-match-tab]');
        if (tab) {
          ev.preventDefault();
          ctx.actions.setMatchTab(tab.getAttribute('data-match-tab'));
          if (ctx.refresh) ctx.refresh();
          UI.haptic(6);
          return;
        }

        /* 정렬 */
        var sort = ev.target.closest('[data-sort]');
        if (sort) {
          ev.preventDefault();
          ctx.actions.setMatchSort(sort.getAttribute('data-sort'));
          UI.haptic(6);
          return;
        }

        /* 필터 줄 펼치기 */
        var open = ev.target.closest('[data-filter-open]');
        if (open) {
          ev.preventDefault();
          ctx.actions.setFilterPanel(open.getAttribute('data-filter-open'));
          UI.haptic(6);
          return;
        }

        /* '전체' — 모든 조건을 풀고 쉬는 선수까지 다시 보여 줍니다 */
        if (ev.target.closest('[data-act="show-all"]')) {
          ev.preventDefault();
          var had = activeFilterCount(ctx.store.state);
          var wasStarted = searchStarted(ctx.store.state);
          var search = root.querySelector('[data-search-input]');
          if (search) search.value = '';
          ctx.actions.resetMatchFilter();
          UI.toast(had ? '모든 조건을 풀고 전체 선수를 보여드릴게요' : '전체 선수를 보여드릴게요');
          if (had || !wasStarted) UI.haptic(6);
          return;
        }

        var chip = ev.target.closest('[data-filter]');
        if (chip) {
          ev.preventDefault();
          var key = chip.getAttribute('data-filter');
          var val = chip.getAttribute('data-value');
          if (val === '전체') {
            /* 2026-12-13 06:00 — 한 줄의 '전체'는 그 조건만 풉니다.
             * 다른 조건·검색어·'전체 선수 보기'는 그대로 두고, 모두 풀기는 위쪽 '전체' 버튼이 맡습니다. */
            ctx.actions.clearMatchFilterKey(key);
            UI.toast(LB.filterOf(key) + ' 조건만 풀었어요');
            UI.haptic(6);
            return;
          }
          var patch = {};
          patch[key] = val;
          ctx.actions.setFilter(patch);
          UI.haptic(6);
          return;
        }

        if (ev.target.closest('[data-act="clear-search"]')) {
          ev.preventDefault();
          var input = root.querySelector('[data-search-input]');
          if (input) input.value = '';
          ctx.actions.setMatchQuery('');
          UI.haptic(6);
          return;
        }

        if (ev.target.closest('[data-act="reset-filter"]')) {
          ev.preventDefault();
          var box = root.querySelector('[data-search-input]');
          if (box) box.value = '';
          ctx.actions.clearMatchFilter();
          UI.toast('조건을 초기화했어요');
          UI.haptic(6);
          return;
        }

        if (ev.target.closest('[data-act="ad-heart"]')) {
          ev.preventDefault();
          adOneTap(ctx, function () { if (ctx.refresh) ctx.refresh(); });
          return;
        }

        if (ev.target.closest('[data-act="charge-hearts"]')) {
          ev.preventDefault();
          openHeartSheet(ctx, '');
          return;
        }

        /* 보낸 요청 취소 — 카드(프로필 열기)보다 먼저 처리합니다 (bm-v1.114.0) */
        var cancelMatch = ev.target.closest('[data-cancel-match]');
        if (cancelMatch) {
          ev.preventDefault();
          ev.stopPropagation();
          cancelSentRequest(ctx, cancelMatch.getAttribute('data-cancel-match'));
          return;
        }

        /* 수락·거절은 카드(프로필 열기)보다 먼저 처리합니다 */
        var accept = ev.target.closest('[data-accept]');
        if (accept) {
          ev.preventDefault();
          acceptRequest(ctx, accept.getAttribute('data-accept'));
          return;
        }
        var decline = ev.target.closest('[data-decline]');
        if (decline) {
          ev.preventDefault();
          declineRequest(ctx, decline.getAttribute('data-decline'));
          return;
        }

        /* 대화 목록의 단체방 삭제 — 1:1 채팅 서랍과 같은 인라인 확인 (2026-12-22 점심 점검 ①).
         *  행(li)이 [data-open-chat] 이라 방 열기보다 먼저 처리합니다. */
        var roomDel = ev.target.closest('[data-room-del]');
        if (roomDel) {
          ev.preventDefault();
          listConfirm = { roomId: String(roomDel.getAttribute('data-room-del') || '') };
          if (ctx.refresh) ctx.refresh();
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-roomdel-no]')) {
          ev.preventDefault();
          listConfirm = { roomId: '' };
          if (ctx.refresh) ctx.refresh();
          return;
        }
        var roomDelYes = ev.target.closest('[data-roomdel-yes]');
        if (roomDelYes) {
          ev.preventDefault();
          var delRoom = String(roomDelYes.getAttribute('data-roomdel-yes') || '');
          listConfirm = { roomId: '' };
          var delRes = ctx.actions.deleteGroupRoom(delRoom);
          if (delRes && delRes.ok) { UI.haptic(16); UI.toast('단체방을 삭제했어요 · 모집 글도 함께 내려갔어요'); }
          else if (delRes && delRes.reason === 'not_owner') UI.toast('글쓴이만 단체방을 삭제할 수 있어요', 'error');
          else UI.toast('단체방을 삭제하지 못했어요', 'error');
          if (ctx.refresh) ctx.refresh();
          return;
        }

        /* 채팅 버튼도 카드 안에 있으므로 먼저 확인합니다 */
        var chat = ev.target.closest('[data-open-chat]');
        if (chat) {
          ev.preventDefault();
          var roomId = chat.getAttribute('data-open-chat');
          var other = chat.getAttribute('data-other');
          if (!roomId) return;
          ctx.actions.openChat(roomId, other);
          if (other) ctx.actions.markChatRead(roomId, other);
          UI.haptic(8);
          return;
        }

        /* 편지지 카드는 어디를 눌러도 상세 편지지로 들어갑니다 (내부 버튼은 위에서 먼저 처리) */
        var letter = ev.target.closest('[data-open-letter]');
        if (letter) {
          ev.preventDefault();
          openLetterSheet(ctx, letter.getAttribute('data-open-letter'));
          return;
        }

        /* 응원 하트 1개 — 카드 안 버튼이라 프로필 열기보다 먼저 처리합니다 (bm-v1.79.0) */
        var cheer = ev.target.closest('[data-cheer]');
        if (cheer) {
          ev.preventDefault();
          ev.stopPropagation();
          var ck = cheer.getAttribute('data-cheer');
          var cp = profileOf(ctx.store.state, ck) || personOf(ctx.store.state, ck);
          if (cp) cheerSend(ctx, cp);
          return;
        }

        /* 상대 미니 라켓 · 스펙 배지 → 라켓 구경 시트 (프로필보다 먼저) — bm-v1.87.0 */
        var rkTap = ev.target.closest('[data-rk-person]');
        if (rkTap) {
          ev.preventDefault();
          ev.stopPropagation();
          var rkKey = rkTap.getAttribute('data-rk-person');
          if (rkKey) openRacketPeek(ctx, rkKey);
          return;
        }

        var profileTarget = ev.target.closest('[data-open-profile]');
        if (profileTarget) {
          ev.preventDefault();
          var key = profileTarget.getAttribute('data-open-profile');
          var p = profileOf(ctx.store.state, key) || personOf(ctx.store.state, key);
          if (p) openProfile(p, ctx);
          return;
        }

        if (ev.target.closest('[data-act="edit-match"]')) {
          ev.preventDefault();
          openMatchProfileSheet(ctx);
          return;
        }
      });

      /* 2026-12-21 06:00 점검 ① — 친구 코드 초대 줄에서 받은 코드로 바로 친구 요청 */
      root.addEventListener('submit', function (ev) {
        var form = ev.target && ev.target.closest ? ev.target.closest('[data-invite-form]') : null;
        if (!form) return;
        ev.preventDefault();
        var input = form.querySelector('[data-invite-code]');
        var typed = input ? String(input.value || '').trim() : '';
        var msgEl = root.querySelector('[data-invite-msg]');
        if (!typed) {
          showInviteMsg(msgEl, '받은 친구 코드를 입력해 주세요 · 예: A7K2', 'warn');
          if (input) { try { input.focus(); } catch (e) { /* 무시 */ } }
          return;
        }
        var res = ctx.actions.sendFriendRequestByCode(typed);
        var out = inviteResultOutcome(ctx.store.state, res);
        showInviteMsg(msgEl, out.text, out.tone);
        UI.haptic(res && res.ok ? 12 : 6);
        if (out.openSheet) {
          if (BM.views && BM.views.friends) BM.views.friends.open(ctx, { prefill: typed });
          return;
        }
        if (input) {
          if (res && (res.ok || res.reason === 'already' || res.reason === 'sent')) {
            input.value = '';
            try { input.blur(); } catch (e) { /* 무시 */ }
          } else {
            try { input.focus(); } catch (e) { /* 무시 */ }
          }
        }
      });

      /* 검색은 한 글자씩 바로 반영합니다 (입력창은 다시 그리지 않아 포커스가 유지됩니다) */
      var search = root.querySelector('[data-search-input]');
      if (search) {
        var syncClear = function () {
          var clearBtn = root.querySelector('[data-act="clear-search"]');
          var wrap = search.parentNode;
          if (clearBtn) clearBtn.hidden = !search.value;
          if (wrap) wrap.classList.toggle('is-filled', !!search.value);
        };
        search.addEventListener('input', function () {
          syncClear();
          ctx.actions.setMatchQuery(search.value);
        }, { passive: true });
        search.addEventListener('search', function () {
          syncClear();
          ctx.actions.setMatchQuery(search.value);
        });
      }
      /* bm-v1.182.0 — 필터 줄의 '더 있음' 흐림은 폭을 읽어 정하는 일이라, 첫 화면이 그려진 뒤로 미룹니다 */
      U.afterPaint(function () { syncFbar(root); });
      /* 친구 코드 복사 칩 — 화면 어디서든 한 번으로 (js/views/friends.js) */
      if (BM.views && BM.views.friends && BM.views.friends.bindCopy) BM.views.friends.bindCopy(root);
    },

    /* 필터·검색·신청 상태가 바뀌면 결과 영역만 다시 그립니다.
     * 검색창과 필터 줄은 건드리지 않아 입력 포커스와 펼친 상태가 유지됩니다. */
    update: function (root, state, ctx) {
      var card = root.querySelector('[data-region="mycard"]');
      if (card) {
        var cs = myCardSig(state);
        if (card.getAttribute('data-sig') !== cs) {
          card.innerHTML = myCardInner(state);
          card.setAttribute('data-sig', cs);
        }
      }

      var tabs = root.querySelector('[data-region="tabs"]');
      if (tabs) {
        var ts = tabsSig(state);
        if (tabs.getAttribute('data-sig') !== ts) {
          tabs.innerHTML = tabButtons(state);
          tabs.setAttribute('data-sig', ts);
        }
      }

      var filters = root.querySelector('[data-region="filters"]');
      if (filters) {
        var fs = filterSig(state);
        if (filters.getAttribute('data-sig') !== fs) {
          /* 다시 그려도 가로 스크롤 위치와 고른 칩이 그대로 보이게 합니다.
           * (칩을 누를 때마다 줄이 왼쪽 끝으로 튀어 고른 값이 화면 밖으로 사라지던 문제) */
          var keeps = {};
          var bar = filters.querySelector('[data-fbar]');
          var barLeft = bar ? bar.scrollLeft : 0;
          Array.prototype.forEach.call(filters.querySelectorAll('.filter-line'), function (ln) {
            var sx = ln.querySelector('.scrollx');
            if (sx) keeps[ln.getAttribute('data-key')] = sx.scrollLeft;
          });
          filters.innerHTML = filterBarOnly(state);
          var bar2 = filters.querySelector('[data-fbar]');
          if (bar2 && barLeft) bar2.scrollLeft = barLeft;
          Array.prototype.forEach.call(filters.querySelectorAll('.filter-line'), function (ln) {
            var sx = ln.querySelector('.scrollx');
            if (!sx) return;
            var keep = keeps[ln.getAttribute('data-key')];
            if (keep != null) sx.scrollLeft = keep;
            sx.classList.toggle('is-scrolled', sx.scrollLeft > 1);
            /* 지금 고른 칩이 가려져 있으면 보이게 옮깁니다 */
            var on = sx.querySelector('.chip.is-on');
            if (on) {
              var cr = on.getBoundingClientRect();
              var sr = sx.getBoundingClientRect();
              if (cr.left < sr.left || cr.right > sr.right) {
                /* 고른 칩이 줄 맨 앞에 오게 옮깁니다(오른쪽은 페이드로 '더 있음'을 알립니다) */
                sx.scrollLeft = Math.max(0, sx.scrollLeft + (cr.left - sr.left) - 8);
              }
              sx.classList.toggle('is-scrolled', sx.scrollLeft > 1);
            }
          });
          filters.setAttribute('data-sig', fs);
        }
      }
      syncFbar(root);

      var results = root.querySelector('[data-region="results"]');
      if (results) {
        var rs = resultsSig(state);
        if (results.getAttribute('data-sig') !== rs) {
          results.innerHTML = resultsHtml(state);
          results.setAttribute('data-sig', rs);
        }
      }

      var body = root.querySelector('[data-region="reqbody"]');
      if (body) {
        var tab = tabOf(state);
        var sig = tab === 'chat' ? roomsSig(state) : reqSig(state, tab);
        if (body.getAttribute('data-sig') !== sig) {
          if (tab === 'chat') {
            body.innerHTML = '<header class="card__head"><h2>대화</h2>' +
              (state.data.unread ? '<span class="badge">' + state.data.unread + ' 새 메시지</span>' : '') +
              '</header>' + roomList(state);
          } else {
            var list = tab === 'in' ? pendingIncoming(state) : sentRequests(state);
            body.innerHTML = '<header class="card__head"><h2>' + (tab === 'in' ? '받은 요청' : '보낸 요청') + '</h2>' +
              '<span class="muted sm">' + reqCountLabel(list, tab) + '</span></header>' + reqList(state, tab);
          }
          body.setAttribute('data-sig', sig);
        }
      }
    },

    /* 테스트/다른 화면에서 재사용 */
    /* 프로필 시트 본문 */
    profileBody: profileBody,
    playerCard: playerCard,
    racketSheetRow: racketSheetRow,
    racketMini: racketMini,
    letterHtml: letterHtml,
    letterBody: letterBody,
    openLetterCompose: openLetterCompose,
    letterComposeBody: letterComposeBody,
    simpleRequestRow: simpleRequestRow,
    openLetterSheet: openLetterSheet,
    statusOf: statusOf,
    resultsHtml: resultsHtml,
    inviteBar: inviteBar,            /* 2026-12-21 06:00: 친구 코드 초대 줄(받은 코드 입력칸) */
    inviteResultOutcome: inviteResultOutcome,
    resultsSig: resultsSig,          /* 2026-12-04: '전체 선수 보기' 상태까지 화면 서명에 포함(테스트·재사용) */
    showsResting: showsResting,
    recommendPlayers: recommendPlayers,
    visiblePlayers: visiblePlayers,
    pendingIncoming: pendingIncoming,
    acceptedIncoming: acceptedIncoming,
    sentRequests: sentRequests,
    /* bm-v1.121.0 — 앱 진입 편지 날아오기(views/letterfly.js)가 같은 사람 정보
     *  (사진·급수·성별·체육관)와 같은 수락/거절 함수를 그대로 쓰도록 열어 둡니다.
     *  (하트 차감·방 생성·실DB 저장 규칙이 목록과 100% 같아집니다) */
    personOf: personOf,
    gradePill: gradePill,
    genderPill: genderPill,
    metaHtml: metaHtml,
    overlapLine: overlapLine,
    acceptRequest: acceptRequest,
    declineRequest: declineRequest
  };

  function filterBarOnly(state) {
    var f = filterOf(state);
    var open = state.ui.matchFilterOpen || '';
    var active = D.activeFilters(f);
    var started = searchStarted(state);
    function button(key, label) {
      var v = valueOf(f, key);
      /* 값이 없으면 이름만 — 버튼 네 개가 한 줄에 다 들어가고 화면이 덜 빽빽합니다 */
      return '<button type="button" class="fbtn' + (v ? ' is-on' : '') + (open === key ? ' is-open' : '') + '"' +
        ' data-filter-open="' + key + '" aria-expanded="' + (open === key ? 'true' : 'false') + '"' +
        ' aria-label="' + label + ' 필터' + (v ? ' · ' + U.esc(v) : '') + '">' +
        label + (v ? '<b>' + U.esc(v) + '</b>' : '') + UI.icon('arrow', 'fbtn__car') + '</button>';
    }
    function line(kr, key, options) {
      var cur = f[key] || '';
      var none = !cur || cur === '전체';
      return '<div class="filter-line' + (open === key ? ' is-active' : '') + '" data-key="' + key + '">' +
        '<span class="filter-line__label">' + kr + '</span><div class="scrollx">' +
        ['전체'].concat(options).map(function (o) {
          var all = o === '전체';
          /* 조건을 고르기 전에는 아무것도 선택되지 않은 상태로 둡니다 */
          var on = all ? (started && none) : cur === o;
          /* '전체'는 조건을 고른 것이 아니라 '모든 조건 풀기' 상태라 색을 달리해 한눈에 구분합니다 */
          return '<button type="button" class="chip chip--sm' + (all ? ' chip--all' : '') + (on ? ' is-on' : '') + '"' +
            ' data-filter="' + key + '" data-value="' + U.esc(o) + '"' +
            (all ? ' data-filter-reset="' + key + '" aria-label="' + kr + ' 조건만 풀기 (다른 조건은 그대로)"' : '') +
            ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
            (all && on ? UI.icon('check', 'chip__ic') : '') + U.esc(o) + '</button>';
        }).join('') + '</div></div>';
    }
    /* 2026-12-13 06:00 — 버튼 하나를 눌러도 네 줄이 통째로 열리던 것을, 그 조건의 패널만 열리게 나눕니다.
     *  각 패널의 '전체' 칩은 그 조건만 풀고, 모든 조건 풀기는 위쪽 '전체' 버튼 하나로 모읍니다. */
    var PANELS = [
      { key: 'level', kr: LB.filterOf('level'), options: D.VOCAB.grades },
      { key: 'region', kr: LB.filterOf('region'), options: D.VOCAB.regions },
      { key: 'discipline', kr: LB.filterOf('discipline'), options: D.VOCAB.disciplines },
      { key: 'gender', kr: LB.filterOf('gender'), options: (D.VOCAB.genderFilter || ['전체', '남성', '여성']).slice(1) }
    ];
    function panel(item) {
      return '<div class="fpanel' + (open === item.key ? ' is-open' : '') + '" data-panel="' + item.key + '">' +
        '<p class="fpanel__hint">' + UI.icon('refresh') +
        '‘전체’는 <b>' + item.kr + '</b> 조건만 풀어요 · 모두 풀려면 위쪽 <b>전체</b> 버튼</p>' +
        line(item.kr, item.key, item.options) + '</div>';
    }
    return '<div class="fbar" data-fbar>' +
      '<button type="button" class="fall' + (started && !active.length ? ' is-on' : '') + '" data-act="show-all"' +
      ' aria-pressed="' + (started && !active.length ? 'true' : 'false') + '"' +
      ' aria-label="' + (active.length ? '모든 조건을 풀고 전체 선수 보기' : '전체 선수 보기') + '">' +
      UI.icon(started && !active.length ? 'check' : 'refresh') + '<span>전체</span></button>' +
      button('level', LB.filterOf('level')) + button('region', LB.filterOf('region')) + button('discipline', LB.filterOf('discipline')) + button('gender', LB.filterOf('gender')) +
      '</div>' +
      PANELS.map(panel).join('') +
      (active.length ? '<p class="fsum">' + active.map(function (a) {
        return '<span class="fsum__chip">' + U.esc(a.key === 'query' ? '“' + a.value + '”' : a.value) + '</span>';
      }).join('') + '<button type="button" class="linkbtn fsum__all" data-act="show-all"' +
        ' aria-label="모든 조건을 풀고 전체 선수 보기">' +
        UI.icon('refresh') + '모든 조건 풀기</button></p>' : '');
  }

  /* 필터 버튼 줄이 화면보다 길면 오른쪽 페이드로 '더 있음'을 알립니다. */
  function syncFbar(root) {
    var bar = root && root.querySelector ? root.querySelector('[data-fbar]') : null;
    if (!bar) return;
    bar.classList.toggle('is-scroll', bar.scrollWidth > bar.clientWidth + 1);
  }

  /* ---------- 내 매칭 카드 편집 ---------- */
  function openMatchProfileSheet(ctx) {
    var me = ctx.store.state.me || {};
    var myMp = myProfile(ctx.store.state);
    var payload = {
      region: myMp.region || '경기',
      level: myMp.level || me.level || 'C조',
      discipline: myMp.discipline || me.discipline || '복식',
      gender: myMp.gender || '비공개',
      style: D.normalizeStyle(myMp.style || me.style || ''),
      availability: myMp.availability || '주말',
      experience: myMp.experience || '2~5년',
      club: myMp.club || '',
      bio: myMp.bio || '',
      avatar: myMp.avatar || (me.theme && me.theme.avatar) || '🏸',
      avatarPhoto: myMp.avatarPhoto || '',
      avatarFrame: myMp.avatarFrame || 'basic',
      avatarBg: myMp.avatarBg || 'plain',
      avatarBadge: myMp.avatarBadge || ''
    };
    function chips(key, values) {
      return '<div class="scrollx" data-mpgroup="' + key + '">' + values.map(function (v) {
        var on = payload[key] === v;
        return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
          ' data-mp="' + key + '" data-v="' + U.esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(v) + '</button>';
      }).join('') + '</div>';
    }
    UI.openSheet({
      title: '내 매칭 카드',
      body: '<div class="sheethero">' + UI.avatar(payload, 64) +
        '<div><strong>' + U.esc(me.nick || '회원') + '</strong>' +
        '<p class="hint">사진·프레임은 MY &gt; 프로필 꾸미기에서 바꿀 수 있어요.</p></div></div>' +
        '<div class="form">' +
        '<label class="flabel">성별' + chips('gender', D.VOCAB.genders) + '</label>' +
        '<label class="flabel">급수' + chips('level', D.VOCAB.grades) + '</label>' +
        '<label class="flabel">플레이 스타일' + chips('style', D.VOCAB.styles) + '</label>' +
        '<label class="flabel">주력 종목' + chips('discipline', D.VOCAB.disciplines) + '</label>' +
        '<label class="flabel">지역' + chips('region', D.VOCAB.regions) + '</label>' +
        '<label class="flabel">가능 시간' + chips('availability', D.VOCAB.availability) + '</label>' +
        '<label class="flabel">경력' + chips('experience', D.VOCAB.experience) + '</label>' +
        '<label class="flabel">클럽<div class="flabel__row"><input type="text" data-mp-text="club" maxlength="' + CLUB_MAX + '" value="' + U.esc(payload.club) + '">' +
        '<button type="button" class="btn btn--ghost btn--sm flabel__map" data-act="mp-club-map">' + UI.icon('pin') + '지도에서 고르기</button></div></label>' +
        '<label class="flabel">소개<input type="text" data-mp-text="bio" maxlength="' + BIO_MAX + '" value="' + U.esc(payload.bio) + '"></label>' +
        '</div>' +
        /* bm-v1.149.0 — Day 18: 너무 긴 클럽·소개는 저장 전에 그 자리에서 막습니다 */
        '<p class="field__hint' + (cardIssues(payload).blocking.length ? ' is-warn' : '') + '" data-card-need>' +
        U.esc(cardIssues(payload).hint || ('클럽 ' + CLUB_MAX + '자 · 소개 ' + BIO_MAX + '자까지')) + '</p>' +
        '<button class="btn btn--primary btn--big mt16" data-act="save-mp"' +
        (cardIssues(payload).blocking.length ? ' disabled aria-disabled="true"' : '') + '>저장</button>',
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          /* 클럽 칸의 '지도에서 고르기' — 고른 체육관 이름을 칸에 채웁니다(저장은 저장 버튼) */
          if (ev.target.closest('[data-act="mp-club-map"]')) {
            ev.preventDefault();
            if (!BM.views || !BM.views.gyms) return;
            BM.views.gyms.open(ctx, {
              onPick: function (v) {
                if (!v) return;
                payload.club = v.name;
                var inp = wrap.querySelector('[data-mp-text="club"]');
                if (inp) inp.value = v.name;
                UI.toast(v.name + ' · 클럽 칸에 넣었어요');
              }
            });
            return;
          }
          var c = ev.target.closest('[data-mp]');
          if (c) {
            ev.preventDefault();
            var key = c.getAttribute('data-mp');
            payload[key] = c.getAttribute('data-v');
            var sib = c.parentNode.querySelectorAll('[data-mp="' + key + '"]');
            Array.prototype.forEach.call(sib, function (x) {
              var on = x === c;
              x.classList.toggle('is-on', on);
              x.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            return;
          }
          if (ev.target.closest('[data-act="save-mp"]')) {
            ev.preventDefault();
            Array.prototype.forEach.call(wrap.querySelectorAll('[data-mp-text]'), function (inp) {
              payload[inp.getAttribute('data-mp-text')] = inp.value.trim();
            });
            /* bm-v1.149.0 — 버튼이 잠겼어도 다른 경로로 저장하지 않게 한 번 더 확인 */
            if (cardIssues(payload).blocking.length) {
              var need = wrap.querySelector('[data-card-need]');
              if (need) { need.textContent = cardIssues(payload).hint; need.classList.add('is-warn'); }
              UI.toast(cardIssues(payload).hint, 'error');
              return;
            }
            ctx.actions.saveMatchProfile(payload);
            /* 성별·지역은 프로필에도 같이 남겨 MY 화면과 어긋나지 않게 합니다 */
            ctx.actions.saveProfile({
              gender: payload.gender, region: payload.region,
              level: payload.level, discipline: payload.discipline,
              bio: payload.bio, club: payload.club, style: payload.style
            });
            UI.closeSheet();
            UI.toast('매칭 카드를 저장했어요.');
          }
        });
        /* bm-v1.149.0 — 글자 수·경고·저장 버튼 잠금을 입력하는 즉시(부분 갱신) */
        function syncCard() {
          var cur = { club: payload.club, bio: payload.bio };
          Array.prototype.forEach.call(wrap.querySelectorAll('[data-mp-text]'), function (inp) {
            cur[inp.getAttribute('data-mp-text')] = inp.value;
          });
          var iss = cardIssues(cur);
          var need = wrap.querySelector('[data-card-need]');
          if (need) {
            need.textContent = iss.hint || ('클럽 ' + CLUB_MAX + '자 · 소개 ' + BIO_MAX + '자까지');
            need.classList.toggle('is-warn', iss.blocking.length > 0);
          }
          var save = wrap.querySelector('[data-act="save-mp"]');
          if (save) { save.disabled = iss.blocking.length > 0; save.setAttribute('aria-disabled', iss.blocking.length ? 'true' : 'false'); }
        }
        Array.prototype.forEach.call(wrap.querySelectorAll('[data-mp-text]'), function (inp) {
          inp.addEventListener('input', syncCard, { passive: true });
        });
      }
    });
  }

  view.openProfile = openProfile;
  view.openHeartSheet = openHeartSheet;
  view.profileBody = profileBody;   /* 테스트·점검용 (프로필 시트 본문) */
  /* v1.79 — 옹원 하트·친구 코드 초대 칩 (테스트·재사용) */
  view.playerCard = playerCard;
  view.cheerSend = cheerSend;
  view.inviteBar = inviteBar;
  /* v1.87 — 상대 라켓 구경 시트(응원 · 1:1 매칭) — 커뮤니티 카드에서도 같은 시트를 씁니다 */
  view.openRacketPeek = openRacketPeek;
  view._peekBody = peekBody;

  /* ---------- 다른 화면(체육관 지도)에서 매칭 흐름으로 이어지는 입구 (2026-11-23)
   *  · 매칭 탭의 프로필 시트·매칭 신청(편지지)·1:1 대화를 그대로 재사용합니다.
   *  · 지도에서 동네 동호인을 눌렀을 때 바로 이 함수들로 들어옵니다. */
  view.matchWith = function (ctx, userKey) {
    if (!ctx || !userKey) return null;
    var state = ctx.store && ctx.store.state;
    if (!state) return null;
    var p = profileOf(state, userKey) || personOf(state, userKey);
    if (!p) return null;
    openProfile(p, ctx);
    return p;
  };

  /* 내 매칭 카드(없으면 계정 프로필로 채운 값) — 편지지·궁합 계산이 같은 값을 쓰도록 열어 둡니다 */
  view.myProfile = myProfile;
  /* 이미 대화할 수 있는 사이(친구 · 매칭 성사 · 승인된 코치)인지 */
  view.canChatWith = function (ctx, userKey) {
    var state = ctx && ctx.store && ctx.store.state;
    if (!state || !userKey) return false;
    var me = meKey(state);
    if (!me) return false;
    return !!D.canChatWith(state.data.idx, me, userKey);
  };

  /* 대화방을 바로 연다 — 방 ID 계산은 매칭 화면과 같은 규칙(statusOf) */
  view.openChatWith = function (ctx, userKey) {
    var state = ctx && ctx.store && ctx.store.state;
    if (!state || !userKey) return { ok: false, reason: 'no_key' };
    var st = statusOf(state, personOf(state, userKey));
    if (!st.canChat || !st.roomId) return { ok: false, reason: 'no_chat' };
    var res = ctx.actions.openChat(st.roomId, userKey);
    if (res && res.ok) ctx.actions.markChatRead(st.roomId, userKey);
    return res || { ok: false, reason: 'no_chat' };
  };
  BM.views.matching = view;
})(typeof globalThis !== 'undefined' ? globalThis : this);
