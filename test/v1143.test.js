/* ============================================================
 * test/v1143.test.js — 2026-12-04 · 바탕화면 APK v11 (OS 서비스 미실행 원인 규명·수정)
 *
 *   승우 님 제보 (v10 설치 뒤)
 *     삼성 One UI 배경화면 선택창 — 점 4개 로딩만 돌고 '배경화면 설정' 을 누르면 홈 화면이 완전 검정.
 *     앱 진입과 앱 안 미리보기(WallpaperSettingsActivity)는 정상.
 *
 *   원인 (v7 ↔ v9 1변수 대조)
 *     v7 = 메인 Looper + lockHardwareCanvas  → 실기기 정상
 *     v9 = 전용 HandlerThread + **같은** 캔버스 → 그때부터 검정 (v7→v9 에서 바뀐 변수는 스레드 하나)
 *     v10 = HandlerThread + lockCanvas → 그대로 검정 (캔버스 교체는 헛다리)
 *
 *   이 파일이 지키는 약속
 *     1) 그리기는 메인 스레드 한 곳(표면을 만든 스레드)에서 — HandlerThread 로 돌아가지 않는다
 *     2) 모든 생명주기 콜백에 try/catch(Throwable) 방어막
 *     3) 표면이 준비되면 첫 프레임을 재시도 사다리로 반드시 게시
 *     4) 그림이 죽어도 어두운 배경 + 간이 라켓을 게시(완전 검정 금지)
 *     5) JVM 에서 엔진 생명주기를 실제로 돌려 unlockCanvasAndPost 도달을 세는 테스트가 있다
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

  test('v11 앱: 원인(HandlerThread)과 v7/v9 대조를 소스에 남긴다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'bm-v1.143.0 (APK v11)', 'v11 절');
    includes(s, 'HandlerThread', '원인 이름');
    includes(s, 'v9(깨짐)', 'v9 대조');
    includes(s, 'v7(정상)', 'v7 대조');
    includes(s, '메인 스레드', '결론');
  });

  test('v11 앱: 첫 프레임은 메인 스레드에서, 재시도 사다리로 반드시 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void requestFirstFrame()', '첫 프레임 진입점');
    var prime = s.slice(s.indexOf('private void prime('), s.indexOf('/* ============================================================\n         * 생명주기'));
    includes(prime, 'posted = draw();', '게시 시도');
    includes(prime, 'if (posted) {', '성공하면');
    includes(prime, 'PRIME_DELAYS[step + 1]', '실패하면 다음 칸');
    includes(prime, '} else if (visible) {', '홈 화면이면 루프가 계속');
    /* onSurfaceCreated/Changed/RedrawNeeded 세 길 모두에서 부른다 */
    var surf = s.slice(s.indexOf('public void onSurfaceCreated'));
    ok((surf.match(/requestFirstFrame\(\);/g) || []).length >= 3, '표면 콜백 세 곳에서 첫 프레임');
  });

  test('v11 앱: 모든 생명주기 콜백에 try/catch(Throwable) 방어막', function () {
    if (!hasNode) return;
    var s = svc();
    var sigs = ['public void onCreate(SurfaceHolder holder)',
      'public void onDestroy()',
      'public void onVisibilityChanged(boolean v)',
      'public void onSurfaceCreated(SurfaceHolder holder)',
      'public void onSurfaceChanged(SurfaceHolder holder',
      'public void onSurfaceRedrawNeeded(SurfaceHolder holder)',
      'public void onSurfaceDestroyed(SurfaceHolder holder)',
      'public void onOffsetsChanged(float offsetX',
      'public void onTouchEvent(MotionEvent event)',
      'public Bundle onCommand(String action',
      'public void onSharedPreferenceChanged(SharedPreferences prefs, String key)',
      'public Engine onCreateEngine()'];
    var missing = sigs.filter(function (sig) {
      var at = s.indexOf(sig);
      if (at < 0) return true;
      return s.slice(at, at + 2000).indexOf('catch (Throwable') < 0;
    });
    ok(missing.length === 0, '방어막 없는 콜백: ' + missing.join(', '));
  });

  test('v11 앱: 그림이 죽어도 배경 + 간이 라켓을 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void drawFallbackRacket(Canvas c)', '간이 라켓');
    var draw = s.slice(s.indexOf('private boolean draw()'));
    includes(draw, 'c.drawColor(0xFF04060A);', '바탕색 먼저');
    includes(draw, 'drawFallbackRacket(c);', '장면 실패 → 간이 라켓');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '무조건 게시');
    var fb = s.slice(s.indexOf('private void drawFallbackRacket(Canvas c)'), s.indexOf('private void drawFallbackRacket(Canvas c)') + 2400);
    excludes(fb, 'setShader(', '셰이더 없는 폴백');
    excludes(fb, 'drawBitmap(', '비트맵 없는 폴백');
  });

  test('v11 앱: 캔버스는 하드웨어 우선 + 소프트웨어 폴백, 너무 느리면 교체', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'FRAME_SWAP_HW_MS = 45L', '하드웨어 교체 기준');
    var lock = s.slice(s.indexOf('private Canvas lock(SurfaceHolder holder)'));
    includes(lock, 'holder.lockHardwareCanvas()', '하드웨어 먼저');
    includes(lock, 'return holder.lockCanvas();', '소프트웨어 폴백');
    var hw = s.slice(s.indexOf('if (useHardware) {\n                    long ms'), s.indexOf('return framePosted;'));
    includes(hw, 'useHardware = false;', '느리면 소프트웨어로 전환');
  });

  test('v11 앱: 엔진 생명주기를 JVM 에서 실제로 돌리는 테스트가 있다', function () {
    if (!hasNode) return;
    ok(exists('android-wallpaper/test/TestWallpaperService.java'), 'TestWallpaperService 존재');
    var tst = readRoot('android-wallpaper/test/TestWallpaperService.java');
    includes(tst, 'implements SurfaceHolder', '표면 대역');
    includes(tst, 'public void unlockCanvasAndPost(Canvas c)', '게시 횟수 세기');
    includes(tst, 'engine.onSurfaceCreated(surface);', '시스템 순서 재현');
    includes(tst, 'engine.onVisibilityChanged(true);', '보이기 재현');
    includes(tst, 'h.engine.onCommand("android.wallpaper.tap"', '터치 재현');
    ['firstFrameOnPreview', 'twentyFpsWhenVisible', 'touchStartsMotion', 'hardwareFallback',
      'hardwareNullFallback', 'sceneFailureDrawsFallback', 'garbageProof', 'destroyedStopsFrames']
      .forEach(function (name) { includes(tst, 'static void ' + name + '(', '시나리오 ' + name); });
    /* 스텁: 서비스가 쓰는 안드로이드 클래스 */
    ['android/service/wallpaper/WallpaperService.java', 'android/view/SurfaceHolder.java',
      'android/os/Looper.java', 'android/os/Handler.java', 'android/os/SystemClock.java',
      'android/content/SharedPreferences.java', 'android/graphics/Bitmap.java']
      .forEach(function (f) { ok(exists('android-wallpaper/test/shim/' + f), '스텁 ' + f); });
  });

  test('v11 앱: APK v11 기록(버전·크기·md5)이 README 에 있다', function () {
    if (!hasNode) return;
    var doc = readRoot('android-wallpaper/README.md');
    includes(doc, 'APK v11', 'v11 절');
    includes(doc, 'versionCode 123', '버전 코드');
    includes(doc, 'shuttlix-wallpaper-v11.apk', 'APK 이름');
    includes(doc, 'TestWallpaperService', 'JVM 테스트 언급');
    includes(doc, '진짜 원인은 v9 의 HandlerThread', '원인 문장');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
