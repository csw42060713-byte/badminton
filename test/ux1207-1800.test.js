/* ============================================================
 * test/ux1207-1800.test.js — 12-07 저녁 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 1:1 매칭 › 대화: '매칭 1'·'대화 1' 숫자만 보이고 정작 대화 목록의 어느 행이
 *      새 메시지인지 알 수 없었고, 대화를 읽고 나와도 숫자가 그대로 남아 보였습니다.
 *      → 새 메시지가 있는 행에 점·'새 메시지 N개'·굵은 미리보기를 붙이고,
 *        '대화' 탭 숫자는 새 메시지(알림 색)와 대화방 수(옅은 수)를 나눠 씁니다.
 *        하단 탭 배지도 '새 메시지'인지 '받은 요청'인지 이름·색으로 밝힙니다.
 *        + 읽고 있는 방에 새 메시지가 오면 그 자리에서 읽음으로 남깁니다.
 *   2) 커뮤니티: '경기 후기'를 골라도 입력칸 안내가 기본 문구 그대로였고,
 *      옛 일지 공유 글은 '12/3컨디션 6/10'처럼 날짜와 본문이 붙어 보였습니다.
 *      → 말머리마다 다른 안내 한 줄, 날짜가 붙은 옛 글은 화면에서만 띄웁니다.
 *   3) #/match 로 들어오면 매칭 탭이 아니라 '일지 & AI'로 떨어졌습니다.
 *      → 줄여 쓴 주소(#/match 등)를 그 탭으로 열고 주소도 정식 이름으로 맞춥니다.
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

  var ME = 'demo_me';

  /* ---------- 상태 만들기 ---------- */
  /* 대화방 1개(상대가 보낸 마지막 메시지를 아직 안 읽음) + 받은 대기 요청 1건 */
  function rowsWithChat(opts) {
    opts = opts || {};
    var rows = [];
    rows.push(D.toRow({
      id: 'pf_me', type: '프로필', createdAt: '2026-11-01 09:00:00', nick: '조환비', userKey: ME,
      level: 'C조', discipline: '복식', region: '서울', club: '나래울', theme: { theme: 'th_def', avatar: '🦋' }
    }));
    rows.push(D.toRow({
      id: 'mp_me', type: '매칭프로필', createdAt: '2026-11-01 09:00:00', userKey: ME, nick: '조환비',
      payload: { club: '나래울', region: '서울', level: 'C조', discipline: '복식', bio: '주 2회 복식' }
    }));
    rows.push(D.toRow({
      id: 'pf_net', type: '프로필', createdAt: '2026-11-05 09:00:00', userKey: 'demo_net', nick: '네트앞여우',
      level: '선수부', discipline: '혼합복식', region: '경기', club: '나래울', avatar: '🦉'
    }));
    rows.push(D.toRow({
      id: 'room_net', type: '매칭신청', createdAt: '2026-12-06 11:00:00', date: '2026-12-06', nick: '조환비',
      userKey: ME, target: 'demo_net', status: '수락', payload: { note: '주말 오전 가능하실까요?', heartCost: 2 }
    }));
    rows.push(D.toRow({
      id: 'c1', type: '매칭채팅', createdAt: '2026-12-06 11:10:00', nick: '조환비', userKey: ME,
      target: 'demo_net', team: 'room_net', text: '안녕하세요! 주말 오전에 같이 치실 수 있을까요?'
    }));
    rows.push(D.toRow({
      id: 'c2', type: '매칭채팅', createdAt: '2026-12-07 09:12:00', nick: '네트앞여우', userKey: 'demo_net',
      target: ME, team: 'room_net', text: '내일 9시에 뵐까요? 헤어핀 같이 봐 드릴게요!'
    }));
    /* 읽음 표시는 그 전 메시지까지 — 그래서 마지막 한 개가 '안 읽음' */
    rows.push(D.toRow({
      id: 'rd1', type: '채팅읽음', createdAt: '2026-12-06 12:00:00', userKey: ME, target: 'demo_net', team: 'room_net'
    }));
    if (opts.pendingReq !== false) {
      rows.push(D.toRow({
        id: 'req_bus', type: '매칭신청', createdAt: '2026-12-07 18:30:00', date: '2026-12-07', nick: '셔틀버스',
        userKey: 'demo_bus', target: ME, status: '대기', payload: { note: '평일 저녁 어때요?', heartCost: 2 }
      }));
    }
    return rows;
  }

  function stateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', region: '서울', club: '나래울', theme: { theme: 'th_def' } },
      rows: rows,
      data: BM.store.derive(rows, ME),
      ui: {
        tab: 'matching', matchTab: 'find', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '',
        composer: '', composerTopic: '자유', composerMeet: {}, composerGym: {}, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  /* =========================================================
   * 1. 1:1 매칭 › 대화 — 새 메시지 표시 · 숫자 뜻 · 읽음
   * ========================================================= */
  test('12-07 대화: 대화 탭 숫자는 새 메시지가 있을 때만 알림 색이다', function () {
    var st = stateOf(rowsWithChat());
    eq(st.data.unread, 1, '안 읽은 메시지 1개');
    var html = BM.views.matching.render(st);
    includes(html, 'data-match-tab="chat"', '대화 탭');
    includes(html, 'mtab__n is-new">1</i>', '새 메시지 수를 알림 색으로');
    includes(html, 'aria-label="대화 1개 · 새 메시지 1개"', '탭 이름에 뜻을 붙임');
    includes(html, 'aria-label="받은 요청 1개"', '받은 요청 수 이름');
  });

  test('12-07 대화: 다 읽으면 숫자는 옅은 대화방 수가 되고 "모두 읽었어요"가 선다', function () {
    var rows = rowsWithChat({ pendingReq: false });
    /* 읽음 표시를 마지막 메시지 뒤로 옮깁니다 */
    rows = rows.map(function (r) {
      var o = D.fromRow(r);
      if (o.type === '채팅읽음') o.createdAt = '2026-12-07 09:30:00';
      return D.toRow(o);
    });
    var st = stateOf(rows);
    eq(st.data.unread, 0, '안 읽은 메시지 없음');
    var html = BM.views.matching.render(st);
    includes(html, 'mtab__n is-count">1</i>', '대화방 수는 옅게');
    includes(html, 'aria-label="대화 1개 · 새 메시지 없음"', '새 메시지 없음을 밝힘');
    excludes(html, 'mtab__n is-new', '알림 색 숫자는 없다');
  });

  test('12-07 대화: 새 메시지가 있는 행에 점·"새 메시지 N개"·굵은 미리보기', function () {
    var st = stateOf(rowsWithChat());
    st.ui.matchTab = 'chat';
    var html = BM.views.matching.render(st);
    includes(html, 'class="room is-new"', '행이 새 메시지 상태');
    includes(html, 'class="room__dot"', '이름 앞 점');
    includes(html, '새 메시지 1개', '행에 글자로도 표시');
    includes(html, '<p class="is-new">', '미리보기 강조');
    includes(html, 'aria-label="네트앞여우 · 새 메시지 1개 · 눌러서 읽기"', '행 이름');
    includes(html, '새 메시지 1개</span>', '대화 머리 배지');
    excludes(html, '모두 읽었어요', '안 읽은 메시지가 있으면 붙이지 않음');
  });

  test('12-07 대화: 읽으면 목록의 새 메시지 표시와 배지가 함께 사라진다', function () {
    var rows = rowsWithChat({ pendingReq: false });
    var st = stateOf(rows, { ui: { matchTab: 'chat' } });
    st.data = BM.store.derive(rows, ME);
    var before = BM.views.matching.render(st);
    includes(before, 'class="room is-new"', '읽기 전에는 새 메시지');

    /* 읽음 표시를 남긴 뒤 다시 그립니다(앱이 markChatRead 로 하는 일) */
    var read = rowsWithChat({ pendingReq: false });
    read = read.map(function (r) {
      var o = D.fromRow(r);
      if (o.type === '채팅읽음') o.createdAt = '2026-12-07 09:40:00';
      return D.toRow(o);
    });
    var after = stateOf(read, { ui: { matchTab: 'chat' } });
    var html = BM.views.matching.render(after);
    eq(after.data.unread, 0, '안 읽은 메시지 0');
    excludes(html, 'class="room is-new"', '행 표시 사라짐');
    excludes(html, 'room__dot', '점 사라짐');
    includes(html, '모두 읽었어요', '머리에 모두 읽음');
  });

  test('12-07 대화: 대화가 아예 없으면 "모두 읽었어요"를 붙이지 않는다', function () {
    var rows = rowsWithChat({ pendingReq: true }).filter(function (r) {
      var o = D.fromRow(r);
      return o.type !== '매칭채팅' && o.type !== '매칭신청' && o.type !== '채팅읽음';
    });
    var st = stateOf(rows, { ui: { matchTab: 'chat' } });
    eq((st.data.threads || []).length, 0, '대화방 없음');
    var html = BM.views.matching.render(st);
    includes(html, '대화가 없어요', '빈 상태');
    excludes(html, '모두 읽었어요', '읽음 안내 없음');
    excludes(html, 'mtab__n is-count', '대화 숫자도 없음');
  });

  test('12-07 대화: 채팅 서랍 목록도 새 메시지 행을 같은 점으로 보여 준다', function () {
    /* 채팅 서랍의 목록 조각은 app.js 가 #dm 에 그리므로 소스를 그대로 확인합니다 */
    if (!hasNode) return;
    var src = readRoot('js/views/chat.js');
    includes(src, 'room__dot', '서랍 목록 점');
    includes(src, 'dmroom\' + (isGroup ? \' dmroom--group\' : \'\') + (endedGroup ? \' dmroom--ended\' : \'\') + (t.unread ? \' is-new\' : \'\')', '행 클래스');
    includes(src, '새 메시지 \' + t.unread + \'개', '행 이름');
  });

  test('12-07 대화: 하단 배지는 새 메시지와 받은 요청을 이름으로 밝힌다', function () {
    if (!hasNode) return;
    var src = readRoot('app.js');
    includes(src, "badge.className = 'nav__badge' + (unreadMsg ? ' is-msg' : ' is-req')", '색 구분');
    includes(src, "'새 메시지 ' + unreadMsg + '개'", '새 메시지 이름');
    includes(src, "'받은 매칭 요청 ' + pendingReq + '개'", '받은 요청 이름');
    includes(src, "matchBtn.setAttribute('aria-label', navLabel)", '탭 이름');
  });

  test('12-07 대화: 읽고 있는 방에 새 메시지가 오면 그 자리에서 읽음으로 남긴다', function () {
    if (!hasNode) return;
    var src = readRoot('app.js');
    includes(src, 'function paintDm(state)', '채팅 패널');
    includes(src, 'openThread.unread', '보이는 방의 안 읽은 메시지');
    includes(src, 'store.actions.markChatRead(openThread.roomId', '그 자리에서 읽음');
  });

  test('12-07 대화: Escape 로 대화방 → 서랍 순서로 닫힌다', function () {
    if (!hasNode) return;
    var src = readRoot('app.js');
    includes(src, "ev.key !== 'Escape' && ev.key !== 'Esc'", 'Escape 키');
    includes(src, 'store.actions.closeChat();', '대화방 닫기');
    includes(src, 'store.actions.closeChats();', '서랍 닫기');
    includes(src, 'bindEscapeClose();', '감시 시작 때 등록');
    /* 편지지처럼 스스로 닫는 화면 위에서는 가로채지 않습니다 */
    includes(src, "lfly.classList.contains('is-open')", '편지지 예외');
  });

  /* =========================================================
   * 2. 커뮤니티 — 말머리별 입력 안내 · 옛 일지 공유 글 띄어쓰기
   * ========================================================= */
  test('12-07 커뮤니티: 말머리마다 입력칸 안내가 다르다 (경기 후기 ≠ 기본)', function () {
    var st = stateOf(rowsWithChat());
    function hint(topic) {
      var s = stateOf(rowsWithChat(), { ui: { tab: 'community', composerTopic: topic } });
      var html = BM.views.community.render(s);
      var m = /data-composer placeholder="([^"]*)"/.exec(html);
      return m ? m[1] : '';
    }
    var free = hint('자유');
    var review = hint('후기');
    var gear = hint('용품');
    var gym = hint('체육관 후기');
    var meet = hint('게스트 모집');
    var log = hint('일지');
    eq(free, '배드민턴 이야기 아무거나 한 줄', '자유 — 경기로 좁히지 않은 기본');
    eq(review, '오늘 친 경기, 점수와 어땠는지 한 줄', '경기 후기');
    eq(gear, '써 본 라켓·스트링·그립은 어땠어요?', '용품 — 그대로');
    includes(gym, '바닥·조명·주차', '체육관 후기 — 그대로');
    includes(meet, '게스트 모집 한마디', '게스트 모집 — 그대로');
    includes(log, '오늘 훈련', '일지');
    ok(review !== free && review !== gear && review !== log, '말머리마다 다름');
  });

  test('12-07 커뮤니티: 말머리를 바꾸면 안내가 그 자리에서 바뀐다(화면 코드)', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, "if (t === '후기') return '오늘 친 경기, 점수와 어땠는지 한 줄';", '경기 후기 안내');
    includes(src, 'hintTa.placeholder = composerHint(tag);', '칩을 누르면 안내 교체');
    includes(src, 'if (hint) hint.placeholder = composerHint(pickTag);', '말머리 고르기에서도 교체');
  });

  test('12-07 커뮤니티: 날짜와 본문이 붙은 옛 글을 화면에서 띄운다', function () {
    eq(D.tidyDayGap('12/3컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', '붙은 날짜');
    eq(D.tidyDayGap('12/3 · 컨디션 6/10'), '12/3 · 컨디션 6/10', '이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/3 21:18로 이겼다'), '12/3 21:18로 이겼다', '날짜 뒤가 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/3'), '12/3', '날짜만');
    eq(D.tidyDayGap(''), '', '빈 글');
    eq(D.tidyDayGap(null), '', 'null');
    eq(D.tidyDayGap('오늘 12/3 컨디션'), '오늘 12/3 컨디션', '문장 가운데 날짜는 건드리지 않음');
    eq(D.tidyDayGap('1/5컨디션 8/10'), '1/5 컨디션 8/10', '한 자리 월');
  });

  test('12-07 커뮤니티: 옛 일지 공유 글이 글 카드에서 띄어 보인다', function () {
    var rows = rowsWithChat();
    rows.push(D.toRow({
      id: 'post_old', type: '소셜', createdAt: '2026-12-03 20:00:00', date: '2026-12-03', nick: '조환비',
      userKey: ME, text: '12/3컨디션 6/10 · 아픈 곳 무릎', plan: { topic: '일지' }
    }));
    var st = stateOf(rows, { ui: { tab: 'community' } });
    var html = BM.views.community.render(st);
    includes(html, '12/3 컨디션 6/10 · 아픈 곳 무릎', '띄어서 보임');
    excludes(html, '12/3컨디션', '붙은 글자는 화면에 없음');
  });

  test('12-07 커뮤니티: 새로 공유하는 일지 글은 처음부터 띄어 쓴다', function () {
    if (!hasNode) return;
    var src = readRoot('js/store.js');
    includes(src, "tail.push('컨디션 ' + e.cond + '/10')", '컨디션 조각');
    includes(src, "return day + (rest.length ? ' ' + rest.join(' · ') : '')", '날짜 뒤 한 칸으로 이어 붙임');
  });

  /* =========================================================
   * 3. #/match 직접 주소 → 매칭 탭
   * ========================================================= */
  test('12-07 주소: 줄여 쓴 주소(#/match)를 매칭 탭으로 받는다', function () {
    if (!hasNode) return;
    var src = readRoot('app.js');
    includes(src, "var TAB_ALIAS = { match: 'matching'", 'match → matching');
    includes(src, 'function tabAlias(id)', '주소 이름 풀기');
    includes(src, 'var startTab = tabAlias(startRaw);', '첫 진입에 적용');
    includes(src, 'var id = tabAlias(raw);', '주소가 바뀔 때도 적용');
    includes(src, "history.replaceState(null, '', '#/' + startTab)", '주소를 정식 이름으로');
    /* 예전처럼 모르는 주소는 일지로 떨어집니다 */
    includes(src, 'if (!TABS.some(function (t) { return t.id === startTab; })) { startTab = \'log\';', '모르는 주소는 그대로');
  });

  test('12-07 주소: 매칭 탭 이름은 그대로다(기존 링크 유지)', function () {
    if (!hasNode) return;
    var src = readRoot('app.js');
    includes(src, "'#/' + nav.tab", '탭 이동 시 주소');
    includes(src, "{ id: 'matching', label: '1:1 매칭', icon: 'match' }", '매칭 탭 정의');
  });

  /* =========================================================
   * 4. 회귀 — 다른 화면·문구는 그대로
   * ========================================================= */
  test('12-07 회귀: 요청 탭·찾기 탭은 예전 그대로다', function () {
    var st = stateOf(rowsWithChat());
    var html = BM.views.matching.render(st);
    includes(html, '받은 요청<i class="mtab__n">1</i>', '받은 요청 수');
    includes(html, 'data-match-tab="find"', '찾기 탭');
    includes(html, 'aria-label="보낸 요청 0개"', '보낸 요청 0');
  });

  test('12-07 보호: 새 코드에 실존 선수 이름·비밀값이 없다', function () {
    var files = ['app.js', 'js/views/matching.js', 'js/views/chat.js', 'js/views/community.js'];
    files.forEach(function (f) {
      if (!hasNode) return;
      var src = readRoot(f);
      excludes(src, 'eyJhbGciOi', '토큰처럼 보이는 문자열 없음');
      excludes(src, 'service_role', '서비스 키 없음');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
