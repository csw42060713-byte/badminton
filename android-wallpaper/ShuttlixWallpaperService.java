/*
 * ShuttlixWallpaperService — 셔틀릭스 라켓 라이브 배경화면 (v2.1 3D-Parity · 2026-12-21 · 뼈대는 v2 2026-12-15 그대로)
 *
 *  v7~v14 는 모두 실기기(삼성 안드로이드 16)에서 '검은 화면 + 4점 로딩'이었습니다.
 *  여덟 번의 공통점은 두 가지였습니다.
 *   ① 앱과 **같은 패키지의 TWA(WebView) APK** 안에 얹혀 있었다 — versionCode 가 라이브 앱보다
 *      낮아 덮어 설치가 막히거나, 앱 프로세스·R8·난독화·라이브러리와 같은 운명을 공유했습니다.
 *   ② 그리기 시작점이 콜백(onSurfaceCreated·가시성)에 묶여 있었다 — 콜백이 오지 않으면
 *      예외 없이 0프레임(검정)이었습니다.
 *
 *  그래서 v2 는 다르게 만듭니다.
 *   · **별도 앱**이다(com.shuttlix.wallpaper · versionCode 200). 셔틀릭스 앱을 건드리지 않고,
 *     덮어 설치 문제도 없다. 의존성 0개 · WebView 없음 · 난독화 없음 · 클래스 5개.
 *   · **엔진을 만들자마자 스스로 프레임을 시도**한다(Engine.onCreate → 루프 시작).
 *     표면 콜백이 오지 않아도, 잠금이 실패해도 **끝까지 다시 시도**한다. 포기하지 않는다.
 *   · **소프트웨어 캔버스(lockCanvas)만** 쓴다. 하드웨어 캔버스는 기기·드라이버에 따라
 *     '성공한 것처럼 보이지만 합성되지 않는' 경우가 있었다.
 *   · **어떤 예외도 검게 끝나지 않는다** — 그 프레임에 단순한 도형·글씨로 상태를 그려 올리고,
 *     같은 내용을 파일(files/wallpaper.log)에 남긴다. 설정 화면에서 '기록 복사'로 받아 볼 수 있다.
 *   · **거트 수명** — 사용자가 정한 시간이 지나면 줄이 실제로 끊어집니다(StringLife).
 *
 *  전력: 가만히 20~25fps · 동작 중 60fps(하드웨어 캔버스) · 호환(소프트웨어) 30/14fps · 안 보일 때 4fps.
 *
 *  vc216 (2026-12-23) — 사용자 제보 "스와이프 할때는 안돌게" · "잔렉 없애줘" · "눌렀을때만 효과되게"
 *   · 터치: TapGate 로 '정확히 짧게 톡 누른 탭'(ACTION_UP · 350ms 미만 · touchSlop 이내 · 멀티터치 아님 ·
 *     최근 250ms 스와이프 아님)만 동작. onCommand 도 명확한 tap 명령만 통과.
 *   · 잔렉: 스와이프(xOffset) 변화로 배경 비트맵을 다시 굽지 않음(재베이크 0회).
 *     배경은 화면 크기·설정이 바뀔 때만 1회 베이크, 라켓만 xOffset 에 따라 살짝 이동.
 *   · 그리기 방식: API 26+ 자동으로 하드웨어 캔버스(lockHardwareCanvas), 실패/예외 시 즉시 소프트웨어
 *     lockCanvas 로 자동 폴백. 설정 화면에서 '호환(소프트웨어)' 1탭 전환 가능.
 *   · 자동 재생(18초 · 화면 켜짐 · 다시 보임)은 Store.auto(ctx) 가 켜져 있을 때만. 기본 꺼짐.
 */
package com.shuttlix.wallpaper;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.ViewConfiguration;

public class ShuttlixWallpaperService extends WallpaperService {

    /* 통합 빌드 표시 — 로그·설정 화면·진단 화면에 그대로 나옵니다 */
    static final String BUILD = "v2.2.0-unified (216)";

