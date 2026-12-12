/* ============================================================
 * test/ux1212-0600.test.js — 12-12 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 체육관 지도 → 반경 5km 동네 동호인 '예시' 카드
 *      카드 아래에 이미 "지도에 보이는 예시 동호인이에요"라고 적혀 있는데도
 *      [매칭 요청]이 활성으로 떠 있어, 눌러 보면 '예시 동호인이에요' 안내 모달만
 *      한 번 더 열렸다 닫혔습니다. → 예시 프로필에는 [매칭 요청]을 두지 않고
 *      [예시 프로필 · 실제 동호인 찾기] 한 단추로 정리했습니다.
 *      (실제 프로필이 있는 동호인의 [매칭 요청]은 그대로)
 *
 *   ② 체육관 지도 → 내 집(기준 위치) 정하기
 *      서울 9개 동네 칩만 있어 화성 동탄·수원·부산 동호인은 동네 이름으로
 *      기준점을 바꿀 수 없었습니다. → 앱에 담긴 전국 120곳 체육관(이름·지역·주소)과
 *      서울 동네를 함께 찾는 검색창을 넣었습니다(기존 칩·현재 위치·지도에서 찍기 유지).
 *
 *   ③ 커뮤니티 → 일지 글쓰기 · 일지 공유 띄어쓰기
 *      분류를 '일지'로 바꿔도 최근 일지를 한 번에 불러오는 단추가 없었고,
 *      옛 일지 공유 글은 '12/3컨디션 …'처럼 날짜와 본문이 붙어 보였습니다.
 *      → [최근 일지 불러오기] 단추(입력칸에 채우기 · 덮어쓰기 전 한 번 확인),
 *        날짜 뒤 한 칸 보장(만들 때 · 옛 글을 그릴 때 모두).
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

  var ME = BM.seed.ME;
  var TODAY = U.ymd();
  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1', BM.nearby.homeKey(ME), BM.nearby.homeKey('guest')];

  function clearStorage() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(fixture) {
    clearStorage();
    U.writeJSON('bm_rows_v1', fixture === 'empty' ? [] : BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* 지도 화면 모델 — js/views/gyms.js render()가 받는 모양 그대로 */
  function mapModel(patchM) {
    var mm = {
      scope: 'demo_me', home: null, posts: [], profiles: [], now: new Date(), person: ''
    };
    Object.keys(patchM || {}).forEach(function (k) { mm[k] = patchM[k]; });
    return mm;
  }

  /* =========================================================
   * ① 예시 동호인 카드 — 헛걸음 [매칭 요청] 없음
   * ========================================================= */
  test('12-12 ① 예시 동호인 카드: 매칭 요청 대신 실제 동호인 찾기 한 단추', function () {
    clearStorage();
    var html = BM.views.gyms.render(mapModel({ person: 'nd5' }));
    includes(html, 'data-gymact="nd5"', '고른 동호인 카드');
    includes(html, 'data-gym-find-mates="nd5"', '실제 동호인 찾기 단추');
    includes(html, '예시 프로필 · 실제 동호인 찾기', '단추 이름이 예시임을 밝힘');
    excludes(html, 'data-gym-match="nd5"', '예시 동호인에게 매칭 요청 없음');
    includes(html, '실제 동호인이 프로필을 올리면 이 자리에서', '실제 동호인이 오면 열린다는 안내');
    includes(html, '정하늘', '이름은 그대로');
  });

  test('12-12 ① 실제 프로필 카드는 매칭 요청·프로필 보기가 그대로', function () {
    clearStorage();
    var prof = {
      userKey: 'demo_chi', nick: '콕집사', level: 'B조', club: '나래울 배드민턴장',
      discipline: '복식', bio: '주말 오전 위주'
    };
    var gym = BM.gyms.matchVenue('나래울 배드민턴장');
    var home = { lat: gym.lat, lng: gym.lng, label: '나래울', demo: false };
    var html = BM.views.gyms.render(mapModel({ profiles: [prof], person: 'u:demo_chi', home: home }));
    includes(html, 'data-gym-match="u:demo_chi"', '실제 프로필은 매칭 요청 유지');
    excludes(html, 'data-gym-find-mates="u:demo_chi"', '실제 프로필에는 예시 단추 없음');
    includes(html, 'data-gym-profile="u:demo_chi"', '프로필 보기 유지');
  });

  test('12-12 ① 실제 동호인 찾기: 지도를 닫고 1:1 매칭 탭으로 보낸다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, 'findRealMates', '한 곳에서 처리하는 함수');
    includes(src, "c.actions.setTab('matching')", '매칭 탭으로 이동');
    includes(src, 'data-gym-find-mates=', '예시 단추 처리');
  });

  /* =========================================================
   * ② 내 집 정하기 — 전국 지역·동네·체육관 찾기
   * ========================================================= */
  test('12-12 ② 찾기: "동탄"이면 화성 동탄 체육관이 나온다', function () {
    var r = BM.nearby.searchPlaces('동탄');
    ok(r.length >= 2, '두 곳 이상: ' + r.length);
    var names = r.map(function (x) { return x.name; }).join(' | ');
    includes(names, '나래울', '나래울 배드민턴장');
    includes(names, '동탄다목적체육관', '동탄다목적체육관');
    r.forEach(function (x) {
      eq(x.kind, '체육관', '체육관 후보');
      ok(isFinite(x.lat) && isFinite(x.lng), '좌표 있음');
      ok(x.lat > 33 && x.lat < 39 && x.lng > 124 && x.lng < 132, '국내 좌표');
      includes(x.label, '동탄', '기준점 이름에 동네가 남음');
    });
  });

  test('12-12 ② 찾기: "수원"·"부산"·"화성"도 지역 이름으로 찾는다', function () {
    var suwon = BM.nearby.searchPlaces('수원');
    ok(suwon.length >= 3, '수원 후보 3곳 이상: ' + suwon.length);
    suwon.forEach(function (x) { includes(x.sub, '수원', '수원 지역 표기'); });

    var busan = BM.nearby.searchPlaces('부산');
    ok(busan.length >= 1, '부산 후보: ' + busan.length);
    ok(busan.some(function (x) { return /부산/.test(x.sub); }), '부산 체육관');

    var hwaseong = BM.nearby.searchPlaces('화성');
    ok(hwaseong.length >= 2, '화성 후보: ' + hwaseong.length);
  });

  test('12-12 ② 찾기: 서울 동네 이름은 동네 후보가 먼저, 체육관 이름도 찾는다', function () {
    var dong = BM.nearby.searchPlaces('합정');
    ok(dong.length >= 1, '합정 후보');
    eq(dong[0].kind, '동네', '동네가 먼저');
    eq(dong[0].label, '합정동', '동네 이름');
    eq(dong[0].lat, 37.5496, '동네 좌표는 기존 칩 값 그대로');

    var gym = BM.nearby.searchPlaces('마포구민');
    ok(gym.length >= 1, '체육관 이름 찾기');
    eq(gym[0].kind, '체육관', '체육관 후보');
  });

  test('12-12 ② 찾기: 빈 글자·없는 이름은 결과 없음, 개수 제한을 지킨다', function () {
    eq(BM.nearby.searchPlaces('').length, 0, '빈 글자');
    eq(BM.nearby.searchPlaces('   ').length, 0, '공백만');
    eq(BM.nearby.searchPlaces('없는동네이름zz').length, 0, '없는 이름');
    eq(BM.nearby.searchPlaces('수원', 3).length, 3, 'limit 3');
    eq(BM.nearby.searchPlaces('수원').length, 8, '기본 8곳');
  });

  test('12-12 ② 적용: 찾은 곳을 그대로 내 집 기준점으로 쓴다', function () {
    clearStorage();
    var hit = BM.nearby.searchPlaces('동탄')[0];
    var home = BM.nearby.saveHome(ME, { lat: hit.lat, lng: hit.lng, label: hit.label });
    eq(home.demo, false, '예시 기준점 아님');
    eq(home.label, hit.label, '고른 곳 이름');
    var again = BM.nearby.home(ME);
    eq(again.lat, hit.lat, '좌표 저장');
    eq(again.label, hit.label, '이름 저장');

    /* 그 기준점에서 반경 5km 동호인 계산이 그대로 돈다 */
    var pack = BM.nearby.summary({ me: { key: ME }, data: { matchProfiles: [] } }, new Date(), ME);
    eq(pack.home.label, hit.label, '요약도 같은 기준점');
    ok(pack.home.lat === hit.lat, '요약 좌표');
    clearStorage();
  });

  test('12-12 ② 화면: 찾기 칸과 기존 길(서울 칩·현재 위치·지도에서 찍기)이 함께 있다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, 'data-home-search', '찾기 칸');
    includes(src, '동네·지역·체육관 (예: 동탄, 수원, 부산)', '무엇을 적는지');
    includes(src, 'data-home-results', '결과 자리');
    includes(src, 'data-home-place', '서울 동네 빠른 칩 유지');
    includes(src, 'data-home-now', '현재 위치 유지');
    includes(src, 'data-home-pickmap', '지도에서 찍기 유지');
    includes(src, 'searchPlaces', '전국 체육관 데이터로 찾기');
    includes(readRoot('js/nearby.js'), 'searchPlaces', '찾기 규칙은 nearby.js');
  });

  test('12-12 ② 꾸밈: 찾은 후보 줄·단추 스타일이 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.homefind__box', '찾기 칸');
    includes(css, '.homehit', '후보 줄');
    includes(css, '.homehit__t b', '후보 이름');
    includes(css, '.homefind__no', '결과 없을 때');
  });

  /* =========================================================
   * ③ 커뮤니티 — 최근 일지 불러오기
   * ========================================================= */
  test('12-12 ③ 불러오기: 최근 일지 요약이 입력칸에 채워진다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, pain: ['무릎'] });
      var saved = store.actions.saveLog();
      ok(saved.ok, '일지 저장');

      var r = store.actions.fillRecentLogComposer();
      ok(r.ok, '불러오기 성공');
      eq(r.text, U.shortDay(TODAY) + ' · 컨디션 6/10 · 아픈 곳 무릎', '띄어 쓴 요약');
      eq(store.state.ui.composer, r.text, '입력칸 글');
      eq(store.state.ui.composerTopic, '일지', '분류는 일지');
      eq(store.state.ui.shareFill, null, '공유 채우기 상태와 섞이지 않음');
      return store.flush();
    });
  });

  test('12-12 ③ 불러오기: 이미 공유한 일지라도 새 글에 다시 불러올 수 있다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 7, minutes: 50 });
      var saved = store.actions.saveLog();
      var shared = store.actions.shareLogToCommunity(saved.entity.id);
      ok(shared.ok, '커뮤니티에 공유');
      var r = store.actions.fillRecentLogComposer();
      ok(r.ok, '이미 공유했어도 불러온다');
      includes(r.text, '컨디션 7/10', '요약 내용');
      return store.flush();
    });
  });

  test('12-12 ③ 불러오기: 일지가 없으면 no_log, 로그인 전이면 no_login', function () {
    return freshStore('empty').then(function (store) {
      var r = store.actions.fillRecentLogComposer();
      eq(r.ok, false, '일지 없음');
      eq(r.reason, 'no_log', '이유');
      var me = store.state.me;
      store.state.me = null;
      var r2 = store.actions.fillRecentLogComposer();
      eq(r2.reason, 'no_login', '로그인 전');
      store.state.me = me;
      return store.flush();
    });
  });

  test('12-12 ③ 화면: 분류가 일지일 때만 불러오기 단추가 뜬다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, minutes: 40 });
      store.actions.saveLog();

      store.actions.setComposerTopic('일지');
      var on = BM.views.community.render(store.state);
      includes(on, 'data-act="fill-recent-log"', '불러오기 단추');
      includes(on, '최근 일지 불러오기 · ' + U.shortDay(TODAY), '어느 일지인지');
      includes(on, '누르면 그 일지 요약이 입력칸에 채워져요', '무엇을 하는지');
      excludes(on, 'data-logfill hidden', '보이는 자리');

      store.actions.setComposerTopic('자유');
      var off = BM.views.community.render(store.state);
      excludes(off, 'data-act="fill-recent-log"', '다른 분류에는 없음');
      includes(off, 'data-logfill hidden', '자리만 감춤');
      return store.flush();
    });
  });

  test('12-12 ③ 화면: 저장한 일지가 없으면 일지 분류라도 단추를 띄우지 않는다', function () {
    return freshStore('empty').then(function (store) {
      store.actions.setComposerTopic('일지');
      var html = BM.views.community.render(store.state);
      excludes(html, 'data-act="fill-recent-log"', '단추 없음');
      includes(html, '오늘 훈련 어땠어요?', '원래 안내는 그대로');
      return store.flush();
    });
  });

  test('12-12 ③ 확인: 적어 둔 글이 있으면 바로 덮어쓰지 않고 한 번 묻는다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, 'data-act="fill-recent-log-yes"', '바꾸기');
    includes(src, 'data-act="fill-recent-log-no"', '그대로 두기');
    includes(src, '적어 둔 글을', '묻는 말');
    excludes(src, 'confirm(', '브라우저 confirm 창을 쓰지 않음');
    includes(readRoot('styles.css'), '.logfill__ask', '확인 줄 스타일');
  });

  /* =========================================================
   * ③-b 일지 공유 띄어쓰기 — 만들 때도, 옛 글을 그릴 때도
   * ========================================================= */
  test('12-12 ③ 띄어쓰기: 만들 때 날짜와 본문 사이에 한 칸이 들어간다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, pain: ['무릎'] });
      var saved = store.actions.saveLog();
      var r = store.actions.logShareText(saved.entity.id);
      ok(r.ok, '본문 만들기');
      eq(r.text, U.shortDay(TODAY) + ' · 컨디션 6/10 · 아픈 곳 무릎', '날짜 · 본문');
      excludes(r.text, U.shortDay(TODAY) + '컨디션', '붙지 않는다');
      return store.flush();
    });
  });

  test('12-12 ③ 띄어쓰기: 옛 글도 화면에서 날짜 뒤를 띄운다', function () {
    eq(D.tidyDayGap('12/3컨디션 6/10 · 아픈 곳 무릎'), '12/3 · 컨디션 6/10 · 아픈 곳 무릎', '맨 앞 날짜');
    eq(D.tidyDayGap('12/3 · 컨디션 6/10'), '12/3 · 컨디션 6/10', '이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/3'), '12/3', '날짜만 있으면 그대로');
    eq(D.tidyDayGap('12/3Condition 6/10'), '12/3 · Condition 6/10', '영문도 띄운다');
    eq(D.tidyDayGap('🏸 12/3컨디션 6/10'), '🏸 12/3 · 컨디션 6/10', '앞에 이모지가 있어도');
    eq(D.tidyDayGap(''), '', '빈 글');
    eq(D.tidyDayGap(null), '', '값 없음');
  });

  test('12-12 ③ 띄어쓰기: 옛 일지 글이 커뮤니티 화면에서 띄어 보인다', function () {
    return freshStore().then(function (store) {
      store.actions.createPost('12/3컨디션 6/10 · 아픈 곳 무릎', '일지');
      var html = BM.views.community.render(store.state);
      includes(html, '12/3 · 컨디션 6/10 · 아픈 곳 무릎', '띄어서 보임');
      excludes(html, '12/3컨디션', '붙은 글자는 화면에 없음');
      return store.flush();
    });
  });

  test('12-12 테스트 목록: run.js 에 이 파일이 들어 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1212-0600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
