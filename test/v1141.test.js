/* ============================================================
 * test/v1141.test.js — 2026-12-06 · 바탕화면 APK v9/v11 → **APK v12 (v7 뼈대 복원)**
 *
 *   승우 님 실기기 제보
 *     \"갑자기 앱이 안들어가져\" · \"바탕화면도 검정색되고\"
 *     \"핸드폰 터치도 잘안되 지금\" · \"뜨거워졌어\"
 *
 *   v12(2026-12-05)에서 v8~v11 을 고쳐 쓰지 않고 **실기기에서 정상이던 v7 서비스 뼈대를
 *   그대로 되돌렸습니다.** 그래서 v9·v11 이 넣었던 전용 렌더 스레드·표면 콜백 즉시 그리기·
 *   첫 프레임 사다리 같은 장치는 소스에 없습니다. 이 파일은 **지금 실제 스펙(APK v12)** 을
 *   지키는 검사로 다시 썼습니다 — 예전 스펙(v8~v11)을 그대로 두면 늘 빨간 30건이 남습니다.
 *
 *   이 파일이 지키는 약속
 *     1) 그리기는 **메인 Looper** 한 곳 — 전용 HandlerThread 없음(검정 화면의 원인)
 *     2) 표면 크기를 받은 뒤 visible 일 때만 그린다(v7 순서) · 터치·설정은 그 자리에서 반영
 *     3) 대기 20fps(50ms) · 동작 60fps(16ms) · 1ms 하한 — CPU 를 태우지 않는다
 *     4) 오라는 늘 있고(효과 none 포함) 효과 색을 따라간다 · 무거운 것(바닥 그림자)은 비트맵 한 장
 *     5) 스매시 잔상은 saveLayerAlpha 두 단계, 돌리기에는 잔상을 그리지 않는다
 *     6) 바탕색 → 배경(bg 비트맵) → 장면 순서 · 장면 예외는 흡수하고 게시는 finally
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

  function svc() { return readRoot('android-wallpaper/ShuttlixWallpaperService.java'); }
  function art() { return readRoot('android-wallpaper/WallpaperArt.java'); }
  function motion() { return readRoot('android-wallpaper/WallpaperMotion.java'); }

  test('v12 앱: 그리기는 메인 Looper 한 곳 — 전용 HandlerThread 는 없다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'new Handler(Looper.getMainLooper())', '메인 Looper 의 Handler');
    excludes(s, 'new HandlerThread(', '전용 렌더 스레드 없음(실기기 검정 원인)');
    excludes(s, 'Process.THREAD_PRIORITY_DISPLAY', '렌더 스레드 우선순위 없음');
    excludes(s, 'lockHardwareCanvasOnRenderThread', '스레드 넘김 없음');
    /* ticker 도 같은 handler 로 예약하고, 사라지거나 파괴되면 반드시 걷어냅니다 */
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'handler.postDelayed(this, delay)', '다음 프레임 예약');
    var destroy = s.slice(s.indexOf('public void onDestroy()'), s.indexOf('public void onVisibilityChanged'));
    includes(destroy, 'handler.removeCallbacks(ticker);', '파괴할 때 예약 취소');
  });

  test('v12 앱: 터치·설정·화면 크기 변경도 같은 스레드에서 바로 처리한다', function () {
    if (!hasNode) return;
    var s = svc();
    var tap = s.slice(s.indexOf('private void onTap('));
    includes(tap, 'motion.start(kind, cfg, x, y);', '터치 → 그 자리에서 동작 시작');
    includes(tap, 'nextIdleAt = now + IDLE_EVERY_MS;', '손가락 뒤 자동 시연을 미룸');
    var pref = s.slice(s.indexOf('public void onSharedPreferenceChanged'));
    includes(pref, 'art.setConfig(cfg);', 'SharedPreferences 리스너 즉시 반영');
    var surf = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(surf, 'motion.setViewport(w, h, density);', '크기 변경 → 동작 좌표 갱신');
    includes(surf, 'buildBackground();', '크기 변경 → 배경 다시 굽기');
  });

  test('v12 앱: 대기 20fps · 동작 16ms — CPU 를 태우지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private static final long FRAME_MS = 16L;', '동작 60fps');
    includes(s, 'private static final long IDLE_FRAME_MS = 50L;', '대기 20fps');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'long target = motion.active() ? FRAME_MS : IDLE_FRAME_MS;', '동작/대기 구분');
    includes(tick, 'delay = target - (SystemClock.uptimeMillis() - frameStart);', '그린 시간을 빼서 예약');
    includes(tick, 'if (delay < 1L) delay = 1L;', '예약 하한 1ms');
    includes(tick, 'if (visible) {', '보일 때만 루프');
  });

  test('v12 앱: 오라는 효과 none 에도 있고 효과 색을 따라간다 · 바닥 그림자는 비트맵 한 장', function () {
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

  test('v12 앱: 스매시 잔상은 saveLayerAlpha 두 단계 · 돌리기에는 잔상 없음', function () {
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

  test('v12 앱: 배경을 먼저 칠해 장면이 죽어도 검은 화면이 아니다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void buildBackground()', '배경 굽기');
    var bg = s.slice(s.indexOf('private void buildBackground()'));
    includes(bg, 'bg = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);', '배경 비트맵');
    includes(bg, 'if (w <= 0 || h <= 0) return;', '크기 0 가드');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'if (bg == null || bg.getWidth() != w || bg.getHeight() != h) buildBackground();', '필요할 때 다시 굽기');
    includes(draw, 'try {\n                render(c, dt);', '장면 그리기');
    includes(draw, 'catch (Throwable e)', '장면 예외 흡수');
    includes(draw, 'finally {', '게시는 finally');
    var render = s.slice(s.indexOf('private void render('));
    ok(render.indexOf('c.drawColor(0xFF04060A);') < render.indexOf('c.drawBitmap(bg, 0f, 0f, null);'),
      '바탕색 → 배경 비트맵 순서');
    ok(render.indexOf('c.drawBitmap(bg, 0f, 0f, null);') < render.indexOf('art.drawRacket(c, t);'),
      '배경 → 라켓 순서');
  });

  test('v12 앱: 0·NaN 크기 가드 — 안드로이드가 던지는 예외를 만들지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'));
    includes(draw, 'if (holder == null || w <= 0 || h <= 0) return;', '표면·크기 0 가드');
    var render = s.slice(s.indexOf('private void render('));
    includes(render, 'if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) return;', '배율 0·NaN 가드');
    includes(render, 'if (scale > wide) scale = wide;', '화면 폭 안으로');
    var off = s.slice(s.indexOf('public void onOffsetsChanged'));
    includes(off, 'if (!Float.isNaN(offsetX) && !Float.isInfinite(offsetX)) xOffset = offsetX;', '오프셋 NaN 가드');
    var mo = motion();
    includes(mo, 'if (k == null || !(scale > 0f)) return;', '동작 쪽 배율 가드');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
