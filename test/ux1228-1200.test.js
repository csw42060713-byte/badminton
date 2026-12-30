/* ============================================================
 * test/ux1228-1200.test.js — 2026-12-28 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 코트 점수판 — 단식 배지(나/상대) + 서브권 · 좌우 서비스 코트 표시
 *      · 단식이면 가로 보기 작은 배지도 '내 팀'/'상대 팀' 대신 '나'/'상대'.
 *      · 랠리를 이긴 쪽이 다음 서브(serve) · 짝수 점수 = 오른쪽 코트, 홀수 = 왼쪽 코트.
 *      · 다음 세트는 그 세트를 가져간 쪽이 먼저 서브, 세트 초기화는 내 쪽(a) 서브로.
 *      · 되돌리기는 점수와 함께 서브권도 되돌립니다. 배지를 누르면 서브권을 바꿉니다.
 *
 *   ② 코트 점수판 '세트를 초기화했어요' 토스트가 닫은 뒤에도 남는 문제
 *      · 토스트에 tag('sb-reset')를 붙이고, 점수판을 닫을 때(× · 뒤로 가기)
 *        UI.toastClearTag('sb-reset')로 그 토스트만 정리합니다(다른 안내는 그대로).
 *
 *   ③ 주간 리포트 빈 주간 처리
 *      · 최근 7일은 비었지만 직전 7일에 일지가 있으면 '일지를 1건 이상…'으로만 막지 않고
 *        직전 7일 요약(일지·시간·승률·약점·통증) + [직전 7일 보기] 버튼을 보여 줍니다.
 *      · [직전 7일 보기](shift=1)는 직전 7일을 '최근 7일' 자리로 놓고 같은 리포트를 계산,
 *        그 전 7일과 비교하며 [최근 7일 보기]로 돌아옵니다.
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
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }

  function SB() { return BM.scoreboard; }
  function html(st, opts) { return BM.views.log.scoreboardHtml(st, opts); }
  function rally(st, side, n) {
    var S = SB();
    for (var i = 0; i < (n || 0); i++) st = S.point(st, side);
    return st;
  }

  /* =========================================================
   * ① 서브권 · 서비스 코트 (js/scoreboard.js 순수 함수)
   * ========================================================= */

  test('12-28 ① 서브권: 0:0은 내 쪽(a) 서브 · 짝수 점수라 오른쪽 코트', function () {
    var S = SB(), st = S.create();
    eq(S.serveSide(st), 'a', '기본 서브는 a');
    eq(S.serveCourt(st), 'right', '0점(짝수)은 오른쪽 코트');
    eq(st.serve, 'a', '상태에 serve 저장');
  });

  test('12-28 ① 서브권: 랠리를 이긴 쪽이 다음 서브 · 홀수면 왼쪽 코트', function () {
    var S = SB(), st = S.create();
    st = S.point(st, 'a');
    eq(st.a, 1, '1:0');
    eq(S.serveSide(st), 'a', '이긴 a가 서브');
    eq(S.serveCourt(st), 'left', '1점(홀수)은 왼쪽 코트');
    st = S.point(st, 'b');
    eq(st.b, 1, '1:1');
    eq(S.serveSide(st), 'b', '이긴 b가 서브');
    eq(S.serveCourt(st), 'left', 'b 1점(홀수)은 왼쪽 코트');
    st = S.point(st, 'b');
    eq(st.b, 2, '1:2');
    eq(S.serveSide(st), 'b', 'b 연속 서브');
    eq(S.serveCourt(st), 'right', 'b 2점(짝수)은 오른쪽 코트');
  });

  test('12-28 ① 서브권: 배지로 바꾸면 점수는 그대로, 서브만 바뀐다', function () {
    var S = SB(), st = S.create();
    st = S.point(st, 'a');
    var next = S.setServe(st, 'b');
    eq(next.a, 1, '점수 그대로');
    eq(next.b, 0, '점수 그대로');
    eq(S.serveSide(next), 'b', '서브 b로 바뀜');
    eq(S.serveCourt(next), 'right', 'b 0점(짝수) → 오른쪽 코트');
    eq(st.serve, 'a', '원래 상태는 그대로(순수 함수)');
  });

  test('12-28 ① 서브권: 되돌리기는 점수와 함께 서브권도 되돌린다', function () {
    var S = SB(), st = S.create();
    st = S.point(st, 'a');            /* 1:0 · 서브 a */
    st = S.point(st, 'b');            /* 1:1 · 서브 b */
    st = S.undo(st);
    eq(st.a + ':' + st.b, '1:0', '점수 되돌림');
    eq(S.serveSide(st), 'a', '서브권도 a로 되돌림');
    st = S.undo(st);
    eq(st.a + ':' + st.b, '0:0', '0:0');
    eq(S.serveSide(st), 'a', '처음 서브 a');
  });

  test('12-28 ① 서브권: 다음 세트는 그 세트를 가져간 쪽이 먼저 서브', function () {
    var S = SB(), st = S.create({ mode: 11 });
    st = rally(st, 'b', 11);          /* b가 11:0으로 세트 승 */
    eq(st.over, 'b', 'b 세트 승');
    var next = S.nextSet(st);
    eq(next.a + ':' + next.b, '0:0', '새 세트 0:0');
    eq(S.serveSide(next), 'b', '세트를 이긴 b가 먼저 서브');
    eq(S.serveCourt(next), 'right', '0점 → 오른쪽 코트');
  });

  test('12-28 ① 서브권: 세트 초기화는 0:0 · 내 쪽 서브, 되돌리면 서브권까지 복구', function () {
    var S = SB(), st = S.create({ mode: 11 });
    st = S.point(st, 'b');            /* 0:1 · 서브 b */
    st = S.point(st, 'b');            /* 0:2 · 서브 b */
    var reset = S.resetSet(st);
    eq(reset.a + ':' + reset.b, '0:0', '0:0으로 초기화');
    eq(S.serveSide(reset), 'a', '초기화하면 내 쪽 서브');
    eq(S.serveCourt(reset), 'right', '오른쪽 코트');
    var back = S.undo(reset);
    eq(back.a + ':' + back.b, '0:2', '되돌리면 0:2');
    eq(S.serveSide(back), 'b', '되돌리면 서브권도 b');
  });

  /* =========================================================
   * ① 화면 — 단식 배지가 '나'/'상대'로 바뀐다
   * ========================================================= */

  test('12-28 ① 단식 가로 보기: 작은 배지가 내 팀/상대 팀이 아니라 나/상대', function () {
    var S = SB();
    var st = S.create({ type: '단식' });
    var land = html(st, { land: true });
    includes(land, 'sb__tag--mine', '내 쪽 배지 클래스');
    includes(land, 'sb__tag--rvl', '상대 배지 클래스');
    includes(land, '>나</span>', '단식 내 쪽 배지 = 나');
    includes(land, '>상대</span>', '단식 상대 배지 = 상대');
    excludes(land, 'sb__tag sb__tag--mine">내 팀', '단식에 내 팀 배지 없음');
    excludes(land, 'sb__tag sb__tag--rvl">상대 팀', '단식에 상대 팀 배지 없음');
    ok(land.indexOf('data-sb-point="a"') < land.indexOf('data-sb-point="b"'), '나(a)가 먼저');
  });

  test('12-28 ① 복식 가로 보기: 배지는 예전처럼 내 팀/상대 팀 그대로', function () {
    var S = SB();
    var st = S.create({ type: '복식', partner: '민호', rival: '지호' });
    var land = html(st, { land: true });
    includes(land, 'sb__tag sb__tag--mine">내 팀</span>', '복식 내 팀 배지');
    includes(land, 'sb__tag sb__tag--rvl">상대 팀</span>', '복식 상대 팀 배지');
  });

  test('12-28 ① 점수판 카드: 서브 배지·리시브·코트 위치가 점수에 따라 바뀐다', function () {
    var S = SB();
    var st = S.create({ type: '단식' });
    var h0 = html(st, { land: false });
    includes(h0, 'data-sb-serve="a"', '서브권 a 배지 배선');
    includes(h0, 'data-sb-serve="b"', 'b 쪽 배지 배선');
    includes(h0, '>서브</span>', '서브 배지 글자');
    includes(h0, '>리시브</span>', '리시브 배지 글자');
    includes(h0, '>오른쪽 코트</span>', '0:0 짝수 → 오른쪽 코트');
    var h1 = html(S.point(st, 'a'), { land: false });
    includes(h1, '>왼쪽 코트</span>', '1:0 홀수 → 왼쪽 코트');
    var h2 = html(S.point(S.point(st, 'a'), 'a'), { land: false });
    includes(h2, '>오른쪽 코트</span>', '2:0 짝수 → 오른쪽 코트');
  });

  test('12-28 ① 점수판 카드: 읽어 주기 이름에 서브/리시브·코트가 들어가고 태그 짝이 맞다', function () {
    var S = SB();
    var st = S.create({ type: '단식' });
    var h = html(st, { land: true });
    includes(h, 'aria-label="나 · 서브 · 오른쪽 코트 · 1점 올리기"', 'a 카드 이름');
    includes(h, 'aria-label="상대 · 리시브 · 오른쪽 코트 · 1점 올리기"', 'b 카드 이름');
    ['div', 'section', 'ul', 'li', 'button', 'header', 'p', 'span'].forEach(function (tag) {
      var open = (h.match(new RegExp('<' + tag + '[\\s>]', 'g')) || []).length;
      var close = (h.match(new RegExp('</' + tag + '>', 'g')) || []).length;
      eq(open, close, '<' + tag + '> 짝');
    });
    excludes(h, 'undefined', 'undefined 없음');
    excludes(h, 'NaN', 'NaN 없음');
  });

  test('12-28 ① 점수판 화면: 서브 배지를 누르면 서브권을 바꾸는 배선이 있다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "ev.target.closest('[data-sb-serve]')", '서브 배지 클릭 처리');
    includes(log, 'SB.setServe(sbState, serveTo)', '서브권 바꾸기 호출');
    includes(log, 'function sbSideLabel(st, side) {', '단식/복식 배지 글자 분기');
    includes(log, "return st.type === '단식' ? '나' : '내 팀';", '단식은 나');
    var css = readRoot('styles.css');
    includes(css, '.sb__card .sb__serve', '서브 배지 스타일');
    includes(css, '.sb__card .sb__court', '코트 배지 스타일');
  });

  /* =========================================================
   * ② 초기화 토스트 — 점수판을 닫으면 함께 정리
   * ========================================================= */

  test('12-28 ② 점수판 초기화 토스트에 sb-reset 태그가 붙는다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "UI.toast('세트를 초기화했어요', 'info', {", '초기화 토스트');
    includes(log, "tag: 'sb-reset'", '토스트 태그');
  });

  test('12-28 ② 점수판을 닫을 때(× · 뒤로 가기) 그 토스트만 정리한다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    eq(countOf(log, "UI.toastClearTag('sb-reset')"), 2, 'sbClose · sbOnPop 두 곳');
    var closeAt = log.indexOf('function sbClose() {');
    var clearAt = log.indexOf("UI.toastClearTag('sb-reset')");
    ok(closeAt >= 0 && clearAt > closeAt && clearAt - closeAt < 500, 'sbClose 안에서 정리');
    var popAt = log.indexOf('function sbOnPop() {');
    var clear2 = log.indexOf("UI.toastClearTag('sb-reset')", clearAt + 1);
    ok(popAt >= 0 && clear2 > popAt && clear2 - popAt < 500, 'sbOnPop 안에서도 정리');
  });

  test('12-28 ② ui.js 에 태그 토스트 지우기(toastClearTag)가 있다', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, 'function toastClearTag(tag) {', '함수');
    includes(ui, "node.setAttribute('data-toast-tag', String(opts.tag))", '태그 붙이기');
    includes(ui, 'toastClearTag: toastClearTag', '내보내기');
    eq(typeof BM.ui.toastClearTag, 'function', 'UI.toastClearTag 사용 가능');
    BM.ui.toastClearTag('sb-reset');   /* DOM 없이 불러도 조용히 지나가야 함 */
    ok(true, 'DOM 없이도 안전');
  });

  /* =========================================================
   * ③ 주간 리포트 — 빈 주간에 직전 7일 요약 + [직전 7일 보기]
   * ========================================================= */

  var NOW = '2026-12-28';
  function day(offset) { return U.ymd(U.addDays(U.parseYmd(NOW), offset)); }
  function rec(opts) {
    opts = opts || {};
    var games = (opts.games || []).map(function (g) { return { a: g[0], b: g[1], mode: 21 }; });
    return {
      id: opts.id || ('r' + Math.random().toString(36).slice(2, 8)),
      type: '기록',
      date: opts.date || day(0),
      minutes: opts.minutes == null ? 60 : opts.minutes,
      done: opts.done || [],
      weakness: opts.weakness || [],
      pain: opts.pain || [],
      games: games,
      score: games.length ? games[0] : null,
      note: opts.note || ''
    };
  }
  /* 최근 7일(12/22~12/28) 비어 있음 · 직전 7일(12/15~12/21)에 2건 · 그 전 7일에 1건 */
  function prevOnlyRecords() {
    return [
      rec({ date: day(-8), minutes: 45, games: [[21, 18]], weakness: ['드라이브'], pain: ['어깨'] }),
      rec({ date: day(-10), minutes: 30, games: [[15, 21]], weakness: ['드라이브', '풋워크'], pain: [] }),
      rec({ date: day(-15), minutes: 60, games: [[21, 12]], weakness: ['헤어핀'], pain: ['무릎'] })
    ];
  }
  function buildOf(records, opts) {
    var o = { mode: 'week', now: NOW, role: 'club', level: 'C조' };
    Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
    return BM.report.build(records, o);
  }

  test('12-28 ③ 빈 주간: 직전 7일에 일지가 있으면 canViewPrev · prev 숫자를 담는다', function () {
    var r = buildOf(prevOnlyRecords());
    eq(r.empty, true, '최근 7일은 비어 있음');
    eq(r.canViewPrev, true, '직전 7일 보기 가능');
    eq(r.prev.sessions, 2, '직전 7일 일지 2건');
    eq(r.prev.minutes, 75, '직전 7일 운동 시간 75분');
    eq(r.prevWeaknesses[0].name, '드라이브', '직전 7일 약점 1순위');
    eq(r.prevWeaknesses[0].n, 2, '드라이브 2번');
    eq(r.prevPains[0].name, '어깨', '직전 7일 통증');
  });

  test('12-28 ③ 빈 주간 화면: 막는 문구 대신 [직전 7일 보기] + 직전 주간 요약', function () {
    var h = BM.report.bodyHtml(buildOf(prevOnlyRecords()));
    includes(h, 'data-rpt-empty="1"', '빈 상태 표시');
    includes(h, 'data-rpt-can-prev="1"', '직전 7일 전환 가능 표시');
    includes(h, '최근 7일에는 일지가 없어요', '빈 주간 제목');
    includes(h, '직전 7일에는 일지 2건을 남겼어요', '직전 7일 안내');
    includes(h, 'data-rpt-shift="1"', '[직전 7일 보기] 버튼 배선');
    includes(h, '>직전 7일 보기</button>', '버튼 글자');
    includes(h, 'data-rpt-go-log="1"', '일지 쓰러 가기 유지');
    includes(h, 'data-rpt-prevsum="1"', '직전 주간 요약 카드');
    includes(h, '직전 7일 요약', '요약 제목');
    includes(h, '2회', '일지 2회');
    includes(h, '75분', '운동 시간 75분');
    includes(h, '드라이브 2번', '약점 요약');
    excludes(h, '일지를 1건 이상 남기면 리포트가 채워져요', '예전 막힘 문구 없음');
  });

  test('12-28 ③ 직전 7일 보기(shift=1): 직전 7일을 최근 7일 자리로 계산한다', function () {
    var r = buildOf(prevOnlyRecords(), { shift: 1 });
    eq(r.shift, 1, 'shift 표시');
    eq(r.empty, false, '기록 있음');
    eq(r.current.sessions, 2, '직전 7일 2건');
    eq(r.prev.sessions, 1, '그 전 7일 1건');
    eq(r.from, day(-13), '시작일 = 원래 직전 7일 시작');
    eq(r.to, day(-7), '끝일 = 원래 직전 7일 끝');
    includes(r.periodLabel, '직전 7일', '기간 이름');
    includes(r.prevPeriodLabel, '그 전 7일', '비교 기간 이름');
    includes(r.rangeText, '직전 7일', '범위 문구');
    includes(r.compareText, '그 전 7일', '비교 문구');
    var h = BM.report.bodyHtml(r);
    includes(h, 'data-rpt-shiftbar="1"', '직전 7일 보기 표시줄');
    includes(h, 'data-rpt-shift="0"', '[최근 7일 보기] 버튼');
    includes(h, '최근 7일 보기', '돌아가기 버튼 글자');
    includes(h, 'data-rpt-sec="volume"', '운동량 섹션');
    includes(h, 'data-rpt-sec="next"', '다음 방향 섹션');
    includes(h, '직전 7일 전체 기록', '직전 7일 기준 문구');
    includes(h, '그 전 7일', '비교 기간 문구');
    excludes(h, '최근 7일 전체 기록', '최근 7일 문구 없음');
    excludes(h, 'data-rpt-empty', '빈 상태 아님');
  });

  test('12-28 ③ 직전 7일도 없으면 예전 빈 상태 문구 그대로', function () {
    var r = buildOf([]);
    eq(r.empty, true, '비어 있음');
    eq(r.canViewPrev, false, '직전 7일 보기 없음');
    var h = BM.report.bodyHtml(r);
    includes(h, '일지를 1건 이상 남기면 리포트가 채워져요', '예전 빈 상태 문구');
    includes(h, 'data-rpt-go-log="1"', '일지 쓰러 가기');
    excludes(h, 'data-rpt-shift="1"', '직전 7일 버튼 없음');
    excludes(h, 'data-rpt-prevsum', '요약 카드 없음');
  });

  test('12-28 ③ 월간 빈 상태는 그대로 — 직전 7일 보기 버튼을 붙이지 않는다', function () {
    var r = BM.report.build(prevOnlyRecords(), { mode: 'month', now: '2027-01-05', role: 'club', level: 'C조' });
    eq(r.empty, true, '1월 초는 비어 있음');
    eq(r.canViewPrev, false, '월간에는 직전 7일 보기 없음');
    var h = BM.report.bodyHtml(r);
    includes(h, '일지를 1건 이상 남기면 리포트가 채워져요', '월간 빈 상태 문구');
    excludes(h, 'data-rpt-shift="1"', '직전 7일 버튼 없음');
  });

  test('12-28 ③ 리포트 패널: [직전 7일 보기]·[최근 7일 보기] 배선과 탭 전환 초기화', function () {
    if (!hasNode) return;
    var js = readRoot('js/report.js');
    includes(js, "ev.target.closest('[data-rpt-shift]')", 'shift 버튼 클릭 처리');
    includes(js, 'panel.shift = wantShift', 'shift 상태 바꾸기');
    includes(js, 'panel.shift = 0;', '탭을 바꾸면 최근 7일부터');
    includes(js, 'shift: panel.mode === \'week\' ? (panel.shift || 0) : 0', 'paint 에 shift 전달');
    var css = readRoot('styles.css');
    includes(css, '.rpt__shiftbar', '직전 7일 표시줄 스타일');
    includes(css, '.rpt__prevsum', '직전 주간 요약 스타일');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
