/* ============================================================
 * test/ux1214-0600.test.js — 2026-12-14 아침 동호인 사용성 점검 (로컬 미리보기)
 *
 *   ① 커뮤니티 › 게스트 모집 — 이미 지난('종료') 글의 명단 시트
 *      · 12/10(목)처럼 일시가 지나 피드에 '종료' 배지가 붙은 글인데도
 *        [모집 마감하기] 와 '정원이 차기 전에도 모집을 끝낼 수 있어요' 안내가 그대로 남아 있었습니다.
 *      · 이제 종료된 글은 마감·다시 열기 대신 '일시가 지난 모집이에요 · 마감하지 않아도 종료로 보여요'
 *        한 줄만 남겨 카드의 '종료'와 같은 말을 합니다(정원 마감·직접 마감한 글의 표시는 그대로).
 *
 *   ② 커뮤니티 › 일지 글쓰기 — 최근 일지 불러오기 · 날짜 띄어쓰기
 *      · 분류 '일지' 에서 최근 일지를 한 번에 채우는 단추는 그대로 두고,
 *        저장한 일지가 아직 없을 때 빈 자리 대신 '일지를 하나 저장하면 여기서 불러올 수 있어요'를 둡니다.
 *      · 옛 일지 글의 '12/3컨디션' 띄어쓰기를 요일이 붙은 날짜('12/3(수)컨디션')까지 넓히고,
 *        체육관 지도 안 모집 카드·단체방 부제에도 같은 규칙을 적용합니다.
 *
 *   ③ 코치 탭 — 체험 모드 코치 소개 미리보기 · [오늘 일지 남기기] 중복
 *      · 체험 모드에서 카드의 보내기 단추가 모두 잠겨 코치 경력·피드백 예시를 볼 길이 없었습니다.
 *        카드에 [코치 소개 보기]를 두어 경력·수상·한마디·피드백 예시(예시 표시)를 시트에서 봅니다.
 *        (보내기·1:1 채팅은 예전처럼 로그인하면 열립니다 · 신청서의 '지원 사유'는 공개하지 않음)
 *      · 위 큰 단추와 빈 상태 카드에 두 번 겹치던 [오늘 일지 남기기]를 한 곳으로 줄입니다.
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

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(opts) {
    clearStorage();
    if (!(opts && opts.empty)) U.writeJSON('bm_rows_v1', (opts && opts.rows) || BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateOf(rows, patch) {
    rows = rows || BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local', me: copyOf(ME), rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: {
        log: {
          date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: ''
        }
      },
      ui: {
        tab: 'community', matchFilter: { level: '전체', region: '전체', discipline: '전체' },
        chatRoom: null, chatOther: '', chatDraft: '', coachTab: 'feedback', coachPlayer: null,
        composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '' }, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
      if (patch.ui) st.ui = Object.assign({}, st.ui, patch.ui);
    }
    return st;
  }

  function countOf(hay, needle) {
    var n = 0, i = 0;
    while ((i = String(hay).indexOf(needle, i)) >= 0) { n += 1; i += needle.length; }
    return n;
  }

  /* ---------- 모집 글 한 줄 ---------- */
  function meetWhen(offDays) {
    return D.meetWhen.compose(U.ymd(U.addDays(new Date(), offDays)), '19:00', '21:00');
  }

  function meetPost(opts) {
    opts = opts || {};
    var meet = { when: opts.when || meetWhen(8), place: '나래울 배드민턴장', cap: opts.cap || '4', level: 'C조', fee: '' };
    if (opts.closed) { meet.closed = true; meet.closedAt = U.stamp(); }
    return D.toRow({
      id: opts.id || 'meet-1214', type: '소셜', createdAt: U.stamp(), date: U.ymd(),
      nick: '나래', text: opts.text || '같이 치실 분', userKey: opts.userKey || BM.seed.ME,
      plan: { topic: '게스트 모집', meet: meet }
    });
  }

  /* =========================================================
   * ① 지난('종료') 게스트 모집 — 명단 시트
   * ========================================================= */

  test('12-14 ① 지난 모집은 종료, 앞날 모집은 종료가 아니다', function () {
    var past = stateOf([meetPost({ when: meetWhen(-4) })]);
    var st = D.meetStatus(past.data.idx, past.data.idx.byId['meet-1214'], BM.seed.ME);
    eq(st.ended, true, '지난 일시 → 종료');

    var ahead = stateOf([meetPost({ when: meetWhen(8) })]);
    var st2 = D.meetStatus(ahead.data.idx, ahead.data.idx.byId['meet-1214'], BM.seed.ME);
    eq(st2.ended, false, '앞날 → 진행 중');
  });

  test('12-14 ① 종료된 글의 명단 시트에는 마감 단추·안내가 없다', function () {
    var st = stateOf([meetPost({ when: meetWhen(-4) })]);
    var sheet = BM.views.community._membersBody(st, 'meet-1214');
    excludes(sheet, 'data-meet-close="1"', '모집 마감하기 없음');
    eq(sheet.indexOf(D.MEET.closeLabel), -1, '모집 마감하기 글자도 없음');
    eq(sheet.indexOf('정원이 차기 전에도'), -1, '마감 안내 없음');
    includes(sheet, 'data-meet-ended="1"', '종료 안내 자리');
    includes(sheet, D.MEET.endedLabel, '카드와 같은 말(종료)');
    includes(sheet, '일시가 지난 모집이에요', '왜 바꿀 수 없는지 한 줄');
    includes(sheet, '지난 모집이라 지금은 신청을 받지 않아요', '빈 신청함도 지난 모집임을 말함');
    eq(sheet.indexOf('정원이 차면 이 글이 커뮤니티에서 내려가고'), -1, '미래형 안내는 없다');
    excludes(sheet, 'data-meet-reopen="1"', '다시 열기도 없다');
  });

  test('12-14 ① 종료된 글은 명단을 여는 입구가 그대로 남는다', function () {
    var st = stateOf([meetPost({ when: meetWhen(-4) })]);
    var html = BM.views.community.render(st);
    includes(html, 'data-vite-members="meet-1214"', '명단 보기 입구');
    includes(html, 'pill--ended', '카드의 종료 배지');
    var sheet = BM.views.community._membersBody(st, 'meet-1214');
    includes(sheet, '참여자 <b>1명</b>', '명단은 그대로 볼 수 있음');
  });

  test('12-14 ① 앞날 모집은 마감·다시 열기가 예전 그대로다', function () {
    var open = stateOf([meetPost({ when: meetWhen(8) })]);
    var sheet = BM.views.community._membersBody(open, 'meet-1214');
    includes(sheet, 'data-meet-close="1"', '열린 모집: 마감 단추');
    includes(sheet, '정원이 차기 전에도 모집을 끝낼 수 있어요. 마감하면 다른 사람 피드에서는 내려가요.', '열린 모집: 마감 안내');

    var shut = stateOf([meetPost({ when: meetWhen(8), closed: true })]);
    var sheet2 = BM.views.community._membersBody(shut, 'meet-1214');
    includes(sheet2, 'data-meet-reopen="1"', '직접 마감: 다시 열기');
    includes(sheet2, '지금은 마감 상태예요', '직접 마감 안내');
    excludes(sheet2, 'data-meet-close="1"', '직접 마감: 마감 단추 없음');
  });

  test('12-14 ① 정원이 찬 글의 안내는 그대로 둔다', function () {
    var st = stateOf([meetPost({ when: meetWhen(8), cap: '1' })]);
    var ms = D.meetStatus(st.data.idx, st.data.idx.byId['meet-1214'], BM.seed.ME);
    eq(ms.full, true, '정원 마감');
    var sheet = BM.views.community._membersBody(st, 'meet-1214');
    includes(sheet, '정원이 다 차서 마감됐어요', '정원 마감 안내');
    excludes(sheet, 'data-meet-close="1"', '마감 단추 없음');
  });

  test('12-14 ① 종료는 화면 값일 뿐 — 저장 구조(모집 칸)는 그대로다', function () {
    eq(Object.keys(D.normalizeMeet({ closed: true })).sort().join(','), 'cap,closed,fee,level,place,when',
      '모집 정보 칸 그대로');
    eq(Object.keys(D.normalizeMeet({ closed: true, closedAt: '12/10' })).sort().join(','), 'cap,closed,closedAt,fee,level,place,when',
      '마감 시각도 예전 그대로');
  });

  /* =========================================================
   * ② 일지 글쓰기 — 불러오기 · 날짜 띄어쓰기
   * ========================================================= */

  test('12-14 ② 띄어쓰기: 요일이 붙은 날짜도 띄운다', function () {
    eq(D.tidyDayGap('12/3(수)컨디션 6/10'), '12/3(수) · 컨디션 6/10', '요일 괄호 뒤');
    eq(D.tidyDayGap('🏸 12/3(수)컨디션 6/10'), '🏸 12/3(수) · 컨디션 6/10', '이모지 앞');
    eq(D.tidyDayGap('12/3(수) 19:00에 쳤다'), '12/3(수) 19:00에 쳤다', '이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/3컨디션 6/10'), '12/3 · 컨디션 6/10', '요일 없는 옛 글도 그대로');
    eq(D.tidyDayGap('12/3'), '12/3', '날짜만');
    eq(D.tidyDayGap(''), '', '빈 글');
    eq(D.tidyDayGap(null), '', '값 없음');
  });

  test('12-14 ② 띄어쓰기: 커뮤니티·단체방 부제에도 같은 규칙', function () {
    var post = D.toRow({
      id: 'post-legacy', type: '소셜', createdAt: U.stamp(), date: U.ymd(), nick: '나래',
      userKey: BM.seed.ME, text: '12/3(수)컨디션 6/10 · 아픈 곳 무릎', plan: { topic: '일지' }
    });
    var st = stateOf([post]);
    var html = BM.views.community.render(st);
    includes(html, '12/3(수) · 컨디션 6/10', '화면에서 띄어 보임');
    excludes(html, '12/3(수)컨디션', '붙은 글자는 화면에 없음');
    includes(D.groupNote(st.data.idx.byId['post-legacy']), '12/3(수) · 컨디션', '단체방 부제도 띄어 씀');
  });

  test('12-14 ② 띄어쓰기: 지도 안 모집 카드도 tidyDayGap 을 쓴다', function () {
    if (!hasNode) return;
    includes(readRoot('js/views/gyms.js'), 'D.tidyDayGap(p.text)', '지도 안 모집 카드 본문');
    includes(readRoot('js/domain.js'), 'tidyDayGap(String((post && post.text)', '단체방 부제');
  });

  test('12-14 ② 만들 때: 날짜와 본문 사이에 한 칸이 들어간다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, minutes: 45 });
      var saved = store.actions.saveLog();
      var r = store.actions.logShareText(saved.entity.id);
      ok(r.ok, '본문 만들기');
      includes(r.text, U.shortDay(saved.entity.date) + ' · ', '날짜 뒤 한 칸');
      excludes(r.text, U.shortDay(saved.entity.date) + '컨디션', '붙지 않는다');
      return store.flush();
    });
  });

  test('12-14 ② 일지 분류: 최근 일지가 있으면 한 번에 채우는 단추', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 7, minutes: 50, done: ['풋워크'] });
      var saved = store.actions.saveLog();
      store.actions.setComposerTopic('일지');
      var html = BM.views.community.render(store.state);
      includes(html, 'data-act="fill-recent-log"', '불러오기 단추');
      includes(html, '최근 일지 불러오기 · ' + U.shortDay(saved.entity.date), '어느 일지인지');
      var r = store.actions.fillRecentLogComposer();
      ok(r.ok, '채우기');
      includes(r.text, ' · 컨디션 7/10', '띄어 쓴 요약');
      eq(store.state.ui.composerTopic, '일지', '분류는 일지');
      return store.flush();
    });
  });

  test('12-14 ② 일지 분류: 저장한 일지가 없으면 빈 자리 대신 안내', function () {
    return freshStore({ empty: true }).then(function (store) {
      store.actions.setComposerTopic('일지');
      var html = BM.views.community.render(store.state);
      excludes(html, 'data-act="fill-recent-log"', '누를 단추는 없음');
      includes(html, '일지를 하나 저장하면 여기서 최근 일지를 한 번에 불러올 수 있어요', '다음에 할 일을 알려 줌');
      excludes(html, 'data-logfill hidden', '자리는 보임');
      store.actions.setComposerTopic('자유');
      var off = BM.views.community.render(store.state);
      excludes(off, 'logfill__hint--none', '다른 분류에는 안내도 없음');
      includes(off, 'data-logfill hidden', '자리만 감춤');
      return store.flush();
    });
  });

  /* =========================================================
   * ③ 코치 탭 — 코치 소개 미리보기 · 중복 단추
   * ========================================================= */

  function coachRow(opts) {
    opts = opts || {};
    return D.toRow({
      id: opts.id || 'mentor-1214', type: '멘토신청', createdAt: U.stamp(), date: U.ymd(),
      nick: opts.nick || '코트선생', userKey: opts.userKey || 'u_coach_1214', target: D.ADMIN_TARGET,
      status: '승인', payload: {
        type: opts.type || '체육관 코치', affiliation: opts.affiliation || '나래울 배드민턴장',
        experience: opts.experience || '7년 · B조 리그 3회', awards: opts.awards || '시 대회 3위',
        intro: opts.intro || '스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
        proof: '협회 지도자 3급', status: '승인', submitted: U.stamp(),
        level: 'B조', discipline: '복식',
        reason: '초보 스매시를 봐드릴 수 있어요'   /* 지원 사유 — 화면에 나오면 안 됨 */
      }
    });
  }

  test('12-14 ③ 승인 코치는 소개에 쓸 경력·수상·한마디를 함께 읽는다', function () {
    var st = stateOf([coachRow()]);
    var list = BM.views.coach.coachesOf(st);
    eq(list.length, 1, '코치 한 명');
    eq(list[0].experience, '7년 · B조 리그 3회', '경력');
    eq(list[0].awards, '시 대회 3위', '수상');
    eq(list[0].intro, '스매시 폼과 어깨 부상 예방 위주로 봐드립니다.', '한마디');
    eq(list[0].mentorType, '체육관 코치', '구분');
    eq(list[0].proofed, true, '활동 증명됨');
  });

  test('12-14 ③ 코치 소개 시트: 경력·수상·한마디·피드백 예시, 지원 사유는 감춤', function () {
    var st = stateOf([coachRow()]);
    var c = BM.views.coach.coachesOf(st)[0];
    var html = BM.views.coach.coachViewHtml(c, st);
    includes(html, '경력', '경력 줄');
    includes(html, '7년 · B조 리그 3회', '경력 값');
    includes(html, '수상', '수상 줄');
    includes(html, '시 대회 3위', '수상 값');
    includes(html, '한마디', '한마디 줄');
    includes(html, '스매시 폼과 어깨 부상 예방', '한마디 값');
    includes(html, '활동 증명됨', '증명 표시');
    includes(html, '피드백 예시', '피드백 예시 제목');
    includes(html, 'coachview__sample">예시<', '예시라고 밝힘');
    includes(html, '드라이브', '예시 드릴');
    includes(html, '체험 모드예요', '체험 모드 안내');
    excludes(html, '초보 스매시를 봐드릴 수 있어요', '지원 사유는 공개하지 않음');
  });

  test('12-14 ③ 경력이 비어 있으면 빈 칸을 늘어놓지 않는다', function () {
    var row = D.toRow({
      id: 'mentor-bare', type: '멘토신청', createdAt: U.stamp(), date: U.ymd(),
      nick: '빈소개', userKey: 'u_coach_bare', target: D.ADMIN_TARGET, status: '승인',
      payload: { type: '개인 멘토', affiliation: '', experience: '', awards: '', intro: '', status: '승인', level: 'C조' }
    });
    var st = stateOf([row]);
    var c = BM.views.coach.coachesOf(st)[0];
    var html = BM.views.coach.coachViewHtml(c, st);
    includes(html, '아직 경력·수상을 적지 않았어요', '없으면 한 줄로');
    excludes(html, '<dt>경력</dt>', '빈 경력 줄 없음');
    includes(html, '피드백 예시', '예시는 그대로 보임');
  });

  test('12-14 ③ 체험 모드에서도 [코치 소개 보기]는 눌린다 (보내기·채팅만 잠금)', function () {
    withSession(null);
    var st = stateOf([coachRow()], { ui: { tab: 'coach', coachTab: 'feedback' } });
    var html = BM.views.coach.render(st);
    includes(html, 'data-coach-view="u_coach_1214"', '코치 소개 입구');
    includes(html, '코치 소개 보기', '단추 글자');
    var at = html.indexOf('data-coach-view="u_coach_1214"');
    var chunk = html.slice(Math.max(0, at - 120), at + 160);
    excludes(chunk, 'disabled', '잠기지 않음');
    includes(html, 'coachlock', '보내기·채팅은 그대로 잠금');
    includes(html, '경력과 피드백 예시는 미리 볼 수', '체험 안내가 미리보기를 알려 줌');
  });

  test('12-14 ③ [오늘 일지 남기기]는 화면에 한 번만', function () {
    withSession(null);
    var demo = BM.views.coach.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(demo, 'data-act="go-log"'), 1, '체험 모드: 한 곳');
    withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    var on = BM.views.coach.render(stateOf(BM.fixtures.demo(), { ui: { tab: 'coach', coachTab: 'feedback' } }));
    eq(countOf(on, 'data-act="go-log"'), 1, '로그인: 한 곳');
    withSession(null);
  });

  test('12-14 ③ 스타일: 코치 소개 시트·종료 안내·빈 일지 안내', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.coachview__facts', '경력 표');
    includes(css, '.coachcard__more', '소개 보기 줄');
    includes(css, '.members__foot--ended', '종료 안내');
    includes(css, '.logfill__hint--none', '빈 일지 안내');
  });

  test('12-14 테스트 목록: run.js 에 이 파일이 들어 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1214-0600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
