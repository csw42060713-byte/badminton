/* ============================================================
 * test/ux1216-0900.test.js — bm-v1.194.0 (2026-12-16 오전)
 *
 *   ① Day 27 코딩 팁 — 파일·역할 분리(Modularize)
 *      js/views/my.js 안에서 화면 그리기와 섞여 있던 순수 계산·요약을 js/my-logic.js 로 옮겼습니다.
 *      · 하트 한도(출석·광고 N/5·게이지 %) · 원장(적립/소모) 정리·요약 · 영구 부스트 이득
 *      · 연속 출석/후기 문구 · 비어 있는 매칭 항목 · 라켓 보유/해금 집계 · 하트 잔액 판단
 *      · 화면 결과는 예전 그대로(하트 카드 게이지·N/5·전체 내역·부스트·연속 출석 줄)
 *   ② 새 그립 '코발트 타월(cobalt_towel)' — 딥 코발트(#2356b8) · 2❤ 레어 · 타월 결 · 99품목
 *      · 2D 미니 라켓 · 공유 카드 캔버스 · 폰 바탕화면(웹 config + Java 두 벌) · 서버 가격표 1:1
 *   ③ 버전 — sw bm-v1.194.0 · app/push v1.194.0 · 3D REV 1.194.0 · TWA 1.194.0(187) · 테스트 목록
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var RC = BM.racketcustom;
  var L = BM.myLogic;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }

  var ME = 'u_1216_me';
  var CUSTOM = {
    body: 'power77', frame: 'forest', string: 'emerald_nano', grip: 'cobalt_towel',
    stencil: 'emerald_crest', charm: 'wing_tag', effect: 'fire', initial: '',
    unlocked: ['frame:forest', 'string:emerald_nano', 'grip:cobalt_towel', 'stencil:emerald_crest', 'charm:wing_tag', 'effect:fire']
  };

  /* 하트 카드에 쓰는 값 — js/domain.js heartStatus() 와 같은 모양 */
  function heartsOf(patch) {
    var h = {
      balance: 3, earned: 0, spent: 0,
      history: [], adLimit: 5, adUsedToday: 2, adRemaining: 3, adCooldownSec: 30, nextAdInSec: 0,
      canCheckIn: true, checkedInToday: false, checkinReward: 1, adReward: 1,
      matchCost: 1, giftCost: 2, checkinStreak: 4,
      streakNext: { days: 7, left: 3, label: '프레임 무료' },
      boost: { price: 3, owned: false, equipped: false, bonus: 1 }
    };
    if (patch) Object.keys(patch).forEach(function (k) { h[k] = patch[k]; });
    return h;
  }

  function stateOf(custom) {
    return {
      ready: true, mode: 'local', rows: [],
      me: {
        key: ME, nick: '승우', level: 'C조', discipline: '복식', club: '나래울',
        theme: { theme: 'th_def', avatar: '🏸', gear: { custom: custom || CUSTOM } }
      },
      data: BM.store.derive([], ME),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'my' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 캔버스 흉내 — 공유 카드 라켓 페인터가 새 그립 색을 실제로 쓰는지 봅니다 */
  function mockCanvas() {
    var log = { fills: [], strokes: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { log.fills.push(g.fillStyle); },
      stroke: function () { log.strokes.push(g.strokeStyle); },
      createLinearGradient: grad, createRadialGradient: grad,
      measureText: function (text) { return { width: String(text).length * 12 }; },
      fillText: function () {}, strokeText: function () {}, drawImage: function () {}
    };
    return { ctx: g, log: log };
  }

  /* =========================================================
   * 1. Day 27 — 계산은 js/my-logic.js, 화면은 js/views/my.js
   * ========================================================= */

  test('v1.192 모듈화: 계산·요약은 js/my-logic.js 한 곳에 있고 DOM·저장소를 만지지 않는다', function () {
    if (!hasNode) return;
    ok(exists('js/my-logic.js'), '새 파일');
    var src = readRoot('js/my-logic.js');
    includes(src, 'BM.myLogic = {', '한 이름으로 내보낸다');
    ['heartLimits', 'ledgerRows', 'ledgerSummary', 'boostGain', 'boostGainText',
      'streakText', 'reviewLikeText', 'missingFields', 'racketCollection', 'afford'].forEach(function (k) {
        includes(src, k, k + ' 내보내기');
        eq(typeof L[k], 'function', k + ' 함수');
      });
    /* 바깥을 만지지 않는 순수 파일 — 화면·저장·광고·통신은 여기 없습니다 */
    excludes(src, 'document.', 'DOM 없음');
    excludes(src, 'localStorage', '저장소 없음');
    excludes(src, 'BM.ads', '광고 상태 없음');
    excludes(src, 'innerHTML', 'HTML 없음');
    excludes(src, 'fetch(', '통신 없음');
  });

  test('v1.192 모듈화: js/views/my.js 는 계산을 L 에게 맡기고 옮긴 본문을 다시 갖고 있지 않다', function () {
    if (!hasNode) return;
    var my = readRoot('js/views/my.js');
    includes(my, 'var L = BM.myLogic || {};', '계산 파일을 쓴다');
    includes(my, 'var lim = L.heartLimits(hearts);', '하트 한도');
    includes(my, 'var histSum = L.ledgerSummary(hearts.history);', '원장 요약');
    includes(my, 'var recent = L.ledgerRows(hearts.history, 3);', '최근 내역');
    includes(my, 'var g = L.boostGain(hearts);', '부스트 이득');
    includes(my, 'return L.streakText(hearts);', '연속 출석 문구');
    includes(my, 'return L.reviewLikeText(hearts);', '후기 좋아요 문구');
    includes(my, 'return L.missingFields({', '비어 있는 항목');
    includes(my, 'var money = L.afford(have, d.price);', '잔액 판단');
    includes(my, 'L.racketCollection(RC.customOf((state && state.me) || {}), RC)', '라켓 집계');
    /* 옮긴 계산 본문은 my.js 에 남아 있지 않다(같은 규칙이 두 곳에 있으면 또 갈라집니다) */
    excludes(my, 'function boostGain(', '부스트 계산 본문 없음');
    excludes(my, 'function boostGainText(', '부스트 문구 본문 없음');
    excludes(my, '출석을 이어 가면 3·7·14일 꾸미기', '연속 출석 문구 본문 없음');
    excludes(my, 'missing.push(', '비어 있는 항목 판정 본문 없음');
  });

  test('v1.192 모듈화: 새 파일이 index.html·서비스워커·테스트 목록에 빠짐없이 들어 있다', function () {
    if (!hasNode) return;
    var html = readRoot('index.html');
    var iLogic = html.indexOf('js/my-logic.js');
    var iMy = html.indexOf('js/views/my.js');
    ok(iLogic > 0, 'index.html 스크립트');
    ok(iMy > iLogic, 'views/my.js 보다 먼저');
    includes(readRoot('sw.js'), "  './js/my-logic.js',", '프리캐시 목록');
    includes(readRoot('test/run.js'), "'js/my-logic.js', 'js/views/my.js'", '테스트 로드 순서');
  });

  /* =========================================================
   * 2. 옮긴 계산 — 값이 예전 그대로인지 하나씩
   * ========================================================= */

  test('v1.192 하트 한도: 오늘 광고 2/5 → 40% · 남은 3회 · 다음 광고까지 N초', function () {
    var lim = L.heartLimits(heartsOf());
    eq(lim.adPct, 40, '게이지 40%');
    eq(lim.adStat, '2/5', '오늘 광고 칸');
    eq(lim.adLeft, 3, '남은 3회');
    eq(lim.adDone, false, '아직 남음');
    eq(lim.checkedInToday, false, '출석 전');
    eq(lim.canCheckIn, true, '출석 가능');
    eq(lim.checkinReward, 1, '출석 +1');
    /* 예전 하트 카드 그대로 — adLimit 이 없는 옛 상태는 0% */
    eq(L.heartLimits({ adUsedToday: 3 }).adPct, 0, 'adLimit 없으면 0%');
    eq(L.heartLimits(heartsOf({ adUsedToday: 5 })).adDone, true, '5/5면 다 씀');
    eq(L.heartLimits(heartsOf({ adUsedToday: 5 })).adLeft, 0, '남은 0회');
    eq(L.heartLimits(heartsOf({ nextAdInSec: 12.4 })).nextAdInSec, 13, '남은 초는 올림');
    eq(L.heartLimits(null).adStat, 'undefined/undefined', '값이 없어도 멈추지 않는다');
  });

  test('v1.192 하트 원장: 그릴 수 있는 줄만 골라 3줄, 적립·소모 합계를 센다', function () {
    var hist = [
      { label: '광고', delta: 2, kind: 'ad', at: '2026-12-16 09:00' },
      null,
      { label: '테마', delta: -1, kind: 'theme', at: '2026-12-15 20:00' },
      { label: '출석', delta: 1, kind: 'checkin', at: '2026-12-15 08:00' },
      { label: '안내', delta: 0, kind: 'note', at: '2026-12-14 08:00' }
    ];
    var rows = L.ledgerRows(hist, 3);
    eq(rows.length, 3, '3줄만');
    eq(rows[0].label, '광고', '최신 순서 그대로');
    eq(rows[1].label, '테마', 'null 은 건너뛴다');
    eq(L.ledgerRows(hist).length, 4, 'null 만 빠진다');
    eq(L.ledgerRows(null, 3).length, 0, '내역이 없으면 빈 목록');
    var sum = L.ledgerSummary(hist);
    eq(sum.count, 4, '건수');
    eq(sum.earned, 3, '얻은 하트');
    eq(sum.spent, 1, '쓴 하트');
    eq(sum.net, 2, '순이득');
    eq(sum.earnCount, 2, '적립 줄');
    eq(sum.spendCount, 1, '소모 줄');
    eq(L.ledgerSummary(null).count, 0, '없으면 0');
  });

  test('v1.192 하트 카드: 게이지·N/5·전체 내역·최근 3줄이 예전 그대로 그려진다', function () {
    var hist = [];
    for (var i = 0; i < 6; i++) hist.push({ label: '광고', delta: 1, kind: 'ad', at: '2026-12-16 09:0' + i });
    var html = BM.views.my.heartCard(heartsOf({ history: hist }));
    includes(html, 'width:40%', '게이지 40%');
    includes(html, '<strong data-ad-stat>2/5</strong>', '오늘 광고 2/5');
    includes(html, '전체 내역 6건 보기', '전체 건수');
    eq((html.match(/class="ledger__k/g) || []).length, 3, '최근 3줄만');
    includes(html, '+1 · 하루 1회', '출석 보상');
    /* 내역이 3건 이하면 전체 내역 단추는 서지 않는다 */
    var small = BM.views.my.heartCard(heartsOf({ history: hist.slice(0, 3) }));
    excludes(small, '전체 내역', '3건 이하면 단추 없음');
  });

  test('v1.192 부스트: 출석·광고 +1→+2 · 하루 최대 +12개 문구가 규칙값 그대로', function () {
    var g = L.boostGain(heartsOf());
    eq(g.checkin, 1, '출석 1');
    eq(g.checkinTo, 2, '출석 2');
    eq(g.ad, 1, '광고 1');
    eq(g.adTo, 2, '광고 2');
    /* 2026-12-23 아침 점검 ③ — cap 은 부스트를 켰을 때의 하루 상한(출석 2 + 광고 2×5 = 12) */
    eq(g.cap, 12, '하루 최대 12');
    eq(g.extra, 6, '부스트로 더 받는 몫 6');
    eq(L.boostGainText(heartsOf()), '출석 +1→+2 · 광고 +1→+2 · 하루 최대 +12개', '한 줄 문구');
    var on = L.boostGain(heartsOf({ boost: { bonus: 2, owned: true, equipped: true, price: 3 } }));
    eq(on.checkinTo, 3, '보너스 2면 +3');
    eq(on.cap, 18, '하루 최대 3 + 3×5 = 18');
    var html = BM.views.my.heartCard(heartsOf());
    includes(html, '출석 +1→+2', '카드 안 문구');
    includes(html, '하루 최대 +12개', '카드 안 상한');
  });

  test('v1.192 연속 출석·후기 좋아요 문구가 예전 그대로', function () {
    eq(L.streakText({ checkinStreak: 0 }), '출석을 이어 가면 3·7·14일 꾸미기와 30일 챔피언 배지가 무료로 열려요', '출석 전');
    eq(L.streakText({ checkinStreak: 4, streakNext: { days: 7, left: 3, label: '프레임 무료' } }),
      '4일 연속 출석 중 · 7일까지 3일 (프레임 무료)', '연속 중');
    eq(L.streakText({ checkinStreak: 9, streakNext: { days: 30, left: 21, label: '챔피언 배지' } }),
      '9일 연속 출석 중 · 30일까지 21일 (배지 무료)', '배지도 배지로');
    eq(L.streakText({ checkinStreak: 30 }), '30일 연속 출석 중 · 열 수 있는 꾸미기를 모두 받았어요', '다 받음');
    eq(L.reviewLikeText({ reviewLike: { today: 1, perDay: 3 } }), '내 체육관 후기 ❤️ 좋아요 = 하트 +1 · 오늘 1/3', '오늘 1/3');
    includes(L.reviewLikeText({ reviewLike: { today: 3, perDay: 3 } }), '오늘 3개로 다 찼어요', '다 참');
    includes(L.reviewLikeText({}), '오늘 0/3', '값이 없으면 0/3');
    /* 화면 함수도 같은 문구를 쓴다(테스트·다른 화면이 부르는 이름 유지) */
    eq(BM.views.my.streakLine({ checkinStreak: 0 }), L.streakText({ checkinStreak: 0 }), 'streakLine 그대로');
  });

  test('v1.192 매칭 빈 항목·잔액 판단이 예전 그대로', function () {
    eq(L.missingFields({}).join(','), '실력,종목,성별,플레이 스타일,활동 지역,체육관', '모두 비면 여섯');
    eq(L.missingFields({ level: 'C조', discipline: '복식', gender: '비공개', style: '공격형', region: '서울', club: '나래울' }).join(','),
      '성별', '성별 비공개만 남음');
    eq(L.missingFields({ level: 'C조', discipline: '복식', gender: '남성', style: '공격형', region: '서울', club: '나래울' }).length, 0, '다 채움');
    var st = stateOf();
    st.me.gender = '비공개';
    includes(BM.views.my.missingOf(st).join(','), '성별', '화면 함수도 같은 판단');
    var a = L.afford(3, 5);
    eq(a.have, 3, '가진 하트');
    eq(a.short, 2, '모자란 만큼');
    eq(a.ok, false, '아직 모자람');
    eq(L.afford(5, 5).ok, true, '딱 맞으면 열 수 있다');
    eq(L.afford(undefined, 2).short, 2, '값이 없으면 0으로');
  });

  test('v1.192 라켓 집계: 99품목 중 기본 7개 · 코발트 타월을 열면 8개 · 남은 하트 합계', function () {
    var base = L.racketCollection(RC.blankCustom(), RC);
    eq(base.total, 109, '앱 100품목');
    eq(base.owned, 7, '기본 파츠·바디·모션 무료분');
    eq(base.locked, 102, '아직 잠긴 수');
    eq(base.hearts, 270, '다 열려면 필요한 하트 합계');
    eq(base.bySlot.grip.total, 23, '그립 23종');
    eq(base.bySlot.motion.total, 5, '모션 5종');
    eq(base.bySlot.body.total, 4, '바디 4종');
    var open = L.racketCollection({ unlocked: ['grip:cobalt_towel'] }, RC);
    eq(open.owned, 8, '코발트 타월을 열면 8개');
    eq(open.hearts, 268, '남은 하트는 2개 줄어든다');
    var all = L.racketCollection({ unlocked: [] }, null);
    eq(all.total, 109, 'RC 를 넘기지 않아도 BM.racketcustom 을 쓴다');
    eq(L.racketCollection(RC.blankCustom(), null).total, 109, '같은 값');
  });

  test('v1.192 MY 첫 화면: 게임 입구 아래에 라켓 파츠 한 줄이 서고, 다 모으면 그렇게 말한다', function () {
    var html = BM.views.my.render(stateOf());
    includes(html, 'data-racket-col="13/109"', '몇 개 중 몇 개');
    includes(html, '내 라켓 파츠 <b>13</b>/109 보유', '보유 줄');
    includes(html, '다 열려면 하트 <b>258개</b>', '남은 하트');
    var iGame = html.indexOf('class="gameentry"');
    var iCol = html.indexOf('data-racket-col');
    var iGear = html.indexOf('data-region="gear"');
    ok(iGame > 0 && iCol > iGame, '게임 입구 다음');
    ok(iGear > iCol, '라켓 카드보다 위');
    /* 게임 입구의 글자·읽어 주는 이름은 예전 그대로 */
    includes(html, '내 라켓 그대로 · SMASH RALLY 3D', '한 줄 설명 그대로');
    includes(html, 'aria-label="지금 입은 내 라켓으로 3D 배드민턴 게임 치러 가기"', '읽어 주는 이름 그대로');
    /* 다 모은 사람에게는 남은 하트 대신 완료 한 줄 */
    var full = BM.views.my.render(stateOf({ body: 'power77' }));
    includes(full, '내 라켓 파츠', '줄은 그대로');
    var allOwned = { unlocked: [] };
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { if (!it.free) allOwned.unlocked.push(slot + ':' + it.id); });
    });
    Object.keys(RC.BODIES).forEach(function (id) { if (!RC.BODIES[id].free) allOwned.unlocked.push('body:' + id); });
    var col = L.racketCollection(allOwned, RC);
    eq(col.locked, 0, '모두 열림');
    var done = BM.views.my.render(stateOf(allOwned));
    includes(done, '를 모두 모았어요', '완료 문구');
    excludes(done, '다 열려면 하트', '남은 하트 줄은 사라진다');
  });

  /* =========================================================
   * 3. 새 그립 — 코발트 타월(cobalt_towel)
   * ========================================================= */

  test('v1.192 코발트 타월: 딥 코발트(#2356b8) · 2❤ 레어 · 타월 결 · 그립 21번째', function () {
    var list = RC.itemsOf('grip');
    eq(list.length, 23, '그립 23종');
    var it = RC.itemOf('grip', 'cobalt_towel');
    ok(!!it, 'cobalt_towel 실재');
    eq(it.name, '코발트 타월', '이름');
    eq(it.color, '#2356b8', '딥 코발트');
    eq(it.heart, 2, '하트 2개');
    eq(it.rarity, 'rare', '레어');
    eq(it.weave, 'towel', '타월 결');
    includes(it.note || '', '코발트', '특징 한 줄');
    eq(list[list.length - 2].id, 'crimson_towel', '크림슨 타월은 그 앞(bm-v1.218.0)');
    eq(list[list.length - 1].id, 'emerald_towel', '맨 끝은 bm-v1.231.0 에메랄드 타월');
    eq(RC.priceOf('grip', 'cobalt_towel'), 2, '가격 2❤');
    eq(RC.colorOf('grip', 'cobalt_towel'), '#2356b8', '대표색');
    eq(RC.isUnlocked(RC.blankCustom(), 'grip', 'cobalt_towel'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] }).grip, 'cobalt_towel', '연 뒤에는 입을 수 있다');
    eq(RC.normalizeCustom({ grip: 'cobalt_towel' }).grip, 'black', '안 열었으면 기본 그립으로');
    /* 기존 그립 보호 */
    eq(RC.priceOf('grip', 'mintcushion'), 2, '민트 쿠션 그대로');
    eq(RC.itemOf('grip', 'towel').weave, 'towel', '타월 베이지 결 그대로');
  });

  test('v1.192 코발트 타월 2D: 미니 라켓(SVG)과 공유 카드 캔버스가 같은 코발트로 그린다', function () {
    var svg = RC.svg({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] });
    includes(svg, '#2356b8', 'SVG 코발트');
    var plain = RC.svg({ grip: 'black' });
    ok(svg.length > 0 && plain.length > 0, '둘 다 그려진다');
    var cv = mockCanvas();
    RC.drawRacket(cv.ctx, 200, 240, 320, { grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    ok(cv.log.fills.indexOf('#2356b8') >= 0 || cv.log.strokes.indexOf('#2356b8') >= 0, '캔버스 코발트');
    eq(cv.ctx.globalAlpha, 0.99, '그리기 뒤 알파 복구');
  });

  test('v1.192 코발트 타월 바탕화면: 웹 config 와 Java 두 벌(팔레트·결·설정 목록)이 함께 안다', function () {
    var W = BM.wallpaper;
    var me = { theme: { gear: { custom: RC.normalizeCustom({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] }) } } };
    var cfg = W.configOf({ me: me }, 'spin');
    eq(cfg.grip, 'cobalt_towel', '설정에 cobalt_towel');
    eq(cfg.gripColor, '#2356b8', '같은 코발트 대표색');
    if (!hasNode) return;
    ['android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'GRIPS.put("cobalt_towel", 0xFF2356B8);', f + ' 팔레트');
      includes(java, 'GRIP_WEAVE.put("cobalt_towel", "towel");', f + ' 타월 결');
      includes(java, '{"cobalt_towel", "코발트 타월"}', f + ' 설정 목록');
      /* 웹과 Java 목록 순서가 같아야 같은 자리에서 찾습니다 */
      var at = java.indexOf('GRIP_PRESETS = {');
      var order = at >= 0 ? java.slice(at, java.indexOf('};', at)) : '';
      ok(order.length > 50, f + ' 그립 목록 블록');
      RC.itemsOf('grip').forEach(function (it) { includes(order, '"' + it.id + '"', f + ' 순서 ' + it.id); });
    });
  });

  test('v1.192 가격표: supabase/heart-rpc-v1.196-all.sql(99품목)이 앱 가격표와 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'grip:cobalt_towel' then 2", '서버 가격 2❤');
    includes(sql, "when 'grip:mintcushion' then 2", '지난 그립 가격 그대로');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, 'bm_racket_price 본문');
    var db = {};
    (m[0].match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    eq(Object.keys(app).length, 109, '앱 99품목');
    eq(Object.keys(db).length, 109, '서버 99품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 남겨 둡니다(되돌리기 쉽게) */
    ok(readRoot('supabase/heart-rpc-v1.188-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 유지');
  });

  /* =========================================================
   * 4. 버전
   * ========================================================= */

  test('v1.192 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시(CSS 변경 없음)');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1216-0900.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
