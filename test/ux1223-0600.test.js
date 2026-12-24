/* ============================================================
 * test/ux1223-0600.test.js — 2026-12-23 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 코트 점수판 — 보기 방향을 바꿔도 팀 순서가 뒤집히지 않는다
 *      · 세로는 상대(위)·내 팀(아래), 가로는 내 팀(왼쪽)·상대(오른쪽)이라
 *        ⇄ 코트 교대를 누르지 않아도 방향을 바꾸면 두 팀 자리가 바뀌었습니다.
 *      · 이제 두 방향 모두 '내 팀 → 상대'(세로=위→아래 · 가로=왼쪽→오른쪽)가 기본이고,
 *        ⇄ 코트 교대를 누른 상태에서만 '상대 → 내 팀'으로 바뀝니다.
 *   ② 코트 점수판 — 보기 전환 버튼 글자가 '누르면 될 모습'을 말합니다
 *      · 세로 상태: '가로로 보기' (aria-label·title·글자 모두) / 가로 상태: '세로로 보기'
 *      · 지금 가로 보기로 켜져 있다는 표시는 aria-pressed 대신 is-on 클래스로 줍니다.
 *   ③ MY › 하트 — 영구 하트 부스트 '하루 최대'가 실제 상한과 맞습니다
 *      · 예전 cap 은 부스트로 더 받는 몫(1 × (1 + 광고 5회) = 6)만 세어 '하루 최대 +6개'로
 *        보였고, 바로 위 '출석 +1→+2 · 광고 +1→+2'와 합치면 어긋나 보였습니다.
 *      · 이제 cap = 출석 1회(부스트 포함) + 하루 광고 한도 × 광고 1회(부스트 포함)
 *        = 2 + 2×5 = 12개. HEART_RULES 에서 계산하므로 규칙이 바뀌면 문구도 따라갑니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var L = BM.myLogic;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = 'u_1223_me';

  function SB() { return BM.scoreboard.create({ mode: 21, type: '복식', partner: '민호', rival: '지호' }); }
  function html(st, opts) { return BM.views.log.scoreboardHtml(st, opts); }
  function aFirst(h) { return h.indexOf('data-sb-point="a"') < h.indexOf('data-sb-point="b"'); }
  function between(h, from, to) {
    var i = h.indexOf(from), j = h.indexOf(to, i + from.length);
    return (i >= 0 && j > i) ? h.slice(i, j + to.length) : '';
  }

  /* =========================================================
   * ① 팀 순서 — 방향과 상관없이 코트 교대만 바꾼다
   * ========================================================= */

  test('12-23 ① 점수판: 세로 보기 기본은 내 팀(위) → 상대 팀(아래)', function () {
    var port = html(SB(), { land: false, swap: false });
    ok(aFirst(port), '내 팀이 먼저(위)');
    ok(port.indexOf('data-sb-point="a"') >= 0 && port.indexOf('data-sb-point="b"') >= 0, '두 카드 모두');
    includes(port, 'data-sb-view="port"', '세로 표시');
  });

  test('12-23 ① 점수판: 가로 보기 기본은 내 팀(왼쪽) → 상대 팀(오른쪽) 그대로', function () {
    var land = html(SB(), { land: true, swap: false });
    ok(aFirst(land), '내 팀이 먼저(왼쪽)');
    includes(land, 'data-sb-view="land"', '가로 표시');
    includes(land, 'sb__tag--mine', '가로 내 팀 배지');
    includes(land, 'sb__tag--rvl', '가로 상대 팀 배지');
  });

  test('12-23 ① 점수판: 방향을 바꿔도(세로↔가로) 코트 교대 전이면 두 팀 순서가 같다', function () {
    var st = SB();
    var port = html(st, { land: false, swap: false });
    var land = html(st, { land: true, swap: false });
    eq(aFirst(port), true, '세로 기본: 내 팀 먼저');
    eq(aFirst(land), true, '가로 기본: 내 팀 먼저');
    /* 두 방향에서 먼저 오는 카드의 data-sb-point 가 같다 — 방향 전환만으로 자리가 바뀌지 않는다 */
    var p1 = (port.match(/data-sb-point="([ab])"/) || [])[1];
    var l1 = (land.match(/data-sb-point="([ab])"/) || [])[1];
    eq(p1, 'a', '세로 먼저 오는 카드 = 내 팀(a)');
    eq(p1, l1, '먼저 오는 카드가 같다');
  });

  test('12-23 ① 점수판: ⇄ 코트 교대를 누른 상태에서만 두 팀 자리가 바뀐다', function () {
    var st = SB();
    var portSw = html(st, { land: false, swap: true });
    var landSw = html(st, { land: true, swap: true });
    eq(aFirst(portSw), false, '세로 교대: 상대가 위(먼저)');
    eq(aFirst(landSw), false, '가로 교대: 상대가 왼쪽(먼저)');
    includes(portSw, 'data-sb-swap aria-label="코트 교대, 두 팀 자리 바꾸기" aria-pressed="true"', '세로 교대 켜짐');
    includes(landSw, 'data-sb-swap aria-label="코트 교대, 두 팀 자리 바꾸기" aria-pressed="true"', '가로 교대 켜짐');
    includes(html(st, { land: false, swap: false }), 'data-sb-swap aria-label="코트 교대, 두 팀 자리 바꾸기" aria-pressed="false"', '기본은 교대 꺼짐');
  });

  test('12-23 ① 점수판: 다시 그리는 조각(paintBoard)도 같은 순서를 쓴다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, 'function sbOrder(land, swap) {', '순서 규칙 한 곳');
    includes(log, "return swap ? ['b', 'a'] : ['a', 'b'];", '교대만 순서를 바꾼다');
    excludes(log, "if (land) return swap ? ['b', 'a'] : ['a', 'b'];", '방향으로 순서를 뒤집지 않는다');
    includes(log, 'var order = sbOrder(land, sbSwap);', '방향 전환 뒤 카드 다시 그리기');
  });

  /* =========================================================
   * ② 버튼 글자 — 현재 상태가 아니라 누르면 될 모습
   * ========================================================= */

  test('12-23 ② 점수판: 세로 상태의 버튼은 가로로 보기, 가로 상태는 세로로 보기', function () {
    var port = html(SB(), { land: false });
    var land = html(SB(), { land: true });
    var portBtn = between(port, '<button type="button" class="sbfull__rot', '</button>');
    var landBtn = between(land, '<button type="button" class="sbfull__rot', '</button>');
    ok(portBtn.length > 0 && landBtn.length > 0, '보기 전환 버튼');
    includes(portBtn, 'data-sb-rotate', '세로 버튼 배선');
    includes(portBtn, 'aria-label="가로로 보기"', '세로: 접근성 이름');
    includes(portBtn, 'title="가로로 보기"', '세로: 툴팁');
    includes(portBtn, '<span>가로로 보기</span>', '세로: 글자');
    includes(landBtn, 'data-sb-rotate', '가로 버튼 배선');
    includes(landBtn, 'aria-label="세로로 보기"', '가로: 접근성 이름');
    includes(landBtn, 'title="세로로 보기"', '가로: 툴팁');
    includes(landBtn, '<span>세로로 보기</span>', '가로: 글자');
    excludes(portBtn, '>세로 보기<', '옛 글자 없음(세로)');
    excludes(landBtn, '>가로 보기<', '옛 글자 없음(가로)');
  });

  test('12-23 ② 점수판: 동작 글자 버튼은 aria-pressed 대신 is-on 으로 켜짐을 표시한다', function () {
    var port = html(SB(), { land: false });
    var land = html(SB(), { land: true });
    var portBtn = between(port, '<button type="button" class="sbfull__rot', '</button>');
    var landBtn = between(land, '<button type="button" class="sbfull__rot', '</button>');
    includes(portBtn, 'class="sbfull__rot"', '세로: 켜짐 표시 없음');
    includes(landBtn, 'class="sbfull__rot is-on"', '가로: 켜짐 표시');
    excludes(portBtn, 'aria-pressed', '세로: aria-pressed 없음');
    excludes(landBtn, 'aria-pressed', '가로: aria-pressed 없음');
  });

  test('12-23 ② 점수판: 방향 전환 뒤 글자·상태도 같은 규칙으로 바뀐다(배선)', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "var rotLabel = land ? '세로로 보기' : '가로로 보기';", '처음 그릴 때 글자');
    includes(log, "var label = land ? '세로로 보기' : '가로로 보기';", '전환할 때 글자');
    includes(log, "rot.classList.toggle('is-on', land);", '전환할 때 켜짐 표시');
    excludes(log, "rot.setAttribute('aria-pressed'", '보기 버튼에는 aria-pressed 를 쓰지 않는다');
    excludes(log, "rotLabel = land ? '세로 보기' : '가로 보기'", '옛 상태 글자 없음');
    var css = readRoot('styles.css');
    includes(css, '.sbfull__rot.is-on', '가로 보기 켜짐 강조');
    excludes(css, '.sbfull__rot[aria-pressed', '옛 aria-pressed 강조 없음');
  });

  /* =========================================================
   * ③ 영구 하트 부스트 — 하루 최대 = 출석 2 + 광고 2×5 = 12개
   * ========================================================= */

  function heartsOf(patch) {
    var h = D.heartStatus(D.index([]), ME, U.parseYmd(U.ymd()).getTime());
    return patch ? Object.assign({}, h, patch) : h;
  }

  test('12-23 ③ 부스트: 하루 상한은 출석 2 + 광고 2×5 = 12개 (HEART_RULES 계산)', function () {
    var g = L.boostGain(heartsOf());
    eq(g.checkin, 1, '출석 1');
    eq(g.checkinTo, 2, '출석 2');
    eq(g.ad, 1, '광고 1');
    eq(g.adTo, 2, '광고 2');
    eq(g.perDay, 5, '하루 광고 5회');
    eq(g.cap, 12, '하루 최대 2 + 2×5 = 12');
    eq(g.extra, 6, '부스트로 더 받는 몫 1×(1+5) = 6');
    var R = D.HEART_RULES;
    eq(g.cap, g.checkinTo + g.adTo * R.AD_PER_DAY, '규칙값과 일치');
  });

  test('12-23 ③ 부스트: MY 하트 카드·한 줄 문구가 하루 최대 +12개를 보여 준다', function () {
    var hearts = heartsOf();
    eq(L.boostGainText(hearts), '출석 +1→+2 · 광고 +1→+2 · 하루 최대 +12개', '한 줄 문구');
    var card = BM.views.my.heartCard(hearts);
    includes(card, '영구 하트 부스트 · 꾸미기', '카드 이름');
    includes(card, '출석 +1→+2', '출석 보상');
    includes(card, '광고 +1→+2', '광고 보상');
    includes(card, '하루 최대 +12개', '카드 안 하루 상한');
    excludes(card, '하루 최대 +6개', '옛 상한 없음');
  });

  test('12-23 ③ 부스트: 부스트를 켠 실제 heartStatus 적립값과 하루 상한이 같다', function () {
    var rows = BM.fixtures.demo().slice();
    rows.push(D.toRow({ id: 'bg_1223', type: '꾸미기구매', createdAt: U.stamp(), userKey: 'demo_me', target: 'boost:heart' }));
    var live = D.heartStatus(D.index(rows), 'demo_me', Date.now(), { theme: 'th_night', boost: true });
    eq(live.boost.equipped, true, '부스트 적용 중');
    eq(live.checkinReward, 2, '출석 보상 2');
    eq(live.adReward, 2, '광고 보상 2');
    eq(live.adLimit, 5, '하루 광고 5회');
    var g = L.boostGain({ boost: { bonus: live.boost.bonus, owned: true, equipped: true } });
    eq(g.cap, live.checkinReward + live.adReward * live.adLimit, '실제 상태의 하루 상한 = 12');
    eq(g.cap, 12, '12개');
    includes(BM.views.my.heartCard(live), '하루 최대 +12개', '적용 중 카드도 12');
  });

  test('12-23 ③ 부스트: 보너스가 다른 규칙(2)이어도 상한은 계산값을 따른다', function () {
    var on = L.boostGain(heartsOf({ boost: { bonus: 2, owned: true, equipped: true, price: 3 } }));
    eq(on.checkinTo, 3, '출석 3');
    eq(on.adTo, 3, '광고 3');
    eq(on.cap, 18, '하루 3 + 3×5 = 18');
    eq(on.extra, 12, '더 받는 몫 2×(1+5) = 12');
  });

  test('12-23 ③ 부스트: 충전 시트 안내도 같은 문구를 이어 쓴다', function () {
    if (!hasNode) return;
    var my = readRoot('js/views/my.js');
    includes(my, 'L.boostGainText(hearts)', '시트 안내가 같은 계산');
    includes(my, "L.boostGainText(hearts)) + '까지 받아요", '하루 상한에 맞는 맺음말');
    excludes(my, "'하루 최대 +6개'", '하드코딩된 옛 숫자 없음');
    includes(my, "하루 최대 +' + g.cap + '개", '카드 숫자는 계산값');
    var logic = readRoot('js/my-logic.js');
    includes(logic, 'cap: checkinTo + adTo * perDay', '하루 상한 계산');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
