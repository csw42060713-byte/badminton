/* ============================================================
 * test/ux1211-1200.test.js — 12-11 12:00 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 일지 & AI → 처음이라면 → 기술 가이드 — 상단 5종과 아래 '초보자 맞춤 연습'
 *      5종이 같은 기술을 다른 횟수로 두 번 나열해 헷갈리던 문제
 *      (한 카드 안에 ① 처음 연습 → ② 기본 가이드로 합침)
 *   2) 커뮤니티 — 일시가 이미 지난 게스트 모집이 진행 중인 글처럼 보이던 문제(종료 표시),
 *      ⚡ 번개 글쓰기에 인원·급수 원터치 칩이 없던 문제
 *   3) 코치 — 위 '체험 모드에서는 보내기·답장이 안 돼요' 안내와 달리
 *      [피드백 요청]·[1:1 채팅]이 활성으로 눌리던 문제(잠금 단추)
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var B = BM.beginner, COM = BM.views.community, COACH = BM.views.coach;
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

  function checkHtml(html, label) {
    ok(html && html.length > 50, label + ': 화면이 비어 있습니다');
    excludes(html, 'undefined', label + ': undefined가 출력됨');
    excludes(html, 'NaN', label + ': NaN이 출력됨');
    ['div', 'section', 'ul', 'li', 'button', 'header', 'footer', 'article', 'form', 'p', 'details', 'summary', 'label', 'input'].forEach(function (tag) {
      var open = (html.match(new RegExp('<' + tag + '[\\s>]', 'g')) || []).length;
      var close = tag === 'input' ? open : (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
      eq(open, close, label + ': <' + tag + '> 태그 짝');
    });
  }

  function stateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local', me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
      rows: rows || BM.fixtures.demo(),
      data: BM.store.derive(rows || BM.fixtures.demo(), ME),
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '', pain: [], weakness: [], note: '' } },
      ui: {
        tab: 'community', chatRoom: null, chatOther: '', chatDraft: '', coachTab: '', coachPlayer: null,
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

  function meetRow(plan, userKey, id) {
    return D.toRow({
      id: id || 'bolt-1', type: '소셜', createdAt: U.stamp(), date: U.ymd(),
      nick: '코트지기', text: '이번 주 게스트 모집합니다!', userKey: userKey || 'u_other', plan: plan
    });
  }

  var PAST = { when: '12/10(목) 19:00~21:00', place: '올림픽체육관', cap: '6' };
  var NEXT = { when: '12/31(목) 19:00~21:00', place: '올림픽체육관', cap: '6' };

  /* =========================================================
   * 1. 기술 가이드 — 다섯 기술은 한 번만, ① → ② 순서로
   * ========================================================= */

  test('ux1211-1200 기술 가이드: 다섯 기술이 카드 하나씩만 나온다', function () {
    var guide = B.bodyHtml('guide', '');
    checkHtml(guide, '기술 가이드');
    eq(countOf(guide, 'bgt--guide'), 5, '기술 카드 5장');
    eq(countOf(guide, 'data-beg-guide='), 5, '기술 이름은 다섯 번만(중복 없음)');
    eq(countOf(guide, 'bgt--drill'), 0, '따로 나열하던 연습 카드 없음');
    excludes(guide, '초보자 맞춤 연습 <small>', '두 번째 목록 헤딩 없음');
    B.SKILL_GUIDE.forEach(function (g) {
      eq(countOf(guide, 'data-beg-guide="' + g.skill + '"'), 1, g.skill + ' 카드는 한 장');
    });
  });

  test('ux1211-1200 기술 가이드: 한 카드 안에서 ① 처음 연습 → ② 기본 가이드', function () {
    var guide = B.bodyHtml('guide', '');
    eq(countOf(guide, 'bgtier--start'), 5, '① 처음 연습');
    eq(countOf(guide, 'bgtier--next'), 5, '② 기본 가이드');
    eq(countOf(guide, 'bgtier__h"><b>① 처음 연습'), 5, '① 이름표');
    eq(countOf(guide, 'bgtier__h"><b>② 기본 가이드'), 5, '② 이름표');
    /* 처음 시작할 횟수는 카드 제목 옆에 한 번, 자세한 기준은 ② 안에 */
    includes(guide, '처음 5분씩 2세트', '드라이브 ① 횟수가 제목 옆에');
    includes(guide, '처음 10회씩 2세트', '스매시·클리어·언더 ① 횟수');
    includes(guide, '하루 10분씩 양쪽 방향', '헤어핀 ② 기준은 같은 카드 ② 쪽에');
    includes(guide, '<dt>횟수</dt>', '① 횟수 줄');
    includes(guide, '<dt>포인트</dt>', '① 포인트 줄');
    includes(guide, '20개씩 3세트', '② 기본 기준도 같은 카드 안에');
    includes(guide, '①을 먼저 채우고 ②로 넘어가면 됩니다', '두 기준의 순서를 한 줄로 안내');
    B.SKILL_GUIDE.forEach(function (g) {
      var at = guide.indexOf('data-beg-guide="' + g.skill + '"');
      var card = guide.slice(at, guide.indexOf('</details>', at));
      eq(countOf(card, 'bgtier--start'), 1, g.skill + ': ①은 한 번');
      eq(countOf(card, 'bgtier--next'), 1, g.skill + ': ②는 한 번');
    });
  });

  /* =========================================================
   * 2-1. 지난 게스트 모집 — 종료 표시
   * ========================================================= */

  test('ux1211-1200 지난 모집: 일시가 지나면 종료로 본다', function () {
    var noon = new Date(2026, 11, 11, 12, 0);
    eq(D.meetEnded({ when: '12/10(목) 19:00~21:00' }, noon), true, '어제 저녁 모집은 끝남');
    eq(D.meetEnded({ when: '12/11(금) 19:00~21:00' }, noon), false, '오늘 저녁 모집은 아직');
    eq(D.meetEnded({ when: '12/11(금) 10:00~11:00' }, noon), true, '오늘 오전 모집은 끝남');
    eq(D.meetEnded({ when: '12/31(목) 19:00' }, noon), false, '앞날 모집은 아직');
    eq(D.meetEnded({ when: '일시는 문의해서 정해요' }, noon), false, '날짜를 못 읽으면 단정하지 않음');
    eq(D.meetEnded({ when: '' }, noon), false, '일시가 비면 종료 아님');
    eq(D.meetEnded(null, noon), false, 'null 안전');
  });

  test('ux1211-1200 지난 모집: 카드에 종료 배지와 흐림, 신청 단추는 잠긴다', function () {
    var html = COM.render(stateOf([meetRow({ topic: '게스트 모집', meet: PAST })]));
    checkHtml(html, '지난 모집');
    includes(html, 'vite--ended', '지난 모집 카드는 흐리게');
    includes(html, 'pill--ended', '종료 배지');
    includes(html, '>종료<', '종료 글자');
    includes(html, 'data-vite-go="ended"', '누를 수 없는 종료 단추');
    includes(html, 'disabled aria-disabled="true"', '단추 잠금');
    excludes(html, 'data-vite-go="apply"', '지난 글에는 참여 신청 없음');
    excludes(html, 'vite--closed', '마감(정원) 표시와는 다름');
  });

  test('ux1211-1200 지난 모집: 앞날 글은 그대로 참여 신청이고, 내 글은 단체방을 연다', function () {
    var html = COM.render(stateOf([meetRow({ topic: '게스트 모집', meet: NEXT })]));
    excludes(html, 'vite--ended', '앞날 모집은 흐리지 않음');
    excludes(html, 'pill--ended', '앞날 모집에 종료 배지 없음');
    includes(html, 'data-vite-go="apply"', '그대로 참여 신청');
    var mine = COM.render(stateOf([meetRow({ topic: '게스트 모집', meet: PAST }, ME)]));
    includes(mine, 'vite--ended', '내 지난 글도 흐리게');
    includes(mine, '단체방 열기', '글쓴이는 지난 글의 단체방을 연다');
    includes(mine, '>종료<', '내 글에도 종료 배지');
  });

  test('ux1211-1200 지난 모집: 이미 마감한 글은 마감 표시를 먼저 둔다', function () {
    var closedPast = { when: '12/10(목) 19:00~21:00', place: '올림픽체육관', cap: '6', closed: true };
    /* 마감한 글은 남의 피드에서 내려가므로, 글쓴이 화면으로 확인합니다 */
    var html = COM.render(stateOf([meetRow({ topic: '게스트 모집', meet: closedPast }, ME)]));
    checkHtml(html, '마감한 지난 모집');
    includes(html, 'pill--closed', '직접 마감은 마감 배지');
    includes(html, 'vite--closed', '마감 카드 모양');
    excludes(html, 'pill--ended', '두 배지를 겹쳐 달지 않음');
  });

  /* =========================================================
   * 2-2. ⚡ 번개 — 인원·급수 원터치 칩
   * ========================================================= */

  test('ux1211-1200 번개: 인원·급수 값 다듬기와 본문 앞머리', function () {
    var b = D.normalizeBolt({ when: ' 오늘 19시 ', place: ' 나래울 배드민턴장 ', cap: '4명', level: 'C조' });
    eq(b.cap, '4', '몇 명은 숫자만');
    eq(b.level, 'C조', '급수는 칩 값 그대로');
    eq(D.normalizeBolt({ level: '무관' }).level, '', '무관은 적지 않음');
    eq(D.normalizeBolt({ level: '이상한값' }).level, '', '모르는 급수는 버림');
    eq(D.normalizeBolt({ cap: '250' }).cap, '99', '최대 99명');
    eq(D.boltBody({ when: '오늘 19시', place: '나래울', cap: '4', level: 'C조' }, ''),
      '오늘 19시 · 나래울 · 4명 · 급수 C조 · 한 게임 하실 분?', '칩만 골라도 글이 된다');
    eq(D.boltBody({ cap: '4' }, '같이 쳐요'), '4명 · 같이 쳐요', '쓴 글 뒤에 이어진다');
    eq(D.boltFilled({ cap: '4' }), true, '인원만 골라도 채워진 것');
    eq(D.boltFilled({}), false, '아무것도 안 고르면 빈 값');
  });

  test('ux1211-1200 번개: 글쓰기 칸에 몇 명·급수 칩이 함께 열린다', function () {
    var html = COM.render(stateOf([], { ui: { composerTopic: D.BOLT.topic } }), { now: new Date(2026, 11, 11, 17, 0) });
    checkHtml(html, '번개 글쓰기');
    includes(html, 'data-boltcap-val="2"', '2명 칩');
    includes(html, 'data-boltcap-val="4"', '4명 칩');
    includes(html, 'data-boltcap-val="6"', '6명 칩');
    includes(html, 'data-boltlevel-val="C조"', '급수 칩');
    includes(html, 'data-boltlevel-val=""', '무관 칩');
    includes(html, '몇 명', '몇 명 이름표');
    includes(html, '급수', '급수 이름표');
    includes(html, '시간·체육관·인원·급수를 고르면', '미리보기 안내');
  });

  test('ux1211-1200 번개: 고른 인원·급수가 글로 올라간다', function () {
    var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () {
      store.actions.setComposerBolt('cap', '4');
      store.actions.setComposerBolt('level', 'C조');
      store.actions.setComposerBolt('fee', '없음');            /* 번개에는 없는 칸 — 무시 */
      eq(store.state.ui.composerBolt.cap, '4', '몇 명이 담긴다');
      eq(store.state.ui.composerBolt.level, 'C조', '급수가 담긴다');
      var res = store.actions.createPost('', D.BOLT.topic, null, null, store.state.ui.composerBolt);
      eq(res.ok, true, '본문 없이 칩만으로 올라간다');
      includes(res.text, '4명', '글에 몇 명이 붙는다');
      includes(res.text, '급수 C조', '글에 급수가 붙는다');
      eq(store.state.ui.composerBolt.cap, '', '올린 뒤 칸을 비운다');
      return store.flush();
    });
  });

  /* =========================================================
   * 3. 코치 — 체험 모드 잠금 단추
   * ========================================================= */

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  test('ux1211-1200 코치: 체험 모드에서도 이미 대화가 있는 코치는 [1:1 채팅]만 열고 [피드백 요청]은 잠근다 (12-24 18시 점검)', function () {
    withSession(null);
    var html = COACH.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    checkHtml(html, '코치(체험)');
    includes(html, 'coachlock', '잠금 단추 모양');
    includes(html, 'disabled aria-disabled="true"', '눌리지 않는다');
    eq(countOf(html, 'class="btn btn--ghost btn--sm coachlock"'), 1, '이미 대화(네트앞여우)가 있으면 피드백 요청만 잠금');
    includes(html, 'title="최근 일지 요약을 담아 코치 1:1 채팅을 엽니다"', '이름표는 그대로');
    includes(html, 'data-coach-chat="demo_net"', '이미 보낸 대화는 [1:1 채팅]으로 연다');
    includes(html, 'data-coach-demo-already', '이미 보낸 대화 안내');
    includes(html, 'data-coach-gologin', '로그인 경로 안내(상단 [로그인하기] 한 곳)');
    includes(html, 'data-coach-demo-note', '체험 모드 안내와 같은 화면');
    excludes(html, 'class="btn btn--primary btn--sm" data-coach-ask', '활성 요청 단추는 없다');
    /* 대화가 아직 없는 코치는 두 단추 모두 잠금 */
    var noChat = BM.fixtures.demo().filter(function (r) { return r[1] !== '매칭채팅' && r[1] !== '매칭신청'; });
    var html2 = COACH.render(stateOf(noChat, { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(html2, 'class="btn btn--ghost btn--sm coachlock"'), 2, '대화가 없는 코치란 두 단추 다 잠금');
    includes(html2, '로그인 필요', '로그인 필요 이름표');
    includes(html2, 'title="코치와의 1:1 대화를 이어서 봅니다"', '채팅 이름표도 그대로');
  });

  test('ux1211-1200 코치: 로그인하면 두 단추가 다시 열린다', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var html = COACH.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    excludes(html, 'coachlock', '잠금 없음');
    includes(html, 'data-coach-ask="demo_net"', '피드백 요청 열림');
    includes(html, 'class="btn btn--primary btn--sm" data-coach-ask', '활성 단추');
    withSession(null);
  });

  /* =========================================================
   * 4. 보호 — 새 칸·새 행 없이 지금 구조 그대로
   * ========================================================= */

  test('ux1211-1200 보호: 값·문구만 늘고 저장 구조는 그대로다', function () {
    eq(D.MEET.endedLabel, '종료', '종료 이름표');
    eq(D.BOLT_QUICK.caps.join(','), '2,4,6', '인원 칩');
    eq(Object.keys(D.normalizeMeet({ closed: true })).sort().join(','), 'cap,closed,fee,level,place,when',
      '모집 정보 칸은 그대로(종료는 화면에서만 셈)');
    eq(Object.keys(D.normalizeMeet({ closed: true, closedAt: '12/10' })).sort().join(','), 'cap,closed,closedAt,fee,level,place,when',
      '마감 시각도 예전 그대로');
    eq(Object.keys(D.normalizeBolt({})).sort().join(','), 'cap,level,place,when', '번개 값도 새 칸 없이 본문 글자');
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.vite--ended', '흐림 스타일');
    includes(css, '.pill--ended', '종료 배지 스타일');
    includes(css, '.coachlock', '잠금 단추 스타일');
    includes(css, '.bgtier', '기술 가이드 두 단계 스타일');
  });

  test('ux1211-1200 배선: 이 테스트가 node 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1211-1200.test.js', 'run.js 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
