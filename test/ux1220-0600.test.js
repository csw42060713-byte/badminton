/* ============================================================
 * test/ux1220-0600.test.js — 2026-12-20 아침 동호인 사용성 점검 (로컬 미리보기)
 *
 *   ① 커뮤니티 › 게스트 모집 단체방
 *      · 빈 단체방 안내가 '게스트비 5천원수락한 게스트와 여기서 이야기해요.'처럼 붙지 않고
 *        모집 한 줄(note)과 안내 문장을 줄·간격으로 나눠 보여 줍니다.
 *      · 일시가 지난('종료') 모집 방은 헤더 아래 모집 현황 줄에 '종료' 배지를 띄우고,
 *        새 메시지 입력창 대신 종료 안내로 바꿉니다(대화 내역은 그대로 볼 수 있어요).
 *   ② 게스트 모집 › 참여자 명단(지난 모집)
 *      · '지난 모집이라 지금은 신청을 받지 않아요. 새 모집 글을 올리면 다시 모일 수 있어요.'
 *        안내 아래 [새 모집 글 쓰기] 버튼을 두어 시트를 닫고 게스트 모집 작성 폼으로 이어집니다.
 *   ③ 일지 & AI › 최근 기록과 주간·월간 상세 리포트
 *      · 메인 '최근 기록'은 최신 8건만 보이므로 전체 건수가 더 있으면
 *        '최신 8건 · 전체 N건'으로 적고, 리포트는 '이번 달 전체 기록 N회'처럼
 *        기간 전체 기록을 센 숫자임을 풀어 씁니다(목록에 안 보이는 건수 포함).
 *      · 주간 리포트의 방향 줄도 일부 일지만 운동 시간을 적었으면 '훈련 2번 · 5분이에요'처럼
 *        뭉치지 않고 몇 번 중 몇 번만 적었는지 나눠 말합니다.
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

  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var ME = BM.seed.ME;
  var ME_OBJ = {
    key: ME, nick: '조환비', level: 'C조', discipline: '복식', bio: '',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateOf(rows) {
    rows = rows || [];
    return {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME_OBJ)), rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: {
        log: {
          date: '2026-12-20', cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: '', partner: '', video: '', videoNote: ''
        }
      },
      ui: {
        tab: 'community', matchFilter: { level: '전체', region: '전체', discipline: '전체' },
        chatRoom: null, chatOther: '', chatDraft: '', chatOpen: true, coachTab: 'feedback', coachPlayer: null,
        composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '' }, replyTo: null,
        routineWeek: 0
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}, realtime: 'off',
      routine: {}, routinePref: null, proPref: null
    };
  }

  /* ---------- 게스트 모집 글 ---------- */
  function meetPost(opts) {
    opts = opts || {};
    var meet = {
      when: opts.when || '12/31(목) 19:00~21:00',
      place: opts.place || '나래울 배드민턴장',
      cap: opts.cap || '4',
      level: opts.level || 'C조',
      fee: opts.fee === undefined ? '5천원' : opts.fee
    };
    return D.toRow({
      id: opts.id || 'meet-1220', type: '소셜', createdAt: opts.createdAt || '2026-12-01 09:00:00',
      date: opts.date || '2026-12-01', nick: opts.nick || '조환비', text: opts.text || '게스트 모집합니다',
      userKey: opts.userKey || ME, plan: { topic: '게스트 모집', meet: meet }
    });
  }

  /* =========================================================
   * ① 게스트 모집 단체방 — 안내 문구 분리 · 종료 상태
   * ========================================================= */

  test('12-20 ① 빈 단체방 안내: 모집 한 줄과 문장을 나눠 붙지 않게 보여 준다', function () {
    var st = stateOf([meetPost({ id: 'meet-open', when: '12/31(목) 19:00~21:00', fee: '5천원' })]);
    st.ui.chatRoom = 'meet-open';
    var html = BM.views.chat.roomHtml(st);
    includes(html, 'class="dm__start-note"', '모집 한 줄은 따로');
    includes(html, '게스트비 5천원', '게스트비 안내');
    includes(html, '<p class="dm__start-s">수락한 게스트와 여기서 이야기해요.</p>', '안내 문장은 별도 줄');
    ok(html.indexOf('게스트비 5천원수락한') < 0, '두 문구가 붙어 나오지 않는다');
    includes(html, 'data-dm-form', '진행 중 모집은 입력창 그대로');
    excludes(html, 'data-dm-ended', '종료 안내 없음');
    excludes(html, 'data-ended="1"', '종료 배지 없음');
  });

  test('12-20 ① 종료된 모집 단체방: 종료 배지 + 입력창 대신 종료 안내', function () {
    var st = stateOf([meetPost({ id: 'meet-ended', when: '12/10(목) 19:00~21:00', fee: '5천원' })]);
    st.ui.chatRoom = 'meet-ended';
    var html = BM.views.chat.roomHtml(st);
    includes(html, 'data-ended="1"', '모집 현황 줄에 종료 표시');
    includes(html, 'dm__meetbar-b--ended', '종료 배지');
    includes(html, '>' + D.MEET.endedLabel + '</b>', '카드와 같은 말(종료)');
    includes(html, 'data-dm-ended="1"', '종료 안내 자리');
    includes(plain(html), '종료된 모집이에요 · 새 메시지는 남길 수 없어요', '왜 입력할 수 없는지');
    excludes(html, 'data-dm-form', '입력창은 없다');
    excludes(html, 'data-dm-input', '메시지 입력칸도 없다');
    includes(html, '<p class="dm__start-s">일시가 지난 모집이에요 · 대화는 그대로 볼 수 있어요.</p>', '빈 방 안내도 종료에 맞게');
    includes(html, '게스트비 5천원', '모집 한 줄은 그대로 보인다');
  });

  test('12-20 ① 보존: 종료 안내는 새 구조를 만들지 않고 기존 모집 상태만 읽는다', function () {
    eq(Object.keys(D.normalizeMeet({ fee: '5천원', closed: true })).sort().join(','), 'cap,closed,fee,level,place,when',
      '모집 정보 칸 그대로');
    if (!hasNode) return;
    var chat = readRoot('js/views/chat.js');
    includes(chat, 'var ended = !!(st && st.ended);', '기존 meetStatus.ended 를 그대로 사용');
    includes(chat, '!!me && inRoom && !ended', '종료된 방은 입력 잠금');
  });

  /* =========================================================
   * ② 지난 모집 명단 → [새 모집 글 쓰기]
   * ========================================================= */

  test('12-20 ② 지난 모집 명단 안내 아래에 [새 모집 글 쓰기] 버튼이 있다', function () {
    var st = stateOf([meetPost({ id: 'meet-ended', when: '12/10(목) 19:00~21:00' })]);
    var sheet = BM.views.community._membersBody(st, 'meet-ended');
    includes(sheet, '지난 모집이라 지금은 신청을 받지 않아요. 새 모집 글을 올리면 다시 모일 수 있어요.', '지난 모집 안내');
    includes(sheet, 'data-meet-new="1"', '새 모집 글 쓰기 버튼');
    includes(sheet, '새 모집 글 쓰기', '버튼 글자');
    ok(sheet.indexOf('data-meet-new="1"') > sheet.indexOf('지난 모집이라 지금은 신청을 받지 않아요'),
      '안내 아래에 바로 선다');
    includes(sheet, 'data-meet-ended="1"', '기존 종료 안내는 그대로');
  });

  test('12-20 ② 진행 중 모집 명단에는 [새 모집 글 쓰기] 버튼이 없다', function () {
    var st = stateOf([meetPost({ id: 'meet-open', when: '12/31(목) 19:00~21:00' })]);
    var sheet = BM.views.community._membersBody(st, 'meet-open');
    excludes(sheet, 'data-meet-new="1"', '지난 모집에만');
    includes(sheet, 'data-meet-close="1"', '진행 중 모집 마감 버튼은 그대로');
  });

  test('12-20 ② 버튼을 누르면 시트를 닫고 게스트 모집 작성 폼으로 이어 준다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, "ev.target.closest('[data-meet-new]')", '클릭 연결');
    includes(src, 'UI.closeSheet();', '시트를 닫고');
    includes(src, 'ctx.actions.closeChats();', '채팅 서랍에서 열었으면 서랍도 닫고');
    includes(src, 'ctx.actions.setComposerTopic(D.MEET.topic);', '게스트 모집 분류로');
    includes(src, "ctx.actions.setTab('community');", '커뮤니티 탭으로');
    includes(src, '[data-view="community"] .card--composer', '작성 카드로 스크롤');
  });

  /* =========================================================
   * ③ 최근 기록 8건 vs 월간 전체 기록 · 주간 시간 미입력 안내
   * ========================================================= */

  /* 12월 13건 — 최근 7일(12/14~12/20)에는 2건(12/18 시간 없음 · 12/20 5분만) */
  var REC_DATES = ['2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-08',
    '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-18', '2026-12-20'];
  function recordRows() {
    return REC_DATES.map(function (date, i) {
      var isRecent = (date === '2026-12-18' || date === '2026-12-20');
      return D.toRow({
        id: 'rec-' + (i + 1), type: '기록', createdAt: date + ' 20:00:00', date: date,
        userKey: ME, nick: '조환비', cond: 7, intensity: 6,
        minutes: date === '2026-12-20' ? 5 : null,
        done: ['스트록'], games: [], pain: [],
        weakness: isRecent ? ['풋워크'] : [], note: ''
      });
    });
  }

  test('12-20 ③ 메인 최근 기록: 최신 8건만 보일 때 전체 건수를 함께 적는다', function () {
    var st = stateOf(recordRows());
    eq(st.data.records.length, 13, '레코드 13건');
    var html = BM.views.log.render(st);
    includes(html, '최신 8건 · 전체 13건', '보이는 8건과 전체 13건');
    eq((html.match(/data-record="/g) || []).length, 8, '목록에는 최신 8건만');
  });

  test('12-20 ③ 8건 이하일 때는 예전처럼 N건만 적는다', function () {
    var st = stateOf(recordRows().slice(0, 5));
    var html = BM.views.log.render(st);
    includes(html, '<h2>최근 기록</h2><span class="muted">5건</span>', '건수 표기 그대로');
    excludes(html, '최신 5건 · 전체 5건', '불필요한 전체 표기 없음');
  });

  test('12-20 ③ 월간 리포트: 이번 달 전체 기록 13회 · 목록에 안 보이는 5건 포함', function () {
    var st = stateOf(recordRows());
    var r = BM.report.build(st.data.records, { mode: 'month', now: '2026-12-20', role: 'club', level: 'C조' });
    eq(r.current.sessions, 13, '이번 달 전체 13회');
    eq(r.hiddenInPeriod, 5, '최신 8건에 안 보이는 5건');
    var html = BM.report.bodyHtml(r);
    includes(html, '이번 달 전체 기록 <b>13회</b>를 세었어요', '이번 달 전체 기록이라는 설명');
    includes(html, '목록에 안 보이는 <b>5건</b>도 함께 들어가요', '숨은 기록도 포함된다는 안내');
    includes(html, 'data-rpt-scope="month"', '월간 범위 안내 자리');
    includes(html, '>이번 달 전체 기록</span>', '첫 칸 이름도 기간 전체 기록');
  });

  test('12-20 ③ 주간 리포트: 시간을 일부만 적었으면 나눠 말한다', function () {
    var st = stateOf(recordRows());
    var r = BM.report.build(st.data.records, { mode: 'week', now: '2026-12-20', role: 'club', level: 'C조' });
    eq(r.current.sessions, 2, '이번 주 2번');
    eq(r.current.minuteSessions, 1, '시간을 적은 일지 1번');
    eq(r.current.minutes, 5, '적은 시간 5분');
    var html = BM.report.bodyHtml(r);
    includes(html, 'data-rpt-mnote="some"', '일부만 적었다는 한 줄');
    includes(html, '<b>1번</b>만 운동 시간을 적었어요(5분) · 나머지 1번은 시간 없이 센 거예요', '몇 번 적었는지 자세히');
    var all = r.direction.join(' ');
    excludes(all, '훈련은 2번 · 5분이에요', '뭉쳐서 말하지 않는다');
    includes(all, '그중 1번만 운동 시간을 적었어요(5분)', '방향 줄도 나눠 말한다');
    includes(html, '최근 7일 전체 기록 <b>2회</b>를 세었어요', '주간에도 범위 안내');
    includes(html, 'data-rpt-scope="week"', '주간 범위 안내 자리');
  });

  test('12-20 ③ 보존: 리포트 첫 칸·주간 모두 같은 기록 기준으로 센다', function () {
    var st = stateOf(recordRows());
    var w = BM.report.build(st.data.records, { mode: 'week', now: '2026-12-20', role: 'club', level: 'C조' });
    eq(w.hiddenInPeriod, 0, '주간 2건은 최신 8건 안에 있다');
    var html = BM.report.bodyHtml(w);
    includes(html, '최근 7일 전체 기록 <b>2회</b>를 세었어요', '주간 전체 기록');
    includes(html, '빠짐없이 들어가요', '보이는 기록 그대로');
    var text = BM.report.textOf(w);
    includes(text, '훈련 2번', '복사 글 훈련 횟수 그대로');
    includes(text, '운동 시간 5분', '복사 글 시간 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
