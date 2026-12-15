/* ============================================================
 * test/v1141.test.js — 2026-12-08 · 바탕화면 APK **v13** 실제 스펙
 *
 *   승우 님 실기기 제보 (v7~v12 여섯 번)
 *     "설치는 됐는데 검은 화면·로딩만 뜸"
 *
 *   v13(2026-12-07 · 03408bc)은 그리는 방식을 또 바꾼 것이 아니라, **그리는 조건을 모두
 *   없애고 그려졌는지 스스로 확인하게** 만들었습니다. 그래서 이 파일은 v12 의 약속
 *   (visible 일 때만 · 표면 크기 콜백 뒤에만 · 하드웨어 캔버스 우선)이 아니라
 *   **지금 실제 스펙(APK v13)** 을 지킵니다.
 *
 *   이 파일이 지키는 약속
 *     1) 그리기는 **메인 Looper** 한 곳 — 전용 HandlerThread 없음(검정 화면의 원인)
 *     2) 표면만 있으면 그린다(가시성은 '속도'만) · 터치·설정·크기 변경은 그 자리에서 반영
 *     3) 프레임 간격은 감시자(WallpaperRenderGuard)가 정한다 — 보임 60/20fps · 안 보임 4fps · 1ms 하한
 *     4) 오라는 늘 있고(효과 none 포함) 효과 색을 따라간다 · 무거운 것(바닥 그림자)은 비트맵 한 장
 *     5) 스매시 잔상은 saveLayerAlpha 두 단계, 돌리기에는 잔상을 그리지 않는다
 *     6) 바탕색 → 배경(bg 비트맵) → 장면 순서 · 배경이 없으면 그라데이션으로 대신 칠한다
 *     7) 0·NaN 크기 가드 — 안드로이드가 던지는 예외를 만들지 않는다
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
  function art() { return readRoot('android-wallpaper/v14/WallpaperArt.java'); }
  function motion() { return readRoot('android-wallpaper/v14/WallpaperMotion.java'); }
  function guard() { return readRoot('android-wallpaper/v14/WallpaperRenderGuard.java'); }

  test('v13 앱: 그리기는 메인 Looper 한 곳 — 전용 HandlerThread 는 없다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'new Handler(Looper.getMainLooper())', '메인 Looper 의 Handler');
    excludes(s, 'new HandlerThread(', '전용 렌더 스레드 없음(실기기 검정 원인)');
    excludes(s, 'Process.THREAD_PRIORITY_DISPLAY', '렌더 스레드 우선순위 없음');
    excludes(s, 'lockHardwareCanvasOnRenderThread', '스레드 넘김 없음');
    /* ticker 도 같은 handler 로 예약하고, 표면이 없거나 파괴되면 반드시 걷어냅니다 */
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'if (guard.surfaceReady()) handler.postDelayed(this, delay);', '다음 프레임 예약(같은 handler)');
    var stop = s.slice(s.indexOf('private void stopLoop()'), s.indexOf('private void ensureReady'));
    includes(stop, 'handler.removeCallbacks(ticker);', '파괴할 때 예약 취소');
    includes(stop, 'handler.removeCallbacks(watchdog);', '파괴할 때 watchdog 도 취소');
    var destroy = s.slice(s.indexOf('public void onDestroy()'), s.indexOf('public void onDestroy()') + 400);
    includes(destroy, 'stopLoop();', 'onDestroy → 루프 정지');
  });

  test('v13 앱: 터치·설정·화면 크기 변경도 같은 스레드에서 바로 처리한다', function () {
    if (!hasNode) return;
    var s = svc();
    var tap = s.slice(s.indexOf('private void onTap('));
    includes(tap, 'motion.start(kind, cfg, x, y);', '터치 → 그 자리에서 동작 시작');
    includes(tap, 'nextIdleAt = now + IDLE_EVERY_MS;', '손가락 뒤 자동 시연을 미룸');
    var pref = s.slice(s.indexOf('public void onSharedPreferenceChanged'));
    includes(pref, 'reloadConfigSafe();', 'SharedPreferences 리스너 즉시 반영');
    var reload = s.slice(s.indexOf('private void reloadConfigSafe()'), s.indexOf('public void onOffsetsChanged'));
    includes(reload, 'art.setConfig(next);', '새 설정을 그림에 바로 넘김');
    includes(reload, 'catch (Throwable e)', '설정 읽기 실패도 화면을 멈추지 않음');
    var surf = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(surf, 'motion.setViewport(w, h, density);', '크기 변경 → 동작 좌표 갱신');
    includes(surf, 'buildBackground();', '크기 변경 → 배경 다시 굽기');
  });

  test('v13 앱: 프레임 간격은 감시자가 정한다 — 보이면 60/20fps · 안 보이면 4fps', function () {
    if (!hasNode) return;
    var s = svc(), g = guard();
    includes(g, 'public static final long FIRST_FRAME_GRACE_MS = 1200L;', '첫 프레임 유예 1.2초');
    includes(g, 'return motionActive ? 16L : 50L;', '동작 60fps · 대기 20fps');
    includes(g, 'if (!visible) return 250L;', '안 보이면 4fps(발열 방지)');
    includes(g, 'public boolean shouldDraw() {', '그릴 조건');
    includes(g, 'return surfaceReady;', '표면만 있으면 그린다(가시성 대기 없음)');
    var tick = s.slice(s.indexOf('private final Runnable ticker'), s.indexOf('private final Runnable watchdog'));
    includes(tick, 'if (guard.shouldDraw()) {', '그릴 때인지 감시자에게 물음');
    includes(tick, 'delay = guard.nextDelayMs(motion.active());', '동작/대기 구분');
    includes(tick, 'delay -= (SystemClock.uptimeMillis() - frameStart);', '그린 시간을 빼서 예약');
    includes(tick, 'if (delay < 1L) delay = 1L;', '예약 하한 1ms');
    includes(tick, 'if (guard.surfaceReady()) handler.postDelayed(this, delay);', '표면이 있을 때만 이어감');
  });

  test('v13 앱: 오라는 효과 none 에도 있고 효과 색을 따라간다 · 바닥 그림자는 비트맵 한 장', function () {
    if (!hasNode) return;
    var a = art();
    includes(a, '숨 쉬는 오라', '오라 주석');
    includes(a, 'softGlow(c, k.rx * (2.55f + 0.22f * breath)', '늘 있는 오라');
    includes(a, 'int halo = "none".equals(fx) ? 0xFF9FD8FF : fxColor();', '효과 색을 따라감');
    /* 무거운 방사형 그라데이션은 서비스에서 한 번만 구워 비트맵으로 씁니다 */
    var s = svc();
    includes(s, 'private Bitmap glow = null;', '빛 비트맵 캐시');
    includes(s, 'private void ensureGlow()', '한 번만 굽기');
    includes(s, 'if (glow != null) return;', '이미 있으면 그대로');
    includes(s, 'c.drawBitmap(glow, null, rect, shadowPaint);', '바닥 그림자에 재사용');
  });

  test('v13 앱: 스매시 잔상은 saveLayerAlpha 두 단계 · 돌리기에는 잔상 없음', function () {
    if (!hasNode) return;
    var m = motion();
    var trail = m.slice(m.indexOf('public void drawTrail'), m.indexOf('/* 스윙 궤적'));
    includes(trail, 'if (kind == ACT_SMASH) {', '스매시에만');
    includes(trail, 'for (int gi = 2; gi >= 1; gi--)', '잔상 두 단계');
    includes(trail, 'layer(c, k, gi == 2 ? 34 : 66, painter);', '옅게 → 조금 진하게');
    includes(trail, '돌리기에는 라켓 잔상을 그리지 않습니다', '돌리기 잔상 없음');
    var layer = m.slice(m.indexOf('private void layer('), m.indexOf('/* 스윙 궤적'));
    includes(layer, 'c.saveLayerAlpha(', '한 장씩 저장/복원');
    includes(layer, 'painter.paint(c);', '라켓을 그대로 다시');
    includes(layer, 'c.restore();', '레이어 닫기');
  });

  test('v13 앱: 배경을 먼저 칠해 장면이 죽어도 검은 화면이 아니다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void buildBackground()', '배경 굽기');
    var bg = s.slice(s.indexOf('private void buildBackground()'), s.indexOf('private void ensureGlow()'));
    includes(bg, 'if (w <= 0 || h <= 0) return;', '크기 0 가드');
    includes(bg, 'Bitmap b = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888);', '배경 비트맵(OOM 상한 안에서)');
    includes(bg, 'BG_MAX_PIXELS', '큰 화면 OOM 상한');
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    ok(render.indexOf('c.drawColor(0xFF04060A);') < render.indexOf('if (bg != null) {'), '바탕색 → 배경 비트맵 순서');
    ok(render.indexOf('if (bg != null) {') < render.indexOf('art.drawRacket(c, t);'), '배경 → 라켓 순서');
    includes(render, 'new LinearGradient(0f, 0f, 0f, h,', '배경이 없으면 그라데이션으로 대신');
    /* 실패는 조용히 넘기지 않고, 원인을 그 프레임에 글씨로 그려 게시합니다 */
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void forceDiagnosticFrame()'));
    includes(draw, 'painted = paintFrame(c, dt, now);', '장면 그리기');
    includes(draw, 'catch (Throwable e)', '장면 예외 흡수');
    includes(draw, 'paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));', '실패를 화면에 그린다');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
  });

  test('v13 앱: 0·NaN 크기 가드 — 안드로이드가 던지는 예외를 만들지 않는다', function () {
    if (!hasNode) return;
    var s = svc(), g = guard();
    includes(g, 'public void noteSurfaceChanged(int width, int height, long now) {', '크기 받는 곳');
    includes(g, 'if (width <= 0 || height <= 0) return;', '0 크기는 버린다');
    includes(s, 'w = guard.width() > 0 ? guard.width() : w;', '감시자가 아는 크기만 쓴다');
    var render = s.slice(s.indexOf('private void render('), s.indexOf('private void drawContactShadow('));
    includes(render, 'if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) {', '배율 0·NaN 가드');
    includes(render, 'if (scale > wide) scale = wide;', '화면 폭 안으로');
    var off = s.slice(s.indexOf('public void onOffsetsChanged'));
    includes(off, 'if (!Float.isNaN(offsetX) && !Float.isInfinite(offsetX)) xOffset = offsetX;', '오프셋 NaN 가드');
    var mo = motion();
    includes(mo, 'if (k == null || !(scale > 0f)) return;', '동작 쪽 배율 가드');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
