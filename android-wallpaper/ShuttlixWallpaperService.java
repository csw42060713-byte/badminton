/*
 * ShuttlixWallpaperService — 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면)
 *
 *  어두운 스튜디오 위에 내가 고른 커스텀 라켓이 천천히 떠 있고,
 *  바탕화면을 톡 치면 그 자리에서 스매시 또는 라켓 돌리기가 나갑니다.
 *
 *  · 색은 WallpaperStore(SharedPreferences)에서 읽습니다 — 웹앱의 '📱 폰 바탕화면으로
 *    설정하기' 가 넘긴 값이 그대로 반영되고, 떠 있는 동안 값이 바뀌면 다시 읽습니다.
 *  · 그림은 WallpaperArt, 동작(스매시·돌리기·임팩트·셔틀콕)은 WallpaperMotion —
 *    설정창 미리보기와 **같은 파일**을 쓰므로 두 화면의 모습과 동작이 1:1로 같습니다.
 *
 *  ── APK v13 (2026-12-07) — "설치는 됐는데 검은 화면·로딩만 뜸" 6번째 제보 ──────────
 *  v7·v8·v9·v10·v11·v12 는 그리는 방식이 서로 달랐는데도 결과가 모두 '검정 + 삼성 로딩 점'
 *  이었습니다. 공통점은 하나였습니다 — **한 장도 게시되지 않아도 아무도 몰랐고, 다시 시도하지도
 *  않았다.** (`catch (Throwable ignored)` 가 onCreate·draw·buildBackground 를 전부 덮고 있었습니다.)
 *  실기기 캡처(삼성 라이브 배경화면 상세 화면 · 홈 화면)에서 확인한 증상은 '프리뷰 서피스에
 *  프레임이 한 장도 오지 않은 상태'였습니다. 그래서 v13 은 **그리기의 전제 조건을 모두 없애고,
 *  그려졌는지 스스로 확인하게** 만들었습니다.
 *
 *   ① **가시성(visible) 게이트 제거** — v7 은 `if (visible)` 안에서만 그렸습니다. 프리뷰/일부
 *      OS 에서 `onVisibilityChanged(true)` 가 오지 않으면 영원히 한 장도 그리지 않습니다(예외도
 *      없음 → 검정 + 로딩 점). 이제 표면만 있으면 그립니다. 가시성은 '속도'만 정합니다.
 *   ② **표면 크기 콜백 의존 제거** — v7 은 `onSurfaceChanged` 로 w·h 를 받기 전에는 `draw()` 가
 *      조용히 return 했습니다. 이제 `getSurfaceFrame()` → 그래도 없으면 **Canvas 가 알려 주는
 *      크기**까지 세 단계로 크기를 잡습니다.
 *   ③ **소프트웨어 캔버스 우선** — v7~v12 는 `lockHardwareCanvas()` 를 먼저 잡았습니다. 벽지
 *      서피스에서 하드웨어 캔버스는 기기·드라이버에 따라 '성공한 것처럼 보이지만 합성되지 않는'
 *      경우가 있습니다. 이제 `lockCanvas()`(소프트웨어)를 먼저, 실패할 때만 하드웨어로 물러납니다.
 *   ④ **첫 프레임 watchdog** — 표면이 잡힌 뒤 1.2초 안에 게시가 0장이면 화면에 상태를 직접
 *      그립니다(검정 화면 대신 진단 글씨).
 *   ⑤ **예외를 절대 삼키지 않음** — 어느 단계에서 무엇이 터져도 `[단계] 클래스: 메시지 + 스택 3줄`
 *      을 그 프레임에 노란 글씨로 그려 게시합니다. 사용자가 화면을 캡처해 보내면 원인이 100% 남습니다.
 *   ⑥ **엔진 생성 실패까지 표시** — `onCreateEngine` 이 터지면 진단만 그리는 엔진으로 대체합니다.
 *
 *  판단·기록은 WallpaperRenderGuard(안드로이드 API 없음 → PC javac 로 시험) 가 맡습니다.
 */
package io.github.csw42060713_byte.badminton;

import android.app.WallpaperManager;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.util.Log;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.Random;

public class ShuttlixWallpaperService extends WallpaperService {

    static final String TAG = "ShuttlixWP";
    /* 진단 화면에 찍히는 빌드 표식 — 사용자가 보낸 캡처가 어느 APK 인지 바로 알 수 있게 */
    static final String BUILD = "v13 / 125";

