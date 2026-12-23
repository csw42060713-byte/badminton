/* ============================================================
 * test/wallpaper117.test.js — bm-v1.138.0
 *   📱 폰 바탕화면 실기기 수정 (승우 님 제보 3건 + 새 요청)
 *
 *   1) 시트    — 터치 동작 칩 3개(⚡ 스매시 · 🌀 라켓 돌리기 · 🎲 번갈아) · 잠금·홈 다시 고르기
 *   2) 모듈    — tapOf/setTap 저장 · tapAction 이 설정 JSON 에 실린다
 *   3) 앱(APK) — onCommand('android.wallpaper.tap') 수신 · 스매시 스윙 · 돌리기 ·
 *                commit() 동기 저장 · onNewIntent/singleTop · 최신 파츠 팔레트
 *   4) 버전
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

  /* ============================================================
   * 1. 시트 — 터치 동작 칩 · 잠금/홈 다시 고르기
   * ============================================================ */

  test('v1.117 시트: 터치 동작 칩 3개가 바탕화면 카드 안에 있다', function () {
    var html = RC.sheetBody(stateWith(RC.blankCustom()));
    includes(html, 'class="rkwp__taps"', '칩 묶음');
    ['⚡', '스매시', '🌀', '라켓 돌리기', '🎲', '번갈아'].forEach(function (s) { includes(html, s, s); });
    includes(html, 'data-rk-tap="smash"', '스매시 칩');
    includes(html, 'data-rk-tap="spin"', '돌리기 칩');
    includes(html, 'data-rk-tap="both"', '번갈아 칩');
    ok(html.indexOf('data-rk-tap="smash"') < html.indexOf('data-rk-wallpaper="1"'), '칩이 적용 단추 위');
  });

  test('v1.117 시트: 기본은 스매시 칩이 켜져 있고, 고른 동작이 aria-pressed 로 표시된다', function () {
    var html = RC.sheetBody(stateWith(RC.blankCustom()));
    ok(/class="rkwp__chip is-on" data-rk-tap="smash"/.test(html), '스매시가 기본 선택');
    includes(html, 'aria-pressed="true"', '눌림 표시');
    eq(W.tapOf(), 'smash', '기본값');
  });

  test('v1.117 시트: 잠금·홈 다시 고르기 버튼과 앱 설정 열기가 있다', function () {
    var html = RC.sheetBody(stateWith(RC.blankCustom()));
    includes(html, 'data-rk-wallpaper-choose="1"', '잠금/홈 다시 고르기');
    includes(html, '잠금·홈 다시 고르기', '버튼 이름');
    includes(html, 'data-rk-wallpaper-settings="1"', '앱 설정 열기');
    var js = readRoot('js/racketcustom.js');
    includes(js, "closest('[data-rk-tap]')", '칩 누름 처리');
    includes(js, '{ choose: true }', 'choose 전달');
    includes(js, 'BM.wallpaper.setTap', '동작 저장');
    includes(js, 'BM.wallpaper.openSettings', '설정 열기');
  });

  test('v1.117 시트: 칩은 시트를 다시 그리지 않고 표시만 바꾼다(고른 파츠·스크롤 유지)', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, "classList.toggle('is-on'", '칩 표시만 갱신');
    includes(js, "querySelector('.rkwp__hint')", '안내 줄 갱신');
  });

  /* ============================================================
   * 2. 모듈 — tapAction
   * ============================================================ */

  test('v1.117 모듈: tapAction 이 설정 JSON 에 실리고 값은 smash/spin/both 만', function () {
    var cfg = W.configOf(stateWith(RC.blankCustom()), 'spin');
    eq(cfg.tapAction, 'spin', 'spin');
    eq(W.configOf(stateWith(RC.blankCustom()), 'both').tapAction, 'both', 'both');
    eq(W.configOf(stateWith(RC.blankCustom()), 'dance').tapAction, 'smash', '모르는 값 → 스매시');
    eq(W.TAPS.length, 3, '칩 3종');
  });

  test('v1.117 모듈: 고른 동작은 기기에 남고 안내 문구에 그 이름이 나온다', function () {
    var store = {};
    var prev = root.localStorage;
    root.localStorage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); }
    };
    try {
      eq(W.tapOf(), 'smash', '처음엔 스매시');
      eq(W.setTap('spin'), 'spin', '저장');
      eq(W.tapOf(), 'spin', '다시 읽기');
      root.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131' };
      includes(W.hintText(), '라켓 돌리기', '안내에 동작 이름');
    } finally {
      delete root.navigator;
      if (prev === undefined) delete root.localStorage; else root.localStorage = prev;
    }
  });

  test('v1.117 모듈: apply 는 고른 동작을 그대로 넘기고, 안드로이드가 아니면 false', function () {
    var st = stateWith(RC.blankCustom());
    eq(W.apply(st, { choose: true }), false, 'PC·아이폰 → 안내만');
    var got = null;
    root.BadmintonBridge = {
      setWallpaperConfig: function (json) { got = JSON.parse(json); },
      openLiveWallpaper: function () {}
    };
    try {
      eq(W.apply(st, { tap: 'both' }), true, '브리지');
      eq(got.tapAction, 'both', '동작 전달');
      eq(got.v, 2, '설정 버전 2');
    } finally {
      delete root.BadmintonBridge;
    }
  });

  /* ============================================================
   * 3. 앱(APK) — 자바 소스
   * ============================================================ */

  test('v1.117 앱: 터치를 onTouchEvent 와 onCommand("android.wallpaper.tap") 두 길로 받는다', function () {
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'public Bundle onCommand(String action', 'onCommand 재정의');
    includes(svc, 'WallpaperManager.COMMAND_TAP', '탭 명령');
    includes(svc, 'MotionEvent.ACTION_DOWN', '직접 터치');
    /* bm-v1.138.0 — v7 부터 DOWN·UP·onCommand 세 길을 함께 받아 180ms 로 중복을 막습니다 */
    includes(svc, 'TAP_DEDUP_MS = 180L', '180ms 중복 방지');
    includes(svc, 'onTap(event.getX(), event.getY(), false)', 'onTouchEvent → onTap');
  });

  test('v1.117 앱: 고른 동작대로 스매시 스윙 · 라켓 돌리기 · 번갈아가 나간다', function () {
    /* bm-v1.138.0 — v7 부터 동작 엔진은 WallpaperMotion 한 곳(서비스·미리보기 공용)에 있습니다 */
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java') +
      readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(svc, 'ACT_SMASH', '스매시');
    includes(svc, 'ACT_SPIN', '돌리기');
    includes(svc, 'smashAngle(', '스매시 스윙 각도');
    includes(svc, 'drawSpinGlow(c, k)', '돌리기 연출');
    includes(svc, 'saveLayerAlpha', '잔상');
    includes(svc, '(activeCount % 2 == 0) ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH', '번갈아');
    includes(svc, 'impactColors()', '효과 색 임팩트');
  });

  test('v1.117 앱: 색이 안 바뀌던 문제 — commit 저장 · 보일 때 다시 읽기 · onNewIntent', function () {
    var store = readRoot('android-wallpaper/v14/WallpaperStore.java');
    includes(store, '.commit();', '동기 저장');
    excludes(store, '.apply();', 'apply 제거');
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'public void onVisibilityChanged(boolean v)', '보임 변화');
    includes(svc, 'reloadConfigSafe();', '다시 읽기(v13 — try/catch 안전 이름)');
    includes(svc, 'frames % 60 == 0', '1초마다 확인');
    var setup = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java');
    includes(setup, 'protected void onNewIntent(Intent intent)', 'onNewIntent');
    includes(setup, 'WallpaperConfig.parse(json)', '값 정리 후 저장');
    includes(setup, 'boolean choose', 'choose 처리');
    includes(readRoot('android-wallpaper/v14/AndroidManifest.snippet.xml'), 'android:launchMode="singleTop"', 'singleTop');
  });

  test('v1.117 앱: 최신 파츠(스노우·리프타이드·엠버·오로라·셀레스티얼·실버)까지 팔레트·임팩트가 맞는다', function () {
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    ['snow', 'riptide', 'ember', 'aurora', 'celestial', 'prism', 'silver', 'celestia', 'starlight'].forEach(function (id) {
      includes(cfg, '"' + id + '"', id);
    });
    includes(cfg, 'TAP_SMASH', '터치 동작 상수');
    includes(cfg, 'toJson()', '저장 왕복');
    includes(cfg, 'withTap(', '동작만 바꾸기');
    /* bm-v1.138.0 — 효과 그림은 WallpaperArt 한 곳으로 모였습니다(서비스·미리보기 공용) */
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    ['snow', 'riptide', 'aurora', 'celestial'].forEach(function (fx) { includes(art, '"' + fx + '"', fx + ' 연출'); });
    includes(art, 'starPath(', '챔피언 스타 스텐실');
    ok(/WallpaperSettingsActivity/.test(readRoot('android-wallpaper/v14/AndroidManifest.snippet.xml')), '앱 안 설정 화면');
  });

  /* ============================================================
   * 4. 버전 · 캐시
   * ============================================================ */

  test('v1.117 버전: sw · app · push · TWA · 스타일 캐시가 함께 올라간다', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.220.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.220.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.220.0'", 'push.js');
    includes(readRoot('index.html'), 'styles.css?v=20261223-2', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.220.0', 'TWA 이름');
    eq(twa.appVersionCode, 217, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README');
  });

  test('v1.117 금지: 실존 선수 이름이 바탕화면 카드에 없다', function () {
    var html = RC.sheetBody(stateWith(RC.blankCustom()));
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(html, n, '실존 선수 이름'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
