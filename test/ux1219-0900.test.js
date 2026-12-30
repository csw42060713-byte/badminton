/* ============================================================
 * test/ux1219-0900.test.js — bm-v1.214.0 (2026-12-19 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) 하트 상태를 한곳에서만 셉니다 — js/ads.js heartSummary(storeOrHearts[, nowMs])가
 *        잔액 · 매칭 수락 비용 · 남은 광고 횟수 · 출석 가능 여부 · 남은 무료 횟수/하트 ·
 *        지금 광고 가능 여부 · 쿨타임 · canAfford(n) · shortOf(n) 을 한 벌로 돌려줍니다(Day 30).
 *     2) 매칭 탭(hearts.balance 7곳) · MY 하트 카드 · 라켓 꾸미기 · 충전 시트가 각자 숫자를 세지 않고
 *        이 하나만 읽습니다(같은 하트를 두 화면이 다르게 말하지 않음).
 *     3) bm-v1.199.0~v1.200.0 기능(하트 시트 적립·소모처·쿨타임, AI 드라이브·엘보 카드, 코발트 크레스트)은 그대로.
 *     4) 커스텀 라켓 새 참 '코발트 윙(cobalt_wing)' — 짙은 코발트 #1e4fa3 · 아이스 실버 #e8f3ff · 2❤ 레어.
 *        2D 미니 라켓(SVG)·캔버스 공유 카드·3D 쇼룸·폰 바탕화면(Java 두 벌)까지 반영해
 *        파츠 99 + 바디 4 = 109품목, supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1.
 *     5) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
 *     6) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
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

  /* 하트 원장 한 벌 — 잔액 5 · 출석 가능 · 광고 2/5 사용 · 쿨타임 8초 */
  var NOW = 1797639000000;   /* 2026-12-19 09:30 KST 무렵의 고정 시각(시계에 기대지 않게) */
  function hearts(over) {
    var h = {
      balance: 5, checkinReward: 1, canCheckIn: true, checkedInToday: false,
      adReward: 1, adLimit: 5, adUsedToday: 2, adCooldownSec: 30, nextAdAt: NOW + 8000,
      matchCost: 2, giftCost: 1
    };
    Object.keys(over || {}).forEach(function (k) { h[k] = over[k]; });
    return h;
  }
  function sum(over, now) { return BM.ads.heartSummary(hearts(over), now == null ? NOW : now); }

  /* ---------- 1. 한곳에서 세는 하트 상태 ---------- */
  test('12-19 09시 하트: heartSummary 가 잔액·매칭 비용·남은 광고·출석·남은 무료 횟수/하트를 한 벌로 준다', function () {
    var s = sum();
    eq(s.balance, 5, '잔액');
    eq(s.matchCost, 2, '매칭 수락 비용(HEART_RULES.MATCH_COST)');
    eq(s.giftCost, 1, '하트 선물 비용(HEART_RULES.GIFT_COST)');
    eq(s.adRemaining, 3, '남은 광고 3회(5-2)');
    eq(s.canCheckIn, true, '오늘 출석 아직');
    eq(s.freeChancesLeft, 4, '남은 무료 적립 4회(출석 1 + 광고 3)');
    eq(s.freeHeartsLeft, 4, '남은 무료 하트 4개');
  });

  test('12-19 09시 하트: 쿨타임·지금 광고 가능 여부는 지금 시각으로 다시 센다', function () {
    var s = sum();
    eq(s.cooldownLeft, 8, '다음 광고까지 8초');
    eq(s.canWatchAd, false, '쿨타임 중에는 광고 불가');
    var later = sum({}, NOW + 9000);
    eq(later.cooldownLeft, 0, '9초 뒤 쿨타임 끝');
    eq(later.canWatchAd, true, '쿨타임이 끝나면 광고 가능');
    var none = sum({ adUsedToday: 5 });
    eq(none.adRemaining, 0, '오늘 몫을 다 씀');
    eq(none.canWatchAd, false, '남은 횟수가 없으면 쿨타임과 무관하게 불가');
  });

  test('12-19 09시 하트: canAfford(n) · shortOf(n) 이 같은 잔액으로 답한다', function () {
    var s = sum();
    eq(s.canAfford(2), true, '2개는 낼 수 있다');
    eq(s.canAfford(5), true, '딱 맞아도 낼 수 있다');
    eq(s.canAfford(6), false, '6개는 못 낸다');
    eq(s.shortOf(6), 1, '1개 부족');
    eq(s.shortOf(2), 0, '모자라지 않으면 0');
    eq(s.canAfford(), true, '값을 안 주면 매칭 비용(2)으로 본다');
    eq(sum({ balance: 0 }).canAfford(), false, '잔액 0이면 매칭 불가');
  });

  test('12-19 09시 하트: store · state · hearts 객체 어느 것을 넣어도 같은 값', function () {
    var h = hearts();
    var state = { data: { hearts: h } };
    var store = { state: state };
    eq(BM.ads.heartSummary(store, NOW).balance, 5, 'store');
    eq(BM.ads.heartSummary(state, NOW).balance, 5, 'state');
    eq(BM.ads.heartSummary(h, NOW).balance, 5, 'hearts');
    eq(BM.ads.heartSummary(null, NOW).balance, 0, '아무것도 없으면 0(화면이 멈추지 않음)');
    eq(BM.ads.summary, BM.ads.heartSummary, 'summary 이름도 같은 함수');
    /* 규칙값을 넘기지 않은 상태 객체도 기본 규칙으로 계산 */
    var bare = BM.ads.heartSummary({ balance: 4 }, NOW);
    eq(bare.matchCost, BM.domain.HEART_RULES.MATCH_COST, '매칭 비용은 규칙값');
    eq(bare.giftCost, BM.domain.HEART_RULES.GIFT_COST, '선물 비용은 규칙값');
  });

  test('12-19 09시 하트: 오늘 몫을 다 쓴 날·출석까지 한 날도 사실대로(0 · 0 · 불가)', function () {
    var d = sum({ balance: 0, adUsedToday: 5, canCheckIn: false, checkedInToday: true });
    eq(d.canWatchAd, false, '광고 불가');
    eq(d.canCheckIn, false, '출석 완료');
    eq(d.freeChancesLeft, 0, '남은 적립 0회');
    eq(d.freeHeartsLeft, 0, '남은 무료 하트 0개');
    eq(d.shortOf(9), 9, '9개까지 9개 부족');
  });

  /* ---------- 2. 화면은 그 한 벌만 읽는다 ---------- */
  test('12-19 09시 화면: 매칭 탭은 hearts.balance 를 직접 읽지 않고 heartSummaryOf 하나만 쓴다', function () {
    if (!hasNode) return;
    var m = readRoot('js/views/matching.js');
    includes(m, 'function heartSummaryOf(', '한곳 요약 헬퍼');
    includes(m, 'BM.ads.heartSummary(src)', 'ads 의 summary 를 그대로');
    excludes(m, 'var balance = hearts.balance || 0;', '프로필 시트에서 잔액을 따로 세지 않음');
    excludes(m, 'hearts.balance', '매칭 파일에 hearts.balance 직접 참조 0');
    includes(m, "수락하면 <b>보낸 분</b> 하트 ' + cost + '개 차감", '상단 내 카드 안내는 summary 값으로 만든다');
    /* 2026-12-29 저녁 점검 ② — 목록 카드마다 반복하던 비용 문구는 걷어 냈습니다 */
    excludes(m, "'수락 시 하트 ' + hb.cost", '카드 반복 문구 없음');
  });

  test('12-19 09시 화면: MY 하트 카드·미리보기 시트도 summary 값만 쓴다', function () {
    if (!hasNode) return;
    var my = readRoot('js/views/my.js');
    includes(my, 'BM.ads.heartSummary(hearts)', 'liveHearts 가 summary 를 부른다');
    includes(my, 'var sum = liveHearts(hearts);', '하트 카드가 sum 한 벌을 받는다');
    includes(my, '<span class="heartchip">' + "' + sum.balance + '" + '</span>', '칩 숫자 = summary 잔액');
    includes(my, '<strong>' + "' + sum.balance + '" + '</strong><span>잔액</span>', '잔액 칸 = summary 잔액');
    includes(my, '!sum.canWatchAd', '광고 버튼 잠금 = summary');
    includes(my, '!sum.canCheckIn', '출석 버튼 잠금 = summary');
    excludes(my, '<strong>' + "' + hearts.balance + '" + '</strong>', '예전 hearts.balance 칸 없음');
    includes(my, 'L.afford(have, d.price)', '부족 계산은 my-logic 한 곳');
  });

  test('12-19 09시 화면: 충전 시트·라켓 꾸미기도 summary 만 읽는다', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, 'function live() { return heartSummary(hearts()); }', '시트의 live = summary');
    includes(ads, 'function heartsOf(src) {', 'store·state·hearts 를 모두 받는다');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'BM.ads.heartSummary(state).balance', '하트 잔액 = summary');
    includes(rc, 'return BM.ads.heartSummary(state);', '광고 상태 = summary');
  });

  test('12-19 09시 화면: 하트 카드·매칭 카드 숫자가 summary 잔액과 같다(화면 함수 직접 호출)', function () {
    if (!hasNode) return;
    var h = hearts();
    var card = BM.views.my.heartCard(h);
    includes(card, '>' + '5' + '<', '하트 칩 5');
    includes(card, '2/5', '오늘 광고 사용/한도');
    includes(card, '오늘 3/5회 남음', '남은 횟수(요약과 같은 셈)');
    includes(card, '하트 3개로 한 번 열면', '영구 부스트 줄 그대로');
  });

  test('12-19 09시 보존: v1.199.0 하트 시트(적립 2줄·소모처 3곳·남은 적립 줄)와 v1.200.0 AI 카드가 그대로', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, 'var EARN_ROWS = [', '적립 줄 배열');
    includes(ads, 'var SPEND_ROWS = [', '소모처 배열');
    includes(ads, 'data-chance-t', '남은 적립 줄 1초 갱신');
    includes(ads, 'function chanceMeterText', '남은 횟수·쿨타임 한 줄');
    includes(ads, "if (kind === 'checkin') {", '출석 흐름');
    includes(ads, "if (kind === 'ad' || kind === 'ad-fill') {", '광고 흐름');
    includes(ads, 'txId', '중복 적립 차단');
    var ai = readRoot('js/ai.js');
    includes(ai, 'driveBackhandGuide', '드라이브·백핸드 전환 카드');
    includes(ai, 'backhandElbowGuide', '백핸드 엘보 카드');
    includes(readRoot('js/racketcustom.js'), "id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest'", '코발트 크레스트 그리기');
  });

  /* ---------- 3. 코발트 윙 ---------- */
  test('12-19 09시 코발트 윙: 참 11번째 · #1e4fa3 / #e8f3ff · 2❤ 레어', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var list = RC.itemsOf('charm');
    eq(list.length, 13, '참 13종');
    var it = list[list.length - 3];
    eq(it.id, 'cobalt_wing', '코발트 윙(뒤에 크림슨 윙·에메랄드 윙이 더해짐)');
    eq(list[list.length - 4].id, 'wing_tag', '에메랄드 윙 바로 뒤');
    eq(list[list.length - 2].id, 'crimson_wing', '그 뒤가 크림슨 윙');
    eq(list[list.length - 1].id, 'emerald_wing', '맨 끝은 에메랄드 윙(emerald_wing)');
    eq(it.name, '코발트 윙', '이름');
    eq(it.color, '#1e4fa3', '짙은 코발트');
    eq(it.color2, '#e8f3ff', '아이스 실버');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(RC.priceOf('charm', 'cobalt_wing'), 2, '가격표 2❤');
    eq(RC.isUnlocked(RC.blankCustom(), 'charm', 'cobalt_wing'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ charm: 'cobalt_wing', unlocked: ['charm:cobalt_wing'] }).charm, 'cobalt_wing',
      '연 뒤에는 입을 수 있다');
    eq(RC.normalizeCustom({ charm: 'cobalt_wing' }).charm, 'none', '안 열었으면 기본(없음)으로');
  });

  test('12-19 09시 코발트 윙: 2D 미니 라켓(SVG)이 태그·깃 두 색을 함께 그린다', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var svg = RC.svg({ charm: 'cobalt_wing', unlocked: ['charm:cobalt_wing'] });
    includes(svg, '#1e4fa3', '코발트 태그');
    includes(svg, '#e8f3ff', '아이스 실버 깃');
    includes(svg, '#0e2a5c', '코발트 태그 테두리(짙은 남색)');
    excludes(svg, '#0e4534', '에메랄드 테두리를 쓰지 않는다');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "if (id === 'wing_tag' || id === 'cobalt_wing' || id === 'crimson_wing' || id === 'emerald_wing') {", 'SVG 가지');
    includes(rc, "} else if (ch === 'wing_tag' || ch === 'cobalt_wing' || ch === 'crimson_wing' || ch === 'emerald_wing') {", '캔버스(공유 카드) 가지');
    includes(rc, "var wingEdgeC = ch === 'cobalt_wing' ? '#0e2a5c' : ch === 'crimson_wing' ? '#5e0f14' : '#0e4534';", '캔버스 테두리 색');
    includes(rc, "if (kind === 'wing_tag' || kind === 'cobalt_wing' || kind === 'crimson_wing' || kind === 'emerald_wing') {", '소프트웨어 3D 태그');
    includes(rc, "if (c.charm === 'wing_tag' || c.charm === 'cobalt_wing' || c.charm === 'crimson_wing' || c.charm === 'emerald_wing') {", '소프트웨어 3D 깃');
    includes(rc, "c.charm === 'cobalt_wing' ? '#0e2a5c'", '소프트웨어 3D 테두리 색');
  });

  test('12-19 09시 코발트 윙: 3D 쇼룸이 같은 깃 모양에 파츠 두 색을 쓴다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "look.charm.id === 'wing_tag' || look.charm.id === 'cobalt_wing' || look.charm.id === 'crimson_wing'", '3D 참 가지');
    includes(r3, 'var wingWhite3 = look.charm.color2', '깃 색은 파츠 보조색');
    includes(r3, "charm: { id: c.charm, color: charmIt.color || '#f2c14e', color2: charmIt.color2 || '' }",
      '참 두 색을 3D 로 넘긴다');
  });

  test('12-19 09시 코발트 윙: 폰 바탕화면 Java 두 벌에 팔레트·설정창 이름·그리기·깃 색', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var j = readRoot(f);
      includes(j, 'CHARMS.put("cobalt_wing", 0xFF1E4FA3);', f + ' 팔레트');
      includes(j, '{"cobalt_wing", "코발트 윙"}', f + ' 설정창 이름');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var j = readRoot(f);
      includes(j, '"wing_tag".equals(id) || "cobalt_wing".equals(id) || "crimson_wing".equals(id)', f + ' 그리기 가지');
      includes(j, 'int feather = "crimson_wing".equals(id) ? 0xFFFFE4E6', f + ' 깃 색');
      includes(j, 'int tagEdge = "crimson_wing".equals(id) ? 0xFF5E0F14', f + ' 테두리 색');
    });
    includes(readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java'),
      'CHARM_PRESETS.length == 13', 'Java 시험 11종');
  });

  test('12-19 09시 109품목: 앱(파츠 99 + 바디 4)과 서버 가격표가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 98(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'charm:cobalt_wing' then 2", '서버 가격 2❤');
    var app = {}, db = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 109, '앱 109품목');
    eq(Object.keys(db).length, 109, '서버 109품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    ok(readRoot('supabase/heart-rpc-v1.199-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 유지');
  });

  /* ---------- 4. 버전 ---------- */
  test('12-19 09시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.236.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.236.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.236.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.236.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261230-2', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.236.0', 'TWA 버전');
    eq(twa.appVersionCode, 233, 'TWA 버전 코드');
    includes(readRoot('README.md'), 'bm-v1.236.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1219-0900.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261219-1', '서비스워커 이력');
  });

  test('12-19 09시 배선: 로컬·라이브 점검 스크립트가 저장소에 있다', function () {
    if (!hasNode) return;
    var v = readRoot('test/verify-v1201.py');
    includes(v, '390, 844', '390 화면');
    includes(v, '320, 568', '320 화면');
    includes(v, 'heartSummary', '하트 한곳 요약 점검');
    includes(v, 'cobalt_wing', '코발트 윙 점검');
    includes(v, 'CSP', 'CSP 위반 확인');
  });
})(typeof window !== 'undefined' ? window : globalThis);
