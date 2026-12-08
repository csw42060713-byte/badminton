/* ============================================================
 * test/ux1206-0600.test.js — 12-06 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 코트 점수판 — 가로 보기에서 위 설정 줄(21·25점제 · 단식/복식 · 이름 고르기 ·
 *      규칙 안내)이 그대로 펼쳐져 점수 카드가 50px로 눌리던 문제.
 *      → 가로 보기에서는 설정을 한 줄 요약으로 자동으로 접고, 다시 펼 수 있게.
 *   2) 코트 점수판 — 25점제·단식/복식·가로 보기·이름 고르기를 누를 때마다
 *      다이얼로그 전체를 갈아끼워(outerHTML) 연속 터치에서 깜박이던 문제.
 *      → 바뀐 구역만(버튼 켜짐·이름 칸·카드 자리·틀 클래스) 그 자리에서 갱신.
 *   3) 배드민턴 AI → 자세히 보기 — 진단 목록·상세 카드·추천 드릴 1번에 같은
 *      '스매시 타점·점프 힘' 설명이 겹쳐 스크롤이 길던 문제.
 *      → 목록은 1~2줄 핵심, 카드 겉면은 '오늘 이렇게' 한 줄, 점검 순서·드릴·근거는 한 접기.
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

  function SB() { return BM.scoreboard; }

  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  function logState(an) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: { log: { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: [], note: '스매시가 자꾸 뜨고 네트에 걸렸다' } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '승우'
    });
  }

  /* =========================================================
   * 1. 가로 보기 — 설정 접기 기본값
   * ========================================================= */
  test('12-06 점수판: 가로 보기는 설정을 접고, 세로는 펼친 채로 연다', function () {
    var port = BM.views.log.scoreboardHtml(SB().create(), { land: false });
    var land = BM.views.log.scoreboardHtml(SB().create(), { land: true });
    excludes(port, 'is-fold', '세로는 접지 않음');
    includes(land, 'is-fold', '가로는 접힘');
    includes(port, 'data-sb-view="port"', '세로 표시');
    includes(land, 'data-sb-view="land"', '가로 표시');
    /* 설정 토글은 '설정 한 줄' 하나 — 2026-12-08에 헤더 아이콘 버튼을 없앴습니다 */
    excludes(port, 'class="sbfull__fold"', '헤더 접기 버튼 없음');
    includes(port, 'aria-label="코트 점수판 설정 접기"', '세로: 접기 안내');
    includes(land, 'aria-label="코트 점수판 설정 펴기"', '가로: 펴기 안내');
    includes(land, 'class="sbfull__cfgsum" data-sb-fold aria-expanded="false"', '가로: 접힌 줄이 펴기 토글');
    includes(port, 'class="sbfull__cfgsum" data-sb-fold aria-expanded="true"', '세로: 펼친 줄이 접기 토글');
  });

  test('12-06 점수판: opts.fold 로 접기/펴기를 직접 정할 수 있다', function () {
    var open = BM.views.log.scoreboardHtml(SB().create(), { land: true, fold: false });
    var fold = BM.views.log.scoreboardHtml(SB().create(), { land: false, fold: true });
    excludes(open, 'is-fold', '가로라도 펼 수 있음');
    includes(fold, 'is-fold', '세로라도 접을 수 있음');
    includes(open, 'aria-label="코트 점수판 설정 접기"', '펼친 채 열면 접기 토글');
  });

  test('12-06 점수판: 접힌 줄에 지금 설정(점수제·종목·이름)이 보인다', function () {
    var st = SB().create({ type: '복식', partner: '민호', rival: '지호', rival2: '민수' });
    var html = BM.views.log.scoreboardHtml(st, { land: true });
    var sum = html.slice(html.indexOf('sbfull__cfgsum'), html.indexOf('sbfull__cfg"'));
    includes(sum, '21점제', '점수제');
    includes(sum, '복식', '종목');
    includes(sum, '파트너 민호', '파트너 이름');
    includes(sum, '상대 지호·민수', '상대 이름');
    var single = BM.views.log.scoreboardHtml(SB().create({ type: '단식' }), { land: true });
    excludes(single, '파트너 ', '단식에는 파트너 칸 없음');
  });

  test('12-06 점수판: 설정 구역이 접기 한 덩이로 묶여 있다', function () {
    var html = BM.views.log.scoreboardHtml(SB().create());
    includes(html, 'data-sb-cfg', '설정 덩이');
    includes(html, 'data-sb-modes', '점수제·종목 구역');
    includes(html, 'data-sb-teams', '이름 칸 구역');
    includes(html, 'data-sb-board', '점수 카드 구역');
    /* 세 구역이 설정 덩이 안에 — 접으면 함께 내려갑니다 */
    var cfg = html.slice(html.indexOf('data-sb-cfg'), html.indexOf('data-sb-board'));
    includes(cfg, 'data-sb-modes', '설정 안: 점수제·종목');
    includes(cfg, 'data-sb-teams', '설정 안: 이름');
    includes(cfg, 'data-sb-state', '설정 안: 규칙 안내 줄');
  });

  test('12-06 점수판: 접힌 설정 줄은 접근성 이름과 펼침 상태를 함께 알린다', function () {
    var land = BM.views.log.scoreboardHtml(SB().create(), { land: true });
    includes(land, 'data-sb-fold aria-expanded="false"', '접힘 → 펼 수 있음');
    var port = BM.views.log.scoreboardHtml(SB().create(), { land: false });
    includes(port, 'data-sb-fold aria-expanded="true"', '펼침 → 접을 수 있음');
    includes(port, 'aria-label="코트 점수판 설정 접기"', '줄 자체의 이름');
    includes(land, 'aria-label="코트 점수판 설정 펴기"', '접힌 줄의 이름');
  });

  /* =========================================================
   * 2. 부분 갱신 — 다이얼로그 전체를 갈아끼우지 않는다
   * ========================================================= */
  test('12-06 부분 갱신: 점수제·종목·코트 교대·가로 보기도 그 자리에서만 고친다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    ['function paintSegs(', 'function paintTeams(', 'function paintBoard(', 'function paintSwap(',
      'function paintFold(', 'function paintOrient('].forEach(function (fn) {
      includes(src, fn, fn + ' 있음');
    });
    /* 점수제·종목·교대·가로 보기 블록 안에서는 repaint() 를 부르지 않습니다 */
    ['[data-sb-mode-val]', '[data-sb-type-val]', '[data-sb-rotate]', '[data-sb-swap]', '[data-sb-pick]'].forEach(function (key) {
      var at = src.indexOf("closest('" + key + "')");
      ok(at > 0, key + ' 배선');
      var block = src.slice(at, at + 520);
      excludes(block, 'repaint();', key + ' → 전체 다시 그리지 않음');
    });
    includes(src, 'paintSegs(modeHost)', '점수제 → 버튼 표시만');
    includes(src, 'paintTeams(typeHost)', '종목 → 이름 칸만');
    includes(src, 'paintSwap(node.querySelector', '교대 → 카드 자리만');
    includes(src, 'paintOrient(node.querySelector', '가로 보기 → 틀 클래스와 카드 배치만');
    includes(src, 'paintTeams(node.querySelector', '이름 고르기 → 칸만');
  });

  test('12-06 부분 갱신: 득점·되돌리기는 여전히 숫자만 (예전 약속 그대로)', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    ['[data-sb-point]', '[data-sb-undo]', '[data-sb-reset]', '[data-sb-next]'].forEach(function (key) {
      var at = src.indexOf("closest('" + key + "')");
      ok(at > 0, key + ' 배선');
      var block = src.slice(at, at + 420);
      includes(block, 'paintScores(', key + ' → 숫자만');
      excludes(block, 'repaint();', key + ' → 전체 다시 그리지 않음');
    });
    /* 카드 두 장 자리 바꾸기는 DOM 맞바꾸기 — 다시 그리지 않음 */
    includes(src, 'box.insertBefore(cards[1], cards[0])', '교대는 노드 자리만 바꿈');
  });

  test('12-06 부분 갱신: 버튼 켜짐은 클래스·aria-pressed 를 그대로 고친다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    var at = src.indexOf('function paintSegs(');
    ok(at > 0, 'paintSegs');
    var block = src.slice(at, src.indexOf('function paintTeams(', at));
    includes(block, "classList.toggle('is-on', on)", '켜짐 표시');
    includes(block, "setAttribute('aria-pressed', pressed)", '눌림 상태');
    excludes(block, 'innerHTML', '버튼 노드는 그대로');
  });

  /* =========================================================
   * 3. 스매시 타점·점프 힘 — 진단은 1~2줄, 상세는 한 접기
   * ========================================================= */
  test('12-06 스매시: 진단 목록은 1~2줄 핵심 문장으로 줄어든다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: [], note: '스매시가 자꾸 뜨고 네트에 걸렸다' });
    var g = an.smashPoint;
    ok(g.short, '짧은 진단 문장 있음');
    ok(g.short.length <= 90, '두 줄 안: ' + g.short.length + '자');
    includes(g.short, '① 타점', '① 타점');
    includes(g.short, '② 다리 점프 힘', '② 점프 힘');
    var row = an.insights.filter(function (i) { return i.label === '스매시 타점·점프 힘'; })[0];
    ok(row, '진단에 한 줄');
    eq(row.detail, g.short, '진단은 짧은 문장을 씁니다');
    ok(row.detail.length < g.brief.length, '예전 긴 문장보다 짧다');
    /* 지친 날은 ②부터 — 짧은 문장에도 남습니다 */
    var knee = analyze({ cond: 6, intensity: 9, minutes: 60, weakness: ['스매시'], pain: ['무릎'] }).smashPoint;
    includes(knee.short, '②부터', '지친 날 ②부터');
  });

  test('12-06 스매시: 카드 겉면은 제목 + 오늘 이렇게 한 줄만', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    var start = html.indexOf('data-smash-point=');
    ok(start > 0, '카드 있음');
    var card = html.slice(start, html.indexOf('</div>', html.indexOf('data-fold="smash-point"')) + 6);
    var head = html.slice(start, html.indexOf('<details', start));
    var headText = plain(head).trim();
    ok(headText.length <= 220, '겉면 글자 ' + headText.length + '자 — 짧게');
    includes(headText, '스매시 타점·점프 힘', '제목');
    includes(headText, '오늘 이렇게', '한 줄 처방');
    excludes(headText, '왜 이 순서인가', '이유 문장은 접힘 안');
    includes(card, 'data-fold="smash-point"', '한 접기');
    eq((html.match(/data-smash-point=/g) || []).length, 1, '카드 1개');
  });

  test('12-06 스매시: 점검 순서·드릴·근거는 접힘 안에 그대로 있다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    var at = html.indexOf('data-fold="smash-point"');
    var body = html.slice(at);
    includes(body, '코트에서 이 순서로 점검', '접힌 줄 이름');
    includes(body, '① 타점 → ② 점프 힘', '한 줄 요약');
    includes(body, '드릴 3개', '드릴 개수');
    includes(body, '① 타점 위치', '① 점검');
    includes(body, '② 다리 점프 힘', '② 점검');
    includes(body, '타점 되찾기 드릴', '드릴 소제목');
    includes(body, '타점 잡기', '드릴 이름');
    includes(body, '왜 이 순서인가', '이유');
    includes(body, 'Towler 2023', '근거 한 줄');
    /* 접힌 채로 열리므로 화면을 바로 잡아먹지 않습니다 */
    excludes(body.slice(0, body.indexOf('<div class="fold__body">')), 'open', '기본은 접힘');
  });

  test('12-06 스매시: 접힌 카드가 예전보다 짧아 스크롤이 줄어든다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    var at = html.indexOf('data-smash-point=');
    var head = plain(html.slice(at, html.indexOf('<details', at))).trim();
    var full = plain(html.slice(at, html.indexOf('</details>', at))).replace(/\s+/g, ' ').trim();
    ok(head.length * 3 < full.length, '겉면 ' + head.length + '자 / 접힘 포함 ' + full.length + '자');
    includes(full, 'Towler 2023', '접히면 근거는 뒤로');
  });

  test('12-06 스매시: 꺼진 날에는 카드도 짧은 문장도 없다', function () {
    var off = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['헤어핀'], note: '가벼운 스트록' });
    eq(off.smashPoint.short, '', '짧은 문장 없음');
    var html = BM.views.log.render(logState(off));
    excludes(html, 'data-smash-point', '카드 없음');
    excludes(plain(html), '코트에서 이 순서로 점검', '접힌 줄 없음');
  });

  /* =========================================================
   * 4. 버전 · 파일
   * ========================================================= */
  test('12-06 미리보기: 점수판 접기 CSS 가 스타일시트에 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    /* 2026-12-08 저녁 점검 — 헤더 접기 아이콘을 없애고 '설정 한 줄'이 유일한 토글이 됩니다 */
    includes(css, '.sbfull__cfgsum', '설정 한 줄(유일한 토글)');
    includes(css, '.sbfull__cfgsum[aria-expanded="true"] .sbfull__cfgsum-b .ico', '펼침/접힘 화살표');
    includes(css, '.sb--full.is-fold .sbfull__cfg { display: none; }', '접으면 설정 숨김');
    includes(css, '.sb--full.is-fold .sb__card .sb__num', '접힌 만큼 숫자 크게');
    includes(css, '.fold--smash', '스매시 접기');
    excludes(css, '.sbfull__fold', '중복되던 헤더 접기 버튼은 없앰');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
