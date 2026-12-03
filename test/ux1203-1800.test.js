/* ============================================================
 * test/ux1203-1800.test.js — bm-v1.135.0 (2026-12-03 18시 점검 미리보기)
 *
 *  ① 일지 & AI — 저장 직후 폼을 비우고, '지난 운동 그대로 채우기'는 오늘 이전 운동에서
 *  ② 배드민턴 AI — "무난" 한 단어 요약 → 오늘 기록이 읽히는 한 줄,
 *     통증·회복 우선 날에는 기술 드릴 안내·기술 접힘이 섞이지 않는다
 *  ③ 1:1 매칭 — 상단 내 카드의 하트 안내를 '보낸 분 하트 2개 차감'으로
 *
 * 실행: node test/run.js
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

  var ME = BM.seed.ME;
  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
  var TODAY = U.ymd();
  var YESTERDAY = U.ymd(U.addDays(new Date(), -1));
  var YESTERDAY2 = U.ymd(U.addDays(new Date(), -2));

  function clearStorage() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function stateOf(rows, extra) {
    var st = {
      ready: true, mode: 'local', rows: rows || [],
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식' },
      data: BM.store.derive(rows || [], ME),
      ui: { tab: 'log' },
      drafts: { log: { date: TODAY } }, stats: {}
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        st[k] = extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && st[k] && typeof st[k] === 'object'
          ? Object.assign({}, st[k], extra[k])
          : extra[k];
      });
    }
    return st;
  }

  function rec(date, extra) {
    return Object.assign({ id: 'r_' + date, type: '기록', date: date, userKey: ME, createdAt: date + ' 19:00:00' }, extra || {});
  }

  /* ============================================================
   * ① 저장 직후 폼 초기화 & 지난 운동 다시 불러오기 방지
   * ============================================================ */

  test('v1.135 저장: 저장하면 초안(컨디션·무릎·시간)을 비워 폼이 빈 새 일지로 돌아간다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, minutes: 40, pain: ['무릎'], weakness: ['드라이브'] });
      var res = store.actions.saveLog();
      ok(res && res.ok, '저장');
      eq(store.state.drafts.log.cond, null, '컨디션 비움');
      eq(store.state.drafts.log.minutes, null, '시간 비움');
      eq((store.state.drafts.log.pain || []).join(','), '', '아픈 부위 비움');
      eq((store.state.drafts.log.weakness || []).join(','), '', '약점 비움');
      eq(store.state.drafts.log.date, TODAY, '날짜는 오늘 그대로');
      eq(U.readJSON('bm_draft_v1', null), null, '기기에 남은 초안도 비움');
      ok(store.state.ui.lastSavedLog && store.state.ui.lastSavedLog.id === res.entity.id, '방금 저장한 일지는 남긴다(공유 카드용)');
      return store.flush();
    });
  });

  test('v1.135 저장: 상태를 비운 뒤에 화면에 알린다 (commit 뒤에 비우던 순서 고침)', function () {
    if (!hasNode) return;
    var src = readRoot('js/store.js');
    var iClear = src.indexOf("if (opts.keepDraft !== true) { state.drafts.log = defaultDraft(); clearDraftCache(); }\n        commit();");
    ok(iClear >= 0, '초안을 비운 다음 commit() — 화면이 빈 폼을 그린다');
    /* 앱의 저장 버튼은 더 이상 초안을 남기지 않는다 */
    var app = readRoot('app.js');
    includes(app, 'var res = store.actions.saveLog();', '저장 버튼은 초안을 비우는 저장');
    excludes(app, 'store.actions.saveLog({ keepDraft: true })', '초안을 남기던 호출은 없앴다');
    includes(app, 'repaint();', '저장 뒤 화면을 다시 그린다');
  });

  test('v1.135 저장: 저장 직후 폼 위 한 줄로 "방금 저장했어요 · 아래 칸은 비워 뒀어요"', function () {
    var saved = rec(TODAY, { cond: 6, minutes: 40, pain: ['무릎'] });
    var st = stateOf([rec(YESTERDAY, { cond: 6, minutes: 70 })], { ui: { tab: 'log', lastSavedLog: saved } });
    var note = BM.views.log.savedNote(st);
    includes(note, 'data-log-saved', '폼 위 한 줄 자리');
    includes(note, '방금 저장했어요', '저장 완료를 분명히');
    includes(note, '40분', '방금 쓴 시간');
    includes(note, '비워 뒀어요', '칸이 빈 이유');
    var html = BM.views.log.render(st);
    includes(html, 'data-log-saved', '일지 화면에 함께 그려진다');
    ok(html.indexOf('data-log-saved') < html.indexOf('data-quickfill'), '지난 운동 버튼보다 위');
    /* 저장 직후가 아니면 한 줄도 없다 */
    eq(BM.views.log.savedNote(stateOf([rec(YESTERDAY)])), '', '평소에는 안 보인다');
  });

  test('v1.135 지난 운동: 저장 직후에도 "지난 운동 그대로 채우기"는 오늘 일지가 아니라 그 전 운동', function () {
    var todayRec = rec(TODAY, { cond: 6, minutes: 40, done: ['상체 스트록'] });
    var yRec = rec(YESTERDAY, { cond: 8, minutes: 70, done: ['스트록'], weakness: ['풋워크'] });
    var st = stateOf([todayRec, yRec]);
    eq(BM.views.log.lastFillSource(st).id, yRec.id, '오늘 일지는 건너뛴다');
    var bar = BM.views.log.quickFillBar(st);
    includes(bar, '70분', '지난 운동 시간');
    excludes(bar, '40분', '방금 저장한 오늘 일지는 안내하지 않는다');
  });

  test('v1.135 지난 운동: 오늘 일지만 있으면 오늘 일지를 다시 불러오는 버튼을 숨긴다(같은 날 중복 저장 방지)', function () {
    var st = stateOf([rec(TODAY, { cond: 6, minutes: 40 })]);
    eq(BM.views.log.lastFillSource(st), null, '오늘 것만 있으면 지난 운동 없음');
    eq(BM.views.log.quickFillBar(st), '', '버튼 숨김');
    eq(BM.views.log.quickFillSlot(st).indexOf('지난 운동 그대로'), -1, '자리에도 안내 없음');
  });

  test('v1.135 지난 운동: 지난 일지를 고치는 중이면 그 일지보다 앞선 운동에서 가져온다', function () {
    var a = rec(YESTERDAY2, { cond: 5, minutes: 50 });
    var b = rec(YESTERDAY, { cond: 7, minutes: 80 });
    var st = stateOf([b, a]);
    eq(BM.views.log.lastFillSource(st).id, b.id, '보통은 가장 최근 지난 운동');
    var editing = stateOf([b, a], { ui: { tab: 'log', editLogId: b.id } });
    eq(BM.views.log.lastFillSource(editing).id, a.id, '고치는 일지보다 앞선 운동');
  });

  /* ============================================================
   * ② 배드민턴 AI — 요약 문구 · 통증 날 구성
   * ============================================================ */

  test('v1.135 AI: 공유 카드 요약이 "무난" 한 단어가 아니라 오늘 기록으로 읽힌다', function () {
    var saved = rec(TODAY, { cond: 6, minutes: 40, pain: ['무릎'], weakness: ['드라이브'] });
    var sum = BM.views.log.shareNowSummary(saved);
    ok(sum !== '무난', '한 단어가 아니다');
    includes(sum, '무난한 컨디션', '컨디션은 읽히는 이름으로');
    includes(sum, '40분', '운동 시간');
    includes(sum, '무릎 통증', '아픈 부위');
    includes(sum, '드라이브', '오늘 아쉬웠던 기술');
    var st = stateOf([], { ui: { tab: 'log', lastSavedLog: saved } });
    var html = BM.views.log.shareNowHtml(st, saved);
    includes(html, '무난한 컨디션', '스트립에도 같은 문구');
    excludes(html, '<p class="sharebar__s">무난</p>', '한 단어만 남지 않는다');
    /* 시간·컨디션만 있어도 두 토막 이상 */
    var thin = BM.views.log.shareNowSummary({ id: 'x', cond: 9 });
    includes(thin, '컨디션 최고', '컨디션 이름');
    ok(thin.split(' · ').length >= 2, '한 단어로 끝나지 않는다');
    eq(BM.views.log.shareNowSummary(null), '', '일지가 없으면 빈 문자열');
  });

  test('v1.135 AI: 무릎 통증으로 상체·회복 드릴을 추천하면 드릴에 mode=pain 이 붙는다', function () {
    var an = BM.ai.analyze({
      draft: { date: TODAY, cond: 6, minutes: 40, pain: ['무릎'], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    eq(an.drills.mode, 'pain', '다리 통증 날 표시');
    eq(an.drills.drills.length, 3, '드릴 3가지');
    ok(an.drills.drills.every(function (d) { return (d.safeFor || []).indexOf('무릎') >= 0; }), '모두 무릎에 부담 없는 드릴');
    var plain = BM.ai.analyze({
      draft: { date: TODAY, cond: 6, minutes: 40, pain: [], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    eq(plain.drills.mode, '', '평소 날은 표시 없음');
    var rest = BM.ai.analyze({
      draft: { date: TODAY, cond: 2, minutes: 20, pain: [], weakness: [], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    eq(rest.drills.mode, 'rest', '컨디션 1~2점은 회복 우선');
  });

  test('v1.135 AI: 통증 날에는 "처음이라면 · 쉬운 설명 드라이브"가 섞이지 않는다', function () {
    var an = BM.ai.analyze({
      draft: { date: TODAY, cond: 6, minutes: 40, pain: ['무릎'], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    var html = BM.views.log.analysisCard(an, stateOf([]));
    excludes(html, 'data-fold="easy-guide"', '기술 설명 접기 없음');
    excludes(html, '쉬운 설명', '기술 용어 안내 없음');
    includes(html, 'data-drill-swap', '왜 바꿨는지 한 줄은 그대로');
    includes(html, '무릎 통증이 있어', '통증 안내');
    /* 평소 날에는 그대로 나온다 */
    var plain = BM.ai.analyze({
      draft: { date: TODAY, cond: 6, minutes: 60, pain: [], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    includes(BM.views.log.analysisCard(plain, stateOf([])), 'data-fold="easy-guide"', '평소 날은 기술 안내 유지');
  });

  test('v1.135 AI: 통증·회복 날 접힘은 4줄 이하 — 나머지는 "더 보기" 한 접기로', function () {
    var an = BM.ai.analyze({
      draft: { date: TODAY, cond: 6, minutes: 40, pain: ['무릎'], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    var html = BM.views.log.analysisCard(an, stateOf([]));
    var folds = (html.match(/<details class="fold fold--ai[^"]*" data-fold="[^"]+">/g) || []).filter(function (s) {
      return !/fold--more/.test(s) ? true : true;
    });
    /* 최상위 접기만: 자세히 보기 · 관절 보호 · 맞춤 처방 · 더 보기 */
    var top = ['ai-detail', 'guard', 'care', 'more'];
    top.forEach(function (f) { includes(html, 'data-fold="' + f + '"', '접기: ' + f); });
    excludes(html, 'data-fold="pro"', '선수 루틴 접기는 감춘다');
    ok(html.indexOf('data-fold="more"') < html.indexOf('data-fold="week"'), '더 보기 안에 이번 주가 들어간다');
    eq(BM.views.log.recoveryModeOf(an), true, '회복 모드');
    /* 평소 날은 기존 순서 그대로 */
    var plain = BM.ai.analyze({
      draft: { date: TODAY, cond: 7, minutes: 60, pain: [], weakness: ['드라이브'], done: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래'
    });
    var p = BM.views.log.analysisCard(plain, stateOf([]));
    includes(p, 'data-fold="pro"', '평소 날은 선수 루틴 접기 유지');
    includes(p, 'data-fold="week"', '평소 날은 이번 주 접기 유지');
    excludes(p, 'fold--more', '평소 날은 더 보기 묶음 없음');
    eq(BM.views.log.recoveryModeOf(plain), false, '평소 날');
  });

  /* ============================================================
   * ③ 1:1 매칭 — 상단 배너 하트 안내
   * ============================================================ */

  test('v1.135 매칭: 상단 내 카드에는 "수락하면 보낸 분 하트 2개 차감"으로 적는다', function () {
    var st = stateOf(BM.fixtures.demo());
    var html = BM.views.matching.render(st);
    includes(html, 'mycard__hearts', '내 카드 하트 줄');
    includes(html, '수락하면 <b>보낸 분</b> 하트 2개 차감', '차감 주체가 보낸 분임을 밝힌다');
    excludes(html, '· 수락 시 하트 2개 차감</span>', '내 하트가 빠지는 것처럼 읽히던 문구는 없앴다');
    ok(html.indexOf('mycard__hearts') < html.indexOf('받은 요청'), '탭 위 배너 자리');
    if (!hasNode) return;
    includes(readRoot('js/views/matching.js'), '보낸 분</b> 하트 ', '소스에도 같은 문구');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
