/*
 * ShuttlixWallpaperService — 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면)
 *
 *  어두운 스튜디오 위에 내가 고른 커스텀 라켓이 천천히 떠 있고,
 *  바탕화면을 톡 치면 그 자리에서 스매시 또는 라켓 돌리기가 나갑니다.
 *
 *  · 색은 WallpaperStore(SharedPreferences)에서 읽습니다 — 웹앱의 '📱 폰 바탕화면으로
 *    설정하기' 가 넘긴 값이 그대로 반영되고, 떠 있는 동안 값이 바뀌면 다시 읽습니다.
 *  · 프레임은 모션 중 16ms(60fps) · 가만히 있을 때 33ms(30fps) 간격으로 그리고,
 *    배경(그라데이션·조명·바닥)은 화면 크기가 바뀔 때 한 번만 비트맵에 굽습니다.
 *  · 그림은 WallpaperArt, 동작(스매시·돌리기·임팩트·셔틀콕)은 WallpaperMotion —
 *    설정창 미리보기와 **같은 파일**을 쓰므로 두 화면의 모습과 동작이 1:1로 같습니다.
 *
 *  bm-v1.117.0 — 실기기 제보 3건 수정 (터치 두 길 · tapAction · 색 다시 읽기)
 *  bm-v1.127.0 — 참·왕관·날개·오라를 WallpaperArt 한 곳에서
 *  bm-v1.128.0 — 승우 님 제보 "바탕화면에서도 안 되고, 오라·임팩트·셔틀·돌아가는 것도 안 된다" 반영
 *   ① **프레임 루프가 죽지 않게** — 예전에는 draw() 밖(ensurePaints·buildBackground)에서
 *      예외가 한 번 나면 ticker 가 다시 예약되지 않아 화면이 그 순간에 얼어붙고,
 *      그 뒤로는 터치를 받아도 아무것도 그려지지 않았습니다(모든 증상의 공통 원인).
 *      이제 ticker 전체를 try/catch/finally 로 감싸 어떤 예외가 나도 다음 프레임을 예약합니다.
 *   ② **터치 길을 더 넓게** — onTouchEvent(DOWN·POINTER_DOWN·UP) + onCommand(TAP·
 *      SECONDARY_TAP·DROP + 이름에 tap/longPress 가 들어간 런처 명령)을 모두 받고,
 *      중복 방지는 180ms 한 번만. ACTION_UP 만 보내는 런처도 놓치지 않습니다.
 *   ③ **동작 코드를 WallpaperMotion 으로** — 설정창 미리보기와 같은 스매시·자전·임팩트.
 *      돌리기는 그립이 아니라 **제자리 세로축 자전**(scale(cosθ,1))으로 바뀌었습니다.
 *   ④ **가만히 있어도 움직이기** — 런처가 터치를 넘기지 않는 기기에서도 동작이 실제로
 *      나가는지 볼 수 있게, 18초에 한 번 스스로 스매시/돌리기를 한 번씩 합니다.
 *      (설정 화면에서 끌 수 있습니다 — WallpaperConfig.autoShow)
 *
 *  bm-v1.141.0 (APK v9) — 승우 님 "갑자기 앱이 안들어가져" · "바탕화면도 검정색되고"
 *   ① **렌더링을 전용 스레드로** — v8 은 ticker 가 메인 Looper 에서 돌아 무거운 한 프레임이
 *     메인 스레드를 마비시키면 바탕화면과 LauncherActivity 가 함께 죽었습니다. 이제 draw() 는
 *     HandlerThread("ShuttlixWallpaper", THREAD_PRIORITY_DISPLAY) 에서만 돕니다.
 *   ② **터치·설정·크기 변경도 렌더 스레드로** — motion·art 를 한 스레드만 만져 락 없이 안전합니다.
 *   ③ **프레임 예약** — 모션 중 16ms / 대기 33ms, 최소 4ms(스레드 starvation 방지).
 *   ④ **배경 먼저** — 장면이 예외로 죽어도 bg 는 이미 그려져 검은 화면이 되지 않습니다.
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
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.Random;

public class ShuttlixWallpaperService extends WallpaperService {

    /* 프레임 간격 — bm-v1.141.0(APK v9) 실기기 제보 "핸드폰 터치도 잘안되" · "뜨거워졌어" 반영:
     *  · 가만히 있을 때 **50ms(20fps)** — 라켓은 천천히 떠 있고 오라만 숨 쉬므로 20fps 로 충분합니다.
     *  · 모션 중에도 한 프레임이 오래 걸리면 **최소 8ms** 는 반드시 쉬게 — CPU 를 100% 태우지 않습니다.
     *  (사용자 제보: 60fps 무한 루프 + 매 프레임 Shader 생성이 발열과 터치 먹통을 만들었습니다) */
    private static final long FRAME_MOTION_MS = 16L;
    private static final long FRAME_IDLE_MS = 50L;
    private static final long FRAME_MIN_MS = 8L;
    /* 가만히 있어도 움직이는 간격 — 1.8초 뒤 한 번, 그 뒤 15초마다 한 번씩.
     *  12초마다 스매시를 한 번씩 터뜨리면 그때마다 파티클·잔상·셰이더가 몰려 발열이 쌓입니다. */
    private static final long IDLE_FIRST_MS = 1800L;
    private static final long IDLE_EVERY_MS = 15000L;
    /* 손가락이 닿은 뒤 이 시간 안에는 스스로 움직이지 않습니다 */
    private static final long IDLE_QUIET_MS = 4000L;

    @Override
    public Engine onCreateEngine() {
        return new RacketEngine();
    }

    /* ============================================================ */

    private class RacketEngine extends Engine
            implements SharedPreferences.OnSharedPreferenceChangeListener {

        /* bm-v1.141.0(APK v9) — **전용 렌더 스레드**.
         *  v8 은 ticker 가 Looper.getMainLooper()(앱 UI 스레드)에서 돌아, 오라·잔상·파티클이 무거워진
         *  한 프레임이 16ms를 넘기면 delay=1ms 로 계속 재예약되며 메인 스레드를 마비시켰습니다.
         *  그 결과 바탕화면이 검게 죽고 같은 프로세스의 LauncherActivity 진입까지 막혔습니다
         *  (승우 님 "갑자기 앱이 안들어가져" · "바탕화면도 검정색되고").
         *  이제 draw() 는 이 스레드에서만 돌고, 터치·설정 변경·크기 변경도 모두 이 스레드로 넘겨
         *  모션 상태를 한 스레드에서만 만집니다(락 없이도 안전). */
        private HandlerThread renderThread = null;
        private volatile Handler handler = null;
        private boolean destroyed = false;

        private final Random rnd = new Random();

        private volatile boolean visible = false;
        private volatile int w = 0, h = 0;
        private volatile float density = 2f;

        private Bitmap bg = null;
        private Bitmap glow = null;

        private volatile WallpaperConfig cfg = WallpaperConfig.defaults();
        /* bm-v1.127.0 — 설정 미리보기와 같은 화가(왕관·날개·오라·참·투톤 그립까지 같은 코드) */
        private WallpaperArt art = new WallpaperArt(null);
        /* bm-v1.128.0 — 설정 미리보기와 같은 동작 엔진(스매시·자전·임팩트·셔틀콕) */
        private final WallpaperMotion motion = new WallpaperMotion();

        private long startedAt = 0L;
        private long lastFrameAt = 0L;
        private float t = 0f;
        private float xOffset = 0.5f;

        /* ---- 설정 다시 읽기(bm-v1.117.0) — 색이 안 바뀌는 문제의 안전장치 ---- */
        private long loadedUpdatedAt = -1L;
        private long frames = 0;

        /* ---- 터치(bm-v1.117.0 → v1.128.0) ---- */
        private static final long TAP_DEDUP_MS = 180L;   /* 두 길(DOWN·UP / onCommand) 중복 방지 */
        private long lastTapAt = -10000L;
        private long nextIdleAt = 0L;
        private int idleCount = 0;

        private final Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final PorterDuffColorFilter shadowFilter =
                new PorterDuffColorFilter(0xFF000000, PorterDuff.Mode.SRC_IN);

        private final RectF rect = new RectF();

        /* ---- 떠다니는 먼지 ---- */
        private static final int MOTES = 26;
        private final float[] mX = new float[MOTES];
        private final float[] mY = new float[MOTES];
        private final float[] mV = new float[MOTES];
        private final float[] mS = new float[MOTES];
        private final float[] mP = new float[MOTES];

        /* 잔상용 — **라켓만** 다시 그립니다. 오라·효과까지 겹치면 잔상이 뭉개져
         *  앱의 모션 블러와 달라 보입니다(bm-v1.140.0). */
        private final WallpaperMotion.Painter racketPainter = new WallpaperMotion.Painter() {
            @Override
            public void paint(Canvas c) {
                art.drawRacket(c, t);
            }
        };

        /* bm-v1.128.0 — 어떤 예외가 나도 이 루프는 절대 멈추지 않습니다.
         *  (예전에는 draw() 안쪽 예외만 잡아서, 배경·펜트 준비 단계에서 한 번 실패하면
         *   화면이 얼어붙고 그 뒤 터치는 아무 반응도 없었습니다) */
        private final Runnable ticker = new Runnable() {
            @Override
            public void run() {
                Handler h = handler;
                if (h == null || h.getLooper() == null) return;
                long delay = FRAME_IDLE_MS;
                try {
                    if (visible) {
                        long frameStart = SystemClock.uptimeMillis();
                        boolean busy = draw();
                        long target = busy ? FRAME_MOTION_MS : FRAME_IDLE_MS;
                        delay = target - (SystemClock.uptimeMillis() - frameStart);
                    }
                } catch (Throwable ignored) {
                    /* 한 프레임이 실패해도 다음 프레임은 예약합니다 */
                }
                if (visible && !destroyed) {
                    /* 최소 8ms — 한 프레임이 오래 걸려도 같은 스레드를 굶기지 않게 */
                    if (delay < FRAME_MIN_MS) delay = FRAME_MIN_MS;
                    h.postDelayed(this, delay);
                }
            }
        };

        /* ============================================================
         * 렌더 스레드 — 시작 · 정리 · 넘기기
         * ============================================================ */
        private void ensureRenderThread() {
            if (handler != null || destroyed) return;
            try {
                HandlerThread t = new HandlerThread("ShuttlixWallpaper",
                        Process.THREAD_PRIORITY_DISPLAY);
                t.start();
                renderThread = t;
                handler = new Handler(t.getLooper());
            } catch (Throwable ignored) {
                /* 스레드를 못 만들면 화면은 그대로 두고 다음 기회에 다시 시도합니다 */
            }
        }

        /** 장면(모션·설정·크기)을 만지는 일은 모두 이 함수로 — draw() 와 같은 스레드에서 실행됩니다. */
        private void onRenderThread(Runnable r) {
            Handler h = handler;
            if (h == null) return;
            Looper lo = h.getLooper();
            if (lo != null && lo == Looper.myLooper()) {
                r.run();
                return;
            }
            h.post(r);
        }

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            /* 터치를 받겠다고 **지금** 알려야 런처가 이벤트를 보냅니다 */
            setTouchEventsEnabled(true);
            setOffsetNotificationsEnabled(true);
            density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 2f;
            startedAt = SystemClock.uptimeMillis();
            cfg = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            WallpaperStore.prefs(ShuttlixWallpaperService.this)
                    .registerOnSharedPreferenceChangeListener(this);
            ensureRenderThread();
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    art.setConfig(cfg);
                    initMotes();
                    nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
                }
            });
        }

        @Override
        public void onDestroy() {
            visible = false;
            destroyed = true;
            try {
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .unregisterOnSharedPreferenceChangeListener(this);
            } catch (RuntimeException ignored) {
            }
            Handler h = handler;
            if (h != null) {
                h.removeCallbacksAndMessages(null);
                /* 비트맵 정리도 렌더 스레드에서 — 그리던 중인 프레임과 겹치지 않게 */
                h.post(new Runnable() {
                    @Override
                    public void run() {
                        recycle();
                    }
                });
            }
            HandlerThread t = renderThread;
            renderThread = null;
            handler = null;
            if (t != null) {
                try {
                    t.quitSafely();
                } catch (RuntimeException ignored) {
                }
            }
            super.onDestroy();
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            visible = v;
            ensureRenderThread();
            if (v) {
                /* bm-v1.128.0 — 보일 때마다 터치 수신을 다시 켭니다(런처·OS 버전에 따라
                 *  엔진이 새로 만들어지거나 잠금 화면에서 돌아올 때 초기화되는 경우 대비) */
                try {
                    setTouchEventsEnabled(true);
                } catch (RuntimeException ignored) { }
            }
            final boolean on = v;
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    Handler h = handler;
                    if (h == null) return;
                    h.removeCallbacks(ticker);
                    if (!on) return;
                    reloadConfig();
                    lastFrameAt = 0L;
                    nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
                    h.post(ticker);
                }
            });
        }

        /** 저장된 설정을 다시 읽습니다 — 렌더 스레드에서만 부릅니다. */
        private void reloadConfig() {
            WallpaperConfig next = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            cfg = next;
            art.setConfig(next);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, final int width, final int height) {
            super.onSurfaceChanged(holder, format, width, height);
            w = width;
            h = height;
            final float d = density;
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    if (width <= 0 || height <= 0) return;
                    motion.setViewport(width, height, d);
                    buildBackground();
                    lastFrameAt = 0L;
                }
            });
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            visible = false;
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    Handler hh = handler;
                    if (hh != null) hh.removeCallbacks(ticker);
                    recycle();
                }
            });
            super.onSurfaceDestroyed(holder);
        }

        @Override
        public void onOffsetsChanged(float offsetX, float offsetY, float stepX, float stepY,
                                     int pixelsX, int pixelsY) {
            super.onOffsetsChanged(offsetX, offsetY, stepX, stepY, pixelsX, pixelsY);
            if (!Float.isNaN(offsetX) && !Float.isInfinite(offsetX)) xOffset = offsetX;
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
            if (!WallpaperStore.KEY_CONFIG.equals(key)) return;
            /* 콜백은 메인 스레드로 옵니다 — 그림에 쓰이는 art/cfg 는 렌더 스레드에서만 바꿉니다 */
            final SharedPreferences p = prefs;
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        WallpaperConfig next = WallpaperConfig.parse(p.getString(WallpaperStore.KEY_CONFIG, null));
                        cfg = next;
                        art.setConfig(next);
                        loadedUpdatedAt = p.getLong(WallpaperStore.KEY_UPDATED, 0L);
                    } catch (RuntimeException ignored) {
                        /* 깨진 값이 와도 지금 그림 그대로 계속 */
                    }
                }
            });
        }

        /* bm-v1.117.0 — 터치 길 ① 직접 터치를 받는 기기
         *  bm-v1.128.0 — ACTION_UP 만 보내는 런처도 있어 UP 도 받습니다(180ms 중복 방지). */
        @Override
        public void onTouchEvent(MotionEvent event) {
            if (event == null) return;
            int a = event.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN || a == MotionEvent.ACTION_POINTER_DOWN
                    || a == MotionEvent.ACTION_UP) {
                onTap(event.getX(), event.getY(), false);
            }
            super.onTouchEvent(event);
        }

        /* bm-v1.117.0 — 터치 길 ② 런처가 명령으로 보내는 터치
         *  삼성 One UI·픽셀 런처 등은 WallpaperManager.COMMAND_TAP("android.wallpaper.tap")
         *  으로만 터치를 전달합니다. bm-v1.128.0 — 이름이 조금 다른 런처 명령까지 받습니다. */
        @Override
        public Bundle onCommand(String action, int x, int y, int z, Bundle extras, boolean resultRequested) {
            String act = action == null ? "" : action;
            String low = act.toLowerCase(java.util.Locale.US);
            if (WallpaperManager.COMMAND_TAP.equals(act) || low.endsWith(".tap") || low.endsWith("_tap")) {
                onTap(x, y, false);
            } else if (WallpaperManager.COMMAND_SECONDARY_TAP.equals(act)
                    || low.indexOf("secondary") >= 0 || low.indexOf("longpress") >= 0
                    || low.indexOf("long_press") >= 0) {
                /* 길게 누르기 — 고른 동작의 반대(스매시 ↔ 돌리기)를 한 번 보여 줍니다 */
                onTap(x, y, true);
            } else if (WallpaperManager.COMMAND_DROP.equals(act)) {
                onTap(x, y, false);
            }
            return super.onCommand(action, x, y, z, extras, resultRequested);
        }

        /* 한 번의 터치 — 같은 터치가 두 길로 겹쳐 와도 한 번만 반응합니다.
         *  bm-v1.141.0 — 모션 상태는 렌더 스레드만 만지므로, 좌표를 담아 그 스레드로 넘깁니다. */
        private void onTap(final float tx, final float ty, final boolean secondary) {
            onRenderThread(new Runnable() {
                @Override
                public void run() {
                    tapOnRenderThread(tx, ty, secondary);
                }
            });
        }

        private void tapOnRenderThread(float x, float y, boolean secondary) {
            long now = SystemClock.uptimeMillis();
            if (now - lastTapAt < TAP_DEDUP_MS) return;
            lastTapAt = now;
            activeCount++;

            /* 런처가 좌표 없이(0,0) 보내거나 화면 밖 좌표를 보내면 라켓 자리에서 냅니다 */
            if (x <= 0f || y <= 0f || (w > 0 && x > w) || (h > 0 && y > h)) {
                x = w * 0.5f;
                y = h * 0.42f;
            }

            String pick = cfg.tapAction;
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
            /* 손가락이 닿았으니 한동안은 스스로 움직이지 않습니다 */
            nextIdleAt = now + IDLE_EVERY_MS;
            /* bm-v1.141.0 — 대기 프레임은 최대 50ms 뒤에 오므로, 터치하면 그 자리에서 한 프레임을
             *  바로 깨워 손끝 반응이 늦지 않게 합니다(예약된 대기 프레임은 취소하고 다시 잡음). */
            Handler h = handler;
            if (h != null && visible) {
                h.removeCallbacks(ticker);
                h.post(ticker);
            }
            /* 화면이 안 보이는 상태에서 들어온 터치(잠금 화면 등)도 다음에 보일 때 이어집니다 */
        }

        private int activeCount = 0;

        private void recycle() {
            if (bg != null) {
                bg.recycle();
                bg = null;
            }
            if (glow != null) {
                glow.recycle();
                glow = null;
            }
        }

        /* ============================================================
         * 배경(스튜디오) — 화면 크기가 바뀔 때 한 번만 굽습니다
         * ============================================================ */
        private void buildBackground() {
            if (w <= 0 || h <= 0) return;
            try {
                if (bg != null) bg.recycle();
                bg = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(bg);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

                p.setShader(new LinearGradient(0f, 0f, 0f, h,
                        new int[]{0xFF070A0E, 0xFF101A20, 0xFF0A1216, 0xFF04070A},
                        new float[]{0f, 0.38f, 0.72f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h, p);

                p.setShader(new RadialGradient(w * 0.5f, h * 0.16f, w * 0.98f,
                        new int[]{0x3A2E5060, 0x10203040, 0x00000000},
                        new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h * 0.7f, p);

                float poolY = h * 0.79f;
                p.setShader(new RadialGradient(w * 0.5f, poolY, w * 0.72f,
                        new int[]{0x3A86B8D8, 0x143A5A6E, 0x00000000},
                        new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, h * 0.5f, w, h, p);

                p.setShader(null);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(1.2f * density);
                p.setColor(0x2A9FD4EA);
                rect.set(w * 0.5f - w * 0.42f, poolY - h * 0.09f, w * 0.5f + w * 0.42f, poolY + h * 0.09f);
                c.drawOval(rect, p);
                p.setStrokeWidth(1f * density);
                p.setColor(0x18CFE6F2);
                rect.set(w * 0.5f - w * 0.30f, poolY - h * 0.055f, w * 0.5f + w * 0.30f, poolY + h * 0.055f);
                c.drawOval(rect, p);

                p.setColor(0x0FFFFFFF);
                p.setStrokeWidth(1f);
                float vy = h * 0.30f;
                for (int i = -4; i <= 4; i++) {
                    float bx = w * 0.5f + i * w * 0.24f;
                    c.drawLine(w * 0.5f, vy, bx, h, p);
                }
                p.setColor(0x14FFFFFF);
                for (int i = 0; i < 4; i++) {
                    float yy = h * 0.62f + i * h * 0.11f;
                    c.drawLine(0f, yy, w, yy, p);
                }

                p.setStyle(Paint.Style.FILL);
                p.setShader(new RadialGradient(w * 0.5f, h * 0.46f, Math.max(w, h) * 0.78f,
                        new int[]{0x00000000, 0x22000000, 0x88000000},
                        new float[]{0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h, p);
                p.setShader(null);
            } catch (Throwable ignored) {
                /* 배경을 못 구워도 검은 바탕 위에 라켓은 계속 그립니다 */
            }
        }

        private void ensureGlow() {
            if (glow != null) return;
            int n = 96;
            Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setShader(new RadialGradient(n / 2f, n / 2f, n / 2f,
                    new int[]{0xFFFFFFFF, 0xB0FFFFFF, 0x30FFFFFF, 0x00FFFFFF},
                    new float[]{0f, 0.32f, 0.65f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(n / 2f, n / 2f, n / 2f, p);
            glow = b;
        }

        /* ============================================================
         * 한 프레임 — 렌더 스레드에서만 실행됩니다.
         *  돌려주는 값: 모션이 도는 중인지(= 다음 프레임을 16ms 로 잡을지)
         * ============================================================ */
        private boolean draw() {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null || w <= 0 || h <= 0) return false;

            long now = SystemClock.uptimeMillis();
            float dt = lastFrameAt == 0L ? 0.016f : (now - lastFrameAt) / 1000f;
            if (dt > 0.05f) dt = 0.05f;
            if (dt <= 0f) dt = 0.016f;
            lastFrameAt = now;
            t = (now - startedAt) / 1000f;

            /* 1초에 한 번 저장값이 바뀌었는지 확인 — 어느 경로로 저장됐든 결국 반영됩니다 */
            frames++;
            if (frames % 60 == 0) {
                long ts = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
                if (ts != loadedUpdatedAt) reloadConfig();
            }

            /* 가만히 있어도 움직이기 — 런처가 터치를 넘기지 않는 기기에서도 동작을 볼 수 있게.
             *  손가락이 닿은 뒤 7초 동안은 스스로 움직이지 않습니다. */
            if (cfg.autoShow && !motion.active() && now >= nextIdleAt
                    && now - lastTapAt > IDLE_QUIET_MS) {
                /* 처음엔 스매시(임팩트가 가장 잘 보임), 그 뒤 스매시↔돌리기를 번갈아 */
                int kind = (idleCount % 2 == 0) ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;
                idleCount++;
                motion.setViewport(w, h, density);
                motion.start(kind, cfg, w * 0.5f, h * 0.42f);
                nextIdleAt = now + IDLE_EVERY_MS;
            }

            if (bg == null || bg.getWidth() != w || bg.getHeight() != h) buildBackground();

            Canvas c = null;
            try {
                c = holder.lockHardwareCanvas();
            } catch (Throwable e) {
                c = null;
            }
            if (c == null) {
                try {
                    c = holder.lockCanvas();
                } catch (Throwable e) {
                    return motion.busy();
                }
            }
            if (c == null) return motion.busy();
            try {
                render(c, dt);
            } catch (Throwable e) {
                /* 한 프레임이 실패해도 배경화면은 계속 떠 있어야 합니다 */
            } finally {
                try {
                    holder.unlockCanvasAndPost(c);
                } catch (Throwable ignored) {
                }
            }
            return motion.busy();
        }

        /** 배경(어두운 스튜디오)은 어떤 경우에도 먼저 칠해 둡니다 —
         *  그 뒤 장면이 예외로 죽어도 검은 화면 대신 배경이 남습니다. */
        private void paintBackground(Canvas c) {
            try {
                c.drawColor(0xFF04060A);
                Bitmap b = bg;
                if (b != null && !b.isRecycled()) c.drawBitmap(b, 0f, 0f, null);
            } catch (Throwable ignored) {
            }
        }

        private void render(Canvas c, float dt) {
            paintBackground(c);
            try {
                paintScene(c, dt);
            } catch (Throwable ignored) {
                /* 라켓·오라가 실패한 프레임에도 배경은 이미 그려졌습니다 */
            }
        }

        private void paintScene(Canvas c, float dt) {
            drawMotes(c, dt);

            float padTop = WallpaperArt.topPad(cfg);
            float padBot = WallpaperArt.bottomPad(cfg);
            float padShift = (padTop - padBot) / 2f;
            float span = cfg.totalLength() + padTop + padBot;
            float scale = h * 0.62f / span;
            float wide = w * 0.86f / (2f * Math.max(1f, art.halfWidth()));
            if (scale > wide) scale = wide;
            if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) return;

            float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
            float cy = h * 0.46f;
            float bob = (float) Math.sin(t * 0.85f) * 7f * density;
            float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

            drawContactShadow(c, cx, cy, scale, bob);

            /* 동작 진행 + 이번 프레임 헤드 정타 지점(임팩트·셔틀콕이 여기서 나갑니다) */
            motion.setViewport(w, h, density);
            motion.update(dt, cfg, padShift, cx, cy + bob, scale);

            /* bm-v1.140.0 — 정타·착지 순간의 화면 흔들림(카메라 셰이크) */
            float shakeX = motion.shakeX();
            float shakeY = motion.shakeY();

            c.save();
            try {
                c.translate(cx, cy + bob);
                c.rotate(tilt);
                c.translate(shakeX / scale, shakeY / scale);   /* 화면 px → mm(배율 보정) */
                c.scale(scale, scale);
                /* 라켓 전체의 가운데가 원점 — 서비스와 미리보기가 같은 좌표를 씁니다 */
                c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + padShift);

                motion.drawTrail(c, cfg, padShift, racketPainter);   /* 스윙 호 · 잔상 */
                motion.pushRacket(c, cfg, padShift);                 /* 스매시 그립축 · 돌리기(앱 roll) */
                art.setFace(motion.faceCos());                       /* 자전 앞뒤에 따른 밝기 */
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
                art.setFace(1f);
                motion.popRacket(c);
            } finally {
                c.restore();
            }

            /* 임팩트 링 · 파티클 · 셔틀콕 — 화면 좌표 */
            c.save();
            try {
                c.translate(shakeX, shakeY);
                motion.drawEffects(c, cfg);
            } finally {
                c.restore();
            }
        }

        /* ---------- 바닥 그림자 ---------- */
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

        /* ---------- 떠다니는 먼지 ---------- */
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
    }
}
