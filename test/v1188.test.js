/* ============================================================
 * test/v1188.test.js — bm-v1.189.0
 *   🚀 앱 전체 렉 줄이기 · 🎥 영상 자세 비교 걷어내기 · 🧵 새 스트링 '에메랄드 나노'
 *
 * 승우 님 제보(2026-12-15 09시)
 *   · "앱 자체가 렉이 많이 걸려" · "앱이 너무 무거워 진거 같아" · "안움직여지고 느려"
 *   · "빼자" — 일지 & AI 의 '영상 자세 비교' 기능 제거
 *   · 아침 구상 2순위 — 새 거트 '에메랄드 나노(emerald_nano)' 2❤ 레어 · 98품목 가격표
 *
 *  1) 3D 루프 — 화면 밖·숨은 탭에서는 그리지 않는다(IntersectionObserver + visibilitychange)
 *  2) 3D 픽셀비율 상한 1.5 · 쉬는 동안 3D 100ms · 2D 라켓 60ms
 *  3) 머리줄·잔여 띠·동호인 카드의 backdrop-filter 제거(스크롤마다 다시 계산되던 비용)
 *  4) 커뮤니티 글 목록은 글자(HTML)가 달라졌을 때만 다시 그린다
 *  5) 패널이 닫혔는데 body.no-scroll 이 남아 페이지가 굳는 일을 막는 안전망
 *  6) 영상 자세 비교 — 파일·스크립트·캐시·입구·스타일·CSP 권한까지 모두 제거
 *  7) 에메랄드 나노 — 2❤ 레어 · 짙은 에메랄드 · 98품목 · 서버 가격표 1:1 · 폰 바탕화면 팔레트
 *  8) 공유 카드 4줄 — 빈 줄은 그리지 않고, 카드와 버스트 영상이 같은 목록(lineListOf)을 쓴다
 *  9) 버전 — sw · app · push · 3D rev · 스타일 캐시 · TWA · 테스트 목록
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }

  /* =========================================================
   * 1. 3D 루프 — 화면에 보일 때만 돈다
   * ========================================================= */

  test('v1.188 렉: 3D 쇼룸은 화면 밖·숨은 탭에서 프레임 루프를 멈춘다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racket3d.js');
    includes(js, 'function onScreenNow()', '보이는지 확인하는 함수');
    includes(js, "if (typeof document !== 'undefined' && document.hidden) return false;", '숨은 탭은 안 그림');
    includes(js, 'if (!visibleFlag) return false;', '화면 밖(IntersectionObserver)도 안 그림');
    includes(js, 'visIO = new root.IntersectionObserver', '캔버스가 화면에 들어오는지 관찰');
    includes(js, "document.addEventListener('visibilitychange'", '앱으로 돌아오면 다시 그림');
    includes(js, 'if (!onScreenNow()) {', '루프 첫머리에서 멈춤');
    includes(js, 'pauseTimer = setTimeout(function () { pauseTimer = 0; if (alive) loop(); }, 400);',
      '멈춘 동안 0.4초에 한 번만 다시 볼지 확인(스스로 이어짐)');
    includes(js, 'function resume()', '다시 시작하는 길');
    /* 멈춘 채로 남지 않게 — 캔버스가 사라지면 관찰도 정리 */
    includes(js, 'if (visIO) { try { visIO.disconnect(); }', '정리');
  });

  test('v1.188 렉: 3D 픽셀비율 상한 1.5 · 쉬는 동안 그리는 간격을 늘렸다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racket3d.js');
    includes(js, 'var dprCap = (opts.dpr == null) ? 1.5 :', '기본 픽셀비율 상한 1.5(전 2)');
    includes(js, 'var idleGap = setScene ? 40 : 100;', '쉬는 동안 100ms(10fps) · 세트 연출 40ms');
    /* 스매시·모션 동안은 예전처럼 매 프레임 */
    includes(js, 'var busy = smashOn || motionOn || (Date.now() - lastMove < 2000);', '바쁠 때는 그대로');
  });

  test('v1.188 렉: 2D 라켓도 화면 밖·숨은 탭에서 멈추고, 쉬는 동안 60ms', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'function onScreenNow()', '보이는지 확인');
    includes(js, 'if (!onScreenNow()) {', '루프 첫머리에서 멈춤');
    includes(js, 'now - lastPaint > (animate ? 50 : 60)', '쉬는 동안 60ms(전 42ms)');
    includes(js, "document.addEventListener('visibilitychange'", '돌아오면 다시 그림');
  });

  test('v1.188 렉: 스크롤마다 다시 계산되던 backdrop-filter 를 걷어냈다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    /* 머리줄 — 스크롤하는 내내 뒤 화면을 흐리던 장본인 */
    var hdr = css.slice(css.indexOf('/* ---------- ③ 고정 바 — 뒤가 비치지 않게 ---------- */'));
    includes(hdr.slice(0, 900), 'background: var(--bg);', '머리줄은 불투명 한 장');
    includes(hdr.slice(0, 900), 'backdrop-filter: none;', '머리줄은 흐림 없이');
    includes(css, '.netbar__t', '잔여 띠 규칙은 그대로(문구·버튼)');
    /* 남은 흐림은 모달 배경·작은 컨트롤뿐 — 큰 판(카드·시트 본문·하단 독)에는 없다 */
    var big = css.match(/\.nearact \{[^}]*\}/);
    ok(big && big[0].indexOf('backdrop-filter: none') > 0, '동호인 카드도 흐림 없음');
    var sheetBody = css.match(/\.sheet__body \{[^}]*\}/);
    ok(sheetBody && sheetBody[0].indexOf('backdrop-filter') < 0, '시트 본문에는 흐림 없음');
  });

  /* =========================================================
   * 2. 다시 그리기 줄이기 · 페이지가 굳지 않게
   * ========================================================= */

  test('v1.188 렉: 커뮤니티 글 목록은 글자가 달라졌을 때만 다시 그린다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/community.js');
    includes(js, 'var postsHtmlLast = null;', '마지막으로 그린 HTML 기억');
    includes(js, 'var nextHtml = postsHtml(state);', '새 HTML 만들고');
    includes(js, 'if (nextHtml !== postsHtmlLast) {', '달라졌을 때만');
    includes(js, 'region.innerHTML = nextHtml;', '그때 갈아끼움');
    /* 화면을 새로 그리면 기억도 비운다 */
    includes(js, 'postsHtmlLast = null;', '마운트 때 초기화');
  });

  test('v1.188 굳음: 패널이 닫혔는데 no-scroll 이 남으면 스스로 푼다', function () {
    if (!hasNode) return;
    var js = readRoot('app.js');
    includes(js, 'function releaseStuckNoScroll()', '안전망');
    includes(js, "var OVERLAY_SEL = '#sheet, #sbfull, #letterfly, #reportPanel, #beginnerPanel, #gympage, .bgp.is-on, .sheet.is-on';",
      '패널 목록');
    includes(js, 'if (document.querySelector(OVERLAY_SEL)) return false;', '패널이 떠 있으면 잠금 유지');
    includes(js, "window.addEventListener('hashchange', function () { releaseStuckNoScroll(); });", '탭을 옮길 때도 확인');
    includes(js, 'releaseStuckNoScroll();', '돌아올 때 확인');
  });

  /* =========================================================
   * 3. 영상 자세 비교 — 기능째 제거
   * ========================================================= */

  test('v1.188 자세 비교 제거: 파일·스크립트·캐시 목록에서 사라졌다', function () {
    if (!hasNode) return;
    ok(!exists('js/pose.js'), 'js/pose.js 없음');
    excludes(readRoot('index.html'), 'js/pose.js', 'index.html 스크립트 없음');
    excludes(readRoot('sw.js'), "'./js/pose.js'", '서비스워커 캐시 목록 없음');
    excludes(readRoot('test/run.js'), 'js/pose.js', '테스트 로드 목록 없음');
  });

  test('v1.188 자세 비교 제거: 일지 화면에 입구·연결이 없고 코트 도구는 한 칸', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    excludes(log, 'open-pose', '버튼 없음');
    excludes(log, 'BM.pose', '패널 연결 없음');
    includes(log, "data-act=\"open-scoreboard\"", '점수판은 그대로');
    var css = readRoot('styles.css');
    excludes(css, '.pose__', '전용 스타일 없음');
    excludes(css, '.posep', '전용 패널 스타일 없음');
    excludes(css, 'poseSpin', '전용 애니메이션 없음');
    includes(css, '.courttools { display: grid; grid-template-columns: 1fr;', '코트 도구 한 칸');
  });

  test('v1.188 자세 비교 제거: 바깥 스크립트·WASM 허용도 함께 닫았다', function () {
    if (!hasNode) return;
    var index = readRoot('index.html');
    var csp = index.slice(index.indexOf('Content-Security-Policy'), index.indexOf('>', index.indexOf('Content-Security-Policy')));
    excludes(csp, 'cdn.jsdelivr.net', '바깥 코드 허용 없음');
    excludes(csp, 'storage.googleapis.com', '모델 파일 허용 없음');
    excludes(csp, "'wasm-unsafe-eval'", 'WASM 실행 허용 없음');
    includes(csp, "script-src 'self'", '스크립트는 우리 파일만');
    includes(csp, "object-src 'none'", 'object 잠금은 그대로');
  });

  /* =========================================================
   * 4. 새 스트링 에메랄드 나노
   * ========================================================= */

  test('v1.188 에메랄드 나노: 스트링 16번째 · 짙은 에메랄드 · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var it = RC.itemOf('string', 'emerald_nano');
    ok(!!it, '파츠 실재');
    eq(it.name, '에메랄드 나노', '이름');
    eq(it.color, '#28b884', '대표색');
    eq(it.heart, 2, '하트 2개');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.finish, 'nano', '3D 나노 코팅 마감');
    eq(RC.priceOf('string', 'emerald_nano'), 2, '가격 2❤');
    includes(it.note || '', '에메랄드', '특징 한 줄');
    /* 레전드(스타라이트)는 맨 끝 그대로 — 새 파츠는 그 앞 */
    var ids = RC.itemsOf('string').map(function (x) { return x.id; });
    eq(ids.length, 16, '스트링 16종');
    eq(ids[ids.length - 1], 'starlight', '레전드는 맨 끝');
    eq(ids[ids.length - 2], 'emerald_nano', '그 바로 앞');
    /* 기본은 잠김(하트로 열기) · 무료 파츠는 그대로 */
    ok(!it.free, '기본 잠김');
    eq(RC.itemsOf('string').filter(function (x) { return x.free; }).length, 1, '무료 거트는 하나 그대로');
  });

  test('v1.188 에메랄드 나노: 98품목 · 3D 재질 · 폰 바탕화면 팔레트까지', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var total = Object.keys(RC.PARTS).reduce(function (n, k) { return n + RC.itemsOf(k).length; }, 0) +
      Object.keys(RC.BODIES).length;
    eq(total, 105, '앱 105품목');
    var js3d = readRoot('js/racket3d.js');
    includes(js3d, "var nano = finish === 'nano' && !loose;", '3D 나노 재질 분기');
    includes(js3d, 'mat.roughness = 0.30;', '매끈한 광택');
    var wp = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(wp, 'STRINGS.put("emerald_nano", 0xFF28B884)', '바탕화면 색');
    includes(wp, '{"emerald_nano", "에메랄드 나노"}', '바탕화면 이름');
    var sql = readRoot('supabase/heart-rpc-v1.214-all.sql');
    includes(sql, "when 'string:emerald_nano' then 2", '서버 가격 2❤');
    includes(sql, '105품목', '품목 수 표기');
    /* 앱과 서버 가격표가 1:1 */
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (x) { app[slot + ':' + x.id] = x.heart == null ? 0 : x.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    var body = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/)[0];
    var db = {};
    (body.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var m = line.match(/when '([^']+)'\s+then (\d+)/);
      db[m[1]] = Number(m[2]);
    });
    eq(Object.keys(db).length, 105, '서버 98품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k); });
    /* 공개 저장소에 민감값 없음 */
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(sql, n, n + ' 없음'); });
  });

  /* =========================================================
   * 5. 공유 카드 4줄 — 한곳에서 다듬는다
   * ========================================================= */

  test('v1.188 카드 4줄: 빈 줄·공백 줄은 그리지 않고 4줄에서 멈춘다', function () {
    var SC = BM.sharecard;
    eq(SC.MAX_LINES, 4, '최대 4줄');
    SC._setState({
      mode: 'today', design: 'smash', ratio: 'feed', shade: 'none', bg: 'court',
      phrase: '셔틀릭스', phraseSize: 2, photo: null,
      lines: [
        { text: '오늘은 풋워크 3시간', size: 3 },
        { text: '   ', size: 3 },
        { text: '12월 첫 스매시', size: 4 },
        { text: '다섯째 줄은 넘침', size: 4 }
      ]
    });
    var list = SC.lineListOf();
    eq(list.length, 4, '넘치는 줄은 잘림(첫 줄 + 3줄)');
    eq(list[0].text, '셔틀릭스', '첫 줄은 카드 문구');
    eq(list[1].text, '오늘은 풋워크 3시간', '둘째 줄');
    eq(list[2].text, '12월 첫 스매시', '빈 줄은 건너뜀');
    ok(list.every(function (l) { return String(l.text).trim() === l.text && l.text.length > 0; }), '앞뒤 공백·빈 줄 없음');
    /* 카드와 버스트 영상이 같은 목록을 씁니다 */
    var src = readRoot('js/sharecard.js');
    includes(src, 'phrases: lineListOf()', '카드·영상 공통 목록');
    includes(readRoot('js/sharevideo.js'), 'phrases: s.phrases || null,', '영상은 그 목록을 받아 씀');
    /* 특대 크기는 4단 중 마지막 */
    eq(SC.LINE_SIZES.length, 4, '크기 4단');
    eq(SC.lineSizeById(4).id, 4, '특대');
    ok(SC.sizeK(4) > SC.sizeK(1), '특대가 가장 큼');
  });

  test('v1.188 카드 4줄: 저장된 옛 값·깨진 값도 안전하게 되살린다', function () {
    var SC = BM.sharecard;
    var out = SC.linesOf({ lines: [{ t: '  첫 줄  ', s: 2 }, { text: '', size: 3 }, { text: '둘째', s: 99 }, null] });
    eq(out.length, 2, '빈·깨진 값은 걷어냄');
    eq(out[0].text, '첫 줄', '앞뒤 공백 정리');
    eq(out[1].size, SC.LINE_SIZES[SC.DEFAULT_LINE_SIZE - 1].id, '모르는 크기는 기본값');
    eq(SC.linesOf(null).length, 0, '값이 없어도 멈추지 않음');
    eq(SC.linesOf({ lines: 'oops' }).length, 0, '깨진 형식도 멈추지 않음');
  });

  /* =========================================================
   * 6. 버전
   * ========================================================= */

  test('v1.188 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · 테스트 목록', function () {
    if (!hasNode) return;
    var sw = readRoot('sw.js'), app = readRoot('app.js'), index = readRoot('index.html');
    includes(sw, "var VERSION = 'bm-v1.215.0'", 'sw.js');
    includes(app, "version: 'v1.215.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.215.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.215.0'", '3D 모듈');
    includes(index, 'styles.css?v=20261222-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.215.0', 'TWA 이름');
    eq(twa.appVersion, '1.215.0', 'TWA appVersion');
    eq(twa.appVersionCode, 210, 'TWA 코드(직전 183 + 1)');
    includes(readRoot('test/run.js'), 'test/v1188.test.js', '테스트 목록에 등록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
