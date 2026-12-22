/* ============================================================
 * test/ux1213-1900.test.js — bm-v1.186.0 · 2026-12-13 저녁
 *
 *   승우 님 제보 두 가지
 *     ① "셔틀릭스 들어갈때 두번 로딩되는거 거슬려"
 *     ② "앱이 좀더 터치 빠르게 반응되었으면 좋겠어"
 *
 *   ① 진입 '두 번 로딩' 제거
 *     · enterApp()이 init() 전에 스플래시를 걷어, 스플래시 → 스켈레톤(.skeleton) → 본화면 순으로
 *       화면이 두 번 그려지던 것을, init()이 끝나 첫 화면을 그린 **뒤**에 걷도록 옮겼습니다.
 *       init()이 네트워크 지연으로 오래 걸릴 때만 2.5초 안전망(splashGuard)이 걷습니다.
 *     · 서비스워커 controllerchange에서 location.reload()를 부르던 것을 없앴습니다 —
 *       새 버전이 배포된 날 앱을 열면 스플래시가 한 번 더 뜨던 두 번째 원인입니다.
 *       sw.js는 HTML·JS·CSS를 네트워크 우선으로 받으므로 새 워커는 조용히 제어권만 넘겨받고,
 *       새 화면은 다음에 앱을 열 때 반영됩니다.
 *   ② 터치 반응
 *     · touch-action: manipulation 을 html·body·누를 수 있는 요소에 일괄 적용(두 번 탭 확대 대기 제거).
 *       3D 캔버스(.rk3d__cv · .sc__canvas)의 touch-action: none 은 그대로.
 *     · :active 피드백 전환을 60ms로 당기고(예전 90~260ms), 접기 줄(fold__sum)에도 즉시 배경 피드백.
 *     · 하단 탭은 pointerdown에서 바로 켜고(lightTab) 화면 전환은 click에서 — 누른 순간 불이 켜집니다.
 *     · 탭 전환 때 '마지막 활동' 기록(touchActivity)은 다음 틱으로 미뤄 같은 화면을 두 번 그리지 않습니다.
 *     · 첫 화면 그리기 직전에 하던 폭 읽기(revealFilterChip · syncFbar)는 U.afterPaint로 한 프레임 뒤로.
 *     · 화면 전환(viewIn) 200→140ms, 시트 올라오기 260→210ms.
 *   버전(bm-v1.186.0 · styles v=20261214-2 · TWA 178)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function hasNode() {
    try { return typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; }
    catch (e) { return false; }
  }

  function blockOf(src, from, to) {
    var i = src.indexOf(from);
    if (i < 0) return '';
    return src.slice(i, to ? src.indexOf(to, i) : undefined);
  }

  /* =========================================================
   * 1. 진입 두 번 로딩 — 스플래시는 첫 화면 뒤에
   * ========================================================= */

  test('v1.182 진입: enterApp은 init() 전에 스플래시를 걷지 않는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    var enter = blockOf(app, 'function enterApp(', 'function signOut(');
    ok(enter.length > 500, 'enterApp 블록을 찾음');
    var initAt = enter.indexOf('store.actions.init()');
    var firstHide = enter.indexOf('hideSplash()');
    ok(initAt > 0, 'init() 호출이 있음');
    ok(firstHide > initAt, '첫 hideSplash()는 init() 뒤에 있음');
    excludes(enter.slice(0, initAt), 'hideSplash();', 'init() 전에는 스플래시를 걷지 않음');
  });

  test('v1.182 진입: 첫 화면을 그린 뒤에 스플래시를 걷는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    var enter = blockOf(app, 'function enterApp(', 'function signOut(');
    var mountAt = enter.indexOf('mountView(store.state.ui.tab)');
    var hideAfter = enter.indexOf('hideSplash();', mountAt);
    ok(mountAt > 0, 'mountView가 있음');
    ok(hideAfter > mountAt, '본화면을 그린 뒤 hideSplash()');
    /* 온보딩으로 빠지는 길도 첫 화면을 그린 뒤에 걷습니다 */
    var onb = enter.indexOf('showOnboarding(s);');
    ok(onb > 0 && enter.indexOf('hideSplash();', onb) > onb, '온보딩 첫 화면 뒤에도 걷음');
  });

  test('v1.182 진입: init()이 오래 걸릴 때만 2.5초 안전망이 걷는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    includes(app, 'splashGuard = setTimeout(hideSplash, 2500);', '2.5초 안전망');
    var hide = blockOf(app, 'function hideSplash()', 'function setNav(');
    includes(hide, 'if (splashGuard) { clearTimeout(splashGuard); splashGuard = null; }', '안전망은 걷을 때 정리');
    includes(hide, 'if (!sp || splashOff) return;', '한 번만 걷는 잠금 유지');
    /* 스플래시 최소 노출·페이드는 예전 그대로 */
    var m = app.match(/var SPLASH_MIN_MS = (\d+);/);
    ok(m && Number(m[1]) >= 300 && Number(m[1]) <= 500, '최소 노출 300~500ms 유지 — 실제: ' + (m && m[1]));
  });

  test('v1.182 진입: 시작화면(게이트)은 예전처럼 바로 스플래시를 걷는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    var gate = blockOf(app, 'function showGate()', 'function showOnboarding(');
    var hide = gate.indexOf('hideSplash();');
    var mount = gate.indexOf('BM.views.start.mount(');
    ok(hide > 0 && mount > 0 && hide < mount, '게이트는 mount 직전에 걷는다');
  });

  test('v1.182 진입: init()이 알리는 순간과 .then 의 첫 그리기가 겹치지 않는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    includes(app, 'var booting = false;', '진입 중 표시');
    var enter = blockOf(app, 'function enterApp(', 'function signOut(');
    includes(enter, 'booting = true;', '진입할 때 켬');
    includes(enter, 'mountView(store.state.ui.tab);\n      booting = false;', '첫 그리기 뒤에 끔');
    var onChange = blockOf(app, 'function onChange(state)', 'function repaint()');
    includes(onChange, 'if (booting) return;', '진입 중에는 onChange가 따로 그리지 않음');
    includes(enter, 'if (!store) { booting = false; return; }', '저장소가 없어진 경우에도 풀어 둠');
  });

  /* =========================================================
   * 2. 서비스워커 — 새 버전이 넘어와도 새로고침하지 않는다
   * ========================================================= */

  test('v1.182 서비스워커: controllerchange가 화면을 새로고침하지 않는다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    excludes(app, 'location.reload();', '새로고침을 부르지 않음');
    excludes(app, 'reloadForNewVersion', 'reloadForNewVersion 없음');
    excludes(app, 'bm_sw_reloaded_at', '예전 10초 잠금 없음');
    var swBlock = blockOf(app, 'function registerSW()', '/* ---------- 하단 탭/해시');
    includes(swBlock, "navigator.serviceWorker.addEventListener('controllerchange'", 'controllerchange 구독');
    includes(swBlock, 'noteNewVersion();', '새 버전은 표시만 남김');
    var note = blockOf(app, 'function noteNewVersion()', 'function registerSW()');
    includes(note, "setAttribute('data-sw-fresh', '1')", '점검용 표시');
  });

  test('v1.182 서비스워커: 새 워커를 기다리지 않고 넘기는 동작은 그대로', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    var swBlock = blockOf(app, 'function registerSW()', '/* ---------- 하단 탭/해시');
    includes(swBlock, "navigator.serviceWorker.register('sw.js')", '등록 유지');
    includes(swBlock, "postMessage({ type: 'SKIP_WAITING' })", '대기 중 워커 넘기기 유지');
    includes(swBlock, 'reg.update()', '돌아올 때 새 버전 확인 유지');
    /* sw.js 쪽 동작(네트워크 우선 · skipWaiting · claim)도 그대로 — 새 화면이 다음 진입에 반영됩니다 */
    var sw = readRoot('sw.js');
    includes(sw, 'self.skipWaiting()', 'sw skipWaiting');
    includes(sw, 'self.clients.claim()', 'sw claim');
    includes(sw, 'network', 'sw 네트워크 우선');
  });

  /* =========================================================
   * 3. 터치 반응 — CSS
   * ========================================================= */

  test('v1.182 터치: 누를 수 있는 곳은 touch-action: manipulation', function () {
    if (!hasNode()) return;
    var css = readRoot('styles.css');
    includes(css, 'html, body, button, a, summary, label, [role="button"], [data-tab], [data-close] {\n  touch-action: manipulation;\n}',
      '전역 manipulation');
    /* 3D 캔버스는 드래그·회전용이라 none 그대로 */
    includes(css, '.sc__preview.is-drag .sc__canvas { touch-action: none;', '점수판 3D 캔버스 none 유지');
    includes(css, '.rk3d.is-full .rk3d__cv { flex: 1 1 auto; height: auto; min-height: 0; touch-action: none; }',
      '라켓 3D 캔버스 none 유지');
  });

  test('v1.182 터치: :active 피드백은 60ms로 당기고 접기 줄에도 반응을 더한다', function () {
    if (!hasNode()) return;
    var css = readRoot('styles.css');
    includes(css, '.btn, .iconbtn, .linkbtn, .chip, .pill, .tab, .mtab, .seg__btn, .matchpill, .heartchip,',
      '누를 곳 목록');
    includes(css, 'transition-duration: 60ms;', '60ms 전환');
    includes(css, '.fold__sum:active { background: color-mix(in srgb, var(--text) 4.5%, transparent); }',
      '접기 줄 즉시 배경');
    includes(css, '.btn:active { transform: scale(0.972); }', '버튼 눌림 유지');
    includes(css, '.tab:active { transform: scale(0.94); }', '탭 눌림 유지');
    /* 화면 전환·시트 애니메이션도 조금 더 빠르게 */
    includes(css, '.view.is-enter { animation: viewIn 140ms cubic-bezier(0.22, 0.8, 0.3, 1); }', '화면 전환 140ms');
    includes(css, 'transition: transform 210ms cubic-bezier(0.22, 1, 0.36, 1);', '시트 210ms');
  });

  test('v1.182 터치: 스플래시 페이드와 3D 화면 스타일은 그대로', function () {
    if (!hasNode()) return;
    var css = readRoot('styles.css');
    includes(css, '.splash.is-off { opacity: 0; visibility: hidden; pointer-events: none; }', '스플래시 페이드 유지');
    includes(css, 'transition: opacity 340ms cubic-bezier(0.22, 0.61, 0.36, 1), visibility 0s linear 340ms;',
      '340ms 페이드 유지');
    includes(css, 'grid-template-columns: repeat(5, 1fr);', '하단 탭 5칸 유지');
  });

  /* =========================================================
   * 4. 터치 반응 — 하단 탭 · 미뤄 둔 그리기
   * ========================================================= */

  test('v1.182 탭: 손가락이 닿는 순간(pointerdown) 그 탭을 먼저 켠다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    includes(app, 'function lightTab(id) {', 'lightTab');
    var nav = blockOf(app, "nav.addEventListener('pointerdown'", "nav.addEventListener('pointercancel'");
    includes(nav, 'lightTab(btn.getAttribute(\'data-tab\'));', 'pointerdown에서 켬');
    includes(app, "{ passive: true });", '스크롤을 막지 않는 passive');
    includes(app, "b.setAttribute('aria-current', on ? 'page' : 'false');", '읽어 주기 이름도 함께');
    /* 실제 상태는 언제나 click이 정합니다 */
    var click = blockOf(app, "nav.addEventListener('click'", 'var heartsBtn');
    includes(click, 'store.actions.setTab(id);', 'click에서 탭 전환');
  });

  test('v1.182 탭: 마지막 활동 기록은 화면을 그린 다음 틱에 남긴다', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    var click = blockOf(app, "nav.addEventListener('click'", 'var heartsBtn');
    includes(click, 'setTimeout(function () { if (store) store.actions.touchActivity(); }, 0);',
      'touchActivity는 다음 틱');
    excludes(click.replace(/setTimeout\(function \(\) \{ if \(store\) store\.actions\.touchActivity\(\); \}, 0\);/, ''),
      'touchActivity()', '같은 순간에 부르지 않음');
    /* touchActivity 자체(3분 잠금·기록)는 그대로 */
    var store = readRoot('js/store.js');
    includes(store, 'ACTIVITY_WRITE_MS', '활동 기록 잠금 유지');
  });

  test('v1.182 그리기: 폭을 읽는 맞춤 작업은 첫 화면 뒤로 미룬다', function () {
    if (!hasNode()) return;
    eq(typeof U.afterPaint, 'function', 'U.afterPaint');
    var community = readRoot('js/views/community.js');
    includes(community, 'U.afterPaint(function () { revealFilterChip(root, false); });', '커뮤니티 칩 위치');
    var matching = readRoot('js/views/matching.js');
    includes(matching, 'U.afterPaint(function () { syncFbar(root); });', '매칭 필터 줄 흐림');
    /* 그리기 뒤 갱신(update)은 예전처럼 바로 맞춥니다 */
    includes(community, 'revealFilterChip(root, true);', '칩을 고를 때는 그대로 이동');
  });

  test('v1.182 afterPaint: 한 프레임 뒤로 미루고, 프레임이 없으면 그 자리에서 실행', function () {
    var ran = 0, threw = 0;
    var saved = root.requestAnimationFrame;
    try {
      /* requestAnimationFrame이 없는 환경(node) — 그 자리에서 실행 */
      delete root.requestAnimationFrame;
      U.afterPaint(function () { ran++; });
      eq(ran, 1, '프레임이 없으면 바로 실행');
      U.afterPaint(function () { threw++; throw new Error('그리기 뒤 오류'); });
      eq(threw, 1, '오류가 나도 화면은 그대로(삼킴)');
      /* 프레임이 있으면 그 안에서 예약만 하고, 바로는 실행하지 않음 */
      ran = 0; threw = 0;
      var queued = 0;
      root.requestAnimationFrame = function (fn) { queued++; return 1; };
      U.afterPaint(function () { ran++; });
      eq(queued, 1, 'requestAnimationFrame으로 예약');
      eq(ran, 0, '바로 실행하지 않음(첫 그리기를 막지 않음)');
    } finally {
      if (saved === undefined) delete root.requestAnimationFrame;
      else root.requestAnimationFrame = saved;
    }
  });

  /* =========================================================
   * 5. 버전 · 보호
   * ========================================================= */

  test('v1.182 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode()) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.215.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.215.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.215.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.215.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.215.0', 'TWA 이름');
    eq(twa.appVersion, '1.215.0', 'TWA appVersion');
    eq(twa.appVersionCode, 210, 'TWA 코드(직전 177 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1213-1900.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261214-2', 'sw 이력의 스타일 캐시 키');
    includes(readRoot('sw.js'), '두 번 로딩', 'sw 이력에 이번 변경');
  });

  test('v1.182 보호: 실존 선수 이름·비밀값이 새 코드에 없다', function () {
    if (!hasNode()) return;
    ['app.js', 'js/util.js', 'js/views/community.js', 'js/views/matching.js', 'styles.css', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });

  test('v1.182 보호: 기존 탭·화면·시작화면 연결은 그대로', function () {
    if (!hasNode()) return;
    var app = readRoot('app.js');
    ['log', 'matching', 'community', 'coach', 'my'].forEach(function (id) {
      includes(app, "{ id: '" + id + "'", '탭 ' + id);
    });
    includes(app, 'if (sess) enterApp(sess);', '세션이 있으면 바로 앱으로');
    includes(app, 'else showGate();', '없으면 시작화면');
    includes(app, 'BM.auth.bootstrapRecovery', '세션 복구 유지');
    var index = readRoot('index.html');
    includes(index, 'id="splash"', '스플래시 마크업 유지');
    includes(index, 'class="skeleton"', '스켈레톤은 그대로(첫 화면이 그려지면 사라짐)');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
