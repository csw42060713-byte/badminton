/* test/ux1203.test.js — 2026-12-03 점심 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 월간 상세 리포트 — 월초에 지난달 한 달 전체와 비교해 급감처럼 보이던 기준을
 *      '지난달 동기(1일~같은 날짜)'로 고치고, 비교 기간을 화면에 분명히 적는다
 *   2) 프로필 꾸미기 시트 — 제목이 겹치고 '하트 3개로 열기' 카드가 한 번 더 들어오던
 *      '영구 하트 부스트' 블록을 뺀다 (MY → 하트 섹션에는 그대로 둔다)
 *   3) 내 라켓 · 스트링 — 기록이 없으면 '라켓 1 · 메인' 한 칸만 펼치고 서브는 단추로,
 *      내 커스텀 라켓 하단 '줄 상태 좋아요' 중복 표시를 한 번만
 *
 *  실행: node test/run.js
 */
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

  function rec(opts) {
    opts = opts || {};
    var games = (opts.games || []).map(function (g) { return { a: g[0], b: g[1], mode: 21 }; });
    return {
      id: opts.id || ('r' + Math.random().toString(36).slice(2, 8)),
      type: '기록',
      date: opts.date || '',
      minutes: opts.minutes == null ? 60 : opts.minutes,
      done: [], weakness: opts.weakness || [], pain: opts.pain || [],
      games: games, score: games.length ? games[0] : null, note: ''
    };
  }

  /* ============================================================
   * 1. 월간 리포트 — 지난달 동기 비교
   * ============================================================ */

  test('12/03 월간 리포트: 12/3이면 지난달 동기는 11/1~11/3', function () {
    var r = BM.report.build([], { mode: 'month', now: '2026-12-03', role: 'club', level: 'C조' });
    eq(r.from, '2026-12-01', '이번 달 시작');
    eq(r.to, '2026-12-03', '오늘까지');
    eq(r.prevFrom, '2026-11-01', '지난달 시작');
    eq(r.prevTo, '2026-11-03', '지난달 같은 날짜까지');
    eq(r.prevDays, 3, '지난달도 3일치');
    includes(r.compareText, '지난달 동기(11/1~11/3) 대비', '비교 기간 안내');
    eq(r.prevPeriodLabel, '지난달 동기', '비교 이름');
    eq(r.compareShort, '지난달 동기 대비', '섹션 제목');
  });

  test('12/03 월간 리포트: 11/20 기록은 지난달 동기(11/1~11/3)에서 빠진다', function () {
    var rows = [
      rec({ date: '2026-12-01', minutes: 60 }), rec({ date: '2026-12-02', minutes: 60 }),
      rec({ date: '2026-11-01', minutes: 60 }), rec({ date: '2026-11-03', minutes: 60 }),
      rec({ date: '2026-11-20', minutes: 600 })     /* 지난달 뒤쪽 — 비교에서 빼야 함 */
    ];
    var r = BM.report.build(rows, { mode: 'month', now: '2026-12-03', role: 'club', level: 'C조' });
    eq(r.current.sessions, 2, '이번 달 2회');
    eq(r.prev.sessions, 2, '지난달 동기 2회');
    eq(r.prev.minutes, 120, '지난달 동기 120분(11/20 600분 제외)');
    eq(r.volumeDiff, 0, '훈련 0회 차이');
    eq(r.minutesDiff, 0, '운동 시간 0분 차이');
  });

  test('12/03 월간 리포트: 없는 날짜(31일)면 지난달 말일까지만 센다', function () {
    var r = BM.report.build([], { mode: 'month', now: '2026-12-31', role: 'club', level: 'C조' });
    eq(r.prevFrom, '2026-11-01', '지난달 시작');
    eq(r.prevTo, '2026-11-30', '11월은 30일까지');
    eq(r.prevDays, 30, '30일치');
    var feb = BM.report.build([], { mode: 'month', now: '2026-03-31', role: 'club', level: 'C조' });
    eq(feb.prevTo, '2026-02-28', '2월은 28일까지');
    var one = BM.report.build([], { mode: 'month', now: '2026-12-01', role: 'club', level: 'C조' });
    eq(one.prevTo, '2026-11-01', '1일이면 지난달 1일 하루');
    includes(one.compareText, '지난달 동기(11/1)', '하루면 날짜 하나로');
  });

  test('12/03 월간 리포트: 화면에 비교 기간이 분명히 보인다', function () {
    var rows = [
      rec({ date: '2026-12-02', minutes: 90, games: [[21, 18]], weakness: ['드라이브'] }),
      rec({ date: '2026-11-02', minutes: 60, games: [[21, 19]], weakness: ['드라이브'] })
    ];
    var r = BM.report.build(rows, { mode: 'month', now: '2026-12-03', role: 'club', level: 'C조' });
    var html = BM.report.bodyHtml(r);
    includes(html, '지난달 동기(11/1~11/3) 대비', '기간 줄');
    includes(html, '지난달 동기 대비', '운동량 섹션 제목');
    excludes(html, '지난달(2026년 11월)과 비교했어요', '예전 지난달 한 달 비교 문구 없음');
    /* 약점 비교 문구도 같은 기준을 씁니다 */
    includes(html, '지난달 동기', '약점 비교');
  });

  test('12/03 월간 리포트: 주간 비교는 예전 그대로', function () {
    var r = BM.report.build([], { mode: 'week', now: '2026-12-03', role: 'club', level: 'C조' });
    eq(r.from, '2026-11-27', '최근 7일 시작');
    eq(r.to, '2026-12-03', '오늘');
    eq(r.prevFrom, '2026-11-20', '직전 7일 시작');
    eq(r.prevTo, '2026-11-26', '직전 7일 끝');
    includes(r.compareText, '11월 20일', '주간 비교 문구');
    eq(r.compareShort, '직전 7일 대비', '주간 섹션 제목');
  });

  /* ============================================================
   * 2. 프로필 꾸미기 — 영구 하트 부스트 중복 정리
   * ============================================================ */

  test('12/03 꾸미기: 모달 안에 영구 하트 부스트 블록이 한 번도 없다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/my.js');
    var start = js.indexOf('function decorateBody');
    ok(start > 0, 'decorateBody 있음');
    var body = js.slice(start, js.indexOf('function sheetScrollOf', start));
    excludes(body, '영구 하트 부스트 · 꾸미기', '제목 중복 없음');
    excludes(body, 'boostLine(', '부스트 카드 없음');
    excludes(body, 'data-act="boost"', '하트로 열기 버튼 없음');
    excludes(body, 'data-sub="boost"', '부스트 소제목 없음');
  });

  test('12/03 꾸미기는 사진·프레임·배경·아이콘·배지·기본 정보에 집중한다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/my.js');
    var start = js.indexOf('function decorateBody');
    var body = js.slice(start, js.indexOf('function sheetScrollOf', start));
    ['data-sec="avatar"', 'data-sub="badge"', 'data-sub="frame"', 'data-sub="bg"', 'data-sub="emoji"',
      'data-sec="level"', 'data-sec="gender"', 'data-sec="club"', 'data-act="deco-save"'
    ].forEach(function (needle) { includes(body, needle, needle); });
  });

  test('12/03 하트 섹션에는 영구 하트 부스트 카드가 그대로 한 번만', function () {
    var hearts = D.heartStatus(D.index([]), { key: 'u_me', nick: '나', level: 'C조' }, U.parseYmd('2026-12-03').getTime());
    var html = BM.views.my.heartCard(hearts);
    includes(html, 'data-region="boost"', '부스트 줄');
    includes(html, '영구 하트 부스트 · 꾸미기', '이름');
    includes(html, '하트 3개로 열기', '하트로 열기');
    eq((html.match(/data-region="boost"/g) || []).length, 1, '한 번만');
    eq((html.match(/영구 하트 부스트 · 꾸미기/g) || []).length, 1, '제목도 한 번만');
  });

  test('12/03 꾸미기 시트에 부스트 클릭 처리가 남아 있지 않다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/my.js');
    var start = js.indexOf('function openDecorateSheet');
    var body = js.slice(start, js.indexOf('function decorateDraft', start) > start
      ? js.indexOf('function decorateDraft', start)
      : start + 6000);
    excludes(body, 'data-act=\\"boost\\"', '꾸미기 시트 부스트 클릭 없음');
    /* MY → 하트에서 쓰는 흐름은 남아 있어야 합니다 */
    includes(js, 'function runBoost', 'runBoost 유지');
    includes(js, 'function boostLine', 'boostLine 유지');
  });

  /* ============================================================
   * 3. 내 라켓 · 스트링 / 내 커스텀 라켓
   * ============================================================ */

  test('12/03 라켓: 기록이 없으면 라켓 1 · 메인 한 칸만 펼친다', function () {
    var G = BM.gear;
    var html = G.sheetBody({});
    eq((html.match(/data-gear-item/g) || []).length, 1, '한 칸');
    includes(html, '라켓 1 · 메인', '첫 칸');
    excludes(html, '라켓 2 · 서브', '빈 서브 칸은 미리 펼치지 않음');
    includes(html, '+ 서브 라켓 추가하기', '서브 추가 단추');
  });

  test('12/03 라켓: 기록 없이 열어도(더하기로 열어도) 두 칸을 미리 펼치지 않는다', function () {
    var G = BM.gear;
    var html = G.sheetBody({}, true);
    eq((html.match(/data-gear-item/g) || []).length, 1, '한 칸');
    excludes(html, '라켓 2 · 서브', '빈 서브 칸 없음');
  });

  test('12/03 라켓: 라켓 2 값이 이미 있으면 두 칸을 바로 보여 준다', function () {
    var G = BM.gear;
    var me = { theme: { gears: [
      { racket: '아스트록스 88D', string: 'BG80', tension: 26 },
      { racket: '아크세이버 11', string: 'BG65', tension: 24 }
    ] } };
    var html = G.sheetBody(me);
    eq((html.match(/data-gear-item/g) || []).length, 2, '두 칸');
    includes(html, '라켓 1 · 메인', '첫 칸');
    includes(html, '라켓 2 · 서브', '둘째 칸');
    includes(html, 'value="아크세이버 11"', '둘째 자루 값');
    includes(html, '+ 라켓 한 자루 더', '세 번째는 한 자루 더');
  });

  test('12/03 라켓: 한 자루만 저장돼 있으면 서브는 단추로 펼친다', function () {
    var G = BM.gear;
    var me = { theme: { gears: [{ racket: '아스트록스 88D', string: 'BG80', tension: 26 }] } };
    var open = G.sheetBody(me);
    eq((open.match(/data-gear-item/g) || []).length, 1, '처음엔 한 칸');
    includes(open, '+ 서브 라켓 추가하기', '서브 단추');
    var add = G.sheetBody(me, true);
    eq((add.match(/data-gear-item/g) || []).length, 2, '단추로 펼치면 두 칸');
    includes(add, '라켓 2 · 서브', '서브 칸');
  });

  /* 내 커스텀 라켓 — 하단 상태 카드가 같은 말을 두 번 하지 않는다 */
  function rcState(gear) {
    var me = { key: 'u_me', nick: '나', level: 'C조', discipline: '복식', theme: { gear: gear || null } };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: { idx: D.index([]), hearts: { balance: 9 } },
      drafts: {}, ui: {}
    };
  }

  test('12/03 커스텀 라켓: 하단 줄 상태 문구가 한 번만 나온다', function () {
    var RC = BM.racketcustom;
    var today = U.ymd();
    var strung = U.ymd(U.addDays(U.parseYmd(today), -10));
    var html = RC.sheetBody(rcState({ racket: '아스트록스 88D', string: 'BG80', tension: 26, strungAt: strung, cycleDays: 60 }));
    var start = html.indexOf('class="rkhero');
    var end = html.indexOf('class="rkhearts', start);
    ok(start > 0 && end > start, '상태 카드와 하트 지갑 위치');
    var hero = html.slice(start, end);
    eq((hero.match(/줄 상태 좋아요/g) || []).length, 1, '상태 카드 안에서 한 번만');
    excludes(hero, 'rkhero__badge">줄 상태 좋아요', '배지와 제목이 겹치지 않음');
    includes(hero, 'rkhero__t">줄 상태 좋아요', '제목으로 한 번');
  });

  test('12/03 커스텀 라켓: 줄이 끊어진 때도 같은 말을 두 번 하지 않는다', function () {
    var RC = BM.racketcustom;
    var today = U.ymd();
    var strung = U.ymd(U.addDays(U.parseYmd(today), -90));
    var html = RC.sheetBody(rcState({ racket: '아스트록스 88D', tension: 26, strungAt: strung, cycleDays: 60 }));
    var start = html.indexOf('class="rkhero');
    var end = html.indexOf('class="rkhearts', start);
    var hero = html.slice(start, end);
    eq((hero.match(/줄 교체 시기가 지났어요/g) || []).length, 1, '교체 시기도 한 번만');
    excludes(hero, '일지', '일지로 줄을 살린다는 말 없음');
  });

  test('12/03 커스텀 라켓: 상태마다 다른 말이면 배지·제목 둘 다 보여 준다', function () {
    var RC = BM.racketcustom;
    var today = U.ymd();
    var strung = U.ymd(U.addDays(U.parseYmd(today), -58));   /* 교체까지 이틀 — 느슨 */
    var html = RC.sheetBody(rcState({ racket: '아스트록스 88D', tension: 26, strungAt: strung, cycleDays: 60 }));
    var start = html.indexOf('class="rkhero');
    var end = html.indexOf('class="rkhearts', start);
    var hero = html.slice(start, end);
    includes(hero, 'rkhero__badge">교체 임박', '배지');
    includes(hero, 'rkhero__t">줄 교체가 다가와요', '제목');
  });
})(this);
