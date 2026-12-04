/* ============================================================
 * test/v1141.test.js — 2026-12-04 · 바탕화면 APK v9 (전용 렌더 스레드·발열 경량화)
 *
 *   승우 님 실기기 제보
 *     "갑자기 앱이 안들어가져" · "바탕화면도 검정색되고"
 *     "핸드폰 터치도 잘안되 지금" · "뜨거워졌어"
 *
 *   이 파일이 지키는 약속 (v9 를 다시 v8 처럼 만들면 실패)
 *     1) draw() 는 **앱 메인 Looper 가 아니라** 전용 HandlerThread 에서만 돈다
 *     2) 터치·설정 변경·화면 크기 변경도 같은 스레드로 넘긴다(모션 상태를 한 스레드만 만짐)
 *     3) 대기 20fps(50ms) · 모션 16ms · 최소 8ms 대기(CPU 100% 방지)
 *     4) 오라 빛줄기는 매 프레임 Shader 를 만들지 않는다 / 모든 그라데이션은 캐시를 통한다
 *     5) 스매시 잔상 saveLayerAlpha 는 한 프레임에 1장, 비었으면 열지 않는다
 *     6) 장면이 예외로 죽어도 배경(검은 스튜디오)은 먼저 그려져 있다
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

  test('v9 앱: 렌더링은 앱 메인 스레드가 아니라 전용 HandlerThread 에서 돈다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'new HandlerThread("ShuttlixWallpaper"', '전용 렌더 스레드 이름');
    includes(s, 'Process.THREAD_PRIORITY_DISPLAY', '렌더 우선순위');
    includes(s, 'handler = new Handler(t.getLooper())', '그 스레드의 Looper 로 Handler');
    includes(s, 't.quitSafely()', 'onDestroy 에서 안전 종료');
    excludes(s, 'new Handler(Looper.getMainLooper())', '메인 Looper 점유 없음');
    /* ticker 도 그 스레드의 handler 로 예약 */
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'Handler h = handler;', 'ticker 가 렌더 스레드 handler 를 씀');
    includes(tick, 'h.postDelayed(this, delay)', '렌더 스레드에 다음 프레임 예약');
  });

  test('v9 앱: 터치·설정·화면 크기 변경도 렌더 스레드로 넘긴다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void onRenderThread(Runnable r)', '스레드 넘김 도우미');
    includes(s, 'private void tapOnRenderThread(', '터치는 렌더 스레드에서만 모션 시작');
    var tap = s.slice(s.indexOf('private void onTap('));
    includes(tap, 'onRenderThread(new Runnable()', 'onTap → 렌더 스레드');
    var tapRun = s.slice(s.indexOf('private void tapOnRenderThread('));
    includes(tapRun, 'h.removeCallbacks(ticker);', '터치하면 대기 프레임을 취소하고');
    includes(tapRun, 'ensureTicker();', '그 자리에서 한 프레임(50ms 대기 없이 반응 · v10 은 중복 예약 방지 경유)');
    includes(s, 'private volatile WallpaperConfig cfg', '설정은 volatile');
    var pref = s.slice(s.indexOf('public void onSharedPreferenceChanged'));
    includes(pref, 'onRenderThread(new Runnable()', 'SharedPreferences 리스너도 렌더 스레드');
    var surf = s.slice(s.indexOf('public void onSurfaceChanged'));
    includes(surf, 'onRenderThread(new Runnable()', '크기 변경도 렌더 스레드(비트맵 재사용 경합 방지)');
  });

  test('v9 앱: 대기 20fps · 모션 16ms · 최소 8ms — CPU 를 태우지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'FRAME_MOTION_MS = 16L', '모션 60fps');
    includes(s, 'FRAME_IDLE_MS = 50L', '대기 20fps');
    includes(s, 'FRAME_MIN_MS = 8L', '최소 8ms');
    includes(s, 'IDLE_FIRST_MS = 1800L', '첫 시연 1.8초');
    includes(s, 'IDLE_EVERY_MS = 15000L', '그 뒤 15초');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'if (delay < FRAME_MIN_MS) delay = FRAME_MIN_MS;', '예약 하한');
    includes(tick, 'busy ? FRAME_MOTION_MS : FRAME_IDLE_MS', '모션/대기 구분');
    var m = motion();
    includes(m, 'public boolean busy()', '동작·링·파티클이 남았는지');
  });

  test('v9 앱: 오라 빛줄기는 프레임당 Shader 를 만들지 않는다', function () {
    if (!hasNode) return;
    var a = art();
    var rays = a.slice(a.indexOf('private void auraRays'), a.indexOf('private void auraMotes'));
    ok(rays.length > 100, 'auraRays 본문을 찾음');
    excludes(rays, 'setShader(', ' 빛줄기는 셰이더 없이');
    excludes(rays, 'new LinearGradient', 'LinearGradient 생성 없음');
    includes(rays, 'for (int s = 0; s < 4; s++)', '알파 4단 겹침');
    /* 모든 그라데이션은 캐시를 통한다 */
    excludes(a, 'setShader(linear(', '직접 LinearGradient 없음');
    excludes(a, 'setShader(radial(', '직접 RadialGradient 없음');
    includes(a, 'private LinearGradient linearCached(', 'LinearGradient 캐시');
    includes(a, 'private RadialGradient radialCached(', 'RadialGradient 캐시');
    includes(a, 'private SweepGradient iridSweep', 'SweepGradient 캐시(오팔)');
    includes(a, 'if (iridSweep == null)', '한 번만 생성');
    includes(a, 'shCount = 0;', '설정이 바뀌면 캐시 비움');
  });

  test('v9 앱: 스매시 잔상 saveLayerAlpha 는 한 장 · 비었으면 열지 않는다', function () {
    if (!hasNode) return;
    var m = motion();
    var trail = m.slice(m.indexOf('public void drawTrail'), m.indexOf('private final float[] POSE_TMP2'));
    excludes(trail, 'for (int gi = 2; gi >= 1; gi--)', '잔상 2장 루프 없음');
    /* 스매시 가지·돌리기 가지가 각각 한 장 — 한 프레임에 실행되는 레이어는 최대 1장 */
    var smash = trail.slice(trail.indexOf('if (kind == ACT_SMASH)'), trail.indexOf('} else {'));
    ok((smash.match(/layer\(c, k,/g) || []).length === 1, '스매시 한 프레임에 레이어 1장');
    ok((trail.match(/layer\(c, k,/g) || []).length === 2, '가지마다 하나(동시에 둘은 없음)');
    var layer = m.slice(m.indexOf('private void layer('), m.indexOf('private static boolean finite('));
    includes(layer, 'alpha <= 0', 'alpha 0 이면 스킵');
    includes(layer, 'if (!(right > left) || !(bot > top)) return;', '영역 0 이면 스킵');
    includes(layer, '!finite(', 'NaN/Infinity 가드');
  });

  test('v9 앱: 배경을 먼저 칠해 장면이 죽어도 검은 화면이 아니다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void paintBackground(Canvas c)', '배경 먼저');
    var render = s.slice(s.indexOf('private void render(Canvas c, float dt)'));
    includes(render, 'paintBackground(c);', 'render 시작이 배경');
    includes(render, 'catch (Throwable ignored)', '장면 예외 흡수');
    var bg = s.slice(s.indexOf('private void paintBackground'));
    includes(bg, 'b != null && !b.isRecycled()', 'recycle 된 비트맵 가드');
  });

  test('v9 앱: 셰이더 반지름 0·NaN 가드(안드로이드 예외 방지)', function () {
    if (!hasNode) return;
    var a = art();
    includes(a, 'static float safeRadius(float r)', '반지름 가드');
    includes(a, 'Float.isNaN(r) || Float.isInfinite(r) || r < 1f', 'NaN·0 차단');
    includes(a, 'static float safeCoord(float v)', '좌표 가드');
    includes(a, 'Math.abs(bx - ax) + Math.abs(by - ay) < 0.01f', '시작=끝 LinearGradient 보정');
    var m = motion();
    includes(m, 'static float safeRadius(float r)', '동작 쪽도 같은 가드');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
