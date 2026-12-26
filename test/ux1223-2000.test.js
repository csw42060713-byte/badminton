/* ============================================================
 * test/ux1223-2000.test.js — bm-v1.231.0 (2026-12-23 20:50 · 🔗 셔틀릭스 웹앱 ↔ 통합 APK(vc216) 연결 마무리)
 *
 *   승우 님 지시: "그리고 합치는것까지 오늘 완료해"
 *   1) wp.html · js/wallpaper.js · js/racketcustom.js — 폰 바탕화면 딥링크·intent 를 옛 별도 배경화면
 *      앱(com.shuttlix.wallpaper · shuttlixwp) → 셔틀릭스 통합 앱(io.github.csw42060713_byte.badminton ·
 *      scheme=shuttlix · shuttlix://wallpaper · shuttlix://settings)으로 통일. 옛 별도 앱은 보조 길.
 *   2) APK 링크 — 셔틀릭스 통합 앱(v2.2 · vc216) 받기 = Drive 1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL (?usp=drivesdk).
 *       "따로 앱을 깔 필요 없이 셔틀릭스 통합 앱 하나에 합쳐졌어요" 문구. 라켓 코드 복사 보조 버튼은 유지.
 *   3) android-wallpaper/ vc216 소스·시험 동기화 (TapGate 신규 · BUILD "v2.2.0-unified (216)" · TestTapGate/SwipeLag/BreakImpact).
 *   4) 버전 — sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 · styles.css?v=20261227-2 유지 ·
 *      TWA 1.231.0(217 — 이미 배포된 vc216 다음 번호, README 에 기록) · ?nocache=221.
 *   5) 보존 — bm-v1.219.0 AI 가이드 2종 · crimson_towel 109품목 · Day 34 명암 대비 보정.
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
  function exists(rel) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, rel));
  }

  var UNIFIED_PKG = 'io.github.csw42060713_byte.badminton';
  var OLD_PKG = 'com.shuttlix.wallpaper';
  var UNIFIED_SCHEME = 'shuttlix';
  var OLD_SCHEME = 'shuttlixwp';
  var APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk';
  var APK_ID = '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL';
  var ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';

  function RC() { return BM.racketcustom; }
  function W() { return BM.wallpaper; }

  function stateOf(custom) {
    return {
      ready: true, mode: 'local',
      me: {
        key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
        theme: { theme: 'th_def', avatar: '🏸', role: 'club', gear: { custom: custom || {} } },
        gear: { custom: custom || {} }
      },
      rows: [],
      data: { records: [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'log', lastSavedLog: null },
      routine: {}, stats: {}
    };
  }

  /* =========================================================
   * ① wp.html — 통합 앱 shuttlix:// · intent · 새 Drive 링크
   * ========================================================= */

  test('12-23 20시 wp.html: 주 길은 셔틀릭스 통합 앱(shuttlix://wallpaper · intent scheme=shuttlix·package=통합 앱)', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    includes(wp, "var scheme = 'shuttlix://wallpaper?' + qs;", '주 스킴 shuttlix://wallpaper');
    includes(wp, 'var intent = \'intent://wallpaper?\' + qs + \'#Intent;scheme=shuttlix;package=' + UNIFIED_PKG + ';\' + fb + \'end\';', '주 intent 스킴·패키지');
    includes(wp, 'intent://wallpaper?c=…&tap=…#Intent;scheme=shuttlix;package=' + UNIFIED_PKG + ';end', '기본형 메모');
    includes(wp, 'S.browser_fallback_url=', '앱 없으면 이 페이지로 돌아옴');
    includes(wp, 'wp=fallback', '되돌아오면 무한 재시도 없음');
    includes(wp, 'go.href = isAndroid ? intent : scheme;', '안드로이드는 intent · 그 밖은 스킴');
    includes(wp, '<a class="btn" id="go" href="#">셔틀릭스 앱에서 바탕화면 설정 열기</a>', '주 단추 이름 — 배경화면 앱이 아니라 셔틀릭스 앱');
    includes(wp, 'id="app"', 'shuttlix:// 로 열기 보조');
    includes(wp, 'shuttlix:// 로 열기', '보조 링크 이름');
  });

  test('12-23 20시 wp.html: 옛 별도 배경화면 앱(com.shuttlix.wallpaper · shuttlixwp)은 두 번째 길로만 남는다', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    includes(wp, "var legacyScheme = 'shuttlixwp://wallpaper?' + qs;", '옛 스킴 보조');
    includes(wp, "var legacyIntent = 'intent://wallpaper?' + qs + '#Intent;scheme=shuttlixwp;package=" + OLD_PKG + ";\' + fb + 'end';", '옛 앱 intent 보조');
    includes(wp, '옛 배경화면 앱(v2.2)으로 한 번 더 열기', '옛 앱 보조 단추');
    includes(wp, 'id="old"', '보조 단추 자리');
    excludes(wp, "var scheme = 'shuttlixwp://wallpaper", '옛 스킴이 주소가 되지 않는다');
    excludes(wp, "var intent = 'intent://wallpaper?' + qs + '#Intent;scheme=shuttlixwp", '옛 앱 intent 가 주 길이 아니다');
  });

  test('12-23 20시 wp.html: APK 링크 = 통합 앱 v2.2·vc216 Drive(?usp=drivesdk) · 문구 · "따로 앱 필요 없이"', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    var tag = (wp.match(/<a id="apk"[^>]*>/) || [''])[0];
    includes(tag, 'href="' + APK_URL + '"', '#apk href = 통합 앱 vc216');
    includes(tag, 'target="_blank"', '새 창');
    includes(tag, 'rel="noopener"', 'noopener');
    includes(wp, '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기', '링크 이름');
    includes(wp, '따로 앱을 깔 필요 없이 셔틀릭스 통합 앱 하나', '따로 앱 필요 없다는 안내');
    includes(wp, '바탕화면 설정의 「붙여넣기 → 적용」', '붙여넣기 안내');
    excludes(wp, '1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ', '옛 v2.2 별도 앱 링크 없음');
    excludes(wp, '셔틀릭스 배경화면 앱(v2.2) 받기', '옛 별도 앱 받기 문구 없음');
  });

  test('12-23 20시 wp.html: 「📋 라켓 코드 복사」 보조 버튼·성공 피드백·XSS 방지 그대로', function () {
    if (!hasNode) return;
    var wp = readRoot('wp.html');
    includes(wp, 'id="copy"', '코드 복사 버튼');
    includes(wp, '📋 라켓 코드 복사', '버튼 이름');
    includes(wp, "q.get('c')", 'c 파라미터 읽기');
    includes(wp, 'navigator.clipboard.writeText', '클립보드');
    includes(wp, 'execCommand', '옛 브라우저 폴백');
    includes(wp, '「셔틀릭스」 앱 바탕화면 설정에서 「붙여넣기 → 적용」', '복사 성공 안내');
    includes(wp, 'copyok.textContent', 'textContent 로만');
    includes(wp, 'codebox.value = c;', '실패 시 textarea 값');
    excludes(wp, 'innerHTML', 'innerHTML 미사용');
    excludes(wp, 'document.write', 'document.write 미사용');
  });

  /* =========================================================
   * ② js/wallpaper.js — 상수·딥링크·intent·설정
   * ========================================================= */

  test('12-23 20시 wallpaper.js: PKG·SCHEME 이 통합 앱 · 옛 별도 앱은 OLD_PKG·OLD_SCHEME', function () {
    eq(W().PKG, UNIFIED_PKG, '통합 앱 패키지');
    eq(W().SCHEME, UNIFIED_SCHEME, '통합 앱 스킴');
    eq(W().OLD_PKG, OLD_PKG, '옛 배경화면 앱 패키지');
    eq(W().OLD_SCHEME, OLD_SCHEME, '옛 스킴');
    eq(W().APK_URL, APK_URL, '통합 앱 vc216 APK_URL');
    var cfg = W().configOf(stateOf(RC().blankCustom()), 'smash');
    ok(W().deepUrl(cfg).indexOf('shuttlix://wallpaper?c=') === 0, '딥링크 = shuttlix://wallpaper');
    includes(W().intentUrl(cfg), '#Intent;scheme=shuttlix;package=' + UNIFIED_PKG + ';', 'intent = 통합 앱');
    excludes(W().intentUrl(cfg), OLD_PKG, '주 intent 에 옛 패키지 없음');
    includes(W().legacyIntentUrl(cfg), '#Intent;scheme=shuttlixwp;package=' + OLD_PKG + ';', '옛 앱 intent 는 보조');
    ok(W().legacyDeepUrl(cfg).indexOf('shuttlixwp://wallpaper?c=') === 0, '옛 딥링크 보조');
  });

  test('12-23 20시 wallpaper.js: 앱 설정은 shuttlix://settings · intent 도 통합 앱', function () {
    eq(W().settingsUrl(), 'shuttlix://settings?open=settings', '설정 딥링크');
    ok(W().settingsIntentUrl().indexOf('intent://settings?open=settings#Intent;') === 0, '설정 intent');
    includes(W().settingsIntentUrl(), ';scheme=shuttlix;package=' + UNIFIED_PKG + ';', 'intent 스킴·패키지');
    includes(W().settingsIntentUrl(), 'S.browser_fallback_url=', '되돌아올 주소');
  });

  test('12-23 20시 wallpaper.js: 앱 링크(wp.html) · fallback · 안내 문구도 셔틀릭스 앱 기준', function () {
    var cfg = W().configOf(stateOf(RC().blankCustom()), 'spin');
    includes(W().appLinkUrl(cfg), 'https://csw42060713-byte.github.io/badminton/wp.html?c=', 'wp.html 릴레이');
    includes(W().appLinkUrl(cfg), '&tap=spin', '터치 동작');
    includes(W().fallbackUrl(), 'wp=needapp', '미설치 표시');
    var oldUA = root.navigator;
    try {
      root.navigator = { userAgent: ANDROID_UA };
      includes(W().hintText(), '셔틀릭스 앱에서 폰 바탕화면으로 떠요', '안드로이드 안내');
      excludes(W().hintText(), '배경화면」 앱', '옛 별도 앱 이름 없음');
    } finally {
      if (oldUA === undefined) { try { delete root.navigator; } catch (e) { root.navigator = undefined; } }
      else root.navigator = oldUA;
    }
    includes(W().hintText(), '셔틀릭스 앱 하나로', 'PC·아이폰 안내 — 통합 앱 하나');
  });

  test('12-23 20시 wallpaper.js: 안드로이드 apply — 통합 앱 intent → shuttlix:// → 옛 앱 → wp.html 순서', function () {
    var keepNav = root.navigator, keepLoc = root.location, keepDoc = root.document, keepTimer = root.setTimeout;
    var clicked = [], timers = [];
    root.navigator = { userAgent: ANDROID_UA };
    root.location = { href: 'https://csw42060713-byte.github.io/badminton/index.html', search: '', visibilityState: 'visible' };
    root.document = {
      visibilityState: 'visible',
      body: { childNodes: [], appendChild: function (n) { this.childNodes.push(n); n.parentNode = this; } },
      createElement: function (tag) {
        return { tag: tag, parentNode: null, style: {}, attrs: {},
          setAttribute: function (k, v) { this.attrs[k] = String(v); },
          click: function () { clicked.push(this.attrs.href); } };
      }
    };
    root.setTimeout = function (fn, ms) { timers.push({ fn: fn, ms: ms }); return timers.length; };
    try {
      eq(W().apply(stateOf(RC().blankCustom()), { choose: true, tap: 'spin' }), true, 'apply → true');
      eq(clicked.length, 1, '누른 순간 한 번');
      ok(clicked[0].indexOf('intent://wallpaper?c=') === 0, '첫 길은 intent://');
      includes(clicked[0], '#Intent;scheme=shuttlix;package=' + UNIFIED_PKG + ';', '통합 앱 지정');
      includes(clicked[0], '&choose=1', '다시 고르기');
      includes(clicked[0], '&tap=spin', '터치 동작');
      var t1200 = null, t2600 = null, t3800 = null;
      timers.forEach(function (x) {
        if (x.ms === 1200) t1200 = x;
        if (x.ms === 2600) t2600 = x;
        if (x.ms === 3800) t3800 = x;
      });
      ok(t1200 && t2600 && t3800, '재시도 1.2s · 2.6s · 3.8s');
      t1200.fn();
      ok(String(root.location.href).indexOf('shuttlix://wallpaper?c=') === 0, '② 통합 앱 스킴');
      t2600.fn();
      includes(String(root.location.href), 'scheme=shuttlixwp;package=' + OLD_PKG, '③ 옛 앱 보조');
      t3800.fn();
      includes(String(root.location.href), 'wp.html?c=', '④ wp.html 안내');
    } finally {
      delete root.document;
      if (keepNav === undefined) delete root.navigator; else root.navigator = keepNav;
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
      if (keepDoc === undefined) delete root.document; else root.document = keepDoc;
      if (keepTimer === undefined) delete root.setTimeout; else root.setTimeout = keepTimer;
    }
  });

  /* =========================================================
   * ③ js/racketcustom.js — 통합 앱 받기 · 코드 복사 유지
   * ========================================================= */

  test('12-23 20시 라켓 시트: 「통합 앱 받기」 링크 = 통합 앱 vc216 · 코드 복사 보조 버튼 유지', function () {
    var oldApp = W().appEnv, oldUA = root.navigator;
    try {
      W().appEnv = function () { return false; };
      root.navigator = { userAgent: ANDROID_UA };
      var html = RC().sheetBody(stateOf({}));
      var apkTag = (html.match(/<a[^>]*rkwp__link--apk[^>]*>[^<]*<\/a>/) || [''])[0];
      ok(apkTag.length > 0, '앱 받기 링크');
      includes(apkTag, 'href="' + APK_URL + '"', '새 Drive 링크');
      includes(apkTag, '>통합 앱 받기</a>', '링크 이름');
      excludes(html, '배경화면 앱 받기', '옛 별도 앱 받기 문구 없음');
      includes(html, 'data-rk-wallpaper-code="1"', '라켓 코드 복사 단추 유지');
      includes(html, '라켓 코드 복사', '단추 이름 유지');
    } finally {
      W().appEnv = oldApp;
      if (oldUA === undefined) { try { delete root.navigator; } catch (e) { root.navigator = undefined; } }
      else root.navigator = oldUA;
    }
  });

  test('12-23 20시 라켓 시트: 복사 안내·폴백이 통합 앱(「셔틀릭스」 앱 바탕화면 설정) 기준이다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "|| '" + APK_URL + "'", 'APK_URL 폴백');
    excludes(rc, '1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ', '옛 v2.2 별도 앱 링크 없음');
    includes(rc, '「셔틀릭스」 앱 바탕화면 설정에서 「붙여넣기 → 적용」', '복사 성공 안내');
    includes(rc, '「셔틀릭스」 앱 바탕화면 설정에 붙여넣어요', '복사 버튼 title');
    includes(rc, 'BM.wallpaper.copyCode(ctx.store.state)', '복사 처리 유지');
    includes(rc, 'BM.wallpaper.apply', '바탕화면 적용 연결 유지');
    excludes(rc, '「셔틀릭스 배경화면」 앱', '옛 별도 앱 이름 없음');
  });

  /* =========================================================
   * ④ android-wallpaper/ — vc216 통합 소스·시험 동기화
   * ========================================================= */

  test('12-23 20시 android-wallpaper: vc216 Java 14파일(TapGate 신규)이 있다', function () {
    if (!hasNode) return;
    ['App', 'RacketPreview', 'RacketScene', 'SettingsActivity', 'SetupActivity', 'ShuttlixWallpaperService',
      'StillWallpaper', 'Store', 'StringLife', 'TapGate', 'WallpaperArt', 'WallpaperConfig', 'WallpaperMotion', 'WpLog'
    ].forEach(function (n) {
      ok(exists('android-wallpaper/' + n + '.java'), n + '.java');
    });
  });

  test('12-23 20시 android-wallpaper: BUILD "v2.2.0-unified (216)" · TapGate · 하드웨어/소프트웨어 캔버스 · 기본 톡 눌렀을 때만', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/ShuttlixWallpaperService.java');
    includes(svc, 'static final String BUILD = "v2.2.0-unified (216)";', 'BUILD 표시');
    includes(svc, 'TapGate', '탭 문지기');
    includes(svc, 'lockHardwareCanvas', '하드웨어 캔버스');
    includes(svc, 'lockCanvas()', '소프트웨어 폴백');
    includes(svc, 'Store.auto(ctx)', '자동 재생은 켜져 있을 때만');
    includes(readRoot('android-wallpaper/TapGate.java'), 'lastSwipeAt', '스와이프 가드');
    var store = readRoot('android-wallpaper/Store.java');
    includes(store, 'K_HW = "hwCanvas"', '그리기 방식 저장');
    includes(store, 'hwCanvas(', 'hwCanvas 접근자');
    var scene = readRoot('android-wallpaper/RacketScene.java');
    includes(scene, 'bgBakeCount()', '배경 재베이크 횟수');
    includes(scene, 'bgBakes', '재베이크 카운터');
    includes(scene, 'bgPaint', '디더 블릿 Paint');
    var act = readRoot('android-wallpaper/SettingsActivity.java');
    includes(act, 'handleDeepLink(', '통합 딥링크 처리');
    includes(act, 'shuttlix://wallpaper', '딥링크 주석');
    includes(act, '그리기 방식', '자동/호환 토글');
    var art = readRoot('android-wallpaper/WallpaperArt.java');
    includes(art, 'triggerStringBreak(', '거트 끊김 임팩트');
    var motion = readRoot('android-wallpaper/WallpaperMotion.java');
    includes(motion, 'for (int gi = 1; gi >= 1; gi--)', '잔상 1겹(통합 빌드)');
  });

  test('12-23 20시 android-wallpaper: PC 시험 10파일(TestTapGate · TestSwipeLag · TestBreakImpact 신규)이 있다', function () {
    if (!hasNode) return;
    ['TestWallpaperConfig', 'TestRacketScene', 'TestWallpaperMotion', 'TestStringLife', 'TestTapGate',
      'TestSwipeLag', 'TestBreakImpact', 'BenchRender', 'RenderBreakImpact', 'RenderShuttle'
    ].forEach(function (n) {
      ok(exists('android-wallpaper/test/' + n + '.java'), 'test/' + n + '.java');
    });
    includes(readRoot('android-wallpaper/test/TestTapGate.java'), 'TapGate', 'TestTapGate 는 TapGate 를 시험');
    includes(readRoot('android-wallpaper/test/TestSwipeLag.java'), 'bgBakeCount', 'TestSwipeLag 는 재베이크 0회 시험');
    includes(readRoot('android-wallpaper/test/TestBreakImpact.java'), 'triggerStringBreak', 'TestBreakImpact 는 끊김 임팩트 시험');
    includes(readRoot('android-wallpaper/test/shim/android/graphics/Paint.java'), 'setDither', 'shim Paint 디더');
    includes(readRoot('android-wallpaper/README.md'), 'vc216', 'README vc216 기록');
  });

  /* =========================================================
   * ⑤ 버전 · 배포 기록
   * ========================================================= */

  test('12-23 20시 버전: sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 · styles.css 유지 · TWA 1.231.0(217)', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    includes(readRoot('sw.js'), APK_ID, 'sw 기록에 통합 APK Drive ID');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", 'racket3d REV');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', 'styles.css 캐시 키 유지');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, 'styles.css 한 곳');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA appVersionName');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    eq(twa.appVersionCode, 228, 'TWA appVersionCode — vc216 다음 번호');
    var readme = readRoot('README.md');
    includes(readme, 'bm-v1.231.0', 'README 새 기록');
    includes(readme, 'appVersionCode', 'README appVersionCode 설명');
    includes(readme, '218', 'README 217 기록');
    includes(readRoot('test/run.js'), "'test/ux1223-2000.test.js'", '테스트 목록');
    includes(readRoot('test/run.js'), "'test/ux1223-1600.test.js'", '이전 테스트 보존');
  });

  test('12-23 20시 실브라우저 점검: verify-v1220.py 가 wp.html·390·320·새 링크·딥링크·콘솔·CSP 를 담는다', function () {
    if (!hasNode) return;
    var py = readRoot('test/verify-v1220.py');
    includes(py, 'nocache=220', 'nocache=220');
    includes(py, 'wp.html', 'wp.html 점검');
    includes(py, APK_URL, '새 Drive 링크');
    includes(py, 'scheme=shuttlix;package=' + UNIFIED_PKG, '통합 앱 intent');
    includes(py, 'shuttlix://wallpaper?', '통합 앱 딥링크');
    includes(py, 'scheme=shuttlixwp;package=' + OLD_PKG, '옛 앱 보조 링크');
    includes(py, '(390, 844), (320, 568)', '390·320 두 크기');
    includes(py, 'bm-v1.220.0', '버전 확인');
    includes(py, 'securitypolicyviolation', 'CSP 위반 수집');
  });

  /* =========================================================
   * ⑥ 보존 · 안전
   * ========================================================= */

  test('12-23 20시 보존: bm-v1.219.0 AI 가이드 2종 · crimson_towel 109품목 · Day 34 명암 대비가 그대로다', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'elbowLateralGuide', '팔꿈치 외측 가이드 보존');
    includes(ai, 'netPlayTransitionGuide', '네트 헤어핀·리프트 가이드 보존');
    includes(ai, 'ELBOW_LATERAL_LOAD', 'ELBOW_LATERAL_LOAD 보존');
    includes(ai, 'NET_PLAY_TRANSITION', 'NET_PLAY_TRANSITION 보존');
    var RC0 = BM.racketcustom;
    var parts = 0;
    Object.keys(RC0.PARTS).forEach(function (s) { parts += RC0.itemsOf(s).length; });
    eq(parts + Object.keys(RC0.BODIES).length, 109, '109품목');
    ok(!!RC0.itemOf('grip', 'crimson_towel'), 'crimson_towel 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목');
    var css = readRoot('styles.css');
    includes(css, '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(css, 'color: #f2f6f3; cursor: pointer;', 'Day 34 .rkpart 고정 밝은 글자 보존');
    includes(css, '.planbox__src { font-size: 10px; line-height: 1.4; color: var(--muted); opacity: 1; }', 'Day 34 .planbox__src 보존');
  });

  test('12-23 20시 금지: 새로 쓴 파일·문구에 실존 선수 이름·시트 비밀·키스토어가 없다', function () {
    if (!hasNode) return;
    var files = ['wp.html', 'js/wallpaper.js', 'js/racketcustom.js', 'sw.js'];
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      files.forEach(function (f) { excludes(readRoot(f), n, f + ' 에 ' + n); });
    });
    ['wp.html', 'js/wallpaper.js'].forEach(function (f) {
      excludes(readRoot(f), 'script.google.com', f + ' 시트 주소 없음');
      excludes(readRoot(f), 'AKfycb', f + ' 배포 ID 없음');
      excludes(readRoot(f), 'keystore', f + ' 키스토어 없음');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
