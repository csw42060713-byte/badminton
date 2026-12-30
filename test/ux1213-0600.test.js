/* ============================================================
 * test/ux1213-0600.test.js — 12-13 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 1:1 매칭 — '전체 선수 보기' + 세부 필터(지역: 서울 등) 조합
 *      전체 선수 보기를 켠 채 지역: 서울을 누르면 전체 보기가 스스로 풀려,
 *      쉬고 있는 서울 선수(발놀림장인·콕콕이)가 '0명 찾음 · 지금은 다들 잠시 쉬는 중이에요'로
 *      가려지던 문제. → 조건을 골라도 전체 선수 보기는 그대로 유지됩니다.
 *   2) 매칭 필터 패널 — 버튼 하나를 눌러도 네 줄이 통째로 열리던 것을 그 조건 패널만 열리게,
 *      줄의 '전체'는 그 조건만 초기화(다른 조건·검색어 유지), 모두 풀기는 위 '전체' 버튼 하나로.
 *   3) 선수 프로필 모달 — 하트 안내·'주 체육관 · 지도'가 두 번씩 겹치던 중복 제거,
 *      목록의 '휴식 중'과 모달의 '오래전'이 서로 다르던 상태 표기를 한 곳(restBadge)으로 통일.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var U = BM.util, D = BM.domain;
  var M = BM.views.matching;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u1213_me';

  var PAYLOAD = {
    level: 'C조', discipline: '복식', club: '나래울',
    availability: '주말', experience: '2~5년', bio: '주말에 같이 쳐요', avatar: '🏸', gender: '남성'
  };

  function pRow(key, nick, agoMs) {
    return D.toRow({
      id: 'p_' + key, type: '프로필', createdAt: U.stamp(new Date(Date.now() - (agoMs || 5 * DAY))),
      userKey: key, nick: nick, level: 'C조', discipline: '복식', bio: '소개'
    });
  }
  function mpRow(key, nick, agoMs, region) {
    var payload = {};
    Object.keys(PAYLOAD).forEach(function (k) { payload[k] = PAYLOAD[k]; });
    payload.region = region;
    return D.toRow({
      id: 'mp_' + key, type: '매칭프로필', createdAt: U.stamp(new Date(Date.now() - agoMs)),
      userKey: key, nick: nick, payload: payload
    });
  }

  /* 점검에서 본 그대로 — 활동 중 2명(경기·서울) + 쉬고 있는 3명(서울 2명 포함) */
  var ACTIVE = [
    { key: 'u1213_suttle', nick: '셔틀버스', ago: 2 * DAY, region: '경기' },
    { key: 'u1213_net', nick: '네트앞여우', ago: 1 * DAY, region: '서울' }
  ];
  var RESTING = [
    { key: 'u1213_chi', nick: '콕집사', ago: 20 * DAY, region: '경기' },
    { key: 'u1213_foot', nick: '발놀림장인', ago: 30 * DAY, region: '서울' },
    { key: 'u1213_koala', nick: '콕콕이', ago: 45 * DAY, region: '서울' }
  ];
  /* 이번 점검의 주인공 — 서울에 있는데 쉬고 있어 가려지던 두 사람 */
  var REST_SEOUL = ['발놀림장인', '콕콕이'];

  function baseRows() {
    var rows = [pRow(ME, '나래', 0), mpRow(ME, '나래', 0, '경기')];
    ACTIVE.concat(RESTING).forEach(function (p) {
      rows.push(pRow(p.key, p.nick, p.ago));
      rows.push(mpRow(p.key, p.nick, p.ago, p.region));
    });
    return rows;
  }

  function stateOf(uiPatch) {
    var rows = baseRows();
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', club: '나래울', region: '경기', theme: { avatar: '🏸' } },
      data: BM.store.derive(rows, ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: {
        tab: 'matching',
        matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: true, matchSort: 'score', matchTab: 'find', matchFilterOpen: '', matchShowRest: false
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) {
      if (k === 'matchFilter') {
        Object.keys(uiPatch[k]).forEach(function (f) { st.ui.matchFilter[f] = uiPatch[k][f]; });
      } else st.ui[k] = uiPatch[k];
    });
    return st;
  }

  function profileOf(state, key) {
    return state.data.matchProfiles.filter(function (p) { return p.userKey === key; })[0];
  }
  function nicks(state) {
    return M.visiblePlayers(state).map(function (p) { return p.nick; });
  }

  /* =========================================================
   * 1. 전체 선수 보기 + 세부 필터 조합
   * ========================================================= */

  test('ux1213-0600 전체+필터: 전체 선수 보기를 켠 채 지역을 골라도 쉬는 서울 선수가 남는다', function () {
    var st = stateOf({ matchShowRest: true, matchFilter: { region: '서울' } });
    var list = nicks(st);
    REST_SEOUL.forEach(function (n) { ok(list.indexOf(n) >= 0, n + ' 표시'); });
    eq(list.length, 3, '서울 3명(활동 1 + 휴식 2)');
    eq(list.indexOf('셔틀버스'), -1, '경기 선수는 제외');

    var html = M.resultsHtml(st);
    includes(html, '<b>3</b>명 찾음', '인원 안내');
    includes(html, '휴식 중', '쉬는 선수 배지');
    excludes(html, '지금은 다들 잠시 쉬는 중이에요', '빈 안내로 가려지지 않음');
    includes(html, 'data-rest-note', '전체 보기 안내도 그대로');
  });

  test('ux1213-0600 전체+필터: 전체 선수 보기가 꺼져 있으면 예전처럼 쉬는 선수는 빠진다', function () {
    var st = stateOf({ matchShowRest: false, matchFilter: { region: '서울' } });
    var list = nicks(st);
    eq(list.length, 1, '활동 중인 서울 선수만');
    eq(list[0], '네트앞여우', '네트앞여우만');
  });

  test('ux1213-0600 전체+필터: 두 조건(지역+급수)을 겹쳐 골라도 전체 보기가 유지된다', function () {
    var st = stateOf({ matchShowRest: true, matchFilter: { region: '서울', level: 'C조' } });
    REST_SEOUL.forEach(function (n) { ok(nicks(st).indexOf(n) >= 0, n + ' 표시'); });
    var html = M.resultsHtml(st);
    includes(html, '<span class="muted">· 조건 2개</span>', '조건 2개 안내');
  });

  test('ux1213-0600 전체+필터: 화면 서명이 달라져 목록이 다시 그려진다', function () {
    var showAll = stateOf({ matchShowRest: true });
    var showAllSeoul = stateOf({ matchShowRest: true, matchFilter: { region: '서울' } });
    ok(M.resultsSig(showAll) !== M.resultsSig(showAllSeoul), '지역을 골라도 서명이 달라짐');
    includes(M.render(showAllSeoul), 'data-player="u1213_foot"', '그린 화면에 발놀림장인');
    includes(M.render(showAllSeoul), 'data-player="u1213_koala"', '그린 화면에 콕콕이');
  });

  test('ux1213-0600 전체+필터: 저장소 — 조건을 골라도 전체 선수 보기는 그대로', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
      'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      var ui = function () { return store.state.ui; };
      store.actions.resetMatchFilter();
      eq(ui().matchShowRest, true, '전체 = 쉬는 선수까지');
      store.actions.setFilter({ region: '서울' });
      eq(ui().matchShowRest, true, '지역을 골라도 전체 보기 유지');
      eq(ui().matchFilter.region, '서울', '고른 지역은 그대로');
      store.actions.setFilter({ level: 'C조' });
      eq(ui().matchShowRest, true, '급수까지 겹쳐 골라도 유지');
      store.actions.setMatchQuery('나래');
      eq(ui().matchShowRest, true, '검색도 전체 보기를 풀지 않음');
    });
  });

  /* =========================================================
   * 2. 필터 패널 — 해당 조건만 열리고, 줄의 전체는 그 조건만
   * ========================================================= */

  test('ux1213-0600 필터: 버튼 하나를 누르면 그 조건 패널만 열린다', function () {
    var html = M.render(stateOf({ matchFilterOpen: 'region' }));
    eq(countOf(html, 'fpanel is-open'), 1, '열린 패널은 하나');
    includes(html, 'class="fpanel is-open" data-panel="region"', '지역 패널이 열림');
    ['level', 'discipline', 'gender'].forEach(function (k) {
      includes(html, 'class="fpanel" data-panel="' + k + '"', k + ' 패널은 접힘');
    });
    includes(html, 'filter-line is-active', '열린 줄만 강조');
    eq(countOf(html, 'filter-line is-active'), 1, '강조된 줄도 하나');
  });

  test('ux1213-0600 필터: 접혀 있으면 네 패널 모두 닫혀 있다', function () {
    var html = M.render(stateOf({ matchFilterOpen: '' }));
    eq(countOf(html, 'fpanel is-open'), 0, '열린 패널 없음');
    includes(html, 'data-panel="level"', '급수 패널');
    includes(html, 'data-panel="gender"', '성별 패널');
  });

  test('ux1213-0600 필터: 안내가 \'이 조건만\'과\'모두\'를 나눠 말한다', function () {
    var html = M.render(stateOf({ matchFilterOpen: 'level', matchStarted: true }));
    includes(html, '‘전체’는 <b>급수</b> 조건만 풀어요', '줄의 전체는 그 조건만');
    includes(html, '모두 풀려면 위쪽 <b>전체</b> 버튼', '모두 풀기는 위 버튼');
    includes(html, 'data-filter-reset="level"', '줄 전체 칩에 표시');
    includes(html, 'aria-label="급수 조건만 풀기 (다른 조건은 그대로)"', '읽어 주는 이름도 구분');
  });

  test('ux1213-0600 필터: 줄의 전체는 그 조건만 풀고 검색어·다른 조건은 남긴다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
      'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      store.actions.setFilter({ level: 'C조' });
      store.actions.setFilter({ region: '서울' });
      store.actions.setMatchQuery('나래');
      store.actions.clearMatchFilterKey('region');
      var f = store.state.ui.matchFilter;
      eq(f.region, '', '지역만 풀림');
      eq(f.level, 'C조', '급수는 그대로');
      eq(f.query, '나래', '검색어도 그대로');
      eq(store.state.ui.matchStarted, true, '목록은 계속 보여 줌');
      /* 위 '전체'는 모두 풀기 — 그 동작은 그대로 */
      store.actions.resetMatchFilter();
      eq(store.state.ui.matchFilter.level, '', '모두 풀기: 급수');
      eq(store.state.ui.matchFilter.query, '', '모두 풀기: 검색어');
    });
  });

  test('ux1213-0600 필터: 위 전체 버튼은 \'모두 풀기\'로 읽힌다', function () {
    var html = M.render(stateOf({ matchStarted: true, matchFilter: { level: 'C조' } }));
    includes(html, 'aria-label="모든 조건을 풀고 전체 선수 보기"', '위 전체 버튼 이름');
    includes(html, '모든 조건 풀기', '요약 줄의 모두 풀기');
    eq(countOf(html, 'data-act="show-all"'), 2, '위 전체 + 요약 줄');
  });

  /* =========================================================
   * 3. 선수 프로필 모달 — 중복 제거 & 상태 배지 통일
   * ========================================================= */

  test('ux1213-0600 프로필: 하트 안내가 모달 안에서 한 번만 나온다', function () {
    var st = stateOf({ matchShowRest: true });
    var p = profileOf(st, 'u1213_chi');
    var body = M.profileBody(st, p);
    eq(countOf(body, '수락 시'), 1, '수락 시 차감 안내 한 번');
    includes(body, '수락 시 하트 2개 차감', '상단 안내는 남아 있음');
    includes(body, '보유 <b class="up">', '보유 하트도 상단에서 확인');
    excludes(body, '보유 하트 <b', '아래 칸의 중복 줄 없음');
  });

  test('ux1213-0600 프로필: 주 체육관 지도 버튼이 한 번만 나온다', function () {
    var st = stateOf({ matchShowRest: true });
    var p = profileOf(st, 'u1213_chi');
    var body = M.profileBody(st, p);
    eq(countOf(body, 'data-gym-open'), 1, '지도 버튼 하나');
    includes(body, '<dt>주 체육관</dt>', '주 체육관 줄');
    includes(body, 'data-gym-open="naraeul"', '나래울 지도');
    /* 머리말에는 지역만 — 체육관 이름은 주 체육관 줄에서 지도와 함께 한 번 */
    includes(body, '<p class="pp__meta">경기</p>', '머리말은 지역만');
    eq(countOf(body, '<span>나래울</span>'), 1, '체육관 이름도 한 번');
  });

  test('ux1213-0600 프로필: 목록이 휴식 중이면 모달도 휴식 중', function () {
    var st = stateOf({ matchShowRest: true });
    var p = profileOf(st, 'u1213_chi');
    var card = M.playerCard(p, st);
    var body = M.profileBody(st, p);
    includes(card, '>휴식 중</span>', '카드: 휴식 중');
    includes(body, '>휴식 중</span>', '모달: 휴식 중');
    includes(body, 'pill--rest', '모달 배지 클래스도 같음');
    excludes(body, '>오래전</span>', "모달에 '오래전'이 따로 나오지 않음");
    excludes(body, 'presence--old', '활동 표시가 배지와 겹치지 않음');
  });

  test('ux1213-0600 프로필: 목록이 휴식 중이면 기본 추천에서도 모달도 휴식 중 (2026-12-23 저녁 통일)', function () {
    var st = stateOf({ matchShowRest: false });
    var p = profileOf(st, 'u1213_chi');
    var card = M.playerCard(p, st);
    var body = M.profileBody(st, p);
    includes(card, '>휴식 중</span>', '카드: 휴식 중');
    includes(body, '>휴식 중</span>', '모달: 휴식 중');
    includes(card, 'pill--rest', '카드 배지 클래스도 같음');
    includes(body, 'pill--rest', '모달 배지 클래스도 같음');
    excludes(body, '>오래전</span>', '배지에 오래전이 남지 않는다');
  });

  test('ux1213-0600 프로필: 활동 중인 선수의 활동 표시는 그대로', function () {
    var st = stateOf({ matchShowRest: true });
    var p = profileOf(st, 'u1213_net');
    var body = M.profileBody(st, p);
    includes(body, 'presence--profile', '활동 표시 유지');
    excludes(body, 'pill--rest', '쉬는 선수가 아니면 배지 없음');
  });

  test('ux1213-0600 프로필: 목록 카드에는 하트 안내를 되풀이하지 않고 요청 버튼만 둔다 (2026-12-29 저녁 점검 ②)', function () {
    var st = stateOf({ matchShowRest: true });
    var card = M.playerCard(profileOf(st, 'u1213_chi'), st);
    excludes(card, 'pcard__cost', '카드마다 하트 문구 반복 없음');
    excludes(card, '수락 시 하트', '카드에 비용 문구 없음');
    includes(card, '프로필 보고 요청하기', '요청 버튼 그대로');
    includes(M.render(st), '수락하면 <b>보낸 분</b> 하트 2개 차감', '상단 내 카드에는 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
