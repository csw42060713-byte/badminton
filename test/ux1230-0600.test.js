/* ============================================================
 * test/ux1230-0600.test.js — 2026-12-30 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 초보자 4주 루틴 — '다음 연습' 줄을 눌러 그 주차 탭·항목으로 이동
 *      · 2주차를 보고 있어도 하단 '다음 연습 · 1주차 준비 자세 만들기'가 버튼으로 눌립니다.
 *      · 다른 주차면 setRoutineWeek 로 그 주차 탭으로 먼저 옮기고, 해당 항목으로 부드럽게 스크롤 + 잠시 강조.
 *      · 지금 보고 있는 주차와 같으면 탭 전환 없이 스크롤만 합니다.
 *   ② 홈 요약 승률 라벨 '누적 승률 · N건' · 월간 리포트 운동 시간 비교에 지난달 기록 횟수·합계 병기
 *      · 홈 승률은 기간 표기 없이 70%만 보여 월간 리포트의 '이번 달 전체 승률'과 헷갈렸습니다.
 *      · 월간 리포트에서 '운동 시간 -670분' 옆에 지난달 기록 횟수·합계를 함께 적어 왜 차이가 나는지 보이게.
 *   ③ 코치 소개 모달 — 밖 카드와 같은 지도 칩(지역·클럽) · 체험 모드의 지난 대화 [1:1 채팅] 일치
 *      · 모달 안에서도 등록 체육관 이름이 지도 칩으로 눌립니다.
 *      · 체험 모드에서도 지난 대화가 있으면 [1:1 채팅] 버튼과 분리 안내가 밖 카드와 같습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain, COACH = BM.views.coach, LOG = BM.views.log, REPORT = BM.report;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var TODAY = U.ymd();
  var ME = 'demo_me';
  var COACH_KEY = 'u_coach_1230';

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  /* =========================================================
   * ① 초보자 4주 루틴 — '다음 연습' 버튼으로 이동
   * ========================================================= */

  function logState(patch) {
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    var me = {
      key: BM.seed.ME, nick: '나래', level: '초심', discipline: '복식',
      bio: '소개', region: '경기', club: '나래울', theme: { theme: 'th_def', avatar: '🦋' }
    };
    var st = {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, me.key),
      drafts: {
        log: {
          date: TODAY, cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: '', partner: '', video: '', videoNote: ''
        }
      },
      ui: { tab: 'log', routineWeek: 0, lastSavedLog: null },
      analysis: null, queue: [], locks: {}, routine: {}, routinePref: true,
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) Object.keys(patch).forEach(function (k) {
      if (k === 'ui') { st.ui = Object.assign({}, st.ui, patch.ui); return; }
      st[k] = patch[k];
    });
    return st;
  }

  test('12-30 ① 루틴: 2주차를 보고 있어도 "다음 연습 · 1주차 준비 자세 만들기"가 누를 수 있는 버튼으로 보인다', function () {
    var st = logState({ routine: { w1_grip: true }, ui: { tab: 'log', routineWeek: 2 } });
    var html = LOG.render(st);
    includes(html, '<button type="button" class="rtn__next rtn__next--go" data-act="rtn-goto-next"', '누를 수 있는 다음 연습 버튼');
    includes(html, 'data-rtn-next-week="1"', '1주차로 이동');
    includes(html, 'data-rtn-next-item="w1_ready"', '준비 자세 만들기 항목');
    includes(html, '다음 연습 · 1주차 준비 자세 만들기', '문구 그대로');
    includes(html, 'aria-label="다음 연습 1주차 준비 자세 만들기로 이동"', '읽어 주는 이름');
    excludes(html, '<p class="rtn__next">', '예전 일반 텍스트 줄 없음');
  });

  test('12-30 ① 루틴: 지금 보고 있는 주차의 다음 항목이면 그 주차 번호가 그대로 적힌다', function () {
    var st = logState({ routine: {}, ui: { tab: 'log', routineWeek: 2 } });
    var html = LOG.render(st);
    includes(html, 'data-rtn-next-week="1"', '다음 항목은 1주차 첫 항목');
    includes(html, 'data-rtn-next-item="w1_grip"', '라켓 그립 익히기');
    var st2 = logState({ routine: { w1_grip: true, w1_ready: true, w1_warmup: true }, ui: { tab: 'log', routineWeek: 2 } });
    includes(LOG.render(st2), 'data-rtn-next-week="2"', '1주차를 끝내면 2주차 헤어핀');
    includes(LOG.render(st2), 'data-rtn-next-item="w2_hairpin"', '서서 하는 헤어핀');
  });

  test('12-30 ① 루틴: 4주를 다 마치면 다음 연습 버튼이 없다', function () {
    var all = {};
    BM.routine.ids().forEach(function (id) { all[id] = true; });
    var html = LOG.render(logState({ routine: all, ui: { tab: 'log', routineWeek: 4 } }));
    excludes(html, 'rtn-goto-next', '다음 연습 버튼 없음');
    includes(html, '13개 모두 완료했어요', '완주 문구 그대로');
  });

  test('12-30 ① 루틴: 다음 항목으로 부드럽게 스크롤하고 잠시 강조·포커스한다', function () {
    var calls = { scroll: 0, focus: 0, cls: [] };
    var li = {
      classList: {
        remove: function (c) { calls.cls.push('-' + c); },
        add: function (c) { calls.cls.push('+' + c); }
      },
      scrollIntoView: function (opt) { calls.scroll++; calls.scrollOpt = opt; }
    };
    var cb = {
      closest: function (sel) { return sel === '.rtn__item' ? li : null; },
      scrollIntoView: function () { calls.cbScroll = (calls.cbScroll || 0) + 1; },
      focus: function (opt) { calls.focus++; calls.focusOpt = opt; }
    };
    var asked = null;
    var rootStub = { querySelector: function (sel) { asked = sel; return sel.indexOf('w1_ready') >= 0 ? cb : null; } };
    eq(LOG.focusRoutineItem(rootStub, 'w1_ready'), true, '항목을 찾으면 true');
    includes(asked, '[data-rtn-item="w1_ready"]', '체크박스 선택자');
    eq(calls.scroll, 1, '항목으로 스크롤');
    eq(calls.scrollOpt.behavior, 'smooth', '부드럽게');
    eq(calls.scrollOpt.block, 'center', '가운데로');
    ok(calls.cls.indexOf('+is-target') >= 0, '잠시 강조 클래스');
    eq(calls.focus, 1, '체크박스에 포커스');
    eq(calls.focusOpt.preventScroll, true, '포커스가 스크롤을 덮지 않게');
    eq(LOG.focusRoutineItem(rootStub, ''), false, 'id 없으면 false');
    eq(LOG.focusRoutineItem({ querySelector: function () { return null; } }, 'w1_grip'), false, '없는 항목이면 false');
  });

  test('12-30 ① 루틴: 클릭 배선 — 다른 주차면 그 주차로 옮긴 뒤 항목으로 스크롤, 같으면 스크롤만', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, "var rtnNext = ev.target.closest('[data-act=\"rtn-goto-next\"]');", '클릭 위임');
    includes(src, 'if (nextWeek && nextWeek !== shownWeek) {', '다른 주차일 때만 전환');
    includes(src, 'ctx.actions.setRoutineWeek(nextWeek);', '그 주차 탭으로 전환');
    includes(src, 'focusRoutineItem(root, nextItemId);', '전환 뒤 스크롤·강조');
    var css = readRoot('styles.css');
    includes(css, 'button.rtn__next {', '누를 수 있는 줄 모양');
    includes(css, 'min-height: 44px;', '손가락 크기(44px)');
    includes(css, '.rtn__item.is-target {', '건너온 항목 강조');
  });

  /* =========================================================
   * ② 홈 요약 승률 라벨 · 월간 리포트 운동 시간 비교 기준
   * ========================================================= */

  function heroState(stats) {
    var st = logState();
    st.data = Object.assign({}, st.data, { stats: stats });
    return st;
  }

  test('12-30 ② 홈 요약: 승률 라벨이 누적 기준과 승패 기록 건수를 밝힌다', function () {
    var html = LOG.heroBlock(heroState({
      streak: 2, sessions14: 9, winRate: 70, wins: 7, losses: 3, minutesMonth: 95, avgCond: 6
    }));
    includes(html, '<span>누적 승률 · 10건</span>', '누적 승률 + 기록 10건');
    includes(html, '70%', '승률 값은 그대로');
    includes(html, 'title="지금까지 승패가 남은 기록 10건 기준"', '계산 기준 설명');
    excludes(html, '<span>승률</span>', '기간 없는 예전 라벨 없음');
  });

  test('12-30 ② 홈 요약: 승패 기록 수가 없으면 라벨만, 승률이 같아도 기록 수가 바뀌면 서명도 바뀐다', function () {
    var plain = LOG.heroBlock(heroState({ sessions14: 0, winRate: 70 }));
    includes(plain, '<span>누적 승률</span>', '건수 없이 누적 승률');
    excludes(plain, '누적 승률 ·', '건수 없으면 점 없음');
    excludes(plain, 'title="지금까지', '건수 없으면 기준 설명 없음');
    var a = heroState({ sessions14: 2, winRate: 70, wins: 7, losses: 3, minutesMonth: 0, avgCond: 6 });
    var b = heroState({ sessions14: 2, winRate: 70, wins: 14, losses: 6, minutesMonth: 0, avgCond: 6 });
    ok(LOG.heroSig(a) !== LOG.heroSig(b), '같은 70%라도 기록 수가 다르면 다시 그림');
    eq(LOG.heroWinBasis({ wins: 7, losses: 3 }), 10, '기록 수 = 승 + 패');
    eq(LOG.heroWinBasis({}), 0, '없으면 0');
  });

  function rec(id, date, minutes, games) {
    return {
      id: 'r1230_' + id, type: '기록', date: date, minutes: minutes, cond: 7, intensity: 6,
      done: [], games: games || [], score: null, result: '', weakness: [], pain: [], note: ''
    };
  }

  test('12-30 ② 월간 리포트: 운동 시간 비교에 지난달 기록 횟수·합계를 함께 적는다', function () {
    var recs = [];
    for (var i = 0; i < 13; i++) {
      var m = i === 0 ? 50 : i === 1 ? 50 : null;
      var games = i === 0 ? [{ a: 21, b: 15 }, { a: 21, b: 19 }, { a: 18, b: 21 }] : [];
      recs.push(rec('c' + i, '2026-12-' + String(i + 1).padStart(2, '0'), m, games));
    }
    for (var j = 0; j < 12; j++) {
      recs.push(rec('p' + j, '2026-11-' + String(j + 1).padStart(2, '0'), j < 10 ? 77 : null, []));
    }
    var r = REPORT.build(recs, { mode: 'month', now: '2026-12-30', role: 'club', level: 'C조' });
    eq(r.current.sessions, 13, '이번 달 13회');
    eq(r.current.minuteSessions, 2, '시간 기록 2번');
    eq(r.current.minutes, 100, '이번 달 100분');
    eq(r.current.games, 3, '경기 3경기');
    eq(r.current.rate, 67, '전체 승률 67%');
    eq(r.prev.sessions, 12, '지난달 동기 12회');
    eq(r.prev.minuteSessions, 10, '지난달 기록 10번');
    eq(r.prev.minutes, 770, '지난달 770분');
    eq(r.minutesDiff, -670, '차이 -670분');
    var html = REPORT.bodyHtml(r);
    includes(html, '-670분', '기존 차이 배지 그대로');
    includes(html, 'data-rpt-mprev="1"', '지난 기간 기준 줄');
    includes(html, '지난달 동기에는 12번 중 <b>10번</b> 기록 · <b>770분</b>이었어요.', '지난달 기록 횟수·합계');
    includes(html, '<b>2번</b>만 운동 시간을 적었어요(100분)', '이번 달 일부 기록 안내 유지');
    excludes(html, 'undefined', 'undefined 없음');
  });

  test('12-30 ② 월간 리포트: 이번 달을 모두 기록했어도 지난달 기준이 다르면 한 줄로 알려 준다', function () {
    var recs = [
      rec('a', '2026-12-02', 60), rec('b', '2026-12-05', 60), rec('c', '2026-12-09', 60),
      rec('p1', '2026-11-03', 150), rec('p2', '2026-11-10', 150)
    ];
    var r = REPORT.build(recs, { mode: 'month', now: '2026-12-30', role: 'club', level: 'C조' });
    var html = REPORT.bodyHtml(r);
    includes(html, 'data-rpt-mnote="all"', '모두 기록했을 때 비교 안내');
    includes(html, '이번 달은 <b>3번</b> 모두 기록 · <b>180분</b>이에요.', '이번 달 기준');
    includes(html, '지난달 동기에는 <b>2번</b> 기록 · <b>300분</b>이었어요.', '지난달 기준');
  });

  test('12-30 ② 리포트: 지난 기간에 시간을 적은 일지가 없으면 그렇다고 적는다', function () {
    var recs = [
      rec('a', '2026-12-02', 10), rec('b', '2026-12-05', null),
      rec('p1', '2026-11-03', null), rec('p2', '2026-11-10', null)
    ];
    var r = REPORT.build(recs, { mode: 'month', now: '2026-12-30', role: 'club', level: 'C조' });
    var html = REPORT.bodyHtml(r);
    includes(html, '지난달 동기에는 운동 시간을 적은 일지가 없었어요(훈련 <b>2번</b>).', '지난 기간 미입력 안내');
    includes(html, '<b>1번</b>만 운동 시간을 적었어요(10분)', '이번 달 일부 기록 안내');
  });

  test('12-30 ② 리포트: 지난 기간에 일지가 아예 없으면 지난 기간 문장을 붙이지 않는다', function () {
    var recs = [rec('a', '2026-12-02', 60), rec('b', '2026-12-05', null)];
    var r = REPORT.build(recs, { mode: 'month', now: '2026-12-30', role: 'club', level: 'C조' });
    var html = REPORT.bodyHtml(r);
    excludes(html, 'data-rpt-mprev', '지난 기간 없음');
    includes(html, '<b>1번</b>만 운동 시간을 적었어요(60분)', '이번 달 안내는 그대로');
  });

  /* =========================================================
   * ③ 코치 소개 모달 — 지도 칩 · 지난 대화 [1:1 채팅]
   * ========================================================= */

  function coachRow() {
    return D.toRow({
      id: 'mentor-1230', type: '멘토신청', createdAt: U.stamp(), date: TODAY,
      nick: '네트앞여우', userKey: COACH_KEY, target: D.ADMIN_TARGET, status: '승인',
      payload: {
        type: '동호인 멘토', affiliation: '나래울 배드민턴장', experience: '7년 · B조 리그 3회',
        awards: '시 대회 3위', intro: '스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
        proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(), level: 'B조', discipline: '복식',
        region: '경기', club: '나래울'
      }
    });
  }
  function coachBaseRows() {
    return [
      D.toRow({
        id: 'pf_me_1230', type: '프로필', createdAt: TODAY + ' 08:00:00', date: TODAY, userKey: ME,
        nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' }
      }),
      D.toRow({
        id: 'pf_coach_1230', type: '프로필', createdAt: TODAY + ' 08:01:00', date: TODAY, userKey: COACH_KEY,
        nick: '네트앞여우', level: 'B조', discipline: '복식', theme: { avatar: '🦉' }
      }),
      coachRow()
    ];
  }
  function coachChatRow() {
    var room = D.coachRoomId(ME, COACH_KEY);
    return D.toRow({
      id: 'msg_coach_1230', type: '매칭채팅', createdAt: '2026-12-09 20:10:00', nick: '조환비',
      userKey: ME, target: COACH_KEY, team: room,
      text: '코치님, 12/9 일지(60분 · 컨디션 5~6점) 보고 한 줄 피드백 부탁드려요.'
    });
  }
  function coachStateOf(rows, patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' },
      rows: rows, data: BM.store.derive(rows, ME),
      drafts: {
        log: {
          date: TODAY, cond: null, intensity: null, minutes: null, done: [], gameMode: 21,
          games: [{ a: '', b: '' }], score: null, result: '', pain: [], weakness: [], note: ''
        }
      },
      ui: { tab: 'coach', chatRoom: null, coachTab: 'feedback', coachPlayer: null },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  test('12-30 ③ 코치 소개 모달: 지역·클럽 줄이 밖 카드처럼 지도 칩으로 열린다', function () {
    withSession(null);
    var st = coachStateOf(coachBaseRows());
    var c = COACH.coachesOf(st)[0];
    var card = COACH.render(st);
    var view = COACH.coachViewHtml(c, st);
    includes(card, 'data-gym-open="naraeul"', '밖 카드 지도 칩');
    includes(view, 'data-gym-open="naraeul"', '모달도 지도 칩');
    includes(view, 'class="gymlink"', '지도 칩 모양');
    includes(view, 'aria-label="나래울 배드민턴장 경기 화성 동탄 · 체육관 지도 열기"', '모달 칩 읽어 주는 이름');
    includes(view, '<p class="coachcard__meta">B조 · 복식 · 경기 <button', '지역 글자 옆 지도 칩');
    excludes(view, '<p class="coachcard__meta">B조 · 복식 · 경기 나래울</p>', '예전 일반 텍스트 아님');
    withSession(null);
  });

  test('12-30 ③ 코치 소개 모달(체험): 지난 대화가 있으면 [1:1 채팅] 버튼과 분리 안내가 밖 카드와 같다', function () {
    withSession(null);
    var rows = coachBaseRows().concat([coachChatRow()]);
    var st = coachStateOf(rows);
    var c = COACH.coachesOf(st)[0];
    var view = COACH.coachViewHtml(c, st);
    var card = COACH.render(st);
    includes(view, 'data-coach-chat="' + COACH_KEY + '"', '모달 1:1 채팅 버튼');
    includes(view, 'data-coach-demo-already', '이미 보낸 대화 안내');
    includes(view, '이미 보낸 대화는 그대로 볼 수 있어요 · 새 메시지·피드백 요청은 로그인하면 열려요', '분리 안내 문구');
    includes(view, 'data-coach-gologin', '로그인하기는 그대로');
    excludes(view, '보내기와 1:1 채팅은 로그인하면 열려요', '모순되는 예전 안내 없음');
    excludes(view, '로그인 필요', '이미 대화가 있으면 로그인 필요 이름표 없음');
    includes(view, 'data-gym-open="naraeul"', '지도 칩도 그대로');
    /* 밖 카드와 같은 기준·같은 동작 */
    includes(card, 'data-coach-chat="' + COACH_KEY + '"', '카드의 1:1 채팅');
    includes(card, 'data-coach-demo-already', '카드의 안내');
    ok(view.indexOf('체험 모드예요') >= 0 && view.indexOf('체험 모드예요') < view.indexOf('data-coach-gologin'), '체험 안내와 로그인 버튼의 순서');
    withSession(null);
  });

  test('12-30 ③ 코치 소개 모달(체험): 지난 대화가 없으면 예전처럼 잠금 안내만', function () {
    withSession(null);
    var st = coachStateOf(coachBaseRows());
    var c = COACH.coachesOf(st)[0];
    var view = COACH.coachViewHtml(c, st);
    excludes(view, 'data-coach-chat', '1:1 채팅 버튼 없음');
    includes(view, '보내기와 1:1 채팅은 로그인하면 열려요', '잠금 안내 그대로');
    includes(view, '로그인 필요', '로그인 필요 이름표');
    includes(view, 'data-gym-open="naraeul"', '지도 칩은 그대로');
    withSession(null);
  });

  test('12-30 ③ 코치 소개 시트: [1:1 채팅] 클릭은 시트를 닫고 openCoachChat 으로 연다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/coach.js');
    includes(src, "var chatBtn = ev.target.closest('[data-coach-chat]');", '시트 안 채팅 클릭 처리');
    includes(src, "ctx.actions.openCoachChat(chatBtn.getAttribute('data-coach-chat'), '');", '같은 동작으로 대화 열기');
    includes(src, 'UI.closeSheet();', '시트 닫기');
    includes(src, 'coachMetaHtml(c)', '카드·시트 공통 메타');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
