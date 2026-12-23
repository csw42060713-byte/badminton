/* ============================================================
 * test/v1133.test.js — bm-v1.138.0
 *   📱 바탕화면 APK v7 — "앱 그대로 넣어줘"
 *
 *   승우 님 제보
 *     ① 설정창 미리보기에서 터치해도 흔들거리기만 함
 *     ② 실제 바탕화면에서도 터치 스매시가 안 됨
 *     ③ 오라·임팩트가 안 보임   ④ 셔틀콕이 안 나옴   ⑤ 라켓 돌리기도 안 됨
 *
 *   이 파일이 지키는 약속
 *     1) 웹 → 앱: 모션(bm_wallpaper_motion) · 그립 각인(initial)까지 넘긴다
 *     2) 앱: 동작은 WallpaperMotion 한 곳 — 서비스와 미리보기가 **같은 코드**
 *     3) 앱: 프레임 루프가 예외 한 번에 멈추지 않는다(try/finally 재예약)
 *     4) 앱: 터치 세 길(DOWN·UP·onCommand 변형) + 가만히 있어도 움직이기
 *     5) 버전
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var W = BM.wallpaper;
  var RC = BM.racketcustom;

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { custom: custom };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 셀레스티얼 세트 + 각인 — 승우 님이 쓰는 라켓 모양 */
  function mine() {
    var c = RC.blankCustom();
    c.body = 'power77';
    c.unlocked = ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'stencil:starcrown',
      'charm:comet', 'effect:celestial'];
    c.frame = 'celestia';
    c.string = 'starlight';
    c.grip = 'royalaurora';
    c.stencil = 'starcrown';
    c.charm = 'comet';
    c.effect = 'celestial';
    c.initial = 'SW';
    return c;
  }

  /* ============================================================
   * 1. 웹 → 앱 (모션 · 그립 각인)
   * ============================================================ */

  test('v1.133 웹: 앱에서 마지막으로 고른 모션이 설정 JSON 에 실린다', function () {
    var had = root.localStorage;
    root.localStorage = {
      _v: 'flip',
      getItem: function (k) { return k === 'bm_wallpaper_motion' ? this._v : null; },
      setItem: function (k, v) { this._v = v; }
    };
    try {
      eq(W.motionOf(), 'flip', 'localStorage 의 모션을 읽는다');
      eq(W.configOf(stateWith(mine()), 'spin').motion, 'flip', '설정 JSON 에 담긴다');
      root.localStorage._v = 'dance';
      eq(W.motionOf(), 'showcase', '모르는 모션 → 쇼케이스');
      root.localStorage._v = 'prismspin';
      eq(W.configOf(stateWith(mine()), 'both').motion, 'prismspin', 'prismspin 도 그대로');
    } finally {
      if (had === undefined) delete root.localStorage;
      else root.localStorage = had;
    }
  });

  test('v1.133 웹: 그립 각인(initial)이 설정 JSON 에 실린다', function () {
    var cfg = W.configOf(stateWith(mine()), 'smash');
    eq(cfg.initial, 'SW', '각인');
    var blank = RC.blankCustom();
    eq(W.configOf(stateWith(blank), 'smash').initial, '', '각인 없으면 빈 값');
  });

  test('v1.133 웹: 모션·각인이 압축 JSON · intent · 커스텀 스킴 · 앱 링크에 모두 담긴다', function () {
    var had = root.localStorage;
    root.localStorage = {
      getItem: function () { return 'whichever'; },
      setItem: function () {}
    };
    try {
      var cfg = W.configOf(stateWith(mine()), 'spin');
      var packed = W.packedJson(cfg);
      includes(packed, '"motion":"showcase"', '압축 JSON 모션');
      includes(packed, '"initial":"SW"', '압축 JSON 각인');
      var intent = W.intentUrl(cfg, false);
      includes(intent, encodeURIComponent(packed), 'intent 주소에 그대로');
      includes(W.deepUrl(cfg, true), encodeURIComponent(packed), '커스텀 스킴에 그대로');
      includes(W.appLinkUrl(cfg), encodeURIComponent(packed), '앱 링크에 그대로');
      /* 24자 제한 — 모션·각인은 짧아서 잘리지 않는다 */
      ok(packed.length < 900, '주소 길이 여유 (' + packed.length + '자)');
    } finally {
      if (had === undefined) delete root.localStorage;
      else root.localStorage = had;
    }
  });

  test('v1.133 웹: 3D 라켓에서 모션을 재생하면 바탕화면용으로 기억한다', function () {
    if (!hasNode) return;
    /* 실제 화면은 three.js 엔진(js/racket3d.js)의 motion() 을 부르고,
     *  엔진을 못 쓰는 기기에서는 canvas 2D 대체본(js/racketcustom.js)이 같은 일을 합니다 — 둘 다 기억해야 합니다 */
    includes(readRoot('js/racket3d.js'), "localStorage.setItem('bm_wallpaper_motion'", 'three.js 모션 재생 시 저장');
    includes(readRoot('js/racketcustom.js'), "localStorage.setItem('bm_wallpaper_motion'", '대체 3D 모션 재생 시 저장');
    includes(readRoot('js/wallpaper.js'), "var MOTION_KEY = 'bm_wallpaper_motion'", '같은 키를 읽는다');
  });

  /* ============================================================
   * 2. 앱 — 한 곳에서 그리는 동작
   * ============================================================ */

  test('v1.133 앱: 스매시·돌리기·임팩트·셔틀콕이 WallpaperMotion 한 파일에 있다', function () {
    if (!hasNode) return;
    var mo = readRoot('android-wallpaper/v14/WallpaperMotion.java');
    ['public void start(', 'public void update(', 'public void pushRacket(',
      'public void drawTrail(', 'public void drawEffects(', 'private void spawnImpact(',
      'private void spawnShuttle(', 'public static float smashAngle(', 'public float spinScaleX(']
      .forEach(function (sig) { includes(mo, sig, sig); });
    includes(mo, 'ACT_SMASH', '스매시 상수');
    includes(mo, 'ACT_SPIN', '돌리기 상수');
  });

  test('v1.133 앱: 바탕화면 서비스와 설정 미리보기가 같은 엔진을 쓴다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    includes(svc, 'private final WallpaperMotion motion = new WallpaperMotion();', '서비스 엔진');
    includes(act, 'private final WallpaperMotion motion = new WallpaperMotion();', '미리보기 엔진');
    includes(svc, 'motion.drawTrail(c, cfg, padShift, racketPainter)', '서비스 잔상');
    includes(act, 'motion.drawTrail(c, k, padShift, painter)', '미리보기 잔상');
    includes(svc, 'motion.pushRacket(c, cfg, padShift)', '서비스 자세');
    includes(act, 'motion.pushRacket(c, k, padShift)', '미리보기 자세');
    includes(svc, 'motion.drawEffects(c, cfg)', '서비스 임팩트');
    includes(act, 'motion.drawEffects(c, k)', '미리보기 임팩트');
  });

  test('v1.133 앱: 돌리기는 그립이 아니라 제자리 회전 — bm-v1.162.0 앱 motionPose 그대로', function () {
    if (!hasNode) return;
    var mo = readRoot('android-wallpaper/v14/WallpaperMotion.java');
    /* v8: 화면 안 roll 회전 + 회전 중 살짝 작아지는 원근 + 좌우/앞뒤 3D 회전(yaw·pitch) */
    includes(mo, 'c.rotate((float) Math.toDegrees(poseRoll))', '화면 안 회전(앱 roll)');
    includes(mo, 'spinScaleOf(poseRoll, poseSq)', '회전 중 살짝 작아짐');
    includes(mo, 'float mid = centerY(k);', '라켓 가운데 축');
    /* v12 — 앱 motionPose 의 식을 옮긴 computePose(박자·회전 수·착지 반동)가 그대로 있습니다 */
    includes(mo, 'private void computePose(WallpaperConfig k, float p)', '앱 motionPose 식');
    includes(mo, 'poseRoll = roll * sign;', '좌우 터치 방향까지');
    includes(mo, 'poseYaw = yaw;', '앞뒤 기울기');
    excludes(mo, 'c.scale(spinScaleX(), 1f)', '예전 세로축 뒤집기 없음');
    includes(mo, 'public static float spinTurnsOf(', '앱 모션의 회전 수');
    includes(mo, 'if ("flip".equals(m)) return 3f;', 'flip 세 바퀴');
    includes(mo, 'if ("twist".equals(m)) return 0.5f;', 'twist 반 바퀴');
    includes(mo, 'if ("prismspin".equals(m)) return 2f;', 'prismspin 두 바퀴');
  });

  test('v1.133 앱: 스윙이 화면 밖으로 날아가지 않게 폭에 맞춰 줄인다', function () {
    if (!hasNode) return;
    var mo = readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(mo, 'private void updateSwingLimit(', '스윙 제한');
    includes(mo, 'vw * 0.36f', '화면 폭 36%까지만(헤드가 화면 밖으로 안 나감)');
    includes(mo, 'if (kk < 0.30f) kk = 0.30f;', '너무 작아지지 않게 하한');
    includes(mo, 'public float swingAngle()', '제한된 각도');
  });

  /* ============================================================
   * 3. 앱 — 프레임 루프 · 터치
   * ============================================================ */

  test('v1.133 앱: 프레임 루프가 어떤 예외에도 멈추지 않는다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    var tick = svc.slice(svc.indexOf('private final Runnable ticker'));
    includes(tick, 'try {', 'try');
    includes(tick, 'catch (Throwable ignored)', '예외 흡수');
    /* bm-v1.162.0(APK v9) — 전용 렌더 스레드로 옮겨 handler 지역 변수(h)로 예약합니다 */
    includes(tick, '.postDelayed(this, delay)', '항상 다음 프레임 예약');
    /* bm-v1.162.0(APK v11) — v9 의 전용 렌더 스레드가 실기기 검정 화면의 원인이어서 메인 Looper 로 되돌렸습니다 */
    includes(svc, 'new Handler(Looper.getMainLooper())', '그리기는 메인 Looper 에서');
    excludes(svc, 'new HandlerThread(', '전용 렌더 스레드 없음(실기기 검정 원인)');
    includes(svc, 'IDLE_FRAME_MS = 50L', '대기 20fps');
    includes(tick, 'if (delay < 1L) delay = 1L;', '예약 하한(CPU 100% 방지)');
    includes(svc, 'catch (Throwable ignored)', 'draw 단계도 Throwable 까지');
    excludes(svc, '} catch (RuntimeException e) {\n                /* 한 프레임이 실패해도', '예전 좁은 catch 없음');
  });

  test('v1.133 앱: 터치를 DOWN·UP·POINTER_DOWN 과 onCommand 변형까지 받는다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'MotionEvent.ACTION_DOWN', 'DOWN');
    includes(svc, 'MotionEvent.ACTION_POINTER_DOWN', 'POINTER_DOWN');
    includes(svc, 'MotionEvent.ACTION_UP', 'UP');
    includes(svc, 'low.endsWith(".tap")', '이름이 tap 인 런처 명령');
    includes(svc, 'low.indexOf("longpress") >= 0', '길게 누르기 변형');
    includes(svc, 'TAP_DEDUP_MS = 180L', '중복 방지 180ms');
    includes(svc, 'setTouchEventsEnabled(true)', '터치 수신 켜기');
    var vis = svc.slice(svc.indexOf('public void onVisibilityChanged(boolean v)'));
    includes(vis, 'setTouchEventsEnabled(true)', '보일 때 다시 켜기');
    includes(svc, 'onTap(event.getX(), event.getY(), false)', '직접 터치 → onTap');
    includes(svc, 'motion.start(kind, cfg, x, y)', '터치 → 동작 시작');
  });

  test('v1.133 앱: 가만히 있어도 18초에 한 번 움직인다(autoShow)', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    /* bm-v1.162.0(APK v9) — 발열 대응: 1.8초 뒤 한 번, 그 뒤 15초마다 */
    includes(svc, 'IDLE_EVERY_MS = 18000L', '18초');
    includes(svc, 'IDLE_FIRST_MS = 2600L', '첫 시연 2.6초');
    includes(svc, 'if (cfg == null || !cfg.autoShow || motion.active()) return;', '설정을 따름(v13 — null·동작 중이면 쉼)');
    includes(svc, 'IDLE_QUIET_MS', '손가락 뒤 조용히');
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    includes(act, 'cfg.autoShow = !cfg.autoShow;', '설정 화면에서 끄고 켜기');
    includes(act, '가만히 있어도 움직이기', '칩 문구');
  });

  /* ============================================================
   * 4. 앱 — 설정창 미리보기 터치
   * ============================================================ */

  test('v1.133 앱: 설정창 미리보기가 터치로 스매시·돌리기를 낸다', function () {
    if (!hasNode) return;
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    var pv = act.slice(act.indexOf('private static class RacketPreview'));
    includes(pv, 'public boolean onTouchEvent(MotionEvent e)', '터치 받기');
    includes(pv, 'requestDisallowInterceptTouchEvent(true)', '스크롤에 안 씹히게');
    includes(pv, 'requestDisallowInterceptTouchEvent(false)', '스크롤 되돌리기');
    includes(pv, 'getScaledTouchSlop()', '탭/드래그 구분');
    includes(pv, 'void play(int want, float x, float y)', '동작 재생 API');
    includes(pv, 'motion.start(kind, k, x, y)', '미리보기 동작 시작');
    includes(pv, 'motion.active() ? 16 : 66', '동작 중 60fps · 대기 15fps');
    includes(act, '터치해 보세요', '안내 문구');
    includes(act, 'preview.play(kind, x, y)', '보기 버튼');
  });

  test('v1.133 앱: 설정창이 고른 동작(smash·spin·both)을 미리보기에 그대로 쓴다', function () {
    if (!hasNode) return;
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    var pv = act.slice(act.indexOf('private static class RacketPreview'));
    includes(pv, 'WallpaperConfig.TAP_SPIN.equals(pick)', 'spin');
    includes(pv, 'WallpaperConfig.TAP_BOTH.equals(pick)', 'both');
    includes(pv, '(taps % 2 == 0) ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH', '번갈아');
  });

  /* ============================================================
   * 5. 앱 — 파츠(오라 · 그립 각인)
   * ============================================================ */

  test('v1.133 앱: 효과가 none 이어도 오라가 보이고, 효과 색을 따라간다', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '숨 쉬는 오라', '오라 주석');
    includes(art, 'softGlow(c, k.rx * (2.55f + 0.22f * breath)', '늘 있는 오라(숨 쉬는 겹)');
    includes(art, 'private void softGlow(Canvas c, float radius, int color)', '오라 그리는 자리');
    includes(art, 'breath', '숨 쉬는 주기');
    includes(art, 'int halo = "none".equals(fx) ? 0xFF9FD8FF : fxColor();', '효과 색을 따라감');
    includes(art, '"none".equals(fx) ? 0xFF9FD8FF : fxColor()', '효과 없음도 오라');
  });

  test('v1.133 앱: 그립 각인을 그립 축에 세로로 새긴다', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, 'WallpaperConfig.initialOf(k.initial)', '각인 읽기');
    includes(art, 'c.rotate(-90f)', '세로로');
    includes(art, '0xFFF8DC96', '어두운 그립엔 밝은 금색');
    includes(art, 'static float lumOf(int color)', '색 밝기');
  });

  test('v1.133 앱: WallpaperConfig 가 모션·각인·autoShow 를 읽고 저장한다', function () {
    if (!hasNode) return;
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'public String motion = "showcase";', '모션 기본');
    includes(cfg, 'public String initial = "";', '각인 기본');
    includes(cfg, 'public boolean autoShow = true;', '자동 기본 켜짐');
    includes(cfg, 'public static String motionOf(String v)', '모션 검증');
    includes(cfg, 'public static String initialOf(String v)', '각인 정리');
    includes(cfg, '\\"motion\\":', 'toJson 모션');
    includes(cfg, '\\"autoShow\\":', 'toJson autoShow');
    /* 웹에서 다시 걸어도 앱에서 끈 설정이 되돌아가지 않는다 */
    var setup = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java');
    includes(setup, 'cfg.autoShow = prev.autoShow;', 'autoShow 보존');
    includes(setup, 'cfg.initial = prev.initial;', '각인 보존');
    includes(setup, 'cfg.motion = prev.motion;', '모션 보존');
  });

  test('v1.133 앱: 셔틀콕이 파티클 틈에서도 보인다(빛무리 · 큰 크기)', function () {
    if (!hasNode) return;
    var mo = readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(mo, 'float sz = 21f * density', '셔틀콕 크기');
    includes(mo, '뒤에 은은한 빛', '빛무리');
    includes(mo, 'p.setStyle(Paint.Style.STROKE);\n            p.setStrokeWidth(Math.max(1.2f, sz * 0.055f));', '코르크 테두리');
  });

  /* ============================================================
   * 6. 버전
   * ============================================================ */

  test('v1.133 버전: sw · app · push · 3D rev · TWA · 테스트 목록 · README', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.219.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.219.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.219.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.219.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261223-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.219.0', 'TWA 이름');
    eq(twa.appVersionCode, 214, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 이력');
    includes(readRoot('test/run.js'), 'test/v1133.test.js', '테스트 목록');
    includes(readRoot('js/wallpaper.js'), 'bm-v1.133.0', 'wallpaper.js 버전 표기');
    includes(readRoot('android-wallpaper/README.md'), 'bm-v1.133.0', '안드로이드 README 이력');
  });

  test('v1.133 이름 금지: 새 파일에도 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var all = readRoot('android-wallpaper/v14/WallpaperMotion.java') +
      readRoot('android-wallpaper/v14/WallpaperArt.java') +
      readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(all, n, n + ' 없음'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
