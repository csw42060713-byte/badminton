/* ============================================================
 * test/v1125.test.js — bm-v1.125.0
 *   📱 폰 바탕화면 연결 수정 — 앱(TWA) 안에서는 shuttlix:// 먼저 · 설정 JSON 압축
 *
 *   승우 님 실기기 제보("눌러도 바탕화면이 안 바뀌어" · "설정창이 안 들어가져")의
 *   웹 쪽 원인은 설치된 앱 안에서 자기 패키지로 가는 intent:// 가 커스텀 탭에서
 *   '외부 앱 이동'으로 막히는 것이었습니다.
 *
 *   1) 순서    — 앱 안: shuttlix:// 먼저 → 0.9초 뒤 intent://
 *                일반 브라우저: intent:// 먼저 → 1.2초 뒤 shuttlix:// (기존 그대로)
 *   2) 압축    — v·name·빈 색을 빼 주소를 짧게 (앱은 기본값·바디 이름으로 복원)
 *   3) 설정 화면 — 앱 안에서는 커스텀 스킴 먼저
 *   4) 안내    — 앱이 설치돼 있는데도 안 열리면 '아이콘 길게 → 바탕화면 설정'
 *   5) 버전
 *   실행: node test/run.js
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
      drafts: { log: { date: BM.util.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  var ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
  var LIVE_URL = 'https://csw42060713-byte.github.io/badminton/index.html';
  var APP_REF = 'android-app://io.github.csw42060713_byte.badminton/';

  /* ---- 브라우저 흉내 — TWA 면 문서 referrer 에 android-app:// 가 남습니다 ---- */
  function withAndroid(fn, opts) {
    opts = opts || {};
    var keepNav = root.navigator, keepLoc = root.location, keepDoc = root.document, keepTimer = root.setTimeout;
    var clicked = [];
    var timers = [];
    root.navigator = { userAgent: ANDROID_UA };
    root.location = { href: LIVE_URL, search: '', visibilityState: 'visible' };
    root.document = {
      visibilityState: 'visible',
      referrer: opts.twa ? APP_REF : '',
      body: { childNodes: [], appendChild: function (n) { this.childNodes.push(n); n.parentNode = this; } },
      createElement: function (tag) {
        return {
          tag: tag, parentNode: null, style: {}, attrs: {},
          setAttribute: function (k, v) { this.attrs[k] = String(v); },
          click: function () { clicked.push(this.attrs.href); }
        };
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
   * 1. 앱(TWA) 안 — bm-v1.189.0 부터는 배경화면이 **다른 앱**이라 intent:// 가 첫 번째
   * ============================================================ */

  test('v1.125 앱 안: TWA 에서도 **다른 앱**(배경화면 앱) intent:// 를 그 순간 먼저 연다', function () {
    withAndroid(function (env) {
      eq(W.appEnv(), true, 'TWA 로 인식');
      eq(W.apply(stateWith(RC.blankCustom())), true, '안드로이드 → true');
      eq(env.clicked.length, 1, '딱 한 번 연다');
      /* bm-v1.189.0 — 배경화면이 별도 패키지 앱이 되어 앱 안에서도 intent:// 가 막히지 않습니다 */
      ok(env.clicked[0].indexOf('intent://wallpaper?c=') === 0, '첫 번째 길은 intent://');
      includes(env.clicked[0], ';package=io.github.csw42060713_byte.badminton', '앱 패키지');
      includes(env.clicked[0], '&tap=smash', '터치 동작');
      eq(env.doc.body.childNodes[0].tag, 'a', '동기 클릭용 링크');
    }, { twa: true });
  });

  test('v1.125 앱 안: 1.2초 뒤 화면이 그대로면 커스텀 스킴으로 한 번 더 시도한다', function () {
    withAndroid(function (env) {
      W.apply(stateWith(RC.blankCustom()), { choose: true });
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry && typeof retry.fn === 'function', '1200ms 재시도');
      retry.fn();
      ok(String(root.location.href).indexOf('shuttlix://wallpaper?c=') === 0, '두 번째 길은 커스텀 스킴');
      includes(String(root.location.href), '&choose=1', '고르기 유지');
    }, { twa: true });
  });

  test('v1.125 앱 안: 앱이 이미 떠 화면이 숨겨졌으면 재시도는 하지 않는다', function () {
    withAndroid(function (env) {
      W.apply(stateWith(RC.blankCustom()));
      root.document.visibilityState = 'hidden';
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry, '재시도 타이머는 걸려 있다');
      var before = root.location.href;
      retry.fn();
      eq(root.location.href, before, '화면이 그대로일 때만 넘어간다');
    }, { twa: true });
  });

  /* ============================================================
   * 2. 일반 모바일 브라우저 — 기존 순서 그대로(회귀 없음)
   * ============================================================ */

  test('v1.125 일반 브라우저: intent:// 먼저 → 1.2초 뒤 shuttlix:// 폴백', function () {
    withAndroid(function (env) {
      eq(W.appEnv(), false, '웹으로 인식');
      W.apply(stateWith(RC.blankCustom()));
      ok(env.clicked[0].indexOf('intent://wallpaper?c=') === 0, 'intent:// 가 첫 번째');
      includes(env.clicked[0], ';package=io.github.csw42060713_byte.badminton', '패키지 지정');
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry, '1200ms 재시도');
      retry.fn();
      ok(String(root.location.href).indexOf('shuttlix://wallpaper?c=') === 0, '폴백은 커스텀 스킴');
    });
  });

  /* ============================================================
   * 3. 설정 화면 — 앱 안에서는 커스텀 스킴 먼저
   * ============================================================ */

  test('v1.125 설정: 앱 안에서도 설정 화면은 intent:// → 스킴 순서로 연다', function () {
    withAndroid(function (env) {
      eq(W.openSettings(), true, 'true');
      includes(env.clicked[0], 'open=settings', '설정 화면');
      ok(env.clicked[0].indexOf('intent://settings?open=settings') === 0, 'intent:// 먼저');
      var retry = null;
      env.timers.forEach(function (x) { if (x.ms === 1200) retry = x; });
      ok(retry, '1200ms 뒤 스킴 재시도');
    }, { twa: true });
  });

  test('v1.125 설정: 일반 브라우저에서는 intent:// 로 연다(기존 그대로)', function () {
    withAndroid(function (env) {
      eq(W.openSettings(), true, 'true');
      ok(env.clicked[0].indexOf('intent://settings?open=settings') === 0, 'intent:// 먼저');
    });
  });

  /* ============================================================
   * 4. 설정 JSON 압축 — 앱과의 약속은 그대로
   * ============================================================ */

  test('v1.125 압축: v·name·빈 색은 빼고, 앱이 읽는 키만 남긴다', function () {
    var cfg = W.configOf(stateWith(RC.blankCustom()), 'spin');
    var pack = W.packed(cfg);
    eq(pack.v, undefined, 'v 는 보내지 않는다');
    eq(pack.name, undefined, 'name 은 앱이 바디로 다시 만든다');
    eq(pack.stencilColor, undefined, '빈 색은 보내지 않는다');
    eq(pack.frameColor, '#23272b', '실제 색은 그대로');
    eq(pack.tapAction, 'spin', '터치 동작은 그대로');

    /* 받는 쪽(자바)이 읽는 키 밖의 값을 보내지 않는다 */
    if (hasNode) {
      var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
      Object.keys(pack).forEach(function (k) {
        includes(java, '"' + k + '"', 'Java 가 읽는 키 ' + k);
      });
    }
  });

  test('v1.125 압축: 주소가 더 짧고, 앱은 없는 값을 기본값으로 채운다', function () {
    var c = RC.blankCustom();
    c.unlocked = ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'effect:celestial', 'stencil:starcrown', 'body:smash'];
    c.frame = 'celestia'; c.string = 'starlight'; c.grip = 'royalaurora';
    c.effect = 'celestial'; c.stencil = 'starcrown'; c.body = 'smash';
    var cfg = W.configOf(stateWith(c), 'both');

    var full = JSON.stringify(cfg);
    var pack = W.packedJson(cfg);
    ok(pack.length < full.length, '압축이 원본보다 짧다 (' + pack.length + ' < ' + full.length + ')');

    var url = W.intentUrl(cfg, true);
    ok(url.length < 1000, '인텐트 주소 ' + url.length + ' (< 1000)');
    ok(url.indexOf('%22v%22') < 0, 'URL 에 v 키가 없다');

    if (hasNode) {
      var config = readRoot('android-wallpaper/v14/WallpaperConfig.java');
      includes(config, 'public static WallpaperConfig defaults()', '앱 기본값');
      includes(config, 'String nm = m.get("name");', '없는 name 은 바디 이름으로');
      includes(config, 'if (m.isEmpty()) return c;', '빈 설정은 기본 라켓');
    }
  });

  /* ============================================================
   * 5. 안내 — 앱이 설치돼 있는데도 안 열릴 때
   * ============================================================ */

  test('v1.125 안내: 돌아왔을 때 "아이콘 길게 → 바탕화면 설정"을 알려 준다', function () {
    var keepLoc = root.location, keepDoc = root.document, keepHist = root.history;
    var keepUi = BM.ui && BM.ui.toast;
    var said = [];
    root.location = { href: LIVE_URL + '?wp=needapp', search: '?wp=needapp' };
    root.document = {};
    root.history = { replaceState: function () {} };
    if (BM.ui) BM.ui.toast = function (msg, kind) { said.push({ msg: String(msg), kind: kind }); };
    try {
      eq(W.noticeFallback(), true, '안내함');
      eq(said.length, 1, '한 번만');
      includes(said[0].msg, '바탕화면', '무엇을 열면 되는지');
      includes(said[0].msg, '길게', '아이콘 길게 누르기');
      includes(said[0].msg, '바탕화면 설정', '단축어 이름');
    } finally {
      if (BM.ui && keepUi !== undefined) BM.ui.toast = keepUi;
      if (keepLoc === undefined) delete root.location; else root.location = keepLoc;
      if (keepDoc === undefined) delete root.document; else root.document = keepDoc;
      if (keepHist === undefined) delete root.history; else root.history = keepHist;
    }
  });

  /* ============================================================
   * 6. 버전 · 금지
   * ============================================================ */

  test('v1.125 버전: sw · app · push · 3D rev · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.229.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.229.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.229.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.229.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261226-1', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.229.0', 'TWA 이름');
    eq(twa.appVersionCode, 226, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1125.test.js', '테스트 목록');
  });

  test('v1.125 금지: 비밀 값·실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var w = readRoot('js/wallpaper.js');
    excludes(w, 'storepass', '키스토어 비밀번호');
    excludes(w, 'keystore', '키스토어');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(w, n, '실존 선수 이름'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
