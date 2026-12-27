/* ============================================================
 * test/ux1227-1200.test.js — 2026-12-27 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 커뮤니티 내 글 좋아요 안내 반복 정리
 *      · 내 글 하단에 카드마다 반복되던 '내 글엔 좋아요를 누를 수 없어요' 긴 문장은
 *        화면에서 걷어내고 좋아요 수 옆의 작은 '내 글' 꼬리표만 둡니다.
 *      · 좋아요를 누를 수 없다는 안내는 접근성 이름(aria-label · title)에 그대로 남습니다.
 *      · 내 체육관 후기의 하트 안내는 '좋아요 받으면 하트 +1 · 오늘 N/3'으로 줄이고
 *        큰 문장은 title · aria-label 에 둡니다(하트 아이콘과 겹치던 '❤️' 글자도 제거).
 *      · 남의 글 좋아요 버튼과 '누르면 이 후기 주인에게 하트 +1' 안내는 그대로입니다.
 *
 *   ② 종료된 게스트 모집 카드 구분 강화
 *      · 지난 모집 카드는 점선 테두리 · 무채색 배경 · 차분한 제목으로 낮추고
 *        '종료' 배지를 뚜렷하게, [단체방 열기]는 보조(ghost · 점선) 단추로 바꿉니다.
 *      · [명단 보기]도 보조 테두리 단추 모양으로 낮춥니다.
 *      · 진행 중 모집은 기존 강조(primary) 그대로이고, 명단 보기 · 단체방 열기 기능은 유지.
 *
 *   ③ 초보자 4주 루틴 시간 문구 통일 & [체크 지우기] 위치/보호 정리
 *      · 상단 부제·시작 카드는 '하루 15~25분'으로 통일하고, 각 주차 pace(15·24·21·22분)와
 *        항목 소요 시간 합이 서로 맞습니다.
 *      · [체크 지우기]는 체크한 항목이 있을 때만 '체크 관리' 접힌 영역 안에 두고
 *        확인창 + [되돌리기] 토스트는 그대로 남깁니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var C = BM.views.community, LOG = BM.views.log, R = BM.routine;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) {
    return String(text || '').split(needle).length - 1;
  }
  function visibleText(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function cssBlock(css, sel) {
    var i = css.indexOf(sel + ' {');
    if (i < 0) i = css.indexOf(sel + '{');
    if (i < 0) return '';
    return css.slice(i, css.indexOf('}', i) + 1);
  }

  var ME_KEY = BM.seed.ME;

  /* ---------- 커뮤니티 화면 상태 ---------- */
  function reviewPost(id, author, nick, when) {
    return {
      type: '소셜', id: id, userKey: author, nick: nick || '콕집사', date: when || '2026-12-21',
      createdAt: (when || '2026-12-21') + ' 21:05:00', text: '🏟️ 나래울 배드민턴장\n바닥 좋아요\n조명도 밝아요',
      plan: { topic: '체육관 후기', gym: { name: '나래울 배드민턴장', floor: '좋아요', light: '좋아요', parking: '', shower: '' } }
    };
  }
  function plainPost(id, author, nick, when, text) {
    return {
      type: '소셜', id: id, userKey: author, nick: nick || '콕집사', date: when || '2026-12-21',
      createdAt: (when || '2026-12-21') + ' 09:00:00', text: text || '주말 모임 후기예요'
    };
  }
  function whenStr(offsetDays, hh) {
    var d = new Date(Date.now() + offsetDays * 86400000);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + wd + ') ' + (hh || '19:00') + '~21:00';
  }
  function meetRow(id, author, nick, when, extra) {
    var meet = Object.assign({ when: when, place: '올림픽체육관', cap: '6' }, extra || {});
    return {
      type: '소셜', id: id, userKey: author, nick: nick || '콕집사', date: '2026-12-08',
      createdAt: '2026-12-08 10:00:00', text: '이번 주 게스트 모집합니다!', topic: '게스트 모집',
      plan: { topic: '게스트 모집', meet: meet }
    };
  }
  function communityState(rows) {
    var me = { key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식', bio: '', region: '경기',
      club: '나래울', theme: { theme: 'th_night', avatar: '🦋' } };
    var all = rows.map(function (r) { return D.toRow(r); });
    return {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(me)), rows: all,
      data: BM.store.derive(all, ME_KEY),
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

  /* =========================================================
   * ① 커뮤니티 — 내 글 좋아요 안내 반복 정리
   * ========================================================= */

  test('12-27 ① 내 글: 반복되던 긴 안내 문장은 화면에서 사라지고 작은 "내 글" 꼬리표만 남는다', function () {
    var rows = [
      plainPost('own-plain', ME_KEY, '나래', '2026-12-04', '12/4 일지 공유 · 오늘 스매시 감이 좋았어요')
    ];
    var html = C.render(communityState(rows));
    var art = articleOf(html, 'own-plain');
    ok(art, '내 일반 글 카드');
    var vis = visibleText(art);
    excludes(vis, '내 글엔 좋아요를 누를 수 없어요', '화면에 긴 안내 문장이 반복되지 않는다');
    includes(art, '<span class="post__minehint" aria-hidden="true">내 글</span>', "'내 글' 작은 꼬리표");
    includes(art, 'data-like-mine="1"', '좋아요 자리 표시 유지');
    includes(art, 'data-like-count', '좋아요 수 자리 유지');
    excludes(art, 'data-like="own-plain"', '내 글에 타인용 좋아요 버튼 없음');
  });

  test('12-27 ① 내 글: 누를 수 없다는 안내는 aria-label · title 에 그대로 남는다', function () {
    var rows = [plainPost('own-plain', ME_KEY, '나래', '2026-12-04', '12/4 일지 공유')];
    var art = articleOf(C.render(communityState(rows)), 'own-plain');
    includes(art, 'aria-label="좋아요 0개 · 내 글엔 좋아요를 누를 수 없어요"', 'aria-label 안내');
    includes(art, 'title="내 글엔 좋아요를 누를 수 없어요"', 'title 안내');
    includes(art, 'role="img"', '버튼이 아닌 표시');
    includes(art, '<span class="react react--mine"', 'span 유지');
    excludes(art, '<button class="react react--mine', '버튼 아님');
  });

  test('12-27 ① 내 체육관 후기: 하트 안내는 짧게, 큰 문장은 title · aria-label 에 남는다', function () {
    var rows = [
      reviewPost('own-review', ME_KEY, '나래', '2026-12-13'),
      reviewPost('other-review', 'demo_chi', '콕집사', '2026-12-14')
    ];
    var html = C.render(communityState(rows));
    var own = articleOf(html, 'own-review');
    var ownVis = visibleText(own);
    includes(own, 'title="다른 동호인에게 좋아요를 받으면 하트 +1 · 오늘 0/3"', 'title 에 전체 규칙');
    includes(own, 'aria-label="다른 동호인에게 좋아요를 받으면 하트 +1 · 오늘 0/3"', 'aria-label 에 전체 규칙');
    includes(ownVis, '좋아요 받으면 하트 +1 · 오늘 0/3', '화면에는 짧은 안내');
    excludes(ownVis, '다른 동호인에게 좋아요를 받으면', '긴 문장이 화면에 반복되지 않는다');
    excludes(ownVis, '❤️', '하트 아이콘과 겹치던 하트 글자 제거');
    includes(own, 'gymreview__hb', '후기 하트 안내 줄 유지');
    /* 남의 후기는 누르는 안내 그대로 */
    var other = articleOf(html, 'other-review');
    var otherVis = visibleText(other);
    includes(otherVis, '누르면 이 후기 주인에게 하트 +1', '남의 후기 안내 유지');
    excludes(otherVis, '❤️', '남의 후기에서도 겹치던 하트 글자 제거');
    includes(other, 'data-like="other-review"', '남의 후기 좋아요 버튼 유지');
  });

  test('12-27 ① 피드 전체: 내 글이 여러 장이어도 긴 안내 문장은 화면에 한 번도 안 나온다', function () {
    var rows = [
      reviewPost('own-review', ME_KEY, '나래', '2026-12-13'),
      plainPost('own-plain', ME_KEY, '나래', '2026-12-04', '12/4 일지 공유'),
      meetRow('own-meet', ME_KEY, '나래', whenStr(-3)),
      plainPost('other-plain', 'demo_foot', '발놀림장인', '2026-12-15', '주말 모임 후기예요')
    ];
    var html = C.render(communityState(rows));
    var vis = visibleText(html);
    excludes(vis, '내 글엔 좋아요를 누를 수 없어요', '피드 화면에 긴 안내 문장 0회');
    excludes(vis, '다른 동호인에게 좋아요를 받으면', '피드 화면에 겹친 하트 문장 0회');
    eq(countOf(html, 'data-like-mine="1"'), 3, '내 글 세 장 모두 좋아요 수 표시');
    eq(countOf(html, 'class="post__minehint"'), 3, '내 글마다 작은 꼬리표 한 번');
    includes(vis, '내 글', '꼬리표 글자');
  });

  test('12-27 ① 스타일: 내 글 좋아요 자리는 차분하게, 꼬리표는 작은 칩', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var mineBlock = cssBlock(css, '.react--mine');
    includes(mineBlock, 'pointer-events: none', '누를 수 없음 유지');
    includes(mineBlock, 'opacity: 0.72', '차분한 톤');
    var hintBlock = cssBlock(css, '.post__minehint');
    includes(hintBlock, 'border-radius: 999px', '작은 칩 모양');
    includes(hintBlock, 'font-size: 10px', '작은 글자');
  });

  /* =========================================================
   * ② 종료된 게스트 모집 카드 구분 강화
   * ========================================================= */

  test('12-27 ② 내 지난 모집: 카드 톤 다운 · [단체방 열기] 보조 단추 · [명단 보기] 유지', function () {
    var past = whenStr(-3);
    var html = C.render(communityState([meetRow('past-meet', ME_KEY, '나래', past)]));
    var art = articleOf(html, 'past-meet');
    ok(art, '지난 모집 카드');
    includes(art, 'vite vite--ended', '종료 카드 표시');
    includes(art, 'pill--ended', '종료 배지');
    includes(art, '>종료<', '종료 글자');
    includes(art, 'data-vite-go="room"', '단체방 열기 기능 유지');
    includes(art, '>단체방 열기<', '단체방 열기 글자');
    includes(art, 'btn--ghost vite__btn--ended btn--sm vite__btn', '보조(ghost · 점선) 단추');
    excludes(art, 'btn--primary', '진행 중 모집의 강조 단추가 아니다');
    includes(art, 'title="지난 모집이에요 · 단체방은 계속 볼 수 있어요"', '지난 모집 안내');
    includes(art, 'vite__members', '명단 보기 유지');
    includes(art, '명단 보기', '명단 보기 글자');
  });

  test('12-27 ② 진행 중 모집: 기존 강조 단추와 밝은 카드 그대로', function () {
    var html = C.render(communityState([meetRow('next-meet', ME_KEY, '나래', whenStr(5))]));
    var art = articleOf(html, 'next-meet');
    ok(art, '앞날 모집 카드');
    excludes(art, 'vite--ended', '종료 카드 아님');
    excludes(art, 'pill--ended', '종료 배지 없음');
    includes(art, 'btn btn--primary btn--sm vite__btn', '강조 단추 유지');
    excludes(art, 'vite__btn--ended', '종료용 보조 단추 아님');
    includes(art, 'data-vite-go="room"', '단체방 열기');
  });

  test('12-27 ② 남의 지난 모집: 잠긴 종료 단추에 보조 모양 클래스가 붙는다', function () {
    var past = whenStr(-3);
    var html = C.render(communityState([meetRow('past-other', 'demo_chi', '콕집사', past)]));
    var art = articleOf(html, 'past-other');
    includes(art, 'vite--ended', '종료 카드');
    includes(art, 'data-vite-go="ended"', '잠긴 종료 단추');
    includes(art, 'vite__btn--wait vite__btn--ended', '종료 단추 모양');
    includes(art, 'disabled aria-disabled="true"', '잠금 유지');
    excludes(art, 'data-vite-go="apply"', '참여 신청 없음');
  });

  test('12-27 ② 스타일: 종료 카드 점선 테두리 · 뚜렷한 종료 배지 · 보조 단추/명단 보기', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var card = cssBlock(css, '.vite--ended');
    ok(card, '.vite--ended 규칙');
    includes(card, 'dashed', '점선 테두리로 끝난 글 표시');
    excludes(card, 'opacity: 0.62', '전체 흐림 방식 제거');
    var pill = cssBlock(css, '.pill--ended');
    includes(pill, 'color: var(--text)', '종료 배지 글자 뚜렷');
    includes(pill, 'border: 1px solid', '종료 배지 테두리');
    var btn = cssBlock(css, '.vite--ended .vite__btn--ended');
    includes(btn, 'border-style: dashed', '종료 단추 점선');
    var mem = cssBlock(css, '.vite--ended .vite__members');
    includes(mem, 'border-radius: 999px', '명단 보기 보조 단추 모양');
    includes(mem, 'border: 1px solid', '명단 보기 테두리');
  });

  /* =========================================================
   * ③ 초보자 4주 루틴 시간 문구 통일 & [체크 지우기] 위치/보호
   * ========================================================= */

  test('12-27 ③ 루틴 시간: 상단 부제·시작 카드는 하루 15~25분, 주차별 시간과 맞는다', function () {
    includes(R.SUB, '하루 15~25분', '상단 부제 15~25분');
    excludes(R.SUB, '20~30분', '옛 부제 20~30분 제거');
    R.WEEKS.forEach(function (w) {
      var sum = w.items.reduce(function (s, it) { return s + it.min; }, 0);
      var m = /약 (\d+)분/.exec(w.pace);
      ok(m, w.no + '주차 pace 에 약 N분');
      eq(Number(m[1]), sum, w.no + '주차 pace 와 항목 소요 시간 합이 같다');
      ok(Number(m[1]) >= 15 && Number(m[1]) <= 25, w.no + '주차 시간이 15~25분 안');
    });
  });

  test('12-27 ③ 루틴 시작 카드: 부제도 하루 15~25분으로 통일', function () {
    var st = routineState({}, 1);
    st.routinePref = null;
    var html = LOG.render(st);
    includes(html, '하루 15~25분이면 기본기를 하나씩 익힐 수 있어요', '시작 카드 시간 문구');
    excludes(html, '하루 20~30분', '옛 시간 문구 없음');
  });

  test('12-27 ③ 체크 지우기: 체크한 항목이 있으면 접힌 "체크 관리" 안에만 있다', function () {
    var html = LOG.render(routineState({ w1_grip: true, w1_ready: true }, 1));
    includes(html, '<details class="rtn__manage" data-rtn-manage>', '접힌 체크 관리 영역');
    excludes(html, 'data-rtn-manage open', '처음에는 펼치지 않음');
    includes(html, '체크 관리', '접힘 요약 이름');
    includes(html, 'data-act="routine-reset"', '체크 지우기 단추는 그대로');
    includes(html, '체크 지우기', '단추 글자');
    includes(html, 'rtn__reset', '보조 단추 스타일');
    var manage = html.indexOf('data-rtn-manage');
    var reset = html.indexOf('data-act="routine-reset"');
    var save = html.indexOf('rtn__save');
    ok(manage > save && reset > manage, '저장 안내 아래 · 체크 관리 안쪽에 있다');
    includes(html, '확인해요', '한 번 더 확인한다는 안내');
  });

  test('12-27 ③ 체크 지우기: 체크한 항목이 없으면 아예 보이지 않는다', function () {
    var html = LOG.render(routineState({}, 1));
    excludes(html, 'data-act="routine-reset"', '체크 0개일 때 지우기 단추 없음');
    excludes(html, 'rtn__manage', '체크 관리 영역 없음');
  });

  test('12-27 ③ 보호: 확인창 · 되돌리기 토스트 연결은 그대로다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "if (ev.target.closest('[data-act=\"routine-reset\"]')) {", '체크 지우기 단추 처리');
    includes(log, "UI.confirm('체크한 내용을 모두 지울까요?', '지우기')", '확인창 유지');
    includes(log, 'ctx.actions.restoreRoutine(prevMap, prevWeek);', '되돌리기 연결 유지');
    includes(log, "label: '되돌리기'", '되돌리기 토스트');
    var css = readRoot('styles.css');
    includes(css, '.rtn__manage-sum', '접힘 요약 스타일');
    includes(css, 'min-height: 44px', '손가락 터치 높이');
  });

  test('12-27 배선: 이 테스트가 node 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1227-1200.test.js', 'run.js 목록');
  });

  /* ---------- 루틴 화면 상태 ---------- */
  function routineState(routine, week) {
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      bio: '소개', region: '경기', club: '나래울', theme: { theme: 'th_night' }
    };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, me.key),
      drafts: {
        log: {
          date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: ''
        }
      },
      routine: routine || {},
      ui: {
        tab: 'log', matchFilter: { level: '전체', gender: '전체', region: '전체', discipline: '전체', query: '' },
        matchTab: 'find', matchSort: 'score', matchFilterOpen: '',
        chatRoom: null, chatOther: '', chatOpen: false, chatDraft: '',
        coachTab: '', coachPlayer: null, composer: '', composerTopic: '자유', replyTo: null,
        routineWeek: week || 0, lastSavedLog: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
