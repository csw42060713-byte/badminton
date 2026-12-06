/* ============================================================
 * test/v1142.test.js — 2026-12-06 · 바탕화면 APK v10/v11 → **APK v12 (v7 뼈대 복원)**
 *
 *   승우 님 제보
 *     녹화 영상 — 삼성 One UI 배경화면 선택창에서 '배경화면 설정' 버튼은 뜨는데 점 4개(로딩)만 계속 돎
 *     설정하면 — 홈 화면이 완전 검정(f_0739.jpg)
 *
 *   v10·v11 은 \"표면이 준비되면(onSurfaceCreated·Changed·RedrawNeeded) 곧바로 첫 프레임을 그린다\"는
 *   방식이었고, v12 는 그 방식을 **버렸습니다** — 표면이 아직 프레임워크에서 구성 중일 때 게시한
 *   버퍼가 버려지고, 그 한 번이 성공으로 보이면 이후 프레임을 다시 시도하지 않아 검정이 남았습니다.
 *   지금은 실기기에서 정상이던 v7 순서(표면 크기를 onSurfaceChanged 로 받은 뒤, visible 일 때만)
 *   그대로입니다. 이 파일은 **지금 실제 스펙(APK v12)** 을 지킵니다.
 *
 *   이 파일이 지키는 약속
 *     1) onSurfaceCreated/RedrawNeeded 에서 그리지 않는다 · 크기를 받은 뒤에만
 *     2) 한 프레임은 바탕색 → 배경 → 장면 → 게시 순서로 끝낸다
 *     3) 캔버스는 lockHardwareCanvas 우선, 던지거나 null 이면 lockCanvas
 *     4) 어떤 경우에도 게시 전에 바탕색이 칠해지고, 예외는 흡수·게시는 finally
 *     5) 생명주기 콜백은 예외를 밖으로 내보내지 않는다
 *     6) 루프는 visible 일 때만, 예약은 한 곳(handler)에서
 *     7) 표면 크기가 0 이면 아무것도 그리지 않는다(선택창 로딩 점 방지)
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

  test('v12 앱: 표면 콜백에서는 그리지 않고, 크기를 받은 뒤 visible 일 때만 그린다', function () {
    if (!hasNode) return;
    var s = svc();
    /* v12 는 onSurfaceCreated/onSurfaceRedrawNeeded 를 오버라이드하지 않습니다 — v10·v11 검정의 원인 */
    excludes(s, 'public void onSurfaceCreated(SurfaceHolder holder)', '표면 생성 콜백에서 그리지 않음');
    excludes(s, 'public void onSurfaceRedrawNeeded(SurfaceHolder holder)', '다시 그리기 콜백에서 그리지 않음');
    excludes(s, 'requestFirstFrame()', '첫 프레임 사다리 없음(v11 방식 폐기)');
    excludes(s, 'PRIME_DELAYS', '재시도 사다리 없음');
    var changed = s.slice(s.indexOf('public void onSurfaceChanged'), s.indexOf('public void onSurfaceDestroyed'));
    includes(changed, 'public void onSurfaceChanged(SurfaceHolder holder', '크기를 받는 자리');
    includes(changed, 'if (width > 0 && height > 0) {\n                    w = width;\n                    h = height;', '크기가 실제로 왔을 때만 저장');
    includes(changed, 'buildBackground();', '그때 배경을 굽는다');
    var vis = s.slice(s.indexOf('public void onVisibilityChanged'), s.indexOf('public void onSurfaceChanged'));
    includes(vis, 'handler.post(ticker);', '보이기 시작하면 루프 시작');
    includes(vis, 'reloadConfig();', '보일 때 설정 다시 읽기');
  });

  test('v12 앱: 한 프레임은 바탕색 → 배경 → 장면 → 게시 순서로 끝낸다', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'Canvas c = null;', '캔버스 준비');
    includes(draw, 'render(c, dt);', '장면 그리기');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
    includes(draw, 'catch (Throwable e)', '프레임 예외 흡수');
    var render = s.slice(s.indexOf('private void render('));
    ok(render.indexOf('c.drawColor(0xFF04060A);') < render.indexOf('c.drawBitmap(bg, 0f, 0f, null);'), '바탕색 → 배경');
    ok(render.indexOf('c.drawBitmap(bg, 0f, 0f, null);') < render.indexOf('motion.drawEffects(c, cfg);'), '배경 → 장면 → 효과');
  });

  test('v12 앱: 캔버스는 하드웨어 우선 · 실패하면 소프트웨어 — 어느 쪽이든 게시한다', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'c = holder.lockHardwareCanvas();', 'v7 실기기에서 검증된 하드웨어 캔버스');
    includes(draw, 'c = holder.lockCanvas();', '실패 시 소프트웨어 캔버스');
    ok(draw.indexOf('lockHardwareCanvas') < draw.indexOf('return holder.lockCanvas') ||
      draw.indexOf('lockHardwareCanvas') < draw.indexOf('c = holder.lockCanvas();'), '하드웨어 → 소프트웨어 순서');
    includes(draw, 'if (c == null) return;', 'null 이면 이번 프레임만 건너뜀');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시는 예외가 나도 시도');
  });

  test('v12 앱: 어떤 경우에도 게시 전에 바탕색이 칠해진다(완전 검정 금지)', function () {
    if (!hasNode) return;
    var s = svc();
    var render = s.slice(s.indexOf('private void render('));
    includes(render, 'c.drawColor(0xFF04060A);', '바탕색이 가장 먼저');
    var draw = s.slice(s.indexOf('private void draw()'), s.indexOf('private void render('));
    includes(draw, 'catch (Throwable e)', '그리기 예외 흡수');
    includes(draw, 'finally {', '게시는 finally');
    /* 배경은 크기가 바뀔 때만 다시 그리고, 실패해도 바탕색 위에 라켓은 계속 그립니다 */
    var bg = s.slice(s.indexOf('private void buildBackground()'), s.indexOf('private void ensureGlow()'));
    includes(bg, '} catch (Throwable ignored) {', '배경 실패해도 계속');
  });

  test('v12 앱: 생명주기 어디서도 예외가 밖으로 나가지 않는다', function () {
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
  });

  test('v12 앱: 프레임 루프는 visible 일 때만 · 예약은 한 곳(handler)에서', function () {
    if (!hasNode) return;
    var s = svc();
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'if (visible) {', '보일 때만 그림');
    includes(tick, 'if (visible) {\n                    if (delay < 1L) delay = 1L;\n                    handler.postDelayed(this, delay);', '보일 때만 다음 프레임 예약');
    var vis = s.slice(s.indexOf('private void onVisibility('));
    includes(vis, 'handler.removeCallbacks(ticker);', '상태가 바뀌면 먼저 걷어내고');
    includes(vis, 'handler.post(ticker);', '한 번만 새로 예약');
    var gone = s.slice(s.indexOf('public void onSurfaceDestroyed'));
    includes(gone, 'handler.removeCallbacks(ticker);', '표면이 사라지면 루프 정지');
  });

  test('v12 앱: 표면 크기가 0 이면 아무것도 그리지 않는다(선택창 로딩 점 방지)', function () {
    if (!hasNode) return;
    var s = svc();
    var draw = s.slice(s.indexOf('private void draw()'));
    includes(draw, 'if (holder == null || w <= 0 || h <= 0) return;', '크기를 받기 전에는 그리지 않음');
    includes(s, 'if (width > 0 && height > 0) {', '0 크기는 버린다');
    /* 로그 대신 상태를 소스로 확인할 수 있게 — 배율 가드도 남아 있습니다 */
    var render = s.slice(s.indexOf('private void render('));
    includes(render, 'if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) return;', '배율 가드');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
