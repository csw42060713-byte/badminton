/* ============================================================
 * test/v1140.test.js — bm-v1.146.0
 *
 *   2026-12-04 📲 홈 화면에 앱 추가(아이폰 PWA 설치 안내) 반영을 고정하는 테스트입니다.
 *   미리보기 `/workspace/badminton-ux-preview-ios-pwa` 의 동작·문구·스타일을 그대로 옮겼는지 봅니다.
 *
 *   1) MY 탭 입구 — 계정 카드 아래 한 줄 버튼(.install-entry) · standalone 에서는 숨김
 *   2) 환경 판정 — iOS Safari / iOS 인앱·다른 브라우저 / 안드로이드 / 데스크톱
 *   3) 시트 — iOS 3단계 · 인앱은 Safari 열기 + 링크 복사 · 안드로이드는 메뉴 안내
 *   4) 설치 파일 — apple-touch-icon 192·512 · manifest standalone
 *   5) 버전 · 배선
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var P = BM.pwa;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var UA = {
    iosSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    iosKakao: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 24.1.0',
    android: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  };

  test('v1.140 PWA: 모듈이 MY 화면과 같은 이름공간에 올라 있다', function () {
    ok(P && typeof P.detect === 'function', 'BM.pwa.detect');
    ok(P && typeof P.tap === 'function', 'BM.pwa.tap');
  });

  test('v1.140 PWA: 아이폰 Safari · 인앱 · 안드로이드 · 데스크톱을 갈라 본다', function () {
    eq(P.detect({ ua: UA.iosSafari, standalone: false }).kind, 'ios-safari', '아이폰 Safari');
    eq(P.detect({ ua: UA.iosKakao, standalone: false }).kind, 'ios-inapp', '아이폰 카카오톡');
    eq(P.detect({ ua: UA.android, standalone: false }).kind, 'android', '안드로이드');
    eq(P.detect({ ua: UA.desktop, standalone: false }).kind, 'desktop', '데스크톱');
  });

  test('v1.140 PWA: 이미 홈 화면 앱(standalone)으로 열렸으면 입구를 그리지 않는다', function () {
    eq(P.detect({ ua: UA.iosSafari, standalone: true }).standalone, true, 'standalone');
    var my = readRoot('js/views/my.js');
    includes(my, 'entryHtml', '입구 그리기');
    includes(my, 'standalone', 'standalone 판정 사용');
    includes(my, 'data-act="install-app"', '버튼 배선');
    includes(my, '홈 화면에 앱 추가', '버튼 문구');
  });

  test('v1.140 PWA: 안내 시트는 iOS 3단계와 인앱(사파리 열기·링크 복사)을 담는다', function () {
    var my = readRoot('js/views/my.js');
    includes(my, '공유', '공유 버튼 안내');
    includes(my, '홈 화면에 추가', '홈 화면에 추가 안내');
    includes(my, 'Safari', '사파리 열기');
    includes(my, '링크 복사', '링크 복사');
    includes(my, 'ipwa__steps', '3단계 목록');
  });

  test('v1.140 PWA: 스타일은 .install-entry · .ipwa__* 로 들어 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.install-entry {', '입구 버튼');
    includes(css, '.ipwa__steps', '3단계 목록 스타일');
    includes(css, '.ipwa__notice', '인앱 안내 상자');
    includes(css, '.ipwa__link', '링크 상자');
  });

  test('v1.140 PWA: index.html 은 apple-touch-icon 192·512 를 모두 알려 준다', function () {
    if (!hasNode) return;
    var html = readRoot('index.html');
    includes(html, 'apple-touch-icon" sizes="192x192" href="icons/icon-192.png"', '192 아이콘');
    includes(html, 'apple-touch-icon" sizes="512x512" href="icons/icon-512.png"', '512 아이콘');
    includes(html, 'manifest.webmanifest', '매니페스트');
  });

  test('v1.140 PWA: 실행 목록에 새 테스트 파일이 들어 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), "test/ux1204-pwa.test.js", '실행 목록');
  });

  test('v1.140 버전: sw · app · push · racket3d · 스타일 캐시 · TWA · README', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.146.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.146.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.146.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.146.0'", 'racket3d REV');
    includes(readRoot('index.html'), 'styles.css?v=20261206-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.146.0', 'TWA 이름');
    eq(twa.appVersion, '1.146.0', 'TWA appVersion');
    eq(twa.appVersionCode, 140, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.146.0', 'README 변경 이력');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
