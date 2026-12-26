/* ============================================================
 * test/v1199.test.js — bm-v1.214.0 (2026-12-18 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) 하트 충전 시트(openHeartSheet) 적립 줄 — 출석·광고 두 줄을 데이터 배열(EARN_ROWS) 하나와
 *        map 하나로 그립니다(Day 29 Data-Driven UI). 줄마다 HTML 을 복붙하지 않습니다.
 *     2) 소모처(1:1 매칭 수락 2❤ · 하트 선물 1❤ · 커스텀 라켓 해금 1~7❤)도 SPEND_ROWS 배열 하나에서
 *        그려지고, 줄을 누르면 그 자리(매칭 탭 · 라켓 꾸미기)로 갑니다.
 *     3) '오늘 남은 무료 적립 N회 · 다음 광고까지 K초' 한 줄(chanceMeterText)이 남은 횟수와 쿨타임을
 *        함께 보여 주고, 1초마다 다시 그려집니다(AdMob 연동 전 미리보기 포함).
 *     4) bm-v1.198.0 의 수정(궁합·편지지 가드·360px 헤더·낱말 경계)과 기존 출석/광고 적립·txId 중복
 *        차단 흐름은 그대로입니다.
 *     5) 커스텀 라켓 새 스텐실 '코발트 크레스트(cobalt_crest)' — 짙은 코발트 #1e4fa3 · 아이스 실버
 *        #e8f3ff · 2❤ 레어. 2D 미니 라켓·공유 카드·3D 쇼룸·폰 바탕화면(Java 두 벌)까지 반영해
 *        파츠 97 + 바디 4 = 102품목, supabase/heart-rpc-v1.199-all.sql 도 102품목과 1:1.
 *     6) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
 *     7) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* 하트 상태 한 벌 — 출석 1 · 광고 5회 · 30초 간격 · 오늘 첫 광고 보너스 1 */
  function hearts(over) {
    var h = {
      balance: 1, checkinReward: 1, canCheckIn: true, checkedInToday: false,
      adReward: 1, adLimit: 5, adUsedToday: 0, adCooldownSec: 30, nextAdInSec: 0,
      dailyBoostAmount: 1, dailyBoostLeft: 1
    };
    Object.keys(over || {}).forEach(function (k) { h[k] = over[k]; });
    return BM.ads.getStatus(h);
  }

  /* ---------- 1. 적립 줄은 데이터 배열 하나로 ---------- */
  test('v1.199 하트 시트: 적립 줄이 EARN_ROWS 배열(map)에서 나온다 — 줄마다 HTML 복붙 없음', function () {
    if (!hasNode) return;
    var ads = BM.ads;
    ok(ads.EARN_ROWS && ads.EARN_ROWS.length === 2, '적립 줄 데이터 2개');
    eq(ads.EARN_ROWS[0].k, 'checkin', '첫 줄 출석');
    eq(ads.EARN_ROWS[1].k, 'ad', '둘째 줄 광고');
    eq(ads.earnRows(hearts()).length, ads.EARN_ROWS.length, '데이터 수만큼 그린다');
    var html = ads.earnRowsHtml(hearts());
    includes(html, 'data-earn="checkin"', '출석 줄');
    includes(html, 'data-earn="ad"', '광고 줄');
    includes(html, 'data-charge="checkin"', '출석 누름 대상');
    includes(html, 'data-charge="ad" data-ad-row', '광고 누름 대상');
    includes(html, 'data-checkin-sub', '출석 안내 칸');
    includes(html, 'data-ad-sub', '광고 안내 칸');
    var src = readRoot('js/ads.js');
    excludes(src, "'<span class=\"charge__t\">출석 체크</span>'", '출석 줄 HTML 이 본문에 남아 있지 않다');
    excludes(src, "'<span class=\"charge__t\">광고 보고 받기</span>'", '광고 줄 HTML 이 본문에 남아 있지 않다');
    includes(src, 'function earnRowsHtml', '배열을 그리는 함수 하나');
  });

  test('v1.199 하트 시트: 적립 수치 — 출석 +1 · 광고 +1(첫 광고 보너스 포함) · 완료/한도 표시', function () {
    if (!hasNode) return;
    var rows = BM.ads.earnRows(hearts());
    eq(rows[0].n, '+1', '출석 +1');
    eq(rows[1].n, '+2', '광고 +1 + 첫 광고 보너스 +1');
    eq(rows[0].d, '하루 1회', '아직 안 한 출석 안내');
    eq(rows[0].off, false, '출석 누를 수 있음');
    var done = BM.ads.earnRows(hearts({ canCheckIn: false, checkedInToday: true }));
    eq(done[0].d, '오늘 완료', '출석 완료');
    eq(done[0].off, true, '출석 잠김');
    var adDone = BM.ads.earnRows(hearts({ adUsedToday: 5, nextAdInSec: 0 }));
    eq(adDone[1].off, true, '광고 5/5 면 잠김');
    includes(adDone[1].d, '0/5', '남은 0/5 를 그대로');
  });

  /* ---------- 2. 남은 횟수·쿨타임 한 줄 ---------- */
  test('v1.199 남은 무료 적립: 오늘 몇 번 더 받을 수 있는지(출석+광고)와 지금 바로 여부', function () {
    if (!hasNode) return;
    var s = hearts();
    eq(s.freeChancesLeft, 6, '출석 1 + 광고 5');
    var line = BM.ads.chanceMeterText(s);
    includes(line, '오늘 남은 무료 적립 6회', '남은 횟수');
    includes(line, '출석 1', '출석 몫');
    includes(line, '광고 5', '광고 몫');
    includes(line, '지금 바로 볼 수 있어요', '쿨타임 0초');
  });

  test('v1.199 남은 무료 적립: 쿨타임 초 · 모두 받음 · 광고 없는 환경을 사실대로', function () {
    if (!hasNode) return;
    var cool = BM.ads.chanceMeterText(hearts({ adUsedToday: 2, nextAdInSec: 12 }));
    includes(cool, '오늘 남은 무료 적립 4회', '3회 남았을 때(출석 포함)');
    includes(cool, '다음 광고까지 12초', '쿨타임 초');
    var none = BM.ads.chanceMeterText(hearts({ canCheckIn: false, checkedInToday: true, adUsedToday: 5 }));
    eq(none, '오늘 무료 적립을 모두 받았어요 · 내일 0시 이후 다시 열려요', '모두 받음');
    var off = BM.ads.chanceMeterText(hearts({ adLimit: 0, canCheckIn: false, checkedInToday: true, adUsedToday: 0 }));
    eq(off, '오늘은 무료 적립이 없어요', '광고 꺼진 환경');
    includes(readRoot('js/ads.js'), 'data-chance-t', '1초 타이머가 같은 줄을 다시 쓴다');
  });

  /* ---------- 3. 소모처 배열 + 바로가기 ---------- */
  test('v1.199 소모처: 세 곳(매칭 2❤ · 선물 1❤ · 라켓 1~7❤)이 SPEND_ROWS 배열 하나에서', function () {
    if (!hasNode) return;
    var ads = BM.ads;
    eq(ads.SPEND_ROWS.length, 3, '소모처 3곳');
    var rows = ads.spendRows(hearts());
    eq(rows[0].k, 'match', '첫 줄 매칭');
    eq(rows[0].hearts, '2', '매칭 2❤ (HEART_RULES.MATCH_COST)');
    eq(rows[1].hearts, '1', '선물 1❤ (HEART_RULES.GIFT_COST)');
    var range = ads.racketHeartRange();
    eq(range.min, 1, '라켓 파츠 가장 싼 값');
    eq(range.max, 7, '라켓 파츠 가장 비싼 값');
    eq(rows[2].hearts, '1~7', '라켓 1~7❤');
    eq(rows[0].go, 'matching', '매칭은 매칭 탭으로');
    eq(rows[2].go, 'racket', '라켓은 라켓 꾸미기로');
    var html = ads.spendRowsHtml(hearts());
    includes(html, 'data-spend-list', '목록 상자');
    includes(html, 'data-charge="go" data-go="matching"', '바로가기(매칭)');
    includes(html, 'data-charge="go" data-go="racket"', '바로가기(라켓)');
    includes(html, '2❤', '하트 값이 화면에');
    ['match', 'gift', 'racket'].forEach(function (k) {
      includes(html, 'data-spend="' + k + '"', '줄 ' + k);
    });
  });

  test('v1.199 소모처: 시트 본문에 붙고, 누르면 결제 없이 그 자리로만 간다', function () {
    if (!hasNode) return;
    var src = readRoot('js/ads.js');
    includes(src, 'spendRowsHtml(s) +', '본문에 목록을 붙인다');
    includes(src, "if (kind === 'go') {", '바로가기 처리');
    includes(src, "b.getAttribute('data-go')", '누른 줄의 목적지');
    includes(src, "actions.setTab('matching')", '매칭 탭으로');
    includes(src, 'BM.racketcustom.openSheet(ctx)', '라켓 꾸미기로');
    var at = src.indexOf("if (kind === 'go') {");
    var body = src.slice(at, src.indexOf('return;', at) + 7);
    excludes(body, 'hearts(', '바로가기는 하트를 쓰지 않는다');
    excludes(body, 'spendHeart', '바로가기는 지출 함수를 부르지 않는다');
  });

  test('v1.199 MY 카드: 소모처·쿨타임 안내도 ads.js 한 곳(시트와 같은 숫자)', function () {
    if (!hasNode) return;
    var my = readRoot('js/views/my.js');
    includes(my, 'BM.ads.spendLineText(sum, true)', 'MY 는 공용 함수만 본다');
    excludes(my, "' · 매칭 ' + hearts.matchCost", '예전 손으로 붙인 숫자 없음');
    includes(BM.ads.spendLineText(BM.ads.getStatus({ adCooldownSec: 30 }), true), '30초 간격', '쿨타임 문구');
    includes(BM.ads.spendLineText(BM.ads.getStatus({ adCooldownSec: 30 }), true), '테마는 모두 무료예요', '테마 무료 안내 유지');
  });

  /* ---------- 4. bm-v1.198.0 보존 ---------- */
  test('v1.199 보존: 출석·광고 적립과 txId 중복 차단, 대체 적립 블록이 그대로', function () {
    if (!hasNode) return;
    var src = readRoot('js/ads.js');
    includes(src, "if (kind === 'checkin') {", '출석 흐름');
    includes(src, "if (kind === 'ad' || kind === 'ad-fill') {", '광고 흐름');
    includes(src, 'pressRow(b,', '출석 단추 잠금');
    includes(src, 'watchForHeart(ctx, { unit: \'heart_reward\', silent: true })', '광고 재생→적립');
    includes(src, "'<div class=\"charge\">' + rowsHtml(s) + '</div>' +\n        /* bm-v1.146.0", '대체 적립 블록은 충전 줄 바로 아래');
    var store = readRoot('js/store.js');
    includes(store, "'duplicate'", 'store 가 중복 적립을 막는다');
    var ai = readRoot('js/ads.js');
    includes(ai, 'txId', '거래 ID 그대로');
    /* bm-v1.198.0 수정 보존 */
    includes(readRoot('js/views/letterfly.js'), "typing", '편지지 입력 가드');
    includes(readRoot('styles.css'), 'bm-v1.198.0', '작은 화면 헤더 규칙');
  });

  /* ---------- 5. 코발트 크레스트 ---------- */
  test('v1.199 코발트 크레스트: 스텐실 11번째 · 짙은 코발트 #1e4fa3 · 아이스 실버 #e8f3ff · 2❤ 레어', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종');
    var it = list[list.length - 3];
    eq(it.id, 'cobalt_crest', '뒤에서 세 번째(뒤에 크림슨·바이올렛 크레스트가 붙음)');
    eq(it.name, '코발트 크레스트', '이름');
    eq(it.color, '#1e4fa3', '짙은 코발트');
    eq(it.color2, '#e8f3ff', '아이스 실버');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(RC.heartCostOf('stencil', 'cobalt_crest'), 2, '가격표 2❤');
  });

  test('v1.199 102품목: 앱(파츠 97 + 바디 4)과 서버 가격표가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 97(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 102품목');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'stencil:cobalt_crest' then 2", '서버 가격 2❤');
    var app = {}, db = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 109, '앱 102품목');
    eq(Object.keys(db).length, 109, '서버 102품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    ok(readRoot('supabase/heart-rpc-v1.196-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 유지');
  });

  test('v1.199 코발트 2D·3D·바탕화면: 같은 방패 좌표로 코발트·아이스 실버를 그린다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest'", 'SVG 미니 라켓 가지');
    includes(rc, "st === 'emerald_crest' || st === 'cobalt_crest' || st === 'crimson_crest' || st === 'violet_crest'", '캔버스(공유 카드·영상) 가지');
    includes(rc, "(itemOf('stencil', id) || {}).color2", '밝은 선은 파츠 색에서');
    includes(readRoot('js/racket3d.js'), "id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest'", '3D 쇼룸 텍스처 가지');
    includes(readRoot('js/racket3d.js'), "itemOf('stencil', id)", '3D 도 파츠 색에서');
    /* 공유 카드는 이 2D 페인터(drawRacket)를 그대로 씁니다 */
    includes(readRoot('js/sharecard.js'), 'RC.drawRacket', '공유 카드가 같은 2D 페인터');
    includes(readRoot('js/sharevideo.js'), 'drawRacket', '영상 카드도 같은 페인터');
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var j = readRoot(f);
      includes(j, 'STENCILS.put("cobalt_crest", 0xFF1E4FA3)', f + ' 팔레트');
      includes(j, '{"cobalt_crest", "코발트 크레스트"}', f + ' 설정창 이름');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      includes(readRoot(f), '"cobalt_crest".equals(st)', f + ' 그리기');
    });
    includes(readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java'), 'STENCIL_PRESETS.length == 13', 'Java 시험 11종');
  });

  /* ---------- 6. 버전 동기화 ---------- */
  test('v1.199 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.229.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.229.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.229.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.229.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261226-1', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.229.0', 'TWA 버전');
    eq(twa.appVersionCode, 226, 'TWA 버전 코드');
    includes(readRoot('README.md'), 'bm-v1.229.0', 'README');
    includes(readRoot('test/run.js'), "'test/v1199.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261219-1', '서비스워커 이력');
  });

  test('v1.199 배선: 로컬·라이브 점검 스크립트와 캡처 스크립트가 저장소에 있다', function () {
    if (!hasNode) return;
    var v = readRoot('test/verify-v1199.py');
    includes(v, '390, 844', '390 화면');
    includes(v, '320, 568', '320 화면');
    includes(v, 'data-spend', '소모처 목록');
    includes(v, 'data-chance-t', '남은 횟수·쿨타임');
    includes(v, 'CSP', 'CSP 위반 확인');
    includes(readRoot('test/capture-v1199.py'), 'cobalt_crest', '코발트 캡처');
  });

  /* ---------- 7. 안전 ---------- */
  test('v1.199 안전: 새 코드·문구에 실존 선수 이름과 시트 ID 가 없다', function () {
    if (!hasNode) return;
    var add = readRoot('js/ads.js') + readRoot('supabase/heart-rpc-v1.229-all.sql') + BM.ads.spendRowsHtml(hearts());
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(add, n, '실존 선수 이름'); });
    excludes(add, 'script.google.com', '시트 주소');
    excludes(add, 'AKfycb', '시트 배포 ID');
  });
})(typeof window !== 'undefined' ? window : globalThis);
