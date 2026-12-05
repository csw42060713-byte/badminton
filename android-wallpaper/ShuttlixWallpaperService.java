/*
 * ShuttlixWallpaperService — 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면)
 *
 *  어두운 스튜디오 위에 내가 고른 커스텀 라켓이 천천히 떠 있고,
 *  바탕화면을 톡 치면 그 자리에서 스매시 또는 라켓 돌리기가 나갑니다.
 *
 *  · 색은 WallpaperStore(SharedPreferences)에서 읽습니다 — 웹앱의 '📱 폰 바탕화면으로
 *    설정하기' 가 넘긴 값이 그대로 반영되고, 떠 있는 동안 값이 바뀌면 다시 읽습니다.
 *  · 프레임은 16ms 간격(60fps)으로 그리고, 배경(그라데이션·조명·바닥)은 화면 크기가
 *    바뀔 때 한 번만 비트맵에 굽습니다.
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
 *  ── bm-v1.144.0 (APK v12) — 이 파일은 **v7(bm-v1.128.0) 원본**입니다 ──────────
 *  v8~v11 이 실기기에서 검게만 보여, 실기기에서 정상 동작이 확인된 v7 의 서비스 뼈대를
 *  그대로 되돌렸습니다. v8~v11 에서 바뀌었던 세 가지를 모두 없앱니다.
 *   ① **표면 콜백 안에서 그리지 않습니다** — v10·v11 은 onSurfaceCreated/onSurfaceRedrawNeeded
 *      안에서 곧바로 lockCanvas → unlockCanvasAndPost 를 했습니다. 표면이 아직 프레임워크에서
 *      구성 중인 시점이라 게시한 버퍼가 버려질 수 있고, 그 한 번이 '성공'으로 보이면
 *      이후 프레임을 다시 시도하지 않습니다(삼성 미리보기 로딩 점 · 홈 검정).
 *   ② **표면 크기를 받은 뒤에만 그립니다** — onSurfaceChanged 로 w·h 를 받기 전에는 그리지 않고,
 *      보이는 상태(visible)에서만 프레임 루프가 돕니다. v7 이 실기기에서 증명한 순서입니다.
 *   ③ **메인 Looper 에서만 lock/unlock** — v9·v10 은 전용 HandlerThread 에서 Surface 를 잡았습니다.
 *  화면을 그리는 계산(자세·윙 스텐실)만 새로 얹었고, 생명주기·스레드·프레임 예약은 v7 그대로입니다.
 *  달라진 것은 단계별 try/catch 뿐 — 어떤 예외도 엔진을 죽이지 않게만 했습니다.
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
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.Random;

public class ShuttlixWallpaperService extends WallpaperService {

    /* 프레임 간격 — 동작 중 60fps(16ms) · 가만히 있을 때 20fps(50ms).
     *  v7 은 가만히 있어도 16ms 로 계속 그려 발열 여지가 있었습니다(승우 님 "뜨거워졌어" 제보).
     *  루프 구조(메인 Looper · visible 일 때만 · 1ms 하한)는 v7 그대로 두고 간격만 나눕니다. */
    private static final long FRAME_MS = 16L;
    private static final long IDLE_FRAME_MS = 50L;
    /* 가만히 있어도 움직이는 간격 — 처음엔 조금 있다가(2.6초), 그 뒤 18초마다 */
    private static final long IDLE_FIRST_MS = 2600L;
    private static final long IDLE_EVERY_MS = 18000L;
    /* 손가락이 닿은 뒤 이 시간 안에는 스스로 움직이지 않습니다 */
    private static final long IDLE_QUIET_MS = 7000L;

    @Override
    public Engine onCreateEngine() {
        return new RacketEngine();
    }

    /* ============================================================ */

    private class RacketEngine extends Engine
            implements SharedPreferences.OnSharedPreferenceChangeListener {

        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Random rnd = new Random();

        private boolean visible = false;
        private int w = 0, h = 0;
        private float density = 2f;

        private Bitmap bg = null;
        private Bitmap glow = null;

        private WallpaperConfig cfg = WallpaperConfig.defaults();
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

        /* 잔상용 — 라켓 한 자루를 그대로 다시 그립니다 */
        private final WallpaperMotion.Painter racketPainter = new WallpaperMotion.Painter() {
            @Override
            public void paint(Canvas c) {
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
            }
        };

        /* bm-v1.128.0 — 어떤 예외가 나도 이 루프는 절대 멈추지 않습니다.
         *  (예전에는 draw() 안쪽 예외만 잡아서, 배경·펜트 준비 단계에서 한 번 실패하면
         *   화면이 얼어붙고 그 뒤 터치는 아무 반응도 없었습니다) */
        private final Runnable ticker = new Runnable() {
            @Override
            public void run() {
                long delay = FRAME_MS;
                try {
                    if (visible) {
                        long frameStart = SystemClock.uptimeMillis();
                        draw();
                        long target = motion.active() ? FRAME_MS : IDLE_FRAME_MS;
                        delay = target - (SystemClock.uptimeMillis() - frameStart);
                    }
                } catch (Throwable ignored) {
                    /* 한 프레임이 실패해도 다음 프레임은 예약합니다 */
                }
                if (visible) {
                    if (delay < 1L) delay = 1L;
                    handler.postDelayed(this, delay);
                }
            }
        };

        @Override
        public void onCreate(SurfaceHolder holder) {
            /* bm-v1.144.0(APK v12) — v7 과 **같은 순서·같은 호출**입니다. 여기서 예외가 나면
             *  엔진이 통째로 죽어 홈 화면이 검게 남으므로, 단계별로 try/catch 만 둘렀습니다
             *  (성공 경로는 v7 그대로 — 실기기에서 검증된 흐름을 바꾸지 않습니다). */
            try {
                super.onCreate(holder);
            } catch (Throwable ignored) {
            }
            try {
                /* 터치를 받겠다고 **지금** 알려야 런처가 이벤트를 보냅니다 */
                setTouchEventsEnabled(true);
                setOffsetNotificationsEnabled(true);
            } catch (Throwable ignored) {
            }
            try {
                density = getResources().getDisplayMetrics().density;
                if (!(density > 0f)) density = 2f;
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
            } catch (Throwable ignored) {
                /* 설정을 못 읽어도 기본 라켓으로 계속 그립니다 */
            }
        }

        @Override
        public void onDestroy() {
            try {
                handler.removeCallbacks(ticker);
            } catch (Throwable ignored) {
            }
            try {
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .unregisterOnSharedPreferenceChangeListener(this);
            } catch (Throwable ignored) {
            }
            try {
                recycle();
            } catch (Throwable ignored) {
            }
            try {
                super.onDestroy();
            } catch (Throwable ignored) {
            }
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            try {
                onVisibility(v);
            } catch (Throwable ignored) {
                /* 한 번 실패해도 다음에 보일 때 다시 그립니다 */
            }
        }

        private void onVisibility(boolean v) {
            visible = v;
            handler.removeCallbacks(ticker);
            if (v) {
                /* bm-v1.128.0 — 보일 때마다 터치 수신을 다시 켭니다(런처·OS 버전에 따라
                 *  엔진이 새로 만들어지거나 잠금 화면에서 돌아올 때 초기화되는 경우 대비) */
                try {
                    setTouchEventsEnabled(true);
                } catch (RuntimeException ignored) { }
                reloadConfig();
                lastFrameAt = 0L;
                nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
                handler.post(ticker);
            }
        }

        private void reloadConfig() {
            WallpaperConfig next = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            cfg = next;
            art.setConfig(next);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            try {
                super.onSurfaceChanged(holder, format, width, height);
            } catch (Throwable ignored) {
            }
            try {
                if (width > 0 && height > 0) {
                    w = width;
                    h = height;
                }
                motion.setViewport(w, h, density);
                buildBackground();
            } catch (Throwable ignored) {
                /* 배경을 못 구워도 draw() 가 검은 바탕 위에 라켓을 그립니다 */
            }
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            try {
                visible = false;
                handler.removeCallbacks(ticker);
                recycle();
            } catch (Throwable ignored) {
            }
            try {
                super.onSurfaceDestroyed(holder);
            } catch (Throwable ignored) {
            }
        }

        @Override
        public void onOffsetsChanged(float offsetX, float offsetY, float stepX, float stepY,
                                     int pixelsX, int pixelsY) {
            try {
                super.onOffsetsChanged(offsetX, offsetY, stepX, stepY, pixelsX, pixelsY);
            } catch (Throwable ignored) {
            }
            if (!Float.isNaN(offsetX) && !Float.isInfinite(offsetX)) xOffset = offsetX;
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
            if (WallpaperStore.KEY_CONFIG.equals(key)) {
                try {
                    cfg = WallpaperConfig.parse(prefs.getString(key, null));
                    art.setConfig(cfg);
                    loadedUpdatedAt = prefs.getLong(WallpaperStore.KEY_UPDATED, 0L);
                } catch (Throwable ignored) {
                    /* 깨진 값이 와도 지금 그림 그대로 계속 */
                }
            }
        }

        /* bm-v1.117.0 — 터치 길 ① 직접 터치를 받는 기기
         *  bm-v1.128.0 — ACTION_UP 만 보내는 런처도 있어 UP 도 받습니다(180ms 중복 방지). */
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
            } catch (Throwable ignored) {
            }
            try {
                super.onTouchEvent(event);
            } catch (Throwable ignored) {
            }
        }

        /* bm-v1.117.0 — 터치 길 ② 런처가 명령으로 보내는 터치
         *  삼성 One UI·픽셀 런처 등은 WallpaperManager.COMMAND_TAP("android.wallpaper.tap")
         *  으로만 터치를 전달합니다. bm-v1.128.0 — 이름이 조금 다른 런처 명령까지 받습니다. */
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
                    /* 길게 누르기 — 고른 동작의 반대(스매시 ↔ 돌리기)를 한 번 보여 줍니다 */
                    onTap(x, y, true);
                } else if (WallpaperManager.COMMAND_DROP.equals(act)) {
                    onTap(x, y, false);
                }
            } catch (Throwable ignored) {
            }
            try {
                return super.onCommand(action, x, y, z, extras, resultRequested);
            } catch (Throwable ignored) {
                return null;
            }
        }

        /* 한 번의 터치 — 같은 터치가 두 길로 겹쳐 와도 한 번만 반응합니다 */
        private void onTap(float x, float y, boolean secondary) {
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
         * 한 프레임
         * ============================================================ */
        private void draw() {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null || w <= 0 || h <= 0) return;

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
                    return;
                }
            }
            if (c == null) return;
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
        }

        private void render(Canvas c, float dt) {
            c.drawColor(0xFF04060A);
            if (bg != null) c.drawBitmap(bg, 0f, 0f, null);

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

            c.save();
            try {
                c.translate(cx, cy + bob);
                c.rotate(tilt);
                c.scale(scale, scale);
                /* 라켓 전체의 가운데가 원점 — 서비스와 미리보기가 같은 좌표를 씁니다 */
                c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + padShift);

                motion.drawTrail(c, cfg, padShift, racketPainter);   /* 스윙 호 · 잔상 */
                motion.pushRacket(c, cfg, padShift);                 /* 스매시 그립축 · 돌리기 세로축 */
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
                motion.popRacket(c);
            } finally {
                c.restore();
            }

            /* 임팩트 링 · 파티클 · 셔틀콕 — 화면 좌표 */
            motion.drawEffects(c, cfg);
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
