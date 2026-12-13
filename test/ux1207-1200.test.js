/* ============================================================
 * test/ux1207-1200.test.js — 12-07 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 초보자 4주 루틴 — '감 잡는 포인트' 라벨과 본문이 붙어 읽혔습니다
 *      → 라벨을 작은 배지로 떼고 본문을 따로 두어 한눈에 구분됩니다.
 *   2) 초보자 4주 루틴을 펼치면 '주간 약점 챌린지'·'용어 사전'까지 쌓여 오늘 일지가
 *      한참 아래로 밀렸습니다 → 펼친 안쪽 위·아래에 [오늘 일지 바로 쓰기] 버튼으로
 *      일지 카드로 건너가고, 도착한 카드를 한 번 밝혀 줍니다.
 *   3) 선수 7대 훈련을 켜면 일반 '완료 훈련' 8종이 사라져 연습 경기(게임)와
 *      체력(런닝)을 체크할 곳이 없었습니다 → 7대 훈련 블록 아래에 '경기 · 체력' 칩.
 *      저장은 예전처럼 '완료 훈련' 칸(시트 26칸 그대로)으로 들어갑니다.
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

  function count(hay, needle) { return String(hay).split(needle).length - 1; }

  /* 일지 화면을 그릴 수 있는 최소 state (routine.test.js와 같은 모양) */
  function stateOf(routine, week, pref, draftPatch) {
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      bio: '소개', region: '경기', club: '나래울', theme: { theme: 'th_night' }
    };
    var draft = {
      date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', pro: {}
    };
    if (draftPatch) Object.keys(draftPatch).forEach(function (k) { draft[k] = draftPatch[k]; });
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, me.key, me),
      drafts: { log: draft },
      routine: routine || {},
      routinePref: pref,
      proPref: true,
      ui: {
        tab: 'log', matchFilter: { level: '전체', gender: '전체', region: '전체', discipline: '전체', query: '' },
        matchTab: 'find', matchSort: 'score', matchFilterOpen: '',
        chatRoom: null, chatOther: '', chatOpen: false, chatDraft: '',
        coachTab: '', coachPlayer: null, composer: '', composerTopic: '자유', replyTo: null,
        routineWeek: week || 0, lastSavedLog: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function checkTags(html, label) {
    ['section', 'div', 'ul', 'li', 'label', 'span', 'p', 'button', 'header', 'b', 'small'].forEach(function (tag) {
      var open = (html.match(new RegExp('<' + tag + '[ >]', 'g')) || []).length;
      var close = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
      eq(open, close, label + ': <' + tag + '> 태그 짝');
    });
  }

  /* =========================================================
   * 1. '감 잡는 포인트' — 라벨과 본문을 떼어 놓기
   * ========================================================= */
  test('12-07 루틴: 감 잡는 포인트 라벨과 본문이 붙어 있지 않다 (배지 + 본문)', function () {
    var html = BM.views.log.render(stateOf({}, 1));
    includes(html, '<b class="rtn__point-t">감 잡는 포인트</b>', '라벨은 배지 요소');
    includes(html, 'class="rtn__point-b">손에 힘을 빼고', '본문은 따로 감싼 요소');
    excludes(html, '<b>감 잡는 포인트</b>손', '예전처럼 라벨 뒤에 본문이 바로 붙지 않는다');
    excludes(html, '<b>감 잡는 포인트</b>', '예전 라벨 모양은 없다');
    eq(count(html, 'rtn__point-b'), 3, '1주차 연습 3개 모두 본문이 분리');
    eq(count(html, 'rtn__point-t'), 3, '1주차 연습 3개 모두 라벨');
  });

  test('12-07 루틴: 2주차도 4개 항목 모두 라벨·본문이 나뉜다', function () {
    var html = BM.views.log.render(stateOf({}, 2));
    eq(count(html, 'rtn__point-b'), 4, '2주차 연습 4개');
    includes(html, 'class="rtn__point-b">폰 전면 카메라로', '빈 스윙 포인트 본문');
    checkTags(html, '루틴 2주차');
  });

  test('12-07 루틴: 배지 스타일 — 라벨과 본문 사이에 간격과 배경이 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rtn__point-t', '배지 클래스');
    includes(css, 'margin-right: 6px', '본문과 6px 간격');
    includes(css, 'background: color-mix(in srgb, var(--accent-2) 13%, transparent)', '라벨 배경');
    includes(css, '.rtn__point-b', '본문 클래스');
    excludes(css, '.rtn__point b {', '예전 b 선택자는 쓰지 않는다');
  });

  /* =========================================================
   * 2. 루틴을 펼쳐도 오늘 일지로 바로 건너가기
   * ========================================================= */
  test('12-07 일지: 펼친 루틴에 [오늘 일지 바로 쓰기] 버튼이 있다', function () {
    var html = BM.views.log.render(stateOf({}, 1));
    /* 2026-12-12 18:00 점검 — 목록 끝 [오늘 일지 쓰러 가기]와 위·아래로 겹쳐 두 번 나오던 것을
     *  한 곳(펼치자마자 보이는 위)만 남겼습니다. */
    eq(count(html, 'data-act="jump-log"'), 1, '펼친 안쪽 한 곳');
    includes(html, '오늘 일지 바로 쓰기', '버튼 이름');
    excludes(html, '오늘 일지 쓰러 가기', '목록 끝 중복 단추 없음');
  });

  test('12-07 일지: 점프 버튼은 접힌 루틴에서는 보이지 않는 안쪽에 있다', function () {
    var html = BM.views.log.render(stateOf({}, 1));
    var open = html.indexOf('data-rtn');
    var jump = html.indexOf('data-act="jump-log"');
    var close = html.indexOf('</details>');
    ok(open >= 0 && jump > open, '버튼은 루틴 카드 안');
    ok(close > jump, '버튼은 펼친 내용(rtn__body) 안');
    var bodyStart = html.indexOf('rtn__body');
    ok(jump > bodyStart, '접혀 있을 때 감춰지는 rtn__body 안쪽');
  });

  test('12-07 일지: 점프는 일지 카드로 스크롤하고 도착한 카드를 밝힌다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, 'function jumpToLogForm(root)', '건너가기 함수');
    includes(js, 'form.scrollIntoView({ behavior: \'smooth\', block: \'start\' })', '부드럽게 이동');
    includes(js, 'data-form="log"', '목표는 오늘 일지 카드');
    includes(js, 'form.classList.add(\'is-jump\')', '도착 표시');
    includes(js, 'if (ev.target.closest(\'[data-act="jump-log"]\'))', '클릭 연결');
    var css = readRoot('styles.css');
    includes(css, '.card[data-form="log"].is-jump', '도착 애니메이션');
    includes(css, '.card[data-form="log"] { scroll-margin-top: 64px; }', '위쪽 여백만큼 띄워 붙이기');
    includes(css, '.rtn__jump-btn', '버튼 모양');
  });

  test('12-07 일지: 루틴·챌린지·용어 사전은 그대로 있고 일지 카드가 그 아래다', function () {
    var html = BM.views.log.render(stateOf({}, 1));
    var rtn = html.indexOf('data-region="routine"');
    var form = html.indexOf('data-form="log"');
    ok(rtn >= 0 && form > rtn, '일지 입력 카드는 루틴 뒤에 있다');
    includes(html, '주간 약점', '챌린지 자리 유지');
    includes(html, '용어 사전', '용어 사전 자리 유지');
  });

  /* =========================================================
   * 3. 선수 7대 훈련에서도 게임·런닝 체크
   * ========================================================= */
  test('12-07 선수: 7대 훈련 목록을 늘리지 않고 경기·체력 칩으로 둔다', function () {
    eq(D.PRO_ITEMS.length, 7, '7대 훈련은 일곱 개 그대로');
    eq(D.PRO_EXTRA.length, 2, '경기 · 체력 두 개');
    eq(D.PRO_EXTRA[0].name, '게임', '연습 경기');
    eq(D.PRO_EXTRA[1].name, '런닝', '체력');
    eq(D.proExtraByName('게임').hint, '연습 경기', '게임 안내');
    eq(D.proExtraByName('웨이트'), null, '목록에 없는 이름은 null');

    var html = BM.views.log.render(stateOf({}, 1, true, { pro: {}, done: [] }));
    eq(count(html, 'data-pro-toggle='), 7, '7대 훈련 버튼 7개');
    includes(html, 'data-pro-extra="게임"', '게임 칩');
    includes(html, 'data-pro-extra="런닝"', '런닝 칩');
    includes(html, '경기 · 체력도 함께', '칩 묶음 이름');
  });

  test('12-07 선수: 이미 체크한 게임·런닝은 켜진 상태로 보인다', function () {
    var html = BM.views.log.render(stateOf({}, 1, true, { pro: { '코어': '플랭크 60초' }, done: ['코어', '게임'] }));
    includes(html, 'data-pro-extra="게임" aria-pressed="true"', '게임 켜짐');
    includes(html, 'data-pro-extra="런닝" aria-pressed="false"', '런닝 꺼짐');
    includes(html, 'chip chip--sm pro__extra-chip is-on" data-pro-extra="게임"', '게임 칩 스타일');
    includes(html, 'data-pro-toggle="코어" aria-pressed="true"', '7대 훈련 체크도 그대로');
    checkTags(html, '선수 모드 일지');
  });

  test('12-07 선수: 7대 훈련이 켜져 있으면 예전 완료 훈련 칩은 안 나온다 (중복 없음)', function () {
    var html = BM.views.log.render(stateOf({}, 1, true, { pro: {}, done: [] }));
    excludes(html, 'data-chipgroup="done"', '일반 완료 훈련 칩 묶음 없음');
    includes(html, 'data-chipgroup="pain"', '다른 칩 묶음은 그대로');
  });

  test('12-07 선수: 게임·런닝 칩 코드는 완료 훈련에만 이름을 넣고 뺀다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, 'ev.target.closest(\'[data-pro-extra]\')', '칩 클릭 연결');
    includes(js, 'ctx.actions.setDraft({ done: curDone })', '완료 훈련 칸만 갱신');
    excludes(js, 'setDraft({ pro: curPro, done: curDone })', '7대 훈련 JSON은 건드리지 않는다');
    includes(js, 'D.PRO_EXTRA.map', '목록은 domain 한 곳에서');
  });

  test('12-07 선수: 저장하면 게임·런닝이 완료 훈련 칸으로 들어간다 (시트 26칸 그대로)', function () {
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    U.writeJSON('bm_rows_v1', rows);
    ['bm_draft_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_me_v1'].forEach(function (k) { U.storage.removeItem(k); });
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      store.actions.setDraft({
        cond: 6, minutes: 60,
        pro: { '코어': '플랭크 60초 × 3' },
        done: ['코어', '게임', '런닝']
      });
      var res = store.actions.saveLog();
      ok(res && res.ok, '저장 성공');
      var done = res.entity.done || [];
      ok(done.indexOf('게임') >= 0, '게임이 완료 훈련에 남는다');
      ok(done.indexOf('런닝') >= 0, '런닝이 완료 훈련에 남는다');
      ok(done.indexOf('코어') >= 0, '7대 훈련 이름도 그대로');
      eq(D.proOf(res.entity)['코어'], '플랭크 60초 × 3', '7대 훈련 내용은 훈련계획 칸으로');
      var cells = D.logCells(res.entity);
      includes(cells['완료훈련'], '게임', '시트 완료훈련 칸');
      includes(cells['완료훈련'], '런닝', '시트 완료훈련 칸');
      includes(cells['훈련계획'], '코어', '시트 훈련계획 칸');
      eq(Object.keys(cells).length <= D.COLS.length, true, '칸 수는 26칸을 넘지 않는다');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
