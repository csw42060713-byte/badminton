/* ============================================================
 * test/ux1216-0600.test.js — 12/16 아침 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 일지 & AI › 첫 화면 요약 — '최근 2주' 칸의 숫자에 단위가 없어 옆 칸(70%·95분)과
 *      달리 무엇의 수인지 바로 읽히지 않았습니다. → 숫자 옆에 작은 '회'를 붙입니다.
 *   2) 일지 & AI › 초보자 4주 루틴 — [오늘 일지 바로 쓰기]가 스크롤만 해서, 루틴을
 *      체크하고 눌러도 오늘 일지는 빈 채였습니다. → 이번 주 체크한 항목(없으면 다음에
 *      할 한 가지)과 예상 시간을 오늘 일지 메모·운동 시간 칸에 채웁니다.
 *   3) 코트 점수판 › 11점제 — '듀스는 계속'이라 14:14에서 끝나지 않았습니다.
 *      → 21점제의 30점처럼 15점 상한(14:14에서 15점 선취). 선취 옵션은 그대로.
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

  var NOW = U.ymd();

  /* 일지 화면용 최소 state — 루틴 상태·초안만 바꿔 가며 봅니다 */
  function logState(patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '나래', level: '초심', discipline: '복식' },
      rows: [],
      data: {
        records: [], allRecords: [], posts: [], threads: [], matchProfiles: [], feedback: [], requests: [],
        rooms: [], mentorApps: [], coachApps: [], friends: [], friends_requests: [], hearts: { balance: 3 },
        idx: {
          all: [
            { id: 'me', type: '회원', userKey: BM.seed.ME, payload: {} },
            { id: 'rec', type: '기록', userKey: BM.seed.ME, payload: { 날짜: NOW, 운동시간: '95', 컨디션: '6' } }
          ],
          byType: {}, byId: {}
        },
        stats: { streak: 2, sessions14: 9, winRate: 70, minutesMonth: 95, avgCond: 6 },
        unread: 0
      },
      drafts: { log: { date: NOW, cond: null, intensity: null, minutes: null, done: [], weakness: [], games: [{ a: '', b: '' }], pain: [], note: '', partner: '', video: '', videoNote: '' } },
      ui: { tab: 'log', routineWeek: 0 },
      analysis: null, queue: [], locks: {},
      routine: {}, routinePref: true, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(patch || {}).forEach(function (k) {
      if (k === 'drafts' || k === 'ui' || k === 'stats') { st[k] = Object.assign({}, st[k], patch[k]); return; }
      st[k] = patch[k];
    });
    if (patch && patch.draft) {
      st.drafts = { log: Object.assign({}, st.drafts.log, patch.draft) };
    }
    return st;
  }

  /* =========================================================
   * 1. 첫 화면 요약 '최근 2주' 숫자에 '회' 단위
   * ========================================================= */

  test('12-16 요약: 최근 2주 숫자 옆에 회 단위가 붙는다', function () {
    var html = BM.views.log.heroBlock(logState());
    includes(html, '<strong>9<i>회</i></strong>', '9회');
    includes(html, '<span>최근 2주</span>', '칸 이름은 그대로');
    includes(html, '70%', '옆 칸 승률');
    includes(html, '95<i>분</i>', '옆 칸 운동 시간');
  });

  test('12-16 요약: 기록이 없으면 0회, 서명(heroSig)은 숫자 그대로', function () {
    var none = logState({ data: Object.assign({}, logState().data, { stats: { sessions14: 0 } }) });
    includes(BM.views.log.heroBlock(none), '<strong>0<i>회</i></strong>', '0회');
    /* 서명은 예전과 같은 숫자·값으로 만듭니다(회 글자가 붙어도 다시 그리는 조건은 그대로) */
    ok(BM.views.log.heroSig(logState()).indexOf('|9|') >= 0, '서명에 9');
    eq(BM.views.log.heroSig(logState()), BM.views.log.heroSig(logState()), '같은 값 → 같은 서명');
  });

  test('12-16 요약: 단위 글자는 스타일에서 작게(옆 칸 i 와 같은 규칙)', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.hero__stat strong i {', '단위 글자 규칙');
    includes(css, 'font-size: 13px;', '작은 크기');
    includes(css, 'color: var(--muted);', '옅은 색(숫자와 구분)');
  });

  /* =========================================================
   * 2. 초보자 4주 루틴 → 오늘 일지 채우기
   * ========================================================= */

  test('12-16 루틴: 이번 주에 체크한 항목 이름과 예상 시간을 채운다', function () {
    var st = logState({ routine: { w1_grip: true, w1_ready: true } });
    var fill = BM.views.log.routineFillPatch(st);
    ok(!!fill, '채울 값이 있다');
    eq(fill.plan.basis, 'checked', '체크한 항목 기준');
    eq(fill.plan.week, 1, '1주차');
    eq(fill.plan.minutes, 10, '5분 + 5분');
    eq(fill.patch.minutes, 10, '운동 시간 10분');
    includes(fill.patch.note, '초보자 4주 루틴 1주차', '메모에 주차');
    includes(fill.patch.note, '라켓 그립 익히기', '메모에 항목 이름');
    includes(fill.patch.note, '준비 자세 만들기', '두 번째 항목도');
    includes(fill.patch.note, '(약 10분)', '메모에 예상 시간');
  });

  test('12-16 루틴: 아직 아무것도 체크하지 않았으면 다음에 할 한 가지로 채운다', function () {
    var st = logState({ routine: {} });
    var fill = BM.views.log.routineFillPatch(st);
    eq(fill.plan.basis, 'next', '다음 항목 기준');
    eq(fill.plan.count, 1, '한 가지');
    eq(fill.patch.minutes, 5, '그 항목의 예상 시간');
    includes(fill.patch.note, '라켓 그립 익히기', '1주차 첫 항목');
  });

  test('12-16 루틴: 지금 보고 있는 주차를 기준으로 채운다', function () {
    var st = logState({ routine: { w1_grip: true, w2_under: true }, ui: { tab: 'log', routineWeek: 2 } });
    var fill = BM.views.log.routineFillPatch(st);
    eq(fill.plan.week, 2, '2주차');
    includes(fill.patch.note, '서서 하는 언더 연습', '2주차에 체크한 항목');
    excludes(fill.patch.note, '라켓 그립 익히기', '다른 주차 항목은 빠짐');
    eq(fill.patch.minutes, 5, '5분');
  });

  test('12-16 루틴: 이미 적어 둔 메모·운동 시간은 지우지 않는다', function () {
    var st = logState({
      routine: { w1_grip: true },
      draft: { note: '오늘은 어깨가 무거웠어요', minutes: 40 }
    });
    var fill = BM.views.log.routineFillPatch(st);
    eq(fill.patch.minutes, undefined, '적어 둔 운동 시간은 그대로');
    includes(fill.patch.note, '오늘은 어깨가 무거웠어요', '적어 둔 메모는 앞에 남음');
    includes(fill.patch.note, '초보자 4주 루틴 1주차', '루틴 한 줄은 뒤에 붙음');
  });

  test('12-16 루틴: 이미 루틴 줄이 들어 있으면 같은 줄을 두 번 붙이지 않는다', function () {
    var st = logState({ routine: { w1_grip: true }, draft: { minutes: 5 } });
    var once = BM.views.log.routineFillPatch(st);
    var again = BM.views.log.routineFillPatch(logState({
      routine: { w1_grip: true }, draft: { minutes: 5, note: once.patch.note }
    }));
    eq(again.patch.note, undefined, '메모는 그대로');
    eq(again.patch.minutes, undefined, '운동 시간도 그대로');
    includes(BM.views.log.routineFillToast(again), '이미 채워져 있어요', '두 번 눌러도 안내만');
  });

  test('12-16 루틴: 지난 일지를 고치는 중에는 채우지 않는다', function () {
    var st = logState({ routine: { w1_grip: true }, ui: { tab: 'log', routineWeek: 0, editLogId: 'rec_old' } });
    eq(BM.views.log.routineFillPatch(st), null, '옛 기록 위에 오늘 루틴을 던지지 않음');
  });

  test('12-16 루틴: 채운 뒤 안내 한 줄이 무엇을 채웠는지 말한다', function () {
    var both = BM.views.log.routineFillToast(BM.views.log.routineFillPatch(logState({ routine: { w1_grip: true } })));
    includes(both, '1주차', '주차');
    includes(both, '5분', '채운 시간');
    includes(both, '저장만 누르면 돼요', '다음 할 일');
    var kept = BM.views.log.routineFillToast(BM.views.log.routineFillPatch(logState({
      routine: { w1_grip: true }, draft: { minutes: 30 }
    })));
    includes(kept, '적어 둔 운동 시간은 그대로 뒀어요', '운동 시간을 안 덮었다고 알림');
  });

  test('12-16 루틴: 버튼 하나로 채우고 건너간다(클릭 연결·한 곳)', function () {
    var html = BM.views.log.render(logState());
    eq(html.split('data-act="jump-log"').length - 1, 1, '루틴 안 한 곳');
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, "if (ev.target.closest('[data-act=\"jump-log\"]'))", '클릭 연결');
    includes(js, 'rtnFill = routineFillPatch(', '누르면 초안을 채움');
    includes(js, 'jumpToLogForm(root);', '채운 뒤 일지 카드로 이동');
    /* 채운 값을 유지하려면 다시 그린 뒤에 건너가야 합니다(순서) */
    ok(js.indexOf('ctx.repaint();\n          }\n          jumpToLogForm(root);') > 0, '다시 그린 뒤 이동');
  });

  /* =========================================================
   * 3. 코트 점수판 11점제 — 15점 상한
   * ========================================================= */

  function setScore(st, a, b) {
    var n = BM.scoreboard.copy(st);
    n.a = a; n.b = b; n.over = BM.scoreboard.winner(n);
    return n;
  }

  test('12-16 점수판: 11점제 듀스는 15점 상한에서 끝난다', function () {
    var SB = BM.scoreboard;
    var st = SB.create({ mode: 11 });
    eq(SB.capOf(11), 15, '상한 15점');
    eq(SB.capFor(st), 15, '이 세트 상한');
    eq(SB.winner(setScore(st, 14, 14)), '', '14:14는 아직');
    eq(SB.winner(setScore(st, 15, 14)), 'a', '15:14에서 끝(14:14 → 15점 선취)');
    eq(SB.winner(setScore(st, 14, 15)), 'b', '상대도 같은 규칙');
    eq(SB.winner(setScore(st, 14, 13)), '', '14:13은 아직(1점 차)');
    eq(SB.winner(setScore(st, 13, 11)), 'a', '2점 차면 목표 11점에서 끝(그대로)');
    eq(SB.matchPoint(setScore(st, 14, 14)), true, '14:14는 한 점이면 세트');
  });

  test('12-16 점수판: 규칙 안내·듀스 한 줄이 15점 상한을 말한다', function () {
    var SB = BM.scoreboard;
    eq(SB.stateText(SB.create({ mode: 11 })).text, '11점제 · 2점 차 · 최대 15점', '규칙 한 줄');
    var dc = SB.stateText(setScore(SB.create({ mode: 11 }), 10, 10));
    eq(dc.kind, 'deuce', '듀스 표시는 그대로');
    includes(dc.text, '15점에서 끝', '듀스에서 상한을 알려 줌');
    eq(SB.stateText(setScore(SB.create({ mode: 21 }), 20, 20)).text, '듀스 · 2점 차로 이겨야 끝나요', '21점제 듀스 문구는 종전 그대로');
  });

  test('12-16 점수판: 선취(듀스 없음)와 15·21·25점제는 종전 그대로', function () {
    var SB = BM.scoreboard;
    var sud = SB.create({ mode: 11, sudden: true });
    eq(SB.capFor(sud), 0, '선취에는 상한이 없음(목표 점수에서 끝)');
    eq(SB.winner(setScore(sud, 11, 10)), 'a', '선취는 11:10에서 끝');
    eq(SB.stateText(sud).text, '11점제 · 선취(듀스 없음) · 11점 먼저', '선취 안내는 그대로');
    eq(SB.capOf(15), 0, '15점제는 이번 점검 범위 밖(종전대로)');
    eq(SB.winner(setScore(SB.create({ mode: 15 }), 16, 14)), 'a', '15점제 2점 차');
    eq(SB.winner(setScore(SB.create({ mode: 15 }), 20, 19)), '', '15점제는 상한 없이 계속');
    eq(SB.capOf(21), 30, '21점제 30점');
    eq(SB.winner(setScore(SB.create({ mode: 21 }), 30, 29)), 'a', '21점제 30점 선취');
  });

  test('12-16 점수판: 상한에서 끝난 11점제 경기도 일지에 그대로 들어간다', function () {
    var SB = BM.scoreboard;
    var st = setScore(SB.create({ mode: 11, type: '복식', partner: '민호', rival: '지호' }), 15, 14);
    eq(st.over, 'a', '세트 종료');
    var patch = SB.draftPatch(st, { done: [], note: '' });
    eq(patch.gameMode, 11, '점수제 11');
    eq(patch.games[0].a, 15, '내 팀 15점');
    eq(patch.games[0].b, 14, '상대 14점');
    eq(patch.result, '승', '승리');
    includes(patch.note, '11점제 15:14', '메모에 점수 그대로');
  });

  test('12-16 점수판: 화면 안내 줄에도 15점 상한이 보인다', function () {
    var html = BM.views.log.scoreboardHtml(BM.scoreboard.create({ mode: 11 }), { land: false, fold: false });
    includes(html, '11점제 · 2점 차 · 최대 15점', '점수판 위 한 줄');
    includes(html, 'data-sb-rule-val="deuce" aria-pressed="true"', '듀스가 기본으로 켜짐');
    includes(html, 'data-sb-rule-val="sudden"', '선취 칸은 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