    private static final String BADGE_HEAD = "거트가 끊어졌어요";
    private static final String BADGE_SUB = "셔틀릭스에서 새 거트로 교체해 주세요";

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            WpLog.attach(getFilesDir());
            WpLog.step("service", "onCreate " + BUILD);
        } catch (Throwable t) {
            /* 기록 실패가 배경화면을 막으면 안 됩니다 */
        }
    }

    @Override
    public Engine onCreateEngine() {
        try {
            WpLog.step("service", "onCreateEngine " + BUILD);
            return new RacketEngine();
        } catch (Throwable t) {
            WpLog.e("service", "엔진을 만들지 못했습니다 — 진단 엔진으로 대체", t);
            try {
                return new DiagEngine(t);
            } catch (Throwable t2) {
                throw new RuntimeException("ShuttlixWallpaperService.onCreateEngine", t);
            }
        }
    }

    /* ============================================================
     * 진짜 엔진
     * ============================================================ */
    private final class RacketEngine extends Engine {

        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Context ctx = ShuttlixWallpaperService.this;

        private RacketScene scene;
        private WallpaperConfig cfg;
        private StringLife life;

        private float density = 2f;
        private int w, h;
        private float xOffset = 0.5f;

        private boolean visible = true;      /* 콜백이 오지 않아도 그립니다 — 이 값은 '속도'만 정합니다 */
        private boolean destroyed;
        private boolean surfaceReady;

        private long lastTickAt;
        private long lastCfgCheckAt;
        private long lastNoteAt;
        private long lastAutoAt;
        private long badgeUntil;
        private boolean wasBroken;

        private int posts;
        private int lockFails;

        /* vc216 — 탭 문지기 · 하드웨어/소프트웨어 캔버스 전환 */
        private final TapGate tapGate = new TapGate();
        private float touchSlop = 16f;
        private boolean hwFailed;         /* 하드웨어 캔버스 실패 → 이 엔진은 바로 소프트웨어로 */
        private boolean lastFrameHw;      /* 마지막 프레임이 하드웨어 캔버스였나 (페이싱에 사용) */
        private int hwFrames;

        /* 통합 빌드 — 잔렉·할당 제거 */
        private String lastCfgRaw;
        private String lastLifeRaw;
        private long lastDrawNs;
        private boolean receiverRegistered;
        private BroadcastReceiver screenOnReceiver;
        private final Typeface badgeBold = Typeface.create(Typeface.DEFAULT, Typeface.BOLD);
        private final Typeface badgeRegular = Typeface.DEFAULT;
        private final Paint badgePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Rect badgeRect = new Rect();

        private final Runnable loop = new Runnable() {
            @Override public void run() { tick(); }
        };

        RacketEngine() {
            try {
                density = getResources().getDisplayMetrics().density;
                if (!(density > 0f)) density = 2f;
            } catch (Throwable ignored) { }
            try {
                touchSlop = ViewConfiguration.get(ctx).getScaledTouchSlop();
            } catch (Throwable ignored) { }
            if (!(touchSlop > 0f)) touchSlop = 16f * density;
            reload();
            scene = new RacketScene(cfg);
            scene.setDensity(density);
            WpLog.step("engine", "엔진 준비 완료 (density=" + density + ") " + BUILD);
        }

        /* 설정 다시 읽기 — 원본 문자열(JSON)을 그대로 비교해 바뀔 때만 파싱합니다 */
        private void reload() {
            try {
                lastCfgRaw = Store.cfgJson(ctx);
                cfg = WallpaperConfig.parse(lastCfgRaw);
                String rawLife = Store.lifeJson(ctx);
                StringLife l = StringLife.parse(rawLife);
                if (l.setAt <= 0L) {
                    l = Store.life(ctx, System.currentTimeMillis());
                    rawLife = Store.lifeJson(ctx);
                }
                life = l;
                lastLifeRaw = rawLife;
            } catch (Throwable t) {
                WpLog.e("engine", "설정 읽기 실패 — 기본 라켓으로 계속", t);
                cfg = WallpaperConfig.defaults();
                life = new StringLife();
                lastCfgRaw = null;
                lastLifeRaw = null;
            }
        }

        /* 2초마다 불러도 — 문자열이 그대로면 파싱 · setConfig · 재그리기를 건너뜁니다 */
        private void syncStore(long wall) {
            try {
                String rawCfg = Store.cfgJson(ctx);
                if (lastCfgRaw == null || !rawCfg.equals(lastCfgRaw)) {
                    lastCfgRaw = rawCfg;
                    WallpaperConfig fresh = WallpaperConfig.parse(rawCfg);
                    if (scene == null) {
                        cfg = fresh;
                        scene = new RacketScene(cfg);
                        scene.setDensity(density);
                    } else {
                        cfg = fresh;
                        scene.setConfig(fresh);
                    }
                }
                String rawLife = Store.lifeJson(ctx);
                if (lastLifeRaw == null || !rawLife.equals(lastLifeRaw)) {
                    lastLifeRaw = rawLife;
                    StringLife freshLife = StringLife.parse(rawLife);
                    if (freshLife.setAt <= 0L) {
                        freshLife = new StringLife(wall, StringLife.DEFAULT_LIFE_MS);
                        Store.saveLife(ctx, freshLife);
                        lastLifeRaw = Store.lifeJson(ctx);
                    }
                    boolean changed = life == null || freshLife.setAt != life.setAt
                            || freshLife.lifeMs != life.lifeMs;
                    life = freshLife;
                    if (scene != null && changed) {
                        if (freshLife.broken(wall)) {
                            /* 「지금 끊어진 모습 보기」 · 수명 만료 — 바탕화면에서도 즉시 임팩트 */
                            scene.triggerStringBreak();
                            WpLog.step("engine", "거트 수명 변경 → 끊김 임팩트 재생");
                        } else {
                            /* 새 거트로 교체 — 진행 중이던 임팩트 정지 */
                            scene.cancelStringBreak();
                        }
                    }
                }
            } catch (Throwable t) {
                WpLog.e("engine", "설정 다시 읽기 실패", t);
            }
        }

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            try {
                /* 잠금화면·런처에 따라 누락되면 터치가 전혀 오지 않으므로 명시적으로 켭니다 */
                setTouchEventsEnabled(true);
                WpLog.step("engine", "onCreate — 루프 시작 · 터치 허용 · " + BUILD);
            } catch (Throwable ignored) { }
            registerScreenOn();
            /* ① 표면 콜백을 기다리지 않고 바로 시작합니다. */
            kick(0L);
        }

        @Override
        public void onDestroy() {
            destroyed = true;
            try {
                unregisterScreenOn();
                handler.removeCallbacksAndMessages(null);
                if (scene != null) scene.release();
                WpLog.step("engine", "onDestroy (게시 " + posts + "장 · 잠금실패 " + lockFails + "회)");
            } catch (Throwable ignored) { }
            super.onDestroy();
        }

        /* 화면이 켜질 때(잠금화면이 보일 때) · 잠금 해제될 때 자동으로 한 번 동작 */
        private void registerScreenOn() {
            if (receiverRegistered) return;
            try {
                screenOnReceiver = new BroadcastReceiver() {
                    @Override public void onReceive(Context context, Intent intent) {
                        try {
                            String a = intent == null ? null : intent.getAction();
                            WpLog.step("engine", "화면 켜짐/잠금 해제 신호 — " + a);
                            onWakeSignal();
                        } catch (Throwable t) {
                            WpLog.e("engine", "화면 신호 처리 실패", t);
                        }
                    }
                };
                IntentFilter f = new IntentFilter();
                f.addAction(Intent.ACTION_SCREEN_ON);
                f.addAction(Intent.ACTION_USER_PRESENT);
                if (Build.VERSION.SDK_INT >= 33) {
                    ctx.registerReceiver(screenOnReceiver, f, Context.RECEIVER_NOT_EXPORTED);
                } else {
                    ctx.registerReceiver(screenOnReceiver, f);
                }
                receiverRegistered = true;
            } catch (Throwable t) {
                WpLog.e("engine", "화면 켜짐 수신자 등록 실패", t);
            }
        }

        private void unregisterScreenOn() {
            if (!receiverRegistered || screenOnReceiver == null) return;
            try {
                ctx.unregisterReceiver(screenOnReceiver);
            } catch (Throwable ignored) { }
            receiverRegistered = false;
            screenOnReceiver = null;
        }

        /* 화면 켜짐 신호 — 자동 재생이 켜져 있을 때만 · 배터리 보호를 위해 직전 실행 후 2초 쿨타임 */
        private void onWakeSignal() {
            if (destroyed) return;
            if (!Store.auto(ctx)) return;      /* vc216: 기본은 '톡 눌렀을 때만' */
            long now = SystemClock.uptimeMillis();
            if (now - lastAutoAt < 2000L) return;
            lastAutoAt = now;
            play();
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            super.onVisibilityChanged(visible);
            this.visible = visible;
            if (visible) {
                WpLog.step("engine", "보임 (게시 " + posts + "장)");
                /* 다시 보이는데 오래 가만히 있었으면 한 번 자연스럽게 동작 — 자동 재생이 켜져 있을 때만 */
                long now = SystemClock.uptimeMillis();
                if (Store.auto(ctx) && now - lastAutoAt > 2000L) {
                    lastAutoAt = now;
                    play();
                }
                kick(0L);
            }
        }

        @Override
        public void onSurfaceCreated(SurfaceHolder holder) {
            super.onSurfaceCreated(holder);
            surfaceReady = true;
            WpLog.step("engine", "표면 만들어짐");
            kick(30L);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            if (width > 0 && height > 0) {
                w = width;
                h = height;
            }
            surfaceReady = true;
            WpLog.step("engine", "표면 크기 " + width + "x" + height);
            kick(0L);
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            surfaceReady = false;
            try {
                WpLog.step("engine", "표면 사라짐");
            } catch (Throwable ignored) { }
            super.onSurfaceDestroyed(holder);
        }

        @Override
        public void onSurfaceRedrawNeeded(SurfaceHolder holder) {
            try {
                drawFrame(0.016f, System.currentTimeMillis());
            } catch (Throwable t) {
                WpLog.e("engine", "onSurfaceRedrawNeeded 실패", t);
            }
        }

        @Override
        public void onOffsetsChanged(float xOffset, float yOffset, float xOffsetStep,
                                     float yOffsetStep, int xPixelOffset, int yPixelOffset) {
            super.onOffsetsChanged(xOffset, yOffset, xOffsetStep, yOffsetStep, xPixelOffset, yPixelOffset);
            this.xOffset = xOffset;
            try {
                /* 스와이프 감지 — xOffset 이 실제로 변했으면 최근 스와이프 시각을 기록합니다.
                 * (배경 비트맵은 여기서 절대 다시 굽지 않습니다 — RacketScene 이 xOffset 을 패럴랙스에만 씁니다) */
                tapGate.onOffsetsChanged(xOffset, SystemClock.uptimeMillis());
            } catch (Throwable ignored) { }
        }

        @Override
        public void onTouchEvent(MotionEvent event) {
            try {
                int action = event.getActionMasked();
                long now = SystemClock.uptimeMillis();
                if (action == MotionEvent.ACTION_DOWN) {
                    tapGate.onDown(event.getX(), event.getY(), now);
                } else if (action == MotionEvent.ACTION_MOVE) {
                    int n = event.getPointerCount();
                    for (int i = 0; i < n; i++) {
                        tapGate.onMove(event.getX(i), event.getY(i), touchSlop);
                    }
                } else if (action == MotionEvent.ACTION_POINTER_DOWN) {
                    tapGate.onPointerDown();           /* 멀티터치 · 핀치 → 탭 아님 */
                } else if (action == MotionEvent.ACTION_CANCEL) {
                    tapGate.onCancel();                /* 시스템이 터치를 가져감 → 탭 아님 */
                } else if (action == MotionEvent.ACTION_UP) {
                    /* 정확히 짧게 톡 누른 탭일 때만 1회 동작 (스와이프 · 길게 누르기 · 멀티터치 제외) */
                    if (tapGate.onUp(event.getX(), event.getY(), now, touchSlop)) play();
                }
            } catch (Throwable t) {
                WpLog.e("engine", "터치 처리 실패", t);
            }
            super.onTouchEvent(event);
        }

        @Override
        public Bundle onCommand(String action, int x, int y, int z,
                                Bundle extras, boolean resultRequested) {
            /* 일부 런처·잠금화면은 터치 대신 이 명령을 보냅니다.
             * vc216: 스와이프와 겹칠 수 있는 longPress·secondary·lockscreen 계열은 제외하고,
             *        명확한 tap 명령만 · 최근 스와이프 250ms 가드 · 터치와 겹칠 때 두 번 동작 방지. */
            try {
                if (tapGate.acceptsCommand(action, SystemClock.uptimeMillis())) {
                    WpLog.step("engine", "onCommand " + action + " → 동작");
                    play();
                }
            } catch (Throwable t) {
                WpLog.e("engine", "onCommand 처리 실패", t);
            }
            return super.onCommand(action, x, y, z, extras, resultRequested);
        }

        /* ---------- 루프 ---------- */

        private void kick(long delayMs) {
            try {
                handler.removeCallbacks(loop);
                handler.postDelayed(loop, delayMs);
            } catch (Throwable ignored) { }
        }

        private void tick() {
            if (destroyed) return;
            long now = SystemClock.uptimeMillis();
            /* dt 급등 방지 — 0.05초 상한으로 스윙·셔틀콕·임팩트가 끊겨 보이지 않게 */
            float dt = lastTickAt == 0L ? 0.016f : Math.min(0.05f, (now - lastTickAt) / 1000f);
            lastTickAt = now;
            lastDrawNs = 0L;
            try {
                long wall = System.currentTimeMillis();
                if (wall - lastCfgCheckAt > 2000L) {
                    lastCfgCheckAt = wall;
                    syncStore(wall);     /* 원본 문자열이 그대로면 파싱하지 않습니다 */
                }
                if (scene == null) {
                    cfg = WallpaperConfig.parse(Store.cfgJson(ctx));
                    scene = new RacketScene(cfg);
                }
                if (scene != null) {
                    scene.setDensity(density);
                    scene.advance(dt);
                }
                autoShow(now);
                long drawStart = System.nanoTime();
                drawFrame(dt, System.currentTimeMillis());
                lastDrawNs = System.nanoTime() - drawStart;
            } catch (Throwable t) {
                WpLog.e("engine", "tick 실패", t);
                safeFrame(t);
            } finally {
                /* 어떤 일이 있어도 다음 프레임을 예약합니다 — 이것이 v2 의 핵심입니다.
                 * vc216 페이싱: 하드웨어 캔버스면 동작 중 16ms(60fps) · 가만히 44ms(≈23fps),
                 *               소프트웨어(호환)면 동작 중 33ms(30fps) · 가만히 72ms(≈14fps), 안 보이면 250ms(4fps).
                 * 그리는 데 걸린 시간을 빼서 흔들림 없이 예약합니다. */
                if (!destroyed) {
                    long gap;
                    if (!visible) {
                        gap = 250L;
                    } else {
                        boolean hot = scene != null && (scene.breakImpactActive()
                                || (scene.motion() != null && scene.motion().active()));
                        boolean hwNow = lastFrameHw && !hwFailed;
                        long target = hot ? (hwNow ? 16L : 33L) : (hwNow ? 44L : 72L);
                        long spent = lastDrawNs > 0L ? Math.max(0L, lastDrawNs / 1000000L) : 0L;
                        gap = Math.max(4L, target - spent);
                    }
                    kick(gap);
                }
            }
        }

        private void play() {
            try {
                if (scene == null) return;
                String tap = Store.tap(ctx);
                String kind = tap;
                if (WallpaperConfig.TAP_BOTH.equals(tap)) {
                    kind = (scene.motion().taps() % 2 == 0) ? WallpaperConfig.TAP_SMASH : WallpaperConfig.TAP_SPIN;
                }
                boolean smash = !WallpaperConfig.TAP_SPIN.equals(kind);
                scene.motion().setViewport(Math.max(1, w), Math.max(1, h), density);
                scene.motion().start(smash ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN,
                        cfg, w * 0.5f, h * 0.42f);
                lastAutoAt = SystemClock.uptimeMillis();
                if (life != null && life.broken(System.currentTimeMillis())) {
                    badgeUntil = System.currentTimeMillis() + 4200L;
                    WpLog.step("engine", "끊어진 거트를 터치 — 교체 안내 표시");
                }
                kick(0L);
            } catch (Throwable t) {
                WpLog.e("engine", "동작 실패", t);
            }
        }

        private void autoShow(long now) {
            try {
                if (scene == null || !Store.auto(ctx)) return;
                if (scene.motion().active()) return;
                if (now - lastAutoAt < 18000L) return;
                lastAutoAt = now;
                int kind = (scene.motion().taps() % 2 == 0) ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;
                scene.motion().setViewport(Math.max(1, w), Math.max(1, h), density);
                scene.motion().start(kind, cfg, w * 0.5f, h * 0.42f);
            } catch (Throwable t) {
                WpLog.e("engine", "자동 동작 실패", t);
            }
        }

        /* ---------- 한 장 그리기 ---------- */

        /** 하드웨어 캔버스를 써도 되나 — API 26+, 호환 모드 아님, 이 엔진에서 실패한 적 없음 */
        private boolean useHardwareCanvas() {
            if (hwFailed || Build.VERSION.SDK_INT < 26) return false;
            try {
                return Store.hwCanvas(ctx);
            } catch (Throwable t) {
                return true;
            }
        }

        private void drawFrame(float dt, long wall) {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null) return;
            Canvas c = null;
            boolean hw = false;
            boolean hwTried = false;
            Throwable hwErr = null;
            if (useHardwareCanvas()) {
                hwTried = true;
                try {
                    c = holder.lockHardwareCanvas();
                    hw = c != null;
                } catch (Throwable t) {
                    c = null;
                    hw = false;
                    hwErr = t;
                }
            }
            if (c == null) {
                try {
                    c = holder.lockCanvas();
                } catch (Throwable t) {
                    lockFails++;
                    if (System.currentTimeMillis() - lastNoteAt > 3000L) {
                        lastNoteAt = System.currentTimeMillis();
                        WpLog.e("engine", "lockCanvas 실패(" + lockFails + "회)", t);
                    }
                    return;
                }
                if (c == null) {
                    lockFails++;
                    return;
                }
                hw = false;
                /* 소프트웨어 잠금은 됐는데 하드웨어가 실패했다면(표면은 준비됨) 이 엔진은
                 * 호환(소프트웨어) 모드로 자동 전환합니다. 표면이 아직 없어 둘 다 실패한 경우는
                 * 실패로 단정하지 않고 다음 프레임에 다시 시도합니다. */
                if (hwTried && !hwFailed) {
                    hwFailed = true;
                    if (hwErr != null) {
                        WpLog.e("engine", "lockHardwareCanvas 실패 — 호환(소프트웨어) 캔버스로 자동 전환", hwErr);
                    } else {
                        WpLog.step("engine", "lockHardwareCanvas null — 호환(소프트웨어) 캔버스로 자동 전환");
                    }
                }
            }
            lastFrameHw = hw;
            if (hw) {
                if (hwFrames == 0) WpLog.step("engine", "하드웨어 캔버스로 그리기 시작 (" + BUILD + ")");
                hwFrames++;
            }
            boolean ok = false;
            try {
                int cw = c.getWidth();
                int ch = c.getHeight();
                if (cw > 0 && ch > 0) {
                    if (w <= 0 || h <= 0) {
                        w = cw;
                        h = ch;
                    }
                }
                if (w <= 0 || h <= 0) {
                    try {
                        Rect f = holder.getSurfaceFrame();
                        if (f != null && f.width() > 0 && f.height() > 0) {
                            w = f.width();
                            h = f.height();
                        }
                    } catch (Throwable ignored) { }
                }
                if (w <= 0 || h <= 0) {
                    /* 크기를 못 얻어도 검게 두지 않습니다 — 캔버스가 알려 준 크기로 그립니다 */
                    w = cw > 0 ? cw : 1080;
                    h = ch > 0 ? ch : 1920;
                }
                if (scene == null) scene = new RacketScene(cfg);
                scene.draw(c, w, h, xOffset, life, wall, dt);
                drawBadge(c, wall);
                ok = true;
                posts++;
                if (posts == 1) WpLog.step("engine", "첫 프레임 게시 " + w + "x" + h);
            } catch (Throwable t) {
                if (hw) {
                    hwFailed = true;      /* 하드웨어 캔버스에서 그리다 실패 → 다음 프레임부터 호환 모드 */
                    WpLog.e("engine", "하드웨어 캔버스 그리기 실패 — 호환(소프트웨어) 모드로 자동 전환", t);
                }
                WpLog.e("engine", "그리기 실패 — 단순 화면으로 대체", t);
                safeFrameOn(c, t);
            } finally {
                try {
                    holder.unlockCanvasAndPost(c);
                    if (!ok && posts == 0) posts++;
                } catch (Throwable t) {
                    WpLog.e("engine", "게시 실패", t);
                }
            }
        }

        /* 끊어진 거트 안내 배지 — 처음 끊어진 순간과, 끊어진 상태에서 터치했을 때
         *  통합 빌드: Paint · Rect · Typeface 를 매 프레임 new 하지 않고 멤버 필드를 재사용합니다. */
        private void drawBadge(Canvas c, long wall) {
            try {
                if (life == null) return;
                boolean broken = life.broken(wall);
                if (broken && !wasBroken) {
                    wasBroken = true;
                    badgeUntil = wall + 8000L;      /* 끊어진 직후 8초는 크게 알립니다 */
                    WpLog.step("engine", "거트가 끊어졌습니다 — 교체 안내");
                } else if (!broken) {
                    wasBroken = false;
                }
                if (!broken || wall > badgeUntil) return;

                float d = density;
                Paint p = badgePaint;
                p.setStyle(Paint.Style.FILL);
                p.setTextAlign(Paint.Align.CENTER);
                p.setTypeface(badgeBold);
                p.setTextSize(14f * d);
                float tw = p.measureText(BADGE_SUB);
                float hw = p.measureText(BADGE_HEAD);
                float pad = 14f * d;
                float bw = Math.min(w - 24f * d, Math.max(tw, hw) + pad * 2f);
                float bh = 54f * d;
                float cx = w * 0.5f;
                float cy = h * 0.82f;
                Rect box = badgeRect;
                box.set((int) (cx - bw / 2f), (int) (cy - bh / 2f),
                        (int) (cx + bw / 2f), (int) (cy + bh / 2f));
                p.setColor(0xE6151A1F);
                c.drawRoundRect(box.left, box.top, box.right, box.bottom, bh / 2f, bh / 2f, p);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(1.5f * d);
                p.setColor(0x99FF7A5E);
                c.drawRoundRect(box.left, box.top, box.right, box.bottom, bh / 2f, bh / 2f, p);
                p.setStyle(Paint.Style.FILL);

                /* 빨간 점 — 깜빡입니다 */
                float dotA = 0.45f + 0.55f * (float) Math.abs(Math.sin(SystemClock.uptimeMillis() / 420.0));
                p.setColor(WallpaperArt.withAlpha(0xFFFF6A4D, (int) (255 * dotA)));
                c.drawCircle(box.left + 16f * d, cy, 4.2f * d, p);

                p.setColor(0xFFF2F6F8);
                p.setTypeface(badgeBold);
                c.drawText(BADGE_HEAD, cx + 6f * d, cy - 3f * d, p);
                p.setTypeface(badgeRegular);
                p.setTextSize(10.5f * d);
                p.setColor(0xB8CCD8DE);
                c.drawText(BADGE_SUB, cx + 6f * d, cy + 13f * d, p);
            } catch (Throwable ignored) {
                /* 배지는 장식입니다 — 실패해도 화면은 그대로 */
            }
        }

        private void safeFrame(Throwable t) {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null) return;
            Canvas c = null;
            try {
                c = holder.lockCanvas();
            } catch (Throwable ignored) {
                return;
            }
            if (c == null) return;
            try {
                safeFrameOn(c, t);
            } finally {
                try {
                    holder.unlockCanvasAndPost(c);
                } catch (Throwable ignored) { }
            }
        }
    }

    /* ============================================================
     * 어떤 예외에도 '검정' 대신 남기는 화면 — 단순 도형·글씨만
     * ============================================================ */
    static void safeFrameOn(Canvas c, Throwable t) {
        if (c == null) return;
        try {
            int w = c.getWidth() > 0 ? c.getWidth() : 1080;
            int h = c.getHeight() > 0 ? c.getHeight() : 1920;
            c.drawColor(0xFF0A0E12);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setColor(0xFF1C7A5E);
            c.drawRect(0f, 0f, w, h * 0.06f, p);
            p.setColor(0xFFFFE08A);
            p.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            p.setTextSize(Math.max(20f, w * 0.042f));
            c.drawText("셔틀릭스 배경화면 " + BUILD, 24f, h * 0.16f, p);
            p.setColor(0xFFEFF5F8);
            p.setTypeface(Typeface.DEFAULT);
            p.setTextSize(Math.max(14f, w * 0.030f));
            c.drawText("그리는 중 문제가 있었어요 — 이 화면을 캡처해 보내 주세요", 24f, h * 0.22f, p);
            if (t != null) {
                p.setColor(0xFFFFB0A0);
                p.setTextSize(Math.max(12f, w * 0.026f));
                String msg = t.getClass().getSimpleName() + (t.getMessage() == null ? "" : ": " + t.getMessage());
                if (msg.length() > 110) msg = msg.substring(0, 110);
                c.drawText(msg, 24f, h * 0.27f, p);
                StackTraceElement[] st = t.getStackTrace();
                for (int i = 0; i < st.length && i < 4; i++) {
                    c.drawText(st[i].toString(), 24f, h * 0.27f + (i + 1) * Math.max(15f, w * 0.028f), p);
                }
            }
            p.setColor(0xFF9FB3BD);
            c.drawText("설정 화면에서 '기록 복사'를 누르면 같은 내용을 보낼 수 있어요",
                    24f, h * 0.9f, p);
            WpLog.e("safe", "단순 화면으로 대체", t);
        } catch (Throwable ignored) {
            try {
                c.drawColor(0xFF101418);
            } catch (Throwable ignored2) { }
        }
    }

    /* ============================================================
     * 엔진 생성 자체가 실패한 경우 — 그래도 원인을 화면에
     * ============================================================ */
    private final class DiagEngine extends Engine {
        private final Throwable error;
        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Runnable loop = new Runnable() {
            @Override public void run() {
                SurfaceHolder holder = getSurfaceHolder();
                if (holder == null) return;
                Canvas c = null;
                try {
                    c = holder.lockCanvas();
                } catch (Throwable ignored) {
                    return;
                }
                if (c == null) return;
                try {
                    safeFrameOn(c, error);
                } finally {
                    try {
                        holder.unlockCanvasAndPost(c);
                    } catch (Throwable ignored) { }
                }
                handler.postDelayed(this, 1000L);
            }
        };

        DiagEngine(Throwable t) {
            this.error = t;
        }

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            handler.post(loop);
        }

        @Override
        public void onDestroy() {
            handler.removeCallbacks(loop);
            super.onDestroy();
        }
    }
}
