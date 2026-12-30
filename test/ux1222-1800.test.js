/* ============================================================
 * test/ux1222-1800.test.js — 2026-12-22 저녁 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 주간·월간 상세 리포트 → '주간' 탭 기간 기준 & 문구 정합성
 *      · 기간 계산(최근 7일 12/16~12/22 vs 직전 7일 12/9~12/15)은 그대로 두고
 *        문구를 '최근 7일'·'직전 7일'·'다음 7일'로 맞춘다.
 *      · 달력 주(월~일 12/21~12/27) 기준인 일지 & AI의 '주간 약점 챌린지'와는
 *        세는 기간이 다르다는 한 줄을 주간 리포트에 적는다.
 *   ② 일지 & AI
 *      · '지난 운동 그대로 채우기'로 채운 값을 한 번에 비우는 작은 '비우기' 버튼을 더한다
 *        (컨디션 5단계 라디오 선택 해제 포함 · 잘못 눌렀으면 토스트 '되돌리기'로 복구).
 *      · 일지 삭제 직후 repaint 가 삭제 전 스크롤 위치를 되살려 입력 카드가 화면 위로
 *        벗어나고 하단 '저장하고 AI 분석' 바가 사라지던 문제 → 삭제 뒤 입력 카드로 돌아가
 *        하단 저장 바가 바로 보이게 한다(겹침 기록 되돌림 뒤 한 번 더 확인).
 *   ③ 커뮤니티 → ⚡ 번개 — 빠른 시간 칩은 그대로 두고 날짜·시간 직접 입력칸('직접 고르기')을
 *      더해 주말·다른 시간대 번개를 올릴 수 있게 한다(같은 composerBolt.when 하나를 고침).
 *
 *  실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain, COM = BM.views.community, LOG = BM.views.log;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  /* =========================================================
   * ① 주간·월간 상세 리포트 — 주간 문구 정합성 · 챌린지 기간 안내
   * ========================================================= */

  var NOW = '2026-12-22';       /* 화요일 — 최근 7일 12/16~12/22 · 달력 주 12/21~12/27 */
  function day(offset) { return U.ymd(U.addDays(U.parseYmd(NOW), offset)); }

  function rec(opts) {
    opts = opts || {};
    return {
      id: opts.id || ('r1222_' + Math.random().toString(36).slice(2, 8)),
      type: '기록', date: opts.date || day(0),
      minutes: opts.minutes == null ? 60 : opts.minutes,
      done: opts.done || [], weakness: opts.weakness || [], pain: opts.pain || [],
      games: opts.games || [], score: (opts.games && opts.games[0]) || null, note: opts.note || ''
    };
  }
  function reportOf(records, mode) {
    return BM.report.build(records || [], { mode: mode || 'week', now: NOW, role: 'club', level: 'C조' });
  }

  test('12-22 ① 주간 리포트: 기간은 그대로 최근 7일(12/16~12/22)·직전 7일(12/9~12/15)이고 문구가 최근/직전 7일로 맞는다', function () {
    var r = reportOf([]);
    eq(r.mode, 'week', '주간');
    eq(r.from, '2026-12-16', '최근 7일 시작');
    eq(r.to, '2026-12-22', '오늘까지');
    eq(r.prevFrom, '2026-12-09', '직전 7일 시작');
    eq(r.prevTo, '2026-12-15', '직전 7일 끝');
    eq(r.days, 7, '7일');
    eq(r.periodLabel, '최근 7일', '이번 기간 이름');
    eq(r.prevPeriodLabel, '직전 7일', '직전 기간 이름');
    eq(r.nextLabel, '다음 7일', '다음 방향 이름');
    includes(r.rangeText, '최근 7일', '기간 줄에 최근 7일');
    includes(r.rangeText, '12월 16일', '기간 줄 시작일');
    includes(r.rangeText, '12월 22일', '기간 줄 끝일');
    eq(r.compareShort, '직전 7일 대비', '섹션 제목');
    includes(r.compareText, '직전 7일(', '비교 문구');
    includes(r.compareText, '12월 9일', '직전 기간 시작일');
    eq(r.calendarWeekText, '12/21~12/27', '같은 날 달력 주(월~일)');
  });

  test('12-22 ① 주간 리포트 화면: 이번 주/지난주/다음 주 문구 없이 최근 7일 기준으로 말한다', function () {
    var rows = [
      rec({ date: day(0), minutes: 60, games: [{ a: 21, b: 18 }], weakness: ['드라이브'], pain: ['무릎'] }),
      rec({ date: day(-2), minutes: 90, games: [{ a: 18, b: 21 }], weakness: ['드라이브'], pain: ['무릎'] }),
      rec({ date: day(-9), minutes: 45, games: [{ a: 21, b: 19 }], weakness: ['풋워크'], pain: [] })
    ];
    var r = reportOf(rows);
    eq(r.current.sessions, 2, '최근 7일 2건');
    eq(r.prev.sessions, 1, '직전 7일 1건');
    var html = BM.report.bodyHtml(r);
    includes(html, '최근 7일 전체 기록 <b>2회</b>를 세었어요', '첫 칸 범위 안내');
    includes(html, '>최근 7일 전체 기록</span>', '첫 칸 이름');
    includes(html, '직전 7일 대비', '운동량 섹션 제목');
    includes(html, '다음 7일에 이렇게', '다음 방향 제목');
    includes(html, '최근 7일에', '통증 머리말');
    includes(html, '직전 7일엔 없던 약점이에요', '약점 비교');
    includes(r.direction[0], '드라이브가 최근 7일 2번', '다음 방향 첫 줄');
    /* 예전 '이번 주/지난주/다음 주' 혼용 문구는 남기지 않는다 */
    excludes(html, '이번 주 전체 기록', '예전 첫 칸 이름 없음');
    excludes(html, '지난주 대비', '예전 섹션 제목 없음');
    excludes(html, '다음 주에 이렇게', '예전 다음 방향 제목 없음');
    /* 달력 주 기준 주간 약점 챌린지와 기간이 다르다는 한 줄 */
    includes(html, 'data-rpt-calnote="week"', '챌린지 기간 안내 자리');
    includes(html, '주간 약점 챌린지', '챌린지 이름');
    includes(html, '달력 주(월~일) 12/21~12/27', '달력 주 날짜');
    includes(html, '이 리포트의 <b>최근 7일</b>과는 세는 기간이 달라요', '기간이 다르다고 분명히');
  });

  test('12-22 ① 월간 리포트 문구는 예전 그대로이고 달력 주 안내는 주간에만 나온다', function () {
    var m = reportOf([rec({ date: '2026-12-02', minutes: 60, games: [{ a: 21, b: 18 }], weakness: ['드라이브'] })], 'month');
    var html = BM.report.bodyHtml(m);
    includes(html, '이번 달 전체 기록', '월간 첫 칸');
    includes(html, '다음 달에 이렇게', '월간 다음 방향');
    includes(html, '지난달 동기 대비', '월간 비교');
    excludes(html, 'data-rpt-calnote', '월간에는 달력 주 안내 없음');
    eq(m.calendarWeekText, '12/21~12/27', '월간에도 달력 주 값은 담겨 있음');
  });

  test('12-22 ① 주간 리포트와 주간 약점 챌린지는 세는 기간이 달라 숫자가 다를 수 있고, 안내가 그 사실을 맞게 말한다', function () {
    /* 12/16~12/20 은 최근 7일에는 들지만 달력 주(12/21~12/27)에는 들지 않는다 */
    var rows = [
      rec({ date: '2026-12-16', weakness: ['드라이브'] }),
      rec({ date: '2026-12-18', weakness: ['드라이브'] }),
      rec({ date: '2026-12-22', weakness: ['드라이브'] })
    ];
    var r = reportOf(rows);
    eq(r.current.sessions, 3, '리포트 최근 7일은 3건');
    var ch = D.weekChallenge(rows, { now: '2026-12-22' });
    eq(ch.weekStart, '2026-12-21', '챌린지 주 시작');
    eq(ch.weekEnd, '2026-12-27', '챌린지 주 끝');
    eq(ch.weakness, '드라이브', '챌린지 약점');
    eq(ch.count, 1, '챌린지는 달력 주 안 1일만 센다');
    ok(r.current.sessions !== ch.count, '두 숫자는 기준이 달라 다르다');
    includes(BM.report.bodyHtml(r), '달력 주(월~일) 12/21~12/27 기준이라', '왜 다른지 그 자리에서 설명');
  });

  test('12-22 ① 통증 방향 문구도 기간 이름이 맞는다 (주간 다음 7일 · 월간 다음 달)', function () {
    var w = reportOf([
      rec({ date: day(0), pain: ['무릎'] }), rec({ date: day(-1), pain: ['무릎'] })
    ]);
    var wl = w.direction.join(' ');
    includes(wl, '다음 7일에', '주간은 다음 7일');
    excludes(wl, '다음 주에', '주간에 다음 주 없음');
    var m = reportOf([
      rec({ date: '2026-12-02', pain: ['무릎'] }), rec({ date: '2026-12-05', pain: ['무릎'] })
    ], 'month');
    includes(m.direction.join(' '), '다음 달에', '월간은 다음 달');
  });

  test('12-22 ① 리포트 입구 문구: 최근 7일 vs 직전 7일', function () {
    var html = BM.report.entryHtml();
    includes(html, '최근 7일 vs 직전 7일', '입구 설명');
    excludes(html, '이번 주 vs 지난 주', '예전 설명 없음');
    includes(readRoot('js/report.js'), 'data-rpt-calnote="week"', '안내 배선');
  });

  /* =========================================================
   * ② 일지 & AI — 채우기 값 비우기 / 삭제 직후 저장 바 유지
   * ========================================================= */

  function filledDraft(extra) {
    return Object.assign({
      date: U.ymd(), cond: 7, intensity: 6, minutes: 60, done: ['스트록'],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: ['드라이브'], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    }, extra || {});
  }
  function logState(draft, records, ui) {
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      rows: [], data: { records: records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: draft || filledDraft({ cond: null, intensity: null, minutes: null, done: [], weakness: [] }) },
      ui: Object.assign({ tab: 'log', lastSavedLog: null }, ui || {}),
      routine: {}, routinePref: false, stats: {}
    };
  }

  test('12-22 ② 비우기 버튼은 채우기로 채운 값이 그대로일 때만 보인다 (2026-12-29 06:00 점검 ②)', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6, done: ['스트록'], weakness: ['드라이브'] });
    var st = logState(filledDraft(), [prev]);
    eq(LOG.hasFillValues(st), true, '채운 값 있음');
    /* 2026-12-29 06:00 점검 ② — 채우기 버튼을 누른 것이 아니라 직접 입력한 값만 있으면 비우기 버튼은 없다 */
    excludes(LOG.quickFillBar(st), 'data-act="quick-fill-clear"', '직접 입력한 값에는 비우기 없음');
    includes(LOG.quickFillBar(st), 'data-act="quick-fill"', '채우기 버튼은 그대로');
    /* 채우기 버튼이 값을 넣은 직후(state.ui.quickFill)에는 비우기 버튼이 보인다 */
    st.ui.quickFill = { from: 'last', snap: LOG.fillSnapOf(st.drafts.log) };
    eq(LOG.quickFilled(st), true, '채우기로 채운 값 그대로');
    var bar = LOG.quickFillBar(st);
    includes(bar, 'data-act="quick-fill-clear"', '비우기 동작');
    includes(bar, 'quickfill__clear', '비우기 스타일');
    includes(bar, '비우기', '버튼 글자');
    includes(bar, 'aria-label="지난 운동에서 채운 값 비우기"', '접근성 이름');
    includes(bar, 'quickfill__btn', '채우기 버튼은 그대로');
    includes(bar, 'data-act="quick-fill"', '채우기 동작 그대로');
    /* 값을 하나라도 고치면 지문이 달라져 비우기 버튼이 사라진다 */
    var edited = logState(filledDraft({ minutes: 45 }), [prev], { quickFill: { from: 'last', snap: LOG.fillSnapOf(filledDraft()) } });
    eq(LOG.quickFilled(edited), false, '값을 고치면 채운 값이 아님');
    excludes(LOG.quickFillBar(edited), 'data-act="quick-fill-clear"', '고친 뒤에는 비우기 없음');
    /* 방금 저장한 오늘 기록으로 채운 경우에는 이름이 다르다 */
    var savedQF = logState(filledDraft(), [prev], { quickFill: { from: 'saved', snap: LOG.fillSnapOf(filledDraft()) } });
    includes(LOG.quickFillBar(savedQF), 'aria-label="방금 저장한 기록에서 채운 값 비우기"', '방금 저장한 기록의 이름');
    /* 채운 값이 없으면(빈 폼·메모만 있는 폼) 비우기 버튼도 없다 */
    var empty = logState(logState().drafts.log, [prev]);
    eq(LOG.hasFillValues(empty), false, '빈 폼');
    includes(LOG.quickFillBar(empty), '지난 운동 그대로 채우기', '빈 폼에는 채우기만');
    excludes(LOG.quickFillBar(empty), 'data-act="quick-fill-clear"', '빈 폼에는 비우기 없음');
    var noteOnly = logState(filledDraft({ cond: null, intensity: null, minutes: null, done: [], weakness: [], note: '메모만' }), [prev]);
    eq(LOG.hasFillValues(noteOnly), false, '메모만은 채우기 값이 아님');
    /* 지난 일지가 없어도 방금 저장한 기록에서 채운 값이 남아 있으면 비우기만 보여 준다 */
    var onlyClear = logState(filledDraft(), [], { quickFill: { from: 'saved', snap: LOG.fillSnapOf(filledDraft()) } });
    includes(LOG.quickFillBar(onlyClear), 'data-act="quick-fill-clear"', '지난 일지 없어도 비우기');
    includes(LOG.quickFillBar(onlyClear), 'quickfill--onlyclear', '비우기만 있는 자리');
    /* 저장 직후(폼은 비어 있음)에는 비우기 버튼이 없다 */
    var saved = logState(logState().drafts.log, [prev], { lastSavedLog: prev });
    excludes(LOG.quickFillBar(saved), 'data-act="quick-fill-clear"', '저장 직후 빈 폼에는 비우기 없음');
  });

  test('12-22 ② 비우기는 채우기가 채운 칸(완료 훈련·시간·컨디션·훈련강도·약점)을 모두 비우고 컨디션 선택 해제(null)를 포함한다', function () {
    var p = LOG.quickFillClearPatch();
    eq(p.cond, null, '컨디션 라디오 선택 해제');
    eq(p.intensity, null, '훈련강도 비움');
    eq(p.minutes, null, '운동 시간 비움');
    eq((p.done || []).length, 0, '완료 훈련 비움');
    eq((p.weakness || []).length, 0, '약점 기술 비움');
    eq(p.date, undefined, '날짜는 건드리지 않음');
    eq(p.note, undefined, '메모는 건드리지 않음');
    eq(p.games, undefined, '게임 점수는 건드리지 않음');
    /* 채운 초안에 적용하면 컨디션·시간·강도·훈련·약점만 비고 날짜·메모·아픈 부위는 남는다 */
    var d = filledDraft({ pain: ['무릎'], note: '오늘 메모' });
    var d0 = copyOf(d);
    Object.assign(d, LOG.quickFillClearPatch());
    eq(d.cond, null, '적용 후 컨디션 없음');
    eq(d.intensity, null, '적용 후 강도 없음');
    eq(d.minutes, null, '적용 후 시간 없음');
    eq(d.done.length, 0, '적용 후 완료 훈련 없음');
    eq(d.weakness.length, 0, '적용 후 약점 없음');
    eq(d.date, d0.date, '날짜 유지');
    eq(d.note, '오늘 메모', '메모 유지');
    eq(d.pain.join(','), '무릎', '아픈 부위 유지');
  });

  test('12-22 ② 비우기 버튼 동작·되돌리기 배선과 스타일이 연결돼 있다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, "closest('[data-act=\"quick-fill-clear\"]')", '비우기 클릭 처리');
    includes(js, 'ctx.actions.setDraft(quickFillClearPatch());', '채운 값 비우기');
    includes(js, "label: '되돌리기'", '토스트 되돌리기');
    includes(js, 'var beforeClear = JSON.parse(JSON.stringify(clearSt.drafts.log));', '비우기 전 초안 보관');
    includes(js, 'ctx.actions.setDraft(beforeClear);', '되돌리기 복원');
    includes(js, "function hasFillValues(state)", '채운 값 판별');
    includes(js, "hasFillValues(state) ? '1' : '0'", '슬롯 서명에 비우기 표시 포함');
    var css = readRoot('styles.css');
    includes(css, '.quickfill__row {', '한 줄 배치 스타일');
    includes(css, '.quickfill__clear {', '비우기 버튼 스타일');
    includes(css, 'min-height: 44px', '손가락 누름 높이');
  });

  test('12-22 ② 삭제 직후 저장 바 유지: 삭제 성공 뒤 다시 그린 다음 입력 카드로 돌아가 저장 바를 보이게 한다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, 'function revealLogFormAfterDelete(root)', '입력 카드로 되돌리는 함수');
    includes(js, 'form.scrollIntoView({ block: \'start\' })', '입력 카드 스크롤');
    includes(js, "document.querySelector('#main .view[data-view=\"log\"]')", '일지 화면 찾기');
    includes(js, "view.classList.remove('savebar-away')", '저장 바 숨김 클래스 제거');
    includes(js, 'if (ctx.repaint) ctx.repaint();\n                      revealLogFormAfterDelete(root);', '삭제 성공 직후 호출');
    includes(js, 'setTimeout(function () { revealLogFormAfterDelete(root); }, 140);', '겹침 기록 되돌림 뒤 한 번 더');
    eq(typeof LOG.revealLogFormAfterDelete, 'function', '점검용 내보내기');
    /* 저장 바 숨김 규칙은 그대로 — 입력 카드가 화면 위로 벗어날 때만 숨긴다 */
    var css = readRoot('styles.css');
    includes(css, '.view[data-view="log"].savebar-away .submit-wrap.savebar { display: none; }', '기존 숨김 규칙 유지');
  });

  /* =========================================================
   * ③ 커뮤니티 → ⚡ 번개 날짜·시간 직접 입력
   * ========================================================= */

  var ME3 = 'u_1222_me';
  function communityState(patch) {
    var p = patch || {};
    return {
      me: { key: ME3, nick: '조환비', level: 'C조', club: '나래울 배드민턴장', theme: { avatar: '🏸' } },
      data: {
        idx: D.index([]), posts: [], records: [], matchProfiles: [], threads: [],
        friendRequests: [], requests: [], hearts: {}, blocks: [], isAdmin: false
      },
      ui: Object.assign({
        composer: '', composerTopic: D.BOLT.topic, composerMeet: {}, composerGym: {},
        composerBolt: { when: '', place: '', cap: '', level: '' }
      }, p.ui || {}),
      prefs: {}, mode: 'local', queue: []
    };
  }
  var NOW3 = new Date(2026, 11, 22, 18, 10);   /* 화 18:10 — 오늘 18시는 지남 */

  test('12-22 ③ ⚡ 번개: 기존 빠른 칩은 그대로 두고 날짜·시간 직접 입력칸(직접 고르기)이 함께 선다', function () {
    var html = COM.render(communityState(), { now: NOW3 });
    includes(html, 'data-boltwhen-val="오늘 19시"', '오늘 19시 칩 그대로');
    includes(html, 'data-boltwhen-val="오늘 20시"', '오늘 20시 칩 그대로');
    includes(html, 'data-boltwhen-val="내일 19시"', '내일 19시 칩 그대로');
    includes(html, 'data-boltwhen-val="오늘 18시"', '오늘 18시(지남) 칩 그대로');
    includes(html, '직접 고르기', '직접 고르기 이름표');
    includes(html, 'data-boltdate', '날짜 입력칸');
    includes(html, 'data-bolttime', '시간 입력칸');
    includes(html, 'type="date"', 'date input');
    includes(html, 'type="time"', 'time input');
    includes(html, 'min="2026-12-22"', '오늘부터 고를 수 있음');
    includes(html, 'value="2026-12-22"', '날짜칸 기본은 오늘');
    includes(html, 'aria-label="날짜 직접 고르기"', '날짜칸 접근성');
    includes(html, 'aria-label="시간 직접 고르기"', '시간칸 접근성');
    /* 다른 말머리면 번개 칸 전체가 그대로 접혀 있다 */
    var other = communityState({ ui: { composerTopic: '자유' } });
    includes(COM.render(other, { now: NOW3 }), 'data-boltform hidden', '다른 말머리는 접힘');
  });

  test('12-22 ③ 직접 고른 날짜·시간은 12/26(토) 19:00 모양으로 when에 담기고 미리보기·본문 앞머리에 붙는다', function () {
    var st = communityState({
      ui: { composerBolt: { when: '12/26(토) 19:00', place: '나래울 배드민턴장', cap: '4', level: 'C조' } }
    });
    var html = COM.render(st, { now: NOW3 });
    includes(html, 'data-boltdate', '날짜칸');
    includes(html, 'value="2026-12-26"', '고른 날짜가 칸에 보임');
    includes(html, 'value="19:00"', '고른 시간이 칸에 보임');
    includes(plain(html), '⚡ 12/26(토) 19:00 · 나래울 배드민턴장 · 4명 · 급수 C조', '미리보기 한 줄');
    /* 직접 고른 값이면 빠른 시간 칩은 어느 것도 켜지 않는다 */
    ok(html.indexOf('data-boltwhen-val="오늘 19시" aria-pressed="true"') < 0, '오늘 19시 칩 꺼짐');
    includes(html, 'aria-pressed="true"', '급수 칩 켜짐은 그대로');
    /* 날짜·시간 → when 글자 */
    eq(D.meetWhen.compose('2026-12-26', '19:00', ''), '12/26(토) 19:00', '토요일 19시 글자');
    eq(D.meetWhen.compose('2026-12-27', '14:30', ''), '12/27(일) 14:30', '일요일 다른 시간');
    eq(D.meetWhen.compose('', '19:00', ''), '', '날짜가 없으면 만들지 않음');
    eq(D.normalizeBolt({ when: '12/26(토) 19:00' }).when, '12/26(토) 19:00', '20자 안에 담긴다');
    eq(D.boltBody({ when: '12/26(토) 19:00', place: '나래울 배드민턴장' }, ''),
      '12/26(토) 19:00 · 나래울 배드민턴장 · 한 게임 하실 분?', '올린 글 앞머리');
    /* 날짜를 읽고 다시 칸에 채운다 */
    var back = D.meetWhen.parse('12/26(토) 19:00', NOW3);
    eq(back.date, '2026-12-26', '칸으로 되돌릴 날짜');
    eq(back.start, '19:00', '칸으로 되돌릴 시간');
  });

  test('12-22 ③ 직접 고른 시각이 이미 지났으면 안내가 뜨고, 올리기는 지난 시각을 막는다', function () {
    var past = communityState({ ui: { composerBolt: { when: '12/22(화) 00:00', place: '' } } });
    var pastHtml = COM.render(past, { now: NOW3 });
    includes(pastHtml, 'data-boltpast>', '지난 시각 안내 자리(열림)');
    includes(pastHtml, '이미 지난 시간이에요 · 다른 시간이나 날짜를 골라 주세요', '지난 시각 안내 문구');
    var future = communityState({ ui: { composerBolt: { when: '12/26(토) 19:00', place: '' } } });
    includes(COM.render(future, { now: NOW3 }), 'data-boltpast hidden', '앞날은 안내 숨김');
    if (!hasNode) return;

    /* store.createPost — 게스트 모집과 같은 지난 시간 규칙 */
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () {
      store.state.locks = {};
      var todayKey = U.ymd();
      store.actions.setComposerBolt('when', D.meetWhen.compose(todayKey, '00:00', ''));
      var blocked = store.actions.createPost('', D.BOLT.topic, null, null, store.state.ui.composerBolt);
      eq(blocked.ok, false, '오늘 지난 시각은 막힘');
      eq(blocked.reason, 'past', '이유는 past');
      store.state.locks = {};
      var tomorrow = U.ymd(U.addDays(U.parseYmd(todayKey), 1));
      store.actions.setComposerBolt('when', D.meetWhen.compose(tomorrow, '19:00', ''));
      var okRes = store.actions.createPost('', D.BOLT.topic, null, null, store.state.ui.composerBolt);
      eq(okRes.ok, true, '앞날 직접 고른 시각은 올라감');
      includes(okRes.text, '19:00', '올린 글에 시각');
      eq(store.state.ui.composerBolt.when, '', '올리면 비움');
      return store.flush();
    });
  });

  test('12-22 ③ 배선·스타일·등록: change 이벤트 · syncBoltCustom · 등록 목록', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/community.js');
    includes(js, 'function syncBoltCustom(root, ctx)', '직접 고르기 동기 함수');
    includes(js, "D.meetWhen.compose(dInp ? dInp.value : '', tInp ? tInp.value : '', '')", '날짜·시간 → when');
    includes(js, "closest('[data-boltdate], [data-bolttime]')", 'change 이벤트 배선');
    includes(js, 'syncBoltCustom(root, ctx);', 'change 에서 호출');
    includes(js, 'data-boltdate', '날짜칸');
    includes(js, 'data-bolttime', '시간칸');
    includes(js, 'data-boltpast', '지난 시각 안내');
    var css = readRoot('styles.css');
    includes(css, '.boltform__whenrow {', '날짜·시간 줄 스타일');
    includes(css, '.boltform__past {', '지난 시각 안내 스타일');
    var store = readRoot('js/store.js');
    includes(store, 'if (bpast.date && D.meetWhen.past(bpast.date, bpast.start)) return { ok: false, reason: \'past\' };', '지난 시각 막기');
    includes(readRoot('test/run.js'), 'test/ux1222-1800.test.js', '실행 목록에 등록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
