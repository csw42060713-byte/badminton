/* ============================================================
 * test/ux1209-0600.test.js — 12-09 아침 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *  ① 일지 & AI — '관절 보호 체크'를 펼치면 과거 기록까지 5~6장이 한꺼번에 펼쳐져
 *     스크롤이 길고, 정작 오늘 고른 부위(허리) 카드가 뒤에 있던 문제.
 *     → 오늘 고른 부위 카드를 맨 위에 두고, 지난 기록·보조 프로그램은
 *       '지난 기록 · 보조 프로그램' 한 접기(기본 접힘)로 모읍니다.
 *  ② 일지 & AI — 저장 직후 요약에 오늘 고른 아픈 부위가 빠지고,
 *     진단 첫 카드에 지난 일지(12/5) 약점 카드가 오늘 카드보다 먼저 서던 문제.
 *     → 요약에 '허리 통증'을 넣고, 진단은 오늘 저장한 통증·약점 카드를 앞에 세웁니다.
 *  ③ 코치 — '피드백 요청'으로 연 1:1 채팅 상단이 일반 매칭 대화처럼
 *     '· 매칭 오래전'으로만 보이던 문제.
 *     → '코치 피드백' 배지와 한 줄 안내로 구분하고, 매칭 활동 상태는 띄우지 않습니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var ME = 'u_1209_me';
  var TODAY = U.ymd();
  var PAST_4 = U.ymd(U.addDays(new Date(), -4));
  var PAST_6 = U.ymd(U.addDays(new Date(), -6));

  function rec(date, extra) {
    return Object.assign({
      id: 'r_' + date, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: ME,
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], games: [], pain: []
    }, extra || {});
  }

  /* 12/5 — 어깨·무릎 통증 + 스매시 약점이 남아 있는 지난 일지 */
  var HISTORY = [
    rec(PAST_4, { intensity: 7, minutes: 90, done: ['스매시'], pain: ['어깨', '무릎'], weakness: ['스매시'] }),
    rec(PAST_6, { intensity: 5, minutes: 60, done: ['풋워크'], pain: ['무릎', '발목'], weakness: ['풋워크'] })
  ];

  function analyze(draft, records) {
    return BM.ai.analyze({
      draft: draft, records: records || [], level: 'C조', nick: '나래', discipline: '복식'
    });
  }

  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  function countOf(s, needle) { return String(s).split(needle).length - 1; }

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

  function savedState(saved, rows) {
    var list = rows || [rec(PAST_4)];
    return {
      ready: true, mode: 'local', rows: list,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식' },
      data: BM.store.derive(list, ME),
      drafts: { log: { date: TODAY } },
      ui: { tab: 'log', lastSavedLog: saved },
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 허리 통증 + 풋워크 약점으로 방금 저장한 날의 초안 */
  var HURRY_DRAFT = {
    date: TODAY, cond: 6, intensity: 5, minutes: 60, done: ['풋워크'],
    pain: ['허리'], weakness: ['풋워크'], note: ''
  };

  /* ============================================================
   * ① 관절 보호 체크 — 오늘 부위 최상단 + 나머지 한 접기
   * ============================================================ */

  test('12-09 관절: 오늘 고른 허리 카드가 맨 위에 서고, 지난 기록은 한 접기에 모인다', function () {
    var an = analyze(HURRY_DRAFT, HISTORY);
    eq(an.guard.painToday.join('·'), '허리', '오늘 통증은 허리');
    var html = BM.views.log.render(logState(an, HURRY_DRAFT));
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    includes(html, 'data-guard-today', '오늘 부위 안내 한 줄');
    includes(html, '오늘 고른 <b>허리</b>부터 확인하세요', '고른 부위를 이름으로 먼저');
    includes(html, 'data-fold="guard-more"', '지난 기록·보조 프로그램 접기');
    eq(countOf(html, 'data-fold="guard"'), 1, '관절 보호 접기는 한 칸');
    /* 몸통 코어(오늘 허리) 카드가 지난 기록 접기보다 앞에 선다 */
    var trunkAt = html.indexOf('data-trunk=');
    var moreAt = html.indexOf('data-fold="guard-more"');
    ok(trunkAt > 0 && moreAt > 0, '두 자리 모두 있음');
    ok(trunkAt < moreAt, '오늘 허리 카드가 접기보다 앞: trunk=' + trunkAt + ' more=' + moreAt);
    /* 지난 일지에서 온 카드는 접기 안으로 */
    var moreBody = html.slice(moreAt, html.indexOf('data-fold="care"', moreAt) > 0 ? html.indexOf('data-fold="care"', moreAt) : moreAt + 4000);
    includes(moreBody, '어깨 보호 체크', '지난 어깨 카드는 접기 안');
    ok(moreBody.indexOf('무릎·발목 보호 체크') > 0, '지난 무릎·발목 카드도 접기 안');
  });

  test('12-09 관절: 오늘 부위가 없으면 예전처럼 접기 없이 카드가 그대로 펼쳐진다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: ['풋워크'], note: '' };
    var an = analyze(draft, HISTORY);
    eq(an.guard.painToday.length, 0, '오늘 통증 없음');
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    excludes(html, 'data-fold="guard-more"', '오늘 부위가 없으면 접기를 만들지 않음');
    excludes(html, 'data-guard-today', '오늘 부위 안내도 없음');
  });

  test('12-09 관절: 접힌 줄 요약에도 오늘 부위가 맨 앞에 적힌다', function () {
    var an = analyze(HURRY_DRAFT, HISTORY);
    var html = BM.views.log.render(logState(an, HURRY_DRAFT));
    var head = plain(html.slice(html.indexOf('data-fold="guard"'), html.indexOf('data-fold="guard"') + 400));
    includes(head, '오늘 허리', '요약 첫머리에 오늘 부위');
  });

  /* ============================================================
   * ② 저장 직후 요약 · 진단 첫 카드
   * ============================================================ */

  test('12-09 저장: 방금 쓴 일지 요약에 오늘 고른 아픈 부위가 들어간다', function () {
    var saved = rec(TODAY, { cond: 6, minutes: 60, done: ['풋워크'], weakness: ['풋워크'], pain: ['허리'] });
    var note = BM.views.log.savedNote(savedState(saved));
    includes(note, '허리 통증', '아픈 부위가 요약에');
    includes(note, '풋워크', '오늘 한 훈련도 그대로');
    includes(note, '컨디션', '컨디션도 그대로');
    var flat = plain(note);
    includes(flat, '일지 · 60분', '날짜·시간 뒤에 이어 붙음');
    ok(flat.indexOf('허리 통증') < flat.indexOf('풋워크'), '아픈 부위는 훈련 이름보다 앞');
  });

  test('12-09 저장: 아픈 부위가 없는 날 요약은 예전과 같다', function () {
    var saved = rec(TODAY, { cond: 8, minutes: 50, done: ['스트록'] });
    var note = plain(BM.views.log.savedNote(savedState(saved)));
    excludes(note, '통증', '아픈 부위가 없으면 통증 말 없음');
    includes(note, '50분', '시간 그대로');
  });

  test('12-09 진단: 오늘 저장한 통증·약점 카드가 지난 일지 카드보다 앞에 선다', function () {
    var an = analyze(HURRY_DRAFT, HISTORY);
    var labels = an.insights.map(function (i) { return i.label; });
    eq(labels[0], '몸통 코어 · 허리 보호', '첫 카드는 오늘 허리: ' + labels.join(' | '));
    var trunkAt = labels.indexOf('몸통 코어 · 허리 보호');
    var footAt = labels.indexOf('스플릿 스텝 첫발');
    ok(footAt >= 0, '오늘 고른 풋워크 카드도 진단에 있음: ' + labels.join(' | '));
    /* 지난 일지 약점(스매시)으로 켜진 카드는 오늘 카드 뒤로 */
    var smashAt = labels.indexOf('스매시 타점·점프 힘');
    if (smashAt >= 0) {
      ok(smashAt > trunkAt, '지난 스매시 카드는 오늘 허리 뒤');
      ok(smashAt > footAt, '지난 스매시 카드는 오늘 풋워크 뒤');
    }
    ok(an.insights.length <= 6, '진단은 여섯 줄 이하: ' + an.insights.length);
  });

  test('12-09 진단: 오늘 직접 고른 약점이 없으면 예전처럼 지난 기록 카드 순서를 지킨다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 7, minutes: 90, done: [], pain: [], weakness: [], note: '' };
    var an = analyze(draft, HISTORY);
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('스매시 타점·점프 힘') >= 0, '지난 약점으로 켜진 카드는 그대로 남음: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '여섯 줄 이하');
  });

  /* ============================================================
   * ③ 코치 피드백 대화 구분
   * ============================================================ */

  function freshStore(rows) {
    U.writeJSON('bm_rows_v1', rows);
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  test('12-09 코치: 피드백 요청으로 연 대화는 헤더에 코치 피드백 배지·안내가 붙는다', function () {
    var rows = BM.fixtures.demo();
    /* 이미 1:1 매칭으로 한 번 친 사이 — 예전에는 매칭 방이 재사용돼 '매칭 오래전'으로 보였다 */
    return freshStore(rows).then(function (store) {
      var r = store.actions.openCoachChat('demo_net', '코치님, 오늘 일지 보고 한 줄 부탁드려요.');
      ok(r.ok, '대화 열기');
      eq(store.state.ui.chatCoach, 'demo_net', '코치 피드백 대화로 표시');
      var html = BM.views.chat.roomHtml(store.state);
      includes(html, 'data-coach-room="1"', '코치 피드백 방 표시');
      includes(html, '코치 피드백', '코치 피드백 이름');
      includes(html, 'data-coach-note', '헤더 아래 한 줄 안내');
      includes(plain(html), '최근 일지 요약을 담아 보낸 대화예요', '무엇을 보고 보낸 대화인지');
      excludes(html, 'presence--old', '매칭 활동 상태(오래전)는 띄우지 않음');
      excludes(plain(html), '매칭 오래전', '매칭 오래전 표기 없음');
      excludes(html, 'data-manner', '매칭 후기 카드도 띄우지 않음');
      return store.flush();
    });
  });

  test('12-09 코치: 새 코치 방도 같은 배지로 열리고, 요청 문구는 그대로 채워진다', function () {
    var rows = BM.fixtures.demo();
    rows.push(D.toRow({
      id: 'mentor_chi_1209', type: '멘토신청', createdAt: U.stamp(), nick: '콕집사', userKey: 'demo_chi',
      target: D.ADMIN_TARGET,
      payload: { status: '승인', type: '동호인 멘토', experience: '5년', reason: '기본기 봐드려요', submitted: U.stamp() }
    }));
    return freshStore(rows).then(function (store) {
      var text = '코치님, 오늘 일지(아픈 곳 허리) 보고 한 줄 부탁드려요.';
      var r = store.actions.openCoachChat('demo_chi', text);
      ok(r.ok, '대화 열기');
      eq(store.state.ui.chatRoom, D.coachRoomId(BM.seed.ME, 'demo_chi'), '코치 방 ID');
      eq(store.state.ui.chatDraft, text, '요청 문구 그대로');
      var html = BM.views.chat.roomHtml(store.state);
      includes(html, 'data-coach-room="1"', '코치 피드백 방 표시');
      includes(plain(html), '코치 피드백', '코치 피드백 이름');
      return store.flush();
    });
  });

  test('12-09 코치: 일반 매칭 대화는 예전 그대로 매칭·활동 상태를 보여 준다', function () {
    var rows = BM.fixtures.demo();
    return freshStore(rows).then(function (store) {
      var thread = store.state.data.threads.filter(function (x) { return x.other === 'demo_net'; })[0];
      ok(thread, '매칭 대화방');
      store.actions.openChat(thread.roomId, 'demo_net', '');
      eq(store.state.ui.chatCoach, '', '코치 피드백 아님');
      var html = BM.views.chat.roomHtml(store.state);
      excludes(html, 'data-coach-room', '코치 배지 없음');
      excludes(html, 'data-coach-note', '코치 안내 없음');
      includes(plain(html), '매칭', '매칭 표기 그대로');
      return store.flush();
    });
  });

  test('12-09 코치: 채팅을 닫으면 표시도 지워진다', function () {
    var rows = BM.fixtures.demo();
    return freshStore(rows).then(function (store) {
      store.actions.openCoachChat('demo_net', '코치님, 피드백 부탁드려요.');
      eq(store.state.ui.chatCoach, 'demo_net', '열 때 표시');
      store.actions.closeChat();
      eq(store.state.ui.chatCoach, '', '닫으면 지움');
      eq(store.state.ui.chatRoom, null, '방도 닫힘');
      return store.flush();
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
