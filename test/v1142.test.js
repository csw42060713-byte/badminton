/* ============================================================
 * test/v1142.test.js — 2026-12-04 · 바탕화면 APK v10 (첫 프레임) → APK v11 (첫 프레임 + 폴백)
 *
 *   승우 님 제보
 *     녹화 영상  — 삼성 One UI 배경화면 선택창(LiveWallpaperPreview)에서 '배경화면 설정' 버튼은
 *                  뜨는데 가운데 점 4개(로딩)만 계속 돌고 바탕화면이 그려지지 않음
 *     설정하면   — 홈 화면이 완전 검정(f_0739.jpg)
 *
 *   이 파일이 지키는 약속 (v10 의 "첫 프레임은 무조건" 을 v11 에서도 지킨다)
 *     1) 표면이 준비되면(onSurfaceCreated · Changed · RedrawNeeded) visible 과 무관하게 첫 프레임을 그린다
 *     2) 첫 프레임은 draw() → 바탕색 + 배경 + 장면 + unlockCanvasAndPost 까지 끝낸다(실패 시 사다리 재시도)
 *     3) 배경(bg)을 먼저 굽고 그 위에 장면을 그린다 — 순서가 뒤집히면 검은 화면
 *     4) 캔버스는 lockHardwareCanvas(v7 실기기 검증) 우선, 던지거나 null 이면 lockCanvas 로 내려간다
 *     5) 같은 ticker 루프를 두 번 예약하지 않는다(tickerQueued)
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

  function svc() { return readRoot('android-wallpaper/ShuttlixWallpaperService.java'); }

  test('v11 앱: 표면이 준비되면 visible 과 무관하게 첫 프레임을 그린다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'public void onSurfaceCreated(SurfaceHolder holder)', 'onSurfaceCreated 오버라이드');
    includes(s, 'public void onSurfaceChanged(SurfaceHolder holder', 'onSurfaceChanged');
    includes(s, 'public void onSurfaceRedrawNeeded(SurfaceHolder holder)', 'onSurfaceRedrawNeeded 오버라이드');
    includes(s, 'private void requestFirstFrame()', '첫 프레임 요청 도우미');
    var created = s.slice(s.indexOf('public void onSurfaceCreated'), s.indexOf('public void onSurfaceChanged'));
    includes(created, 'requestFirstFrame();', '표면 생성 → 첫 프레임');
    var redraw = s.slice(s.indexOf('public void onSurfaceRedrawNeeded'), s.indexOf('public void onSurfaceDestroyed'));
    includes(redraw, 'requestFirstFrame();', '다시 그리기 요청 → 첫 프레임');
    var changed = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceRedrawNeeded'));
    includes(changed, 'requestFirstFrame();', '크기가 정해지면 그 자리에서 첫 프레임');
    /* 첫 프레임은 visible 게이트 뒤가 아니라 조건 없이 그린다 */
    var prime = s.slice(s.indexOf('private void prime('), s.indexOf('/* ============================================================\n         * 생명주기'));
    ok(prime.length > 100, 'prime 본문을 찾음');
    includes(prime, 'posted = draw();', 'prime 이 draw() 를 부른다');
    includes(prime, 'if (posted) {', '게시 성공 여부로 갈라진다');
    includes(prime, 'main.postDelayed(new Runnable()', '실패하면 다시 예약');
    includes(prime, 'PRIME_DELAYS[step + 1]', '재시도 사다리');
    excludes(prime, 'if (!visible) return;', '보이지 않는다고 첫 프레임을 건너뛰지 않는다');
  });

  test('v11 앱: 첫 프레임은 바탕색 → 배경 → 장면 → 게시 순서로 끝까지, 실패하면 다시 시도', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private static final long[] PRIME_DELAYS = {0L, 60L, 200L, 600L, 1500L, 3000L};', '재시도 간격 사다리');
    var draw = s.slice(s.indexOf('private boolean draw()'));
    includes(draw, 'framePosted = false;', '이번 프레임 게시 여부 초기화');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
    includes(draw, 'framePosted = true;', '게시 성공 표시');
    /* 1) 바탕색 2) 배경 3) 장면 — 순서가 지켜져야 검은 화면이 안 됩니다 */
    ok(draw.indexOf('c.drawColor(0xFF04060A);') < draw.indexOf('paintBackground(c);'), '바탕색이 가장 먼저');
    ok(draw.indexOf('paintBackground(c);') < draw.indexOf('paintScene(c, dt, now);'), '배경 → 장면');
    includes(draw, 'catch (Throwable e)', '프레임 예외 흡수');
    includes(s, 'ensureBackground();', '배경은 크기가 바뀔 때만 다시 굽기');
  });

  test('v11 앱: 캔버스는 하드웨어 우선 · 실패하면 소프트웨어 — 어느 쪽이든 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'holder.lockHardwareCanvas()', 'v7 실기기에서 검증된 하드웨어 캔버스');
    includes(s, 'holder.lockCanvas()', '실패 시 소프트웨어 캔버스');
    var lock = s.slice(s.indexOf('private Canvas lock(SurfaceHolder holder)'));
    ok(lock.indexOf('lockHardwareCanvas') < lock.indexOf('return holder.lockCanvas();'), '하드웨어 → 소프트웨어 순서');
    includes(lock, 'if (c != null) return c;', 'null 이면 소프트웨어로');
    includes(lock, 'useHardware = false;', '던지면 그 뒤로는 소프트웨어');
    includes(s, 'FRAME_SWAP_HW_MS', '너무 느린 하드웨어 프레임은 교체');
  });

  test('v11 앱: 어떤 경우에도 게시 전에 바탕색이 칠해진다(완전 검정 금지)', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private boolean draw()'));
    includes(draw, 'c.drawColor(0xFF04060A);', '바탕색');
    includes(draw, 'catch (Throwable e)', '그리기 예외 흡수');
    includes(draw, 'finally {', 'finally 에서 게시');
    includes(s, 'private void drawFallbackRacket(Canvas c)', '간이 라켓 폴백');
    var fb = s.slice(s.indexOf('private void drawFallbackRacket(Canvas c)'));
    excludes(fb.slice(0, fb.indexOf('private void') > 0 ? fb.indexOf('private void') : fb.length), 'setShader(', '폴백은 셰이더 없이');
    includes(fb, 'c.drawOval(rect, fallbackPaint);', '라켓 헤드');
    includes(fb, 'c.drawLine(cx, shaftEnd, cx, gripEnd, fallbackPaint);', '그립');
  });

  test('v11 앱: 생명주기 어디서도 예외가 밖으로 나가지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    ['public void onCreate(SurfaceHolder holder)',
     'public void onDestroy()',
     'public void onVisibilityChanged(boolean v)',
     'public void onSurfaceCreated(SurfaceHolder holder)',
     'public void onSurfaceChanged(SurfaceHolder holder',
     'public void onSurfaceRedrawNeeded(SurfaceHolder holder)',
     'public void onSurfaceDestroyed(SurfaceHolder holder)',
     'public void onOffsetsChanged(float offsetX',
     'public void onTouchEvent(MotionEvent event)',
     'public Bundle onCommand(String action',
     'public void onSharedPreferenceChanged(SharedPreferences prefs, String key)'].forEach(function (sig, i) {
      var at = s.indexOf(sig);
      ok(at >= 0, '콜백 존재: ' + sig.split('(')[0]);
      if (at < 0) return;
      var body = s.slice(at, at + 2000);
      includes(body, 'catch (Throwable', '예외 방어: ' + sig.split('(')[0]);
    });
    includes(s, 'public Engine onCreateEngine()', '엔진 생성');
    var create = s.slice(s.indexOf('public Engine onCreateEngine()'));
    includes(create, 'catch (Throwable e)', '엔진 생성도 방어');
  });

  test('v11 앱: 같은 ticker 루프를 두 번 예약하지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private boolean tickerQueued = false;', '예약 표시');
    includes(s, 'private void ensureTicker()', '한 번만 거는 도우미');
    var ensure = s.slice(s.indexOf('private void ensureTicker()'), s.indexOf('private void kickTicker()'));
    includes(ensure, 'if (destroyed || !visible || tickerQueued) return;', '이미 예약됐으면 그대로');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'tickerQueued = false;', '돌기 시작하면 표시 해제');
    var vis = s.slice(s.indexOf('public void onVisibilityChanged'), s.indexOf('public void onSurfaceCreated'));
    includes(vis, 'requestFirstFrame();', '보이기 시작하면 먼저 한 장');
    includes(vis, 'kickTicker();', '그 뒤 루프');
  });

  test('v11 앱: 첫 프레임이 나갔는지 로그로 확인할 수 있다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'static final String TAG = "ShuttlixWallpaper";', '로그 태그');
    includes(s, 'Log.d(TAG, "첫 프레임 게시 "', '첫 프레임 게시 로그');
    includes(s, 'visible ? " (표시 중)" : " (미리보기)"', '미리보기/홈 구분');
    includes(s, 'Log.w(TAG, "lockHardwareCanvas 실패', '캔버스 전환 로그');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
