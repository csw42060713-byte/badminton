/* ============================================================
 * test/v1143.test.js — 2026-12-08 · 바탕화면 APK **v13** 실제 스펙
 *
 *   승우 님 제보 (v12 설치 뒤)
 *     삼성 One UI 배경화면 선택창 — 점 4개 로딩만 돌고 '배경화면 설정' 을 누르면 홈 화면이 완전 검정.
 *
 *   v13(2026-12-07 · 03408bc)은 v7~v12 를 한 번 더 고치는 대신 **'그려졌는지 스스로 확인하는'**
 *   구조로 바꿨습니다(WallpaperRenderGuard + WallpaperDiag). 이 파일을 **지금 실제 스펙**으로 씁니다.
 *
 *   이 파일이 지키는 약속
 *     1) 여섯 번 모두 검정이었던 이유와 v13 의 결론(무조건 그리기 + watchdog)이 소스에 남는다
 *     2) 첫 프레임은 표면이 생기면 바로, 크기는 세 단계(콜백 → 서피스 프레임 → 캔버스)로
 *     3) 생명주기 콜백은 예외를 밖으로 내보내지 않는다(엔진 생성 실패도 진단 엔진으로 대체)
 *     4) 그림이 죽어도 바탕색 + 배경 + 라켓을 게시하고, 실패는 진단 글씨로 게시한다
 *     5) 캔버스는 소프트웨어 우선 + 하드웨어 폴백
 *     6) 무거운 JVM 생명주기 테스트 대신 소스 검사 + 감시자·Java 파츠 테스트가 지킨다
 *     7) README 에 APK v13 기록(버전·versionCode)이 있다
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function exists(file) {
    var fs = require('fs'), path = require('path');
    try { return fs.statSync(path.join(root.__REPO_ROOT__, file)).isFile(); } catch (e) { return false; }
  }

  function svc() { return readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java'); }

  test('v13 앱: 여섯 번 모두 검정이었던 이유와 v13 의 결론을 소스에 남긴다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'APK v13 (2026-12-07)', 'v13 절');
    includes(s, '"설치는 됐는데 검은 화면·로딩만 뜸" 6번째 제보', '제보 그대로');
    includes(s, '가시성(visible) 게이트 제거', '첫 번째 원인');
    includes(s, '표면 크기 콜백 의존 제거', '두 번째 원인');
    includes(s, '소프트웨어 캔버스 우선', '세 번째 원인');
    includes(s, '첫 프레임 watchdog', '스스로 확인하는 장치');
    includes(s, '예외를 절대 삼키지 않음', '조용한 실패 금지');
    includes(s, '한 장도 게시되지 않아도 아무도 몰랐고', '왜 검정이었는지 한 줄');
  });

  test('v13 앱: 첫 프레임은 표면이 생기면 바로, 크기는 세 단계로 잡는다', function () {
    if (!hasNode) return;
    var s = svc();
    var engineAt = s.indexOf('private final class RacketEngine');
    var created = s.slice(s.indexOf('public void onSurfaceCreated(SurfaceHolder holder)', engineAt), s.indexOf('public void onSurfaceChanged', engineAt));
    includes(created, 'handler.post(ticker);', '표면이 생기면 첫 프레임');
    includes(created, 'ensureReady();', 'onCreate 가 중단됐어도 그릴 상태를 다시 채움');
    var changed = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(changed, 'w = width;', '폭 저장');
    includes(changed, 'h = height;', '높이 저장');
    includes(changed, 'buildBackground();', '배경 준비');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'Rect f = holder.getSurfaceFrame();', '크기 2단계');
    includes(draw, 'guard.adoptCanvasSize(aw, ah, now);', '크기 3단계');
  });

  test('v13 앱: 모든 생명주기 콜백에 try/catch(Throwable) 방어막', function () {
    if (!hasNode) return;
    var s = svc();
    ['public void onCreate(SurfaceHolder holder)',
     'public void onDestroy()',
     'public void onVisibilityChanged(boolean v)',
     'public void onSurfaceCreated(SurfaceHolder holder)',
     'public void onSurfaceChanged(SurfaceHolder holder',
     'public void onSurfaceDestroyed(SurfaceHolder holder)',
     'public void onOffsetsChanged(float offsetX',
     'public void onTouchEvent(MotionEvent event)',
     'public Bundle onCommand(String action',
     'public void onSharedPreferenceChanged(SharedPreferences prefs, String key)'].forEach(function (sig) {
      var at = s.indexOf(sig);
      ok(at >= 0, '콜백 존재: ' + sig.split('(')[0]);
      if (at < 0) return;
      var body = s.slice(at, at + 2400);
      includes(body, 'catch (Throwable', '예외 방어: ' + sig.split('(')[0]);
    });
    /* v13 — 엔진 생성조차 실패하면 '이유를 그리는 엔진'으로 대체합니다(검정 대신 글씨) */
    var make = s.slice(s.indexOf('public Engine onCreateEngine()'), s.indexOf('private final class DiagnosticEngine'));
    includes(make, 'return new RacketEngine();', '정상 엔진');
    includes(make, 'catch (Throwable t)', '생성 실패 방어');
    includes(make, 'return new DiagnosticEngine("onCreateEngine", t);', '진단 엔진으로 대체');
  });

  test('v13 앱: 그림이 죽어도 바탕색 + 배경 + 라켓을 게시하고 실패는 글씨로 남긴다', function () {
    if (!hasNode) return;
    var s = svc();
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    includes(render, 'c.drawColor(0xFF04060A);', '바탕색');
    includes(render, 'if (bg != null) {', '배경 비트맵');
    includes(render, 'art.drawRacket(c, t);', '라켓');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'painted = paintFrame(c, dt, now);', '장면 예외 흡수');
    includes(draw, 'paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));', '실패를 글씨로');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
  });

  test('v13 앱: 캔버스는 소프트웨어 우선 + 하드웨어 폴백', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'c = holder.lockCanvas();', '소프트웨어');
    includes(draw, 'c = holder.lockHardwareCanvas();', '하드웨어 폴백');
    ok(draw.indexOf('c = holder.lockCanvas();') < draw.indexOf('c = holder.lockHardwareCanvas();'), '소프트웨어 → 하드웨어 순서');
    includes(draw, 'String lockErr = null;', '잠금 실패 이유를 남긴다');
    includes(s, 'private void forceDiagnosticFrame()', 'watchdog 용 한 장');
  });

  test('v13 앱: 무거운 JVM 생명주기 테스트 대신 소스 검사 + 감시자·Java 파츠 테스트가 지킨다', function () {
    if (!hasNode) return;
    /* v12 에서 TestWallpaperService.java 와 그 셰도우(SharedPreferences·Canvas 확장)를 함께 걷어냈습니다.
     *  v13 은 안드로이드 API 가 없는 WallpaperRenderGuard 를 PC javac 로 직접 시험합니다. */
    ok(!exists('android-wallpaper/v14/test/TestWallpaperService.java'), 'JVM 생명주기 테스트는 v12에서 제거');
    ok(exists('android-wallpaper/v14/test/TestWallpaperRenderGuard.java'), 'v13 감시자 시험');
    ok(exists('android-wallpaper/v14/test/TestWallpaperConfig.java'), '설정·파츠 테스트는 그대로');
    ok(exists('android-wallpaper/v14/test/TestWallpaperMotion.java'), '동작 엔진 테스트는 그대로');
    var gd = readRoot('android-wallpaper/v14/test/TestWallpaperRenderGuard.java');
    includes(gd, '1.2초 안에 말해야 한다', '1.2초 유예를 시험');
    includes(gd, 'needWatchdog', 'watchdog 을 시험');
    var cfg = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(cfg, 'WallpaperConfig.CHARM_PRESETS.length == 10', '참 10종(에메랄드 윙 포함)');
    includes(cfg, 'WallpaperConfig.STENCIL_PRESETS.length == 10', '스텐실 9종(깃털 아크 포함)');
    var mo = readRoot('android-wallpaper/v14/test/TestWallpaperMotion.java');
    includes(mo, 'WallpaperMotion', '동작 검증');
  });

  test('v13 앱: README 에 APK v13 기록(버전·versionCode)이 있다', function () {
    if (!hasNode) return;
    var readme = readRoot('android-wallpaper/README.md');
    includes(readme, 'APK v13', 'v13 절');
    includes(readme, 'versionCode 125', 'versionCode 125');
    includes(readme, '검은 화면 원인 진단', '진단 이유');
    includes(readme, 'WallpaperRenderGuard.java', '감시자 파일');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
