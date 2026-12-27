/* ============================================================
 * test/ux1221-0600.test.js — 2026-12-21 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 1:1 매칭 → 친구 코드 초대에 받은 코드 입력칸
 *      · 내 코드(#VRSW)·복사 버튼 아래에 받은 친구 코드를 바로 넣는 입력칸과
 *        [친구 추가] 버튼을 두고, 코드로 친구 요청까지 한 자리에서 이어집니다.
 *      · 코드 찾기·요청 규칙은 친구 추가 시트와 같은 store.sendFriendRequestByCode 를 쓰고,
 *        상대가 먼저 요청했거나 같은 코드가 여럿이면 친구 추가 시트를 코드와 함께 열어 줍니다.
 *      · 잘못된 코드·내 코드·이미 친구 등은 초대 줄 안내 한 줄로 알려 줍니다.
 *   ② 1:1 매칭 → 전체 선수 보기에서 '대화 중' 배지 유지
 *      · 기본 추천에서 '오래전 + 대화 중'이던 상대가 전체 선수 보기에서는
 *        '휴식 중'만 남지 않고 '대화 중' 이유 배지가 함께 붙습니다.
 *      · 친구·대화 중이 아닌 쉬는 선수는 '휴식 중'만, 친구는 기존 '친구' 배지 그대로입니다.
 *   ③ 커뮤니티 → 🏟️ 체육관 후기 내 글의 좋아요·하트 적립 문구 정리
 *      · 내 글의 좋아요 자리는 타인용 버튼 대신 누를 수 없는 좋아요 수 표시로 바꾸고
 *        '내 글엔 좋아요를 누를 수 없어요' 안내를 붙입니다.
 *      · 내 체육관 후기의 하트 적립 안내는 '다른 동호인에게 좋아요를 받으면 하트 +1'로 읽힙니다.
 *      · 남의 글 좋아요 버튼과 '누르면 이 후기 주인에게 하트 +1' 안내는 그대로입니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var M = BM.views.matching, F = BM.views.friends, C = BM.views.community;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1221_me';
  var ME_KEY = BM.seed.ME;               /* 'demo_me' */

  function ago(days, h) {
    var d = new Date(Date.now() - days * DAY);
    return U.ymd(d) + ' ' + U.pad2(h || 10) + ':00:00';
  }

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }
  function freshStore(rows) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows || BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* ---------- 1:1 매칭 화면 상태 ---------- */
  function personRows(key, nick, agoDays, extra) {
    var rows = [
      D.toRow({ id: 'p_' + key, type: '프로필', createdAt: ago(agoDays, 9), userKey: key, nick: nick,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸' } }),
      D.toRow({ id: 'mp_' + key, type: '매칭프로필', createdAt: ago(agoDays, 10), userKey: key, nick: nick,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
          availability: '주말', experience: '1~2년', bio: '같이 쳐요', avatar: '🏸', gender: '남성' } })
    ];
    return rows.concat(extra || []);
  }

  function matchState(rows, uiPatch) {
    var all = rows.slice();
    var st = {
      ready: true, mode: 'local', rows: all,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
        theme: { theme: 'th_def', avatar: '🦋' } },
      data: BM.store.derive(all, ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: { tab: 'matching', matchTab: 'find', matchFilterOpen: '',
        matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: false, matchSort: 'score', matchShowRest: false },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function basePeople() {
    var rows = [];
    rows.push(D.toRow({ id: 'p_me', type: '프로필', createdAt: ago(40, 9), userKey: ME, nick: '나래',
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }));
    rows.push(D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: ago(20, 10), userKey: ME, nick: '나래',
      payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
        experience: '1~2년', bio: '주말 저녁', avatar: '🦋', gender: '남성' } }));
    /* 최근 활동한 선수 1명 */
    personRows('u1221_fresh', '새벽러너', 1).forEach(function (r) { rows.push(r); });
    /* 오래전이지만 친구라 함께 보이는 선수 */
    personRows('u1221_bus', '셔틀버스', 35, [
      D.toRow({ id: 'fr_bus', type: '친구수락', createdAt: ago(30, 9), userKey: ME, target: 'u1221_bus', nick: '나래' })
    ]).forEach(function (r) { rows.push(r); });
    /* 오래전이지만 1:1 대화방이 있어 함께 보이는 선수 */
    personRows('u1221_net', '네트앞여우', 40, [
      D.toRow({ id: 'c_net', type: '매칭채팅', createdAt: ago(22, 19), userKey: 'u1221_net', target: ME,
        team: 'room_net', nick: '네트앞여우', text: '다음에 또 쳐요!' })
    ]).forEach(function (r) { rows.push(r); });
    /* 오래전이고 아무 연락 없는 선수 */
    personRows('u1221_quiet', '조용한선수', 50).forEach(function (r) { rows.push(r); });
    return rows;
  }

  function cardOf(html, key) {
    var at = String(html).indexOf('data-player="' + key + '"');
    if (at < 0) return '';
    var end = String(html).indexOf('</article>', at);
    return String(html).slice(at, end < 0 ? undefined : end);
  }

  /* =========================================================
   * ① 1:1 매칭 → 친구 코드 초대에 받은 코드 입력칸
   * ========================================================= */

  test('12-21 ① 친구 코드 초대 줄: 받은 코드 입력칸과 [친구 추가] 버튼이 안내와 한 영역에 있다', function () {
    var st = matchState(basePeople());
    var html = M.inviteBar(st);
    includes(html, 'data-region="invite"', '초대 줄 영역');
    includes(html, '친구 코드 초대', '제목 유지');
    includes(html, '나래<i>#' + D.friendCodeOf(ME) + '</i>', '내 코드 유지');
    includes(html, 'data-code-copy="나래#' + D.friendCodeOf(ME) + '"', '복사 버튼 유지');
    includes(html, '코드로 친구가 되면 1:1 대화를 바로 할 수 있어요', '기존 안내 유지');
    includes(html, 'data-invite-form', '받은 코드 입력 폼');
    includes(html, 'data-invite-code', '입력칸');
    includes(html, 'placeholder="받은 친구 코드 (예: A7K2)"', '무엇을 넣는 칸인지 예시까지');
    includes(html, 'data-invite-add', '추가 버튼');
    includes(html, '>코드로 추가</button>', '버튼 글자');
    includes(html, 'data-invite-msg', '결과 안내 자리');
    ok(html.indexOf('코드로 친구가 되면 1:1 대화를 바로 할 수 있어요') < html.indexOf('data-invite-form'),
      '안내 바로 아래에 입력칸이 온다');
    ok(html.indexOf('data-invite-code') < html.indexOf('data-invite-add'), '입력칸 왼쪽에 버튼');
    /* 찾기 화면 전체에도 그대로 들어간다 */
    var full = M.render(st);
    includes(full, 'data-invite-form', '찾기 화면에 초대 줄 포함');
  });

  test('12-21 ① 친구 코드 초대 줄: 받은 코드로 친구 요청을 보내면 성공 안내가 나온다', function () {
    return freshStore().then(function (store) {
      var code = D.friendCodeOf('demo_chi');
      var res = store.actions.sendFriendRequestByCode(code);
      eq(res.ok, true, '친구 요청 성공');
      var out = M.inviteResultOutcome(store.state, res);
      includes(out.text, '콕집사님에게 친구 요청을 보냈어요', '누구에게 보냈는지');
      includes(out.text, '수락하면 1:1 대화를 바로 할 수 있어요', '기존 안내와 이어지는 말');
      eq(out.tone, 'ok', '성공 색');
      eq(out.openSheet, false, '시트를 따로 열지 않는다');
      /* 같은 코드를 다시 넣으면 중복 안내 */
      store.state.locks = {};
      var again = store.actions.sendFriendRequestByCode(code);
      eq(again.ok, false, '두 번째는 보내지 않음');
      eq(again.reason, 'sent', '이미 보냄');
      includes(M.inviteResultOutcome(store.state, again).text, '이미 친구 요청을 보냈어요', '중복 안내');
    });
  });

  test('12-21 ① 친구 코드 초대 줄: 잘못된 코드·내 코드·없는 코드는 각각 다른 안내를 보여 준다', function () {
    return freshStore().then(function (store) {
      var st = store.state;
      var bad = store.actions.sendFriendRequestByCode('A0K2');
      eq(bad.reason, 'bad_code', '형식 오류');
      includes(M.inviteResultOutcome(st, bad).text, '코드는 영문·숫자 4자리예요', '형식 안내');
      eq(M.inviteResultOutcome(st, bad).tone, 'warn', '경고 색');

      var self = store.actions.sendFriendRequestByCode(D.friendCodeOf(ME_KEY));
      eq(self.reason, 'self', '내 코드');
      var selfOut = M.inviteResultOutcome(st, self);
      includes(selfOut.text, '내 코드예요', '내 코드 안내');
      includes(selfOut.text, D.friendCodeWithNick(st.data.idx, ME_KEY, st.me.nick), '내 코드를 알려 주라고 안내');

      var none = store.actions.sendFriendRequestByCode('ZZZZ');
      eq(none.reason, 'notfound', '없는 코드');
      includes(M.inviteResultOutcome(st, none).text, '#ZZZZ', '찾지 못한 코드');
      includes(M.inviteResultOutcome(st, none).text, '찾지 못했어요', '없는 코드 안내');
      eq(M.inviteResultOutcome(st, none).openSheet, false, '시트는 열지 않음');
    });
  });

  test('12-21 ① 친구 코드 초대 줄: 상대가 먼저 요청했거나 같은 코드가 여럿이면 친구 추가 시트를 코드와 함께 연다', function () {
    var st = matchState(basePeople());
    var received = M.inviteResultOutcome(st, { ok: false, reason: 'received', code: 'ABCD' });
    eq(received.openSheet, true, '수락할 수 있는 시트를 연다');
    includes(received.text, '상대가 먼저 친구 요청을 보냈어요', '이유 안내');
    includes(received.text, '수락', '수락 안내');
    var amb = M.inviteResultOutcome(st, { ok: false, reason: 'ambiguous', code: 'ABCD' });
    eq(amb.openSheet, true, '여럿이면 고를 수 있는 시트를 연다');
    includes(amb.text, '여러 명', '이유 안내');

    /* 넘어간 시트: 받은 코드를 입력칸에 미리 채우고 결과 카드를 바로 보여 준다 */
    var inRows = [
      D.toRow({ id: 'p_me', type: '프로필', createdAt: ago(10), userKey: ME_KEY, nick: '나래' }),
      D.toRow({ id: 'p_chi', type: '프로필', createdAt: ago(10), userKey: 'demo_chi', nick: '콕집사' }),
      D.toRow({ id: 'fr_in', type: '친구요청', createdAt: ago(1), userKey: 'demo_chi', target: ME_KEY, nick: '콕집사' })
    ];
    var demoState = matchState(inRows);
    demoState.me = { key: ME_KEY, nick: '나래', theme: { theme: 'th_night', avatar: '🦋' } };
    demoState.data = BM.store.derive(inRows, ME_KEY);
    var netCode = D.friendCodeOf('demo_chi');
    var pre = F.body(demoState, '#' + netCode);
    includes(pre, 'value="#' + netCode + '"', '받은 코드를 입력칸에 채운다');
    includes(pre, 'data-code-accept', '상대가 먼저 요청했으면 수락 버튼');
    includes(pre, 'data-code-reject', '거절 버튼도 그 자리에서');
    /* 비워 두면 예전 친구 추가 시트 그대로 */
    var plain = F.body(demoState);
    excludes(plain, 'value="#' + netCode + '"', '미리 채운 값 없음');
    includes(plain, 'data-code-input', '입력칸 유지');
    includes(plain, '친구 코드를 아는 사람에게만', '기존 안내 유지');
  });

  test('12-21 ① 친구 코드 초대 줄: 이미 친구·잠김 안내와 화면 배선·스타일', function () {
    var st = matchState(basePeople());
    includes(M.inviteResultOutcome(st, { ok: false, reason: 'already' }).text, '이미 친구예요', '이미 친구');
    includes(M.inviteResultOutcome(st, { ok: false, reason: 'locked' }).text, '잠시 후 다시 시도', '잠김');
    if (!hasNode) return;
    var js = readRoot('js/views/matching.js');
    includes(js, "data-invite-form", 'submit 배선');
    includes(js, 'sendFriendRequestByCode', '친구 추가 시트와 같은 규칙');
    includes(js, 'inviteResultOutcome', '결과 안내 함수');
    var css = readRoot('styles.css');
    includes(css, '.invitebar__form', '입력줄 스타일');
    includes(css, '.invitebar__top', '윗줄 스타일');
    includes(css, '.invitebar__msg', '안내 한 줄 스타일');
  });

  /* =========================================================
   * ② 1:1 매칭 → 전체 선수 보기에서 '대화 중' 배지 유지
   * ========================================================= */

  test('12-21 ② 기본 추천: 쉬는 대화 중 상대는 묶음 안에서 휴식 중 배지만 (2026-12-27 저녁 점검 ③)', function () {
    var st = matchState(basePeople());
    var html = M.resultsHtml(st);
    var net = cardOf(html, 'u1221_net');
    includes(net, '>휴식 중</span>', '휴식 중 배지');
    /* 2026-12-27 저녁 점검 ③ — 바로 위 '친구 · 대화 중인 분' 구역 제목과 겹치는 '대화 중' 배지는 뺀다 */
    excludes(net, 'pill--keep', '묶음 안에서는 이유 배지를 겹쳐 붙이지 않는다');
    excludes(net, '>대화 중</span>', '대화 중 이유 배지 없음');
    ok(html.indexOf('data-rec-group="kept"') < html.indexOf('data-player="u1221_net"'), '구역 제목 아래 묶음 안');
    var bus = cardOf(html, 'u1221_bus');
    includes(bus, '>휴식 중</span>', '친구도 휴식 중');
    includes(bus, 'pill--friend', '친구 배지');
    excludes(bus, 'pill--keep', '친구에는 이유 배지를 겹쳐 붙이지 않는다');
  });

  test('12-21 ② 전체 선수 보기: 대화 중인 상대에게 휴식 중과 대화 중 배지가 함께 보인다', function () {
    var st = matchState(basePeople(), { matchStarted: true, matchShowRest: true });
    var html = M.resultsHtml(st);
    includes(html, 'data-rest-note', '전체 보기 안내 유지');
    var net = cardOf(html, 'u1221_net');
    includes(net, 'pill--rest', '휴식 중 배지');
    includes(net, '>휴식 중</span>', '휴식 중 글자');
    includes(net, 'pill--keep', '대화 중 이유 배지');
    includes(net, '>대화 중</span>', '대화 중 글자');
    ok(net.indexOf('pill--rest') < net.indexOf('pill--keep'), '휴식 중 다음에 대화 중');
    /* 친구는 '친구' 배지 + 휴식 중, 대화하지 않는 쉬는 선수는 휴식 중만 */
    var bus = cardOf(html, 'u1221_bus');
    includes(bus, 'pill--rest', '친구도 휴식 중');
    includes(bus, 'pill--friend', '친구 배지 유지');
    excludes(bus, 'pill--keep', '친구에는 대화 중 이유 배지 없음');
    var quiet = cardOf(html, 'u1221_quiet');
    includes(quiet, 'pill--rest', '쉬는 선수 휴식 중');
    excludes(quiet, 'pill--keep', '연락 없는 쉬는 선수는 이유 배지 없음');
    eq(countOf(html, 'pill--keep'), 1, '대화 중 이유 배지는 대화 상대 한 명에게만');
    eq(countOf(html, '>대화 중</span>'), 1, '대화 중 글자 한 번');
    eq(countOf(html, 'pill--rest'), 3, '쉬는 선수 세 명 모두 휴식 중');
    /* 최근 활동한 선수는 그대로 */
    var fresh = cardOf(html, 'u1221_fresh');
    includes(fresh, '새벽러너', '최근 활동 선수 유지');
    excludes(fresh, 'pill--rest', '활동 중 선수는 휴식 중 아님');
  });

  test('12-21 ② 전체 선수 보기: 프로필 모달도 같은 배지 규칙을 쓴다', function () {
    var st = matchState(basePeople(), { matchStarted: true, matchShowRest: true });
    var p = st.data.matchProfiles.filter(function (x) { return x.userKey === 'u1221_net'; })[0];
    ok(p, '대화 상대 프로필');
    var body = M.profileBody(st, p);
    includes(body, '>휴식 중</span>', '프로필에도 휴식 중');
    includes(body, '>대화 중</span>', '프로필에도 대화 중');
  });

  /* =========================================================
   * ③ 커뮤니티 → 체육관 후기 내 글 좋아요·하트 적립 문구
   * ========================================================= */

  function reviewPost(id, author, nick, when) {
    return {
      type: '소셜', id: id, userKey: author, nick: nick || '콕집사', date: when || '2026-12-21',
      createdAt: (when || '2026-12-21') + ' 21:05:00', text: '🏟️ 나래울 배드민턴장\n바닥 좋아요\n조명도 밝아요',
      plan: { topic: '체육관 후기', gym: { name: '나래울 배드민턴장', floor: '좋아요', light: '좋아요', parking: '', shower: '' } }
    };
  }
  function likeRow(id, liker, postId, when) {
    return {
      type: '하트', id: id, userKey: liker, target: postId,
      date: when || '2026-12-21', createdAt: (when || '2026-12-21') + ' 22:10:00'
    };
  }
  function communityState(rows) {
    var me = { key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식', bio: '', region: '경기',
      club: '나래울', theme: { theme: 'th_night', avatar: '🦋' } };
    return {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(me)), rows: rows,
      data: BM.store.derive(rows, ME_KEY),
      drafts: { log: { date: '' } },
      ui: { tab: 'community', composer: '', composerTopic: '자유', composerSort: 'new',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: { name: '', floor: '', light: '', parking: '', shower: '' }, composerBolt: {},
        postFilter: '전체', replyOpen: {}, replyDraft: {} },
      stats: {}
    };
  }
  function articleOf(html, id) {
    var start = String(html).indexOf('data-post="' + id + '"');
    if (start < 0) return '';
    var open = String(html).lastIndexOf('<article', start);
    var end = String(html).indexOf('</article>', start);
    return String(html).slice(open, end < 0 ? undefined : end);
  }

  test('12-21 ③ 내 체육관 후기: 타인용 좋아요 버튼 대신 누를 수 없는 표시와 안내가 붙는다', function () {
    var rows = [
      reviewPost('own-review', ME_KEY, '나래'),
      likeRow('like1', 'demo_chi', 'own-review')
    ];
    var st = communityState(rows);
    var html = C.render(st);
    var art = articleOf(html, 'own-review');
    ok(art, '내 후기 카드');
    excludes(art, 'data-like="own-review"', '내 글에 타인용 좋아요 버튼이 없다');
    includes(art, 'data-like-mine="1"', '누를 수 없는 좋아요 자리');
    includes(art, 'data-like-count>1</span>', '받은 좋아요 수는 보여 준다');
    includes(art, '내 글엔 좋아요를 누를 수 없어요', '누를 수 없다는 안내');
    includes(art, '다른 동호인에게 좋아요를 받으면 하트 +1', '다른 사람이 눌러 주는 것임을 밝힌다');
    excludes(art, '내가 좋아요를 누르면', '셀프 적립처럼 읽히지 않는다');
    includes(art, 'gymreview__hb', '후기 하트 안내 줄 유지');
    /* 좋아요 자리는 버튼이 아니라 span 이다 */
    includes(art, '<span class="react react--mine"', '버튼 아님');
  });

  test('12-21 ③ 내 체육관 후기: 하트를 아직 못 받았으면 0/3으로 보여 주고, 내 일반 글에도 안내가 붙는다', function () {
    var rows = [
      reviewPost('own-zero', ME_KEY, '나래'),
      D.toRow({ id: 'own-plain', type: '소셜', userKey: ME_KEY, nick: '나래', date: '2026-12-21',
        createdAt: '2026-12-21 09:00:00', text: '오늘 아침 번개 다녀왔어요' })
    ];
    var st = communityState(rows);
    var html = C.render(st);
    var rev = articleOf(html, 'own-zero');
    includes(rev, '다른 동호인에게 좋아요를 받으면 하트 +1 · 오늘 0/3', '오늘 받은 수 0/3');
    excludes(rev, 'data-like="own-zero"', '내 후기 좋아요 버튼 없음');
    var plain = articleOf(html, 'own-plain');
    ok(plain, '내 일반 글 카드');
    excludes(plain, 'data-like="own-plain"', '내 일반 글에도 좋아요 버튼 없음');
    includes(plain, 'data-like-mine="1"', '내 글 표시');
    includes(plain, '내 글엔 좋아요를 누를 수 없어요', '내 글 안내');
  });

  test('12-21 ③ 남의 체육관 후기·남의 글: 좋아요 버튼과 기존 안내가 그대로다', function () {
    var rows = [
      reviewPost('other-review', 'demo_chi', '콕집사'),
      D.toRow({ id: 'other-plain', type: '소셜', userKey: 'demo_foot', nick: '발놀림장인', date: '2026-12-21',
        createdAt: '2026-12-21 08:00:00', text: '주말 모임 후기예요' })
    ];
    var st = communityState(rows);
    var html = C.render(st);
    var other = articleOf(html, 'other-review');
    includes(other, 'data-like="other-review"', '남의 후기 좋아요 버튼');
    includes(other, '누르면 이 후기 주인에게 하트 +1', '남의 후기 안내 유지');
    excludes(other, '내 글엔 좋아요를 누를 수 없어요', '남의 글에는 내 글 안내 없음');
    excludes(other, 'data-like-mine', '남의 글은 내 글 표시 없음');
    var plain = articleOf(html, 'other-plain');
    includes(plain, 'data-like="other-plain"', '남의 글 좋아요 버튼');
    excludes(plain, 'post__minehint', '남의 글에는 안내 없음');
  });

  test('12-21 ③ 보호: 좋아요 토글 규칙·카운트 갱신·스타일은 그대로다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var js = readRoot('js/views/community.js');
    includes(js, 'data-like-count', '좋아요 수 갱신 자리 유지');
    includes(js, 'data-like-mine', '내 글 좋아요 자리 표시');
    var css = readRoot('styles.css');
    includes(css, '.react--mine', '내 글 좋아요 자리 스타일');
    includes(css, '.post__minehint', '내 글 안내 스타일');
    var store = readRoot('js/store.js');
    includes(store, "toggleLike: function (postId)", '좋아요 토글은 그대로');
    includes(store, 'type: \'하트\', id: U.uid()', '좋아요 행 저장은 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
