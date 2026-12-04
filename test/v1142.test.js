/* ============================================================
 * test/v1142.test.js — 2026-12-04 · 바탕화면 APK v10 (OS 미리보기 첫 프레임 즉시 렌더)
 *
 *   승우 님 제보
 *     녹화 영상  — 삼성 One UI 배경화면 선택창(LiveWallpaperPreview)에서 '배경화면 설정' 버튼은
 *                  뜨는데 가운데 점 4개(로딩)만 계속 돌고 바탕화면이 그려지지 않음
 *     "또 검은 화면이야" — 앱 안 미리보기(WallpaperSettingsActivity)는 정상, 서비스만 검정
 *
 *   이 파일이 지키는 약속 (v10 을 다시 v9 처럼 만들면 실패)
 *     1) 표면이 준비되면(onSurfaceCreated · Changed · RedrawNeeded) visible 과 무관하게 첫 프레임을 그린다
 *     2) 첫 프레임은 draw() → paintBackground + paintScene + unlockCanvasAndPost 까지 끝낸다(실패 시 재시도)
 *     3) 배경(bg)을 먼저 굽고 그 위에 장면을 그린다 — 순서가 뒤집히면 검은 화면
 *     4) 캔버스는 lockCanvas 하나 — 삼성 Surface 에서 lockHardwareCanvas 는 검은 화면 위험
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

  test('v10 앱: 표면이 준비되면 visible 과 무관하게 첫 프레임을 그린다', function () {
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
    includes(changed, 'primeFrame(0);', '크기가 정해지면 그 자리에서 첫 프레임');
    /* 첫 프레임은 visible 게이트 뒤가 아니라 조건 없이 그린다 */
    var prime = s.slice(s.indexOf('private void primeFrame('), s.indexOf('private void scheduleSettle('));
    ok(prime.length > 100, 'primeFrame 본문을 찾음');
    includes(prime, 'draw();', 'primeFrame 이 draw() 를 부른다');
    excludes(prime, 'if (visible) {\n                return', '보이지 않는다고 첫 프레임을 건너뛰지 않는다');
    includes(prime, 'posted = framePosted;', 'unlockCanvasAndPost 까지 끝났는지 확인');
  });

  test('v10 앱: 첫 프레임은 배경 → 장면 → 게시 순서로 끝까지, 실패하면 다시 시도', function () {
    if (!hasNode) return;
    var s = svc();
    var prime = s.slice(s.indexOf('private void primeFrame('), s.indexOf('private void scheduleSettle('));
    includes(prime, 'buildBackground();', '배경을 먼저 굽고');
    ok(prime.indexOf('buildBackground();') < prime.indexOf('draw();'), '배경 굽기 → 장면 그리기 순서');
    includes(prime, 'attempt < 4', '락 실패 시 다시 시도(최대 4번)');
    includes(prime, '80L', '80ms 간격 재시도');
    includes(prime, 'catch (Throwable e)', '첫 프레임 예외 흡수');
    includes(prime, 'Log.w(TAG,', '실패를 로그로 남김');
    var draw = s.slice(s.indexOf('private boolean draw()'));
    includes(draw, 'framePosted = false;', '이번 프레임 게시 여부 초기화');
    includes(draw, 'holder.unlockCanvasAndPost(c);', '게시');
    includes(draw, 'framePosted = true;', '게시 성공 표시');
    /* 장면이 죽어도 배경은 이미 칠해져 있다 */
    includes(draw, 'render(c, dt);', '배경 + 장면');
  });

  test('v10 앱: 캔버스는 lockCanvas 하나 — 하드웨어 락으로 검게 남지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'holder.lockCanvas()', '소프트웨어 캔버스');
    excludes(s, 'holder.lockHardwareCanvas', '하드웨어 캔버스 락 없음');
    includes(s, 'FRAME_SLOW_MS', '느린 프레임 기준');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'frameMs', '프레임에 걸린 시간을 재서');
    includes(tick, 'frameMs / 2', '걸린 시간의 절반은 쉬어 CPU 점유를 낮춘다');
    includes(tick, 'if (!h.postDelayed(this, delay)) tickerQueued = false;', '예약 실패 시 표시 해제');
  });

  test('v10 앱: 미리보기에서는 여분 프레임을 두 장 더 그려 둔다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private void scheduleSettle(', '여분 프레임 예약');
    var settle = s.slice(s.indexOf('private void scheduleSettle('), s.indexOf('@Override\n        public void onCreate'));
    includes(settle, 'if (visible) {', '보이면 루프로 넘기고');
    includes(settle, 'draw();', '안 보이면 한 장 더');
    includes(settle, 'n < 2', '두 장까지');
    includes(settle, '300L', '0.3초 뒤');
    includes(settle, '900L', '그 뒤 0.9초');
  });

  test('v10 앱: 같은 ticker 루프를 두 번 예약하지 않는다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'private boolean tickerQueued = false;', '예약 표시');
    includes(s, 'private void ensureTicker()', '한 번만 거는 도우미');
    var ensure = s.slice(s.indexOf('private void ensureTicker()'), s.indexOf('private void ensureRenderThread()'));
    includes(ensure, 'if (tickerQueued) return;', '이미 예약됐으면 그대로');
    includes(ensure, '|| !visible) return;', '안 보이면 걸지 않음');
    var tick = s.slice(s.indexOf('private final Runnable ticker'));
    includes(tick, 'tickerQueued = false;', '돌기 시작하면 표시 해제');
    var vis = s.slice(s.indexOf('public void onVisibilityChanged'), s.indexOf('private void reloadConfig()'));
    includes(vis, 'primeFrame(0);', '보이기 시작하면 먼저 한 장');
    includes(vis, 'tickerQueued = false;', '취소할 때 표시도 해제');
  });

  test('v10 앱: 첫 프레임이 나갔는지 로그로 확인할 수 있다', function () {
    if (!hasNode) return;
    var s = svc();
    includes(s, 'static final String TAG = "ShuttlixWallpaper";', '로그 태그');
    includes(s, 'Log.d(TAG, "첫 프레임 게시 "', '첫 프레임 게시 로그');
    includes(s, 'visible ? " (표시 중)" : " (미리보기)"', '미리보기/홈 구분');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