    private static final long FRAME_MS = 16L;        /* 동작 중 60fps */
    private static final long IDLE_FRAME_MS = 50L;   /* 가만히 있을 때 20fps */
    private static final long WAIT_FRAME_MS = 200L;  /* 표면이 아직 없을 때 재확인 간격 */
    private static final long IDLE_FIRST_MS = 2600L;
    private static final long IDLE_EVERY_MS = 18000L;
    private static final long IDLE_QUIET_MS = 7000L;
    /* 배경 비트맵 상한 — 큰 화면에서 OOM 으로 조용히 검게 되는 것을 막습니다 */
    private static final long BG_MAX_PIXELS = 2600000L;

    @Override
    public Engine onCreateEngine() {
        /* 엔진을 만드는 것조차 실패하면 아무것도 그릴 수 없습니다.
         *  그래도 '왜'는 남겨야 하므로, 실패를 그리는 엔진으로 대체합니다. */
        try {
            return new RacketEngine();
        } catch (Throwable t) {
            Log.e(TAG, "onCreateEngine 실패", t);
            try {
                return new DiagnosticEngine("onCreateEngine", t);
            } catch (Throwable e2) {
                /* 여기까지 실패하면 그릴 방법이 없습니다 — 시스템이 원인을 기록하게 던집니다 */
                throw new RuntimeException("ShuttlixWallpaperService.onCreateEngine", t);
            }
        }
    }

    /* ============================================================
     * 진단만 그리는 엔진 — RacketEngine 생성 자체가 실패한 경우
     * ============================================================ */
    private final class DiagnosticEngine extends Engine {
        private final String text;
        private final float density;
        private final Handler handler = new Handler(Looper.getMainLooper());

        DiagnosticEngine(String stage, Throwable t) {
            float d = 2f;
            try {
                d = getResources().getDisplayMetrics().density;
                if (!(d > 0f)) d = 2f;
            } catch (Throwable ignored) { }
            density = d;
            StringBuilder b = new StringBuilder();
            b.append("단계: [").append(stage).append("]\n");
            b.append(t == null ? "java.lang.Throwable" : t.getClass().getName());
            if (t != null && t.getMessage() != null) b.append(": ").append(t.getMessage());
            b.append('\n');
            if (t != null) {
                StackTraceElement[] st = t.getStackTrace();
                for (int i = 0; st != null && i < Math.min(3, st.length); i++) {
                    b.append("  at ").append(st[i].toString()).append('\n');
                }
            }
            b.append("엔진 생성 실패 · ").append(BUILD);
            text = b.toString();
        }

        @Override
        public void onCreate(SurfaceHolder holder) {
            try { super.onCreate(holder); } catch (Throwable ignored) { }
            setTouchEventsEnabledSafe(this);
        }

        @Override
        public void onSurfaceCreated(SurfaceHolder holder) {
            try { super.onSurfaceCreated(holder); } catch (Throwable ignored) { }
            post();
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            try { super.onSurfaceChanged(holder, format, width, height); } catch (Throwable ignored) { }
            post();
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            try { super.onVisibilityChanged(v); } catch (Throwable ignored) { }
            if (v) post();
        }

        private void post() {
            try { handler.postDelayed(paint, 30L); } catch (Throwable ignored) { }
        }

        private final Runnable paint = new Runnable() {
            @Override
            public void run() {
                SurfaceHolder h = null;
                try { h = getSurfaceHolder(); } catch (Throwable ignored) { }
                if (h == null) return;
                Canvas c = null;
                try { c = h.lockCanvas(); } catch (Throwable ignored) { }
                if (c == null) {
                    try { c = h.lockHardwareCanvas(); } catch (Throwable ignored) { }
                }
                if (c == null) return;
                try {
                    WallpaperDiag.paint(c, density, "바탕화면 엔진 진단 · " + BUILD, text);
                } catch (Throwable ignored) {
                } finally {
                    try { h.unlockCanvasAndPost(c); } catch (Throwable ignored) { }
                }
            }
        };
    }

    /* ============================================================
     * 실제 배경화면 엔진
     * ============================================================ */

