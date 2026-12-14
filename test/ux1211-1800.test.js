/* ============================================================
 * test/ux1211-1800.test.js — 12-11 저녁 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 일지 & AI — 저장 직후 '지난 운동 그대로 채우기(12/10)' 바로 아래
 *      '방금 저장한 오늘 기록 그대로 채우기(12/11)' 큰 단추가 나란히 서
 *      화면이 번잡하고 역할이 겹쳐 보였습니다.
 *      → 큰 단추는 한 개(방금 저장한 오늘 기록)만, 지난 운동은 같은 카드 아래
 *        작은 글씨 한 줄로 내렸습니다.
 *
 *   ② 배드민턴 AI → 자세히 보기 — 아킬레스건(다리) 통증을 남긴 날 위 '추천 드릴'은
 *      상체·스트레칭·회복으로 바뀌는데, 아래 상세 카드에는 3단계 착지 교정(8개×2세트)·
 *      스플릿 스텝·리시브 첫발(10개×3세트) 같은 하체 점프/스텝 드릴이 그대로 펼쳐졌습니다.
 *      → 그런 날은 하체 드릴을 쉬고, 무엇을 왜 쉬는지·언제 다시 넣는지를 한 장으로 모읍니다.
 *      → 바로 위 '오늘 통증' 줄과 같은 문장(중단 기준)·같은 부위가 두 번 나오지 않게 다듬습니다.
 *
 *   ③ MY → 내 커스텀 라켓 — 잠긴 파츠(포레스트 카본)를 미리보기하면 붙박이(작은) 카드에서
 *      .rkbody · .rkstage · .rkmotions 가 모두 display:none 이 되어, 입어본 색 그대로
 *      바디나 스매시·모션을 같이 시험할 수 없었습니다.
 *      → 작은 카드 안에 바디·스매시·모션 한 줄(.rkbar)을 두어 그 자리에서 씁니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  /* ---------- ① 일지: 저장 직후 채우기 줄 ---------- */

  function rec(date, extra) {
    return Object.assign({ id: 'r_' + date, type: '기록', date: date, userKey: BM.seed.ME, createdAt: date + ' 19:00:00' }, extra || {});
  }

  function logBarState(records, lastSaved) {
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      theme: { theme: 'th_def', avatar: '🏸', role: 'club', gear: { custom: {} } },
      gear: { custom: {} }
    };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: { records: records || [], idx: {}, hearts: { balance: 0 } },
      drafts: {
        log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '', pro: {} }
      },
      ui: { tab: 'log', lastSavedLog: lastSaved || null },
      routine: {}, routinePref: false, stats: {}
    };
  }

  /* 2026-12-13 18:00 점검 — 저장 직후에는 큰 단추를 아예 빼고 작은 줄 하나만 남깁니다. */
  test('12-11 일지: 저장 직후 큰 단추 없이 작은 줄 하나만 남는다', function () {
    var today = rec(U.ymd(), { cond: 6, minutes: 80, done: ['스트록'] });
    var prev = rec(U.ymd(U.addDays(new Date(), -1)), { cond: 7, minutes: 75, done: ['풋워크'] });
    var bar = BM.views.log.quickFillBar(logBarState([today, prev], today));
    eq((bar.match(/class="quickfill__btn/g) || []).length, 0, '큰 단추 없음: ' + plain(bar));
    includes(bar, 'quickfill__alt', '작은 줄 하나');
    includes(bar, 'data-act="quick-fill-last"', '방금 저장한 기록 이어 쓰기 남아 있음');
    includes(bar, '방금 저장한 오늘 기록 그대로 채우기', '방금 저장 문구');
    includes(bar, 'data-act="quick-fill"', '지난 운동 채우기도 남아 있다');
    includes(bar, '지난 운동 그대로 채우기', '지난 운동 문구');
    includes(bar, '75분', '지난 운동 요약');
    excludes(bar, 'quickfill--pair', '큰 단추 두 개를 나란히 세우지 않는다');
    excludes(bar, 'quickfill__last', '방금 저장한 기록은 더이상 큰 단추가 아니다');
    ok(bar.indexOf('지난 운동 그대로 채우기') < bar.indexOf('방금 저장한 오늘 기록 그대로 채우기'), '지난 운동이 먼저');
  });

  test('12-11 일지: 저장 직후가 아니면 예전처럼 지난 운동 한 줄뿐이다', function () {
    var prev = rec(U.ymd(U.addDays(new Date(), -1)), { cond: 7, minutes: 75 });
    var bar = BM.views.log.quickFillBar(logBarState([prev], null));
    eq((bar.match(/class="quickfill__btn/g) || []).length, 1, '한 줄');
    includes(bar, '지난 운동 그대로 채우기', '지난 운동');
    excludes(bar, '방금 저장한 오늘 기록', '방금 저장 줄 없음');
    excludes(bar, 'quickfill__alt', '보조 줄도 없음');
    /* 채울 값이 없으면 아예 그리지 않는다(기존 동작) */
    eq(BM.views.log.quickFillBar(logBarState([rec(U.ymd(U.addDays(new Date(), -1)), { note: '메모만' })], null)), '', '채울 값 없으면 없음');
  });

  test('12-11 일지: 두 채우기 모두 같은 값 규칙(완료 훈련·시간·컨디션·강도·약점)을 쓴다', function () {
    var prev = rec(U.ymd(U.addDays(new Date(), -1)), { minutes: 75, cond: 7, intensity: 6, weakness: ['풋워크'], done: ['스트록'] });
    var today = rec(U.ymd(), { minutes: 80, cond: 5, intensity: 7, weakness: ['서브'], done: ['드라이브'] });
    var st = logBarState([today, prev], today);
    eq(BM.views.log.lastFillSource(st).id, prev.id, '지난 운동은 오늘 이전 기록');
    eq(BM.views.log.justSavedFillSource(st).id, today.id, '방금 저장은 오늘 기록');
    var a = BM.views.log.fillPatchOf(prev), b = BM.views.log.fillPatchOf(today);
    eq(Object.keys(a).sort().join(','), Object.keys(b).sort().join(','), '채우는 칸이 같다');
    eq(a.minutes, 75, '지난 운동 75분');
    eq(b.minutes, 80, '방금 저장 80분');
  });

  test('12-11 일지: 작은 줄도 손가락으로 누를 수 있는 높이를 둔다(CSS)', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.quickfill__alt {', '보조 줄 스타일');
    includes(css, 'min-height: 32px', '누를 수 있는 높이');
    includes(css, '.quickfill__alt .linkbtn {', '작은 단추');
    excludes(css, '.quickfill--pair .quickfill__btn + .quickfill__btn', '큰 단추 두 개 규칙은 없앰');
  });

  /* ---------- ② 하체 통증 날: 자세히 보기 드릴 충돌 ---------- */

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '나래'
    });
  }

  function logState(an, draft) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: { log: draft || { date: U.ymd(), cond: 6, intensity: 8, minutes: 80, done: [], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function render(an, draft) { return BM.views.log.render(logState(an, draft)); }

  var ACHILLES = { date: '', cond: 6, intensity: 8, minutes: 80, done: ['스매시', '풋워크'], weakness: ['풋워크', '리시브'], pain: ['아킬레스건'], note: '' };
  ACHILLES.date = U.ymd();

  test('12-11 통증: 아킬레스건 날은 착지·스플릿·리시브 드릴을 쉰다', function () {
    var an = analyze(ACHILLES);
    ok(an.pause && an.pause.on, '하체 드릴 쉼');
    eq(an.pause.areas.join(','), '아킬레스건', '쉬는 이유(부위)');
    ok(an.pause.cards.length >= 1, '쉬는 드릴: ' + an.pause.cards.join(' | '));
    ok(an.pause.cards.indexOf('점프 착지 교정') >= 0, '3단계 착지 교정');
    ok(an.landing.paused, '착지 카드 드릴 접힘');
    ok(an.pushOff.on, '스플릿 스텝 카드 켜짐(풋워크 약점)');
    ok(an.pushOff.paused, '스플릿 스텝 드릴 접힘');
    ok(an.serveReturn.on, '리시브 카드 켜짐');
    ok(an.serveReturn.paused, '리시브 첫발 드릴 접힘');
    /* 회복 처방에 하체 드릴 한 줄이 섞이지 않는다 */
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('점프 착지 —') === 0; }), '회복 처방에 착지 드릴 없음');
  });

  test('12-11 통증: 자세히 보기에는 하체 드릴 카드 대신 쉼 한 장만 선다', function () {
    var an = analyze(ACHILLES);
    var html = render(an, ACHILLES);
    eq((html.match(/data-landing=/g) || []).length, 0, '착지 드릴 카드 없음');
    eq((html.match(/data-pushoff=/g) || []).length, 0, '스플릿 스텝 카드 없음');
    eq((html.match(/data-serve-return=/g) || []).length, 0, '리시브 카드 없음');
    eq((html.match(/data-pause="leg"/g) || []).length, 1, '쉼 카드 1장');
    var text = plain(html);
    includes(text, '오늘은 하체 드릴을 쉬어요', '쉼 제목');
    includes(text, '아킬레스건 통증이 있어', '부위');
    includes(text, '점프 착지 교정', '무엇을 쉬는지');
    includes(text, '상체 스트록', '대신 할 일');
    includes(text, '3/10 이하', '다시 넣는 기준');
    excludes(text, '8개 × 2세트', '충돌하던 착지 드릴 세트 수 없음');
    excludes(text, '10개 × 3세트', '충돌하던 리시브 드릴 세트 수 없음');
    excludes(text, '3단계 착지 교정', '3단계 접힘도 없음');
  });

  test('12-11 통증: 진단 줄에 중단 기준 문장·같은 부위가 두 번 나오지 않는다', function () {
    var an = analyze(ACHILLES);
    var rows = an.insights.filter(function (i) { return i.detail.indexOf(BM.ai.PAIN_RULE.stop) >= 0; });
    eq(rows.length, 1, '중단 기준 문장은 한 줄에서만: ' + an.insights.map(function (i) { return i.label; }).join(' | '));
    includes(rows[0].label, '오늘 통증', '그 줄은 오늘 통증');
    var labels = an.insights.map(function (i) { return i.label; });
    var pace = labels.filter(function (l) { return l.indexOf('강도 조절') === 0; })[0] || '';
    excludes(pace, '아킬레스건', '강도 조절 라벨에 같은 부위 반복 없음');
    eq(labels.indexOf('점프 착지 발 각도 · 아킬레스건 보호'), -1, '쉬는 드릴은 진단 줄을 차지하지 않음');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    includes(plain(render(an, ACHILLES)), '하체 드릴 쉼', '자세히 보기 요약에 쉼 표시');
  });

  test('12-11 통증: 점검 목록에도 중단 기준 문장이 두 번 나오지 않는다', function () {
    var an = analyze(ACHILLES);
    var withStop = an.risk.filter(function (r) { return String(r.text).indexOf(BM.ai.PAIN_RULE.stop) >= 0; });
    eq(withStop.length, 1, '중단 기준 문장은 한 곳: ' + an.risk.map(function (r) { return r.text; }).join(' || '));
    includes(an.risk[0].text, BM.ai.PAIN_RULE.stop, '맨 앞 경고는 그대로');
    includes(an.risk[1].text, '내일은 그 부위가 아침에', '뒤 줄은 다음 안내부터');
  });

  test('12-11 통증: 다리가 아닌 통증(어깨·허리)은 하체 드릴을 쉬지 않는다', function () {
    var shoulder = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크'], pain: ['어깨'], note: '' });
    eq(shoulder.pause.on, false, '어깨 통증은 하체 드릴 그대로');
    eq(!!shoulder.pushOff.paused, false, '스플릿 스텝 그대로');
    var back = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['풋워크'], pain: ['허리'], note: '' });
    eq(back.pause.on, false, '허리 통증도 하체 드릴 그대로(허리는 몸통 코어 카드가 맡음)');
  });

  test('12-11 통증: 통증 없는 날은 착지·리시브 카드와 중단 기준 문장이 예전 그대로다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], pain: [], note: '' });
    eq(an.pause.on, false, '쉼 없음');
    eq(an.landing.paused, undefined, '착지 카드 그대로');
    var html = render(an, { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], pain: [], note: '' });
    eq((html.match(/data-landing="weak"/g) || []).length, 1, '착지 카드 1장');
    eq((html.match(/data-pause=/g) || []).length, 0, '쉼 카드 없음');
    /* 통증이 없는 날은 강도 조절 줄이 없거나, 있어도 중단 기준 문장이 붙지 않는다 */
    var pain = analyze({ cond: 2, intensity: 5, minutes: 40, weakness: [], pain: [], note: '' });
    includes(pain.pace.text, BM.ai.SELF_PACE.brake, '컨디션 낮은 날 문구 그대로');
    excludes(pain.pace.text, BM.ai.PAIN_RULE.stop, '통증 없으면 중단 기준 없음');
  });

  /* ---------- ③ 라켓: 붙박이 미리보기에서도 바디·스매시·모션 ---------- */

  function rcState(custom) {
    var c = custom || {};
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def', gear: { custom: c } }, gear: { custom: c } },
      rows: [], data: { records: [], idx: {}, hearts: { balance: 3 } },
      drafts: { log: { date: U.ymd(), pain: [], weakness: [], done: [] } },
      ui: { tab: 'my', lastSavedLog: null }, stats: {}
    };
  }

  test('12-11 라켓: 작은 미리보기 줄에 바디 4 · 스매시 · 모션 5가 있다', function () {
    var RC = BM.racketcustom;
    var html = RC.miniStripHtml(rcState({}));
    includes(html, 'data-rk-mini-bar', '한 줄 조작');
    eq((html.match(/data-rk-mini-body=/g) || []).length, 4, '바디 4종');
    eq((html.match(/data-rk-mini-motion=/g) || []).length, 5, '모션 5종');
    includes(html, 'data-rk-smash="1"', '스매시');
    includes(html, '스매시', '스매시 글자');
    includes(html, '파워', '바디 이름');
    includes(html, 'aria-label="플레어 백스핀', '모션 이름(읽어 주기)');
    /* 큰 칩과 섞이지 않게 다른 속성을 쓴다(기존 화면의 칩 수가 그대로) */
    excludes(html, 'data-rk-body="', '큰 바디 칩 속성과 분리');
    excludes(html, 'data-rk-motion="', '큰 모션 칩 속성과 분리');
  });

  test('12-11 라켓: 시트 안에 한 줄 조작이 들어가고, 작은 카드에서만 보인다', function () {
    var RC = BM.racketcustom;
    var body = RC.sheetBody(rcState({}));
    includes(body, 'data-rk-mini-bar', '시트 본문에 포함');
    eq((body.match(/data-rk-body="/g) || []).length, 4, '큰 바디 칩은 그대로 4개');
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rk3d.is-mini .rkbar {', '작은 카드에서 보임');
    includes(css, 'display: flex; align-items: center; gap: 6px;', '한 줄 배치');
    includes(css, 'pointer-events: auto;', '작은 카드에서도 누를 수 있음(카드 자체는 none)');
    includes(css, 'overflow-x: auto', '좁은 화면에서 옆으로 스크롤');
    /* 잘린 영역의 큰 칩 줄은 그대로 감추고, 대신 .rkbar 가 같은 조작을 담당한다 */
    includes(css, '.rk3d.is-mini .rkbody,', '큰 바디 칩은 잘리는 영역이라 감춤');
    includes(css, '.rk3d.is-mini .rkstage,', '큰 스매시 줄도 감춤');
    includes(css, '.rk3d.is-mini .rk3d__hint { display: none; }', '안내 줄 감춤 그대로');
  });

  test('12-11 라켓: 미리보기 중 바디를 바꿔도 입어본 색이 유지된다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "if (tryOn && tryOn.slot === 'body') clearPick();", '바디 자체를 미리보던 때만 미리보기를 되돌림');
    includes(js, "getAttribute('data-rk-mini-body')", '작은 줄의 바디도 같은 동작');
    includes(js, "getAttribute('data-rk-mini-motion')", '작은 줄의 모션도 같은 동작');
    includes(js, 'function miniStripHtml(state)', '한 줄 조작 렌더');
    includes(js, 'miniStripHtml(state) +', '시트 본문에 붙임');
    /* 320px 좁은 화면: 칩이 넘치지 않고 줄이 스크롤된다 */
    var css = readRoot('styles.css');
    includes(css, '.rkbar__row::-webkit-scrollbar { display: none; }', '스크롤바 숨김');
    includes(css, 'min-height: 32px', '칩 높이 32px(터치)');
  });
})(typeof window !== 'undefined' ? window : this);
