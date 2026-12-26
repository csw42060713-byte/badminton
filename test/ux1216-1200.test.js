/* ============================================================
 * test/ux1216-1200.test.js — 2026-12-16 점심 동호인 사용성 점검 (로컬 미리보기)
 *
 *   ① 코치 탭 — 상단 안내 4줄 겹침 정리 · 체험 모드 로그인 바로가기
 *      · 사용법·체험 모드 안내를 한 줄씩 핵심만 남겨 코치 카드가 바로 보이게 합니다.
 *      · 잠긴 [피드백 요청]·[1:1 채팅] 아래 'MY › 계정에서 로그인하면 열려요'를
 *        누를 수 있는 단추(data-coach-login)로 바꿔 로그인 화면으로 바로 갑니다.
 *
 *   ② 커뮤니티 › 일지 공유 글 — 날짜와 본문 사이 띄어쓰기
 *      · '12/3컨디션 6/10 · 아픈 곳 무릎' → '12/3 컨디션 6/10 · 아픈 곳 무릎'
 *        (새 공유 글을 만들 때 · 옛 글을 화면에 그릴 때 모두).
 *
 *   ③ 커뮤니티 › 게스트 모집 — 인접 급수 범위 칩
 *      · 단일 급수(무관·초심·D조·C조·B조·A조 이상) 옆에
 *        초심~D조 · D조~C조 · C조~B조 · B조~A조 이상 범위 칩을 더했습니다.
 *        저장은 지금처럼 meet.level 글자 하나라 새 칸·새 행이 없습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var COM = BM.views.community, COACH = BM.views.coach;
  var ME = BM.seed.ME;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function countOf(text, needle) {
    return String(text || '').split(needle).length - 1;
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  var TODAY = U.ymd();

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(rows) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows || BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () { return store; });
  }

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  function stateOf(rows, patch) {
    rows = rows || BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
      rows: rows, data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null, intensity: null, minutes: null, done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '', pain: [], weakness: [], note: '' } },
      ui: {
        tab: 'community', chatRoom: null, chatOther: '', chatDraft: '', coachTab: 'feedback', coachPlayer: null,
        composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: { name: '', floor: '', light: '', parking: '', shower: '' },
        composerBolt: { when: '', place: '', cap: '', level: '' }, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else if (k === 'data') st.data = Object.assign({}, st.data, patch.data);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  function coachRow() {
    return D.toRow({
      id: 'mentor-1216', type: '멘토신청', createdAt: U.stamp(), date: TODAY,
      nick: '코트선생', userKey: 'u_coach_1216', target: D.ADMIN_TARGET, status: '승인',
      payload: {
        type: '체육관 코치', affiliation: '나래울 배드민턴장', experience: '7년', awards: '시 대회 3위',
        intro: '스매시 폼을 봐드립니다.', proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(),
        level: 'B조', discipline: '복식'
      }
    });
  }

  /* =========================================================
   * ① 코치 — 상단 안내 줄이기 & 로그인 바로가기
   * ========================================================= */

  test('12-16 ① 코치(체험): 상단 안내는 한 줄만, 사용법 줄은 겹치지 않는다', function () {
    withSession(null);
    var st = stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } });
    var html = COACH.render(st);
    includes(html, '코치에게 피드백 받기', '제목');
    includes(html, 'data-coach-demo-note', '체험 모드 안내');
    includes(html, '체험 모드예요', '체험 모드 한 줄');
    includes(html, '코치 소개 보기', '코치 소개 미리보기 안내');
    includes(html, '로그인하면 열려요', '로그인하면 열린다는 안내');
    eq(countOf(html, 'class="coachnote coachnote--demo"'), 1, '체험 안내는 한 곳');
    excludes(html, 'class="coachflow"', '흐름 3단계 줄 없음');
    excludes(html, '일지 남기기 <i>→</i> 피드백 요청', '겹치던 사용법 줄 없음');
    excludes(html, '최근 일지 요약을 채운 채 1:1 채팅을 열어요', '겹치던 단추 설명 줄 없음');
    excludes(html, 'class="coachintro"', '체험 모드에서는 사용법 소개를 또 얹지 않음');
  });

  test('12-16 ① 코치(로그인): 사용법 안내는 한 줄(문단 하나)로 줄어든다', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var html = COACH.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(html, 'class="coachintro"'), 1, '소개 문단 하나');
    includes(html, '이미 남긴 일지로 바로 요청할 수 있어요', '일지가 있으면 바로 요청');
    includes(html, '최근 일지 요약이 담긴 1:1 채팅이 열립니다', '무엇이 열리는지');
    excludes(html, 'data-coach-demo-note', '로그인 상태에는 체험 안내 없음');
    excludes(html, 'class="coachflow"', '흐름 줄 없음');
    excludes(html, 'class="coachnote"', '겹치던 설명 줄 없음');
    excludes(html, 'coachcard__login', '로그인 바로가기 단추 없음');
    withSession(null);
  });

  test('12-16 ① 코치(체험): 잠긴 단추 아래 따로 있던 로그인 단추는 12-24 18시 점검으로 상단 [로그인하기] 한 곳만 남긴다', function () {
    withSession(null);
    var html = COACH.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(html, 'data-coach-login'), 0, '카드마다 있던 로그인 단추 없음');
    eq(countOf(html, 'data-coach-gologin'), 1, '상단 [로그인하기] 한 곳');
    includes(html, '로그인하면 열려요', '체험 안내에 로그인하면 열린다는 말');
    eq(countOf(html, 'class="btn btn--ghost btn--sm coachlock"'), 1, '이미 대화가 있는 네트앞여우는 피드백 요청만 잠금 · 없는 코치는 둘 다 잠금');
    includes(html, '<button type="button" class="btn btn--ghost btn--sm coachlock" data-coach-ask', '잠긴 피드백 요청 단추 그대로');
    var noChat = BM.fixtures.demo().filter(function (r) { return r[1] !== '매칭채팅' && r[1] !== '매칭신청'; });
    var html2 = COACH.render(stateOf(noChat, { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(html2, 'class="btn btn--ghost btn--sm coachlock"'), 2, '대화 없는 코치 카드 둘 다 잠금');
    withSession(null);
  });

  test('12-16 ① 코치: 로그인 단추를 누르면 로그인 화면(signOut)으로 간다', function () {
    withSession(null);
    var handlers = {};
    var rootStub = {
      addEventListener: function (type, fn) { handlers[type] = fn; },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; }
    };
    var called = { signOut: 0, tab: '' };
    var ctx = {
      store: { state: stateOf(BM.fixtures.demo()) },
      actions: { setTab: function (id) { called.tab = id; }, setCoachTab: function () {} },
      signOut: function () { called.signOut += 1; }
    };
    COACH.mount(rootStub, ctx);
    var prevented = false;
    handlers.click({
      target: { closest: function (sel) { return sel === '[data-coach-login]' ? {} : null; } },
      preventDefault: function () { prevented = true; }
    });
    eq(prevented, true, '기본 동작 막음');
    eq(called.signOut, 1, 'MY › 계정 [로그인]과 같은 로그인 화면으로 이동');
    withSession(null);
  });

  /* =========================================================
   * ② 커뮤니티 일지 공유 글 — 날짜 · 본문 띄어쓰기
   * ========================================================= */

  test('12-16 ② tidyDayGap: 날짜와 본문 사이는 자연스러운 한 칸', function () {
    eq(D.tidyDayGap('12/3컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', '맨 앞 날짜');
    eq(D.tidyDayGap('12/3 · 컨디션 6/10'), '12/3 · 컨디션 6/10', '이미 구분점이 있으면 그대로');
    eq(D.tidyDayGap('12/3 컨디션 6/10'), '12/3 컨디션 6/10', '이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('🏸 12/3컨디션 6/10'), '🏸 12/3 컨디션 6/10', '앞에 이모지가 있어도');
    eq(D.tidyDayGap('12/3(수)컨디션 6/10'), '12/3(수) 컨디션 6/10', '요일 괄호 뒤');
    eq(D.tidyDayGap('12/3 21:18로 이겼다'), '12/3 21:18로 이겼다', '날짜 뒤가 이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/3'), '12/3', '날짜만');
    eq(D.tidyDayGap(''), '', '빈 글');
  });

  test('12-16 ② 일지 공유 글: 날짜와 본문 사이가 띄어 써진다 (새 글 · 옛 글)', function () {
    clearStorage();
    var rec = D.toRow({
      id: 'rec-1216-share', type: '기록', createdAt: U.stamp(), date: TODAY,
      userKey: ME, nick: '나래', cond: 6, pain: ['무릎']
    });
    var rows = BM.fixtures.demo().concat([rec]).concat([
      D.toRow({
        id: 'post-1216-legacy', type: '소셜', createdAt: U.stamp(), date: TODAY,
        nick: '코트지기', userKey: 'u_other', text: '12/3컨디션 6/10 · 아픈 곳 무릎',
        plan: { topic: '일지' }
      })
    ]);
    return freshStore(rows).then(function (store) {
      withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
      var r = store.actions.logShareText('rec-1216-share');
      eq(r.ok, true, '공유 글 만들기');
      var expect = U.shortDay(TODAY) + ' 컨디션 6/10 · 아픈 곳 무릎';
      eq(r.text, expect, '날짜와 본문 사이 한 칸');
      ok(r.text.indexOf('컨디션') > 0 && r.text.charAt(r.text.indexOf('컨디션') - 1) === ' ', '컨디션 앞은 공백');
      excludes(r.text, U.shortDay(TODAY) + '컨디션', '붙지 않음');
      var posted = store.actions.shareLogToCommunity('rec-1216-share');
      eq(posted.ok, true, '커뮤니티에 올리기');
      eq(posted.text, expect, '올라간 글도 같은 띄어쓰기');
      store.actions.setTab('community');
      var html = COM.render(store.state);
      includes(html, expect, '새 공유 글이 화면에도 띄어 보임');
      includes(html, '12/3 컨디션 6/10 · 아픈 곳 무릎', '옛 글도 화면에서 띄어 보임');
      excludes(html, '12/3컨디션', '붙은 글자는 화면에 없음');
      withSession(null);
    });
  });

  test('12-16 ② 일지 공유 글: 운동 시간·완료 훈련이 있으면 날짜 뒤 한 칸 후 이어 쓴다', function () {
    return freshStore().then(function (store) {
      var rec = store.state.data.records.filter(function (x) {
        return x.minutes || (x.done && x.done.length);
      })[0];
      ok(!!rec, '예시 일지에 시간·훈련이 있다');
      withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
      var r = store.actions.logShareText(rec.id);
      ok(r.text.indexOf(U.shortDay(rec.date) + ' ') === 0, '날짜 바로 뒤 한 칸 — ' + r.text);
      excludes(r.text, U.shortDay(rec.date) + ' · ', '날짜 뒤 구분점 없음');
      withSession(null);
    });
  });

  /* =========================================================
   * ③ 게스트 모집 — 인접 급수 범위 선택
   * ========================================================= */

  test('12-16 ③ 모집 급수: 인접 급수 범위를 저장·표시한다', function () {
    eq(D.MEET.levelRanges.join(','), '초심~D조,D조~C조,C조~B조,B조~A조 이상', '범위 칩 목록');
    eq(D.MEET.levelChips.join(','), '무관,초심,D조,C조,B조,A조 이상', '단일 급수 칩은 그대로');
    eq(D.normalizeMeet({ level: '초심~D조' }).level, '초심~D조', '초심~D조');
    eq(D.normalizeMeet({ level: 'D조~C조' }).level, 'D조~C조', 'D조~C조');
    eq(D.normalizeMeet({ level: 'C조~B조' }).level, 'C조~B조', 'C조~B조');
    eq(D.normalizeMeet({ level: 'B조~A조 이상' }).level, 'B조~A조 이상', 'B조~A조 이상');
    eq(D.normalizeMeet({ level: 'D조 ~ 초심' }).level, '초심~D조', '순서를 바꿔 넣어도 낮은 급수부터');
    eq(D.normalizeMeet({ level: '무관' }).level, '', '무관은 빈 값');
    eq(D.normalizeMeet({ level: '몰라' }).level, '', '모르는 값은 버린다');
    eq(D.normalizeMeet({ level: '초심~초심' }).level, '', '같은 급수끼리는 범위가 아님');
    eq(D.normalizeMeet({ level: 'C조' }).level, 'C조', '단일 급수는 그대로');
    eq(D.meetFilled({ level: '초심~D조' }), true, '범위만 있어도 모집 글');
    eq(D.meetText({ level: '초심~D조' }), '급수 초심~D조', '한 줄 표시');
  });

  test('12-16 ③ 게스트 모집 작성 칸: 급수 범위 칩이 함께 열린다', function () {
    var html = COM.render(stateOf(BM.fixtures.demo(), {
      ui: { composerTopic: '게스트 모집', composerMeet: { when: '', place: '', cap: '', fee: '', level: '' } }
    }));
    D.MEET.levelChips.forEach(function (lv) {
      includes(html, 'data-vitelevel-val="' + (lv === '무관' ? '' : lv) + '"', '단일 급수 칩 ' + lv);
    });
    D.MEET.levelRanges.forEach(function (rv) {
      includes(html, 'data-vitelevel-val="' + rv + '"', '범위 칩 ' + rv);
    });
    includes(html, '초심~D조', '초심~D조 칩 글자');
    includes(html, 'D조~C조', 'D조~C조 칩 글자');
    includes(html, 'C조~B조', 'C조~B조 칩 글자');
    includes(html, 'vitelevel__lab', '범위 이름표');
    includes(html, '범위로도 골라요', '범위 선택 안내');
  });

  test('12-16 ③ 게스트 모집: 범위를 고르면 게시물에 그대로 보인다', function () {
    return freshStore().then(function (store) {
      withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
      store.actions.setComposerMeet('place', '나래울 배드민턴장');
      store.actions.setComposerMeet('cap', '4');
      store.actions.setComposerMeet('level', '초심~D조');
      eq(store.state.ui.composerMeet.level, '초심~D조', '작성 칸에 범위가 담긴다');
      var res = store.actions.createPost('초보도 같이 쳐요', D.MEET.topic);
      eq(res.ok, true, '모집 글 올리기');
      eq(res.meet && res.meet.level, '초심~D조', '저장된 모집 급수');
      store.actions.setTab('community');
      var html = COM.render(store.state);
      includes(html, '초심~D조', '게시물 모집 카드에 표시');
      includes(html, '모집 급수', '급수 이름표');
      excludes(html, 'undefined', 'undefined 없음');
      withSession(null);
    });
  });

  test('12-16 ③ 체육관 지도 모집 글쓰기에도 같은 범위 칩이 있다', function () {
    var html = BM.views.gyms.render({ scope: 'guest', recruitOpen: true, draft: { place: '', when: '', cap: '', fee: '', level: 'D조~C조' } });
    includes(html, 'data-gymrecform', '모집 글 쓰기 폼');
    D.MEET.levelRanges.forEach(function (rv) {
      includes(html, 'data-gymrec-levelval="' + rv + '"', '지도 모집 범위 칩 ' + rv);
    });
    includes(html, 'data-gymrec-levelval="D조~C조" aria-pressed="true"', '고른 범위만 켜짐');
    eq(countOf(html, 'data-gymrec-levelval="D조~C조" aria-pressed="true"'), 1, '한 개만 켜짐');
    eq(countOf(html, 'data-gymrec-levelval="C조~B조" aria-pressed="true"'), 0, '다른 범위는 꺼짐');
  });

  /* =========================================================
   * ④ 배선 · 스타일
   * ========================================================= */

  test('12-16 스타일: 로그인 단추 · 급수 범위 칩', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.coachcard__login', '로그인 바로가기 단추');
    includes(css, '.vitelevel__lab', '범위 이름표');
    includes(css, '.chip--range', '범위 칩');
  });

  test('12-16 배선: 이 테스트가 node 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1216-1200.test.js', 'run.js 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
