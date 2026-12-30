/* ============================================================
 * test/ux1229-0600.test.js — 2026-12-29 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① '오늘 일지' 빈 폼 안내 문구 ↔ 실제 저장 활성화 조건 일치
 *      · 실제로는 '선수 7대 훈련'(스트록 등)·메모만 있어도 저장이 열리는데
 *        "운동 시간·컨디션 중 하나는 골라 주세요" 로만 안내해 어긋났습니다.
 *      · 버튼 아래 안내와 저장이 막혔을 때의 토스트를 실제 조건대로
 *        "운동 시간·컨디션·훈련·메모 중 하나는 남겨 주세요" 로 맞춥니다.
 *
 *   ② '비우기' 버튼 오노출 (지난 운동에서 채운 값 비우기)
 *      · '지난 운동 그대로 채우기'(또는 '방금 저장한 오늘 기록 그대로 채우기')로
 *        채운 값이 그대로 남아 있을 때만 '비우기' 버튼이 보입니다(state.ui.quickFill 지문).
 *      · 스트록 하나를 직접 눌러 적은 값만 있으면 '비우기'는 나오지 않습니다.
 *      · 값을 고치거나 저장하면 표시가 풀려 버튼도 사라집니다.
 *
 *   ③ '게임 연습 경기'를 체크하면 '경기 점수 선택' 접기가 저절로 펼쳐집니다
 *      · 선수 7대 훈련 아래 '게임 · 연습 경기' 칩과 동호인 '완료 훈련'의 '게임' 칩 둘 다.
 *      · 런닝만 체크했을 때는 접기가 그대로 닫혀 있습니다.
 *
 *  실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, LOG = BM.views.log;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var DAY = 24 * 60 * 60 * 1000;
  function day(offset) { return U.ymd(new Date(Date.now() + offset * DAY)); }

  function rec(opts) {
    opts = opts || {};
    return {
      id: opts.id || ('r1229_' + Math.random().toString(36).slice(2, 8)),
      type: '기록', date: opts.date || day(-1),
      minutes: opts.minutes == null ? 60 : opts.minutes,
      cond: opts.cond == null ? 7 : opts.cond,
      intensity: opts.intensity == null ? 6 : opts.intensity,
      done: opts.done || [], weakness: opts.weakness || [], pain: opts.pain || [],
      games: opts.games || [], note: opts.note || ''
    };
  }

  function draft(extra) {
    return Object.assign({
      date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    }, extra || {});
  }

  function stateOf(d, records, ui) {
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '조환비', level: 'C조', discipline: '복식',
        theme: { theme: 'th_def', avatar: '🦋' }, role: 'player' },
      rows: [], data: { records: records || [], idx: {}, hearts: { balance: 0 }, stats: {} },
      drafts: { log: d || draft() },
      ui: Object.assign({ tab: 'log', lastSavedLog: null, quickFill: null }, ui || {}),
      routine: {}, routinePref: false, stats: {}, analysis: null
    };
  }

  /* =========================================================
   * ① 빈 폼 안내 문구 ↔ 실제 저장 조건
   * ========================================================= */

  test('12-29 ① 빈 일지 안내가 실제 저장 조건(훈련·메모 포함)과 맞는다', function () {
    var iss = LOG.logIssues(draft());
    eq(iss.blocking.length, 1, '빈 폼은 막힘');
    eq(iss.blocking[0].key, 'blank', '빈 일지');
    includes(iss.hint, '운동 시간·컨디션', '기본 항목은 그대로');
    includes(iss.hint, '훈련', '훈련만 체크해도 저장되는 조건을 안내');
    includes(iss.hint, '메모', '메모만 적어도 저장되는 조건을 안내');
    includes(iss.hint, '운동 시간·컨디션·훈련·메모 중 하나는 남겨 주세요', '새 안내 문구');
    excludes(iss.hint, '운동 시간·컨디션 중 하나는 골라 주세요', '운동 시간·컨디션만 말하던 예전 문구는 아니다');
  });

  test('12-29 ① 빈 폼 화면: 저장 버튼이 잠기고 버튼 아래 안내도 새 문구다', function () {
    var html = LOG.render(stateOf(draft()));
    ok(/data-act="save-log" disabled aria-disabled="true"/.test(html), '빈 폼 저장 잠금');
    includes(html, '운동 시간·컨디션·훈련·메모 중 하나는 남겨 주세요', '버튼 아래 한 줄');
  });

  test('12-29 ① 실제로 저장을 여는 값들(스트록·메모·아픈 부위 등)이 안내한 조건과 맞다', function () {
    var cases = [
      { name: '스트록(7대 훈련)', d: draft({ pro: { '스트록': '클리어 100개' }, done: ['스트록'] }) },
      { name: '메모', d: draft({ note: '오늘은 클리어 연습' }) },
      { name: '아픈 부위', d: draft({ pain: ['어깨'] }) },
      { name: '약점 기술', d: draft({ weakness: ['드라이브'] }) },
      { name: '운동 시간', d: draft({ minutes: 60 }) },
      { name: '컨디션', d: draft({ cond: 6 }) }
    ];
    cases.forEach(function (c) {
      eq(LOG.logIssues(c.d).blocking.length, 0, c.name + '만 있어도 저장 통과');
      var html = LOG.render(stateOf(c.d));
      ok(!/data-act="save-log"[^>]*disabled/.test(html), c.name + '만 있으면 저장 버튼 활성');
      includes(html, '비워 둔 항목은 저장하지 않아요', c.name + ' 저장 가능할 때의 안내');
    });
  });

  test('12-29 ① 저장이 막혔을 때 토스트도 같은 말을 한다 (app.js)', function () {
    if (!hasNode) return;
    var app = readRoot('app.js');
    includes(app, "res.reason === 'blank'", '빈 초안 응답 처리');
    includes(app, '오늘 운동 시간·컨디션·훈련·메모 중 하나만 남겨 주세요', '토스트 문구');
    excludes(app, '오늘 운동 시간이나 컨디션을 하나만 골라 주세요', '예전 토스트 문구는 없앤다');
  });

  /* =========================================================
   * ② '비우기' 버튼은 채우기로 채운 값이 그대로일 때만
   * ========================================================= */

  test('12-29 ② 스트록 하나를 직접 눌러 적은 값만 있으면 비우기 버튼이 보이지 않는다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6, done: ['스트록'], weakness: ['드라이브'] });
    var st = stateOf(draft({ pro: { '스트록': '' }, done: ['스트록'] }), [prev]);
    var bar = LOG.quickFillBar(st);
    includes(bar, 'data-act="quick-fill"', '지난 운동 그대로 채우기 버튼은 그대로');
    excludes(bar, 'data-act="quick-fill-clear"', '직접 누른 스트록에는 비우기 없음');
    excludes(bar, 'quickfill__clear', '비우기 버튼 없음');
    excludes(bar, '지난 운동에서 채운 값 비우기', '헷갈리던 이름도 없다');
    eq(LOG.hasFillValues(st), true, '폼에 값은 있음');
    eq(LOG.quickFilled(st), false, '채우기로 채운 값은 아님');
  });

  test('12-29 ② 채우기 버튼으로 채운 직후에만 지문이 맞아 비우기 버튼이 보인다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6, done: ['스트록'], weakness: ['드라이브'] });
    var d = draft({ cond: 7, intensity: 6, minutes: 60, done: ['스트록'], weakness: ['드라이브'], note: '메모는 채우기 대상 아님' });
    var qf = { from: 'last', snap: LOG.fillSnapOf(d) };
    var st = stateOf(d, [prev], { quickFill: qf });
    eq(LOG.quickFilled(st), true, '채우기로 채운 그대로');
    var bar = LOG.quickFillBar(st);
    includes(bar, 'data-act="quick-fill-clear"', '비우기 버튼');
    includes(bar, 'aria-label="지난 운동에서 채운 값 비우기"', '지난 운동을 말하는 이름');
    includes(bar, '>비우기</button>', '버튼 글자');
    /* 방금 저장한 오늘 기록으로 채운 경우에는 이름이 다르다 */
    var saved = stateOf(d, [prev], { quickFill: { from: 'saved', snap: LOG.fillSnapOf(d) } });
    includes(LOG.quickFillBar(saved), 'aria-label="방금 저장한 기록에서 채운 값 비우기"', '방금 저장한 기록은 이름이 다름');
    /* 값을 하나라도 고치면 더 이상 '채운 값'이 아니라 버튼이 사라진다 */
    var editedD = Object.assign({}, d, { minutes: 45 });
    var edited = stateOf(editedD, [prev], { quickFill: qf });
    eq(LOG.quickFilled(edited), false, '값을 고치면 지문이 달라짐');
    excludes(LOG.quickFillBar(edited), 'data-act="quick-fill-clear"', '고친 뒤에는 비우기 없음');
    /* 메모처럼 채우기가 채우지 않는 칸은 지문에 들어가지 않는다 */
    eq(LOG.fillSnapOf(Object.assign({}, d, { note: '다른 메모' })), LOG.fillSnapOf(d), '메모는 지문 밖');
    /* 슬롯 서명이 달라져 화면이 그 자리에서 다시 그려진다 */
    ok(LOG.quickFillSig(st) !== LOG.quickFillSig(stateOf(d, [prev])), '채우기 표시가 서명에 들어간다');
  });

  test('12-29 ② 채우기 버튼이 채운 값에 표시를 남기고, 되돌리기는 표시도 되돌린다 (배선)', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, "ctx.store.state.ui.quickFill = { from: 'last', snap: fillSnapOf(ctx.store.state.drafts.log) };", '지난 운동 채우기 표시');
    includes(js, "ctx.store.state.ui.quickFill = { from: 'saved', snap: fillSnapOf(ctx.store.state.drafts.log) };", '방금 저장한 기록 채우기 표시');
    includes(js, 'var beforeQF = (clearSt.ui && clearSt.ui.quickFill) || null;', '비우기 전 표시 보관');
    includes(js, 'ctx.store.state.ui.quickFill = beforeQF;', '되돌리기 때 표시 복원');
    includes(js, 'function quickFilled(state)', '채운 값 판별');
    includes(js, 'function fillSnapOf(d)', '값 지문');
  });

  test('12-29 ② store: 값을 손대거나 저장하면 quickFill 표시를 푼다 (직접 입력을 채우기로 오해하지 않게)', function () {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      store.state.locks = {};
      store.actions.setDraft({ done: ['스트록'], minutes: 60 });
      store.state.ui.quickFill = { from: 'last', snap: LOG.fillSnapOf(store.state.drafts.log) };
      eq(LOG.quickFilled(store.state), true, '표시한 직후에는 채운 값');
      store.actions.setDraft({ minutes: 45 });
      eq(store.state.ui.quickFill, null, '값을 고치면 표시를 풂');
      store.actions.setDraft({ minutes: 60 });
      store.state.ui.quickFill = { from: 'last', snap: LOG.fillSnapOf(store.state.drafts.log) };
      var res = store.actions.saveLog();
      ok(res.ok, '저장 성공');
      eq(store.state.ui.quickFill, null, '저장하면 표시를 풂');
      return store.flush();
    });
  });

  /* =========================================================
   * ③ '게임 연습 경기' → '경기 점수 선택' 자동 펼침
   * ========================================================= */

  test('12-29 ③ 완료 훈련에 게임이 있으면 경기 점수 선택 접기가 펼쳐진다', function () {
    eq(LOG.gameChecked({ done: ['게임'] }), true, '게임 체크');
    eq(LOG.gameChecked({ done: ['런닝'] }), false, '런닝만');
    eq(LOG.gamesShouldOpen({ done: ['게임'] }), true, '게임만 있어도 펼침');
    eq(LOG.gamesShouldOpen({ done: ['런닝'] }), false, '런닝만 있으면 그대로 닫힘');
    eq(LOG.gamesShouldOpen({ games: [{ a: '21', b: '18' }], done: [] }), true, '점수가 있으면 펼침');
    eq(LOG.gamesShouldOpen({ done: [], games: [{ a: '', b: '' }] }), false, '빈 점수는 닫힘');

    var closed = LOG.render(stateOf(draft()));
    includes(closed, '<details class="fold" data-fold="games">', '기본은 닫힌 접기');
    var opened = LOG.render(stateOf(draft({ done: ['게임'] })));
    includes(opened, '<details class="fold" data-fold="games" open>', '게임을 체크하면 펼쳐진 채 그려진다');
    includes(opened, '경기 점수 <small>선택</small>', '경기 점수 선택 요약');
    var runOnly = LOG.render(stateOf(draft({ done: ['런닝'] })));
    includes(runOnly, '<details class="fold" data-fold="games">', '런닝만 체크하면 접기는 닫힌 채');
  });

  test('12-29 ③ 게임 칩을 켜면 그 자리에서 접기를 펼친다 (배선)', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, "if (!extraWasOn && extraName === '게임') openGamesFold(form);", '7대 훈련 아래 게임 · 연습 경기 칩 배선');
    includes(js, "if (name === 'done' && vals.indexOf('게임') >= 0) openGamesFold(form);", '동호인 완료 훈련 게임 칩 배선');
    includes(js, 'function openGamesFold(scope)', '접기 여는 함수');
    var el = { open: false };
    var scope = { querySelector: function (sel) { return sel === '[data-fold="games"]' ? el : null; } };
    eq(LOG.openGamesFold(scope), true, '닫힌 접기를 열었다');
    eq(el.open, true, 'open = true');
    eq(LOG.openGamesFold(scope), false, '이미 열려 있으면 그대로');
    eq(LOG.openGamesFold(null), false, '없으면 조용히 지나간다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
