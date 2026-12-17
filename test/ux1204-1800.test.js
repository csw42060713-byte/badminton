/* ============================================================
 * test/ux1204-1800.test.js — 12-04 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 1:1 매칭 → 전체 선수 보기
 *      "‘전체 선수 보기’를 누르면 모든 선수를 볼 수 있어요"라고 해 놓고, 눌러도
 *      14일 넘게 쉬고 있는 선수는 감춰진 채라 추천과 똑같은 2명만 보이던 문제.
 *      → '전체'를 고른 동안에는 쉬는 선수까지 함께 보이고 이름 옆에 '휴식 중' 표시.
 *        (조건을 새로 고르면 다시 활동한 사람만 — 기존 규칙 그대로)
 *   2) 1:1 매칭(궁합순·최근순) · 커뮤니티(최신·인기) 정렬 버튼
 *      지금 어떤 기준으로 정렬 중인지 눌림으로 보이지 않고 aria 상태도 없던 문제.
 *      → 고른 쪽만 is-on + aria-pressed="true", 포인트색으로 채움.
 *   3) 코트 점수판 → 파트너 이름 고르기
 *      적는 칸만 있고 '적용' 버튼이 없어 Enter를 쳐야 하는지 그냥 닫아도 되는지
 *      망설여지던 문제. → 칸 옆 '적용' 버튼, 기존 Enter도 같은 일을 하게.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var U = BM.util, D = BM.domain;
  var M = BM.views.matching, C = BM.views.community, LOG = BM.views.log;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1800_me';

  /* ---------- 화면 상태 만들기 ---------- */
  var PAYLOAD = {
    region: '경기', level: 'C조', discipline: '복식', club: '나래울',
    availability: '주말', experience: '2~5년', bio: '주말에 같이 쳐요', avatar: '🏸', gender: '남성'
  };

  function pRow(key, nick, agoMs) {
    return D.toRow({
      id: 'p_' + key, type: '프로필', createdAt: U.stamp(new Date(Date.now() - (agoMs || 40 * DAY))),
      userKey: key, nick: nick, level: 'C조', discipline: '복식', bio: '소개'
    });
  }
  function mpRow(key, nick, agoMs, patch) {
    var payload = {};
    Object.keys(PAYLOAD).forEach(function (k) { payload[k] = PAYLOAD[k]; });
    Object.keys(patch || {}).forEach(function (k) { payload[k] = patch[k]; });
    return D.toRow({
      id: 'mp_' + key, type: '매칭프로필', createdAt: U.stamp(new Date(Date.now() - agoMs)),
      userKey: key, nick: nick, payload: payload
    });
  }

  /* 점검에서 본 그대로 — 활동 중 2명 + 쉬고 있는 5명 (추천과 '전체'가 같아 보이던 상황) */
  var ACTIVE = [
    { key: 'u1800_suttle', nick: '셔틀버스', ago: 2 * DAY },
    { key: 'u1800_net', nick: '네트앞여우', ago: 6 * DAY }
  ];
  var RESTING = [
    { key: 'u1800_chi', nick: '콕집사', ago: 20 * DAY },
    { key: 'u1800_foot', nick: '발놀림장인', ago: 30 * DAY },
    { key: 'u1800_bear', nick: '스매시곰', ago: 45 * DAY },
    { key: 'u1800_drive', nick: '드라이브요정', ago: 60 * DAY },
    { key: 'u1800_koala', nick: '콕콕이', ago: 90 * DAY }
  ];

  function baseRows() {
    var rows = [pRow(ME, '나래', 0), mpRow(ME, '나래', 0)];
    ACTIVE.concat(RESTING).forEach(function (p) {
      rows.push(pRow(p.key, p.nick, p.ago));
      rows.push(mpRow(p.key, p.nick, p.ago));
    });
    return rows;
  }

  function stateOf(rows, uiPatch) {
    rows = rows || baseRows();
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', club: '나래울', theme: { theme: 'th_night', avatar: '🏸' } },
      data: BM.store.derive(rows, ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: {
        tab: 'matching', matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: true, matchSort: 'score', matchTab: 'find', matchFilterOpen: ''
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function nicks(state) {
    return M.visiblePlayers(state).map(function (p) { return p.nick; });
  }

  /* ---------- 커뮤니티 화면 ---------- */
  function communityState() {
    var rows = [];
    return {
      ready: true, mode: 'local', rows: rows,
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: BM.store.derive(rows, BM.seed.ME),
      ui: {
        tab: 'community', composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: {}
      },
      drafts: { log: { date: '' } }, stats: {}
    };
  }

  /* =========================================================
   * 1. '전체 선수 보기' — 쉬고 있는 선수까지
   * ========================================================= */

  test('ux1204-1800 전체: 기본 목록은 예전처럼 활동한 선수만 보인다', function () {
    var st = stateOf();
    var list = nicks(st);
    eq(list.length, ACTIVE.length, '활동한 2명만');
    ACTIVE.forEach(function (p) { ok(list.indexOf(p.nick) >= 0, p.nick + ' 보임'); });
    RESTING.forEach(function (p) { eq(list.indexOf(p.nick), -1, p.nick + ' 숨김'); });

    var html = M.resultsHtml(st);
    includes(html, '쉬고 있는 5명은 잠시 감춰 뒀어요', '숨긴 인원 안내');
    excludes(html, 'pill--rest', '휴식 중 배지는 전체 보기에서만');
  });

  test('ux1204-1800 전체: 전체 선수 보기에서는 쉬는 선수 5명까지 모두 보인다', function () {
    var st = stateOf(null, { matchShowRest: true });
    var list = nicks(st);
    eq(list.length, ACTIVE.length + RESTING.length, '7명 전부');
    ACTIVE.concat(RESTING).forEach(function (p) {
      ok(list.indexOf(p.nick) >= 0, p.nick + ' 보임');
    });

    var html = M.resultsHtml(st);
    includes(html, '<b>7</b>명 찾음', '머리말 인원도 7명');
    ACTIVE.forEach(function (p) { includes(html, 'data-player="' + p.key + '"', p.nick + ' 카드'); });
    RESTING.forEach(function (p) { includes(html, 'data-player="' + p.key + '"', p.nick + ' 카드'); });
  });

  test('ux1204-1800 전체: 쉬는 선수 카드에만 \'휴식 중\' 배지가 붙는다', function () {
    var st = stateOf(null, { matchShowRest: true });
    var html = M.resultsHtml(st);
    eq(countOf(html, 'pill--rest'), RESTING.length, '쉬는 5명에게만 배지');
    eq(countOf(html, 'pcard--rest'), RESTING.length, '카드에도 상태 클래스');
    includes(html, '>휴식 중</span>', '배지 글자');
    eq(countOf(html, '>오래전</span>'), 0, "함께 볼 때는 '오래전' 대신 '휴식 중'");
  });

  test('ux1204-1800 전체: 안내가 \'감춰 뒀어요\'에서 \'함께 보여요 + 휴식 중\'으로 바뀐다', function () {
    var html = M.resultsHtml(stateOf(null, { matchShowRest: true }));
    excludes(html, '잠시 감춰 뒀어요', '더는 감췄다고 하지 않음');
    includes(html, 'data-rest-note', '전체 보기 전용 안내');
    includes(html, '전체 선수를 보여 드려요', '보여 주는 중');
    includes(html, '오래 쉬고 있는 <b>5명</b>', '쉬는 인원');
    includes(html, '<b>휴식 중</b> 표시가 붙어요', '배지 설명');
  });

  test('ux1204-1800 전체: 결과 영역 서명이 달라져 화면이 다시 그려진다', function () {
    var off = stateOf(), on = stateOf(null, { matchShowRest: true });
    ok(M.resultsSig(off) !== M.resultsSig(on), 'sig가 달라야 부분 갱신이 됩니다');
    includes(M.render(on), 'data-region="results"', '결과 영역');
    includes(M.render(on), 'data-player="u1800_chi"', '다시 그린 화면에도 쉬는 선수');
  });

  test('ux1204-1800 전체: 추천 화면 안내도 \'쉬고 있는 선수까지\'라고 알려 준다', function () {
    var st = stateOf(null, { matchStarted: false });
    var html = M.render(st);
    includes(html, '쉬고 있는 선수까지 모두 볼 수 있어요', '안내 문구');
    includes(html, 'data-act="show-all"', '전체 선수 보기 버튼');
    includes(html, 'aria-pressed="false"', '아직 누르지 않은 상태');
  });

  test('ux1204-1800 전체: 저장소 — \'전체\'는 켜고, 조건을 골라도 전체 보기는 유지된다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
      'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      var ui = function () { return store.state.ui; };
      eq(ui().matchShowRest, false, '처음엔 감춤(기본)');
      store.actions.resetMatchFilter();
      eq(ui().matchShowRest, true, '전체 = 쉬는 선수까지');
      eq(ui().matchStarted, true, '목록을 보여 주는 상태');
      /* 2026-12-13 06:00 — 점검 지적: 지역: 서울을 누르면 전체 보기가 풀려 쉬는 서울 선수가 사라졌습니다.
       *  이제 조건을 골라도 '전체 선수 보기'는 그대로 — 조건과 겹쳐 고를 수 있습니다. */
      store.actions.setFilter({ level: 'C조' });
      eq(ui().matchShowRest, true, '조건을 골라도 전체 선수 보기 유지');
      eq(ui().matchFilter.level, 'C조', '고른 조건은 그대로');
      store.actions.setMatchQuery('가');
      eq(ui().matchShowRest, true, '검색도 전체 선수 보기를 풀지 않음');
      store.actions.setMatchSort('recent');
      eq(ui().matchShowRest, true, '정렬만 바꾸면 전체 보기 유지');
      store.actions.clearMatchFilter();
      eq(ui().matchShowRest, false, '조건 초기화도 기본으로');
    });
  });

  test('ux1204-1800 전체: 쉬는 선수 카드도 프로필·요청 동작은 그대로다', function () {
    var html = M.resultsHtml(stateOf(null, { matchShowRest: true }));
    includes(html, 'data-open-profile="u1800_chi"', '프로필 열기');
    includes(html, '프로필 보고 요청하기', '요청 버튼');
  });

  /* =========================================================
   * 2. 정렬 버튼 — 지금 고른 기준 표시
   * ========================================================= */

  test('ux1204-1800 정렬: 1:1 매칭은 고른 기준만 눌림 + aria-pressed=true', function () {
    var score = M.resultsHtml(stateOf());
    eq(countOf(score, 'sortseg__b is-on'), 1, '눌린 버튼은 하나');
    includes(score, 'class="sortseg__b is-on" data-sort="score" aria-pressed="true"', '궁합순이 선택');
    includes(score, 'class="sortseg__b" data-sort="recent" aria-pressed="false"', '최근순은 아님');
    includes(score, 'role="group" aria-label="정렬 기준"', '묶음 이름');

    var recent = M.resultsHtml(stateOf(null, { matchSort: 'recent' }));
    eq(countOf(recent, 'sortseg__b is-on'), 1, '눌린 버튼은 하나');
    includes(recent, 'class="sortseg__b is-on" data-sort="recent" aria-pressed="true"', '최근순이 선택');
    includes(recent, 'class="sortseg__b" data-sort="score" aria-pressed="false"', '궁합순은 아님');
  });

  test('ux1204-1800 정렬: 추천 화면에도 같은 상태 표시가 있다', function () {
    var html = M.render(stateOf(null, { matchStarted: false, matchSort: 'recent' }));
    includes(html, 'aria-label="정렬 기준"', '정렬 묶음');
    includes(html, 'class="sortseg__b is-on" data-sort="recent" aria-pressed="true"', '최근순 선택');
    eq(countOf(html, 'sortseg__b is-on'), 1, '눌린 버튼은 하나');
  });

  test('ux1204-1800 정렬: 커뮤니티 최신·인기 버튼도 상태를 정확히 알린다', function () {
    var html = C.render(communityState());
    includes(html, 'seg seg--wide seg--sort', '정렬 줄 구분 클래스');
    includes(html, 'role="group" aria-label="정렬 기준"', '묶음 이름');
    includes(html, 'class="seg__btn is-on" data-sortval="new" aria-pressed="true"', '최신이 선택');
    includes(html, 'class="seg__btn" data-sortval="hot" aria-pressed="false"', '인기는 아님');
    eq(countOf(html, 'seg__btn is-on'), 1, '눌린 버튼은 하나');
  });

  test('ux1204-1800 정렬: 커뮤니티 버튼을 누르면 그 기준으로 다시 그린다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var src = readRoot('js/views/community.js');
    var at = src.indexOf("closest('[data-sortval]')");
    ok(at > 0, '정렬 클릭 처리');
    var block = src.slice(at, at + 320);
    includes(block, 'sortMode = sortBtn.getAttribute(', '고른 기준을 기억');
    includes(block, 'ctx.refresh()', '그 자리에서 다시 그림');
    /* 두 버튼 모두 aria-pressed 를 상태에 맞춰 냅니다 */
    eq(countOf(src, "data-sortval=\"new\"' +"), 1, '최신 버튼');
    includes(src, "aria-pressed=\"' + (sortMode === 'hot' ? 'true' : 'false')", '인기 버튼 상태');
  });

  test('ux1204-1800 정렬: CSS가 선택 상태를 포인트색으로 채운다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var css = readRoot('styles.css');
    includes(css, '.sortseg__b[aria-pressed="true"]', '1:1 매칭 정렬 선택');
    includes(css, '.seg--sort .seg__btn[aria-pressed="true"]', '커뮤니티 정렬 선택');
    ok(css.lastIndexOf('.sortseg__b[aria-pressed="true"]') > css.indexOf('.sortseg__b.is-on {'),
      '예전 흰색 표시보다 뒤에서 덮어씁니다');
    /* 고른 쪽은 포인트색 배경 + 그 위에 읽히는 글자색 */
    var block = css.slice(css.lastIndexOf('.sortseg__b[aria-pressed="true"]'));
    includes(block.slice(0, 400), 'background: var(--accent)', '포인트색 배경');
    includes(block.slice(0, 400), 'color: var(--accent-ink)', '배경 위 글자색');
  });

  /* =========================================================
   * 3. 점수판 — 파트너 이름 '적용' 버튼
   * ========================================================= */

  function sbHtml(opts) {
    return LOG.scoreboardHtml({ type: opts && opts.type || '복식', mode: 21 }, {
      picker: opts && opts.picker || 'partner',
      cands: (opts && opts.cands) || {}
    });
  }

  test('ux1204-1800 점수판: 파트너 이름 칸 옆에 \'적용\' 버튼이 있다', function () {
    var html = sbHtml({ picker: 'partner' });
    includes(html, '<div class="sb__name-row"><input', '이름 칸과 버튼이 한 줄');
    includes(html, 'data-sb-name-input="partner"', '파트너 이름 입력칸');
    includes(html, 'data-sb-name-apply="partner"', '적용 버튼');
    includes(html, '>적용</button>', '버튼 글자');
    includes(html, 'aria-label="파트너 이름 적용"', '무엇을 적용하는지');
    ok(html.indexOf('data-sb-name-input="partner"') < html.indexOf('data-sb-name-apply="partner"'),
      '칸 다음에 버튼');
  });

  test('ux1204-1800 점수판: 상대(단식)와 상대 팀(복식 두 명) 칸에도 \'적용\'이 붙는다', function () {
    var solo = sbHtml({ type: '단식', picker: 'rival' });
    includes(solo, 'data-sb-name-apply="rival"', '단식 상대 적용');
    includes(solo, 'aria-label="상대 이름 적용"', '단식 이름표');
    excludes(solo, 'data-sb-name-apply="rival2"', '단식에는 상대 2 없음');

    var duo = sbHtml({ type: '복식', picker: 'rival' });
    includes(duo, 'data-sb-name-apply="rival"', '상대 1 적용');
    includes(duo, 'data-sb-name-apply="rival2"', '상대 2 적용');
    includes(duo, 'aria-label="상대 2 이름 적용"', '상대 2 이름표');
  });

  test('ux1204-1800 점수판: \'적용\'은 적힌 이름을 확정하고 칸을 닫는다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var src = readRoot('js/views/log.js');
    var at = src.indexOf("closest('[data-sb-name-apply]')");
    ok(at > 0, '적용 클릭 처리');
    var block = src.slice(at, at + 900);
    includes(block, 'node.querySelector', '화면의 입력칸에서 읽음');
    includes(block, 'SB.setName', '이름 확정');
    includes(block, "sbPicker = ''", '고르기 칸을 닫음');
    includes(block, 'repaint()', '바로 다시 그림');
    includes(block, 'UI.toast', '적용했는지 알려 줌');
  });

  test('ux1204-1800 점수판: Enter도 \'적용\'과 같은 일을 한다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var src = readRoot('js/views/log.js');
    var at = src.indexOf("node.addEventListener('keydown'");
    ok(at > 0, '키보드 처리');
    var block = src.slice(at, at + 700);
    includes(block, "ev.key !== 'Enter'", 'Enter만');
    includes(block, 'data-sb-name-input', '이름 칸에서');
    includes(block, 'SB.setName', '이름 확정');
    includes(block, "sbPicker = ''", '칸을 닫음');
    includes(block, 'ev.preventDefault()', '기본 동작 막음');
  });

  test('ux1204-1800 점수판: 이름은 지금처럼 다듬어 저장된다', function () {
    var SB = BM.scoreboard;
    eq(SB.setName(SB.create(), 'partner', '  민수  ').partner, '민수', '앞뒤 공백 제거');
    eq(SB.setName(SB.create(), 'rival', '지호   민수').rival, '지호 민수', '중복 공백 한 칸');
    var long = '가나다라마바사아자차카타파하가나다라마바사아자';
    eq(SB.setName(SB.create(), 'partner', long).partner.length, SB.NAME_MAX, '20자 상한');
    eq(SB.setName(SB.create(), 'partner', '').partner, '', '비우면 빈 이름');
  });

  test('ux1204-1800 점수판: \'적용\' 버튼 CSS — 이름 칸과 한 줄, 가로에서도 한 줄', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var css = readRoot('styles.css');
    includes(css, '.sb__name-row { display: flex;', '한 줄 배치');
    includes(css, '.sb__name-go {', '적용 버튼');
    includes(css, '.sbfull.is-land .sb__name-row { grid-area: input; }', '가로 점수판 줄 맞춤');
  });

  /* =========================================================
   * 4. 버전 — 정식 반영(bm-v1.162.0)으로 올림
   * ========================================================= */

  test('ux1204-1800 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.198.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.198.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.198.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.198.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261217-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.198.0', 'TWA 이름');
    eq(twa.appVersion, '1.198.0', 'TWA appVersion');
    eq(twa.appVersionCode, 194, 'TWA 코드(직전 138 + 1)');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1204-1800.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
