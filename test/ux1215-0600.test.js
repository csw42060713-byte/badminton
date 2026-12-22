/* ============================================================
 * test/ux1215-0600.test.js — 2026-12-15 06:00 동호인 사용성 점검 3건
 *
 *   ① 인스타 공유 카드 — 카드 문구 입력칸이 늘 열려 있는데 프리셋 줄에 [직접 쓰기] 칩이
 *      남아 같은 일을 두 번 권했습니다(중복 제거). 문구 블록 다섯 개가 '사진 넣기'보다
 *      위를 길게 차지해 "1 사진 고르고 → 2 저장" 안내와 동선이 어긋났습니다(사진을 위로).
 *   ② 주간·월간 상세 리포트 — 시간을 안 적은 일지만 있으면 '운동 시간 0분(-95분)'이 떠서
 *      운동을 아예 안 한 것처럼 보였습니다('미입력' + 왜 그런지 한 줄). 결과를 글로 복사하거나
 *      이미지로 저장·공유하는 길도 없었습니다(두 단추 추가).
 *   ③ 내 커스텀 라켓 — "👀 잠긴 …도 먼저 입어 볼 수 있어요" 안내가 바디 칩 위·파츠 탭 위에
 *      두 번 나왔고(한 줄로), [🎨 꾸미기]를 누르면 무엇이 바뀌는지 설명이 없었습니다(한 줄).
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

  var ME = BM.seed.ME;

  /* =========================================================
   * 준비 — 공유 카드 시트
   * ========================================================= */
  function stateOf(rows) {
    rows = rows || [];
    return {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_night' }, club: '나래울' },
      rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}, realtime: 'off',
      routine: {}, routinePref: null, proPref: null
    };
  }

  function ctxOf(state) {
    return {
      store: { state: state },
      actions: { setPref: function () {}, setTheme: function () { return { ok: true }; } },
      repaint: function () {}
    };
  }

  function rec() {
    return {
      id: 'r_1215', type: '기록', userKey: ME, nick: '조환비', date: '2026-12-15',
      minutes: 95, cond: 8, intensity: 7, done: ['스트록', '풋워크'], team: '{}',
      games: [{ a: 21, b: 18 }], pain: ['무릎'], weakness: ['풋워크'], note: ''
    };
  }

  function uiOf(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', recordId: 'r_1215', photo: null,
      gym: '나래울', partner: '', rival: '', contest: '', event: '', result: '', compPartner: '', date: '2026-12-15',
      phrase: '셔틀릭스', phraseComp: '', phraseSize: 'm', lines: [], bg: 'court', filter: 'none', nums: 'show',
      deco: false, badge: true, win: true, racket: true, code: true, textPos: 'auto', ink: 'auto', frame: 'none', video: false
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  function sheet(patch) {
    var sc = BM.sharecard;
    sc._setState(uiOf(patch));
    return sc._sheetBody(ctxOf(stateOf([rec()])));
  }

  /* =========================================================
   * ① 인스타 공유 카드 — [직접 쓰기] 중복 제거 · 사진 먼저
   * ========================================================= */

  test('12-15 06:00 ① 카드 문구: 입력칸은 늘 열려 있고 [직접 쓰기] 칩은 없다', function () {
    var html = sheet({});
    includes(html, 'class="sc__phraseinput"', '늘 열린 입력칸');
    includes(html, 'data-sc-phrase="mintern"', '프리셋 칩은 그대로');
    eq((html.match(/data-sc-phrase="/g) || []).length, 5, '프리셋 5개만');
    excludes(html, 'data-sc-phrase="custom"', '직접 쓰기 칩 없음');
    excludes(html, '>직접 쓰기<', '같은 일을 두 번 권하지 않는다');
    includes(html, '지우고 바로 쓰면', '직접 쓰는 길은 입력칸 아래 한 줄이 맡는다');
  });

  test('12-15 06:00 ① 카드 문구: 대회 인증 탭도 같은 규칙(직접 쓰기 칩 없음)', function () {
    var html = sheet({ mode: 'comp', phraseComp: '12월 첫 대회' });
    includes(html, 'data-sc-field="phraseComp"', '대회 탭 제목 칸');
    excludes(html, 'data-sc-phrase="custom"', '대회 탭에도 직접 쓰기 칩 없음');
  });

  test('12-15 06:00 ① 시트 순서: 미리보기 → 사진 넣기 → 카드 문구', function () {
    var html = sheet({});
    var preview = html.indexOf('class="sc__preview');
    var photo = html.indexOf('class="field sc__photo"');
    var phrase = html.indexOf('class="field sc__phrase"');
    var lines = html.indexOf('data-sc-linesbox');
    var smash = html.indexOf('data-sc-smash="1"');
    var video = html.indexOf('data-sc-video="1"');
    var design = html.indexOf('data-sc-design="magazine"');
    ok(preview >= 0 && photo > preview, '사진은 미리보기 바로 아래');
    ok(phrase > photo, '문구 칸은 사진 아래');
    ok(lines > phrase, '내 문구는 문구 칸 뒤');
    ok(smash > lines && video > lines, '스매시 카드·버스트 영상도 문구 뒤');
    ok(design > video, '디자인은 그 아래');
  });

  test('12-15 06:00 ① 스매시 카드·스티커에서도 사진 칸 자리는 그대로(숨김) — 문구가 먼저 오지 않는다', function () {
    var smash = sheet({ design: 'smash' });
    var sticker = sheet({ design: 'sticker' });
    /* 사진 칸은 두 디자인에서 hidden — 문구 칸보다 앞에 있다가 숨겨진다 */
    includes(smash, 'class="field sc__photo" hidden', '스매시는 사진 칸 숨김');
    includes(sticker, 'class="field sc__photo" hidden', '스티커는 사진 칸 숨김');
  });

  test('12-15 06:00 ① 안내와 동선이 맞는다 — "1 사진 고르고 → 2 저장"', function () {
    var html = sheet({});
    includes(html, '사진 고르고', '한 줄 안내');
    var guide = html.indexOf('sc__guide');
    var photo = html.indexOf('class="field sc__photo"');
    ok(guide > 0 && photo > guide, '안내가 말하는 사진 버튼이 바로 아래에 있다');
  });

  /* =========================================================
   * ② 리포트 — 운동 시간 '0분' 오해 · 결과 복사/공유
   * ========================================================= */
  var NOW = '2026-12-15';
  function day(offset) { return U.ymd(U.addDays(U.parseYmd(NOW), offset)); }

  /* 시간을 안 적고 컨디션·약점만 적은 일지 — 12/15 아침 점검의 그 상황 */
  function noMinutesRec(i, extra) {
    extra = extra || {};
    return {
      id: 'r_nm' + i, type: '기록', date: day(-i), minutes: null,
      cond: 7, intensity: null, done: [], games: [], score: null,
      weakness: extra.weakness || [], pain: extra.pain || [], note: ''
    };
  }

  function buildOf(records, mode) {
    return BM.report.build(records, { mode: mode || 'week', now: NOW, role: 'club', level: 'C조' });
  }

  test('12-15 06:00 ② 시간을 안 적은 일지 5건: "0분"이 아니라 "미입력"', function () {
    var recs = [0, 1, 2, 3, 4].map(function (i) { return noMinutesRec(i, { weakness: ['풋워크'] }); });
    recs.push({ id: 'r_prev', type: '기록', date: day(-9), minutes: 95, cond: 7, done: [], games: [], weakness: [], pain: [], note: '' });
    var r = buildOf(recs);
    eq(r.current.sessions, 5, '이번 주 5건');
    eq(r.current.minutes, 0, '적힌 시간은 0분');
    eq(r.current.minuteSessions, 0, '시간을 적은 일지 0건');
    var html = BM.report.bodyHtml(r);
    includes(html, '<strong>미입력</strong>', '칸 값은 미입력');
    includes(html, '직전 7일 95분', '직전 7일에 적힌 시간은 그대로 보여 준다');
    includes(html, 'data-rpt-mnote="none"', '왜 0분이 아닌지 한 줄');
    includes(html, '운동 시간을 적은 일지는 없어요', '설명 문구');
    excludes(html, '<strong>0분</strong>', '운동을 안 한 것처럼 보이지 않는다');
    excludes(html, '-95분', '급감한 것처럼 읽히는 숫자 없음');
  });

  test('12-15 06:00 ② 시간을 적은 일지가 있으면 그대로 분으로 보여 준다', function () {
    var recs = [
      { id: 'a', type: '기록', date: day(0), minutes: 60, cond: 7, done: [], games: [], weakness: ['풋워크'], pain: [], note: '' },
      { id: 'b', type: '기록', date: day(-1), minutes: null, cond: 7, done: [], games: [], weakness: [], pain: [], note: '' },
      { id: 'c', type: '기록', date: day(-2), minutes: 30, cond: 7, done: [], games: [], weakness: [], pain: [], note: '' }
    ];
    var r = buildOf(recs);
    eq(r.current.minutes, 90, '적힌 시간 합계');
    eq(r.current.minuteSessions, 2, '시간을 적은 일지 2건');
    var html = BM.report.bodyHtml(r);
    includes(html, '<strong>90분</strong>', '적힌 시간은 그대로 분으로');
    includes(html, 'data-rpt-mnote="some"', '일부만 적었으면 그 사실을 알린다');
    includes(html, '2번</b>만 운동 시간을 적었어요', '몇 건이 적혔는지');
  });

  test('12-15 06:00 ② 다음 방향 줄도 "훈련은 5번 · 0분이에요"라고 하지 않는다', function () {
    var recs = [0, 1, 2, 3, 4].map(function (i) { return noMinutesRec(i); });
    var r = buildOf(recs);
    var all = r.direction.join(' ');
    excludes(all, '0분이에요', '운동을 안 한 것처럼 말하지 않는다');
    includes(all, '5번 남겼어요', '남긴 횟수는 그대로');
    includes(all, '운동 시간(분)을 같이 적으면', '다음에 무엇을 하면 되는지');
  });

  test('12-15 06:00 ② 결과 글로 복사 · 이미지 저장/공유 단추가 리포트에 있다', function () {
    var r = buildOf([
      { id: 'a', type: '기록', date: day(0), minutes: 60, cond: 7, done: [], games: [{ a: 21, b: 18 }], weakness: ['풋워크', '드라이브'], pain: ['무릎'], note: '' }
    ]);
    var html = BM.report.bodyHtml(r);
    includes(html, 'data-rpt-copy="1"', '글로 복사 단추');
    includes(html, 'data-rpt-share="1"', '이미지 저장·공유 단추');
    includes(html, '결과 글로 복사', '단추 이름');
    includes(html, '이미지 저장 · 공유', '단추 이름');
    var acts = html.indexOf('data-rpt-acts');
    var range = html.indexOf('rpt__range');
    ok(acts > range, '기간 줄 바로 아래에서 보인다');
    var src = readRoot('js/report.js');
    includes(src, "ev.target.closest('[data-rpt-copy]')", '복사 클릭 연결');
    includes(src, "ev.target.closest('[data-rpt-share]')", '공유 클릭 연결');
    includes(src, 'BM.sharecard.saveOrShare', '이미지는 공유카드의 저장·공유 길을 그대로');
  });

  test('12-15 06:00 ② 복사할 글: 숫자·약점·방향이 그대로 담기고 HTML 태그는 없다', function () {
    var r = buildOf([
      { id: 'a', type: '기록', date: day(0), minutes: 60, cond: 7, done: [], games: [{ a: 21, b: 18 }], weakness: ['풋워크'], pain: ['무릎'], note: '' },
      { id: 'b', type: '기록', date: day(-1), minutes: null, cond: 7, done: [], games: [], weakness: ['풋워크'], pain: [], note: '' }
    ]);
    var text = BM.report.textOf(r);
    includes(text, '셔틀릭스', '이름');
    includes(text, '주간', '기간 종류');
    includes(text, '훈련 2번', '훈련 횟수');
    includes(text, '운동 시간 60분', '적힌 시간');
    includes(text, '가장 자주 뜬 약점', '약점 묶음');
    includes(text, '1. 풋워크 2번', '약점 순위');
    includes(text, '아픈 부위: 무릎 1번', '아픈 부위');
    includes(text, '방향', '다음 방향');
    excludes(text, '<b>', '태그 없음');
    excludes(text, '<i', '태그 없음');
    /* 빈 리포트는 복사할 글이 없다 */
    eq(BM.report.textOf(buildOf([])), '', '기록이 없으면 빈 글');
  });

  test('12-15 06:00 ② 복사는 클립보드가 막혀도 예외 없이 끝난다(예전 웹뷰 대비)', function () {
    var p = BM.report.copyText('셔틀릭스 리포트');
    ok(p && typeof p.then === 'function', 'Promise 로 끝난다');
    var p2 = BM.report.copyText('');
    ok(p2 && typeof p2.then === 'function', '빈 글도 Promise');
  });

  /* =========================================================
   * ③ 내 커스텀 라켓 — 안내 한 줄 · [🎨 꾸미기] 설명
   * ========================================================= */
  var RC = BM.racketcustom;

  function rcState(custom) {
    var st = stateOf([]);
    st.me.theme = { theme: 'th_night', gear: { racket: '아스트록스', tension: 26, strungAt: U.ymd(U.addDays(U.parseYmd(NOW), -1)), cycleDays: 60 } };
    if (custom) st.me.theme.gear.custom = custom;
    return st;
  }

  test('12-15 06:00 ③ 잠긴 바디·파츠 안내는 화면에 한 번만', function () {
    var html = RC.sheetBody(rcState());
    eq((html.match(/data-rk-pv-hint/g) || []).length, 1, '한 번만');
    includes(html, '잠긴 바디·파츠는 먼저 입어 볼 수 있어요', '바디·파츠를 함께 말하는 한 줄');
    includes(html, '첫 탭 = 3D 미리보기(하트 그대로)', '규칙은 그대로');
    /* 예전 문구(두 번 나오던 것)는 사라진다 */
    excludes(html, '잠긴 파츠는 먼저 입어 볼 수 있어요', '예전 파츠 탭 안내 없음');
    excludes(html, '잠긴 바디도 먼저 입어 볼 수 있어요', '예전 바디 안내 없음');
  });

  test('12-15 06:00 ③ [🎨 꾸미기]를 눌렀을 때 무엇이 바뀌는지 한 줄로 알려 준다', function () {
    RC.stageModeSet('smash');
    var smash = RC.stageHtml(rcState());
    includes(smash, 'data-rk-mode-tip', '안내 줄');
    includes(smash, '라켓을 톡 치면 스매시가 터져요', '스매시 모드 설명');
    includes(smash, 'title="라켓을 톡 치면 스매시가 터져요 · 끌면 360° 회전"', '버튼 title');

    RC.stageModeSet('paint');
    var paint = RC.stageHtml(rcState());
    includes(paint, '라켓 부위를 톡 누르면 그 파츠 탭으로 바로 가요', '꾸미기 모드 설명');
    includes(paint, 'title="라켓 부위를 톡 누르면 그 파츠 탭으로 바로 가요 · 끌면 360° 회전"', '버튼 title');
    eq((paint.match(/data-rk-mode-tip/g) || []).length, 1, '안내 줄은 하나');
    RC.stageModeSet('smash');
  });

  test('12-15 06:00 ③ 모드 버튼을 눌러도 파츠·바디·하트 규칙은 그대로', function () {
    var html = RC.sheetBody(rcState());
    includes(html, 'data-rk-mode="smash"', '스매시 버튼');
    includes(html, 'data-rk-mode="paint"', '꾸미기 버튼');
    includes(html, 'data-rk-body="aero"', '바디 칩');
    includes(html, 'data-rk-group="frame"', '파츠 탭');
    var src = readRoot('js/racketcustom.js');
    includes(src, "data-rk-mode=\"paint\" aria-pressed=", '버튼 상태 표시');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
