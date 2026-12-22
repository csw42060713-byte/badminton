/* ============================================================
 * test/ux1222-1200.test.js — 2026-12-22 점심 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 1:1 매칭 → 대화 탭을 1:1 채팅 서랍과 같은 목록 정보로
 *      · 내가 보낸 말 미리보기 앞에 '나: ' 접두어, 단체방 남의 말은 '닉: '
 *      · 친구·매칭·코치·단체 배지(kindPill)와 단체방 인원(N명)
 *      · 내가 연 단체방(모집 글 글쓴이)은 방 삭제 버튼 + 인라인 확인 → deleteGroupRoom
 *   ② 코치 → 코치 소개 시트 (체험 모드) 하단 [로그인하기]
 *      · '체험 모드예요 · 보내기와 1:1 채팅은 로그인하면 열려요' 아래에 [닫기] 옆 [로그인하기]
 *      · 누르면 시트를 닫고 로그인 화면(signOut)으로 간다 · 로그인 상태에는 없음
 *   ③ 체험 모드 코치 탭 — 멘토 신청 경로 안내 노출
 *      · 코치 카드에 '동호인 멘토' 배지는 보이는데 신청 길이 없던 곳에
 *        "코치·지도자이신가요? 로그인하면 멘토 신청에서 …" 안내와 [로그인하고 신청] 버튼
 *      · 누르면 로그인 화면(signOut)으로 · 로그인 상태/선수·코치·관리자에게는 없음
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var M = BM.views.matching, C = BM.views.chat, COACH = BM.views.coach;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }

  var TODAY = U.ymd();
  var ME = 'demo_me';
  var OTHER = 'u_1222_other';
  var FRIEND = 'u_1222_friend';

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  /* ---------- ① 1:1 매칭 → 대화 목록 재료 ---------- */
  function chatRows() {
    return [
      D.toRow({ id: 'pf_me_1222', type: '프로필', createdAt: TODAY + ' 08:00:00', date: TODAY, userKey: ME,
        nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'pf_other_1222', type: '프로필', createdAt: TODAY + ' 08:01:00', date: TODAY, userKey: OTHER,
        nick: '셔틀버스', level: 'C조', discipline: '복식' }),
      D.toRow({ id: 'pf_friend_1222', type: '프로필', createdAt: TODAY + ' 08:02:00', date: TODAY, userKey: FRIEND,
        nick: '코트메이트', level: 'B조', discipline: '복식' }),
      /* 1:1 매칭 성사 방 — 마지막 말이 내가 보낸 말 */
      D.toRow({ id: 'mt_1222_match', type: '매칭신청', createdAt: TODAY + ' 09:00:00', date: TODAY,
        nick: '셔틀버스', userKey: OTHER, target: ME, status: '수락', payload: { status: '수락' } }),
      D.toRow({ id: 'msg_1222_match1', type: '매칭채팅', createdAt: TODAY + ' 09:10:00', nick: '셔틀버스',
        userKey: OTHER, target: ME, team: 'mt_1222_match', text: '안녕하세요!' }),
      D.toRow({ id: 'msg_1222_match2', type: '매칭채팅', createdAt: TODAY + ' 09:20:00', nick: '나래',
        userKey: ME, target: OTHER, team: 'mt_1222_match', text: '토요일에 쳐요' }),
      /* 친구 방 — 마지막 말이 상대 */
      D.toRow({ id: 'fr_1222_accept', type: '친구수락', createdAt: TODAY + ' 09:30:00', date: TODAY,
        nick: '코트메이트', userKey: FRIEND, target: ME }),
      D.toRow({ id: 'msg_1222_fr1', type: '매칭채팅', createdAt: TODAY + ' 09:40:00', nick: '코트메이트',
        userKey: FRIEND, target: ME, team: 'fr_1222_accept', text: '주말 플레이 어때요?' }),
      /* 내가 연 단체방(모집 글 글쓴이) — 1명 · 마지막 말 내 것 */
      D.toRow({ id: 'post_1222_mine', type: '소셜', createdAt: TODAY + ' 10:00:00', date: TODAY,
        userKey: ME, nick: '나래', topic: '게스트 모집', text: '12월 24일 목요일 저녁 같이 치실 분',
        plan: { topic: '게스트 모집', meet: { when: '12/24(목) 19:00~21:00', place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } }),
      D.toRow({ id: 'msg_1222_grp1', type: '매칭채팅', createdAt: TODAY + ' 10:10:00', nick: '나래',
        userKey: ME, team: 'post_1222_mine', text: '모집합니다!' }),
      /* 남이 연 단체방 — 수락된 게스트 2명(글쓴이+나) */
      D.toRow({ id: 'post_1222_other', type: '소셜', createdAt: TODAY + ' 10:20:00', date: TODAY,
        userKey: OTHER, nick: '셔틀버스', topic: '게스트 모집', text: '주말 게임 구해요',
        plan: { topic: '게스트 모집', meet: { when: '12/25(금) 19:00~21:00', place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } }),
      D.toRow({ id: 'gs_1222_apply', type: '게스트신청', createdAt: TODAY + ' 10:25:00', date: TODAY,
        userKey: ME, target: OTHER, team: 'post_1222_other', nick: '나래', payload: { kind: '신청', note: '' } }),
      D.toRow({ id: 'gs_1222_accept', type: '게스트신청', createdAt: TODAY + ' 10:26:00', date: TODAY,
        userKey: OTHER, target: ME, team: 'post_1222_other', nick: '셔틀버스', payload: { kind: '수락', app: 'gs_1222_apply', nick: '나래' } }),
      D.toRow({ id: 'msg_1222_grp2', type: '매칭채팅', createdAt: TODAY + ' 10:30:00', nick: '셔틀버스',
        userKey: OTHER, team: 'post_1222_other', text: '주말에 같이 쳐요' })
    ];
  }

  function chatState() {
    var rows = chatRows();
    var data = BM.store.derive(rows, ME);
    return {
      ready: true, mode: 'local', rows: rows, data: data,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      drafts: {}, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {},
      ui: { tab: 'matching', matchTab: 'chat', matchFilter: { level: '전체', region: '전체', discipline: '전체' } }
    };
  }

  function liAt(html, roomId) {
    /* 매칭 대화 탭은 data-open-chat, 1:1 채팅 서랍은 data-thread 로 행을 엽니다 */
    var marker = html.indexOf('data-open-chat="' + roomId + '"') >= 0
      ? 'data-open-chat="' + roomId + '"' : 'data-thread="' + roomId + '"';
    var at = html.indexOf(marker);
    if (at < 0) return '';
    var start = html.lastIndexOf('<li', at);
    var end = html.indexOf('</li>', at);
    return html.slice(start < 0 ? at : start, end < 0 ? at + 2000 : end + 5);
  }

  test('12-22 점심 ① 매칭 대화 목록: 내 말 "나: " 접두어·매칭/친구 배지 — 서랍과 같다', function () {
    var st = chatState();
    var html = M.render(st);
    var chatHtml = C.listHtml(st);           /* 1:1 채팅 서랍 목록 */

    var match = liAt(html, 'mt_1222_match');
    includes(match, '나: 토요일에 쳐요', '매칭 방 내 말 미리보기 접두어');
    includes(match, 'pill pill--ghost">매칭<', '매칭 배지');
    includes(liAt(chatHtml, 'mt_1222_match'), '나: 토요일에 쳐요', '서랍도 같은 접두어');
    includes(liAt(chatHtml, 'mt_1222_match'), 'pill pill--ghost">매칭<', '서랍도 같은 매칭 배지');

    var friend = liAt(html, 'fr_1222_accept');
    includes(friend, '>주말 플레이 어때요?<', '남의 말은 접두어 없이');
    excludes(friend, '나: 주말 플레이', '내 말이 아니면 나: 없음');
    includes(friend, 'pill pill--friend">친구<', '친구 배지');
    includes(liAt(chatHtml, 'fr_1222_accept'), 'pill pill--friend">친구<', '서랍 친구 배지와 같다');
  });

  test('12-22 점심 ① 매칭 대화 목록: 단체방 인원(N명)·방 삭제 버튼 — 서랍과 같다', function () {
    var st = chatState();
    var html = M.render(st);
    var chatHtml = C.listHtml(st);

    var mine = liAt(html, 'post_1222_mine');
    includes(mine, 'dmroom__n">1명<', '내가 연 단체방 인원');
    includes(mine, 'dmroom__group">단체<', '단체 배지');
    includes(mine, '나: 모집합니다!', '단체방 내 말 접두어');
    includes(mine, 'data-room-del="post_1222_mine"', '글쓴이 방 삭제 버튼');
    includes(liAt(chatHtml, 'post_1222_mine'), 'dmroom__n">1명<', '서랍도 같은 인원 표시');
    includes(liAt(chatHtml, 'post_1222_mine'), 'data-room-del="post_1222_mine"', '서랍도 같은 삭제 버튼');

    var other = liAt(html, 'post_1222_other');
    includes(other, 'dmroom__n">2명<', '남이 연 단체방 인원');
    excludes(other, 'data-room-del=', '남의 단체방 삭제 버튼 없음');
    includes(other, '셔틀버스: 주말에 같이 쳐요', '단체방 남의 말 닉 접두어');
    includes(liAt(chatHtml, 'post_1222_other'), '셔틀버스: 주말에 같이 쳐요', '서랍도 같은 닉 접두어');
    excludes(liAt(chatHtml, 'post_1222_other'), 'data-room-del=', '서랍도 남의 방은 삭제 없음');
  });

  test('12-22 점심 ① 매칭 대화 목록: 방 삭제 → 인라인 확인 바 → 취소는 닫고 삭제는 deleteGroupRoom', function () {
    withSession(null);
    var clicks = [];
    var rootStub = {
      dataset: {},
      addEventListener: function (type, fn) { if (type === 'click') clicks.push(fn); },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; }
    };
    var calls = { refresh: 0, del: [] };
    var ctx = {
      store: { state: chatState() },
      actions: {
        deleteGroupRoom: function (id) { calls.del.push(id); return { ok: true }; },
        setMatchTab: function () {}, setMatchSort: function () {}, setFilterPanel: function () {},
        setFilter: function () {}, setMatchQuery: function () {}, clearMatchFilter: function () {},
        clearMatchFilterKey: function () {}, resetMatchFilter: function () {},
        openChat: function () {}, markChatRead: function () {}, setCoachTab: function () {}
      },
      refresh: function () { calls.refresh += 1; }
    };
    M.mount(rootStub, ctx);

    function clickBtn(sel, attrs) {
      var prevented = false;
      clicks[0]({
        target: { closest: function (s) { return s === sel ? { getAttribute: function (k) { return (attrs || {})[k] || ''; } } : null; } },
        preventDefault: function () { prevented = true; }
      });
      return prevented;
    }

    eq(clickBtn('[data-room-del]', { 'data-room-del': 'post_1222_mine' }), true, '삭제 버튼 기본 동작 막음');
    eq(calls.refresh, 1, '인라인 확인 바 다시 그림');
    var confirmHtml = M.render(chatState());
    includes(confirmHtml, 'data-roomdel-bar', '인라인 확인 바');
    includes(confirmHtml, '단체방을 삭제할까요?', '확인 문구');
    includes(confirmHtml, 'data-roomdel-yes="post_1222_mine"', '삭제 확인 버튼');

    eq(clickBtn('[data-roomdel-no]', {}), true, '취소 기본 동작 막음');
    eq(calls.refresh, 2, '취소하면 다시 그림');
    excludes(M.render(chatState()), 'data-roomdel-bar', '취소하면 확인 바 닫힘');

    eq(clickBtn('[data-roomdel-yes]', { 'data-roomdel-yes': 'post_1222_mine' }), true, '삭제 실행 기본 동작 막음');
    eq(calls.del.length, 1, 'deleteGroupRoom 한 번');
    eq(calls.del[0], 'post_1222_mine', '누른 방 번호 그대로');
    eq(calls.refresh, 3, '삭제 뒤 다시 그림');
    withSession(null);
  });

  /* ---------- ② · ③ 코치 화면 재료 ---------- */
  function coachRow(type) {
    return D.toRow({
      id: 'mentor-1222', type: '멘토신청', createdAt: U.stamp(), date: TODAY,
      nick: '네트앞여우', userKey: 'u_coach_1222', target: D.ADMIN_TARGET, status: '승인',
      payload: {
        type: type || '동호인 멘토', affiliation: '나래울 배드민턴장', experience: '7년 · B조 리그 3회',
        awards: '시 대회 3위', intro: '스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
        proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(), level: 'B조', discipline: '복식'
      }
    });
  }
  function coachStateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
      rows: rows, data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null, intensity: null, minutes: null, done: [], gameMode: 21,
        games: [{ a: '', b: '' }], score: null, result: '', pain: [], weakness: [], note: '' } },
      ui: { tab: 'coach', chatRoom: null, coachTab: 'feedback', coachPlayer: null },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  test('12-22 점심 ② 코치 소개(체험): 하단에 [닫기]와 나란히 [로그인하기] 버튼', function () {
    withSession(null);
    var st = coachStateOf(BM.fixtures.demo().concat([coachRow('동호인 멘토')]));
    var c = COACH.coachesOf(st)[0];
    var html = COACH.coachViewHtml(c, st);
    includes(html, '체험 모드예요', '체험 모드 안내 그대로');
    includes(html, '보내기와 1:1 채팅은 로그인하면 열려요', '안내 문구 그대로');
    includes(html, 'data-coach-gologin', '로그인하기 버튼');
    includes(html, '로그인하기', '버튼 글자');
    includes(html, 'data-close>닫기</button>', '닫기 버튼 그대로');
    var hintAt = html.indexOf('체험 모드예요');
    var closeAt = html.indexOf('data-close>닫기');
    var loginAt = html.indexOf('data-coach-gologin');
    ok(hintAt >= 0 && closeAt > hintAt && loginAt > closeAt, '안내 아래 하단에 [닫기] → [로그인하기]');
    withSession(null);
  });

  test('12-22 점심 ② 코치 소개(로그인): 로그인하기 없이 [닫기]만', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var st = coachStateOf(BM.fixtures.demo().concat([coachRow()]));
    var c = COACH.coachesOf(st)[0];
    var html = COACH.coachViewHtml(c, st);
    excludes(html, 'data-coach-gologin', '로그인 상태에는 로그인하기 없음');
    excludes(html, '로그인하기', '버튼 없음');
    includes(html, 'data-close>닫기</button>', '닫기만');
    withSession(null);
  });

  test('12-22 점심 ② 코치 소개 시트: 시트 안 [로그인하기]는 onMount 로 받아 닫고 signOut', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/coach.js');
    includes(src, "if (!ev.target.closest('[data-coach-gologin]')) return;", '시트 안 클릭 처리');
    includes(src, 'UI.closeSheet();', '시트 닫기');
    includes(src, 'if (ctx.signOut) ctx.signOut();', '로그인 화면으로');
  });

  test('12-22 점심 ③ 체험 모드 코치 탭: 멘토 신청 경로 안내와 [로그인하고 신청] 버튼', function () {
    withSession(null);
    var rows = BM.fixtures.demo().concat([coachRow('동호인 멘토')]);
    var html = COACH.render(coachStateOf(rows));
    includes(html, '동호인 멘토', '코치 카드의 동호인 멘토 배지');
    includes(html, 'data-coachmentor-guest', '멘토 신청 안내 영역');
    includes(html, '코치·지도자이신가요?', '안내 제목');
    includes(html, '<strong>멘토 신청</strong>', '멘토 신청 경로 문구');
    includes(html, '동호인 멘토·체육관 코치 등으로 신청할 수 있어요', '무엇을 신청할 수 있는지');
    includes(html, 'data-mentor-login', '로그인하고 신청 버튼');
    includes(html, '로그인하고 신청', '버튼 글자');
    var cardAt = html.indexOf('class="coachcard"');
    var entryAt = html.indexOf('data-coachmentor-guest');
    ok(cardAt >= 0 && entryAt > cardAt, '코치 카드 아래에 붙는다');
    eq(countOf(html, 'data-coach-gologin'), 1, '상단 [로그인하기]는 그대로 1개');
    eq(countOf(html, 'data-coach-login'), countOf(html, 'class="coachcard"'), '카드별 로그인 단추 그대로');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    withSession(null);
  });

  test('12-22 점심 ③ 로그인 상태·선수/코치·관리자에게는 체험 안내가 없다', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var on = COACH.render(coachStateOf(BM.fixtures.demo().concat([coachRow('동호인 멘토')]),
      { me: { key: ME, nick: '나래', level: 'C조', role: 'club', theme: { avatar: '🦋' } } }));
    excludes(on, 'data-coachmentor-guest', '로그인 상태에는 체험 안내 없음');
    excludes(on, 'data-mentor-login', '로그인 버튼 없음');
    includes(on, 'data-coachmentor hidden', '기존 숨김 보조 줄 그대로');
    withSession(null);

    ['player', 'coach'].forEach(function (role) {
      var html = COACH.render(coachStateOf(BM.fixtures.demo().concat([coachRow('동호인 멘토')]),
        { me: { key: ME, nick: '나래', level: 'C조', role: role, theme: { avatar: '🦋' } } }));
      excludes(html, 'data-coachmentor-guest', role + ' — 위 탭 구조라 체험 안내 없음');
    });
    var rows = BM.fixtures.demo().concat([coachRow('동호인 멘토')]);
    var admin = COACH.render(coachStateOf(rows, {
      me: { key: ME, nick: '승우', email: 'csw42060713@gmail.com', theme: { avatar: '🦋' } }
    }));
    excludes(admin, 'data-coachmentor-guest', '관리자에게는 체험 안내 없음');
    withSession(null);
  });

  test('12-22 점심 ③ [로그인하고 신청]을 누르면 로그인 화면(signOut)으로 간다', function () {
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
    COACH.mount(rootStub, ctx);
    var prevented = false;
    handlers.click({
      target: { closest: function (sel) { return sel === '[data-mentor-login]' ? {} : null; } },
      preventDefault: function () { prevented = true; }
    });
    eq(prevented, true, '기본 동작 막음');
    eq(called.signOut, 1, '로그인 화면으로 이동');
    withSession(null);
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
