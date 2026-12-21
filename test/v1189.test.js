/* ============================================================
 * test/v1189.test.js — bm-v1.189.0 (2026-12-15)
 *   📱 폰 바탕화면을 **처음부터 새 앱**으로 (라켓 1:1 · 거트 수명 → 끊김)
 *
 *  배경(사용자 제보): "배경화면 아예 안되니까 그냥 처음부터 다시 구현해봐
 *   앱 배드민턴 라캣이랑 똑같이 되고 거트 시간 설정해놓으면 끊어지게"
 *
 *  1) 앱 분리    — 셔틀릭스 앱(TWA)과 같은 패키지에 얹혀 있던 v7~v14 를 버리고
 *                  `com.shuttlix.wallpaper` 라는 작은 앱 하나로 (덮어 설치·R8·WebView 위험 제거)
 *  2) 웹 → 앱    — intent://(새 패키지) → shuttlixwp:// → 옛 APK → 안내 페이지 순서
 *  3) 코드 복사  — 딥링크가 막히는 기기의 마지막 길(붙여넣기)
 *  4) 거트 수명  — StringLife(순수 자바) · 화면(30일/7일/1일/1시간/10분/30초)
 *  5) 끊긴 모습  — WallpaperArt 가 틈·말린 끝·늘어진 가닥·풀린 섬유로 그린다
 *  6) 검은 화면 방지 — 서비스가 콜백을 기다리지 않고 스스로 프레임을 시도한다
 *  7) 매니페스트 — 라이브 배경화면 서비스·설정 화면·딥링크 두 문
 *  8) 버전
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
  function fileExists(rel) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, rel));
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
   * 1. 앱 분리 — 패키지·스킴이 새 앱으로
   * ============================================================ */

  test('v1.189 분리: 배경화면은 별도 앱(com.shuttlix.wallpaper) · 스킴 shuttlixwp', function () {
    eq(W.PKG, 'com.shuttlix.wallpaper', '새 배경화면 앱 패키지');
    eq(W.SCHEME, 'shuttlixwp', '새 스킴');
    eq(W.OLD_PKG, 'io.github.csw42060713_byte.badminton', '옛 APK 패키지(두 번째 길)');
    eq(W.OLD_SCHEME, 'shuttlix', '옛 스킴(두 번째 길)');
    /* 새 앱 주소에는 옛 패키지가 들어가지 않는다 */
    var cfg = W.configOf(stateWith(RC.blankCustom()));
    excludes(W.intentUrl(cfg), 'io.github.csw42060713_byte.badminton', '첫 길은 새 앱');
    includes(W.legacyIntentUrl(cfg), 'io.github.csw42060713_byte.badminton', '옛 APK 는 따로');
    includes(W.legacyDeepUrl(cfg), 'shuttlix://wallpaper', '옛 스킴은 따로');
  });

  /* ============================================================
   * 2. 웹 → 앱 순서 (안드로이드)
   * ============================================================ */

  test('v1.189 순서: 새 앱 intent → 새 스킴 → 옛 APK → 안내 페이지', function () {
    if (!hasNode) return;
    var src = readRoot('js/wallpaper.js');
    var block = src.slice(src.indexOf('/* ① 새 배경화면 앱'));
    includes(block, 'launch(intentUrl(cfg, choose))', '① 새 앱 intent (동기 클릭)');
    includes(block, 'thenFallback(deepUrl(cfg, choose), 1200)', '② 새 스킴');
    includes(block, 'thenFallback(legacyIntentUrl(cfg, choose), 2600)', '③ 옛 APK');
    includes(block, 'thenFallback(appLinkUrl(cfg), 3800)', '④ 안내 페이지');
    ok(block.indexOf('intentUrl(cfg, choose)') < block.indexOf('deepUrl(cfg, choose)'), 'intent 가 먼저');
    ok(block.indexOf('legacyIntentUrl') > block.indexOf('deepUrl(cfg, choose)'), '옛 APK 는 그 다음');
    excludes(block, 'setTimeout(function () {\n        launch(', '타이머 안에서 열지 않는다(브라우저가 막습니다)');
  });

  test('v1.189 순서: intent 주소가 새 패키지·스킴을 지정한다', function () {
    var cfg = W.configOf(stateWith(RC.blankCustom()), 'spin');
    var url = W.intentUrl(cfg, true);
    ok(url.indexOf('intent://wallpaper?c=') === 0, 'intent 주소');
    includes(url, ';scheme=shuttlixwp;package=com.shuttlix.wallpaper;', '스킴·패키지');
    includes(url, '&tap=spin', '터치 동작');
    includes(url, '&choose=1', '홈/잠금 다시 고르기');
    includes(url, 'S.browser_fallback_url=', '되돌아올 주소');
    ok(url.slice(-4) === ';end', 'end 로 끝난다');
    /* 새 앱이 읽는 쿼리 이름 그대로 */
    var raw = url.slice('intent://wallpaper?c='.length, url.indexOf('&tap='));
    eq(JSON.parse(decodeURIComponent(raw)).tapAction, 'spin', 'JSON 안 tapAction');
  });

  /* ============================================================
   * 3. 라켓 코드 복사 — 딥링크가 막히는 기기의 마지막 길
   * ============================================================ */

  test('v1.189 코드: 라켓 코드가 앱(Java)과 같은 키의 JSON 한 줄로 나온다', function () {
    eq(typeof W.copyCode, 'function', 'copyCode');
    var st = stateWith(RC.blankCustom());
    var code = W.copyCode(st);
    ok(typeof code === 'string' && code.length > 40, '코드 문자열');
    var back = JSON.parse(code);
    eq(back.v, 2, '설정 버전');
    eq(back.frame, 'matte', '기본 프레임');
    eq(back.frameColor, '#23272b', '프레임 색');
    eq(back.stringColor, '#c6f24e', '거트 색');
    eq(back.tapAction, 'smash', '터치 동작(기본 스매시)');
    /* 앱(WallpaperConfig)이 실제로 읽는 키인지 — 자바 소스에 같은 이름이 있어야 합니다 */
    if (hasNode) {
      var java = readRoot('android-wallpaper/WallpaperConfig.java');
      Object.keys(back).forEach(function (k) {
        if (k === 'v') return;
        includes(java, '"' + k + '"', 'Java 가 읽는 키 ' + k);
      });
    }
  });

  test('v1.189 코드: 시트에 「라켓 코드 복사」 단추와 처리 코드가 있다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'data-rk-wallpaper-code="1"', '단추');
    includes(rc, 'BM.wallpaper.copyCode(ctx.store.state)', '처리 — 지금 입은 라켓으로 복사');
    includes(rc, '「셔틀릭스 배경화면」 앱에서 「붙여넣기 → 적용」', '안내 문구');
  });

  /* ============================================================
   * 4. 거트 수명 — 순수 자바 한 곳
   * ============================================================ */

  test('v1.189 거트: StringLife 가 수명·남은 시간·끊김을 한 곳에서 판단한다', function () {
    if (!hasNode) return;
    var f = 'android-wallpaper/StringLife.java';
    ok(fileExists(f), f);
    var j = readRoot(f);
    includes(j, 'DEFAULT_LIFE_MS = 30L * DAY', '기본 30일');
    includes(j, 'MIN_LIFE_MS = 10L * SECOND', '가장 짧은 수명(테스트)');
    includes(j, 'public float wear(long now)', '마모 0→1');
    includes(j, 'public boolean broken(long now)', '끊김 판단');
    includes(j, 'public long remainingMs(long now)', '남은 시간');
    includes(j, 'public void renew(long now)', '새 거트로 교체');
    includes(j, 'public static StringLife parse(String json)', '저장값 읽기');
    includes(j, 'if (past >= span) return 1f', '수명이 지나면 마모 1');
    includes(j, 'return now - setAt >= span', '수명이 지나면 끊김');
  });

  test('v1.189 거트: 설정 화면에 30일·7일·1일·1시간·10분·30초 프리셋과 두 단추가 있다', function () {
    if (!hasNode) return;
    var s = readRoot('android-wallpaper/SettingsActivity.java');
    includes(s, 'StringLife.DAY * 30L', '30일');
    includes(s, 'StringLife.DAY * 7L', '7일');
    includes(s, 'StringLife.HOUR', '1시간');
    includes(s, 'StringLife.MINUTE * 10L', '10분');
    includes(s, 'StringLife.SECOND * 30L', '30초');
    includes(s, '지금 끊어진 모습 보기', '기다리지 않고 확인');
    includes(s, '새 거트로 교체', '교체');
    includes(s, '거트 수명 (줄이 끊어지기까지)', '제목');
  });

  test('v1.189 거트: 바탕화면이 매 프레임 수명을 다시 계산해 알아서 끊어진다', function () {
    if (!hasNode) return;
    var scene = readRoot('android-wallpaper/RacketScene.java');
    includes(scene, 'life.broken(now)', '장면이 끊김을 계산');
    includes(scene, 'art.setStringLife(wear, broken', '그림에 전달');
    var art = readRoot('android-wallpaper/WallpaperArt.java');
    includes(art, 'drawBreakOverlay', '끊긴 겹');
    includes(art, 'drawCutString', '끊긴 줄');
    includes(art, '늘어진 한 가닥', '늘어진 가닥');
    includes(art, '풀린 섬유', '풀린 섬유');
  });

  /* ============================================================
   * 5. 검은 화면 방지 — 이번 구조의 핵심
   * ============================================================ */

  test('v1.189 검정 방지: 엔진이 콜백을 기다리지 않고 onCreate 에서 루프를 시작한다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/ShuttlixWallpaperService.java');
    includes(svc, 'onCreate(SurfaceHolder holder)', '엔진 onCreate');
    includes(svc, 'kick(0L)', '바로 첫 프레임 시도');
    includes(svc, 'kick(gap)', '어떤 경우에도 다음 프레임 예약');
    includes(svc, 'lockCanvas()', '소프트웨어 캔버스');
    excludes(svc, 'lockHardwareCanvas', '하드웨어 캔버스는 쓰지 않는다');
    includes(svc, 'safeFrameOn', '실패해도 단순 화면을 그린다');
    includes(svc, 'holder.getSurfaceFrame()', '크기 3단계');
    includes(svc, 'c.getWidth()', '캔버스가 알려 주는 크기');
    excludes(svc, 'if (visible) draw', '가시성 게이트 없음');
  });

  test('v1.189 검정 방지: 의존성 0개 · 난민화 없음 · WebView 없음', function () {
    /* 이 파일들은 저장소 사본이 아니라 앱 프로젝트 그 자체를 설명합니다 */
    if (!hasNode) return;
    var manifest = readRoot('android-wallpaper/AndroidManifest.xml');
    excludes(manifest, 'com.google.androidbrowserhelper', 'TWA 라이브러리 없음');
    excludes(manifest, 'WebViewFallbackActivity', 'WebView 없음');
    includes(manifest, 'android.permission.BIND_WALLPAPER', '배경화면 서비스 권한');
    includes(manifest, 'android.service.wallpaper.WallpaperService', '서비스 인텐트 필터');
    includes(manifest, 'android.service.wallpaper', '배경화면 meta-data');
    includes(manifest, 'shuttlixwp', '딥링크 스킴');
    includes(manifest, 'SET_WALLPAPER', '정지 사진 우회로 권한');
  });

  /* ============================================================
   * 6. 화면 미리보기 = 바탕화면
   * ============================================================ */

  test('v1.189 미리보기: 설정 화면과 바탕화면이 같은 RacketScene 을 쓴다', function () {
    if (!hasNode) return;
    var pv = readRoot('android-wallpaper/RacketPreview.java');
    includes(pv, 'RacketScene', '같은 장면');
    includes(pv, 'scene.draw(canvas', '같은 그리기');
    var svc = readRoot('android-wallpaper/ShuttlixWallpaperService.java');
    includes(svc, 'new RacketScene(', '서비스도 같은 장면');
    includes(pv, 'onTouchEvent', '미리보기도 터치로 스매시/돌리기');
  });

  /* ============================================================
   * 7. 버전
   * ============================================================ */

  test('v1.191 버전: bm-v1.208.0 · 서비스워커 캐시 · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.208.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.208.0'", '앱 버전');
    includes(readRoot('test/run.js'), "'test/v1189.test.js'", '테스트 목록');
  });
})(typeof window !== 'undefined' ? window : this);
