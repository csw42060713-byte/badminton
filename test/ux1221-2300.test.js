/* ============================================================
 * test/ux1221-2300.test.js — bm-v1.214.0 (2026-12-21 23:30 · 긴급 UX/버그 수정)
 *
 *   승우 님 제보: "바탕화면창이 안 떠" · "웹에서 누르는 버튼이 없어"
 *     1) 커스텀 라켓 시트 — 폰 바탕화면 카드를 '저장·공유' 접힘 안에서 꺼내
 *        3D 쇼룸 바로 아래(게임 버튼 아래)에 늘 노출. 접힘을 열지 않아도
 *        「📱 폰 바탕화면으로 설정하기」 단추가 바로 보이고, 웹(PC·아이폰·데스크톱 모드)에서도
 *        숨기지 않습니다. 웹에서는 컴팩트한 카드(주 단추 + 안내 + 링크 줄)로 다듬음.
 *     2) [data-rk-wallpaper] 안내 — 앱 밖(웹)에서는 intent:// 를 쏜 것만으로 성공처럼 말하지 않고
 *        "배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요".
 *     3) wp.html — 새 앱 스킴 shuttlixwp:// + intent(scheme=shuttlixwp, package=com.shuttlix.wallpaper),
 *        「라켓 코드 복사」 버튼(성공 피드백), 「배경화면 앱(v2.2) 받기」 링크, 옛 shuttlix:// 보조 안내, XSS 방지.
 *     4) 버전 동기화 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 ·
 *        styles.css?v=20261222-3 · TWA 1.214.0(207) · README · 테스트 목록.
 *
 *   실행: node test/run.js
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

  function RC() { return BM.racketcustom; }
  function countOf(s, needle) { return String(s).split(needle).length - 1; }

  var APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk';

  function stateOf(custom) {
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      theme: { theme: 'th_def', avatar: '🏸', role: 'club', gear: { custom: custom || {} } },
      gear: { custom: custom || {} }
    };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: { records: [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '', pro: {} } },
      ui: { tab: 'log', lastSavedLog: null },
      routine: {}, routinePref: false, stats: {}
    };
  }

  function withEnv(fn) {
    var W = BM.wallpaper;
    var oldApp = W.appEnv, oldUA = root.navigator;
    try { return fn(W); } finally {
      W.appEnv = oldApp;
      if (oldUA === undefined) { try { delete root.navigator; } catch (e) { root.navigator = undefined; } }
      else root.navigator = oldUA;
    }
  }

  /* =========================================================
   * ① 시트 — 접힘 밖, 3D 쇼룸 바로 아래
   * ========================================================= */

  test('12-21 23시 라켓: 폰 바탕화면 카드는 저장·공유 접힘 밖 — 3D 쇼룸 바로 아래(접힘을 열지 않아도 보임)', function () {
    var html = RC().sheetBody(stateOf({}));
    var i3d = html.indexOf('data-rk-3d');
    var iWall = html.indexOf('class="rkwp"');
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    ok(i3d >= 0 && iWall > i3d, '3D 쇼룸 다음');
    ok(iWall < iShare, '저장·공유 접힘보다 위(밖)');
    ok(iShare < iPick, '접힘 뒤에 파츠 고르기');
    ok(html.indexOf('</div><div class="rkwp"') > 0, '3D 쇼룸 상자 바로 뒤 별도 카드');
    eq(countOf(html, 'class="rkwp"'), 1, '폰 바탕화면 카드는 한 곳에만(중복 렌더링 없음)');
    excludes(html.slice(iShare, iPick), 'data-rk-wallpaper="1"', '접힘 안에는 바탕화면 단추가 없다');
    excludes(html.slice(iShare, iPick), 'class="rkwp"', '접힘 안에 카드 중복 없음');
    includes(html, 'data-rk-wp-env="web"', '웹 환경 표시(컴팩트 스타일용)');
  });

  test('12-21 23시 라켓: 주 단추는 웹에서도 hidden 없이 바로 누를 수 있다 — PC·아이폰에서도 안내로 이어짐', function () {
    var html = RC().sheetBody(stateOf({}));
    var tag = (html.match(/<button[^>]*data-rk-wallpaper="1"[^>]*>/) || [''])[0];
    ok(tag.length > 0, '주 단추 태그');
    excludes(tag, 'hidden', '웹에서도 숨기지 않는다');
    includes(html, '📱 폰 바탕화면으로 설정하기', '단추 이름');
    /* 앱 안에서는 예전처럼 제목·다시 고르기·터치 칩·앱 설정 열기까지 전부 노출 */
    withEnv(function (W) {
      W.appEnv = function () { return true; };
      var app = RC().sheetBody(stateOf({}));
      includes(app, 'data-rk-wp-env="app"', '앱 환경 표시');
      excludes(app, 'class="rkwp__re" hidden', '다시 고르기 보임');
      excludes(app, 'class="rkwp__taps" role="group" aria-label="바탕화면을 터치하면" hidden', '터치 칩 보임');
      excludes(app, 'class="rkwp__link" hidden', '앱 설정 열기 보임');
      excludes(app, 'data-rk-wallpaper="1" hidden', '주 단추 보임');
    });
    /* 웹에서는 앱 전용 줄만 숨긴다(기존 v1.124 규칙 보존) */
    withEnv(function (W) {
      W.appEnv = function () { return false; };
      var web = RC().sheetBody(stateOf({}));
      includes(web, 'class="rkwp__re" hidden', '다시 고르기 숨김');
      includes(web, 'class="rkwp__taps" role="group" aria-label="바탕화면을 터치하면" hidden', '터치 칩 숨김');
      includes(web, 'class="rkwp__link" hidden', '앱 설정 열기 숨김');
    });
  });

  test('12-21 23시 라켓: 안드로이드 웹에서는 「라켓 코드 복사」·「배경화면 앱 받기」 링크가 보인다', function () {
    withEnv(function (W) {
      W.appEnv = function () { return false; };
      root.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' };
      var html = RC().sheetBody(stateOf({}));
      var codeTag = (html.match(/<button[^>]*data-rk-wallpaper-code="1"[^>]*>/) || [''])[0];
      ok(codeTag.length > 0, '코드 복사 단추');
      excludes(codeTag, 'hidden', '안드로이드 웹에서 코드 복사 보임');
      includes(html, '라켓 코드 복사', '단추 이름');
      includes(html, 'data-rk-wp-env="web"', '웹 카드');
      var apkTag = (html.match(/<a[^>]*rkwp__link--apk[^>]*>/) || [''])[0];
      ok(apkTag.length > 0, '앱 받기 링크');
      excludes(apkTag, 'hidden', '안드로이드 웹에서 앱 받기 링크 보임');
      includes(apkTag, APK_URL, '통합 앱(vc216) 받기 주소');
      includes(html, '통합 앱 받기', '링크 이름');
      includes(html, 'rkwp__links', '링크 줄');
    });
  });

  test('12-21 23시 라켓: 웹 카드는 컴팩트 — 제목 줄을 숨기고 안내·링크 글씨를 줄인다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rkwp[data-rk-wp-env="web"] { padding: 9px 11px 6px; border-radius: 14px; }', '웹 카드 여백 축소');
    includes(css, '.rkwp[data-rk-wp-env="web"] .rkwp__top { display: none; }', '웹에서는 제목 줄 숨김');
    includes(css, '.rkwp__links {', '링크 한 줄');
    includes(css, '.rkwp__links .rkwp__link { margin: 0; }', '링크 정렬');
    includes(css, '.rkwp {\n  margin: 0; padding: 10px 12px 8px; border-radius: 16px;', '그리드 안 카드 여백');
  });

  test('12-21 23시 라켓: 저장·공유 접힘 요약은 자랑 카드·인스타 공유 카드만 — 폰 배경화면 문구 제거', function () {
    var html = RC().sheetBody(stateOf({}));
    includes(html, '자랑 카드 · 인스타 공유 카드', '요약 한 줄');
    excludes(html, '자랑 카드 · 인스타 공유 카드 · 폰 배경화면', '폰 배경화면 문구 없음');
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    var fold = html.slice(iShare, iPick);
    includes(fold, 'data-rk-brag="1"', '자랑 카드는 접힘 안');
    includes(fold, 'data-rk-poster-save="1"', '9:16 저장은 접힘 안');
    excludes(fold, 'class="rkwp"', '바탕화면 카드는 접힘 밖');
  });

  /* =========================================================
   * ② 클릭 안내 — 웹에서는 솔직하게
   * ========================================================= */

  test('12-21 23시 안내: 웹 클릭 토스트는 성공처럼 말하지 않고 코드 복사·앱 받기를 안내한다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, '배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요', '솔직한 웹 안내');
    includes(js, "closest('[data-rk-wallpaper]')", '누름 처리 유지');
    includes(js, 'BM.wallpaper.apply', '모듈 연결 유지');
    includes(js, 'wpInAppClick', '앱 안/밖 구분');
    includes(js, 'BM.wallpaper.appEnv', 'appEnv 판별');
    includes(js, "'셔틀릭스 앱에서 바탕화면을 확인해 주세요'", '앱 안 안내는 그대로');
    includes(js, "'안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요'", 'PC·아이폰 안내는 그대로');
  });

  /* =========================================================
   * ③ wp.html — shuttlixwp:// + intent + 코드 복사 + 앱 받기
   * ========================================================= */

  test('12-21 23시 wp.html → v1.222.0: 통합 앱 스킴 shuttlix:// + intent(io.github.csw42060713_byte.badminton) 로 갱신', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    includes(wp, "'shuttlix://wallpaper?'", '통합 앱 스킴');
    includes(wp, "'intent://wallpaper?'", 'intent 주소');
    includes(wp, 'scheme=shuttlix;package=io.github.csw42060713_byte.badminton;', 'intent 스킴·패키지');
    includes(wp, 'intent://wallpaper?c=…&tap=…#Intent;scheme=shuttlix;package=io.github.csw42060713_byte.badminton;end', '기본형 메모');
    includes(wp, 'S.browser_fallback_url=', '앱 없을 때 이 페이지로 돌아옴');
    includes(wp, 'wp=fallback', '되돌아오면 자동 재시도로 무한 반복하지 않음');
    includes(wp, 'go.href = isAndroid ? intent : scheme;', '안드로이드 주 단추는 intent');
    /* 옛 별도 앱(shuttlixwp · com.shuttlix.wallpaper)은 보조 길로만 남긴다 */
    includes(wp, 'legacyScheme', '옛 스킴 변수');
    includes(wp, "'shuttlixwp://wallpaper?'", '옛 스킴은 보조');
    includes(wp, 'com.shuttlix.wallpaper', '옛 앱 패키지 보조');
    includes(wp, '옛 배경화면 앱(v2.2)으로 한 번 더 열기', '옛 앱 시도 안내');
    excludes(wp, "var scheme = 'shuttlixwp://wallpaper", '옛 스킴이 주소가 되지 않는다');
  });

  test('12-21 23시 wp.html: 「라켓 코드 복사」 버튼·성공 피드백 · 「배경화면 앱(v2.2) 받기」 링크', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    includes(wp, 'id="copy"', '코드 복사 버튼');
    includes(wp, '라켓 코드 복사', '버튼 이름');
    includes(wp, "q.get('c')", 'c 파라미터 읽기');
    includes(wp, 'navigator.clipboard.writeText', '클립보드 복사');
    includes(wp, 'execCommand', '옛 브라우저 복사 폴백');
    includes(wp, "copyok.textContent", '복사 성공 피드백(textContent)');
    includes(wp, '라켓 코드를 복사했어요', '성공 문구');
    includes(wp, 'id="apk"', '앱 받기 링크');
    includes(wp, APK_URL, '통합 앱(vc216) 받기 주소');
    includes(wp, '셔틀릭스 통합 앱(v2.2 · vc216) 받기', '링크 이름');
    includes(wp, 'rel="noopener"', '새 창 noopener');
  });

  test('12-21 23시 wp.html: XSS 방지 — innerHTML 없이 textContent 로만 다룬다', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    excludes(wp, 'innerHTML', 'innerHTML 미사용');
    excludes(wp, 'document.write', 'document.write 미사용');
    includes(wp, 'title.textContent', '제목 갱신은 textContent');
    includes(wp, 'desc.textContent', '설명 갱신은 textContent');
    includes(wp, 'copyok.textContent', '복사 안내는 textContent');
    includes(wp, "encodeURIComponent(tap)", 'tap 정리·인코딩');
    includes(wp, "replace(/[^a-z]/gi, '')", 'tap 허용 문자 제한');
    /* 코드는 textarea.value 로만 넣는다 */
    includes(wp, 'codebox.value = c;', '복사 실패 시 textarea 값');
  });

  /* =========================================================
   * ④ 버전 · 보존 · 안전
   * ========================================================= */

  test('12-21 23시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.222.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.222.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.222.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.222.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261224-1', '스타일 캐시');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.222.0', 'TWA 버전');
    eq(twa.appVersionCode, 219, 'TWA 버전 코드(205 + 1)');
    eq(twa.appVersion, '1.222.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.222.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1221-2300.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261222-2', '서비스워커 이력');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.210.0'", '이전 버전 VERSION 없음');
  });

  test('12-21 23시 보존: 107품목·서버 가격표·AI 카드·wallpaper 모듈은 그대로', function () {
    if (!hasNode) return;
    var RC0 = BM.racketcustom;
    var parts = 0;
    Object.keys(RC0.PARTS).forEach(function (s) { parts += RC0.itemsOf(s).length; });
    eq(parts + Object.keys(RC0.BODIES).length, 107, '107품목');
    var sql = readRoot('supabase/heart-rpc-v1.221-all.sql');
    includes(sql, '107품목', '서버 가격표 107품목');
    includes(sql, "when 'stencil:crimson_crest' then 2", '서버 가격표 유지');
    var ai = readRoot('js/ai.js');
    includes(ai, 'smashDefenseGuide', '스매시 수비 가이드 유지');
    includes(ai, 'hipGroinAdductorGuide', '고관절·내전근 가이드 유지');
    var W = BM.wallpaper;
    eq(W.SCHEME, 'shuttlix', '통합 앱 스킴');
    eq(W.PKG, 'io.github.csw42060713_byte.badminton', '통합 앱 패키지');
    eq(W.APK_URL, APK_URL, 'APK 주소 공용 상수');
    var cfg = W.configOf(stateOf({}), 'smash');
    includes(W.appLinkUrl(cfg), 'wp.html?c=', '앱 링크는 wp.html');
    includes(W.deepUrl(cfg), 'shuttlix://wallpaper?c=', '딥링크 스킴 유지');
  });

  test('12-21 23시 실브라우저 점검: verify-v1211.py 가 390·320 · 안드로이드 UA · 버튼·코드 복사·wp.html·캡처를 담는다', function () {
    if (!hasNode) return;
    var py = readRoot('test/verify-v1211.py');
    includes(py, 'ANDROID_UA', '안드로이드 모바일 UA');
    includes(py, '(390, 844), (320, 568)', '두 화면 크기');
    includes(py, '[data-rk-wallpaper="1"]', '바탕화면 단추');
    includes(py, 'inClosedFold', '접힘 안이 아님 검사');
    includes(py, 'HONEST_TOAST', '솔직한 웹 안내 토스트');
    includes(py, 'data-rk-wallpaper-code="1"', '라켓 코드 복사');
    includes(py, 'racket-wp-btn', '캡처 이름(버튼)');
    includes(py, 'wp-html', '캡처 이름(wp.html)');
    includes(py, 'navigator.clipboard.readText()', '클립보드 값 확인');
    includes(py, 'window.__xss', 'XSS 무해 검사');
    includes(py, 'bm-v1.211.0', '서비스워커 캐시 확인');
  });

  test('12-21 23시 안전: 새 코드·문구에 실존 선수 이름과 시트 ID 가 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/wallpaper.js', 'wp.html', 'styles.css', 'sw.js'];
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      files.forEach(function (f) { excludes(readRoot(f), n, f + ' 에 ' + n); });
    });
    ['js/racketcustom.js', 'js/wallpaper.js', 'wp.html'].forEach(function (f) {
      excludes(readRoot(f), 'script.google.com', f + ' 시트 주소 없음');
      excludes(readRoot(f), 'AKfycb', f + ' 시트 배포 ID 없음');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
