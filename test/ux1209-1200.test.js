/* ============================================================
 * test/ux1209-1200.test.js — 12-09 12:00 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 1:1 매칭 → 받은 요청 수락 직후 — 아직 한 마디도 없는 대화방에서
 *      '같이 친 경기 어땠어요?' 후기 배너가 먼저 뜨던 문제
 *   2) 커뮤니티 → ⚡ 번개 글쓰기 — 시간·내 체육관을 손으로 쳐야 하던 문제
 *      (오늘/내일 시간 칩 · 내 체육관 원터치 칩)
 *   3) 내 커스텀 라켓 → ❤ 하트 모으기 — 시트 맨 아래 [이어서 하기]가
 *      라켓 꾸미기로 돌아가는 건지 광고를 더 본다는 건지 알 수 없던 문제
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var CHAT = BM.views.chat, COM = BM.views.community, ADS = BM.ads, RC = BM.racketcustom;
  var ME = BM.seed.ME;
  var NOW = '2026-12-09';

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function rowsOf(list) { return list.map(function (e) { return D.toRow(e); }); }

  /* 대화방 상태 만들기 — chatRooms(domain)는 '매칭축'과 같은 목록을 씁니다 */
  function chatState(rows, roomId, otherKey) {
    var idx = D.index(rows.map(D.fromRow));
    return {
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: { idx: idx, threads: D.chatThreads(idx, ME), rooms: [], matchProfiles: [], hearts: {}, posts: [], records: [] },
      ui: { chatRoom: roomId, chatOther: otherKey, composer: '', composerTopic: '자유', chatDraft: '' }
    };
  }

  /* 방금 받은 요청을 수락한 상태 — 대화 메시지는 아직 없음 */
  function justAcceptedRows(extraChat, at, atTime) {
    return rowsOf([
      { type: '프로필', id: 'p_me', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: atTime || (at + ' 08:00:00') },
      { type: '프로필', id: 'p_net', userKey: 'ux_net', nick: '네트앞여우', level: '선수부', theme: { avatar: '🦉' }, createdAt: atTime || (at + ' 08:00:00') },
      { type: '매칭신청', id: 'mr1', userKey: 'ux_net', target: ME, status: '수락', nick: '네트앞여우',
        createdAt: atTime || (at + ' 09:00:00'), date: at, payload: { heartCost: 2 } }
    ].concat(extraChat || []));
  }

  /* 막 수락한 순간 — 만든 시각이 지금이라 '방금'인 방.
   * 2026-12-12 점심 반영 — 예전에는 오늘 09:00 으로 박아 두어, 밤 9시가 지난 뒤에 테스트를
   * 돌리면 '방금 수락한 방'이 12시간 넘게 지난 방으로 계산돼 후기 배너가 떠 실패했습니다.
   * 방을 만든 시각을 실제 현재 시각으로 두어 시간대와 상관없이 '방금'이 되게 합니다. */
  function justNowRows(extraChat) {
    return justAcceptedRows(extraChat, U.ymd(), U.stamp());
  }

  /* =========================================================
   * 1. 후기 배너 — 대화가 오간 뒤에만
   * ========================================================= */

  test('ux1209-1200 후기: 대화가 한 마디도 없으면 방금 수락한 방에 배너를 띄우지 않는다', function () {
    var st = chatState(justNowRows(), 'mr1', 'ux_net');
    var html = CHAT.roomHtml(st);
    includes(html, '첫 메시지를 보내 보세요', '아직 인사 전인 방');
    excludes(html, 'data-manner', '후기(매너) 배너 없음');
    excludes(html, '같이 친 경기 어땠어요?', '후기 문구 없음');
  });

  test('ux1209-1200 후기: 상대가 답장을 보낸 방에는 그대로 뜬다', function () {
    var st = chatState(justNowRows([
      { type: '매칭채팅', id: 'c1', userKey: 'ux_net', target: ME, team: 'mr1', text: '안녕하세요! 오늘 잘 부탁드려요', createdAt: NOW + ' 18:10:00' }
    ]), 'mr1', 'ux_net');
    var html = CHAT.roomHtml(st);
    includes(html, 'data-manner', '후기 배너');
    includes(html, '같이 친 경기 어땠어요?', '후기 문구');
    eq((html.match(/data-manner-tag=/g) || []).length, 4, '칩 4개는 그대로');
  });

  /* 2026-12-21 18:00 점검 — 내가 보낸 약속 카드만 있고 상대 답장이 없는 방에는 배너를 두지 않습니다.
   * 상대가 좋아요로 답해 약속이 성사되면 상대 말이 없어도 띄웁니다. */
  test('ux1209-1200 후기: 내가 보낸 약속 카드만 있고 상대 답장이 없으면 뜨지 않는다', function () {
    var appt = { type: '매칭채팅', id: 'c2', userKey: ME, target: 'ux_net', team: 'mr1',
      text: D.apptText({ id: 'ap-1209', gym: '나래울 배드민턴장', date: U.ymd(), time: '19:00' }), createdAt: NOW + ' 18:20:00' };
    var st = chatState(justNowRows([appt]), 'mr1', 'ux_net');
    excludes(CHAT.roomHtml(st), '같이 친 경기 어땠어요?', '답 없는 약속 카드만으로는 후기 배너를 두지 않는다');
    var okReply = { type: '매칭채팅', id: 'c3', userKey: 'ux_net', target: ME, team: 'mr1',
      text: D.apptReplyText('ap-1209', 'ok'), createdAt: NOW + ' 18:30:00' };
    var st2 = chatState(justNowRows([appt, okReply]), 'mr1', 'ux_net');
    includes(CHAT.roomHtml(st2), '같이 친 경기 어땠어요?', '약속이 성사되면 후기 배너');
  });

  test('ux1209-1200 후기: 12시간이 지났어도 상대 답장이 없으면 띄우지 않는다', function () {
    var st = chatState(justAcceptedRows([], '2026-12-08'), 'mr1', 'ux_net');
    var opened = '2026-12-08 09:00:00';
    var soon = new Date(opened.replace(' ', 'T')).getTime() + 60 * 60000;           /* 1시간 뒤 */
    var later = new Date(opened.replace(' ', 'T')).getTime() + 13 * 3600000;        /* 13시간 뒤 */
    eq(D.mannerReady(st.data.idx, ME, 'ux_net', [], soon), false, '한 시간 뒤에는 아직');
    eq(D.mannerReady(st.data.idx, ME, 'ux_net', [], later), false, '13시간이 지나도 상대 말이 없으면 안 뜬다');
    eq(D.mannerReady(st.data.idx, ME, 'ux_net', [{ userKey: 'ux_net', text: 'hi' }], soon), true, '상대가 말을 남기면 바로');
    eq(D.mannerReady(st.data.idx, ME, 'ux_net', [{ userKey: ME, text: 'hi' }], later), false, '내 말만 있으면 안 뜬다');
    eq(D.mannerReady(st.data.idx, ME, 'ux_stranger', [], later), false, '관계를 모르는 방은 뜨지 않는다');
  });

  test('ux1209-1200 후기: 방이 열린 시각은 수락된 매칭신청 행에서 읽는다', function () {
    var idx = D.index(justAcceptedRows([], NOW).map(D.fromRow));
    eq(D.chatOpenedAt(idx, ME, 'ux_net'), NOW + ' 09:00:00', '수락된 요청의 만든 시각');
    var pending = D.index(rowsOf([
      { type: '매칭신청', id: 'mr2', userKey: 'ux_net', target: ME, status: '대기', createdAt: NOW + ' 09:00:00' }
    ]).map(D.fromRow));
    eq(D.chatOpenedAt(pending, ME, 'ux_net'), '', '대기 중인 요청은 방이 아니다');
    /* 오늘 이미 남긴 태그가 있으면 게이트와 상관없이 조용한 한 줄이 남습니다 */
    var done = chatState(justAcceptedRows([], NOW).concat(rowsOf([
      { type: '매너', id: 'mn1', userKey: ME, target: 'ux_net', team: 'care', likes: 1, date: U.ymd(), createdAt: U.stamp() }
    ])), 'mr1', 'ux_net');
    includes(CHAT.roomHtml(done), 'manner manner--done', '오늘 남긴 태그는 그대로 보인다');
  });

  /* =========================================================
   * 2. ⚡ 번개 글쓰기 — 시간 · 내 체육관 빠른 선택 칩
   * ========================================================= */

  test('ux1209-1200 번개: 오늘 시간 칩은 지난 시간을 흐리게 표시한다', function () {
    var at20 = new Date(2026, 11, 9, 20, 30);
    var list = D.boltQuickWhens(at20);
    var labels = list.map(function (q) { return q.label; });
    includes(labels.join('|'), '오늘 19시', '오늘 19시');
    includes(labels.join('|'), '오늘 20시', '오늘 20시');
    includes(labels.join('|'), '내일 19시', '내일 19시');
    eq(list.filter(function (q) { return q.past; }).map(function (q) { return q.label; }).join('|'),
      '오늘 18시|오늘 19시|오늘 20시', '20시 30분에는 18·19·20시가 지남');
    eq(list.filter(function (q) { return q.label === '내일 19시'; })[0].past, false, '내일은 지나지 않음');
    var morning = D.boltQuickWhens(new Date(2026, 11, 9, 7, 0));
    eq(morning.filter(function (q) { return q.past; }).length, 0, '아침에는 지난 칩이 없다');
  });

  test('ux1209-1200 번개: 고른 시간·체육관이 본문 앞머리에 한 줄로 붙는다', function () {
    eq(D.boltBody({ when: '오늘 19시', place: '나래울 배드민턴장' }, '').trim(),
      '오늘 19시 · 나래울 배드민턴장 · 한 게임 하실 분?', '본문 없이 칩만');
    eq(D.boltBody({ when: '오늘 19시', place: '' }, '한 분만 구해요'),
      '오늘 19시 · 한 분만 구해요', '쓴 글 뒤에 이어짐');
    eq(D.boltBody({ when: '', place: '나래울 배드민턴장' }, '').trim(),
      '나래울 배드민턴장 · 한 게임 하실 분?', '체육관만');
    eq(D.boltBody({ when: '', place: '' }, '그냥 글'), '그냥 글', '고른 값이 없으면 그대로');
    eq(D.boltFilled({ when: '', place: '' }), false, '아무것도 안 골랐다');
    eq(D.normalizeBolt({ when: '  오늘 19시  ', place: ' 나래울 배드민턴장 ' }).when, '오늘 19시', '앞뒤 공백 정리');
  });

  test('ux1209-1200 번개: 말머리를 ⚡ 번개로 고르면 시간·내 체육관 칩이 열린다', function () {
    var st = {
      me: { key: ME, nick: '나래', level: 'C조', club: '나래울 배드민턴장', theme: { avatar: '🦋' } },
      data: {
        idx: D.index([]), posts: [], records: [], matchProfiles: [], threads: [],
        friendRequests: [], requests: [], hearts: {}, blocks: [], isAdmin: false
      },
      ui: { composer: '', composerTopic: D.BOLT.topic, composerMeet: {}, composerGym: {}, composerBolt: { when: '', place: '' } },
      prefs: {}, mode: 'local', queue: []
    };
    var html = COM.render(st, { now: new Date(2026, 11, 9, 18, 40) });
    includes(html, 'data-boltform', '번개 빠른 선택 칸');
    ok(html.indexOf('data-boltform hidden') < 0, '⚡ 번개를 고르면 펼쳐진다');
    includes(html, 'data-boltwhen-val="오늘 19시"', '오늘 19시 칩');
    includes(html, 'data-boltwhen-val="오늘 20시"', '오늘 20시 칩');
    includes(html, 'data-boltwhen-val="내일 19시"', '내일 19시 칩');
    includes(html, 'data-boltgym-val="나래울 배드민턴장"', '내 체육관 칩');
    includes(html, '시간·체육관·인원·급수를 고르면', '미리보기 안내');
    includes(html, 'data-boltcap-val="4"', '몇 명 칩');
    includes(html, 'data-boltlevel-val="C조"', '급수 칩');
    /* 번개가 아닌 말머리에서는 접혀 있습니다 */
    st.ui.composerTopic = '자유';
    includes(COM.render(st, { now: new Date(2026, 11, 9, 18, 40) }), 'data-boltform hidden', '다른 말머리에서는 접힘');
  });

  test('ux1209-1200 번개: 시간 칩만 골라도 글이 올라가고 칸이 비워진다', function () {
    return freshStore().then(function (store) {
      store.state.ui.composerTopic = D.BOLT.topic;
      store.actions.setComposerBolt('when', '오늘 19시');
      store.actions.setComposerBolt('place', '나래울 배드민턴장');
      eq(store.state.ui.composerBolt.when, '오늘 19시', '고른 시간이 담긴다');
      var res = store.actions.createPost('', D.BOLT.topic, null, null, store.state.ui.composerBolt);
      eq(res.ok, true, '본문 없이 칩만으로 올라간다');
      eq(res.bolt.place, '나래울 배드민턴장', '고른 체육관');
      includes(res.text, '오늘 19시 · 나래울 배드민턴장', '본문 앞머리');
      eq(res.topic, D.BOLT.topic, '말머리');
      var saved = (store.state.idx.byType['소셜'] || []).filter(function (p) {
        return String(p.text || '').indexOf('오늘 19시 · 나래울 배드민턴장') >= 0;
      });
      eq(saved.length, 1, '저장된 글에도 같은 한 줄');
      eq(store.state.ui.composerBolt.when, '', '올리면 칸을 비운다');
      eq(store.state.ui.composerBolt.place, '', '체육관도 비운다');
      /* 번개가 아닌 글에는 영향이 없습니다 */
      store.state.locks = {};        /* 올리기 잠금은 1.2초 — 시험에서는 바로 푸립니다 */
      var plain = store.actions.createPost('그냥 글', '자유', null, null, { when: '오늘 19시', place: '나래울 배드민턴장' });
      eq(plain.ok, true, '다음 글도 올라간다');
      eq(plain.text, '그냥 글', '다른 말머리는 그대로');
      eq(plain.bolt, null, '번개가 아니면 붙지 않는다');
      return store.flush();
    });
  });

  test('ux1209-1200 번개: 화면 칩 클릭 배선과 확인용 스타일이 있다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/community.js');
    includes(js, "var bwc = ev.target.closest('[data-boltwhen-val]');", '시간 칩 클릭');
    includes(js, "var bgc = ev.target.closest('[data-boltgym-val]');", '체육관 칩 클릭');
    includes(js, 'setComposerBolt', '상태에 담기');
    includes(js, "var bf = root.querySelector('[data-boltform]');", '말머리에 따라 열고 닫기');
    var css = readRoot('styles.css');
    includes(css, '.boltform {', '칸 스타일');
    includes(css, '.boltform__chips .chip.is-past {', '지난 시간 칩');
    includes(css, '.boltform__out.is-empty', '빈 미리보기');
  });

  /* =========================================================
   * 3. ❤ 하트 모으기 — 시트 하단 버튼이 갈 곳을 그대로 적는다
   * ========================================================= */

  function captureSheet(fn) {
    var orig = BM.ui.openSheet;
    var captured = null;
    BM.ui.openSheet = function (o) { captured = o; return null; };
    try { fn(); } finally { BM.ui.openSheet = orig; }
    return captured;
  }

  function heartState() {
    return {
      data: { hearts: { balance: 6, adLimit: 5, adUsedToday: 0, adReward: 1, checkinReward: 1,
        checkedInToday: false, nextAdAt: 0 }, idx: D.index([]), posts: [], records: [], matchProfiles: [] },
      me: { key: ME, nick: '나래' }, prefs: {}, mode: 'local'
    };
  }

  test('ux1209-1200 하트: 라켓 꾸미기 시트는 돌아갈 곳을 버튼에 적고 안내도 맞춘다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "continueLabel: '라켓 꾸미기로 돌아가기'", '버튼 이름');
    includes(js, "readyText: '하트가 모였어요 · 아래 버튼을 누르면 라켓 꾸미기로 돌아가요.'", '준비 완료 안내');
    includes(js, "title: '❤ 하트 모으기'", '시트 제목은 그대로');
  });

  test('ux1209-1200 하트: 시트가 넘겨받은 버튼 이름·준비 안내로 그린다', function () {
    var ctx = { store: { state: heartState(), actions: {} }, actions: {}, refresh: function () {} };
    var sheet = captureSheet(function () {
      ADS.openHeartSheet(ctx, {
        need: 3,
        title: '❤ 하트 모으기',
        continueLabel: '라켓 꾸미기로 돌아가기',
        readyText: '하트가 모였어요 · 아래 버튼을 누르면 라켓 꾸미기로 돌아가요.',
        onContinue: function () {}
      });
    });
    ok(sheet, '시트를 연다');
    eq(sheet.title, '❤ 하트 모으기', '제목');
    includes(sheet.body, '>라켓 꾸미기로 돌아가기<', '버튼에 돌아갈 곳');
    excludes(sheet.body, '>이어서 하기<', '이름 없는 이어서 하기 없음');
    /* 준비 완료 안내도 부른 쪽이 넘긴 한 줄로 바뀝니다(광고로 채운 뒤) */
    if (hasNode) includes(readRoot('js/ads.js'), "opts.readyText || '하트가 모였어요", '준비 안내 교체 자리');
  });

  test('ux1209-1200 하트: 기본 시트 문구는 그대로 둔다', function () {
    var ctx = { store: { state: heartState(), actions: {} }, actions: {}, refresh: function () {} };
    var sheet = captureSheet(function () {
      ADS.openHeartSheet(ctx, { need: 3, continueLabel: '열기', onContinue: function () {} });
    });
    includes(sheet.body, '>열기<', '넘긴 이름 그대로');
    includes(sheet.body, '지금 바로 이어서 할 수 있어요', '기본 준비 안내 유지');
  });

  /* 저장소 헬퍼 — 12-04 시험과 같은 방식(메모리 저장소) */
  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];

  function freshStore() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    store.state.me = { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' };
    store.state.idx = D.index(store.state.rows.map(function (r) { return D.fromRow(r); }));
    store.state.data.matchProfiles = [];
    store.state.ui.composerTopic = '자유';
    return store.actions.init().then(function () {
      store.state.me = { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' };
      store.state.ui.composerTopic = '자유';
      return store;
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
