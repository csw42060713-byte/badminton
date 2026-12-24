/* ============================================================
 * test/v1129.test.js — 2026-12-02 12:00 사용성 점검 3건 (로컬 미리보기)
 *
 *  ① 체육관 지도 — '운동 중'을 켜면 헤더 배지도 '운동 중' · 운동 가능 시간대는 하나만 선택
 *  ② 1:1 매칭 — 목록 카드와 프로필 모달의 라켓 표시가 같은 말 · '궁합 85 · 같은 급수' 구분자
 *  ③ 1:1 매칭 — 14일 활동 기준 안내와 카드가 어긋나지 않게 · 체육관 목록은 내 집에서 가까운 순
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = BM.seed.ME;          /* 픽스처의 내 계정 — 궁합·동네가 실제로 계산되게 */
  var CUSTOM_KEY = 'u_1202b_custom';
  var QUIET_KEY = 'u_1202b_quiet';

  /* 이번 버전에서 확인하는 '실제로 꾸민' 라켓 — 셀레스티얼 크라운 조합 */
  var RACKET = {
    body: 'power77',
    frame: 'celestia', string: 'starlight', grip: 'royalaurora',
    stencil: 'starcrown', charm: 'comet', effect: 'celestial',
    unlocked: ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'stencil:starcrown', 'charm:comet', 'effect:celestial'],
    found: []
  };

  function stamp(offset) {
    var d = U.addDays(new Date(), offset);
    return U.ymd(d) + ' 20:00:00';
  }

  function stateWith(extra) {
    var rows = BM.fixtures.demo();
    (extra || []).forEach(function (r) { rows.push(D.toRow(r)); });
    var data = BM.store.derive(rows, ME);
    return {
      ready: true, mode: 'local', me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울' },
      rows: rows, data: data,
      drafts: {}, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 },
      prefs: {},
      ui: {
        tab: 'matching', matchTab: 'find', matchFilterOpen: '',
        matchFilter: { level: '전체', gender: '전체', region: '전체', discipline: '전체', query: '' },
        chatRoom: null, chatOther: '', chatOpen: false, chatDraft: ''
      }
    };
  }

  function extraRows() {
    return [
      { id: 'p_custom_1202', type: '프로필', createdAt: stamp(-2), nick: '라켓장인', level: 'C조', discipline: '복식',
        userKey: CUSTOM_KEY, bio: '라켓 자랑합니다.',
        theme: { avatar: '🐧', avatarFrame: 'basic', avatarBg: 'plain', avatarBadge: '', gear: { custom: RACKET } } },
      { id: 'm_custom_1202', type: '매칭프로필', createdAt: stamp(-2), userKey: CUSTOM_KEY, nick: '라켓장인',
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
          experience: '2~5년', bio: '라켓 자랑합니다.', avatar: '🐧', gender: '남성', lastActiveAt: stamp(-1) } },
      /* 기본 라켓 — 아무것도 꾸미지 않은 사람 */
      { id: 'p_plain_1202', type: '프로필', createdAt: stamp(-2), nick: '기본라켓', level: 'C조', discipline: '복식',
        userKey: 'u_1202b_plain', bio: '기본 라켓으로 칩니다.', theme: { avatar: '🦊' } },
      { id: 'm_plain_1202', type: '매칭프로필', createdAt: stamp(-2), userKey: 'u_1202b_plain', nick: '기본라켓',
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
          experience: '2~5년', bio: '기본 라켓으로 칩니다.', avatar: '🦊', gender: '여성', lastActiveAt: stamp(-1) } },
      /* 15일 넘게 조용하지만 친구라 목록에 남는 사람 */
      { id: 'p_quiet_1202', type: '프로필', createdAt: stamp(-40), nick: '오래된친구', level: 'C조', discipline: '복식',
        userKey: QUIET_KEY, bio: '한동안 쉬었어요.', theme: { avatar: '🦉' } },
      { id: 'm_quiet_1202', type: '매칭프로필', createdAt: stamp(-40), userKey: QUIET_KEY, nick: '오래된친구',
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
          experience: '5년 이상', bio: '한동안 쉬었어요.', avatar: '🦉', gender: '여성', lastActiveAt: stamp(-20) } },
      { id: 'f_quiet_1202', type: '친구수락', createdAt: stamp(-45), userKey: ME, target: QUIET_KEY, nick: '오래된친구' }
    ];
  }

  function profileOf(state, key) {
    return (state.data.matchProfiles || []).filter(function (p) { return p.userKey === key; })[0] || null;
  }

  /* ============================================================
   * ① 체육관 지도 — 시간대 하나만 · 헤더 배지 '운동 중'
   * ============================================================ */
  test('v1.129 지도: 운동 가능 시간대는 한 번에 하나만 선택된다', function () {
    var N = BM.nearby;
    N.saveMyStatus('t1202', { working: false, freeNow: true, days: [1, 2, 3, 4, 5, 6, 7], from: '19:00', to: '22:00' });
    var st = N.myStatus('t1202');
    var r = N.rangeOf(st);
    eq(r && r.id, 'day-19-22', '기본은 매일');

    var html = BM.views.gyms.render({ scope: 't1202' });
    var pressed = html.match(/data-mystat-range="[^"]+" aria-pressed="true"/g) || [];
    eq(pressed.length, 1, '눌린 시간대 칩은 1개');
    includes(pressed[0], 'day-19-22', '눌린 칩은 매일 19–22시');

    /* 같은 시각(19–22시)이지만 요일이 다른 '평일'로 바꾸면 매일은 풀려야 한다 */
    N.saveMyStatus('t1202', { rangeId: 'weekday-19-22', days: [1, 2, 3, 4, 5], from: '19:00', to: '22:00' });
    var html2 = BM.views.gyms.render({ scope: 't1202' });
    var pressed2 = html2.match(/data-mystat-range="[^"]+" aria-pressed="true"/g) || [];
    eq(pressed2.length, 1, '평일로 바꿔도 1개');
    includes(pressed2[0], 'weekday-19-22', '눌린 칩은 평일 19–22시');
    eq(N.rangeOf(N.myStatus('t1202')).id, 'weekday-19-22', 'rangeOf 도 평일');
    N.saveMyStatus('t1202', { rangeId: 'day-19-22', days: [1, 2, 3, 4, 5, 6, 7], from: '19:00', to: '22:00' });
  });

  test('v1.129 지도: 요일·시각이 바뀌면 예전 rangeId 가 남지 않는다', function () {
    var N = BM.nearby;
    N.saveMyStatus('t1202b', { rangeId: 'day-19-22', days: [1, 2, 3, 4, 5], from: '19:00', to: '22:00' });
    var st = N.myStatus('t1202b');
    eq(st.rangeId, 'weekday-19-22', '저장할 때 프리셋에 맞춰 다시 적는다');
    eq(N.rangeOf(st).id, 'weekday-19-22', '하나만 고른다');
    N.saveMyStatus('t1202b', { rangeId: '', days: [3], from: '20:00', to: '21:00' });
    eq(N.rangeOf(N.myStatus('t1202b')), null, '프리셋에 없는 시간은 아무 것도 고르지 않는다');
  });

  test('v1.129 지도: 운동 중이면 내 상태 줄이 겹치지 않고, 헤더 배지도 운동 중으로 바뀐다', function () {
    var N = BM.nearby;
    N.saveMyStatus('t1202c', { working: true, freeNow: true, days: [1, 2, 3, 4, 5, 6, 7], from: '19:00', to: '22:00' });
    var st = N.statusOf(N.meAsPerson(N.myStatus('t1202c')), new Date(2026, 11, 2, 20, 0));
    eq(st.label, '운동 중', '라벨');
    eq(st.range, '매일 19–22시', '운동 중일 땐 시간대만');
    excludes(st.range, '지금 운동 가능', '같은 말이 겹치지 않는다');

    if (!hasNode) return;
    var app = readRoot('app.js');
    includes(app, "'운동 중'", '헤더 배지 문구');
    includes(app, 'pWork', '운동 중 여부');
    includes(app, 'is-work', '운동 중 배지 스타일');
    includes(readRoot('styles.css'), '.matchpill.is-work', '운동 중 배지 색');
  });

  /* ============================================================
   * ② 1:1 매칭 — 카드·모달 라켓 표시 일치 · 띄어쓰기
   * ============================================================ */
  test('v1.129 라켓: 기본 라켓은 어디서나 같은 말, 꾸민 라켓은 같은 사양', function () {
    var RC = BM.racketcustom;
    eq(RC.specLabel(null), '아직 기본 라켓이에요', '아무 것도 안 꾸민 라켓');
    var spec = RC.specLabel(RACKET);
    includes(spec, '셀레스티얼 오팔', '프레임');
    includes(spec, '스타라이트 프리즘', '거트');
    includes(spec, '로열 오로라', '그립');
    ok(spec.indexOf('아직 기본') < 0, '꾸민 라켓에 기본 문구가 붙지 않는다');
  });

  test('v1.129 라켓: 목록 카드·프로필 모달·구경 시트가 같은 라켓 사양을 보여 준다', function () {
    var st = stateWith(extraRows());
    var plain = profileOf(st, 'u_1202b_plain');
    var custom = profileOf(st, CUSTOM_KEY);

    /* 목록 카드의 미니 라켓 설명 */
    var plainMini = BM.views.matching.playerCard(plain, st);
    includes(plainMini, 'title="아직 기본 라켓이에요"', '카드: 기본 라켓');
    excludes(plainMini, '커스텀 라켓 · 매트 블랙', '카드: 기본 파츠를 커스텀처럼 적지 않음');

    var customMini = BM.views.matching.playerCard(custom, st);
    includes(customMini, '커스텀 라켓 · 셀레스티얼 오팔', '카드: 꾸민 라켓 사양');

    /* 프로필 모달 */
    var plainBody = BM.views.matching.profileBody(st, plain);
    includes(plainBody, '아직 기본 라켓이에요', '모달: 기본 라켓');
    excludes(plainBody, '매트 블랙', '모달: 기본 파츠 이름을 사양처럼 적지 않음');

    var customBody = BM.views.matching.profileBody(st, custom);
    includes(customBody, '커스텀 라켓', '모달: 꾸민 라켓');
    includes(customBody, '셀레스티얼 오팔 · 스타라이트 프리즘', '모달: 카드와 같은 사양');

    /* 라켓 구경 시트의 '꾸민 파츠' 줄 */
    var peekPlain = BM.racketcustom.peekOf(st, 'u_1202b_plain');
    eq(peekPlain.specLabel, '아직 기본 라켓이에요', '구경 시트: 기본');
    includes(BM.racketcustom.peekOf(st, CUSTOM_KEY).specLabel, '셀레스티얼 오팔', '구경 시트: 꾸민');
  });

  test('v1.129 궁합: 점수와 이유 사이에 구분자가 있다', function () {
    var st = stateWith(extraRows());
    var p = profileOf(st, CUSTOM_KEY);
    var html = BM.views.matching.profileBody(st, p);
    includes(html, '궁합 <b>', '점수');
    includes(html, '<span class="pp__why"> · ', '점수 뒤 구분자');
    excludes(html, '</b><span class="pp__why">같은', '점수와 이유가 붙어 나오지 않는다');
  });

  /* ============================================================
   * ③ 14일 기준 안내 · 체육관 가까운 순 정렬
   * ============================================================ */
  test('v1.129 매칭: 14일 안내가 친구·대화 중 예외를 함께 적고, 오래된 카드에 표시가 붙는다', function () {
    var st = stateWith(extraRows());
    var quiet = profileOf(st, QUIET_KEY);
    ok(D.isInactiveProfile(quiet), '카드 자체는 20일 전 활동');

    var html = BM.views.matching.render(st);
    includes(html, '최근 14일 안에 활동한 분들만 보여 드려요', '기준 안내');
    includes(html, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '예외를 밝힌다');

    var card = BM.views.matching.playerCard(quiet, st);
    includes(card, 'pill--rest', '오래된 카드 표시');
    includes(card, '>휴식 중</span>', '표시 문구');

    var active = BM.views.matching.playerCard(profileOf(st, CUSTOM_KEY), st);
    excludes(active, 'pill--rest', '최근 활동 카드에는 표시 없음');
  });

  test('v1.129 지도: 내 집(예시 망원동)이 있으면 체육관 목록이 가까운 순', function () {
    var G = BM.gyms, N = BM.nearby;
    N.resetHome('t1202d');
    var home = N.home('t1202d');
    ok(home && home.demo, '기본 예시 기준점(망원동)');

    var html = BM.views.gyms.render({ scope: 't1202d', radiusAll: true });
    includes(html, 'data-gymlist-sort', '정렬 안내 줄');
    includes(html, '가까운 순', '정렬 이유');
    includes(html, '예시 내 집(망원동)에서 가까운 순', '예시 기준임을 밝힘');

    var ids = (html.match(/data-gym-card="([^"]+)"/g) || []).map(function (s) {
      return s.replace(/^data-gym-card="/, '').replace(/"$/, '');
    });
    ok(ids.length > 50, '120곳 목록');
    var want = G.nearby(G.all(), home).map(function (v) { return v.id; });
    eq(ids.slice(0, 20).join(','), want.slice(0, 20).join(','), '앞 20곳이 거리순');
    var first = G.get(ids[0]);
    ok(G.distanceKm(home, first) <= 2, '첫 카드는 집 근처: ' + first.name + ' ' + G.distanceKm(home, first) + 'km');
    eq(ids.join(','), want.join(','), '전체 순서가 거리순');
    N.resetHome('t1202d');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
