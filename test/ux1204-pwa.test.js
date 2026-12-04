/* ============================================================
 * test/ux1204-pwa.test.js — 📲 홈 화면에 앱 추가 (iOS PWA 설치 안내 · 로컬 미리보기)
 *
 *   아이폰 사용자는 앱 스토어가 아니라 Safari 의 '홈 화면에 추가'로 앱처럼 씁니다.
 *   그 메뉴가 어디 있는지 모르거나 카카오톡·인스타 안에서 헤매는 일이 많아,
 *   MY 탭 한 줄 버튼에서 기기·브라우저에 맞는 안내 시트를 열어 줍니다.
 *
 *   1) 환경 판정 — iOS Safari / iOS 인앱·다른 브라우저 / 안드로이드 / standalone
 *   2) MY 버튼   — 문구·배선, standalone 에서는 그리지 않음
 *   3) 시트      — iOS 3단계 그림, Safari 열기+링크 복사, 안드로이드 메뉴
 *   4) 설치 파일 — index.html 메타·아이콘, manifest display
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var P = BM.pwa;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function readJson(file) { return JSON.parse(readRoot(file)); }
  function countOf(src, needle) {
    var n = 0, i = 0;
    while (true) {
      var at = src.indexOf(needle, i);
      if (at < 0) return n;
      n++;
      i = at + needle.length;
    }
  }

  var UA = {
    iosSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1',
    iosKakao: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 24.1.0',
    iosInsta: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone14,3; iOS 17_5; ko_KR; ko; scale=3.00; 1170x2532; 660069729)',
    iosNaver: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 1030; 1.0)',
    ipadSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    android: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    androidKakao: 'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.6478.71 Mobile Safari/537.36 KAKAOTALK/24.1.0',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  };

  /* ============================================================
   * 1) 환경 판정
   * ============================================================ */

  test('12-04 PWA: 아이폰 Safari 는 3단계 안내(ios-safari)로 본다', function () {
    var env = P.detect({ ua: UA.iosSafari, standalone: false });
    eq(env.kind, 'ios-safari', '환경');
    eq(env.ios, true, 'iOS');
    eq(env.inapp, false, '인앱 아님');
    eq(env.browser, 'safari', 'Safari');
    eq(env.standalone, false, '브라우저');
  });

  test('12-04 PWA: 아이폰 Chrome 은 Safari 로 열라고 안내한다(ios-other)', function () {
    var env = P.detect({ ua: UA.iosChrome, standalone: false });
    eq(env.kind, 'ios-other', '환경');
    eq(env.browser, 'chrome', 'Chrome');
    eq(env.ios, true, '그래도 iOS');
  });

  test('12-04 PWA: 카카오톡·인스타·네이버 인앱은 이름까지 알아본다', function () {
    eq(P.detect({ ua: UA.iosKakao, standalone: false }).kind, 'ios-inapp', '카톡 환경');
    eq(P.detect({ ua: UA.iosKakao, standalone: false }).inappName, '카카오톡', '카톡 이름');
    eq(P.detect({ ua: UA.iosInsta, standalone: false }).inappName, '인스타그램', '인스타 이름');
    eq(P.detect({ ua: UA.iosNaver, standalone: false }).inappName, '네이버', '네이버 이름');
    eq(P.detect({ ua: UA.iosNaver, standalone: false }).kind, 'ios-inapp', '네이버 환경');
  });

  test('12-04 PWA: 아이패드(iPadOS 13+)도 아이폰과 같이 본다', function () {
    eq(P.detect({ ua: UA.ipadSafari, touch: 5, standalone: false }).kind, 'ios-safari', '손가락 5개 = 아이패드');
    eq(P.detect({ ua: UA.macSafari, touch: 0, standalone: false }).kind, 'desktop', '맥은 데스크톱');
  });

  test('12-04 PWA: 안드로이드 크롬·인앱을 구분한다', function () {
    eq(P.detect({ ua: UA.android, standalone: false }).kind, 'android', '크롬');
    eq(P.detect({ ua: UA.androidKakao, standalone: false }).kind, 'android-inapp', '카톡 안드로이드');
    eq(P.detect({ ua: UA.desktop, standalone: false }).kind, 'desktop', '데스크톱');
  });

  test('12-04 PWA: 이미 홈 화면 앱으로 열려 있으면 standalone', function () {
    eq(P.detect({ ua: UA.iosSafari, standalone: true }).kind, 'standalone', 'navigator.standalone');
    eq(P.detect({ ua: UA.android, standalone: true }).kind, 'standalone', '안드로이드 설치 앱');
  });

  test('12-04 PWA: 복사할 링크는 라이브 주소 — 로컬 미리보기 주소는 쓰지 않는다', function () {
    eq(P.linkOf('http://localhost:8123/index.html#/my'), P.LIVE_URL, 'localhost');
    eq(P.linkOf('http://127.0.0.1:9000/'), P.LIVE_URL, '127.0.0.1');
    eq(P.linkOf('file:///workspace/x/index.html'), P.LIVE_URL, 'file');
    eq(P.linkOf(''), P.LIVE_URL, '없음');
    eq(P.linkOf(P.LIVE_URL + 'index.html#/my'), P.LIVE_URL + 'index.html', '해시는 떼고');
  });

  /* ============================================================
   * 2) MY 한 줄 버튼
   * ============================================================ */

  test('12-04 PWA: MY 버튼 문구와 배선', function () {
    var html = P.entryHtml({ kind: 'ios-safari', ios: true, link: P.LIVE_URL });
    includes(html, '홈 화면에 앱 추가', '버튼 이름');
    includes(html, 'data-act="install-app"', '클릭 배선');
    includes(html, 'data-install="ios-safari"', '환경 표시');
    includes(html, 'install-entry__s', '한 줄 설명');
    includes(html, 'Safari 공유', '아이폰이면 Safari 공유를 짚어 준다');
  });

  test('12-04 PWA: 안드로이드에서 설치 팝업을 잡았으면 버튼이 설치로 바뀐다', function () {
    var off = P.entryHtml({ kind: 'android', android: true, canPrompt: false, link: P.LIVE_URL });
    includes(off, '브라우저 메뉴', '팝업 없을 때는 메뉴 안내');
    var on = P.entryHtml({ kind: 'android', android: true, canPrompt: true, link: P.LIVE_URL });
    includes(on, '앱처럼 전체 화면으로 켜기', '팝업이 있으면 바로 설치');
  });

  test('12-04 PWA: 이미 홈 화면 앱이면 버튼을 그리지 않는다', function () {
    eq(P.entryHtml({ kind: 'standalone', standalone: true }), '', 'standalone 숨김');
  });

  test('12-04 PWA: MY 화면에 버튼이 들어간다', function () {
    var rows = BM.fixtures.demo();
    var state = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(BM.seed.ME)), rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: { log: { date: U.ymd(), cond: 6, minutes: 60, done: [], pain: [], weakness: [], note: '' } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' }, chatRoom: null, coachTab: 'feedback', coachPlayer: null, composer: '', replyTo: null },
      prefs: {}, queue: []
    };
    var html = BM.views.my.render(state);
    includes(html, 'data-act="install-app"', 'MY 버튼');
    includes(html, '홈 화면에 앱 추가', '버튼 문구');
    /* 계정 카드 바로 아래 — 설정 목록 위쪽이라 찾기 쉽고 레이아웃을 밀지 않는다 */
    ok(html.indexOf('install-entry') > html.indexOf('data-region="account"'), '계정 카드 뒤');
  });

  /* ============================================================
   * 3) 안내 시트
   * ============================================================ */

  test('12-04 PWA: iOS Safari 시트는 공유 → 홈 화면에 추가 → 추가 3단계', function () {
    var body = P.sheetBody({ kind: 'ios-safari', ios: true, link: P.LIVE_URL });
    eq(countOf(body, 'class="ipwa__step"'), 3, '3단계');
    includes(body, '공유', '1단계');
    includes(body, '홈 화면에 추가', '2단계');
    includes(body, '<b>추가</b>', '3단계');
    includes(body, 'ipwa__art--share', '공유 그림');
    includes(body, 'ipwa__art--menu', '메뉴 그림');
    includes(body, 'ipwa__art--add', "'추가' 그림");
    includes(body, 'data-close="1"', '닫기');
    excludes(body, 'data-ipwa-copy', 'Safari 면 복사 버튼은 필요 없다');
  });

  test('12-04 PWA: iOS 인앱은 Safari 열기 안내 + 링크 복사 버튼', function () {
    var body = P.sheetBody({ kind: 'ios-inapp', ios: true, inapp: true, inappName: '카카오톡', link: P.LIVE_URL });
    includes(body, '지금 브라우저에서는 홈 화면 추가가 안 보일 수 있어요', '안내 문구');
    includes(body, 'Safari로 열어 주세요', 'Safari 로 열기');
    includes(body, 'data-ipwa-copy="1"', '링크 복사 버튼');
    includes(body, U.esc(P.LIVE_URL), '복사할 주소를 보여 준다');
    includes(body, '카카오톡', '어느 앱인지 짚어 준다');
    excludes(body, 'ipwa__art--add', '3단계 그림은 iOS Safari 에서만');
  });

  test('12-04 PWA: 아이폰 다른 브라우저도 같은 Safari 안내를 쓴다', function () {
    var body = P.sheetBody({ kind: 'ios-other', ios: true, browser: 'chrome', link: P.LIVE_URL });
    includes(body, '지금 브라우저에서는 홈 화면 추가가 안 보일 수 있어요', '안내 문구');
    includes(body, 'Safari로 열어 주세요', 'Safari 안내');
    includes(body, 'data-ipwa-copy="1"', '링크 복사');
    includes(body, 'Chrome', '브라우저 이름');
  });

  test('12-04 PWA: 안드로이드는 브라우저 메뉴(⋮ → 홈 화면에 추가) 안내', function () {
    var body = P.sheetBody({ kind: 'android', android: true, link: P.LIVE_URL });
    includes(body, '⋮', '메뉴 버튼');
    includes(body, '홈 화면에 추가', '메뉴 이름');
    includes(body, '앱 설치', '설치 팝업 이름');
    eq(countOf(body, 'class="ipwa__step"'), 2, '2단계');
  });

  test('12-04 PWA: 안드로이드 인앱은 Chrome 으로 열라고 안내한다', function () {
    var body = P.sheetBody({ kind: 'android-inapp', android: true, inapp: true, inappName: '카카오톡', link: P.LIVE_URL });
    includes(body, 'Chrome으로 열기', 'Chrome 안내');
    includes(body, '홈 화면 추가가 안 보여요', '인앱 안내');
    includes(body, 'data-ipwa-copy="1"', '링크 복사');
  });

  test('12-04 PWA: 데스크톱은 주소창 설치 아이콘을 알려 준다', function () {
    var body = P.sheetBody({ kind: 'desktop', link: P.LIVE_URL });
    includes(body, '설치 아이콘', '주소창 안내');
    includes(body, 'Safari', '휴대폰은 Safari');
    includes(body, 'Chrome', '안드로이드는 Chrome');
  });

  test('12-04 PWA: standalone 에서 시트를 열어도 할 일이 없다고만 말한다', function () {
    var body = P.sheetBody({ kind: 'standalone', standalone: true });
    includes(body, '홈 화면 앱', '이미 설치됨');
    includes(body, 'data-close="1"', '닫기');
    excludes(body, 'ipwa__step', '단계 없음');
    excludes(body, 'data-ipwa-copy', '복사 없음');
  });

  /* ============================================================
   * 4) 설치 파일 (index.html · manifest)
   * ============================================================ */

  test('12-04 PWA: index.html 아이폰 메타와 아이콘', function () {
    if (!hasNode) return;
    var html = readRoot('index.html');
    includes(html, '<meta name="apple-mobile-web-app-capable" content="yes">', '홈 화면 앱 실행');
    includes(html, '<meta name="apple-mobile-web-app-title" content="셔틀릭스">', '홈 화면 이름');
    includes(html, '<meta name="apple-mobile-web-app-status-bar-style"', '상태 바');
    includes(html, '<link rel="apple-touch-icon" sizes="192x192" href="icons/icon-192.png">', '192 아이콘');
    includes(html, '<link rel="apple-touch-icon" sizes="512x512" href="icons/icon-512.png">', '512 아이콘');
    includes(html, '<link rel="manifest" href="manifest.webmanifest">', '매니페스트');
    includes(readRoot('js/views/my.js'), 'BM.pwa = pwaInstall', 'MY 안의 설치 안내');
    ok(/styles\.css\?v=\d{8}-\d+/.test(html), '스타일 캐시 키');
  });

  test('12-04 PWA: manifest 는 standalone · 아이콘 192/512', function () {
    if (!hasNode) return;
    var m = readJson('manifest.webmanifest');
    eq(m.display, 'standalone', 'display');
    eq(m.start_url, './index.html', '시작 주소');
    var srcs = (m.icons || []).map(function (i) { return i.src; });
    ok(srcs.indexOf('icons/icon-192.png') >= 0, '192');
    ok(srcs.indexOf('icons/icon-512.png') >= 0, '512');
    ok(srcs.indexOf('icons/icon-maskable-512.png') >= 0, 'maskable');
  });

  test('12-04 PWA: 버튼 배선이 MY 화면 클릭 처리에 연결되어 있다', function () {
    if (!hasNode) return;
    var my = readRoot('js/views/my.js');
    includes(my, "ev.target.closest('[data-act=\"install-app\"]')", '클릭 처리');
    includes(my, 'BM.pwa.tap()', '안내 열기');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
