/* ============================================================
 * test/v1142.test.js — 2026-12-08 · 바탕화면 APK **v13** 실제 스펙
 *
 *   승우 님 제보
 *     녹화 영상 — 삼성 One UI 배경화면 선택창에서 '배경화면 설정' 버튼은 뜨는데 점 4개(로딩)만 계속 돎
 *     설정하면 — 홈 화면이 완전 검정(f_0739.jpg)
 *
 *   v13(2026-12-07 · 03408bc)의 결론 — 여섯 벌의 코드가 서로 달랐는데도 결과가 늘 '검정'이었던
 *   이유는 **한 장도 게시되지 않아도 아무도 몰랐고 다시 시도하지도 않았기 때문**입니다.
 *   그래서 v13 은 첫 프레임의 전제 조건(가시성 콜백 · 표면 크기 콜백 · 하드웨어 캔버스)을 모두
 *   없애고, 1.2초 watchdog 으로 '게시 0장'을 스스로 잡아 화면에 원인을 그립니다.
 *   이 파일은 **지금 실제 스펙(APK v13)** 을 지킵니다.
 *
 *   이 파일이 지키는 약속
 *     1) 표면이 생기면 곧바로 한 장 · 크기를 못 받아도 세 단계(콜백 → 서피스 프레임 → 캔버스)로 잡는다
 *     2) 한 프레임은 바탕색 → 배경 → 장면 → 게시 순서로 끝낸다
 *     3) 캔버스는 **소프트웨어(lockCanvas) 우선**, 실패하면 하드웨어 — 어느 쪽이든 게시한다
 *     4) 어떤 경우에도 게시 전에 바탕색이 칠해지고, 실패는 진단 글씨로 게시된다
 *     5) 생명주기 콜백은 예외를 밖으로 내보내지 않는다
 *     6) 루프는 표면이 있을 때만 · 게시 0장은 1.2초 watchdog 이 잡는다
 *     7) 표면 크기가 0 이어도 포기하지 않는다(선택창 로딩 점 방지)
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

  function svc() { return readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java'); }
  function guard() { return readRoot('android-wallpaper/v14/WallpaperRenderGuard.java'); }

  test('v13 앱: 표면이 생기면 곧바로 한 장 — 가시성 콜백을 기다리지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    /* v13 은 onSurfaceCreated/RedrawNeeded 에서 실제로 예약합니다 — v10·v11 과 달리
     *  '콜백 안에서 잠그지 않고 다음 턴에' 그리므로 게시 버퍼가 버려지지 않습니다. */
    includes(s, 'public void onSurfaceCreated(SurfaceHolder holder)', '표면 생성 콜백');
    includes(s, 'public void onSurfaceRedrawNeeded(SurfaceHolder holder)', '다시 그리기 콜백');
    var engineAt = s.indexOf('private final class RacketEngine');
    var created = s.slice(s.indexOf('public void onSurfaceCreated(SurfaceHolder holder)', engineAt), s.indexOf('public void onSurfaceChanged', engineAt));
    includes(created, 'guard.noteSurfaceCreated(now);', '감시자에게 표면 준비 알림');
    includes(created, 'handler.post(ticker);', '다음 턴에 첫 프레임');
    includes(created, 'handler.postDelayed(watchdog, WallpaperRenderGuard.FIRST_FRAME_GRACE_MS + 200L);', '1.2초 watchdog');
    var changed = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(changed, 'if (width > 0 && height > 0) {', '크기가 실제로 왔을 때만 저장');
    includes(changed, 'buildBackground();', '그때 배경을 굽는다');
    var vis = s.slice(s.indexOf('public void onVisibilityChanged', engineAt), s.indexOf('private void stopLoop'));
    includes(vis, 'if (guard.surfaceReady()) handler.post(ticker);', '보이면 루프 시작');
    includes(vis, 'reloadConfigSafe();', '보일 때 설정 다시 읽기');
    excludes(s, 'requestFirstFrame()', '첫 프레임 사다리 없음(v11 방식 폐기)');
    excludes(s, 'PRIME_DELAYS', '재시도 사다리 없음');
  });

  test('v13 앱: 한 프레임은 바탕색 → 배경 → 장면 → 게시 순서로 끝낸다', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'Canvas c = null;', '캔버스 준비');
    includes(draw, 'painted = paintFrame(c, dt, now);', '장면 그리기');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
    includes(draw, 'catch (Throwable e)', '프레임 예외 흡수');
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    ok(render.indexOf('c.drawColor(0xFF04060A);') < render.indexOf('if (bg != null) {'), '바탕색 → 배경');
    ok(render.indexOf('if (bg != null) {') < render.indexOf('motion.drawEffects(c, cfg);'), '배경 → 장면 → 효과');
  });

  test('v13 앱: 캔버스는 소프트웨어 우선 · 실패하면 하드웨어 — 어느 쪽이든 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'c = holder.lockCanvas();', 'v13 실기기 기준 소프트웨어 캔버스 먼저');
    includes(draw, 'c = holder.lockHardwareCanvas();', '실패 시 하드웨어 캔버스');
    ok(draw.indexOf('c = holder.lockCanvas();') < draw.indexOf('c = holder.lockHardwareCanvas();'), '소프트웨어 → 하드웨어 순서');
    includes(draw, 'if (c == null) {\n                guard.noteLockFailed(', 'null 이면 이번 프레임만 건너뜀');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
    includes(s, '서피스에서 하드웨어 캔버스는', '왜 바꿨는지 주석으로 남김');
  });

  test('v13 앱: 어떤 경우에도 게시 전에 바탕색이 칠해진다(완전 검정 금지)', function () {
    if (!hasNode) return;
    var s = svc();
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    includes(render, 'c.drawColor(0xFF04060A);', '바탕색이 가장 먼저');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'catch (Throwable e)', '그리기 예외 흡수');
    includes(draw, 'paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));', '예외도 글씨로 게시');
    includes(draw, 'if (painted) guard.notePosted(SystemClock.uptimeMillis());', '게시 성공을 센다');
    /* 배경은 크기가 바뀔 때만 다시 그리고, 실패해도 바탕색 위에 라켓은 계속 그립니다 */
    var bg = s.slice(s.indexOf('private void buildBackground()'), s.indexOf('private void ensureGlow()'));
    includes(bg, '} catch (Throwable e) {', '배경 실패도 기록');
    includes(bg, 'bg = null;   /* 배경 없이도 render 가 그라데이션을 직접 칩니다 */', '배경 실패해도 계속');
  });

  test('v13 앱: 생명주기 어디서도 예외가 밖으로 나가지 않는다', function () {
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
    includes(s, 'public Engine onCreateEngine()', '엔진 생성');
    includes(s, 'return new DiagnosticEngine("onCreateEngine", t);', '엔진 생성 실패도 화면에 남긴다');
  });

  test('v13 앱: 루프는 표면이 있을 때만 · 게시 0장은 1.2초 watchdog 이 잡는다', function () {
    if (!hasNode) return;
    var s = svc(), g = guard();
    var tick = s.slice(s.indexOf('private final Runnable ticker'), s.indexOf('private final Runnable watchdog'));
    includes(tick, 'if (guard.shouldDraw()) {', '표면이 있으면 그림');
    includes(tick, 'if (guard.surfaceReady()) handler.postDelayed(this, delay);', '표면이 있을 때만 다음 프레임');
    var wd = s.slice(s.indexOf('private final Runnable watchdog'), s.indexOf('/* ============================================================\n         * 생명주기'));
    includes(wd, 'if (guard.needWatchdog(now)) {', '게시 0장이면 발동');
    includes(wd, '1.2초 동안 프레임이 한 장도 게시되지 않았습니다', '왜 검은지 화면에 쓴다');
    includes(wd, 'forceDiagnosticFrame();', '진단 한 장을 확실히 게시');
    includes(g, 'public boolean needWatchdog(long now) {', 'watchdog 판단은 감시자');
    includes(g, 'if (posts > 0) return false;', '한 장이라도 게시되면 발동 안 함');
    includes(g, 'return now - surfaceReadyAt >= FIRST_FRAME_GRACE_MS;', '1.2초 뒤 발동');
    includes(g, 'public static final long ERROR_HOLD_MS = 8000L;', '진단 글씨 8초 유지');
    var gone = s.slice(s.indexOf('public void onSurfaceDestroyed'));
    includes(gone, 'stopLoop();', '표면이 사라지면 루프 정지');
  });

  test('v13 앱: 표면 크기가 0 이어도 그리기를 포기하지 않는다(선택창 로딩 점 방지)', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'Rect f = holder.getSurfaceFrame();', '크기 2단계 — 서피스 프레임');
    includes(draw, 'int aw = c.getWidth(), ah = c.getHeight();', '크기 3단계 — 캔버스');
    includes(draw, 'guard.adoptCanvasSize(aw, ah, now);', '캔버스가 알려 준 크기를 받아들임');
    includes(s, 'if (guard.hasSize() && bg == null) buildBackground();', '그 크기로 배경을 굽는다');
    var g = guard();
    includes(g, 'public void adoptCanvasSize(int width, int height, long now) {', '감시자의 캔버스 크기');
    includes(g, 'sizeFromCanvas = true;', '어디서 알았는지 남긴다');
    /* 로그 대신 화면·테스트로 확인할 수 있게 — 배율 가드도 남아 있습니다 */
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    includes(render, 'if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) {', '배율 가드');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
