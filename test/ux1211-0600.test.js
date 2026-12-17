/* ============================================================
 * test/ux1211-0600.test.js — 2026-12-11 06:00 동호인 사용성 점검 (로컬 미리보기)
 *
 *   동호인 시점에서 나온 3건을 로직·화면 문자열까지 확인합니다.
 *   1) MY → 내 커스텀 라켓 › 줄 상태 중복 표기
 *      · 상단 배지 '🏸 줄 갈고 1일' + 아랫줄 '줄 갈고 1일 · 교체까지 59일' → 같은 말이 한 줄에 두 번
 *        → 배지는 사용 일수, 아랫줄은 남은 날만.
 *      · 모달 아래 '줄 갈고 1일째 · 교체까지 59일 남음'(상태 줄) + 배지 '줄 갈고 1일' +
 *        본문 '줄 갈고 1일 · 교체까지 59일'(지금 컨디션 카드) → 같은 말 세 번
 *        → 일수·남은 날은 상태 줄 한 곳에만, 카드는 '지금 어떤 상태인지' 한 줄만.
 *   2) MY → 내 커스텀 라켓 › 라켓 바디 칸
 *      · 아래 프레임·거트·그립 탭은 '미리보기 ❤ 2'인데 바디 칸만 '❤ 2'라 누르면 바로
 *        하트가 빠지는지 3D로 얹어 보기만 되는지 알 수 없었음
 *        → 바디도 '미리보기' 표시 + 첫 탭은 3D 미리보기(하트 그대로) · 한 번 더 누르면 열기.
 *   3) 일지 & AI → 코트 점수판 › 11점제 '선취(듀스 없음)'
 *      · 11점제가 '2점 차 · 듀스는 계속'으로 고정돼 연습 경기를 선취로 끝낼 수 없었음
 *        → 점수제와 따로 '듀스 · 2점 차 / 선취 · 듀스 없음'을 고르고, 일지 메모에도 남김.
 *
 *   실행: node test/run.js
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

  function daysAgo(n) { return U.ymd(U.addDays(U.parseYmd(U.ymd()), -n)); }

  /* ---------- 내 커스텀 라켓 시트를 그리는 최소 상태 ---------- */
  function rcState(gear) {
    var me = { key: 'u_me', nick: '나', level: 'C조', discipline: '복식', theme: { gear: gear || null } };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: { idx: D.index([]), hearts: { balance: 9 } },
      drafts: {}, ui: {}
    };
  }

  /* ============================================================
   * ① 줄 상태 중복 표기
   * ============================================================ */
  test('12-11 라켓: 상단 상태 배지가 "줄 갈고 N일"을 한 줄에 두 번 말하지 않는다', function () {
    var RC = BM.racketcustom;
    var s = RC.stageState(rcState({ racket: '아스트록스 88D 프로', string: 'BG80', tension: 26, strungAt: daysAgo(1), cycleDays: 60 }));
    eq(s.level, 'ok', '주기 한참 남음');
    eq(s.badge, '줄 갈고 1일', '배지 = 사용 일수');
    eq(s.sub, '교체까지 59일', '아랫줄 = 남은 날만');
    excludes(s.sub, '줄 갈고', '아랫줄이 사용 일수를 되풀이하지 않음');
  });

  test('12-11 라켓: 하단 카드가 위 줄 상태 줄의 일수·남은 날을 다시 쓰지 않는다', function () {
    var RC = BM.racketcustom;
    var html = RC.sheetBody(rcState({ racket: '아스트록스 88D 프로', string: 'BG80', tension: 26, strungAt: daysAgo(1), cycleDays: 60 }));
    /* aria-label 은 화면에 보이지 않는 이름이라, 보이는 글자만 세어 확인합니다 */
    var shown = html.replace(/aria-label="[^"]*"/g, '');
    eq((shown.match(/줄 갈고/g) || []).length, 2, '위 배지 + 아래 상태 줄 각 한 번');
    var start = html.indexOf('class="rkhero');
    var end = html.indexOf('class="rkhearts', start);
    ok(start > 0 && end > start, '지금 컨디션 카드와 하트 지갑 위치');
    var hero = html.slice(start, end);
    excludes(hero, '줄 갈고', '카드에 사용 일수 반복 없음');
    excludes(hero, '교체까지 59일', '카드에 남은 날 반복 없음');
    includes(hero, 'rkhero__t">줄 상태 좋아요', '상태는 제목 한 번');
    includes(hero, '아직 줄이 팽팽해요', '카드는 짧은 컨디션 한 줄');
    includes(hero, '아스트록스 88D 프로', '라켓 정보는 그대로');
  });

  test('12-11 라켓: 교체 임박·시기 지남도 같은 자리에서 한 번만 말한다', function () {
    var RC = BM.racketcustom;
    var soon = RC.sheetBody(rcState({ racket: '아스트록스', tension: 26, strungAt: daysAgo(28), cycleDays: 30 }));
    var start = soon.indexOf('class="rkhero');
    var hero = soon.slice(start, soon.indexOf('class="rkhearts', start));
    includes(hero, 'rkhero__badge">교체 임박', '임박 배지');
    includes(hero, 'rkhero__t">줄 교체가 다가와요', '임박 제목');
    excludes(hero, 'D-2', '카드가 남은 날을 되풀이하지 않음');

    var due = RC.sheetBody(rcState({ racket: '아스트록스', tension: 26, strungAt: daysAgo(90), cycleDays: 60 }));
    var d0 = due.indexOf('class="rkhero');
    var dHero = due.slice(d0, due.indexOf('class="rkhearts', d0));
    excludes(dHero, '줄 갈고', '시기 지남도 일수 반복 없음');
    includes(dHero, '새 줄로 갈면 바로 팽팽해져요', '다음에 할 일 한 줄');
  });

  /* ============================================================
   * ② 라켓 바디 미리보기 안내
   * ============================================================ */
  test('12-11 바디: 잠긴 바디 칸에도 "미리보기"와 ❤ 가격이 함께 보인다', function () {
    var RC = BM.racketcustom;
    var html = RC.sheetBody(rcState({ racket: '아스트록스', tension: 26, strungAt: daysAgo(1), cycleDays: 60 }));
    var at = html.indexOf('data-rk-body="aero"');
    ok(at > 0, '스피드 에어로 칸');
    var chip = html.slice(html.lastIndexOf('<button', at), html.indexOf('</button>', at));
    includes(chip, '<i class="rkpart__pv">미리보기</i>', '칸 안 미리보기 표시(파츠와 같은 모양)');
    includes(chip, '❤ 2', '하트 가격');
    includes(chip, '미리보기 (하트는 그대로)', '읽어 주는 이름에도 미리보기');
    excludes(chip, '하트 2개로 열기</span>', '누르면 바로 열리는 것처럼 보이지 않음');
  });

  test('12-11 바디: 잠긴 바디·파츠 안내는 한 줄만 서고, 다 열면 서지 않는다', function () {
    var RC = BM.racketcustom;
    var locked = RC.sheetBody(rcState({ racket: '아스트록스', tension: 26, strungAt: daysAgo(1), cycleDays: 60 }));
    /* 2026-12-15 06:00 점검 — 바디 위·프레임 탭 위에 같은 안내가 두 번 나왔던 것을 한 줄로 합쳤다 */
    eq((locked.match(/data-rk-pv-hint/g) || []).length, 1, '잠긴 게 있으면 안내는 한 번만');
    includes(locked, '잠긴 바디·파츠는 먼저 입어 볼 수 있어요', '안내 문구');
    /* 바디·모든 탭을 다 연 사람에게는 안내가 없다 */
    var all = [];
    RC.BODY_IDS.forEach(function (id) { all.push('body:' + id); });
    RC.SLOTS.forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (it) {
        if (RC.priceOf(slot, it.id) > 0) all.push(slot + ':' + it.id);
      });
    });
    var open = RC.sheetBody(rcState({
      racket: '아스트록스', tension: 26, strungAt: daysAgo(1), cycleDays: 60,
      custom: { body: 'aero', unlocked: all }
    }));
    excludes(open, 'data-rk-pv-hint', '다 연 사람에게는 안내 없음');
  });

  test('12-11 바디: 첫 탭은 3D 미리보기, 한 번 더 눌러야 하트로 연다', function () {
    if (!hasNode) return;
    var src = readRoot('js/racketcustom.js');
    var tryOn = src.indexOf("beginTryOn('body', bid)");
    var buy = src.indexOf("buyPart(host, ctx, 'body', bid");
    ok(tryOn > 0, '바디 미리보기 시작');
    ok(buy > tryOn, '미리보기 뒤에 열기');
    includes(src, "var bkey = 'body:' + bid;", '구매 대기 키');
    includes(src, 'pendingBuy !== bkey', '한 번 더 누르면 열기');
    includes(src, 'if (bneed > bbal)', '하트가 모자라면 충전 시트');
    includes(src, "openAdCharge(host, ctx, 'body', bid, bname", '충전 시트에 바디 이름');
  });

  /* ============================================================
   * ③ 코트 점수판 — 선취(듀스 없음)
   * ============================================================ */
  function setScore(st, a, b) {
    var n = BM.scoreboard.copy(st);
    n.a = a; n.b = b; n.over = BM.scoreboard.winner(n);
    return n;
  }

  test('12-11 점수판: 선취는 11-10에서도 11점을 먼저 가져간 쪽이 끝난다', function () {
    var SB = BM.scoreboard;
    var sudden = SB.create({ mode: 11, sudden: true });
    eq(SB.isSudden(sudden), true, '선취로 만들어짐');
    eq(SB.winner(setScore(sudden, 11, 10)), 'a', '11-10에서 끝');
    eq(SB.winner(setScore(sudden, 10, 11)), 'b', '10-11에서 끝');
    eq(SB.winner(setScore(sudden, 10, 10)), '', '10-10은 아직');
    eq(SB.deuce(setScore(sudden, 10, 10)), false, '선취에는 듀스가 없음');
    eq(SB.matchPoint(setScore(sudden, 10, 9)), true, '10-9는 세트 포인트');
    eq(SB.matchPoint(setScore(sudden, 10, 10)), false, '10-10은 세트 포인트 아님');
    eq(SB.stateText(setScore(sudden, 10, 10)).text, '10:10 · 다음 한 점이 세트', '10-10은 다음 한 점 안내');
  });

  test('12-11 점수판: 기본값은 지금까지처럼 2점 차(듀스)', function () {
    var SB = BM.scoreboard;
    var st = SB.create({ mode: 11 });
    eq(SB.isSudden(st), false, '기본은 듀스');
    eq(SB.winner(setScore(st, 11, 10)), '', '듀스 없이는 11-10에서 안 끝남');
    eq(SB.winner(setScore(st, 12, 10)), 'a', '12-10에서 끝');
    eq(SB.deuce(setScore(st, 10, 10)), true, '10-10은 듀스');
    eq(SB.stateText(st).text, '11점제 · 2점 차 · 최대 15점', '11점제는 15점 상한(2026-12-16 아침 점검)');
    eq(SB.stateText(SB.create()).text, '21점제 · 2점 차 · 최대 30점', '21점제 안내도 그대로');
  });

  test('12-11 점수판: 선취로 바꿔도 점수는 그대로, 안내·일지 메모에 남는다', function () {
    var SB = BM.scoreboard;
    var st = setScore(SB.create({ mode: 11 }), 7, 4);
    var sud = SB.setSudden(st, true);
    eq(sud.a + ':' + sud.b, '7:4', '점수 유지');
    eq(sud.mode, 11, '점수제 유지');
    eq(SB.stateText(sud).text, '11점제 · 선취(듀스 없음) · 11점 먼저', '규칙 한 줄');
    var memo = SB.memoText(setScore(sud, 11, 8), SB.summary(setScore(sud, 11, 8)));
    includes(memo, '11점제 선취', '일지 메모에 선취');
    includes(memo, '11:8', '점수도 그대로');
    includes(SB.memoText(setScore(st, 12, 10), SB.summary(setScore(st, 12, 10))), '11점제 12:10', '듀스 경기는 예전 그대로');
    var back = SB.setSudden(sud, false);
    eq(SB.isSudden(back), false, '다시 듀스로');
    eq(back.a + ':' + back.b, '7:4', '되돌려도 점수 유지');
  });

  test('12-11 점수판: 선취로 바꾸는 순간 이미 끝난 점수면 세트 종료로 맞춘다', function () {
    var SB = BM.scoreboard;
    var st = setScore(SB.create({ mode: 11 }), 11, 10);   /* 듀스 규칙에서는 아직 진행 */
    eq(st.over, '', '듀스에서는 진행 중');
    var sud = SB.setSudden(st, true);
    eq(sud.over, 'a', '선취로 바꾸면 그 자리에서 세트 종료');
    eq(SB.stateText(sud).kind, 'over', '안내도 세트 종료');
  });

  test('12-11 점수판: 화면에 듀스·선취 줄이 있고, 고른 쪽만 켜져 있다', function () {
    var SB = BM.scoreboard;
    var V = BM.views.log;
    var html = V.scoreboardHtml(SB.create({ mode: 11 }), { land: false, fold: false });
    includes(html, 'data-sb-rule', '규칙 줄');
    includes(html, 'data-sb-rule-val="deuce"', '듀스 칸');
    includes(html, 'data-sb-rule-val="sudden"', '선취 칸');
    includes(html, '선취 · 듀스 없음', '선취 이름');
    includes(html, 'data-sb-rule-val="deuce" aria-pressed="true"', '기본은 듀스가 켜짐');
    includes(html, '11점제 · 2점 차 · 최대 15점', '기본 규칙 안내(15점 상한)');

    var sud = V.scoreboardHtml(SB.create({ mode: 11, sudden: true }), { land: false, fold: false });
    includes(sud, 'data-sb-rule-val="sudden" aria-pressed="true"', '선취가 켜짐');
    includes(sud, '11점제 · 선취(듀스 없음) · 11점 먼저', '선취 규칙 안내');
    includes(sud, '1세트 · 복식 11점제 · 선취', '헤더 아랫줄에도 선취');
    includes(sud, '11점제 선취 · 복식', '접힌 설정 요약에도 선취');
  });

  test('12-11 점수판: 일지에 넣을 값은 예전 칸 그대로(점수제 숫자·게임 점수)', function () {
    var SB = BM.scoreboard;
    var st = setScore(SB.create({ mode: 11, sudden: true }), 11, 8);
    var patch = SB.draftPatch(st, {});
    eq(patch.gameMode, 11, '게임 모드는 11');
    eq(patch.games.length, 1, '한 세트');
    eq(patch.games[0].a + ':' + patch.games[0].b, '11:8', '점수');
    includes(patch.note, '선취', '메모에 규칙');
  });

  test('12-11 좁은 화면: 새 칸의 CSS 가 있고 320px에서도 한 줄에 들어간다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.sb--full .sb__rule .seg__btn', '규칙 줄 버튼');
    includes(css, '.rkbody__chip .rkpart__pv', '바디 칸 미리보기 표시');
    includes(css, '.rkbody__chip.is-try', '미리보기 중인 바디 칸');
    includes(css, '.rk3d .rkpv-hint', '바디 안내 줄 여백');
    includes(css, '[data-theme="th_def"] .rkage__main', '밝은 테마 줄 상태 글자색');
    includes(css, '@media (max-width: 350px)', '좁은 화면 규칙');
    includes(css, '.sb--full .sb__rule .seg__btn { min-height: 30px; font-size: 11px; }', '320px 규칙 줄');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
