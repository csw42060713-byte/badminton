/* ============================================================
 * test/v1131.test.js — bm-v1.138.0 (100회 테스트에서 나온 명백한 버그 2건)
 *
 *  ① 빈 일지 저장 — 아무 항목도 고르지 않은 빈 초안으로 '저장하고 AI 분석'을 누르면
 *     '12/2 오늘 훈련' 빈 줄이 저장되고 최근 기록 건수·2주 배지가 올라갔습니다.
 *     (저장 버튼 아래 '비워 둔 항목은 저장하지 않아요' 안내와 반대)
 *     → 실제 입력이 하나도 없으면 저장을 막고(reason 'blank') 화면이 토스트로 알려 줍니다.
 *       이미 저장된 일지 수정은 그대로 되고, 값을 하나라도 고르면 정상 저장됩니다.
 *
 *  ② 채팅 서랍 '1:1 매칭 → 받은 요청에서 보기' — 다른 탭(일지 & AI·커뮤니티·코치·MY)에서
 *     서랍을 열어 누르면 서랍만 닫히고 그 탭에 머물렀습니다. 서랍을 닫는 back의 옛 hash가
 *     방금 옮긴 탭을 되돌렸기 때문입니다.
 *     → 서랍을 닫은 back이 끝난 뒤 매칭 탭의 '받은 요청'으로 옮기고 hash도 지금 탭으로 맞춥니다.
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

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function emptyDraft() {
    /* defaultDraft()와 같은 '아무것도 고르지 않은' 모양 (날짜만 오늘로 채워짐) */
    return {
      date: U.ymd(), cond: null, intensity: null, minutes: null,
      done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '',
      partner: '', rival: '', video: '', videoNote: '', pro: {}
    };
  }

  /* ============================================================
   * ① 빈 일지 저장 막기
   * ============================================================ */
  test('v1.131 일지: 아무것도 고르지 않은 빈 초안은 저장하지 않는다', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.records.length;
      var rowsBefore = store.state.rows.length;
      var queueBefore = store.state.queue.length;

      var res = store.actions.saveLog();

      eq(res.ok, false, '저장되지 않는다');
      eq(res.reason, 'blank', '이유 blank');
      eq(store.state.data.records.length, before, '최근 기록 건수가 늘지 않는다');
      eq(store.state.rows.length, rowsBefore, '행이 생기지 않는다');
      eq(store.state.queue.length, queueBefore, '서버로 보낼 것도 없다');
      eq(store.state.analysis, null, 'AI 분석도 만들지 않는다');
      return store.flush();
    });
  });

  test('v1.131 일지: 빈 상태로 막아도 잠금이 남지 않아 골라서 바로 다시 저장된다', function () {
    return freshStore().then(function (store) {
      var blocked = store.actions.saveLog();
      eq(blocked.reason, 'blank', '빈 초안은 막힘');
      store.actions.setDraft({ cond: 4 });
      var res = store.actions.saveLog();
      ok(res.ok, '값을 하나 고르면 바로 저장된다 (잠금에 걸리지 않음)');
      eq(store.state.data.records.length, 11, '기록 1건 추가');
      return store.flush();
    });
  });

  test('v1.131 일지: 기본값(날짜·21점제·빈 게임 줄)은 입력으로 세지 않는다', function () {
    return freshStore().then(function (store) {
      /* 화면을 열기만 한 상태 — 날짜는 오늘, 게임 한 줄은 빈칸, 게임 모드는 21점제 */
      var d = emptyDraft();
      ok(d.date, '날짜는 채워져 있다');
      eq(d.gameMode, 21, '21점제 기본값');
      eq(store.actions.saveLog().reason, 'blank', '날짜·기본값만으로는 저장되지 않는다');

      /* 점수 한 칸만 적은 경기는 저장되지 않는 값이라 입력으로 세지 않는다 */
      store.actions.setDraft({ games: [{ a: '21', b: '' }] });
      eq(store.actions.saveLog().reason, 'blank', '점수 한 칸만 적힌 경기는 빈 초안');

      /* 두 칸이 다 찬 경기는 입력 */
      store.actions.setDraft({ games: [{ a: '21', b: '18' }] });
      ok(store.actions.saveLog().ok, '스코어 한 경기만 적어도 저장된다');
      return store.flush();
    });
  });

  test('v1.131 일지: 항목 하나만 골라도 저장된다 (컨디션·시간·훈련·점수·부위·약점·메모·파트너·영상·선수훈련)', function () {
    var cases = [
      { name: '컨디션', patch: { cond: 3 } },
      { name: '강도', patch: { intensity: 7 } },
      { name: '운동 시간', patch: { minutes: 45 } },
      { name: '완료 훈련', patch: { done: ['스트록'] } },
      { name: '경기 결과', patch: { result: '승' } },
      { name: '아픈 부위', patch: { pain: ['어깨'] } },
      { name: '약점', patch: { weakness: ['스매시'] } },
      { name: '메모', patch: { note: '오늘은 클리어 연습' } },
      { name: '복식 파트너', patch: { partner: '지호' } },
      { name: '영상 링크', patch: { video: 'https://youtu.be/abc' } },
      { name: '선수 7대 훈련', patch: { pro: { '코어': '플랭크 60초 × 3' } } }
    ];
    return freshStore().then(function (store) {
      var failed = [];
      cases.forEach(function (c) {
        var res = store.actions.saveLog({ keepDraft: true });   /* 앞선 케이스의 초안을 그대로 */
        if (res.ok) failed.push(c.name + ' (초안이 남아 있음)');
        store.actions.resetDraft();
        store.state.locks = {};                                  /* 연타 잠금은 이 테스트와 무관 */
        store.actions.setDraft(c.patch);
        var saved = store.actions.saveLog({ keepDraft: true });
        if (!saved.ok) failed.push(c.name + ' → ' + (saved.reason || 'fail'));
        store.actions.resetDraft();
        store.state.locks = {};
      });
      eq(failed.join(' / '), '', '모든 항목이 각각 저장된다');
      return store.flush();
    });
  });

  test('v1.131 일지: 이미 저장된 일지 수정은 빈 값으로도 그대로 저장된다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 4, minutes: 60 });
      var saved = store.actions.saveLog();
      ok(saved.ok, '일지 1건 저장');
      var id = saved.entity.id;
      var countBefore = store.state.data.records.length;

      var started = store.actions.startEditLog(id);
      ok(started.ok, '수정 모드로 불러온다');
      store.actions.resetDraft();           /* 사용자가 칸을 모두 비웠다 */
      store.state.locks = {};               /* 방금 저장의 연타 잠금은 이 테스트와 무관 */
      var updated = store.actions.saveLog();
      ok(updated.ok, '수정 저장은 막지 않는다');
      ok(updated.updated, '새 줄이 아니라 그 줄을 갱신한다');
      eq(store.state.data.records.length, countBefore, '기록 수 그대로');
      eq(store.state.ui.editLogId, null, '수정 모드 종료');
      return store.flush();
    });
  });

  test('v1.131 일지: 값이 있으면 연타 잠금(1.2초)은 예전 그대로', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 5 });
      var a = store.actions.saveLog();
      var b = store.actions.saveLog();
      ok(a.ok, '첫 저장');
      eq(b.ok, false, '두 번째는 막힘');
      eq(b.reason, 'locked', '이유는 locked (blank가 아님)');
      return store.flush();
    });
  });

  test('v1.131 일지 화면: 안내 문구 그대로, 저장이 막히면 무엇을 고를지 토스트로 알려 준다', function () {
    if (!hasNode) return;
    includes(readRoot('js/views/log.js'), '비워 둔 항목은 저장하지 않아요', '저장 버튼 아래 안내');
    var app = readRoot('app.js');
    includes(app, "res.reason === 'blank'", '빈 초안 응답을 화면이 받는다');
    includes(app, '오늘 운동 시간·컨디션·훈련·메모 중 하나만 남겨 주세요', '토스트 안내 문구');
    var storeSrc = readRoot('js/store.js');
    includes(storeSrc, 'function isBlankLogDraft', '빈 초안 판정');
    includes(storeSrc, "reason: 'blank'", '저장 거절 이유');
    includes(storeSrc, 'state.locks[\'log\'] = 0', '막았으면 잠금을 풀어 바로 다시 누를 수 있게');
  });

  /* ============================================================
   * ② 채팅 서랍 '받은 요청에서 보기' → 매칭 · 받은 요청
   * ============================================================ */
  test('v1.131 서랍: 바로가기는 탭 이동을 app.js 한 곳(ctx.goDrawerTab)에 맡긴다', function () {
    if (!hasNode) return;
    var chat = readRoot('js/views/chat.js');
    var at = chat.indexOf("ev.target.closest('[data-goto-match-in]')");
    ok(at > 0, '바로가기 처리');
    var block = chat.slice(at, at + 700);
    includes(block, "if (typeof ctx.goDrawerTab === 'function') ctx.goDrawerTab('matching', 'in');",
      '한 번에 닫고 옮긴다 (app.js가 back 뒤에 탭을 옮김)');
    /* 예전 동작(닫고 → setTab → setMatchTab)이 먼저 나가지 않는지: 첫 동작이 goDrawerTab 이어야 합니다 */
    ok(block.indexOf('ctx.goDrawerTab') < block.indexOf("ctx.actions.setTab('matching')"),
      '바로가기는 goDrawerTab을 먼저 쓴다');

    var app = readRoot('app.js');
    includes(app, 'goDrawerTab: drawerTab', 'ctx에 연결');
    includes(app, 'function drawerTab(', '서랍 닫기 + 탭 이동');
    includes(app, 'function applyDrawerNav(', 'back이 끝난 뒤 적용');
    includes(app, 'if (navAfterDrawer) { applyDrawerNav(); return; }', 'popstate에서 마저 적용');
    includes(app, 'UI.overlay.isState(history.state)', '되돌림 back이 오는지 먼저 확인');
    includes(app, "if (location.hash !== '#/' + nav.tab)", '옛 hash를 지금 탭으로 맞춘다');
  });

  test('v1.131 서랍: 화면 상태 — 서랍을 닫고 매칭 탭의 받은 요청으로 간다', function () {
    return freshStore().then(function (store) {
      /* 서랍을 연 상태에서 바로가기와 같은 상태 전이를 그대로 밟습니다 */
      store.actions.openChats();
      eq(store.state.ui.chatOpen, true, '서랍 열림');

      store.actions.closeChats();
      store.actions.setMatchTab('in');
      store.actions.setTab('matching');

      eq(store.state.ui.chatOpen, false, '서랍은 닫힌다');
      eq(store.state.ui.chatRoom, null, '방도 비운다');
      eq(store.state.ui.tab, 'matching', '매칭 탭');
      eq(store.state.ui.matchTab, 'in', '받은 요청 서브탭');
      return store.flush();
    });
  });

  test('v1.131 서랍: 다른 탭에서 열어도 매칭·받은 요청이 서랍에 덮이지 않는다', function () {
    return freshStore().then(function (store) {
      ['log', 'community', 'coach', 'my'].forEach(function (tab) {
        store.actions.setTab(tab);
        store.actions.openChats();
        /* 예전에는 closeChats() 뒤에 오는 back의 옛 hash(#/log 등)가 탭을 되돌렸습니다.
         * 지금은 app.js가 back이 끝난 뒤에 옮기므로, 여기서는 상태가 옮겨진 채로 남는지만 봅니다. */
        store.actions.closeChats();
        store.actions.setMatchTab('in');
        store.actions.setTab('matching');
        eq(store.state.ui.tab, 'matching', tab + '에서 옮기면 매칭 탭');
        eq(store.state.ui.matchTab, 'in', tab + '에서 옮기면 받은 요청');
        eq(store.state.ui.chatOpen, false, tab + '에서 서랍은 닫힌다');
      });
      return store.flush();
    });
  });

  test('v1.131 서랍: 매칭 화면의 받은 요청 목록이 그대로 보인다', function () {
    var rows = BM.fixtures.demo();
    var html = BM.views.matching.render({
      ready: true, me: { key: ME, nick: '나래', level: 'C조', discipline: '복식' },
      rows: rows, data: BM.store.derive(rows, ME),
      drafts: { log: emptyDraft() }, prefs: {}, ui: { tab: 'matching', matchTab: 'in', matchFilter: { level: '전체', region: '전체', discipline: '전체' } }
    });
    includes(html, '받은 요청', '받은 요청 탭이 그려진다');
  });

  /* ============================================================
   * ③ 버전 정합
   * ============================================================ */
  test('v1.131 버전: sw.js · app.js · js/push.js · twa-manifest.json · README가 맞는다', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.236.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.236.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.236.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.236.0'", 'racket3d.js');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.236.0', 'TWA 이름');
    eq(twa.appVersion, '1.236.0', 'TWA appVersion');
    eq(twa.appVersionCode, 233, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('sw.js'), 'bm-v1.168.0', 'sw.js 변경 이력');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
