/* ============================================================
 * wallpaper.js — 📱 폰 바탕화면(안드로이드 라이브 배경화면) 연결 (bm-v1.89.0 → bm-v1.220.0)
 *
 *  bm-v1.220.0 — 셔틀릭스 통합 앱(io.github.csw42060713_byte.badminton · vc216)으로 합쳤습니다.
 *    · 이제 따로 「셔틀릭스 배경화면」 앱을 깔 필요가 없습니다. 딥링크·intent 는 통합 앱
 *      (scheme=shuttlix · shuttlix://wallpaper · shuttlix://settings)을 가리킵니다.
 *    · 예전에 깔아 둔 별도 배경화면 앱(com.shuttlix.wallpaper · shuttlixwp)은 두 번째 길로만 남깁니다.
 *
 *  · 커스텀 라켓 시트에서 고른 색(테두리·거트·그립·효과·바디)과 터치 동작을 그대로
 *    안드로이드 앱의 라이브 배경화면(ShuttlixWallpaperService)에 넘깁니다.
 *  · 넘기는 길은 세 가지입니다.
 *      ① 네이티브 브리지(앱이 WebView로 띄울 때) — window.BadmintonBridge.setWallpaperConfig()
 *         · openLiveWallpaper()
 *      ② 안드로이드(앱 설치) — intent://wallpaper?c=… (패키지 지정) 딥링크를 **누른 그 순간**에
 *         · 크롬·삼성 인터넷은 setTimeout(비동기) 안에서 부른 외부 스킴 이동을 100% 막습니다.
 *           그래서 사용자 클릭과 같은 동기 흐름에서 <a href> 를 눌러 엽니다.
 *         · 앱이 없을 때는 S.browser_fallback_url 로 우리 앱 페이지(?wp=needapp)에 안전하게
 *           돌아옵니다(깨진 ERR_UNKNOWN_URL_SCHEME 페이지 없음).
 *         · 그래도 화면이 그대로면 1.2초 뒤 커스텀 스킴 shuttlix://wallpaper?c=… 를 한 번 더.
 *      ③ 그 밖(PC·아이폰·앱 미설치) — '안드로이드 앱 설치 후 사용할 수 있어요' 안내만 합니다.
 *
 *  bm-v1.122.0 — 승우 님 실기기 제보("내 라켓으로 되지도 않고 홈으로 바뀌지도 않아") 반영
 *    · 순서를 뒤집었습니다: 커스텀 스킴 먼저 → intent:// 나중(비동기, 차단) ⇒ intent:// 먼저(동기).
 *
 *  bm-v1.125.0 — 승우 님 실기기 제보("눌러도 바탕화면이 안 바뀌어" · "설정창이 안 들어가져") 반영
 *    · 앱(TWA) 안에서는 자기 패키지로 가는 intent:// 를 커스텀 탭이 '외부 앱 이동'으로 보고
 *      조용히 막습니다. 그래서 앱 안에서는 shuttlix:// 커스텀 스킴을 먼저 누르고,
 *      0.9초 뒤 화면이 그대로일 때만 intent:// 로 한 번 더 시도합니다(순서 뒤집힘).
 *    · 일반 모바일 브라우저는 그대로 intent:// 먼저 → shuttlix:// 폴백.
 *    · 주소가 길어 인텐트가 버려지지 않게 설정 JSON 을 압축합니다(packed — v·name·빈 색 제외).
 *    · 앱이 설치돼 있는데도 안 열리면 '아이콘 길게 → 바탕화면 설정'을 안내합니다.
 *
 *  bm-v1.126.0 — 바탕화면 APK v5. 승우 님 제보 "바탕화면 바뀌었다고만 뜨는데 바뀌지도 않아".
 *    · 원인은 웹이 아니라 앱(Java) 이었습니다: 이미 셔틀릭스 라이브 배경화면이 떠 있는 기기에서
 *      '📱 폰 바탕화면으로 설정하기'(choose 없이)를 누르면 WallpaperSetupActivity 가 토스트 한 줄만
 *      띄우고 finish() 로 닫아, 잠금 화면에만 걸어 둔 기기에서는 홈 화면을 바꿀 길이 없었습니다.
 *    · APK v5 는 그 경우에도 앱 안 설정 화면(방금 저장된 라켓 미리보기 + '홈 화면 · 잠금 화면
 *      적용하기')을 바로 엽니다. 웹 쪽 동선·문구는 그대로라 이 파일은 바뀌지 않았습니다.
 *
 *  앱(Java) 쪽 WallpaperConfig.java 와 같은 키를 씁니다 — 한쪽만 바꾸지 마세요.
 *    v(=2) · body · frame · frameColor · string · stringColor · grip · gripColor ·
 *    gripColor2 · stencil · stencilColor · charm · charmColor · effect · effectColor ·
 *    name · tapAction · motion · initial
 *
 *  bm-v1.133.0 — '앱 그대로 연동(2)': 앱에서 마지막으로 재생한 모션(bm_wallpaper_motion)과
 *    그립 이니셜 각인(custom.initial)까지 넘깁니다. 바탕화면의 돌리기는 그 모션의
 *    회전 수·속도(twist 반 바퀴 · showcase 한 바퀴 · flip 세 바퀴 · prismspin 두 바퀴)를
 *    그대로 따르고, 그립에는 각인 글자가 세로로 새겨집니다.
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

  /* ── bm-v1.220.0 (2026-12-23) — 셔틀릭스 **통합 앱**(vc216) 하나로 합쳤습니다 ────────────
   *  v1.189.0 에서 별도 앱(com.shuttlix.wallpaper)으로 뗐던 배경화면이 이제 본 앱
   *  io.github.csw42060713_byte.badminton 안에 함께 들어갑니다(android:process=":wallpaper" 로
   *  격리). 이 웹앱은 통합 앱의 문(shuttlix://wallpaper · scheme=shuttlix)으로 라켓을 넘깁니다.
   *  · 예전에 깔아 둔 별도 배경화면 앱(v2.2)은 두 번째 길(shuttlixwp · com.shuttlix.wallpaper)로만
   *    남겨 둡니다 — 안 지운 사람도 막다른 길이 없게.
   *  · 그래도 안 되면 '라켓 코드 복사 → 바탕화면 설정에서 붙여넣기'가 마지막 확실한 길입니다. */
  var PKG = 'io.github.csw42060713_byte.badminton';
  var SCHEME = 'shuttlix';
  var OLD_PKG = 'com.shuttlix.wallpaper';
  var OLD_SCHEME = 'shuttlixwp';
  /* 앱이 없어 되돌아올 때 쓸 기본 주소(지금 화면 주소를 못 읽는 환경에서만) */
  var APP_URL = 'https://csw42060713-byte.github.io/badminton/';
  var APP_ORIGIN = 'https://csw42060713-byte.github.io/badminton';
  /* bm-v1.220.0 — 「셔틀릭스 통합 앱」(v2.2 · vc216) 받기 링크 (wp.html · 시트 카드 공용)
   *  2026-12-23 — 통합 APK vc216 (versionCode 216 · 1.219.0 · 셔틀릭스 앱 + 배경화면 v2.2)
   *  https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk */
  var APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk';
  /* 앱이 없어 돌아왔을 때 표시 — 주소에 이 표시가 있으면 한 번 안내합니다 */
  var NEED_APP = 'wp=needapp';

  /* 터치 동작 — 기기에 남겨 두고 다음에도 그대로 씁니다 */
  var TAP_KEY = 'bm_wallpaper_tap';
  var TAPS = [
    { id: 'smash', emoji: '⚡', name: '스매시', hint: '터치하면 라켓이 내려칩니다' },
    { id: 'spin', emoji: '🌀', name: '라켓 돌리기', hint: '터치하면 라켓이 한 바퀴 돕니다' },
    { id: 'both', emoji: '🎲', name: '번갈아', hint: '칠 때마다 스매시와 돌리기가 번갈아' }
  ];

  /* bm-v1.133.0 — 앱(3D 라켓)에서 마지막으로 재생한 모션.
   *  바탕화면의 '돌리기'가 이 모션의 회전 수·속도를 그대로 따릅니다(앱과 같은 결). */
  var MOTION_KEY = 'bm_wallpaper_motion';
  var MOTIONS = ['twist', 'showcase', 'flip', 'prismspin', 'flare'];

  function motionOf() {
    try {
      var v = root.localStorage && root.localStorage.getItem(MOTION_KEY);
      if (MOTIONS.indexOf(v) >= 0) return v;
    } catch (e) { /* 사생활 보호 모드 등 */ }
    return 'showcase';
  }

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

  /* bm-v1.124.0 — 앱(APK·TWA) 안에서 열렸는지.
   *  · WebView 브리지가 있거나, TWA 가 남기는 referrer(android-app://패키지)가 있으면 앱 안입니다.
   *  · 그 밖은 모두 '웹' — 웹에서는 바탕화면 설정 단추를 하나만 보여 줍니다(축소 정리 ③). */
  function appEnv() {
    if (bridge()) return true;
    try {
      var d = root.document;
      var ref = String((d && d.referrer) || '');
      if (ref.indexOf('android-app://') === 0) return true;
      if (/android-app:\/\//.test(ref)) return true;
    } catch (e) { /* referrer를 못 읽으면 웹으로 봅니다 */ }
    return false;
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
      /* bm-v1.127.0 — 참(손잡이 끝 장식)이 빠져 있어 바탕화면에 참이 안 떴습니다.
       *  앱(WallpaperConfig)은 v1.121.0부터 charm·charmColor 를 받고 있었는데
       *  웹이 보내지 않았습니다 — 여기서 채웁니다. */
      charm: String(c.charm || 'none'), charmColor: color('charm', c.charm),
      effect: String(c.effect || 'none'), effectColor: color('effect', c.effect),
      tapAction: (tap === 'spin' || tap === 'both' || tap === 'smash') ? tap : tapOf(),
      /* bm-v1.133.0 — 앱 그대로(2): 앱에서 고른 모션과 그립 각인까지 넘깁니다 */
      motion: motionOf(),
      initial: String(c.initial || '')
      /* bm-v1.167.0 — 각오 배경 제거로 bg(사자성어)·daily(매일 할 운동)는 보내지 않습니다.
       *  앱(WallpaperConfig)은 키가 없으면 기본값을 쓰므로 예전 APK 에서도 바탕화면이 깨지지 않습니다. */
    };
  }

  function jsonOf(cfg) { return JSON.stringify(cfg); }

  /* 앱으로 가는 주소 압축 (bm-v1.125.0)
   *  · 크롬·삼성 인터넷은 intent 주소가 길면(대략 2,000자) 조용히 버립니다.
   *  · v(설정 버전)는 앱이 읽지 않습니다.
   *  · name 은 앱이 body 로 그대로 만들 수 있어 보내지 않습니다(바디 이름 = 라켓 이름).
   *  · 빈 색('')은 보내지 않습니다 — 앱이 팔레트 기본색으로 채웁니다.
   *  · 한 값은 24자까지만(앱도 24자까지만 받습니다).
   *  받는 쪽(WallpaperConfig.parse)은 키가 없으면 기본값을 쓰므로 왕복이 깨지지 않습니다. */
  function packed(cfg) {
    var out = {};
    for (var k in cfg) {
      if (!Object.prototype.hasOwnProperty.call(cfg, k)) continue;
      if (k === 'v' || k === 'name') continue;
      var v = cfg[k];
      if (v === '' || v === null || v === undefined) continue;
      var s = String(v);
      /* bm-v1.167.0 — 각오 배경 제거로 daily 40자 예외도 없앴습니다 */
      var cap = 24;
      out[k] = s.length > cap ? s.slice(0, cap) : s;
    }
    return out;
  }

  function packedJson(cfg) { return JSON.stringify(packed(cfg)); }

  /* 앱이 바로 받는 커스텀 스킴 주소 — intent:// 가 막힌 브라우저에서 한 번 더 시도하는 두 번째 길 */
  function deepUrl(cfg, choose) {
    return SCHEME + '://wallpaper?c=' + encodeURIComponent(packedJson(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '');
  }

  /* 앱이 없을 때 되돌아올 우리 앱 페이지 — 지금 보고 있는 그 화면(주소 표시줄·해시는 뺍니다) */
  function pageUrl() {
    try {
      var h = String(root.location && root.location.href || '');
      var cut = h.indexOf('#');
      if (cut >= 0) h = h.slice(0, cut);
      return h || APP_URL;
    } catch (e) { return APP_URL; }
  }

  /* 미설치 크롬에서 intent:// 가 깨진 페이지로 가지 않고 돌아올 주소 (표시 하나를 붙입니다) */
  function fallbackUrl() {
    var u = pageUrl();
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + NEED_APP;
  }

  function intentHeadFor(scheme, pkg) {
    return '#Intent;scheme=' + scheme + ';package=' + pkg +
      ';S.browser_fallback_url=' + encodeURIComponent(fallbackUrl()) + ';end';
  }

  function intentHead() {
    return intentHeadFor(SCHEME, PKG);
  }

  /* 안드로이드 크롬·삼성 인터넷·TWA 에서 확실히 열리는 intent 주소 — 지금은 이게 첫 번째 길 */
  function intentUrl(cfg, choose) {
    return 'intent://wallpaper?c=' + encodeURIComponent(packedJson(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '') + intentHead();
  }

  /* 옛 APK(v7~v14, 셔틀릭스 앱 안)로 가는 주소 — 두 번째 길 */
  function legacyDeepUrl(cfg, choose) {
    return OLD_SCHEME + '://wallpaper?c=' + encodeURIComponent(packedJson(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '');
  }

  function legacyIntentUrl(cfg, choose) {
    return 'intent://wallpaper?c=' + encodeURIComponent(packedJson(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash') +
      (choose ? '&choose=1' : '') + intentHeadFor(OLD_SCHEME, OLD_PKG);
  }

  /* bm-v1.127.0 — 마지막 길: 앱 링크(https).
   *  · 크롬·삼성 인터넷이 intent:// 와 shuttlix:// 를 모두 막는 기기가 있습니다.
   *  · 매니페스트에 /badminton/wp.html 을 WallpaperSetupActivity 가 받도록 등록해 두어,
   *    앱이 설치·확인돼 있으면 이 주소로 이동하는 순간 앱이 바로 받습니다(안내 화면 없이).
   *  · 앱이 없으면 wp.html 이 열려 '아이콘 길게 → 바탕화면 설정' 안내를 보여 줍니다(막다른 길 없음). */
  function appLinkUrl(cfg) {
    return APP_ORIGIN + '/wp.html?c=' + encodeURIComponent(packedJson(cfg)) +
      '&tap=' + encodeURIComponent(cfg.tapAction || 'smash');
  }

  /* 앱 안 설정 화면(잠금/홈 다시 고르기 · 터치 동작)을 바로 엽니다 — 통합 앱 shuttlix://settings */
  function settingsUrl() {
    return SCHEME + '://settings?open=settings';
  }

  function settingsIntentUrl() {
    return 'intent://settings?open=settings' + intentHead();
  }

  /* 앱이 없을 때 보여 줄 한 줄 — 주소에 표시가 있으면 한 번만 안내하고 주소를 지웁니다 */
  function noticeFallback() {
    try {
      var l = root.location, d = root.document;
      if (!l || !d) return false;
      var search = String(l.search || '');
      if (search.indexOf(NEED_APP) < 0) return false;
      if (BM.ui && typeof BM.ui.toast === 'function') {
        BM.ui.toast('셔틀릭스 앱이 이미 설치돼 있다면, 홈 화면의 셔틀릭스 아이콘을 길게 눌러 「바탕화면 설정」을 열어 주세요', 'error');
      }
      if (root.history && typeof root.history.replaceState === 'function') {
        root.history.replaceState(null, '', String(l.href).replace('?' + NEED_APP, '').replace('&' + NEED_APP, ''));
      }
      return true;
    } catch (e) { return false; }
  }

  function go(url) {
    try { root.location.href = url; return true; } catch (e) { return false; }
  }

  /* 사용자가 누른 그 순간(동기)에 intent:// 를 엽니다.
   * setTimeout 안에서 부르면 크롬·삼성 인터넷이 사용자 제스처가 없다고 보고 100% 막습니다.
   * <a href> 를 만들어 눌러야 TWA·커스텀 탭에서도 '링크를 눌렀다'로 인정됩니다. */
  function launch(url) {
    var d = null;
    try { d = root.document; } catch (e) { d = null; }
    if (d && typeof d.createElement === 'function' && d.body) {
      try {
        var a = d.createElement('a');
        a.setAttribute('href', url);
        a.setAttribute('rel', 'noopener');
        a.style.display = 'none';
        d.body.appendChild(a);
        a.click();
        if (root.setTimeout) {
          root.setTimeout(function () {
            try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e) { /* 무시 */ }
          }, 2000);
        }
        return true;
      } catch (e) { /* 앵커를 못 만들면 location 으로 */ }
    }
    return go(url);
  }

  /* 앱이 안 열렸으면(화면이 그대로면) 두 번째 길로 한 번 더 (기본 1.2초) */
  function thenFallback(url, ms) {
    if (!url || !root.setTimeout) return;
    root.setTimeout(function () {
      try {
        if (root.document && root.document.visibilityState === 'hidden') return;   /* 앱이 떠서 넘어갔습니다 */
      } catch (e) { /* 무시 */ }
      go(url);
    }, ms || 1200);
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
      /* ① 통합 앱(io.github.csw42060713_byte.badminton)을 **누른 그 순간(동기)** 패키지 지정 intent 로.
       *    앱(TWA) 안에서도 자기 패키지로 가는 intent:// 는 커스텀 탭이 막지 않습니다.
       * ② 화면이 그대로면 통합 앱 스킴(shuttlix://)으로 한 번 더.
       * ③ 그래도 그대로면 옛 별도 배경화면 앱(shuttlixwp · com.shuttlix.wallpaper) 주소로 한 번 더 —
       *    지운 사람은 조용히 지나갑니다.
       * ④ 마지막은 안내(코드 복사 → 붙여넣기). */
      launch(intentUrl(cfg, choose));
      thenFallback(deepUrl(cfg, choose), 1200);
      thenFallback(legacyIntentUrl(cfg, choose), 2600);
      /* ④ 그래도 그대로면 안내 페이지(wp.html) — 거기서 '코드 복사'로 마무리합니다 */
      thenFallback(appLinkUrl(cfg), 3800);
      return true;
    }
    return false;
  }

  /* 라켓 코드 복사 — 딥링크가 막히는 기기에서도 **반드시** 넘길 수 있는 마지막 길.
   *  배경화면 앱 설정 화면의 '붙여넣기 → 적용'에 그대로 들어갑니다. */
  function copyCode(state, tap) {
    var cfg = configOf(state, tap || tapOf());
    var text = jsonOf(cfg);
    try {
      if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
        root.navigator.clipboard.writeText(text);
        return text;
      }
    } catch (e) { /* 사생활 보호 모드 등 — 아래 옛 방식으로 */ }
    try {
      var d = root.document;
      if (!d || !d.body) return text;
      var ta = d.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      d.body.appendChild(ta);
      ta.select();
      if (d.execCommand) d.execCommand('copy');
      d.body.removeChild(ta);
    } catch (e) { /* 복사가 막혀도 코드는 돌려줍니다 */ }
    return text;
  }

  /* 화면에 띄울 한 줄 안내 — 환경마다 다릅니다
   *  2026-12-09 18:00 점검 — 웹·아이폰에서 이 안내가 위 '📱 폰 배경화면 저장 9:16'
   *   (사진으로 저장)과 같은 일처럼 읽혀 헷갈렸습니다. 두 가지가 어떻게 다른지 한 줄로 밝힙니다. */
  function hintText() {
    if (appEnv() || isAndroid()) {
      return '지금 고른 색 그대로 셔틀릭스 앱에서 폰 바탕화면으로 떠요 · 톡 치면 ' + tapName(tapOf()) + '!';
    }
    return '안드로이드 셔틀릭스 앱 하나로 사진이 아니라 톡 치면 스매시하는 움직이는 라이브 바탕화면을 쓸 수 있어요.';
  }

  BM.wallpaper = {
    PKG: PKG, SCHEME: SCHEME, TAPS: TAPS, APP_URL: APP_URL, APK_URL: APK_URL,
    bridge: bridge, isAndroid: isAndroid, appEnv: appEnv,
    configOf: configOf, jsonOf: jsonOf, packed: packed, packedJson: packedJson,
    deepUrl: deepUrl, intentUrl: intentUrl, appLinkUrl: appLinkUrl, settingsUrl: settingsUrl,
    legacyDeepUrl: legacyDeepUrl, legacyIntentUrl: legacyIntentUrl, copyCode: copyCode,
    OLD_PKG: OLD_PKG, OLD_SCHEME: OLD_SCHEME,
    settingsIntentUrl: settingsIntentUrl, fallbackUrl: fallbackUrl, launch: launch,
    apply: apply,
    /* 앱 안 설정 화면 — 안드로이드에서는 바로, PC·아이폰은 안내만 */
    openSettings: function () {
      if (isAndroid() && root.location) {
        launch(settingsIntentUrl());
        thenFallback(settingsUrl(), 1200);
        return true;
      }
      return false;
    },
    tapOf: tapOf, setTap: setTap, tapName: tapName, hintText: hintText,
    motionOf: motionOf, MOTIONS: MOTIONS,
    noticeFallback: noticeFallback
  };

  /* 앱이 없어 ?wp=needapp 로 돌아온 경우 — 화면이 준비된 뒤 한 번 안내합니다 */
  if (root.setTimeout) {
    try { root.setTimeout(noticeFallback, 900); } catch (e) { /* 무시 */ }
  }
})(typeof window !== 'undefined' ? window : this);
