/* ============================================================
 * wallpaper.js — 📱 폰 바탕화면(안드로이드 라이브 배경화면) 연결 (bm-v1.89.0 → bm-v1.117.0)
 *
 *  · 커스텀 라켓 시트에서 고른 색(테두리·거트·그립·효과·바디)과 터치 동작을 그대로
 *    안드로이드 앱의 라이브 배경화면(ShuttlixWallpaperService)에 넘깁니다.
 *  · 넘기는 길은 세 가지입니다.
 *      ① 네이티브 브리지(앱이 WebView로 띄울 때) — window.BadmintonBridge.setWallpaperConfig()
 *         · openLiveWallpaper()
 *      ② 안드로이드(앱 설치) — shuttlix://wallpaper?c=… 딥링크
 *         · TWA(셔틀릭스 앱)에서는 intent:// 가 막히는 경우가 있어 커스텀 스킴을 먼저 씁니다.
 *         · 1.2초 안에 앱이 안 열리면(화면이 그대로면) intent:// 로 한 번 더 시도합니다.
 *      ③ 그 밖(PC·아이폰·앱 미설치) — '안드로이드 앱 설치 후 사용할 수 있어요' 안내만 합니다.
 *
 *  앱(Java) 쪽 WallpaperConfig.java 와 같은 키를 씁니다 — 한쪽만 바꾸지 마세요.
 *    v(=2) · body · frame · frameColor · string · stringColor · grip · gripColor ·
 *    gripColor2 · stencil · stencilColor · effect · effectColor · name · tapAction
 *
 *  bm-v1.117.0 — 승우 님 실기기 제보 반영
 *    · tapAction(⚡ 스매시 · 🌀 라켓 돌리기 · 🎲 번갈아)을 골라 함께 넘깁니다.
 *    · choose=1 — 이미 배경화면이 켜져 있어도 '홈 화면 / 홈 화면 및 잠금 화면'을 다시 고릅니다.
 *
 *  실존 선수·브랜드 이름은 쓰지 않습니다(용품 색 이름만).
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};

  /* 셔틀릭스 안드로이드 앱 — 딥링크를 받는 패키지·스킴 */
  var PKG = 'io.github.csw42060713_byte.badminton';
  var SCHEME = 'shuttlix';

  /* 터치 동작 — 기기에 남겨 두고 다음에도 그대로 씁니다 */
  var TAP_KEY = 'bm_wallpaper_tap';
  var TAPS = [
    { id: 'smash', emoji: '⚡', name: '스매시', hint: '터치하면 라켓이 내려칩니다' },
    { id: 'spin', emoji: '🌀', name: '라켓 돌리기', hint: '터치하면 라켓이 한 바퀴 돕니다' },
    { id: 'both', emoji: '🎲', name: '번갈아', hint: '칠 때마다 스매시와 돌리기가 번갈아' }
  ];

  function tapOf() {
    try {
      var v = root.localStorage && root.localStorage.getItem(TAP_KEY);
      if (v === 'spin' || v === 'both' || v === 'smash') return v;
    } catch (e) { /* 사생활 보호 모드 등 */ }
    return 'smash';
  }

  function setTap(id) {
    var v = (id === 'spin' || id === 'both' || id === 'smash') ? id : 'smash';
    try { if (root.localStorage) root.localStorage.setItem(TAP_KEY, v); } catch (e) { /* 무시 */ }
    return v;
  }

  function tapName(id) {
    for (var i = 0; i < TAPS.length; i++) if (TAPS[i].id === id) return TAPS[i].name;
    return TAPS[0].name;
  }

  function bridge() {
    var cands = [root.BadmintonBridge, root.ShuttlixBridge, root.BadmintonNative];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] && typeof cands[i] === 'object') {
        if (typeof cands[i].openLiveWallpaper === 'function' || typeof cands[i].setWallpaperConfig === 'function') return cands[i];
      }
    }
    return null;
  }

  function isAndroid() {
    try { return /Android/i.test(String(root.navigator && root.navigator.userAgent || '')); }
    catch (e) { return false; }
  }

  /* 지금 입고 있는 라켓 한 벌 — 앱(Java)이 읽는 그대로의 모양 */
  function configOf(state, tap) {
    var RC = BM.racketcustom;
    var c = RC ? RC.customOf(state && state.me) : null;
    if (!c) c = { body: 'power77', frame: 'matte', string: 'lime', grip: 'black', stencil: 'none', effect: 'none' };
    function color(slot, id) {
      var it = RC && RC.itemOf ? RC.itemOf(slot, id) : null;
      var v = it && it.color ? String(it.color) : '';
      /* '투명'(없음)이면 빈 값 — 앱이 팔레트 기본색으로 채웁니다 */
      return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : '';
    }
    function second(slot, id) {
      var it = RC && RC.itemOf ? RC.itemOf(slot, id) : null;
      var v = it && it.color2 ? String(it.color2) : '';
      return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : '';
    }
    var body = RC && RC.bodyOf ? RC.bodyOf(c.body) : { name: '파워 77' };
    return {
      v: 2,
      body: String(c.body || 'power77'),
      name: String(body && body.name || '파워 77'),
      frame: String(c.frame || 'matte'), frameColor: color('frame', c.frame),
      string: String(c.string || 'lime'), stringColor: color('string', c.string),
      grip: String(c.grip || 'black'), gripColor: color('grip', c.grip), gripColor2: second('grip', c.grip),
      stencil: String(c.stencil || 'none'), stencilColor: color('stencil', c.stencil),
      effect: String(c.effect || 'none'), effectColor: color('effect', c.effect),
      tapAction: (tap === 'spin' || tap === 'both' || tap === 'smash') ? tap : tapOf()
    };
  }

  function jsonOf(cfg) { return JSON.stringify(cfg); }

  /* 앱이 바로 받는 커스텀 스킴 주소 — TWA·크롬 모두에서 가장 잘 열립니다 */
  function deepUrl(cfg, choose) {
    return SCHEME + '://wallpaper?c=' + encodeURIComponent(jsonOf(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '');
  }

  /* 크롬 일반 탭에서 확실히 열리는 intent 주소 — 커스텀 스킴이 막힐 때의 두 번째 길 */
  function intentUrl(cfg, choose) {
    return 'intent://wallpaper?c=' + encodeURIComponent(jsonOf(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '') +
      '#Intent;scheme=' + SCHEME + ';package=' + PKG + ';end';
  }

  /* 앱 안 설정 화면(잠금/홈 다시 고르기 · 터치 동작)을 바로 엽니다 */
  function settingsUrl() {
    return SCHEME + '://wallpaper?open=settings';
  }

  function go(url) {
    try { root.location.href = url; return true; } catch (e) { return false; }
  }

  /* 앱이 안 열렸으면(화면이 그대로면) 두 번째 길로 한 번 더 */
  function goWithFallback(url, fallback) {
    go(url);
    if (!fallback || !root.setTimeout) return;
    root.setTimeout(function () {
      try {
        if (root.document && root.document.visibilityState === 'hidden') return;   /* 앱이 떠서 넘어갔습니다 */
      } catch (e) { /* 무시 */ }
      go(fallback);
    }, 1200);
  }

  /* opts.choose = 잠금/홈 화면 다시 고르기 · opts.tap = 이번 터치 동작 */
  function apply(state, opts) {
    opts = opts || {};
    var tap = setTap(opts.tap || tapOf());
    var cfg = configOf(state, tap);
    var choose = !!opts.choose;

    var b = bridge();
    if (b) {
      try {
        if (typeof b.setWallpaperConfig === 'function') b.setWallpaperConfig(jsonOf(cfg));
        if (choose && typeof b.openWallpaperChooser === 'function') b.openWallpaperChooser();
        else if (typeof b.openLiveWallpaper === 'function') b.openLiveWallpaper();
        return true;
      } catch (e) { /* 브리지가 거절하면 딥링크로 한 번 더 */ }
    }
    if (isAndroid() && root.location) {
      if (choose) goWithFallback(deepUrl(cfg, true), intentUrl(cfg, true));
      else goWithFallback(deepUrl(cfg, false), intentUrl(cfg, false));
      return true;
    }
    return false;
  }

  /* 화면에 띄울 한 줄 안내 — 환경마다 다릅니다 */
  function hintText() {
    if (bridge() || isAndroid()) {
      return '지금 고른 색 그대로 폰 바탕화면에 떠요 · 톡 치면 ' + tapName(tapOf()) + '!';
    }
    return '안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요.';
  }

  BM.wallpaper = {
    PKG: PKG, SCHEME: SCHEME, TAPS: TAPS,
    bridge: bridge, isAndroid: isAndroid,
    configOf: configOf, jsonOf: jsonOf,
    deepUrl: deepUrl, intentUrl: intentUrl, settingsUrl: settingsUrl,
    apply: apply, openSettings: function () { return go(settingsUrl()); },
    tapOf: tapOf, setTap: setTap, tapName: tapName, hintText: hintText
  };
})(typeof window !== 'undefined' ? window : this);
