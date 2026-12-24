/* ============================================================
 * test/v1122.test.js — bm-v1.138.0
 *   🔗 웹앱 → 바탕화면 APK 연결(intent://) 수정
 *
 *   승우 님 실기기 제보("내 라켓으로 되지도 않고 홈으로 바뀌지도 않아")의 원인은 두 가지였습니다.
 *     ① setTimeout(1200ms) 안에서 부른 intent:// 는 사용자 클릭 제스처 밖이라 브라우저가 막습니다.
 *     ② shuttlix:// 커스텀 스킴을 먼저 불러 크롬·삼성 인터넷·TWA 에서 조용히 무시됐습니다.
 *
 *   1) 순서    — 안드로이드에서 intent://(패키지 지정)를 클릭과 같은 동기 흐름에서 먼저 연다
 *   2) 되돌아오기 — 앱이 없으면 S.browser_fallback_url 로 우리 앱 페이지(?wp=needapp)에 안전하게
 *   3) 두 번째 길 — 그래도 화면이 그대로면 1.2초 뒤 커스텀 스킴 (화면이 숨겨졌으면 하지 않음)
 *   4) 설정 화면 — 앱 안 설정 열기도 intent:// 로, PC·아이폰은 안내만(false)
 *   5) 약속    — 앱(Java)과 같은 JSON 키 15개 · 앱이 읽는 쿼리 이름(c·tap·choose)
 *   6) 버전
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

  var W = BM.wallpaper;
  var RC = BM.racketcustom;

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { custom: custom };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  var ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
  var LIVE_URL = 'https://csw42060713-byte.github.io/badminton/index.html';

  /* ---- 브라우저 흉내 — location · document · navigator 를 잠깐 빌려 씁니다 ---- */
  function withAndroid(fn) {
    var keepNav = root.navigator, keepLoc = root.location, keepDoc = root.document, keepTimer = root.setTimeout;
    var clicked = [];
    var timers = [];
    root.navigator = { userAgent: ANDROID_UA };
    root.location = { href: LIVE_URL, search: '', visibilityState: 'visible' };
    root.document = {
      visibilityState: 'visible',
      body: { childNodes: [], appendChild: function (n) { this.childNodes.push(n); n.parentNode = this; } },
      createElement: function (tag) {
        var el = {
          tag: tag, parentNode: null, style: {},
          attrs: {},
          setAttribute: function (k, v) { this.attrs[k] = String(v); },
          click: function () { clicked.push(this.attrs.href); }
        };
        return el;
      }
    };
    root.setTimeout = function (fn, ms) { timers.push({ fn: fn, ms: ms }); return timers.length; };
    try {
      return fn({ clicked: clicked, timers: timers, doc: root.document, loc: root.location });
    } finally {
      delete root.document;
      if (keepNav === undefined) delete root.navigator; else root.navigator = keepNav;
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
      if (keepDoc === undefined) delete root.document; else root.document = keepDoc;
      if (keepTimer === undefined) delete root.setTimeout; else root.setTimeout = keepTimer;
    }
  }

  /* ============================================================
   * 1. 순서 — intent:// 를 클릭과 같은 동기 흐름에서 먼저
   * ============================================================ */

  test('v1.122 순서: 안드로이드에서 apply 는 intent:// 를 누른 그 순간에 연다(타이머 아님)', function () {
    withAndroid(function (env) {
      var st = stateWith(RC.blankCustom());
      /* 타이머는 하나도 돌지 않습니다 — 그런데도 클릭은 이미 나가 있어야 합니다 */
      eq(W.apply(st), true, '안드로이드 → true');
      eq(env.clicked.length, 1, '딱 한 번 연다(두 창이 겹쳐 뜨지 않게)');
      var url = env.clicked[0];
      ok(url.indexOf('intent://wallpaper?c=') === 0, 'intent 주소가 첫 번째 길');
      includes(url, ';package=io.github.csw42060713_byte.badminton', '앱 패키지 지정');
      includes(url, ';scheme=shuttlix', '스킴');
      excludes(url, 'shuttlix://wallpaper', '커스텀 스킴을 먼저 부르지 않는다');
      ok(env.doc.body.childNodes.length === 1, '화면에 잠깐 붙인 <a> 하나');
      eq(env.doc.body.childNodes[0].tag, 'a', '링크로 눌러야 사용자 클릭으로 인정');
      eq(env.doc.body.childNodes[0].style.display, 'none', '화면에는 보이지 않게');
      eq(env.doc.body.childNodes[0].attrs.rel, 'noopener', '새 창 열기 안전장치');
    });
  });

  test('v1.122 순서: 잠금·홈 다시 고르기(choose) 와 터치 동작(tap)이 주소에 그대로 실린다', function () {
    withAndroid(function (env) {
      var st = stateWith(RC.blankCustom());
      W.apply(st, { choose: true, tap: 'spin' });
      var url = env.clicked[0];
      includes(url, '&choose=1', '홈/잠금 다시 고르기');
      includes(url, '&tap=spin', '터치 동작');
      var raw = url.slice('intent://wallpaper?c='.length, url.indexOf('&tap='));
      eq(JSON.parse(decodeURIComponent(raw)).tapAction, 'spin', 'JSON 안의 tapAction');
      eq(env.clicked.length, 1, '한 번만');
    });
  });

  test('v1.122 순서: 앵커를 못 만드는 환경(구형 웹뷰)은 location.href 로 같은 순간에 넘긴다', function () {
    var keepNav = root.navigator, keepLoc = root.location;
    root.navigator = { userAgent: ANDROID_UA };
    root.location = { href: LIVE_URL };
    try {
      eq(W.apply(stateWith(RC.blankCustom())), true, 'true');
      ok(String(root.location.href).indexOf('intent://wallpaper?c=') === 0, '동기 이동');
      includes(String(root.location.href), ';package=io.github.csw42060713_byte.badminton', '패키지');
    } finally {
      if (keepNav === undefined) delete root.navigator; else root.navigator = keepNav;
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
    }
  });

  /* ============================================================
   * 2. 앱이 없을 때 — 깨진 페이지 대신 우리 앱 페이지로
   * ============================================================ */

  test('v1.122 되돌아오기: intent 주소에 S.browser_fallback_url 이 우리 앱 페이지로 들어 있다', function () {
    withAndroid(function () {
      var url = W.intentUrl(W.configOf(stateWith(RC.blankCustom())));
      includes(url, '#Intent;scheme=shuttlix;package=io.github.csw42060713_byte.badminton;S.browser_fallback_url=', '되돌아올 주소');
      ok(url.slice(-4) === ';end', 'end 로 끝난다');
      var at = url.indexOf('S.browser_fallback_url=') + 'S.browser_fallback_url='.length;
      var fallback = url.slice(at, url.lastIndexOf(';end'));
      eq(decodeURIComponent(fallback), LIVE_URL + '?wp=needapp', '지금 화면 + 표시');
      ok(fallback.indexOf(';') < 0 && fallback.indexOf('#') < 0, '주소는 인코딩되어 조각을 깨지 않는다');
      eq(W.fallbackUrl(), LIVE_URL + '?wp=needapp', '노출한 fallbackUrl 과 같다');
    });
  });

  test('v1.122 되돌아오기: 주소를 못 읽는 환경이면 배포 주소로 안전하게', function () {
    var keepLoc = root.location;
    delete root.location;
    try {
      eq(W.fallbackUrl(), W.APP_URL + '?wp=needapp', '배포 주소 + 표시');
      ok(/^https:\/\//.test(W.APP_URL), 'https 주소');
    } finally {
      if (keepLoc !== undefined) root.location = keepLoc;
    }
  });

  test('v1.122 되돌아오기: ?wp=needapp 로 돌아오면 한 번 안내하고 주소에서 표시를 지운다', function () {
    var keepLoc = root.location, keepDoc = root.document, keepHist = root.history, keepUi = BM.ui && BM.ui.toast;
    var said = [], cleaned = null;
    root.location = { href: LIVE_URL + '?wp=needapp', search: '?wp=needapp' };
    root.document = {};
    root.history = { replaceState: function (a, b, url) { cleaned = url; } };
    if (BM.ui) BM.ui.toast = function (msg, kind) { said.push({ msg: String(msg), kind: kind }); };
    try {
      eq(W.noticeFallback(), true, '안내함');
      eq(said.length, 1, '한 번만');
      includes(said[0].msg, '바탕화면', '무엇을 할 수 있는지');
      includes(said[0].msg, '앱', '앱 설치 안내');
      eq(cleaned, LIVE_URL, '주소에서 표시를 지운다');
      root.location = { href: LIVE_URL, search: '' };
      eq(W.noticeFallback(), false, '표시가 없으면 조용히');
      eq(said.length, 1, '안내가 늘어나지 않는다');
    } finally {
      delete root.history;
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
      if (keepDoc === undefined) delete root.document; else root.document = keepDoc;
      if (keepHist !== undefined) root.history = keepHist;
      if (BM.ui && keepUi !== undefined) BM.ui.toast = keepUi;
    }
  });

  /* ============================================================
   * 3. 두 번째 길 — 그래도 안 열리면 커스텀 스킴 (화면이 그대로일 때만)
   * ============================================================ */

  test('v1.122 두 번째 길: 1.2초 뒤 화면이 그대로면 커스텀 스킴으로 한 번 더', function () {
    withAndroid(function (env) {
      W.apply(stateWith(RC.blankCustom()), { choose: true });
      /* bm-v1.189.0 — 재시도가 셋입니다(스킴 1.2s · 옛 APK 2.6s · 안내 페이지 3.8s) + 정리 타이머 */
      eq(env.timers.length, 4, '정리 1 + 재시도 3');
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry && typeof retry.fn === 'function', '1200ms 재시도가 걸려 있다');
      retry.fn();
      includes(String(root.location.href), 'shuttlix://wallpaper?c=', '두 번째 길');
      includes(String(root.location.href), '&choose=1', '고르기 유지');
    });
  });

  test('v1.122 두 번째 길: 앱이 열려 화면이 숨겨졌으면 재시도하지 않는다', function () {
    withAndroid(function (env) {
      W.apply(stateWith(RC.blankCustom()));
      var before = root.location.href;
      root.document.visibilityState = 'hidden';
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry, '재시도 타이머');
      retry.fn();
      eq(root.location.href, before, '화면이 그대로였을 때만 넘어간다');
    });
  });

  /* ============================================================
   * 4. 앱 안 설정 화면
   * ============================================================ */

  test('v1.122 설정: 안드로이드는 앱 설정 화면도 intent:// 로 바로 연다', function () {
    withAndroid(function (env) {
      includes(W.settingsIntentUrl(), 'intent://settings?open=settings#Intent;', 'intent 주소');
      includes(W.settingsIntentUrl(), ';package=io.github.csw42060713_byte.badminton', '패키지');
      includes(W.settingsIntentUrl(), 'S.browser_fallback_url=', '되돌아올 주소');
      eq(W.openSettings(), true, 'true');
      includes(env.clicked[0], 'open=settings', '설정 화면');
    });
  });

  test('v1.122 설정: PC·아이폰은 앱이 없으니 주소를 건드리지 않고 안내만(false)', function () {
    var keepLoc = root.location;
    root.location = { href: LIVE_URL };
    try {
      eq(W.isAndroid(), false, '안드로이드 아님');
      eq(W.openSettings(), false, 'false → 화면은 안내 문구');
      eq(root.location.href, LIVE_URL, '주소 그대로');
    } finally {
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
    }
  });

  /* ============================================================
   * 5. 약속 — 앱(Java)과 같은 키·쿼리 이름
   * ============================================================ */

  test('v1.122 약속: 설정 JSON 키를 앱(Java WallpaperConfig)이 하나도 빠짐없이 읽는다', function () {
    if (!hasNode) return;
    var cfg = W.configOf(stateWith(RC.blankCustom()), 'both');
    var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    Object.keys(cfg).forEach(function (k) {
      if (k === 'v') return;                       /* 버전은 읽지 않아도 됩니다 */
      includes(java, '"' + k + '"', 'Java 가 읽는 키 ' + k);
    });
    includes(java, '"tapAction"', '터치 동작 키');
    eq(cfg.v, 2, '설정 버전 2');
  });

  test('v1.122 약속: 앱은 주소의 c·tap·choose 를 그대로 읽고 매니페스트가 shuttlixwp://wallpaper 를 받는다', function () {
    if (!hasNode) return;
    var setup = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java');
    /* bm-v1.162.0(APK v12) — 딥링크 값은 Uri.getQueryParameter 로 읽고, 이름이 다른 별칭까지 받습니다 */
    includes(setup, 'data.getQueryParameter("c")', '설정 JSON');
    includes(setup, 'data.getQueryParameter("config")', '설정 JSON 별칭');
    includes(setup, 'data.getQueryParameter("tap")', '터치 동작');
    includes(setup, 'data.getQueryParameter("tapAction")', '터치 동작 별칭');
    includes(setup, 'truthy(data.getQueryParameter("choose"))', '홈/잠금 다시 고르기');
    includes(setup, 'truthy(data.getQueryParameter("pick"))', '다시 고르기 별칭');
    var man = readRoot('android-wallpaper/v14/AndroidManifest.snippet.xml');
    includes(man, 'android:name=".WallpaperSetupActivity"', '받는 액티비티');
    includes(man, 'android:scheme="shuttlix"', '스킴');
    includes(man, 'android:host="wallpaper"', '호스트');
    includes(man, 'android.intent.category.BROWSABLE', '브라우저에서 열림');
  });

  test('v1.122 길이: 라켓 한 벌을 다 담아도 주소가 짧고 특수문자가 인코딩된다', function () {
    withAndroid(function () {
      var c = RC.blankCustom();
      c.unlocked = ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'effect:celestial', 'stencil:starcrown', 'body:smash'];
      c.frame = 'celestia'; c.string = 'starlight'; c.grip = 'royalaurora';
      c.effect = 'celestial'; c.stencil = 'starcrown'; c.body = 'smash';
      var url = W.intentUrl(W.configOf(stateWith(c), 'both'), true);
      ok(url.length < 1500, '인텐트 주소 길이 ' + url.length + ' (< 1500)');
      ok(url.indexOf('{') < 0 && url.indexOf('"') < 0 && url.indexOf(' ') < 0, '원본 JSON 이 그대로 새지 않는다');
      includes(url, '%22', '따옴표는 인코딩');
    });
  });

  test('v1.122 금지: 비밀 값·실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var w = readRoot('js/wallpaper.js');
    excludes(w, 'storepass', '키스토어 비밀번호');
    excludes(w, 'keystore', '키스토어');
    /* 공개 APK 다운로드 링크(Drive 파일 ID)는 비밀 값이 아니므로 빼고 봅니다(bm-v1.214.0 v2.2 Drive ID는 하이픈이 없음) */
    var noDrive = w.replace(/https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\/view/g, '');
    ok(!/[A-Za-z0-9]{28,}/.test(noDrive), '긴 임의 문자열(비밀번호 모양) 없음');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(w, n, '실존 선수 이름'); });
  });

  /* ============================================================
   * 6. 버전 · 캐시
   * ============================================================ */

  test('v1.122 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.225.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.225.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.225.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.225.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261224-3', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.225.0', 'TWA 이름');
    eq(twa.appVersion, '1.225.0', 'TWA appVersion');
    eq(twa.appVersionCode, 222, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1122.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.168.0', 'sw 변경 이력');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
