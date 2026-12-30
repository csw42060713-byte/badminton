/* ============================================================
 * test/ux1229-1800.test.js — 2026-12-29 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 1:1 매칭 기본 '추천' — 상단 인원과 안내 문구의 모순 정리
 *      · 추천에 남은 분이 모두 오래 쉬는 '친구·대화 중인 분'뿐이면 상단을
 *        '추천 0명 · 친구·대화 중인 분 N명'으로 나눠 적고, '추천 N명 찾음'으로 쓰지 않습니다.
 *      · 바로 아래 '최근 14일 안에 새로 활동한 추천 선수는 없어요 · 쉬고 있는 M명은 잠시 감춰 뒀어요'와
 *        카드 수(N명)가 서로 맞습니다.
 *      · 신규 활동 추천이 있을 때(단독·섞임)는 기존처럼 '추천 N명 찾음' 그대로입니다.
 *
 *   ② 1:1 매칭 → 전체 선수 보기 — 카드마다 반복하던 하트 안내 정리
 *      · 목록 카드에서 '수락 시 하트 N개 차감 · 보유 M개' 반복을 걷어 냅니다.
 *      · 상단 내 카드의 '하트 M · 수락하면 보낸 분 하트 N개 차감'은 그대로이고,
 *        하트가 모자라면 내 카드의 'N개 부족' 경고도 그대로 보입니다.
 *      · 프로필 시트 상단(수락 시 하트 2개 차감 · 보유)과 받은 요청 편지지의 안내는 유지합니다.
 *
 *   ③ 커뮤니티 — 빈 말머리 화면에 [경기 후기 쓰기] 등 말머리별 글쓰기 단추 추가
 *      · '이 말머리로 첫 글을 남겨 보세요' 아래에 그 말머리 이름을 딴 primary 단추를 둡니다
 *        (후기 → 경기 후기 쓰기 · 용품 → 용품 쓰기 · 번개 모임 → ⚡ 번개 쓰기 …).
 *      · 누르면 data-topic-write 의 말머리로 작성 분류를 바꾸고(data-composer 작성 칸으로 포커스) 이동합니다.
 *      · [전체 글 보기] 단추와 빈 화면 안내는 그대로 남습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var M = BM.views.matching, C = BM.views.community;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }
  function visibleText(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1229_me';

  function ago(days, h) {
    var d = new Date(Date.now() - days * DAY);
    return U.ymd(d) + ' ' + U.pad2(h || 10) + ':00:00';
  }

  function meRows() {
    return [
      D.toRow({ id: 'pf_1229_me', type: '프로필', createdAt: ago(40, 9), userKey: ME, nick: '조환비',
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'mp_1229_me', type: '매칭프로필', createdAt: ago(20, 10), userKey: ME, nick: '조환비',
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
          experience: '1~2년', bio: '주말 저녁', avatar: '🦋', gender: '남성' } })
    ];
  }

  function personRows(key, nick, agoDays, extra) {
    var rows = [
      D.toRow({ id: 'p_' + key, type: '프로필', createdAt: ago(agoDays, 9), userKey: key, nick: nick,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸' } }),
      D.toRow({ id: 'mp_' + key, type: '매칭프로필', createdAt: ago(agoDays, 10), userKey: key, nick: nick,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
          availability: '주말', experience: '1~2년', bio: '같이 쳐요', avatar: '🏸', gender: '남성' } })
    ];
    return rows.concat(extra || []).map(function (r) { return r.type ? D.toRow(r) : r; });
  }

  function matchState(rows, uiPatch) {
    var all = rows.slice();
    var st = {
      ready: true, mode: 'local', rows: all,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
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

  function recBarOf(html) {
    var i = String(html).indexOf('resultbar resultbar--rec');
    if (i < 0) return '';
    var s = String(html).lastIndexOf('<div', i);
    var e = String(html).indexOf('</div>', i);
    return String(html).slice(s < 0 ? i : s, e < 0 ? i + 600 : e + 6);
  }

  function cardOf(html, key) {
    var start = String(html).indexOf('data-player="' + key + '"');
    if (start < 0) return '';
    var open = String(html).lastIndexOf('<article', start);
    var end = String(html).indexOf('</article>', start);
    return String(html).slice(open < 0 ? start : open, end < 0 ? undefined : end + 10);
  }

  /* =========================================================
   * ① 기본 추천 — 상단 인원과 안내 문구
   * ========================================================= */

  /* 12/29 18시에 본 그대로 — 남은 추천 2명은 모두 오래 쉬는 친구·대화 중인 분, 쉬고 있는 5명은 감춤 */
  function allKeptRows() {
    var rows = meRows();
    /* 오래전 활동이지만 친구라 남는 사람 */
    personRows('u1229_bus', '셔틀버스', 35, [
      D.toRow({ id: 'fr_1229_bus', type: '친구수락', createdAt: ago(30, 9), userKey: ME, target: 'u1229_bus', nick: '조환비' })
    ]).forEach(function (r) { rows.push(r); });
    /* 오래전 활동이지만 1:1 대화방이 있어 남는 사람 */
    personRows('u1229_net', '네트앞여우', 40, [
      D.toRow({ id: 'c_1229_net', type: '매칭채팅', createdAt: ago(22, 19), userKey: 'u1229_net', target: ME,
        team: 'room_1229_net', nick: '네트앞여우', text: '다음에 또 쳐요!' })
    ]).forEach(function (r) { rows.push(r); });
    /* 14일 넘게 쉬어 추천에서 감춰지는 5명 */
    [['u1229_chi', '콕집사', 20], ['u1229_foot', '발놀림장인', 30], ['u1229_bear', '스매시곰', 45],
      ['u1229_drive', '드라이브요정', 60], ['u1229_koala', '콕콕이', 90]].forEach(function (p) {
      personRows(p[0], p[1], p[2]).forEach(function (r) { rows.push(r); });
    });
    return rows;
  }

  test('12-29 ① 기본 추천: 모두 오래 쉬는 친구·대화 중이면 상단에 새 활동 추천 0명과 함께 보는 인원을 나눠 적는다', function () {
    var st = matchState(allKeptRows());
    var html = M.resultsHtml(st);
    var bar = recBarOf(html);
    ok(bar, '추천 결과 줄');
    includes(bar, '<b>0</b>명', '새 활동 추천 0명');
    includes(bar, '친구·대화 중인 분 <b>2</b>명', '함께 보는 친구·대화 중 2명');
    excludes(bar, '찾음', "'추천 2명 찾음'처럼 새 활동 추천이 있는 것처럼 읽히지 않는다");
    excludes(html, '2명 찾음', '어디에도 추천 2명 찾음이 없다');
  });

  test('12-29 ① 기본 추천: 안내와 카드 수가 서로 맞는다 (새 활동 0 · 친구·대화 중 2 · 감춘 5)', function () {
    var st = matchState(allKeptRows());
    var html = M.resultsHtml(st);
    includes(html, 'data-rec-note="kept"', '추천 전용 안내');
    includes(html, '최근 14일 안에 새로 활동한 추천 선수는 없어요', '새 활동 추천 0명과 맞는 안내');
    includes(html, '쉬고 있는 5명은 잠시 감춰 뒀어요', '감춘 5명 안내');
    includes(html, 'data-rec-group="kept"', '친구·대화 중인 분 묶음 제목');
    eq(countOf(html, 'data-player="'), 2, '보이는 카드는 2명');
    eq(countOf(html, '>휴식 중</span>'), 2, '보이는 두 분 모두 휴식 중 배지');
    includes(html, 'data-player="u1229_bus"', '친구 셔틀버스 카드');
    includes(html, 'data-player="u1229_net"', '대화 중 네트앞여우 카드');
  });

  test('12-29 ① 기본 추천: 신규 활동 추천이 섞이면 기존처럼 추천 3명 찾음', function () {
    var rows = allKeptRows();
    personRows('u1229_fresh', '새벽러너', 1).forEach(function (r) { rows.push(r); });
    var html = M.resultsHtml(matchState(rows));
    var bar = recBarOf(html);
    includes(bar, '<b>3</b>명 찾음', '신규 1 + 함께 보는 2 = 3명');
    excludes(bar, '친구·대화 중인 분', '모두 오래 쉰 경우에만 나눠 적는다');
    includes(html, '최근 14일 안에 활동한 분들만 보여 드려요', '기준 안내 유지');
    includes(html, 'data-rec-group="kept"', '오래된 분 묶음 유지');
  });

  test('12-29 ① 기본 추천: 신규 활동 추천만 있으면 추천 N명 찾음 그대로', function () {
    var rows = meRows();
    personRows('u1229_a', '셔틀버스', 2).forEach(function (r) { rows.push(r); });
    personRows('u1229_b', '네트앞여우', 5).forEach(function (r) { rows.push(r); });
    var html = M.resultsHtml(matchState(rows));
    includes(recBarOf(html), '<b>2</b>명 찾음', '신규 2명');
    excludes(html, 'data-rec-group="kept"', '묶음 없음');
    excludes(html, '새로 활동한 추천 선수는 없어요', '전용 안내 없음');
  });

  /* =========================================================
   * ② 전체 선수 보기 — 카드 하트 안내 반복 정리
   * ========================================================= */

  function activeRows() {
    var rows = meRows();
    [['u1229_suttle', '셔틀버스', 2], ['u1229_net', '네트앞여우', 1], ['u1229_chi', '콕집사', 3],
      ['u1229_foot', '발놀림장인', 4], ['u1229_koala', '콕콕이', 5]].forEach(function (p) {
      personRows(p[0], p[1], p[2]).forEach(function (r) { rows.push(r); });
    });
    return rows;
  }

  test('12-29 ② 전체 선수 보기: 카드마다 하트 문구를 되풀이하지 않는다', function () {
    var st = matchState(activeRows(), { matchStarted: true, matchShowRest: true });
    st.data.hearts = { balance: 9 };
    var html = M.resultsHtml(st);
    eq(countOf(html, 'data-player="'), 5, '요청 가능한 선수 5장');
    eq(countOf(html, '프로필 보고 요청하기'), 5, '요청 버튼은 그대로');
    excludes(html, 'pcard__cost', '카드 안 하트 비용 줄 없음');
    excludes(html, '수락 시 하트', '카드마다 반복하던 문구 없음');
    excludes(html, '보유 9개', '보유 하트 반복 없음');
    excludes(visibleText(html), '차감', '목록 카드에 차감 안내 반복 없음');
    var card = cardOf(html, 'u1229_suttle');
    includes(card, '프로필 보고 요청하기', '카드 요청 버튼 유지');
    excludes(card, 'pcard__cost', '카드 안 하트 비용 줄 없음');
    excludes(card, '보유 9개', '카드에 보유 하트 반복 없음');
    excludes(card, '수락 시 하트', '카드에 차감 문구 없음');
  });

  test('12-29 ② 상단 내 카드는 하트 잔액과 수락 시 차감을 한 번만 알린다', function () {
    var st = matchState(activeRows(), { matchStarted: true, matchShowRest: true });
    st.data.hearts = { balance: 9 };
    var html = M.render(st);
    includes(html, 'mycard__hearts', '상단 내 카드 하트 줄');
    includes(html, '하트 <b>9</b>', '보유 9개');
    includes(html, '수락하면 <b>보낸 분</b> 하트 2개 차감', '수락하면 보낸 분 하트가 차감');
    eq(countOf(html, '수락하면 <b>보낸 분</b> 하트 2개 차감'), 1, '한 번만');
    excludes(html, 'pcard__cost', '목록 카드에는 없음');
  });

  test('12-29 ② 하트가 모자라도 카드 대신 상단 내 카드가 부족을 알리고 충전으로 이끈다', function () {
    var st = matchState(activeRows(), { matchStarted: true, matchShowRest: true });
    st.data.hearts = { balance: 1 };
    var html = M.render(st);
    includes(html, 'mycard__hearts', '상단 내 카드');
    includes(html, '1개 부족', '상단 내 카드 부족 경고');
    includes(html, '광고 보고 하트 +1', '충전 입구');
    excludes(html, 'pcard__cost', '카드마다 부족 문구 반복 없음');
  });

  test('12-29 ② 프로필 시트·받은 요청 편지지의 하트 차감 안내는 그대로다', function () {
    var st = matchState(activeRows(), { matchStarted: true, matchShowRest: true });
    st.data.hearts = { balance: 9 };
    var p = st.data.matchProfiles.filter(function (m) { return m.userKey === 'u1229_suttle'; })[0];
    var body = M.profileBody(st, p);
    includes(body, 'pp__cost pp__cost--top', '프로필 시트 상단 하트 안내');
    includes(body, '수락 시 하트 2개 차감', '요청 전 확인 안내');
    includes(body, '보유 <b class="up">9개</b>', '보유 하트');
  });

  test('12-29 ② 보호: 카드 비용 문구를 지어 내는 헬퍼·호출이 남아 있지 않다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/matching.js');
    excludes(src, 'heartBuyText', '카드 전용 하트 헬퍼 제거');
    excludes(src, 'pcard__cost', '카드 비용 문구 제거');
    includes(src, 'mycard__hearts', '상단 내 카드 안내는 유지');
    includes(src, '매칭 요청 · <b>수락 시 하트 ', '프로필 시트 상단 안내는 유지');
  });

  /* =========================================================
   * ③ 커뮤니티 빈 말머리 화면 — 말머리별 글쓰기 단추
   * ========================================================= */

  function postRows(topic) {
    return [
      D.toRow({ id: 'so_1229_plain', type: '소셜', createdAt: ago(1, 9), date: U.ymd(new Date(Date.now() - DAY)),
        userKey: ME, nick: '조환비', text: '어제 친 경기 이야기예요', plan: { topic: topic || '용품' } })
    ];
  }

  function communityState(uiPatch, postTopic) {
    var all = postRows(postTopic);
    var st = {
      ready: true, mode: 'local', rows: all,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', bio: '', region: '경기',
        club: '나래울', theme: { theme: 'th_night', avatar: '🦋' } },
      data: BM.store.derive(all, ME),
      drafts: { log: { date: '' } },
      ui: { tab: 'community', composer: '', composerTopic: '자유', composerSort: 'new',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: { name: '', floor: '', light: '', parking: '', shower: '' }, composerBolt: {} },
      stats: {}
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function writeBtnOf(html) {
    var i = String(html).indexOf('data-act="write-topic"');
    if (i < 0) return '';
    var s = String(html).lastIndexOf('<button', i);
    var e = String(html).indexOf('</button>', i);
    return String(html).slice(s < 0 ? i : s, e < 0 ? i + 400 : e + 9);
  }

  test('12-29 ③ 경기 후기 빈 화면: 말머리 이름을 딴 [경기 후기 쓰기] 단추가 생긴다', function () {
    C._setTopicFilter('후기');
    try {
      var html = C.render(communityState());
      var btn = writeBtnOf(html);
      ok(btn, '글쓰기 단추');
      includes(btn, 'data-topic-write="후기"', '바꿀 말머리');
      includes(btn, 'btn--primary', '주된 행동 단추');
      includes(visibleText(btn), '경기 후기 쓰기', '말머리별 이름');
      includes(html, '‘경기 후기’ 말머리 글이 아직 없어요', '빈 화면 안내 유지');
      includes(html, '이 말머리로 첫 글을 남겨 보세요', '안내 문장 유지');
      includes(html, 'data-topicall="1"', '전체 글 보기 단추 유지');
      includes(visibleText(html), '전체 글 보기', '전체 글 보기 글자');
    } finally { C._setTopicFilter('전체'); }
  });

  test('12-29 ③ 말머리마다 단추 이름이 바뀐다 (용품 · 일지 · 번개 · 체육관 후기 · 게스트 모집 · 자유)', function () {
    var cases = [
      ['용품', '용품 쓰기'],
      ['일지', '일지 쓰기'],
      ['번개 모임', '번개 쓰기'],
      ['체육관 후기', '체육관 후기 쓰기'],
      ['게스트 모집', '게스트 모집 글쓰기'],
      ['자유', '글 쓰기']
    ];
    cases.forEach(function (c) {
      C._setTopicFilter(c[0]);
      try {
        /* 그 말머리 글이 없는 화면을 만들기 위해 다른 말머리 글 한 장을 둡니다 */
        var html = C.render(communityState({}, c[0] === '용품' ? '후기' : '용품'));
        var btn = writeBtnOf(html);
        ok(btn, c[0] + ' 쓰기 단추');
        includes(btn, 'data-topic-write="' + c[0] + '"', c[0] + ' 말머리');
        includes(visibleText(btn), c[1], c[0] + ' 단추 이름');
      } finally { C._setTopicFilter('전체'); }
    });
  });

  test('12-29 ③ 단추를 누른 뒤의 작성 카드: 분류가 그 말머리로 바뀌어 있다', function () {
    var st = communityState({ composerTopic: '후기' });
    var html = C.render(st);
    includes(html, 'data-topic="후기" aria-pressed="true"', '분류 칩 후기 켜짐');
    includes(html, 'data-topicpick-now>경기 후기</b>', '접힌 분류 줄 이름');
    includes(html, 'data-topicguide="후기"', '경기 후기 틀 안내');
    includes(html, 'placeholder="오늘 친 경기, 점수와 어땠는지 한 줄"', '입력칸 안내도 경기 후기');
  });

  test('12-29 ③ 보호: 누르면 작성 분류를 바꾸고 작성 칸으로 스크롤·포커스한다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, "ev.target.closest('[data-topic-write]')", '클릭 처리');
    includes(src, "ctx.actions.setComposerTopic(writeTopic.getAttribute('data-topic-write')", '말머리 전환');
    includes(src, "root.querySelector('.card--composer')", '작성 카드로 스크롤');
    includes(src, "root.querySelector('[data-composer]')", '작성 칸 포커스');
    includes(src, 'function writeTopicLabel', '말머리별 이름 헬퍼');
    includes(src, "data-topicall=\"1\">전체 글 보기", '전체 글 보기 유지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
