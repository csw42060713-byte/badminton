/* ============================================================
 * test/ux1210-1200.test.js — 2026-12-10 12:00 동호인 사용성 점검 (로컬 미리보기)
 *
 *   동호인 시점에서 나온 3건을 화면·저장까지 확인합니다.
 *   1) 게스트 모집 → '명단 보기'
 *      · 글쓴이만 있을 때 위에는 '참여자 1명', 아래는 '아직 참여자가 없어요'로 엇갈리던 문구
 *        → 명단 시트가 같은 셈을 풀어 말한다 ('참여자 N명' + '글쓴이 1명 + 수락한 게스트 G명')
 *          (카드 줄은 좁아 길게 쓰면 잘리므로 짧은 '참여자 N명' 그대로 둡니다)
 *      · 정원이 차기 전에도 글쓴이가 모집을 끝낼 수 있게 [모집 마감하기] / [모집 다시 열기]
 *        → 새 칸·새 행 없이 글의 모집 정보(훈련계획 JSON 의 meet.closed) 한 값만 바꾼다.
 *   2) 1:1 매칭 → 체육관 지도 '지도 안 게스트 모집'
 *      · '반경 5km 안 모집 0건 · 그 밖 1건'에서 그 밖 글을 볼 길이 없던 문제
 *        → [그 밖 N건 보기] 한 번으로 지도 안에서 펼쳐 보고 그 글의 방으로 바로 이동.
 *   3) MY → 내 커스텀 라켓
 *      · 줄 상태 줄의 '기록' 단추가 아래 '🏸 라켓 기록'과 겹치던 것 → 기록 단추 하나.
 *      · 그립처럼 파츠가 스무 종 넘는 탭 → 등급 칩(전체·일반·레어·에픽·레전드)으로 거르기.
 *
 *   실행: node test/run.js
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

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(opts) {
    clearStorage();
    if (!(opts && opts.empty)) U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateOf(rows, patch) {
    rows = rows || BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local', me: copyOf(ME), rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: {
        log: {
          date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: ''
        }
      },
      ui: {
        tab: 'community', matchFilter: { level: '전체', region: '전체', discipline: '전체' },
        chatRoom: null, chatOther: '', chatDraft: '', coachTab: '', coachPlayer: null,
        composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '' }, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
      if (patch.ui) st.ui = Object.assign({}, st.ui, patch.ui);
    }
    return st;
  }

  /* 모집 글 (커뮤니티 화면과 같은 모양) */
  function meetRow(plan, userKey, id) {
    return D.toRow({
      id: id || 'meet-1', type: '소셜', createdAt: U.stamp(), date: U.ymd(),
      nick: '코트지기', text: '금요일 저녁에 같이 치실 분!', userKey: userKey || 'u_other', plan: plan
    });
  }

  function meetPlan(extra) {
    /* 2026-12-14 아침 점검 ① — 일시가 지난 모집은 '종료'로 보이고 마감·다시 열기 단추가 사라집니다.
     *  고정 날짜('12/11(금)')로 두면 그날이 지난 뒤에는 이 테스트가 '지난 모집'을 보게 되므로,
     *  언제 돌려도 앞날이 되도록 일주일 뒤로 잡습니다(2026-12-11 18:00 점검과 같은 방식). */
    var whenKey = U.ymd(U.addDays(new Date(), 7));
    var m = { when: BM.domain.meetWhen.compose(whenKey, '19:00'), place: '마포구민체육센터', cap: '4' };
    Object.keys(extra || {}).forEach(function (k) { m[k] = extra[k]; });
    return { topic: '게스트 모집', meet: m };
  }

  /* ---------- 1. 게스트 모집 — 셈 풀이 + 조기 마감 ---------- */

  test('12-10 게스트 모집: 조기 마감 값은 모집 정보 한 칸에만 남고 예전 글은 그대로다', function () {
    var open = D.normalizeMeet({ place: '체육관', cap: '4' });
    eq(open.closed, undefined, '열린 모집에는 마감 값이 없다');
    var shut = D.normalizeMeet({ place: '체육관', cap: '4', closed: true, closedAt: '2026-12-10 12:00' });
    eq(shut.closed, true, '마감 읽기');
    eq(shut.closedAt, '2026-12-10 12:00', '마감 시각');
    /* 글 → 모집 정보 → 상태 */
    var rows = [
      meetRow(meetPlan({ closed: true }), 'u_other', 'p1'),
      meetRow(meetPlan({ cap: '1' }), 'u_other', 'p2')
    ];
    var idx = D.index(rows.map(function (r) { return D.fromRow(r); }));
    var post = idx.byId['p1'];
    var st = D.meetStatus(idx, post, 'guest-1');
    eq(st.closed, true, '조기 마감은 닫힌 상태');
    eq(st.manual, true, '직접 끝낸 마감');
    eq(st.full, false, '정원은 아직 남았다');
    ok(D.meetHidden(idx, post, 'guest-1'), '다른 사람 피드에서는 내려간다');
    ok(!D.meetHidden(idx, post, 'u_other'), '글쓴이에게는 남겨 다시 열 수 있다');
    /* 정원이 찬 자동 마감은 글쓴이에게도 그대로 내려간다 */
    var fullPost = idx.byId['p2'];
    ok(D.meetHidden(idx, fullPost, 'u_other'), '정원 마감은 지금처럼 내려간다');
  });

  test('12-10 게스트 모집: 글쓴이만 마감·다시 열기를 할 수 있고 새 칸은 늘지 않는다', function () {
    return freshStore().then(function (store) {
      /* 2026-12-11 18:00 점검 — 글의 일시를 고정 날짜('12/11(금) 19:00')로 두면 그날 19시가 지난 뒤에는
       * '지난 모집은 올리지 않는다'(bm-v1.172.0)에 걸려 저장부터 실패합니다. 앞날(일주일 뒤)로 잡습니다. */
      var whenKey = U.ymd(U.addDays(new Date(), 7));
      var whenText = BM.domain.meetWhen.compose(whenKey, '19:00');
      store.actions.setComposerTopic('게스트 모집');
      store.actions.setComposerMeet('when', whenText);
      store.actions.setComposerMeet('place', '마포구민체육센터');
      store.actions.setComposerMeet('cap', '4');
      var made = store.actions.createPost('금요일 저녁 게스트 모집!', '게스트 모집', store.state.ui.composerMeet);
      ok(made.ok, '모집 글 저장');
      var id = store.state.data.posts[0].id;

      var res = store.actions.setMeetClosed(id, true);
      ok(res && res.ok, '마감');
      var st = D.meetStatus(store.state.data.idx, store.state.idx.byId[id], BM.seed.ME);
      eq(st.closed, true, '마감 상태');
      eq(st.manual, true, '직접 끝낸 마감');
      var row = store.state.rows.filter(function (r) { return String(r[0]) === String(id); })[0];
      eq(row.length, 26, '시트 26칸 그대로');
      var plan = JSON.parse(row[D.COL['훈련계획']]);
      eq(plan.meet.closed, true, '훈련계획 JSON 한 값');
      eq(plan.topic, '게스트 모집', '말머리는 그대로');
      eq(plan.meet.when, whenText, '모집 정보는 그대로');
      ok(store.state.queue.some(function (q) { return q.kind === 'update' && String(q.id) === String(id); }), '서버에는 update 한 건');

      /* 다시 열기 — 값만 지운다 */
      store.state.locks = {};
      var back = store.actions.setMeetClosed(id, false);
      ok(back && back.ok, '다시 열기');
      var row2 = store.state.rows.filter(function (r) { return String(r[0]) === String(id); })[0];
      var plan2 = JSON.parse(row2[D.COL['훈련계획']]);
      eq(plan2.meet.closed, undefined, '마감 값이 사라진다');
      eq(plan2.meet.closedAt, undefined, '마감 시각도 사라진다');
      eq(D.meetStatus(store.state.data.idx, store.state.idx.byId[id], BM.seed.ME).closed, false, '다시 모집 중');
    });
  });

  test('12-10 게스트 모집: 남의 글은 마감할 수 없다', function () {
    return freshStore().then(function (store) {
      var res = store.actions.setMeetClosed('post-other', true);
      ok(!res.ok, '내 글이 아니면 거절');
      var res2 = store.actions.setMeetClosed('없는-글', true);
      eq(res2.reason, 'notfound', '없는 글');
    });
  });

  test('12-10 게스트 모집: 글쓴이 카드·명단이 같은 셈을 말한다', function () {
    var rows = [meetRow(meetPlan({}), BM.seed.ME, 'meet-mine')];
    var st = stateOf(rows);
    var post = st.data.posts[0];
    var ms = D.meetStatus(st.data.idx, post, BM.seed.ME);
    eq(ms.count, 1, '참여자는 글쓴이 한 명');
    eq(ms.guests, 0, '게스트는 0명');
    var html = BM.views.community.render(st);
    includes(html, '참여자 1명', '카드: 짧은 참여자 수(잘리지 않게)');
    includes(html, 'data-vite-members="meet-mine"', '명단 보기');
    var sheet = BM.views.community._membersBody(st, 'meet-mine');
    includes(sheet, '참여자 <b>1명</b>', '명단: 참여자 1명');
    includes(sheet, '글쓴이 1명 + 수락한 게스트 <b>0명</b>', '명단: 셈 풀이');
    includes(sheet, '아직 수락한 게스트가 없어요', '명단: 빈 안내');
    excludes(sheet, '아직 참여자가 없어요', '엇갈리던 옛 문구는 사라짐');
    includes(sheet, 'data-meet-close="1"', '모집 마감하기');
    includes(sheet, D.MEET.closeLabel, '마감 단추 글자');
    excludes(sheet, 'data-meet-reopen="1"', '아직 열린 모집');
  });

  test('12-10 게스트 모집: 마감한 글은 글쓴이에게 마감 표시·다시 열기가 보인다', function () {
    var rows = [meetRow(meetPlan({ closed: true, closedAt: '2026-12-10 11:30' }), BM.seed.ME, 'meet-shut')];
    var st = stateOf(rows);
    var html = BM.views.community.render(st);
    includes(html, '마감', '카드에 마감 표시');
    excludes(html, '참여 신청', '마감한 글에 참여 신청 버튼은 없다');
    var sheet = BM.views.community._membersBody(st, 'meet-shut');
    includes(sheet, 'data-meet-reopen="1"', '다시 열기 단추');
    includes(sheet, D.MEET.reopenLabel, '다시 열기 글자');
    includes(sheet, '마감', '명단에도 마감 표시');
    excludes(sheet, 'data-meet-close="1"', '이미 마감이라 마감 단추는 없다');
    /* 정원이 찬 글은 자동 마감이라 다시 열기 대신 안내만 */
    var fullRows = [meetRow(meetPlan({ cap: '1' }), BM.seed.ME, 'meet-full')];
    var fullSt = stateOf(fullRows);
    var fullSheet = BM.views.community._membersBody(fullSt, 'meet-full');
    includes(fullSheet, '정원이 다 차서 마감됐어요', '정원 마감 안내');
    excludes(fullSheet, 'data-meet-reopen="1"', '정원 마감은 다시 열기 없음');
  });

  test('12-10 게스트 모집: 마감한 글에는 신청·수락이 닿지 않는다(이유도 마감)', function () {
    clearStorage();
    var rows = BM.fixtures.demo().concat([
      meetRow(meetPlan({ closed: true }), BM.seed.ME, 'meet-shut2'),
      D.toRow({
        id: 'apply-1', type: D.GUEST.type, createdAt: U.stamp(), date: U.ymd(),
        nick: '게스트', userKey: 'u_guest', target: BM.seed.ME, team: 'meet-shut2',
        payload: { kind: D.GUEST.apply, note: '갈게요', nick: '게스트' }
      })
    ]);
    U.writeJSON('bm_rows_v1', rows);
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () {
      var st = D.meetStatus(store.state.data.idx, store.state.idx.byId['meet-shut2'], BM.seed.ME);
      eq(st.closed, true, '마감 상태');
      ok(!st.full, '정원은 남음');
      eq(st.pending.length, 1, '답 기다리는 신청은 그대로');
      var res = store.actions.respondGuest('apply-1', true);
      ok(!res.ok, '마감한 모집은 수락되지 않는다');
      eq(res.reason, 'closed', '이유: 글쓴이가 끝낸 마감');
      /* 다시 열면 같은 신청을 그대로 수락할 수 있다 */
      store.state.locks = {};
      ok(store.actions.setMeetClosed('meet-shut2', false).ok, '다시 열기');
      store.state.locks = {};
      var ok2 = store.actions.respondGuest('apply-1', true);
      ok(ok2.ok, '다시 연 뒤에는 수락');
    });
  });

  /* ---------- 2. 체육관 지도 — '그 밖 N건' 펼치기 ---------- */

  var SAT = new Date(2026, 10, 21, 20, 11);

  function resetGymStorage() {
    ['demo_me', 'other_me', 'guest'].forEach(function (scope) {
      U.storage.removeItem(BM.nearby.homeKey(scope));
      U.storage.removeItem(BM.nearby.availKey(scope));
      U.storage.removeItem(BM.gyms.keyFor(scope));
    });
  }

  function recruitPost(id, place, when, cap) {
    return {
      id: id, type: '소셜', userKey: 'u_other', nick: '동네친구',
      createdAt: '2026-11-21 19:40:00', text: '', topic: '게스트 모집',
      meet: { when: when, place: place, cap: cap, fee: '' }
    };
  }

  test('12-10 지도: 그 밖 N건을 지도 안에서 펼쳐 본다', function () {
    resetGymStorage();
    var posts = [
      recruitPost('p1', '마포구민체육센터', '오늘 20:30', '4'),
      recruitPost('p2', '월계배드민턴장', '내일 19:00', '6')   /* 노원 — 반경 밖 */
    ];
    var shut = BM.views.gyms.render({ scope: 'demo_me', now: SAT, posts: posts });
    includes(shut, '반경 5km 안 모집 <b>1건</b>', '안 1건');
    includes(shut, '그 밖 1건', '밖 1건 안내');
    includes(shut, 'data-gym-far', '펼치기 단추');
    includes(shut, '그 밖 1건 보기', '단추 글자');
    eq((shut.match(/data-gym-recruit-card=/g) || []).length, 1, '접힌 때는 안쪽 카드만');
    var shutSection = shut.slice(shut.indexOf('data-gymrecruit'));
    shutSection = shutSection.slice(0, shutSection.indexOf('data-gymlist'));
    excludes(shutSection, '월계배드민턴장', '접힌 때 모집 칸에는 밖 글을 싣지 않는다');

    var open = BM.views.gyms.render({ scope: 'demo_me', now: SAT, posts: posts, farOpen: true });
    includes(open, 'data-recruit-far', '펼친 목록');
    includes(open, '월계배드민턴장', '밖 글 카드');
    includes(open, '그 밖 접기', '접기 단추');
    eq((open.match(/data-gym-recruit-card=/g) || []).length, 2, '펼치면 둘 다');
    includes(open, 'rcard--far', '밖 글 표시');
    includes(open, 'data-gym-recruit-open="p2"', '밖 글도 그 자리에서 열기');
  });

  test('12-10 지도: 반경 밖 글이 없으면 펼치기 단추도 없다', function () {
    resetGymStorage();
    var posts = [recruitPost('p1', '마포구민체육센터', '오늘 20:30', '4')];
    var html = BM.views.gyms.render({ scope: 'demo_me', now: SAT, posts: posts, farOpen: true });
    excludes(html, 'data-gym-far', '밖 글이 없으면 단추 없음');
    excludes(html, 'data-recruit-far', '펼친 목록도 없음');
  });

  /* ---------- 3. 내 커스텀 라켓 — 기록 단추·그립 거르기 ---------- */

  function racketState(gear) {
    var rows = BM.fixtures.demo().slice();
    var st = stateOf(rows);
    st.me = copyOf(ME);
    st.me.theme = { theme: 'th_night', avatar: '🦋', gear: gear || { racket: '아스트록스', tension: 26, strungAt: '2026-12-09' } };
    return st;
  }

  test('12-10 라켓: 라켓 기록으로 가는 단추는 하나만 남는다', function () {
    var RC = BM.racketcustom;
    var st = racketState();
    var sheet = RC.sheetBody(st);
    eq((sheet.match(/data-rk-open-gear="1"/g) || []).length, 1, '기록 단추 하나');
    eq((sheet.match(/🏸 라켓 기록/g) || []).length, 1, '글자도 하나');
    includes(RC.stringAgeHtml(st), 'data-rk-gear="1"', '줄 상태 줄은 그대로 기록으로');
    excludes(RC.stringAgeHtml(st), '>기록</button>', '겹치던 작은 기록 단추는 없다');
    /* 줄을 갈 날이 됐을 때의 '오늘 갈았어요'는 그대로 남는다 */
    var due = copyOf(st);
    due.me.theme.gear.strungAt = '2026-09-01';
    includes(RC.stringAgeHtml(due), '오늘 갈았어요', '오늘 갈았어요는 남는다');
  });

  test('12-10 라켓: 그립처럼 파츠가 많은 탭은 등급 칩으로 거를 수 있다', function () {
    var RC = BM.racketcustom;
    var st = racketState();
    RC._partFilter('grip', 'all');
    var chips = RC.partsChipsHtml('grip');
    includes(chips, 'data-rk-filter="grip"', '칩 줄');
    ['all', 'common', 'rare', 'epic', 'legend'].forEach(function (id) {
      includes(chips, 'data-rk-rarity-filter="' + id + '"', '칩 ' + id);
    });
    includes(chips, '전체', '전체');
    includes(chips, '레전드', '레전드');
    /* 2026-12-23 점심 점검 ① — 등급 칩 기준을 '파츠 6종 초과'로 통일: 프레임·참 탭에도 같은 칩 줄이 붙는다 */
    includes(RC.partsChipsHtml('frame'), 'data-rk-filter="frame"', '프레임 탭에도 등급 칩');
    includes(RC.partsChipsHtml('charm'), 'data-rk-filter="charm"', '참 탭에도 등급 칩');
    /* 전체에서는 모든 그립이 보인다 (6종 접힘을 펼치면 22종 전부) */
    RC._partFold('grip', true);
    var all = RC.partCells(st, 'grip');
    var allCount = (all.match(/data-rk-part=/g) || []).length;
    ok(allCount >= 20, '그립 20종 이상: ' + allCount);
    /* 레전드로 거르면 레전드 그립만 */
    RC._partFilter('grip', 'legend');
    var only = RC.partCells(st, 'grip');
    var legendCount = (only.match(/data-rk-part=/g) || []).length;
    ok(legendCount > 0 && legendCount < allCount, '레전드만: ' + legendCount);
    eq((only.match(/data-rk-rarity="legend"/g) || []).length, legendCount, '레전드 카드만');
    includes(RC.partsChipsHtml('grip'), 'aria-pressed="true"', '고른 칩 표시');
    /* 시트를 다시 그려도 고른 칩이 유지되고, 화면에도 칩 줄이 있다 */
    var sheet = RC.sheetBody(st);
    includes(sheet, 'data-rk-filter="grip"', '시트에 칩 줄');
    RC._partFilter('grip', 'all');
    eq(RC._partFilter('grip'), 'all', '되돌리기');
  });

  /* ---------- 4. 좁은 화면·문구 보호 ---------- */

  test('12-10 좁은 화면: 새 칸·단추의 CSS 가 있고 320px에서도 한 줄에 들어간다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    ['.members__sub', '.members__foot', '.members__toggle', '.members__hint',
      '.recruit__far', '.recruit__farn', '.recruit__list--far', '.rcard--far',
      '.rkfilter', '.rkfilter__c'].forEach(function (sel) {
      includes(css, sel, 'CSS ' + sel);
    });
    includes(css, '@media (max-width: 350px)', '좁은 화면 규칙');
    includes(css, '.rkfilter::-webkit-scrollbar', '320px 칩 줄은 한 줄 가로 스크롤');
    includes(css, 'flex-wrap: nowrap', '320px 칩 줄이 두 줄로 접히지 않는다');
  });

  test('12-10 보호: 마감 값·문구는 새 칸·새 행 없이 지금 구조 그대로', function () {
    if (!hasNode) return;
    var domain = readRoot('js/domain.js');
    includes(domain, "closeLabel: '모집 마감하기'", '마감 문구');
    includes(domain, "reopenLabel: '모집 다시 열기'", '다시 열기 문구');
    var store = readRoot('js/store.js');
    includes(store, "cells = { '훈련계획': JSON.stringify(plan) }", '마감은 훈련계획 한 칸');
    excludes(store, "type: '모집마감'", '새 행 유형 없음');
    var community = readRoot('js/views/community.js');
    excludes(community, '아직 참여자가 없어요', '엇갈리던 문구는 남지 않는다');
    includes(community, '글쓴이 1명 + 수락한 게스트', '셈 풀이 한 줄');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
