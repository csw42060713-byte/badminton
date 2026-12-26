/* ============================================================
 * test/ux1224-1800.test.js — 2026-12-24 18:00 동호인 사용성 점검 4건 (로컬 미리보기)
 *
 *   ① 코치 탭(체험 모드) ↔ 1:1 채팅 서랍 상태 모순 · 로그인 단추 중복
 *      · 이미 보낸 1:1 대화가 있으면 체험 모드에서도 [1:1 채팅]은 그 대화를 여는 단추로 살아 있습니다.
 *      · 새 [피드백 요청]·대화가 없는 코치의 [1:1 채팅]만 잠급니다.
 *      · 체험 모드 코치 화면의 로그인 단추는 상단 [로그인하기] 한 곳만 남깁니다(카드·멘토 안내의 단추 제거).
 *   ② 1:1 채팅 서랍 7일+ 배지 '오래된 대화' → 매칭과 같은 '휴식 중' + 옆 날짜와 겹치던 아래 줄 정리
 *      · 7일을 넘긴 대화(내가 마지막에 보낸 방 포함)는 이름 옆 '휴식 중' 배지, 아래 활동 줄은 띄우지 않습니다.
 *   ③ 손목 + 드롭 저장 — 추천 드릴·쉬운 설명·상단 요약 배지 맞추기
 *      · 손목 부담 낱말에 드롭·리시브·스윙·스냅·전완·커트·슬라이스·백핸드·클리어를 더해
 *        '드롭 낙하 지점 목표'·'리시브 반응 훈련'도 빼고 부담 없는 드릴 3개로 채웁니다(안내 숫자 일치).
 *      · '처음이라면 · 쉬운 설명'은 오늘 고른 약점(드롭)을 보여 줍니다(지난 약점 스매시 대신).
 *      · 상단 요약 배지(진단 첫 3줄)에 오늘 통증·손목·TFCC·드롭·클리어 위장이 섭니다.
 *   ④ 코치 소개 모달 '피드백 예시' 별점에 라벨 — '코치가 매긴 만족도 4 / 5' + 코치 추천 점수가 아님 안내
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var AI = BM.ai, COACH = BM.views.coach, CHAT = BM.views.chat, MATCH = BM.views.matching;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }
  function plain(html) { return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var TODAY = U.ymd();
  var ME = 'demo_me';
  var COACH_KEY = 'u_coach_1224';

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }
  function stampAt(base, minsAgo) {
    var d = new Date(base.getTime() - minsAgo * 60000);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' +
      p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':00';
  }

  /* ---------- 코치 화면 재료 ---------- */
  function coachRow() {
    return D.toRow({
      id: 'mentor-1224', type: '멘토신청', createdAt: U.stamp(), date: TODAY,
      nick: '네트앞여우', userKey: COACH_KEY, target: D.ADMIN_TARGET, status: '승인',
      payload: {
        type: '동호인 멘토', affiliation: '나래울 배드민턴장', experience: '7년 · B조 리그 3회',
        awards: '시 대회 3위', intro: '스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
        proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(), level: 'B조', discipline: '복식'
      }
    });
  }
  function coachBaseRows() {
    return [
      D.toRow({ id: 'pf_me_1224', type: '프로필', createdAt: TODAY + ' 08:00:00', date: TODAY, userKey: ME,
        nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'pf_coach_1224', type: '프로필', createdAt: TODAY + ' 08:01:00', date: TODAY, userKey: COACH_KEY,
        nick: '네트앞여우', level: 'B조', discipline: '복식', theme: { avatar: '🦉' } }),
      coachRow()
    ];
  }
  function coachChatRow(at) {
    var room = D.coachRoomId(ME, COACH_KEY);
    return D.toRow({ id: 'msg_coach_1224', type: '매칭채팅', createdAt: at, nick: '조환비',
      userKey: ME, target: COACH_KEY, team: room,
      text: '코치님, 12/9 일지(60분 · 컨디션 5~6점) 보고 한 줄 피드백 부탁드려요.' });
  }
  function coachStateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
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
  function coachCardHtml(html) {
    var at = html.indexOf('class="coachcard"');
    if (at < 0) return '';
    return html.slice(at, html.indexOf('</li>', at) + 5);
  }

  /* =========================================================
   * ① 코치 탭(체험) — 이미 보낸 대화는 열고, 로그인 단추는 한 곳
   * ========================================================= */

  test('12-24 18시 ① 체험 모드 코치 카드: 이미 보낸 대화가 있으면 [1:1 채팅]은 잠그지 않고 대화를 연다', function () {
    withSession(null);
    var rows = coachBaseRows().concat([coachChatRow('2026-12-09 20:10:00')]);
    var st = coachStateOf(rows);
    var html = COACH.render(st);
    var card = coachCardHtml(html);
    includes(card, 'data-coach-chat="' + COACH_KEY + '"', '1:1 채팅 단추');
    ok(card.indexOf('coachlock" data-coach-chat') < 0, '이미 보낸 대화의 [1:1 채팅]은 잠금이 아니다');
    includes(card, 'data-coach-demo-already', '이미 보낸 대화는 볼 수 있고 보내기만 로그인 안내');
    includes(card, '이미 보낸 대화는 그대로 볼 수 있어요', '안내 문구');
    includes(card, 'disabled aria-disabled="true"', '새 피드백 요청은 잠금');
    ok(card.indexOf('coachlock" data-coach-ask') >= 0, '[피드백 요청]은 잠금 단추');
    excludes(card, 'coachlock__tag', '이미 대화가 있는 카드에 로그인 필요 이름표 없음');
    withSession(null);
  });

  test('12-24 18시 ① 대화가 아직 없는 코치는 체험 모드에서 두 단추 다 잠그고 로그인 필요 이름표를 단다', function () {
    withSession(null);
    var st = coachStateOf(coachBaseRows());
    var html = COACH.render(st);
    var card = coachCardHtml(html);
    eq(countOf(card, 'class="btn btn--ghost btn--sm coachlock"'), 2, '피드백 요청·1:1 채팅 둘 다 잠금');
    includes(card, 'coachlock__tag', '로그인 필요 이름표');
    includes(card, '로그인 필요', '이름표 글자');
    excludes(card, 'data-coach-demo-already', '이미 보낸 대화 안내 없음');
    withSession(null);
  });

  test('12-24 18시 ① 체험 모드 코치 화면의 로그인 단추는 상단 [로그인하기] 한 곳만 — 카드·하단 단추 제거', function () {
    withSession(null);
    var rows = coachBaseRows().concat([coachChatRow('2026-12-09 20:10:00')]);
    var html = COACH.render(coachStateOf(rows));
    eq(countOf(html, 'data-coach-gologin'), 1, '상단 [로그인하기] 1개');
    eq(countOf(html, 'data-coach-login'), 0, '카드별 로그인 단추 없음');
    eq(countOf(html, 'data-mentor-login'), 0, '하단 멘토 [로그인하고 신청] 단추 없음');
    includes(html, 'data-coachmentor-guest', '멘토 신청 안내 글은 그대로');
    includes(html, '코치·지도자이신가요?', '멘토 안내 제목 그대로');
    excludes(html, 'coachcard__login', '카드 로그인 단추 모양 없음');
    withSession(null);
  });

  test('12-24 18시 ① 체험 모드에서 [1:1 채팅]을 누르면 이미 있던 코치 방을 연다(로그인 토스트 없음)', function () {
    withSession(null);
    var handlers = {};
    var rootStub = {
      addEventListener: function (type, fn) { handlers[type] = fn; },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; }
    };
    var opened = [];
    var toasts = [];
    var oldToast = BM.ui.toast;
    BM.ui.toast = function (m) { toasts.push(m); };
    var ctx = {
      store: { state: coachStateOf(coachBaseRows().concat([coachChatRow('2026-12-09 20:10:00')])) },
      actions: {
        setTab: function () {}, setCoachTab: function () {},
        openCoachChat: function (key) { opened.push(key); return { ok: true }; }
      },
      signOut: function () {}
    };
    COACH.mount(rootStub, ctx);
    handlers.click({
      target: { closest: function (sel) { return sel === '[data-coach-chat]'
        ? { getAttribute: function (k) { return k === 'data-coach-chat' ? COACH_KEY : ''; } } : null; } },
      preventDefault: function () {}
    });
    eq(opened.length, 1, 'openCoachChat 한 번');
    eq(opened[0], COACH_KEY, '누른 코치 그대로');
    eq(toasts.length, 0, '체험 모드 로그인 안내 토스트 없음');
    BM.ui.toast = oldToast;
    withSession(null);
  });

  test('12-24 18시 ① 로그인 상태 코치 카드는 예전처럼 두 단추가 활성이고 체험 안내가 없다', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '조환비', at: U.stamp() });
    var rows = coachBaseRows().concat([coachChatRow('2026-12-09 20:10:00')]);
    var html = COACH.render(coachStateOf(rows));
    var card = coachCardHtml(html);
    includes(card, 'class="btn btn--primary btn--sm" data-coach-ask="' + COACH_KEY + '"', '피드백 요청 활성');
    includes(card, 'data-coach-chat="' + COACH_KEY + '"', '1:1 채팅 활성');
    excludes(card, 'coachlock', '잠금 없음');
    excludes(html, 'data-coach-gologin', '로그인 단추 없음');
    excludes(html, 'data-coachmentor-guest', '멘토 체험 안내 없음');
    withSession(null);
  });

  /* =========================================================
   * ② 1:1 채팅 서랍 — '휴식 중' 통일 · 날짜와 겹치던 줄 정리
   * ========================================================= */

  function chatState(patch) {
    var base = new Date();
    var mineAt = stampAt(base, 60 * 24 * 12);       /* 12일 전 내가 보낸 말 */
    var rows = [
      D.toRow({ id: 'pf_me_1224b', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '조환비', userKey: ME,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'pf_coach_1224b', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '네트앞여우',
        userKey: COACH_KEY, level: 'B조', discipline: '복식', theme: { avatar: '🦉' } }),
      coachRow(),
      coachChatRow(mineAt)
    ].concat((patch && patch.rows) || []);
    var st = coachStateOf(rows);
    st.ui = { tab: 'coach', chatRoom: null, coachTab: 'feedback', coachPlayer: null };
    return { st: st, mineAt: mineAt, base: base };
  }

  test('12-24 18시 ② 7일 넘은 대화는 내가 마지막에 보냈어도 chatPresenceOf 가 휴식 중·rest 로 돌려준다', function () {
    var c = chatState();
    var th = (c.st.data.threads || []).filter(function (x) { return x.other === COACH_KEY; })[0];
    ok(!!th, '코치 방이 목록에 있다');
    var pres = D.chatPresenceOf(c.st.data.idx, COACH_KEY, th.messages, ME);
    eq(pres.label, '휴식 중', '매칭과 같은 말');
    eq(pres.rest, true, 'rest 표시');
    eq(pres.at, c.mineAt, '툴팁 시각 = 마지막 메시지 시각');
  });

  test('12-24 18시 ② 1:1 채팅 서랍: 이름 옆 휴식 중 배지, 아래 활동 줄 없음(날짜와 겹침 해소)', function () {
    var c = chatState();
    var html = CHAT.listHtml(c.st);
    var at = html.indexOf('data-thread="' + D.coachRoomId(ME, COACH_KEY) + '"');
    ok(at >= 0, '서랍 목록에 코치 방');
    var li = html.slice(html.lastIndexOf('<li', at), html.indexOf('</li>', at) + 5);
    includes(li, 'class="pill pill--rest"', '휴식 중 배지');
    includes(li, '>휴식 중<', '배지 글자');
    includes(li, 'title="' + c.mineAt + '"', '배지 툴팁 = 마지막 메시지 시각');
    includes(li, '<time>', '오른쪽 마지막 메시지 날짜는 그대로');
    excludes(li, 'presence--row', '아래 활동 줄 없음');
    excludes(li, '오래된 대화', '옛 문구 없음');
  });

  test('12-24 18시 ② 1:1 매칭 대화 탭도 같은 모양 — 두 목록 일치', function () {
    var c = chatState();
    c.st.ui.matchFilter = { level: '전체', region: '전체', discipline: '전체' };
    c.st.ui.matchTab = 'chat';
    var html = MATCH.render(c.st);
    includes(html, 'class="pill pill--rest"', '매칭 대화 탭에도 휴식 중 배지');
    includes(html, '>휴식 중<', '배지 글자');
    excludes(html, '오래된 대화', '옛 문구 없음');
  });

  test('12-24 18시 ② 3일 전 대화는 예전처럼 활동 줄(일 전 보냄)을 그대로 보여 준다', function () {
    var base = new Date();
    var recentAt = stampAt(base, 60 * 24 * 3);
    var rows = [
      D.toRow({ id: 'pf_me_1224c', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '조환비', userKey: ME,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'pf_coach_1224c', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '네트앞여우',
        userKey: COACH_KEY, level: 'B조', discipline: '복식', theme: { avatar: '🦉' } }),
      coachRow(), coachChatRow(recentAt)
    ];
    var st = coachStateOf(rows);
    var html = CHAT.listHtml(st);
    includes(html, 'presence--row', '최근 대화는 활동 줄 그대로');
    includes(html, '3일 전 보냄', '3일 전 보냄');
    excludes(html, 'pill--rest', '최근 대화엔 휴식 배지 없음');
  });

  /* =========================================================
   * ③ 손목 + 드롭 — 추천 드릴 · 쉬운 설명 · 요약 배지
   * ========================================================= */

  var PAST = [
    { date: '2026-12-18', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['스매시'], done: ['스매시'] },
    { date: '2026-12-20', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['스매시', '리시브'], done: ['스매시'] },
    { date: '2026-12-22', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['리시브'], done: ['리시브'] },
    { date: '2026-12-23', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['헤어핀'], done: ['헤어핀'] }
  ];
  var WRIST_DROP = { date: TODAY, cond: 5, intensity: null, minutes: null, pain: ['손목'], weakness: ['드롭'], done: [] };
  function analyzeWristDrop() {
    return AI.analyze({ draft: WRIST_DROP, records: PAST, level: 'C조', discipline: '복식', nick: '조환비' });
  }
  function logStateOf(an, draft) {
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1224_me', nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      rows: [], data: { records: PAST, idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 5, intensity: null, minutes: null,
        done: [], pain: [], weakness: [], note: '' }, draft || WRIST_DROP) },
      ui: { tab: 'log' }, analysis: an, stats: {}
    };
  }

  test('12-24 18시 ③ 손목 통증: 드롭 낙하 지점 목표·리시브 반응 훈련까지 빼고 부담 없는 드릴 3개로 채운다', function () {
    var an = analyzeWristDrop();
    var names = (an.drills.drills || []).map(function (d) { return d.name; });
    eq(names.length, 3, '드릴은 세 개');
    excludes(names.join(' | '), '드롭 낙하 지점 목표', '드롭 낙하 지점 목표 빠짐');
    excludes(names.join(' | '), '리시브 반응 훈련', '리시브 반응 훈련 빠짐');
    excludes(names.join(' | '), '스매시 임팩트 반복', '스매시 드릴 빠짐');
    names.forEach(function (n) {
      ok(AI.PAIN_SAFE_DRILLS.upper.some(function (d) { return d.name === n; }), '부담 없는 드릴: ' + n);
    });
    eq(an.drills.swapped.length, 3, '실제로 뺀 드릴 3개');
    includes(an.drills.note, '손목 통증이 있어', '왜 바뀌었는지');
    includes(an.drills.note, '부담이 큰 드릴 3개를 빼고', '안내 숫자와 실제 뺀 개수가 같다');
    ok(AI.PAIN_LOAD_WORDS['손목'].indexOf('드롭') >= 0 && AI.PAIN_LOAD_WORDS['손목'].indexOf('리시브') >= 0,
      '손목 부담 낱말에 드롭·리시브 포함');
  });

  test('12-24 18시 ③ 상단 요약 배지(진단 첫 3줄): 오늘 통증·손목·TFCC·드롭·클리어 위장이 선다', function () {
    var an = analyzeWristDrop();
    var top3 = an.insights.slice(0, 3).map(function (i) { return i.label; });
    ok(top3[0].indexOf('오늘 통증: 손목') === 0, '첫 줄 오늘 통증: ' + top3.join(' | '));
    ok(top3.indexOf('손목·TFCC 보호 · 척측 지지 & 전완 안정화') >= 0, '요약 배지에 손목·TFCC: ' + top3.join(' | '));
    ok(top3.indexOf('드롭 · 클리어 위장') >= 0, '요약 배지에 드롭·클리어 위장: ' + top3.join(' | '));
    excludes(top3.join(' | '), '백핸드 엘보 · 어깨 보호', '조연 카드 백핸드 엘보가 배지를 차지하지 않음');
    excludes(top3.join(' | '), '네트 헤어핀 · 그립 전환', '지난 약점 네트 헤어핀이 배지를 차지하지 않음');
    ok(an.insights.length <= 6, '진단 여섯 줄 이하');
    var html = BM.views.log.analysisCard(an, logStateOf(an));
    includes(html, 'class="ai-metrics"', '화면 상단 요약 배지');
    var seg = html.slice(html.indexOf('class="ai-metrics"'), html.indexOf('</div>', html.indexOf('class="ai-metrics"')) + 6);
    includes(seg, '손목·TFCC 보호', '화면 배지에 손목·TFCC');
    includes(seg, '드롭 · 클리어 위장', '화면 배지에 드롭·클리어 위장');
  });

  test('12-24 18시 ③ 처음이라면 · 쉬운 설명: 지난 약점 스매시 대신 오늘 고른 드롭을 보여 준다', function () {
    var an = analyzeWristDrop();
    var html = BM.views.log.analysisCard(an, logStateOf(an));
    var at = html.indexOf('data-fold="easy-guide"');
    ok(at >= 0, '쉬운 설명 접기');
    var end = html.indexOf('</details>', at);
    var seg = html.slice(at, end > at ? end : at + 3000);
    includes(seg, '처음이라면 · 쉬운 설명', '접기 이름');
    includes(seg, '<small>드롭</small>', '오늘 고른 드롭');
    includes(seg, '상대 코트 앞쪽에 짧게 떨어뜨리는 타구', '드롭 용어 설명');
    excludes(seg, '<small>스매시</small>', '지난 약점 스매시는 쉬운 설명이 아니다');
    eq(BM.beginner.easyGuideHtml(['풋워크', '서브']), '', '가이드 없는 기술은 여전히 비어 있음(v1.25 보존)');
  });

  test('12-24 18시 ③ 손목 약점 필터는 손목 통증이 아닌 날 드릴을 건드리지 않는다', function () {
    var an = AI.analyze({ draft: { date: TODAY, cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['드롭'], done: [] },
      records: [], level: 'C조', discipline: '복식' });
    var names = (an.drills.drills || []).map(function (d) { return d.name; });
    includes(names.join(' | '), '드롭 낙하 지점 목표', '통증 없는 드롭 날은 드롭 드릴 그대로');
    eq(an.drills.note, '', '드릴 안내 줄 없음');
  });

  /* =========================================================
   * ④ 코치 소개 모달 — 피드백 예시 별점 라벨
   * ========================================================= */

  test('12-24 18시 ④ 코치 소개 피드백 예시: 별점 옆 만족도 4 / 5 라벨 + 추천 점수가 아님 안내', function () {
    withSession(null);
    var st = coachStateOf(coachBaseRows());
    var c = COACH.coachesOf(st)[0];
    var html = COACH.coachViewHtml(c, st);
    includes(html, '코치가 매긴 만족도 <b>4</b> / 5', '별점 라벨');
    includes(html, 'aria-label="별 5개 만점에 4개"', '별점 읽어 주기');
    includes(html, 'data-fb-rate-hint', '별점 뜻 안내');
    includes(html, '별점은 코치가 피드백과 함께 남기는 만족도(5개 만점) 예시예요', '무엇의 점수인지');
    includes(html, '코치 추천 점수가 아니에요', '추천 점수가 아님');
    includes(html, 'class="stars stars--sm"', '별 표시는 그대로');
    includes(html, '피드백 예시', '접기 이름 그대로');
    withSession(null);
  });

  test('12-24 18시 ④ 로그인 상태 코치 소개에도 같은 별점 라벨이 붙는다', function () {
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '조환비', at: U.stamp() });
    var st = coachStateOf(coachBaseRows());
    var c = COACH.coachesOf(st)[0];
    var html = COACH.coachViewHtml(c, st);
    includes(html, '코치가 매긴 만족도 <b>4</b> / 5', '로그인 상태에도 라벨');
    includes(html, '코치 추천 점수가 아니에요', '안내 유지');
    withSession(null);
  });

  /* =========================================================
   * ⑤ 파일 · 스타일 (로컬 미리보기 산출물)
   * ========================================================= */

  test('12-24 18시 스타일: 피드백 별점 라벨 스타일이 styles.css 에 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.fb__rate {', '별점 라벨 묶음');
    includes(css, '.fb__rate-lab {', '라벨 글자');
    includes(css, '.fb__rate-hint {', '별점 뜻 안내');
    includes(css, '.pill--rest {', '휴식 중 배지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
