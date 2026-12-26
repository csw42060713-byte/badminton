/* ============================================================
 * test/ux1213-1800.test.js — 2026-12-13 저녁 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① '처음이라면' 모달 — 검색창이 모든 탭 위에 고정돼 있고, '기술 가이드'를 보며 검색어를
 *     넣으면 안내 없이 '용어 사전'으로 튕겼습니다.
 *     → 검색창은 '용어 사전' 탭 안에서만 보입니다. 다른 탭에서는 자리도 차지하지 않고,
 *       검색어 입력으로 탭이 강제로 바뀌지 않습니다.
 *
 *   ② 배드민턴 AI → '자세히 보기' — 제목은 '6개 진단'인데 펼치면 진단 줄 6개 + 동작 카드가
 *     따로 서서 문단이 더 많았고, 스플릿 스텝 카드가 '반대발 0.3초 밀기(약 8분)'와
 *     '스플릿 타이밍(약 7분)' 두 장으로 나란히 서 드릴이 둘이었습니다.
 *     → 제목은 '진단 N · 동작·드릴 M'처럼 **실제 그려지는 만큼** 나눠 적고,
 *       두 스플릿 카드는 한 장으로 합쳐 실전 드릴 하나만 남깁니다.
 *
 *   ③ 일지 & AI — 저장 직후 '방금 저장한 오늘 기록 그대로 채우기' 큰 단추가 '오늘 일지'
 *     입력칸 위를 차지했습니다.
 *     → 저장 직후에는 큰 단추 없이 작은 글씨 한 줄(지난 운동 · 방금 기록)만 남깁니다.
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

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '나래'
    });
  }

  function logState(an, draft) {
    return {
      ready: true, mode: 'local',
      me: { key: 'u_test_me', nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: draft || { date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }

  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var seg = html.slice(at, at + 1200);
    var m = seg.match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }

  /* =========================================================
   * ① 처음이라면 — 검색창은 용어 사전 탭에서만
   * ========================================================= */

  test('12-13 처음이라면: 검색창은 용어 사전 탭에서만 보인다(다른 탭에서는 감춤)', function () {
    if (!hasNode) return;
    var src = readRoot('js/beginner.js');
    includes(src, 'data-beg-searchwrap hidden', '처음에는 감춘 채로 그린다');
    includes(src, "wrap.hidden = panelState.tab !== 'terms'", '탭에 맞춰 보이고 감추기');
    var css = readRoot('styles.css');
    includes(css, '.bgp__search[hidden] { display: none; }', '감춘 검색창은 자리도 차지하지 않음');
  });

  test('12-13 처음이라면: 검색어를 넣어도 용어 사전으로 강제 전환하지 않는다', function () {
    if (!hasNode) return;
    var src = readRoot('js/beginner.js');
    excludes(src, "if (panelState.tab !== 'terms') panelState.tab = 'terms';", '탭을 바꾸던 줄 제거');
    var at = src.indexOf('function onInput(');
    ok(at > 0, 'onInput 있음');
    var block = src.slice(at, src.indexOf('function open(', at));
    includes(block, "if (panelState.tab !== 'terms') return;", '다른 탭에서는 검색을 받지 않음');
    excludes(block, "panelState.tab = 'terms'", '검색으로 탭을 바꾸지 않음');
  });

  test('12-13 처음이라면: 튜토리얼 안내 문구도 검색창 위치(용어 사전)와 맞다', function () {
    var hint = BM.beginner.TUTORIAL.hint;
    includes(hint, '용어 사전 탭', '어느 탭에서 찾는지 밝힘');
    excludes(hint, '위쪽 검색창에서 언제든', '모달 위쪽 고정 검색창 안내는 없앰');
    /* 탭 구성은 그대로 (튜토리얼·용어 사전·기술 가이드) */
    eq(BM.beginner.TABS.map(function (x) { return x.label; }).join(','), '튜토리얼,용어 사전,기술 가이드', '탭 순서 그대로');
    /* 용어 사전 본문·기술 가이드 본문은 예전 그대로 */
    includes(BM.beginner.bodyHtml('terms', '풋워크'), '풋워크', '용어 사전 검색 그대로');
    includes(BM.beginner.bodyHtml('guide', ''), '처음 연습', '기술 가이드 본문 그대로');
    eq(BM.beginner.searchTerms('').length, BM.beginner.TERMS.length, '빈 검색어는 전체');
  });

  /* =========================================================
   * ② 자세히 보기 — 제목 숫자와 실제 문단 수 · 스플릿 드릴 중복
   * ========================================================= */

  function cardCount(html) {
    /* 안에서 실제로 그려진 동작·드릴 카드 수 — 카드 시작 표식으로 셈(합친 카드는 한 번)
     *  · lunge 는 bm-v1.184.0 런지 착지 카드 — 제목 숫자와 같은 목록에서 세도록 함께 넣습니다.
     *  · rotation(복귀·로테이션) · net-grip(네트 헤어핀) 은 bm-v1.214.0 카드 — 같은 이유로 함께 넣습니다. */
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }

  test('12-13 자세히 보기: 제목의 진단 수가 실제 진단 줄 수와 같다', function () {
    var drafts = [
      { cond: 6, intensity: 7, minutes: 70, weakness: [], note: '' },
      { cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크'], note: '스플릿 스텝이 늦어 첫발이 안 나간다' },
      { cond: 3, intensity: 8, minutes: 90, weakness: ['스매시'], note: '' },
      { level: '초심', cond: 6, intensity: 6, minutes: 60, weakness: [], note: '' }
    ];
    drafts.forEach(function (d) {
      var an = analyze(d);
      var html = BM.views.log.render(logState(an, d));
      var sum = detailSummary(html);
      var m = sum.match(/진단 (\d+)/);
      ok(m, '제목에 진단 수: ' + sum);
      eq(Number(m[1]), an.insights.length, '진단 수 = 실제 진단 줄: ' + an.insights.length);
      var rows = (html.match(/<li class="insight">/g) || []).length;
      eq(rows, an.insights.length, '화면의 진단 줄도 같다');
      /* 옛 한 숫자 표기('6개 진단')는 없앰 — 숫자가 둘로 나뉘어 서로 맞지 않던 원인 */
      excludes(sum, '개 진단', '옛 한 숫자 표기 없음');
    });
  });

  test('12-13 자세히 보기: 제목의 동작·드릴 수가 실제 카드 수와 같다', function () {
    var d = { cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크', '리시브'], note: '' };
    var an = analyze(d);
    var html = BM.views.log.render(logState(an, d));
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '동작·드릴 수 = 실제 카드 수');
    /* 본문 소제목에도 같은 수를 적어 눈으로 세어 볼 수 있게 */
    includes(html, '동작·드릴 점검 ' + m[1] + '개', '본문 소제목도 같은 수');
  });

  test('12-13 스플릿: 두 카드가 같이 켜지면 한 장으로 합치고 드릴은 하나만', function () {
    var d = { cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크'], note: '' };
    var an = analyze(d);
    ok(an.pushOff.on, '반대발 카드 조건 켜짐');
    ok(an.splitStep.on, '타이밍 카드 조건 켜짐');
    var html = BM.views.log.render(logState(an, d));
    eq((html.match(/data-split-step=/g) || []).length, 1, '스플릿 카드 1장');
    eq((html.match(/data-pushoff=/g) || []).length, 1, '반대발 카드도 같은 한 장');
    eq((html.match(/data-fold="split-step"/g) || []).length, 1, '타이밍 접기 1개');
    eq((html.match(/data-fold="pushoff"/g) || []).length, 1, '코치 포인트 접기 1개');
    includes(html, '스플릿 스텝 · 반대발 0.3초 밀기와 타이밍', '한 장 제목');
    includes(html, '네 방향 0.3초 첫발', '실전 드릴 하나');
    var at = html.indexOf('data-split-step=');
    var card = html.slice(at, html.indexOf('</details></div>', at));
    excludes(card, '타구 박자 스플릿', '카드 안에 두 번째 스플릿 드릴 없음');
    eq((card.match(/ 드릴<\/p>/g) || []).length, 1, '드릴 목록은 한 벌');
    excludes(html, '약 7분', '드릴 시간이 둘로 갈리지 않음');
    /* 두 번째 드릴을 왜 두지 않는지 한 줄로 밝힌다 */
    includes(html, '따로 두 번째 드릴을 잡지 않습니다', '이유 한 줄');
  });

  test('12-13 자세히 보기: 런지 착지 카드(bm-v1.184.0)도 제목의 동작·드릴 수에 들어간다', function () {
    var d = { cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크', '런지'], note: '' };
    var an = analyze(d);
    ok(an.lunge && an.lunge.on, '런지 카드 조건 켜짐');
    var html = BM.views.log.render(logState(an, d));
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '런지 카드를 포함한 실제 카드 수와 같다');
    includes(html, '동작·드릴 점검 ' + m[1] + '개', '본문 소제목도 같은 수');
    includes(sum, '런지 착지', '요약에 런지 착지');
    /* 2026-12-21 18:00 점검 — 오늘 고른 약점(런지) 카드가 동작·드릴 맨 앞으로 올라갑니다 */
    eq((html.match(/data-lunge=/g) || []).length, 1, '런지 카드 1장');
    ok(html.indexOf('data-split-step=') >= 0 && html.indexOf('data-lunge=') < html.indexOf('data-split-step='),
      '오늘 약점(런지) 카드가 스플릿 스텝보다 앞');
  });

  test('12-13 스플릿: 한 카드만 켜지는 날은 예전 카드 그대로', function () {
    /* 반대발만 — 메모에 '반대발'이 있고 스플릿 타이밍 조건은 비껴가는 날 */
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드라이브'], note: '' });
    var html = BM.views.log.render(logState(an, an.draft));
    excludes(html, 'data-split-step=', '스플릿 타이밍 카드 없음');
    excludes(html, 'data-pushoff=', '반대발 카드도 없음');
    /* 통증으로 하체 드릴을 쉬는 날 — 쉼 카드 한 장만 */
    var pain = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'], pain: ['무릎'], note: '' });
    var ph = BM.views.log.render(logState(pain, pain.draft));
    includes(ph, 'data-pause="leg"', '쉼 카드');
    excludes(ph, 'data-split-step=', '합친 카드도 없음(쉼)');
  });

  /* =========================================================
   * ③ 일지 & AI — 저장 직후 큰 복제 버튼 정리
   * ========================================================= */

  function rec(date, extra) {
    return Object.assign({ id: 'r_' + date, type: '기록', date: date, userKey: BM.seed.ME, createdAt: date + ' 19:00:00' }, extra || {});
  }

  function barState(records, lastSaved) {
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '', pro: {} } },
      ui: { tab: 'log', lastSavedLog: lastSaved || null },
      routine: {}, stats: {}
    };
  }

  test('12-13 일지: 저장 직후 큰 복제 단추가 없다', function () {
    var today = rec(U.ymd(), { cond: 6, minutes: 80, done: ['스트록'] });
    var prev = rec(U.ymd(U.addDays(new Date(), -1)), { cond: 7, minutes: 75, done: ['풋워크'] });
    var bar = BM.views.log.quickFillBar(barState([today, prev], today));
    eq((bar.match(/class="quickfill__btn/g) || []).length, 0, '큰 단추 0개: ' + plain(bar));
    includes(bar, 'quickfill__alt', '작은 줄 하나');
    includes(bar, 'data-act="quick-fill"', '지난 운동 채우기');
    includes(bar, 'data-act="quick-fill-last"', '방금 기록 이어 쓰기');
    includes(bar, '75분', '지난 운동 요약');
    /* 작은 줄도 손가락으로 누를 수 있는 높이는 그대로 */
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.quickfill__alt {', '작은 줄 스타일');
    includes(css, 'flex-wrap: wrap', '좁은 화면에서 링크 두 개가 줄바꿈');
    includes(css, 'min-height: 32px', '누를 수 있는 높이');
  });

  test('12-13 일지: 저장 직후가 아니면 큰 단추 하나 그대로(기존 동작 보호)', function () {
    var prev = rec(U.ymd(U.addDays(new Date(), -1)), { cond: 7, minutes: 75, done: ['풋워크'] });
    var bar = BM.views.log.quickFillBar(barState([prev], null));
    eq((bar.match(/class="quickfill__btn/g) || []).length, 1, '큰 단추 하나');
    includes(bar, '지난 운동 그대로 채우기', '문구 그대로');
    excludes(bar, '빈모습', '빈 문구 없음');
  });

  test('12-13 일지: 첫 저장 직후(지난 운동 없음)에도 작은 줄만', function () {
    var today = rec(U.ymd(), { cond: 6, minutes: 80, done: ['스트록'] });
    var bar = BM.views.log.quickFillBar(barState([today], today));
    eq((bar.match(/class="quickfill__btn/g) || []).length, 0, '큰 단추 없음');
    includes(bar, 'data-act="quick-fill-last"', '방금 기록 이어 쓰기만');
    includes(bar, 'quickfill__alt', '작은 줄');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
