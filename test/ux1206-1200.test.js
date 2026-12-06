/* ============================================================
 * test/ux1206-1200.test.js — 12-06 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 체육관 지도 목록 — 위에는 '반경 5km'라고 적혀 있는데 목록은 전국 120곳이
 *      한꺼번에 펼쳐져 190km 밖 체육관까지 스크롤해야 했습니다.
 *      → 기본은 반경 5km 안만, 목록 아래 [전국 N곳 모두 보기] ↔ [반경 5km 이내만 보기] 토글.
 *        (5km 안이 0곳이면 가장 가까운 5곳 + 그 사실 안내)
 *   2) 체육관 지도 '동네 동호인' 상세 카드 — 예전에는 화면 맨 아래에 따로 떠 있어
 *      눌러도 열린 줄 모르기 쉬웠습니다.
 *      → 동네 동호인 바로 아래에 붙이고, 누른 즉시 그 카드로 스크롤.
 *   3) MY → 하트 — 무료 '오늘의 하트 부스트'와 하트 3개로 여는 '영구 하트 부스트'가
 *      이름으로 겹쳐 같은 건지 헷갈렸습니다.
 *      → 무료로 하루 한 번 받는 쪽은 '오늘 첫 광고 보너스'로만 부릅니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function G() { return BM.gyms; }
  function N() { return BM.nearby; }

  function cards(html) { return (html.match(/data-gym-card="/g) || []).length; }

  /* 내 집 기준 반경 5km 안 체육관 */
  function inside(scope) {
    var home = N().home(scope || 'demo_me');
    return G().nearby(G().all(), home).filter(function (v) {
      return v.dist != null && v.dist <= N().RADIUS_KM;
    });
  }

  /* =========================================================
   * 1. 체육관 지도 목록 — 반경 5km 먼저
   * ========================================================= */
  test('12-06 지도 목록: 기본은 반경 5km 안만 보여 준다 (전국 120곳이 한꺼번에 펼쳐지지 않는다)', function () {
    N().resetHome('demo_me');
    var html = BM.views.gyms.render({ scope: 'demo_me' });
    var near = inside('demo_me');
    ok(near.length > 0, '기본 내 집(망원동) 5km 안에 체육관이 있다');
    eq(cards(html), near.length, '카드 수 = 반경 5km 안');
    ok(cards(html) < G().count(), '전국 120곳보다 적다');
    excludes(html, 'data-gym-card="jeju"', '190km 밖 제주 카드는 기본 목록에 없다');
    includes(html, 'data-gymlist-sort', '정렬·범위 안내 줄');
    includes(html, '반경 5km 이내', '범위를 한 줄로 밝힌다');
  });

  test('12-06 지도 목록: 아래 토글로 [전국 N곳 모두 보기] ↔ [반경 5km 이내만 보기]', function () {
    N().resetHome('demo_me');
    var near = inside('demo_me');
    var html = BM.views.gyms.render({ scope: 'demo_me' });
    includes(html, 'data-gym-radius', '토글 버튼');
    includes(html, '전국 ' + G().count() + '곳 모두 보기', '전국 모두 보기');
    includes(html, '5km 밖 ' + (G().count() - near.length) + '곳', '밖에 몇 곳이 더 있는지');

    var all = BM.views.gyms.render({ scope: 'demo_me', radiusAll: true });
    eq(cards(all), G().count(), '펼치면 120곳 전부');
    includes(all, 'data-gym-radius', '되접는 토글도 그 자리에');
    includes(all, '반경 5km 이내만 보기', '다시 좁히기');
    eq(cards(html) + (G().count() - near.length), G().count(), '안 + 밖 = 전국');
  });

  test('12-06 지도 목록: 반경 5km 안이 0곳이면 가장 가까운 5곳과 그 사실을 보여 준다', function () {
    /* 울릉도 근처 — 5km 안에 등록된 체육관이 없는 기준점 */
    var far = { name: '내 집', label: '울릉도', lat: 37.4845, lng: 130.9057, demo: false };
    var html = BM.views.gyms.render({ scope: 'demo_me', home: far });
    eq(cards(html), 5, '가장 가까운 5곳');
    includes(html, '반경 5km 안에 없어 가장 가까운', '왜 5곳인지 한 줄로');
    includes(html, '가장 가까운 곳', '가장 가까운 거리');
  });

  test('12-06 지도 목록: 지도 핀은 그대로 전국 — 목록만 좁힌다', function () {
    N().resetHome('demo_me');
    var html = BM.views.gyms.render({ scope: 'demo_me' });
    eq((html.match(/data-gym-pin="/g) || []).length, G().count(), '지도 핀은 전국 120곳');
    eq(cards(html), inside('demo_me').length, '목록만 5km 안');
  });

  test('12-06 지도 목록: 거리를 못 구하는 환경(기준점 없음)이면 예전처럼 전체를 보여 준다', function () {
    var html = BM.views.gyms.render({ scope: 'demo_me', home: { demo: true, label: '' } });
    /* home 의 lat/lng 가 없으면 nearby() 가 dist=null → 필터하지 않습니다 */
    eq(cards(html), G().count(), '거리 없이 전체');
    excludes(html, 'data-gym-radius', '토글도 없다(거짓말하지 않는다)');
  });

  test('12-06 지도 목록: 다른 화면에서 체육관을 눌러 들어오면 범위와 상관없이 맨 앞에 남는다', function () {
    N().resetHome('demo_me');
    /* 제주(190km) 체육관 후기·모집글에서 지도로 들어오는 경우 */
    var far = BM.views.gyms.render({ scope: 'demo_me', focus: 'jeju-halla' });
    includes(far, 'data-gym-card="jeju-halla"', '5km 밖이어도 그 카드는 남는다');
    eq((far.match(/data-gym-card="([^"]+)"/) || [])[1], 'jeju-halla', '맨 앞');
    includes(far, 'gymcard is-focus', '강조');
  });

  test('12-06 지도 목록: 토글 동작이 배선돼 있다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, "closest('[data-gym-radius]')", '토글 클릭');
    includes(src, 'model.radiusAll = !model.radiusAll', '범위를 뒤집는다');
    includes(src, 'function radiusView(', '필터 계산 한 곳');
    includes(src, 'RADIUS_FALLBACK', '5km 안 0곳일 때 몇 곳');
  });

  /* =========================================================
   * 2. 동네 동호인 상세 카드 — 동호인 바로 아래 + 즉시 스크롤
   * ========================================================= */
  test('12-06 동호인 카드: 체육관 목록 맨 아래가 아니라 동네 동호인 바로 아래에 열린다', function () {
    N().resetHome('demo_me');
    var html = BM.views.gyms.render({ scope: 'demo_me', person: '' });
    var nearAt = html.indexOf('data-gymnear');
    var actAt = html.indexOf('data-gymacthost');
    var listAt = html.indexOf('data-gymlist');
    var favAt = html.indexOf('data-gymfavs');
    ok(nearAt >= 0 && actAt >= 0 && listAt >= 0, '세 구역이 모두 있다');
    ok(actAt > nearAt, '동네 동호인 아래');
    ok(actAt < favAt && actAt < listAt, '체육관 목록보다 위(눈에 띄는 자리)');
    ok(actAt < html.indexOf('data-gymrecruit'), '모집·목록보다 위');
  });

  test('12-06 동호인 카드: 누르면 그 카드가 바로 보이도록 스크롤한다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, 'act.scrollIntoView', '카드로 스크롤');
    includes(src, "block: 'center'", '화면 가운데로');
  });

  test('12-06 동호인 카드: 화면에 떠 있던 자리 고정(position:absolute)을 걷어냈다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.indexOf('.gymacthost {');
    ok(at >= 0, '규칙이 있다');
    var rule = css.slice(at, css.indexOf('}', at));
    excludes(rule, 'position: absolute', '더 이상 화면에 떠 있지 않다');
    excludes(rule, 'bottom:', '아래 고정도 없다');
  });

  /* =========================================================
   * 3. MY → 하트 — 두 부스트 이름 정리
   * ========================================================= */
  function statusOn() {
    return BM.ads.getStatus({
      adLimit: 5, adUsedToday: 0, adRemaining: 5, adReward: 1, nextAdAt: 0,
      dailyBoostAmount: 1, dailyBoostLeft: 1, dailyBoost: { amount: 1, usedToday: false, available: true }
    });
  }

  test('12-06 하트: 무료 하루 1회는 \"오늘 첫 광고 보너스\"로만 부른다', function () {
    var line = BM.ads.dailyBoostText(statusOn());
    eq(line.indexOf('오늘 첫 광고 보너스(무료)'), 0, '이름');
    includes(line, '하루 1회', '하루 한 번');
    excludes(line, '부스트', '영구 하트 부스트와 이름이 겹치지 않는다');
  });

  test('12-06 하트: 광고 버튼은 +2가 어디서 오는지 이름으로 밝힌다', function () {
    var meter = BM.ads.adMeterText(statusOn());
    includes(meter, '지금 바로 +2', '합계');
    includes(meter, '광고 1 + 첫 광고 보너스 1', '나뉨');
    excludes(meter, '+ 보너스 1', '이름 없는 보너스는 쓰지 않는다');
  });

  test('12-06 하트: 내역 줄도 \"첫 광고 보너스\"로 남는다', function () {
    eq(BM.domain.DAILY_BOOST.label, '첫 광고 보너스', '원장 이름');
    var hearts = BM.domain.heartStatus(BM.domain.index([
      BM.domain.toRow({ id: 'ad_1', type: '광고하트', createdAt: U.ymd() + ' 09:00:00', date: U.ymd(),
        userKey: 'demo_me', likes: 1 })
    ]), 'demo_me', Date.now());
    var row = (hearts.history || []).filter(function (h) { return h.kind === 'ad-boost'; })[0];
    ok(row, '오늘 첫 광고 보너스 줄');
    eq(row.label, '첫 광고 보너스', '내역 이름');
    eq(row.note, '하루 1회', '조건도 함께');
  });

  test('12-06 하트: 하트 카드에는 두 이름이 서로 다른 말로 한 번씩만 나온다', function () {
    var hearts = BM.domain.heartStatus(BM.domain.index([]), 'demo_me', Date.now());
    var html = BM.views.my.heartCard(hearts);
    includes(html, '영구 하트 부스트 · 꾸미기', '하트로 여는 쪽');
    includes(html, '오늘 첫 광고 보너스(무료) +1', '무료 쪽');
    eq((html.match(/오늘의\s*하트\s*부스트/g) || []).length, 0, '예전 겹치던 이름은 없다');
    includes(html, '하트 3개로 한 번 열면 매일 출석·광고 적립이 +1', '무엇이 계속 오르는지');
  });

  test('12-06 하트: 받은 뒤 문구도 같은 이름으로 이어진다', function () {
    var done = BM.ads.getStatus({
      adLimit: 5, adUsedToday: 1, adRemaining: 4, adReward: 1,
      dailyBoostAmount: 1, dailyBoostLeft: 0, dailyBoost: { amount: 1, usedToday: true, available: false }
    });
    includes(BM.ads.dailyBoostText(done), '오늘 첫 광고 보너스 받음', '받음');
    includes(BM.ads.dailyBoostText(done), '내일 첫 광고에 +1', '내일 예고');
    includes(BM.ads.adMeterText(done), '지금 바로 +1', '둘째 광고는 +1');
  });

  test('배선: 이 테스트가 node 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1206-1200.test.js', 'run.js 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
