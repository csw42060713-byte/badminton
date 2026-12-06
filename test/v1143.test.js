/* ============================================================
 * test/v1143.test.js — 2026-12-06 · 바탕화면 APK v11 → **APK v12 (v7 뼈대 복원)**
 *
 *   승우 님 제보 (v10 설치 뒤)
 *     삼성 One UI 배경화면 선택창 — 점 4개 로딩만 돌고 '배경화면 설정' 을 누르면 홈 화면이 완전 검정.
 *
 *   v12(2026-12-05)는 v8~v11 을 고쳐 쓰지 않고 v7(e16b9b6) 서비스·설정창·설치창을 **원본 그대로**
 *   되돌렸습니다. v11 이 넣었던 전용 HandlerThread·표면 콜백 즉시 그리기·첫 프레임 재시도 사다리·
 *   JVM 생명주기 테스트(TestWallpaperService)는 함께 없어졌습니다 — 이 파일을 **지금 실제 스펙**으로
 *   다시 씁니다.
 *
 *   이 파일이 지키는 약속
 *     1) v8~v11 이 왜 안 됐는지(HandlerThread·표면 콜백 즉시 그리기)와 v7 복원 사실이 소스에 남는다
 *     2) 표면 크기를 받은 뒤 visible 일 때만 그린다 — 검정 화면이 돌아오지 않게
 *     3) 생명주기 콜백은 예외를 밖으로 내보내지 않는다
 *     4) 그림이 죽어도 바탕색 + 배경 + 라켓을 게시한다
 *     5) 캔버스는 하드웨어 우선 + 소프트웨어 폴백
 *     6) 무거운 JVM 생명주기 테스트 대신 소스 검사 + Java 파츠 테스트(Config·Motion)가 지킨다
 *     7) README 에 APK v12 기록(버전·versionCode)이 있다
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

  function svc() { return readRoot('android-wallpaper/ShuttlixWallpaperService.java'); }

  test('v12 앱: v8~v11 원인(HandlerThread · 표면 콜백 즉시 그리기)과 v7 복원을 소스에 남긴다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, '(APK v12)', 'v12 절');
    includes(s, 'v7', 'v7 기준');
    includes(s, 'HandlerThread', '검정 화면 원인 이름');
    includes(s, 'onSurfaceCreated', '표면 콜백 즉시 그리기 언급');
    includes(s, '메인 Looper', '결론: 메인 Looper');
    includes(s, 'v8~v11', 'v8~v11 대조');
  });

  test('v12 앱: 첫 프레임은 표면 크기를 받은 뒤 visible 일 때 그린다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'public void onSurfaceChanged(SurfaceHolder holder', '크기를 받는 자리');
    var changed = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(changed, 'w = width;', '폭 저장');
    includes(changed, 'h = height;', '높이 저장');
    includes(changed, 'buildBackground();', '배경 준비');
    var vis = s.slice(s.indexOf('private void onVisibility('));
    includes(vis, 'handler.post(ticker);', '보이면 루프 시작');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'if (visible) {\n                        long frameStart', '보일 때만 프레임');
  });

  test('v12 앱: 모든 생명주기 콜백에 try/catch(Throwable) 방어막', function () {
    if (!hasNode) return;
    var s = svc();
    ['public void onCreate(SurfaceHolder holder)',
     'public void onDestroy()',
     'public void onVisibilityChanged(boolean v)',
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
    /* 엔진 생성도 슈퍼 호출 없이 그대로 만들고, 실패 지점은 각 콜백 안에서만 막습니다 */
    includes(s, 'public Engine onCreateEngine() {\n        return new RacketEngine();\n    }', '엔진 생성은 단순 유지(v7 그대로)');
  });

  test('v12 앱: 그림이 죽어도 바탕색 + 배경 + 라켓을 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    var render = s.slice(s.indexOf('private void render('));
    includes(render, 'c.drawColor(0xFF04060A);', '바탕색');
    includes(render, 'if (bg != null) c.drawBitmap(bg, 0f, 0f, null);', '배경 비트맵');
    includes(render, 'art.drawRacket(c, t);', '라켓');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'try {\n                render(c, dt);\n            } catch (Throwable e) {', '장면 예외 흡수');
    includes(draw, 'finally {\n                try {\n                    holder.unlockCanvasAndPost(c);', '게시는 finally');
  });

  test('v12 앱: 캔버스는 하드웨어 우선 + 소프트웨어 폴백', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'c = holder.lockHardwareCanvas();', '하드웨어');
    includes(draw, 'c = null;', '던지면 null 로');
    includes(draw, 'c = holder.lockCanvas();', '소프트웨어 폴백');
    ok(draw.indexOf('lockHardwareCanvas') < draw.indexOf('lockCanvas'), '하드웨어 → 소프트웨어 순서');
  });

  test('v12 앱: 무거운 JVM 생명주기 테스트 대신 소스 검사 + Java 파츠 테스트가 지킨다', function () {
    if (!hasNode) return;
    /* v12 에서 TestWallpaperService.java 와 그 셰도우(SharedPreferences·Canvas 확장)를 함께 걷어냈습니다 */
    ok(!exists('android-wallpaper/test/TestWallpaperService.java'), 'JVM 생명주기 테스트는 v12에서 제거');
    ok(exists('android-wallpaper/test/TestWallpaperConfig.java'), '설정·파츠 테스트는 그대로');
    ok(exists('android-wallpaper/test/TestWallpaperMotion.java'), '동작 엔진 테스트는 그대로');
    var cfg = readRoot('android-wallpaper/test/TestWallpaperConfig.java');
    includes(cfg, 'WallpaperConfig.CHARM_PRESETS.length == 9', '참 9종(번개 태그 포함)');
    var mo = readRoot('android-wallpaper/test/TestWallpaperMotion.java');
    includes(mo, 'WallpaperMotion', '동작 검증');
  });

  test('v12 앱: README 에 APK v12 기록(버전·versionCode)이 있다', function () {
    if (!hasNode) return;
    var readme = readRoot('android-wallpaper/README.md');
    includes(readme, 'APK v12', 'v12 절');
    includes(readme, 'versionCode **124**', 'versionCode 124');
    includes(readme, 'v7 기준 원인 규명 및 복구', '복원 이유');
    includes(readme, '실기기 확인은 아직입니다', '실기기 확인 남음(사실대로)');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
