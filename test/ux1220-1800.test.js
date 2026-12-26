/* ============================================================
 * test/ux1220-1800.test.js — 2026-12-20 18:00 동호인 사용성 점검 3건
 *
 *   ① 배드민턴 AI — 무릎 + 드롭·클리어
 *      · 무릎 통증이면 '드롭·클리어 위장'도 가드 — 전위 압박·앞뒤 이동 대신 제자리 폼 체크(강도 60%)
 *      · '자세히 보기' 동작·드릴 카드에서 오늘 코칭(무릎 슬개건 → 드롭·클리어 위장)이
 *        '하체 드릴 쉼' 바로 뒤 앞쪽에 선다 (지난 기록 카드 10~11번째 밀림 해소)
 *      · 요약 줄은 앞 3개 + '외 N개'로 줄어 11개가 줄줄이 이어지지 않는다
 *      · 보존: 오늘 통증 없는 날의 카드 순서·가드는 그대로
 *   ② 일지 — 최근 기록 카드 약점 축약 & 경기 미체크 시 '결과: 승' 오저장
 *      · 최근 기록 카드에서 아픈 부위 + 약점을 2개까지만 잘라 '클리어'가 가려지지 않는다
 *      · 점수를 비우고(게임 체크 끄고) 저장하면 초안의 옛 result('승')가 남지 않는다
 *   ③ 코치 탭 체험 모드 — 상단 배너 옆에 [로그인하기] 바로가기
 *      · [오늘 일지 남기기]와 나란히 서서 코치 카드 맨 밑까지 내려가지 않아도 된다
 *      · 누르면 MY › 계정 [로그인]과 같은 로그인 화면(signOut)으로 간다
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain, AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }

  var TODAY = U.ymd();
  var ME = 'demo_me';

  function rec(off, extra) {
    var date = U.ymd(U.addDays(new Date(), off));
    return Object.assign({
      id: 'r' + off, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: 'u_1220_me',
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], pain: [], games: []
    }, extra || {});
  }
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', weakness: [], pain: [], done: [], games: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '복식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1220_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2400).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  function cardCount(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }

  /* 지난 30일 기록 — 여러 약점·통증이 반복돼 카드가 10장 넘게 서는 상황 */
  var HISTORY = [
    rec(-2, { weakness: ['헤어핀', '풋워크'], pain: ['무릎'] }),
    rec(-4, { weakness: ['드라이브', '서브'], pain: ['어깨'] }),
    rec(-6, { weakness: ['클리어', '리시브'], pain: ['팔꿈치'] }),
    rec(-8, { weakness: ['헤어핀', '수비'], pain: ['무릎'] }),
    rec(-10, { weakness: ['드라이브', '풋워크'], pain: ['어깨'] }),
    rec(-12, { weakness: ['클리어', '서브'], pain: ['팔꿈치'] }),
    rec(-14, { weakness: ['헤어핀', '풋워크', '드라이브'], pain: ['무릎'] }),
    rec(-16, { weakness: ['클리어', '리시브', '수비'], pain: ['허리'] }),
    rec(-18, { weakness: ['드라이브', '서브'], pain: ['어깨'] }),
    rec(-20, { weakness: ['헤어핀', '풋워크'], pain: ['무릎'] }),
    rec(-24, { weakness: ['스매시'], pain: ['발목'] }),
    rec(-26, { weakness: ['스매시'], pain: ['발목'] }),
    rec(-30, { weakness: ['스매시'], pain: ['아킬레스건'] })
  ];
  var KNEE_DROP_DRAFT = { cond: 6, intensity: 6, minutes: 60, weakness: ['드롭', '클리어'], pain: ['무릎'], note: '', done: [] };

  /* =========================================================
   * ① 무릎 + 드롭·클리어 — 가드 · 카드 순서 · 요약
   * ========================================================= */

  test('12-20 18시 ① 무릎 통증이면 드롭·클리어 위장도 가드 — 이동 없이 제자리 폼 체크 60%', function () {
    var g = AI.dropClearDisguiseGuide({ weakness: ['드롭', '클리어'], pain: ['무릎'], todayPains: ['무릎'] }, { level: 'C조', discipline: '복식' });
    eq(g.on, true, '카드 켜짐');
    eq(g.guarded, true, '무릎 통증 = 가드');
    includes(g.guardLine, '무릎', '가드 줄에 무릎');
    includes(g.guardLine, '60%', '가드 60%');
    includes(g.guardLine, '전위 압박', '전위 압박 제외 안내');
    includes(g.drills[0].name, '이동 없음', '이동 없는 제자리 폼 체크');
    includes(g.drills[0].name, '강도 60%', '강도 60%');
    includes(g.drills[0].how, '전위', '전위 이동은 빼라고 안내');
    ok(g.why.indexOf('무릎 통증') >= 0, 'why 에 무릎 통증');
    var single = AI.dropClearDisguiseGuide({ weakness: ['드롭'], pain: ['무릎'], todayPains: ['무릎'] }, { level: 'C조', discipline: '단식' });
    eq(single.guarded, true, '단식도 무릎 가드');
    includes(single.drills[0].name, '슬로우드롭', '단식 무릎 가드는 슬로우드롭만');
    includes(single.drills[0].name, '이동 없음', '단식도 이동 없음');
    var noKnee = AI.dropClearDisguiseGuide({ weakness: ['드롭'], pain: [], cond: 7 }, { level: 'C조', discipline: '복식' });
    eq(noKnee.guarded, false, '무릎 통증 없으면 가드 아님(보존)');
    includes(noKnee.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' '), '전위', '보존: 평소 드릴은 그대로');
  });

  test('12-20 18시 ① 무릎 + 드롭·클리어 저장 — 하체 드릴 쉼 → 무릎 슬개건 → 드롭·클리어 위장 순서로 앞에 선다', function () {
    var an = analyze(KNEE_DROP_DRAFT, { records: HISTORY });
    eq(an.dropClearDisguise.guarded, true, '드롭·클리어 위장 무릎 가드');
    eq(an.kneePatellar.level, 'pain', '무릎 슬개건 오늘 통증');
    ok(an.todayWeak.indexOf('드롭') >= 0 && an.todayWeak.indexOf('클리어') >= 0, '오늘 약점 전달');
    ok(an.todayPain.indexOf('무릎') >= 0, '오늘 통증 전달');
    var html = BM.views.log.render(logState(an, KNEE_DROP_DRAFT, { records: HISTORY }));
    var pauseAt = html.indexOf('data-pause="leg"');
    var kneeAt = html.indexOf('data-knee-patellar=');
    var dcAt = html.indexOf('data-drop-clear=');
    var backAt = html.indexOf('data-backhand=');
    ok(pauseAt >= 0 && kneeAt > pauseAt, '하체 드릴 쉼 다음 무릎 슬개건');
    ok(dcAt > kneeAt, '무릎 슬개건 다음 드롭·클리어 위장');
    ok(backAt > dcAt, '지난 기록으로 켜진 백핸드보다 앞');
    var firstCard = html.match(/data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/);
    ok(firstCard && firstCard[0] === 'data-pause=', '첫 카드는 하체 드릴 쉼: ' + (firstCard && firstCard[0]));
    includes(html, 'data-drop-clear-guard="on"', '카드에 무릎 가드 표시');
    includes(html, 'data-knee-patellar="pain"', '무릎 슬개건 통증 단계');
    excludes(html, 'undefined', 'undefined 없음');
    excludes(html, 'NaN', 'NaN 없음');
  });

  test('12-20 18시 ① 자세히 보기 요약은 앞 3개 + 외 N개 — 11개 이름이 줄줄이 이어지지 않는다', function () {
    var an = analyze(KNEE_DROP_DRAFT, { records: HISTORY });
    var html = BM.views.log.render(logState(an, KNEE_DROP_DRAFT, { records: HISTORY }));
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
    includes(sum, '하체 드릴 쉼', '요약 첫 카드');
    includes(sum, '무릎 슬개건', '요약에 오늘 통증 카드');
    includes(sum, '드롭·클리어 위장', '요약에 오늘 약점 카드');
    includes(sum, '외 ' + (Number(m[1]) - 3) + '개', '나머지는 외 N개');
    excludes(sum, '서브·3구 주도권', '뒤 카드 이름은 요약에 늘어놓지 않음');
    ok(sum.length < 60, '요약이 짧다: ' + sum);
  });

  /* 2026-12-21 18:00 점검 — 오늘 통증이 없어도 오늘 고른 약점(드롭) 카드가 맨 앞으로 올라갑니다 */
  test('12-20 18시 ① (12-21 갱신): 오늘 통증 없어도 오늘 고른 약점(드롭) 카드가 맨 앞', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드롭'], pain: [], note: '', done: [] };
    var an = analyze(draft, {});
    var html = BM.views.log.render(logState(an, draft, {}));
    var backAt = html.indexOf('data-backhand=');
    var dcAt = html.indexOf('data-drop-clear=');
    var kpAt = html.indexOf('data-knee-patellar=');
    ok(dcAt >= 0 && backAt > dcAt, '오늘 약점(드롭) 카드인 드롭·클리어 위장이 백핸드보다 앞');
    ok(kpAt > dcAt, '무릎 슬개건은 드롭·클리어 위장 뒤');
    eq(an.kneePatellar.level, 'prevent', '무릎은 예방 루틴 그대로');
  });

  test('12-20 18시 ① 보존: 팔꿈치 통증 + 드라이브 날은 백핸드 엘보 → 드라이브·백핸드가 맨 앞', function () {
    var hist = [
      rec(-3, { weakness: ['클리어'], minutes: null }), rec(-10, { weakness: ['클리어'] }),
      rec(-17, { weakness: ['드라이브'] }), rec(-24, {}), rec(-31, {}), rec(-38, {})
    ];
    var draft = { cond: 6, intensity: null, minutes: null, pain: ['팔꿈치'], weakness: ['드라이브'], note: '', done: [] };
    var an = analyze(draft, { records: hist });
    var html = BM.views.log.render(logState(an, draft, { records: hist }));
    var elAt = html.indexOf('data-backhand-elbow=');
    var drAt = html.indexOf('data-drive-backhand=');
    ok(elAt >= 0 && drAt > elAt, '백핸드 엘보 다음 드라이브·백핸드');
    var firstCard = html.match(/data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/);
    ok(firstCard && firstCard[0] === 'data-backhand-elbow=', '첫 카드는 백핸드 엘보: ' + (firstCard && firstCard[0]));
  });

  /* =========================================================
   * ② 최근 기록 태그 · 결과 오저장
   * ========================================================= */

  test('12-20 18시 ② 최근 기록 카드에 아픈 부위·약점을 2개까지만 잘라 클리어가 가려지지 않는다', function () {
    var r = D.toRow({
      id: 'rec-1220-tag', type: '기록', createdAt: U.stamp(), date: TODAY,
      nick: '나래', userKey: 'u_1220_me', cond: 6, intensity: 6, minutes: 60,
      pain: ['무릎'], weakness: ['드롭', '클리어'], text: ''
    });
    var rows = [r];
    var st = logState(null, {}, { records: [D.fromRow(r)] });
    st.rows = rows;
    st.data.records = [D.fromRow(r)];
    var html = BM.views.log.render(st);
    var at = html.indexOf('data-record="rec-1220-tag"');
    ok(at >= 0, '최근 기록 카드');
    var seg = plain(html.slice(at, html.indexOf('</li>', at)));
    includes(seg, '무릎 · 드롭 · 클리어', '아픈 부위 + 약점 두 개 모두 보임');
  });

  test('12-20 18시 ② 게임 체크 끄고 점수 비우면 옛 결과(승)가 남지 않는다', function () {
    return Promise.resolve().then(function () {
      if (!hasNode) return;
      ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
        .forEach(function (k) { U.storage.removeItem(k); });
      U.writeJSON('bm_rows_v1', BM.fixtures.demo());
      var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
      return store.actions.init().then(function () {
        /* 1) 점수판에서 넣듯 점수·결과('승')·게임 체크가 있는 초안 → 2) 게임 체크 끄고 점수·완료훈련 비움 */
        store.actions.setDraft({
          cond: 6, intensity: 6, minutes: 60, games: [{ a: 21, b: 18 }], result: '승',
          done: ['게임'], pain: ['무릎'], weakness: ['드롭', '클리어']
        });
        store.actions.setDraft({ games: [{ a: '', b: '' }], done: [] });
        var saved = store.actions.saveLog();
        ok(saved.ok, '저장');
        var rec = store.state.data.records[0];
        eq(rec.games.length || 0, 0, '저장된 게임 점수 없음');
        eq(rec.result, '', '결과는 빈 값');
        var detail = plain(BM.views.log.recordDetail(rec, store.state));
        excludes(detail, '결과', '상세 모달에 결과 줄 없음');
        excludes(detail, '승', '상세 모달에 승 없음');
        includes(detail, '무릎', '아픈 부위는 그대로');
        return store.flush ? store.flush() : null;
      });
    });
  });

  test('12-20 18시 ② 보존: 점수가 있으면 결과는 점수에서 계산된다(승·패)', function () {
    return Promise.resolve().then(function () {
      if (!hasNode) return;
      ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
        .forEach(function (k) { U.storage.removeItem(k); });
      U.writeJSON('bm_rows_v1', BM.fixtures.demo());
      var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
      return store.actions.init().then(function () {
        store.actions.setDraft({ cond: 6, intensity: 6, minutes: 60, games: [{ a: 21, b: 18 }], result: '', done: ['게임'] });
        var saved = store.actions.saveLog();
        ok(saved.ok, '저장');
        eq(store.state.data.records[0].result, '승', '점수에서 계산한 승');
        store.state.locks = {};
        store.actions.setDraft({ cond: 6, games: [{ a: 15, b: 21 }], result: '승' });
        var saved2 = store.actions.saveLog();
        ok(saved2.ok, '두 번째 저장');
        eq(store.state.data.records[0].result, '패', '초안 result 가 아니라 점수에서 계산한 패');
        return store.flush ? store.flush() : null;
      });
    });
  });

  /* =========================================================
   * ③ 코치 탭 체험 모드 — 상단 [로그인하기] 바로가기
   * ========================================================= */

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }
  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }
  function coachRow() {
    return D.toRow({
      id: 'mentor-1220', type: '멘토신청', createdAt: U.stamp(), date: TODAY,
      nick: '코트선생', userKey: 'u_coach_1220', target: D.ADMIN_TARGET, status: '승인',
      payload: {
        type: '체육관 코치', affiliation: '나래울 배드민턴장', experience: '7년', awards: '시 대회 3위',
        intro: '스매시 폼을 봐드립니다.', proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(),
        level: 'B조', discipline: '복식'
      }
    });
  }
  function coachStateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
      rows: rows, data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null, intensity: null, minutes: null, done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '', pain: [], weakness: [], note: '' } },
      ui: { tab: 'coach', chatRoom: null, coachTab: 'feedback', coachPlayer: null },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '', stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  test('12-20 18시 ③ 코치(체험): 상단 배너 옆에 [로그인하기] 바로가기 — 코치 카드보다 위', function () {
    clearStorage();
    withSession(null);
    var rows = BM.fixtures.demo().concat([coachRow()]);
    var html = BM.views.coach.render(coachStateOf(rows));
    includes(html, 'data-coach-demo-note', '체험 모드 안내');
    includes(html, 'data-coach-gologin', '상단 로그인하기 바로가기');
    includes(html, 'data-coach-acts', '상단 버튼 줄');
    includes(html, '로그인하기', '버튼 글자');
    includes(html, '오늘 일지 남기기', '오늘 일지 남기기 그대로');
    var loginAt = html.indexOf('data-coach-gologin');
    var noteAt = html.indexOf('data-coach-demo-note');
    var firstCard = html.indexOf('class="coachcard"');
    ok(loginAt > noteAt, '안내 배너 아래');
    ok(firstCard < 0 || loginAt < firstCard, '코치 카드보다 위');
    var actsStart = html.indexOf('data-coach-acts');
    var actsEnd = html.indexOf('</div>', actsStart);
    var acts = html.slice(actsStart, actsEnd);
    ok(acts.indexOf('data-act="go-log"') >= 0 && acts.indexOf('data-coach-gologin') >= 0, '두 버튼이 한 줄에 나란히');
    eq(countOf(html, 'data-coach-gologin'), 1, '상단 로그인 바로가기 1개');
    eq(countOf(html, 'data-coach-login'), countOf(html, 'class="coachcard"'), '코치 카드의 로그인 단추는 그대로 카드마다 1개');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    withSession(null);
  });

  test('12-20 18시 ③ 코치: 상단 [로그인하기]를 누르면 로그인 화면(signOut)으로 간다', function () {
    if (!hasNode) return;
    withSession(null);
    var handlers = {};
    var rootStub = {
      addEventListener: function (type, fn) { handlers[type] = fn; },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; }
    };
    var called = { signOut: 0 };
    var ctx = {
      store: { state: coachStateOf(BM.fixtures.demo()) },
      actions: { setTab: function () {}, setCoachTab: function () {} },
      signOut: function () { called.signOut += 1; }
    };
    BM.views.coach.mount(rootStub, ctx);
    var prevented = false;
    handlers.click({
      target: { closest: function (sel) { return sel === '[data-coach-gologin]' ? {} : null; } },
      preventDefault: function () { prevented = true; }
    });
    eq(prevented, true, '기본 동작 막음');
    eq(called.signOut, 1, '로그인 화면으로 이동');
    withSession(null);
  });

  test('12-20 18시 ③ 코치(로그인): 상단 로그인 바로가기는 없고 [오늘 일지 남기기]만 있다', function () {
    clearStorage();
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var rows = BM.fixtures.demo().concat([coachRow()]);
    var html = BM.views.coach.render(coachStateOf(rows));
    excludes(html, 'data-coach-gologin', '로그인 상태에는 상단 로그인 바로가기 없음');
    excludes(html, 'data-coach-acts', '상단 두 버튼 줄 없음');
    excludes(html, 'data-coach-demo-note', '체험 안내 없음');
    includes(html, 'data-act="go-log"', '오늘 일지 남기기 그대로');
    withSession(null);
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
