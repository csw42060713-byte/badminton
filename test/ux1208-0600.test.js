/* ============================================================
 * test/ux1208-0600.test.js — bm-v1.153.0 (2026-12-08 06시 점검 미리보기)
 *
 *  ① 일지 & AI — '관절 보호 체크'가 오늘 직접 고른 통증 부위를 맨 위에 두고,
 *     최근 일지에서 가져온 부위는 "최근 일지(12/5)에서 어깨 통증을 남겼어요"로 구분한다
 *  ② 일지 & AI — 저장 직후 알림에서 마지막 항목(스트록)과 다음 안내가 붙어 읽히지 않는다
 *  ③ 인스타 공유 카드 → 버스트 영상 — 영상 화면 안에서 바로 다른 일지를 골라 다시 만든다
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

  var ME = 'u_1208_me';
  var TODAY = U.ymd();
  var YESTERDAY = U.ymd(U.addDays(new Date(), -1));

  function rec(date, extra) {
    return Object.assign({
      id: 'r_' + date, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: ME,
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], games: [], pain: []
    }, extra || {});
  }

  function analyze(draft, records) {
    return BM.ai.analyze({
      draft: draft, records: records || [], level: 'C조', nick: '나래', discipline: '복식'
    });
  }

  /* 분석 카드를 그리는 데 필요한 최소 상태 (v127 테스트와 같은 모양) */
  function logState(an, draft) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: { log: draft || { date: TODAY, cond: null } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 저장 알림 한 줄을 그리는 데 필요한 최소 상태 */
  function savedState(saved, rows) {
    var list = rows || [rec(YESTERDAY)];
    return {
      ready: true, mode: 'local', rows: list,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식' },
      data: BM.store.derive(list, ME),
      drafts: { log: { date: TODAY } },
      ui: { tab: 'log', lastSavedLog: saved },
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* ============================================================
   * ① 관절 보호 체크 — 오늘 고른 부위 우선 & 최근 일지 구분
   * ============================================================ */

  test('v1.153 관절: 오늘 고른 발목이 최근 일지 어깨보다 앞에 오고, 어깨는 "최근 일지(12/5)"로 적힌다', function () {
    var g = BM.ai.jointGuard(['발목', '어깨'], ['드라이브'], {
      intensity: 6, minutes: 60, level: 'C조',
      todayPains: ['발목'], painLast: { '어깨': '2026-12-05' }
    });
    eq(g.lower.level, 'pain', '오늘 고른 발목은 통증 단계');
    eq(g.shoulder.level, 'past', '최근 일지 어깨는 past 단계');
    includes(g.lower.reason, '발목을 오늘 통증 부위로 남겼어요', '오늘 고른 부위 안내');
    excludes(g.lower.reason, '발목·무릎을 오늘 통증 부위로 남겼어요', '오늘 고르지 않은 부위를 오늘로 부르지 않음');
    includes(g.shoulder.reason, '최근 일지(12/5)에서 어깨 통증을 남겼어요', '최근 일지 날짜를 밝힘');
    excludes(g.shoulder.reason, '어깨를 오늘 통증 부위로 남겼어요', '어깨를 오늘 통증으로 적지 않음');
    eq(g.areas.join(' / '), '무릎·발목 / 어깨', '오늘 고른 발목 카드가 먼저');
    eq(g.label, '무릎·발목 · 어깨', '접기 요약도 같은 순서');
    eq(g.painToday.join(','), '발목', '오늘 부위');
    eq(g.painPast.join(','), '어깨', '최근 일지 부위');
  });

  test('v1.153 관절: 같은 카드에 오늘 발목 + 최근 일지 무릎이 섞이면 부위별로 나눠 적는다', function () {
    var g = BM.ai.jointGuard(['발목', '무릎'], [], {
      intensity: 6, minutes: 60, todayPains: ['발목'], painLast: { '무릎': '2026-12-03' }
    });
    includes(g.lower.reason, '발목을 오늘 통증 부위로 남겼어요', '오늘 부위');
    includes(g.lower.reason, '최근 일지(12/3)에서 무릎 통증을 남겼어요', '최근 일지 부위');
    excludes(g.lower.reason, '발목·무릎을 오늘 통증 부위로 남겼어요', '묶어서 오늘로 부르지 않음');
  });

  test('v1.153 관절: 최근 일지에만 있는 부위는 "오늘" 대신 그 날짜로 안내한다', function () {
    var g = BM.ai.jointGuard(['어깨'], [], {
      intensity: 5, minutes: 40, todayPains: [], painLast: { '어깨': '2026-12-05' }
    });
    includes(g.shoulder.reason, '최근 일지(12/5)에서 어깨 통증을 남겼어요', '날짜로 안내');
    excludes(g.shoulder.reason, '어깨를 오늘 통증 부위로 남겼어요', '"오늘"로 적지 않음');
    /* 카드 안 '오늘 어깨 브레이크'도 같은 날짜 문장을 되풀이하지 않는다 */
    var brakeText = JSON.stringify(g.shoulder.brakeToday);
    excludes(brakeText, '어깨를 오늘 통증 부위로 남겼어요', '브레이크 카드도 오늘로 적지 않음');
    includes(brakeText, '최근에 아팠던 어깨예요', '브레이크 카드는 짧게');
  });

  test('v1.153 관절: 예전 호출(todayPains 없음)은 그대로 오늘 통증으로 동작한다', function () {
    var g = BM.ai.jointGuard(['어깨'], [], { intensity: 6, minutes: 60 });
    eq(g.shoulder.level, 'pain', '통증 단계');
    includes(g.shoulder.reason, '어깨를 오늘 통증 부위로 남겼어요', '예전 문구 그대로');
    eq(g.areas.join(' / '), '어깨', '부위 목록 그대로');
  });

  test('v1.153 분석: 오늘 발목 + 최근 30일 어깨 3회 기록이면 어깨가 최근 일지 부위로 내려간다', function () {
    var records = [
      rec('2026-12-01', { pain: ['어깨'] }),
      rec('2026-12-03', { pain: ['어깨'] }),
      rec('2026-12-05', { pain: ['어깨'] })
    ];
    var an = analyze({
      date: TODAY, cond: 6, intensity: 6, minutes: 60,
      pain: ['발목'], weakness: ['드라이브'], done: []
    }, records);
    eq(an.guard.shoulder.level, 'past', '최근 일지 어깨는 past');
    includes(an.guard.shoulder.reason, '최근 일지(12/5)에서 어깨 통증을 남겼어요', '가장 최근 날짜');
    eq(an.guard.lower.level, 'pain', '오늘 발목은 통증');
    includes(an.guard.lower.reason, '발목을 오늘 통증 부위로 남겼어요', '오늘 부위 안내');
    eq(an.guard.areas[0], '무릎·발목', '오늘 고른 부위가 첫 번째');
  });

  test('v1.153 화면: 관절 보호 체크 접기에서 오늘 발목 카드가 어깨 카드보다 위에 그려진다', function () {
    var an = analyze({
      date: TODAY, cond: 6, intensity: 6, minutes: 60,
      pain: ['발목'], weakness: ['드라이브'], done: []
    }, [rec('2026-12-05', { pain: ['어깨'] }), rec('2026-12-03', { pain: ['어깨'] }), rec('2026-12-01', { pain: ['어깨'] })]);
    var html = BM.views.log.render(logState(an, { date: TODAY, cond: 6, intensity: 6, minutes: 60, pain: ['발목'], weakness: ['드라이브'] }));
    includes(html, 'data-fold="guard"', '관절 보호 체크 접기');
    var lower = html.indexOf('무릎·발목 보호 체크');
    var shoulder = html.indexOf('어깨 보호 체크');
    ok(lower >= 0 && shoulder >= 0, '두 카드 모두 그려짐');
    ok(lower < shoulder, '오늘 고른 발목 카드가 먼저');
    includes(html, '최근 일지(12/5)에서 어깨 통증을 남겼어요', '최근 일지 문구가 화면에 나온다');
    excludes(html, '어깨를 오늘 통증 부위로 남겼어요', '오늘로 잘못 적지 않는다');
  });

  /* ============================================================
   * ② 저장 직후 알림 — 붙어 쓰기
   * ============================================================ */

  test('v1.153 저장 알림: 마지막 항목(스트록) 뒤에 마침표가 오고 다음 안내는 별도 줄이다', function () {
    var saved = rec(TODAY, { cond: 6, minutes: 60, done: ['스트록'] });
    var note = BM.views.log.savedNote(savedState(saved));
    includes(note, 'data-log-saved', '저장 직후 한 줄');
    includes(note, '스트록.', '마지막 항목 뒤에 마침표');
    includes(note, 'savednote__next', '다음 안내는 별도 줄');
    includes(note, '아래 칸은 새 일지용으로 비워 뒀어요', '다음 안내 그대로');
    excludes(note, '스트록아래', '붙어 읽히지 않음');
    /* 태그를 걷어도 두 문장이 구분된다 */
    var flat = note.replace(/<[^>]*>/g, '');
    excludes(flat, '스트록아래', '글자로도 붙지 않음');
    ok(flat.indexOf('스트록.') >= 0, '요약을 문장으로 닫음');
  });

  test('v1.153 저장 알림: 여러 항목을 남긴 날도 마지막 항목과 안내가 붙지 않는다', function () {
    var saved = rec(TODAY, { cond: 6, minutes: 95, done: ['스트록', '스매시'], weakness: ['드라이브'] });
    var note = BM.views.log.savedNote(savedState(saved));
    includes(note, '스트록·스매시', '완료 훈련 두 개');
    ok(/class="savednote__sum">[^<]*\.<\/span>/.test(note), '요약은 마침표로 닫힘');
    excludes(note, '드라이브아래', '마지막 항목과 안내가 붙지 않음');
    includes(note, '새 일지용으로 비워 뒀어요', '다음 안내');
  });

  /* ============================================================
   * ③ 버스트 영상 — 영상 화면 안에서 일지 바꾸기
   * ============================================================ */

  function cardState(records) {
    var rows = records || [];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', club: '나래울',
        theme: { theme: 'th_night', gear: { custom: { body: 'power77', frame: 'gold', string: 'gold', grip: 'charcoal', stencil: 'star', charm: 'none', effect: 'goldbolt', initial: 'SW', unlocked: [] } } } },
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null } },
      ui: { tab: 'log' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return { store: { state: st } };
  }

  test('v1.153 버스트 영상: 영상 화면 안에 일지 고르는 드롭다운이 있다', function () {
    var sc = BM.sharecard;
    var ctx = cardState([rec(TODAY, { done: ['스매시'] }), rec(YESTERDAY, { done: ['스트록'] })]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().video = true;
    var html = sc._sheetBody(ctx);
    includes(html, 'data-sc-vrecord', '일지 고르기 드롭다운');
    includes(html, '어느 일지로 만들까요', '라벨');
    ok((html.match(/<option/g) || []).length >= 2, '일지 2건 이상');
    includes(html, 'data-sc-vsave', '영상 저장 버튼 그대로');
    includes(html, 'class="sc__vcanvas"', '영상 캔버스 그대로');
  });

  test('v1.153 버스트 영상: 일지를 바꾸면 그 기록으로 영상을 다시 만든다', function () {
    if (!hasNode) return;
    var src = readRoot('js/sharecard.js');
    includes(src, "closest('[data-sc-vrecord]')", '드롭다운 change 처리');
    includes(src, 'ui.recordId = vid', '고른 일지로 교체');
    includes(readRoot('styles.css'), '.sc__vpick', '드롭다운 스타일');
  });

  test('v1.153 버스트 영상: 카드 화면의 일지 고르기는 그대로 남는다', function () {
    var sc = BM.sharecard;
    var ctx = cardState([rec(TODAY), rec(YESTERDAY)]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    var html = sc._sheetBody(ctx);
    includes(html, 'data-sc-field="recordId"', '카드 화면 일지 선택 그대로');
    excludes(html, 'data-sc-vrecord', '카드 화면에는 영상 드롭다운 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