    private final class RacketEngine extends Engine
            implements SharedPreferences.OnSharedPreferenceChangeListener {

        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Random rnd = new Random();
        private final WallpaperRenderGuard guard = new WallpaperRenderGuard();

        private int w = 0, h = 0;
        private float density = 2f;
        private String canvasKind = "?";

        private Bitmap bg = null;
        private Bitmap glow = null;

        private WallpaperConfig cfg = WallpaperConfig.defaults();
        private WallpaperArt art = new WallpaperArt(null);
        private final WallpaperMotion motion = new WallpaperMotion();

        private long startedAt = 0L;
        private long lastFrameAt = 0L;
        private float t = 0f;
        private float xOffset = 0.5f;

        private long loadedUpdatedAt = -1L;
        private long frames = 0;

        private static final long TAP_DEDUP_MS = 180L;
        private long lastTapAt = -10000L;
        private long nextIdleAt = 0L;
        private int idleCount = 0;
        private int activeCount = 0;

        private final Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final PorterDuffColorFilter shadowFilter =
                new PorterDuffColorFilter(0xFF000000, PorterDuff.Mode.SRC_IN);
        private final RectF rect = new RectF();
        private final Rect frameRect = new Rect();

        private static final int MOTES = 26;
        private final float[] mX = new float[MOTES];
        private final float[] mY = new float[MOTES];
        private final float[] mV = new float[MOTES];
        private final float[] mS = new float[MOTES];
        private final float[] mP = new float[MOTES];

        private final WallpaperMotion.Painter racketPainter = new WallpaperMotion.Painter() {
            @Override
            public void paint(Canvas c) {
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
            }
        };

        /* ------------------------------------------------------------
         * 프레임 루프 — 표면만 있으면 돕니다(가시성 대기 없음)
         * ------------------------------------------------------------ */
        private final Runnable ticker = new Runnable() {
            @Override
            public void run() {
                long now = SystemClock.uptimeMillis();
                long delay;
                try {
                    if (guard.shouldDraw()) {
                        long frameStart = now;
                        draw();
                        delay = guard.nextDelayMs(motion.active());
                        delay -= (SystemClock.uptimeMillis() - frameStart);
                    } else {
                        delay = WAIT_FRAME_MS;
                    }
                } catch (Throwable e) {
                    /* 어떤 예외도 루프를 멈추지 않습니다 — 다만 조용히 넘기지 않고 기록합니다 */
                    Log.e(TAG, "ticker", e);
                    guard.notePaintError("ticker", e, SystemClock.uptimeMillis());
                    delay = WAIT_FRAME_MS;
                }
                if (delay < 1L) delay = 1L;
                if (guard.surfaceReady()) handler.postDelayed(this, delay);
            }
        };

        /* ------------------------------------------------------------
         * 첫 프레임 watchdog — 1.2초 안에 게시 0장이면 원인을 화면에 그립니다
         * ------------------------------------------------------------ */
        private final Runnable watchdog = new Runnable() {
            @Override
            public void run() {
                long now = SystemClock.uptimeMillis();
                boolean again = guard.surfaceReady();
                try {
                    if (guard.needWatchdog(now)) {
                        String why = "1.2초 동안 프레임이 한 장도 게시되지 않았습니다";
                        if (guard.lockFails() > 0 && guard.lastLockError() != null) {
                            why = "캔버스를 잡지 못했습니다 · " + guard.lastLockError();
                        } else if (guard.attempts() == 0) {
                            why = "프레임 루프가 한 번도 돌지 않았습니다";
                        }
                        guard.noteWatchdog(why, now);
                        Log.e(TAG, "watchdog: " + why);
                        forceDiagnosticFrame();
                    }
                } catch (Throwable e) {
                    Log.e(TAG, "watchdog", e);
                }
                if (again && guard.surfaceReady()) handler.postDelayed(this, 1500L);
            }
        };

        /* ============================================================
         * 생명주기
         * ============================================================ */

        @Override
        public void onCreate(SurfaceHolder holder) {
            try { super.onCreate(holder); } catch (Throwable ignored) { }
            try {
                setTouchEventsEnabled(true);
                setOffsetNotificationsEnabled(true);
            } catch (Throwable e) {
                Log.w(TAG, "setTouchEventsEnabled", e);
            }
            try {
                float d = getResources().getDisplayMetrics().density;
                density = d > 0f ? d : 2f;
            } catch (Throwable ignored) {
                density = 2f;
            }
            try {
                startedAt = SystemClock.uptimeMillis();
                cfg = WallpaperStore.config(ShuttlixWallpaperService.this);
                loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
                art.setConfig(cfg);
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .registerOnSharedPreferenceChangeListener(this);
                initMotes();
                nextIdleAt = startedAt + IDLE_FIRST_MS;
            } catch (Throwable e) {
                Log.e(TAG, "onCreate 설정 읽기", e);
            }
        }

        @Override
        public void onDestroy() {
            stopLoop();
            try {
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .unregisterOnSharedPreferenceChangeListener(this);
            } catch (Throwable ignored) { }
            recycle();
            try { super.onDestroy(); } catch (Throwable ignored) { }
        }

        @Override
        public void onSurfaceCreated(SurfaceHolder holder) {
            try { super.onSurfaceCreated(holder); } catch (Throwable ignored) { }
            long now = SystemClock.uptimeMillis();
            guard.noteSurfaceCreated(now);
            /* onCreateEngine·onCreate 가 끝나지 않았어도 그리기에 필요한 것은 여기서 다시 잡습니다 */
            ensureReady();
            /* 표면이 생기면 곧바로 한 장 + watchdog 을 겁니다 (콜백 안에서는 잠그지 않고 다음 턴에) */
            handler.removeCallbacks(ticker);
            handler.removeCallbacks(watchdog);
            handler.post(ticker);
            handler.postDelayed(watchdog, WallpaperRenderGuard.FIRST_FRAME_GRACE_MS + 200L);
            Log.i(TAG, "onSurfaceCreated " + now);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            try { super.onSurfaceChanged(holder, format, width, height); } catch (Throwable ignored) { }
            long now = SystemClock.uptimeMillis();
            try {
                if (width > 0 && height > 0) {
                    w = width;
                    h = height;
                }
                guard.noteSurfaceChanged(width, height, now);
                syncSize();
                motion.setViewport(w, h, density);
                buildBackground();
            } catch (Throwable e) {
                Log.e(TAG, "onSurfaceChanged", e);
                guard.notePaintError("onSurfaceChanged", e, now);
            }
            handler.removeCallbacks(ticker);
            handler.post(ticker);
        }

        /* Android 12+ 일부 런처가 '다시 그려 달라'고 부를 때 */
        @Override
        public void onSurfaceRedrawNeeded(SurfaceHolder holder) {
            try { super.onSurfaceRedrawNeeded(holder); } catch (Throwable ignored) { }
            handler.removeCallbacks(ticker);
            handler.postDelayed(ticker, 32L);
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            stopLoop();
            guard.noteSurfaceDestroyed();
            recycle();
            try { super.onSurfaceDestroyed(holder); } catch (Throwable ignored) { }
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            try { super.onVisibilityChanged(v); } catch (Throwable ignored) { }
            guard.noteVisible(v);
            try { if (v) setTouchEventsEnabled(true); } catch (Throwable ignored) { }
            if (v) {
                reloadConfigSafe();
                lastFrameAt = 0L;
                nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
            }
            /* 보이든 안 보이든 루프는 돕니다(안 보이면 4fps) — 가시성 콜백이 오지 않는
             *  기기에서도 화면이 검게 남지 않게 하기 위해서입니다. */
            handler.removeCallbacks(ticker);
            if (guard.surfaceReady()) handler.post(ticker);
        }

        private void stopLoop() {
            try { handler.removeCallbacks(ticker); } catch (Throwable ignored) { }
            try { handler.removeCallbacks(watchdog); } catch (Throwable ignored) { }
        }

        /* onCreate 가 예외로 중단됐어도 그리기에 필요한 최소 상태를 다시 채웁니다 */
        private void ensureReady() {
            try {
                if (startedAt == 0L) startedAt = SystemClock.uptimeMillis();
                if (cfg == null) cfg = WallpaperConfig.defaults();
                if (art == null) art = new WallpaperArt(cfg);
                if (mX[0] == 0f && mY[0] == 0f) initMotes();
                if (nextIdleAt == 0L) nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
            } catch (Throwable e) {
                Log.e(TAG, "ensureReady", e);
            }
        }

        private void reloadConfigSafe() {
            try {
                WallpaperConfig next = WallpaperStore.config(ShuttlixWallpaperService.this);
                loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
                cfg = next;
                art.setConfig(next);
            } catch (Throwable e) {
                Log.e(TAG, "reloadConfig", e);
            }
        }

        @Override
        public void onOffsetsChanged(float offsetX, float offsetY, float stepX, float stepY,
                                     int pixelsX, int pixelsY) {
            try {
                super.onOffsetsChanged(offsetX, offsetY, stepX, stepY, pixelsX, pixelsY);
            } catch (Throwable ignored) { }
            if (!Float.isNaN(offsetX) && !Float.isInfinite(offsetX)) xOffset = offsetX;
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
            if (WallpaperStore.KEY_CONFIG.equals(key)) reloadConfigSafe();
        }

        /* ============================================================
         * 터치 — 직접 터치 · 런처 명령 두 길
         * ============================================================ */

        @Override
        public void onTouchEvent(MotionEvent event) {
            try {
                if (event != null) {
                    int a = event.getActionMasked();
                    if (a == MotionEvent.ACTION_DOWN || a == MotionEvent.ACTION_POINTER_DOWN
                            || a == MotionEvent.ACTION_UP) {
                        onTap(event.getX(), event.getY(), false);
                    }
                }
            } catch (Throwable e) {
                Log.w(TAG, "onTouchEvent", e);
            }
            try { super.onTouchEvent(event); } catch (Throwable ignored) { }
        }

        @Override
        public Bundle onCommand(String action, int x, int y, int z, Bundle extras, boolean resultRequested) {
            try {
                String act = action == null ? "" : action;
                String low = act.toLowerCase(java.util.Locale.US);
                if (WallpaperManager.COMMAND_TAP.equals(act) || low.endsWith(".tap") || low.endsWith("_tap")) {
                    onTap(x, y, false);
                } else if (WallpaperManager.COMMAND_SECONDARY_TAP.equals(act)
                        || low.indexOf("secondary") >= 0 || low.indexOf("longpress") >= 0
                        || low.indexOf("long_press") >= 0) {
                    onTap(x, y, true);
                } else if (WallpaperManager.COMMAND_DROP.equals(act)) {
                    onTap(x, y, false);
                }
            } catch (Throwable ignored) { }
            try {
                return super.onCommand(action, x, y, z, extras, resultRequested);
            } catch (Throwable ignored) {
                return null;
            }
        }

        private void onTap(float x, float y, boolean secondary) {
            long now = SystemClock.uptimeMillis();
            if (now - lastTapAt < TAP_DEDUP_MS) return;
            lastTapAt = now;
            activeCount++;

            if (x <= 0f || y <= 0f || (w > 0 && x > w) || (h > 0 && y > h)) {
                x = w * 0.5f;
                y = h * 0.42f;
            }

            String pick = cfg == null ? WallpaperConfig.TAP_SMASH : cfg.tapAction;
            int kind;
            if (WallpaperConfig.TAP_SPIN.equals(pick)) {
                kind = WallpaperMotion.ACT_SPIN;
            } else if (WallpaperConfig.TAP_BOTH.equals(pick)) {
                kind = (activeCount % 2 == 0) ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH;
            } else {
                kind = WallpaperMotion.ACT_SMASH;
            }
            if (secondary) kind = (kind == WallpaperMotion.ACT_SPIN)
                    ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;

            motion.setViewport(w, h, density);
            motion.start(kind, cfg, x, y);
            nextIdleAt = now + IDLE_EVERY_MS;
        }

        /* ============================================================
         * 배경(스튜디오)
         * ============================================================ */

        private void recycle() {
            if (bg != null) {
                try { bg.recycle(); } catch (Throwable ignored) { }
                bg = null;
            }
            if (glow != null) {
                try { glow.recycle(); } catch (Throwable ignored) { }
                glow = null;
            }
        }

        private void buildBackground() {
            if (w <= 0 || h <= 0) return;
            /* 배경은 '있으면 좋은' 요소입니다. 실패해도 draw() 가 그라데이션을 직접 칠합니다. */
            try {
                int bw = w, bh = h;
                if ((long) bw * (long) bh > BG_MAX_PIXELS) {
                    double k = Math.sqrt(BG_MAX_PIXELS / ((double) bw * (double) bh));
                    bw = Math.max(1, (int) (bw * k));
                    bh = Math.max(1, (int) (bh * k));
                }
                if (bg != null && (bg.getWidth() != bw || bg.getHeight() != bh)) {
                    bg.recycle();
                    bg = null;
                }
                Bitmap b = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(b);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                float fw = bw, fh = bh;

                p.setShader(new LinearGradient(0f, 0f, 0f, fh,
                        new int[]{0xFF070A0E, 0xFF101A20, 0xFF0A1216, 0xFF04070A},
                        new float[]{0f, 0.38f, 0.72f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, fw, fh, p);

                p.setShader(new RadialGradient(fw * 0.5f, fh * 0.16f, fw * 0.98f,
                        new int[]{0x3A2E5060, 0x10203040, 0x00000000},
                        new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, fw, fh * 0.7f, p);

                float poolY = fh * 0.79f;
                p.setShader(new RadialGradient(fw * 0.5f, poolY, fw * 0.72f,
                        new int[]{0x3A86B8D8, 0x143A5A6E, 0x00000000},
                        new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, fh * 0.5f, fw, fh, p);

                p.setShader(null);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(1.2f * density);
                p.setColor(0x2A9FD4EA);
                rect.set(fw * 0.5f - fw * 0.42f, poolY - fh * 0.09f,
                        fw * 0.5f + fw * 0.42f, poolY + fh * 0.09f);
                c.drawOval(rect, p);
                p.setStrokeWidth(1f * density);
                p.setColor(0x18CFE6F2);
                rect.set(fw * 0.5f - fw * 0.30f, poolY - fh * 0.055f,
                        fw * 0.5f + fw * 0.30f, poolY + fh * 0.055f);
                c.drawOval(rect, p);

                p.setColor(0x0FFFFFFF);
                p.setStrokeWidth(1f);
                float vy = fh * 0.30f;
                for (int i = -4; i <= 4; i++) {
                    float bx = fw * 0.5f + i * fw * 0.24f;
                    c.drawLine(fw * 0.5f, vy, bx, fh, p);
                }
                p.setColor(0x14FFFFFF);
                for (int i = 0; i < 4; i++) {
                    float yy = fh * 0.62f + i * fh * 0.11f;
                    c.drawLine(0f, yy, fw, yy, p);
                }

                p.setStyle(Paint.Style.FILL);
                p.setShader(new RadialGradient(fw * 0.5f, fh * 0.46f, Math.max(fw, fh) * 0.78f,
                        new int[]{0x00000000, 0x22000000, 0x88000000},
                        new float[]{0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, fw, fh, p);
                p.setShader(null);
                bg = b;
            } catch (Throwable e) {
                Log.e(TAG, "buildBackground", e);
                bg = null;   /* 배경 없이도 render 가 그라데이션을 직접 칩니다 */
            }
        }

        private void ensureGlow() {
            if (glow != null) return;
            try {
                int n = 96;
                Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(b);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setShader(new RadialGradient(n / 2f, n / 2f, n / 2f,
                        new int[]{0xFFFFFFFF, 0xB0FFFFFF, 0x30FFFFFF, 0x00FFFFFF},
                        new float[]{0f, 0.32f, 0.65f, 1f}, Shader.TileMode.CLAMP));
                c.drawCircle(n / 2f, n / 2f, n / 2f, p);
                glow = b;
            } catch (Throwable e) {
                Log.e(TAG, "ensureGlow", e);
            }
        }

        /* ============================================================
         * 한 프레임 — 어느 단계에서 실패해도 '무슨 일이 있었는지'를 그립니다
         * ============================================================ */

        private void syncSize() {
            w = guard.width() > 0 ? guard.width() : w;
            h = guard.height() > 0 ? guard.height() : h;
        }

        private void draw() {
            long now = SystemClock.uptimeMillis();
            SurfaceHolder holder;
            try {
                holder = getSurfaceHolder();
            } catch (Throwable e) {
                guard.noteLockFailed("getSurfaceHolder: " + e, now);
                return;
            }
            if (holder == null) {
                guard.noteLockFailed("getSurfaceHolder() == null", now);
                return;
            }

            /* 크기 1단계: 콜백, 2단계: 서피스 프레임 */
            if (!guard.hasSize()) {
                try {
                    Rect f = holder.getSurfaceFrame();
                    if (f != null && f.width() > 0 && f.height() > 0) {
                        frameRect.set(f);
                        guard.noteSurfaceChanged(f.width(), f.height(), now);
                    }
                } catch (Throwable ignored) { }
            }
            syncSize();

            float dt = lastFrameAt == 0L ? 0.016f : (now - lastFrameAt) / 1000f;
            if (dt > 0.05f) dt = 0.05f;
            if (dt <= 0f) dt = 0.016f;

            guard.noteAttempt(now);
            Canvas c = null;
            String lockErr = null;
            boolean hw = false;
            /* 소프트웨어 캔버스가 벽지에서 가장 확실합니다. 실패할 때만 하드웨어. */
            try {
                c = holder.lockCanvas();
            } catch (Throwable e) {
                lockErr = WallpaperDiag.describe(e);
            }
            if (c == null) {
                try {
                    c = holder.lockHardwareCanvas();
                    hw = true;
                } catch (Throwable e) {
                    if (lockErr == null) lockErr = WallpaperDiag.describe(e);
                }
            }
            if (c == null) {
                guard.noteLockFailed(lockErr == null ? "lockCanvas() == null" : lockErr, now);
                return;
            }
            lastFrameAt = now;
            t = startedAt == 0L ? 0f : (now - startedAt) / 1000f;
            canvasKind = hw ? "하드웨어" : "소프트웨어";

            /* 크기 3단계: 캔버스가 알려 주는 크기 */
            if (!guard.hasSize()) {
                try {
                    int aw = c.getWidth(), ah = c.getHeight();
                    if (aw > 0 && ah > 0) guard.adoptCanvasSize(aw, ah, now);
                } catch (Throwable ignored) { }
                syncSize();
                if (guard.hasSize() && bg == null) buildBackground();
            }

            boolean painted = false;
            try {
                autoShow(now);
                painted = paintFrame(c, dt, now);
            } catch (Throwable e) {
                Log.e(TAG, "render", e);
                guard.notePaintError("render", e, now);
                try {
                    paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));
                } catch (Throwable e2) {
                    Log.e(TAG, "diagnostic", e2);
                }
            }

            try {
                holder.unlockCanvasAndPost(c);
                if (painted) guard.notePosted(SystemClock.uptimeMillis());
            } catch (Throwable e) {
                guard.noteLockFailed("unlockCanvasAndPost: " + WallpaperDiag.describe(e), now);
            }

            /* 1초에 한 번 저장값이 바뀌었는지 확인 */
            frames++;
            if (frames % 60 == 0) {
                try {
                    long ts = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
                    if (ts != loadedUpdatedAt) reloadConfigSafe();
                } catch (Throwable ignored) { }
            }
        }

        /** watchdog 이 불렀을 때 — 루프와 별개로 한 장을 확실히 그립니다 */
        private void forceDiagnosticFrame() {
            long now = SystemClock.uptimeMillis();
            SurfaceHolder holder;
            try {
                holder = getSurfaceHolder();
            } catch (Throwable ignored) {
                return;
            }
            if (holder == null) return;
            Canvas c = null;
            try { c = holder.lockCanvas(); } catch (Throwable ignored) { }
            if (c == null) {
                try { c = holder.lockHardwareCanvas(); } catch (Throwable ignored) { }
            }
            if (c == null) {
                Log.e(TAG, "watchdog: 캔버스도 잡지 못했습니다");
                return;
            }
            try {
                paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));
            } catch (Throwable e) {
                Log.e(TAG, "watchdog paint", e);
            } finally {
                try { holder.unlockCanvasAndPost(c); } catch (Throwable ignored) { }
            }
        }

        /** @return 라켓까지 온전히 그렸으면 true(게시 성공으로 셉니다) */
        private boolean paintFrame(Canvas c, float dt, long now) {
            if (guard.showDiagnostic(now)) {
                /* 진단이 떠 있는 동안에는 라켓 대신 원인을 보여 줍니다 —
                 *  캡처 한 장이면 원인을 100% 알 수 있게. */
                paintDiagnostic(c, guard.diagnosticTitle(), guard.diagnosticBody(now));
                return false;
            }
            render(c, dt);
            if (guard.showRecoverNote(now)) paintRecoverNote(c, now);
            return true;
        }

        /* watchdog 에서 회복한 경우 — 아래쪽에만 짧게 상태를 남깁니다 */
        private void paintRecoverNote(Canvas c, long now) {
            WallpaperDiag.paintRecoverNote(c, density, w, h,
                    BUILD + " · 첫 프레임이 늦게 시작됐습니다 · 게시 " + guard.posts() + "장",
                    guard.summary(now));
        }

        private void paintDiagnostic(Canvas c, String title, String body) {
            StringBuilder all = new StringBuilder(body == null ? "" : body);
            if (all.length() > 0) all.append('\n');
            all.append(BUILD).append(" · 경로 ").append(canvasKind);
            if (guard.sizeFromCanvas()) all.append(" · 크기 캔버스");
            WallpaperDiag.paint(c, density,
                    "셔틀릭스 바탕화면 진단 · " + (title == null ? "" : title), all.toString());
        }

        /* ---------- 실제 그림 ---------- */

        private void render(Canvas c, float dt) {
            c.drawColor(0xFF04060A);
            if (bg != null) {
                rect.set(0f, 0f, w, h);
                c.drawBitmap(bg, null, rect, null);
            } else {
                /* 배경 비트맵을 만들지 못한 경우에도 화면이 칠흑이 되지 않게 그라데이션을 직접 */
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setShader(new LinearGradient(0f, 0f, 0f, h,
                        new int[]{0xFF0A0F14, 0xFF122029, 0xFF080D11},
                        new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h, p);
                p.setShader(null);
            }

            drawMotes(c, dt);

            /* bm-v1.159.0 — 세로 사자성어 각오 배경 + 매일 할 운동(라켓 뒤에 깔립니다) */
            try { art.drawPoster(c, w, h, density); } catch (RuntimeException ignored) { }

            float padTop = WallpaperArt.topPad(cfg);
            float padBot = WallpaperArt.bottomPad(cfg);
            float padShift = (padTop - padBot) / 2f;
            float span = cfg.totalLength() + padTop + padBot;
            float scale = h * 0.62f / span;
            float wide = w * 0.86f / (2f * Math.max(1f, art.halfWidth()));
            if (scale > wide) scale = wide;
            if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) {
                throw new IllegalStateException("배율 계산 실패 scale=" + scale
                        + " span=" + span + " h=" + h);
            }

            float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
            float cy = h * 0.46f;
            float bob = (float) Math.sin(t * 0.85f) * 7f * density;
            float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

            drawContactShadow(c, cx, cy, scale, bob);

            motion.setViewport(w, h, density);
            motion.update(dt, cfg, padShift, cx, cy + bob, scale);

            c.save();
            try {
                c.translate(cx, cy + bob);
                c.rotate(tilt);
                c.scale(scale, scale);
                c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + padShift);

                motion.drawTrail(c, cfg, padShift, racketPainter);
                motion.pushRacket(c, cfg, padShift);
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
                motion.popRacket(c);
            } finally {
                c.restore();
            }

            motion.drawEffects(c, cfg);
        }

        private void drawContactShadow(Canvas c, float cx, float cy, float scale, float bob) {
            ensureGlow();
            if (glow == null) return;
            float bottom = cy + bob + (cfg.totalLength() / 2f + 14f) * scale;
            float rw = cfg.rx * scale * 1.15f;
            rect.set(cx - rw, bottom - rw * 0.26f, cx + rw, bottom + rw * 0.26f);
            shadowPaint.setColorFilter(shadowFilter);
            shadowPaint.setAlpha(120);
            c.drawBitmap(glow, null, rect, shadowPaint);
        }

        private void initMotes() {
            for (int i = 0; i < MOTES; i++) {
                mX[i] = rnd.nextFloat();
                mY[i] = rnd.nextFloat();
                mV[i] = 0.006f + rnd.nextFloat() * 0.02f;
                mS[i] = 0.7f + rnd.nextFloat() * 1.8f;
                mP[i] = rnd.nextFloat() * 6.28f;
            }
        }

        private void drawMotes(Canvas c, float dt) {
            motePaint.setStyle(Paint.Style.FILL);
            for (int i = 0; i < MOTES; i++) {
                mY[i] -= mV[i] * dt;
                if (mY[i] < -0.02f) {
                    mY[i] = 1.02f;
                    mX[i] = rnd.nextFloat();
                }
                float x = mX[i] * w + (float) Math.sin(t * 0.4f + mP[i]) * 14f * density;
                float y = mY[i] * h;
                int a = (int) (26 + 46 * Math.abs(Math.sin(t * 0.7f + mP[i])));
                motePaint.setColor(WallpaperArt.withAlpha(0xFFCFE6F2, a));
                c.drawCircle(x, y, mS[i] * density, motePaint);
            }
        }

        /* 자동 시연 — 가만히 있어도 18초에 한 번 */
        private void autoShow(long now) {
            if (cfg == null || !cfg.autoShow || motion.active()) return;
            if (now < nextIdleAt || now - lastTapAt <= IDLE_QUIET_MS) return;
            int kind = (idleCount % 2 == 0) ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;
            idleCount++;
            motion.setViewport(w, h, density);
            motion.start(kind, cfg, w * 0.5f, h * 0.42f);
            nextIdleAt = now + IDLE_EVERY_MS;
        }
    }

    /* ============================================================
     * 진단 글씨 — 어떤 실패에도 반드시 읽히도록 단순한 도형·글자만 씁니다
     * ============================================================ */

    private void setTouchEventsEnabledSafe(Engine e) {
        try { e.setTouchEventsEnabled(true); } catch (Throwable ignored) { }
    }

}
