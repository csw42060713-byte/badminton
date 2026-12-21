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
 *  전력: 가만히 15fps · 동작 중 30fps · 안 보일 때 4fps.
 */
package com.shuttlix.wallpaper;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

public class ShuttlixWallpaperService extends WallpaperService {

    static final String BUILD = "v2.1.0 (201)";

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

        private final Runnable loop = new Runnable() {
            @Override public void run() { tick(); }
        };

        RacketEngine() {
            try {
                density = getResources().getDisplayMetrics().density;
                if (!(density > 0f)) density = 2f;
            } catch (Throwable ignored) { }
            reload();
            scene = new RacketScene(cfg);
            scene.setDensity(density);
            WpLog.step("engine", "엔진 준비 완료 (density=" + density + ")");
        }

        /* 설정 다시 읽기 — 앱/설정 화면이 바꾼 값을 따라갑니다 */
        private void reload() {
            try {
                cfg = Store.config(ctx);
                life = Store.life(ctx, System.currentTimeMillis());
            } catch (Throwable t) {
                WpLog.e("engine", "설정 읽기 실패 — 기본 라켓으로 계속", t);
                cfg = WallpaperConfig.defaults();
                life = new StringLife();
            }
        }

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            try {
                WpLog.step("engine", "onCreate — 루프 시작");
            } catch (Throwable ignored) { }
            /* ① 표면 콜백을 기다리지 않고 바로 시작합니다. */
            kick(0L);
        }

        @Override
        public void onDestroy() {
            destroyed = true;
            try {
                handler.removeCallbacksAndMessages(null);
                if (scene != null) scene.release();
                WpLog.step("engine", "onDestroy (게시 " + posts + "장 · 잠금실패 " + lockFails + "회)");
            } catch (Throwable ignored) { }
            super.onDestroy();
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            super.onVisibilityChanged(visible);
            this.visible = visible;
            if (visible) {
                WpLog.step("engine", "보임 (게시 " + posts + "장)");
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
        }

        @Override
        public void onTouchEvent(MotionEvent event) {
            try {
                int action = event.getActionMasked();
                if (action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_UP
                        || action == MotionEvent.ACTION_POINTER_DOWN) {
                    play();
                }
            } catch (Throwable t) {
                WpLog.e("engine", "터치 처리 실패", t);
            }
            super.onTouchEvent(event);
        }

        @Override
        public android.os.Bundle onCommand(String action, int x, int y, int z,
                                           android.os.Bundle extras, boolean resultRequested) {
            /* 일부 런처는 터치 대신 이 명령을 보냅니다 */
            if (action != null && (action.contains("tap") || action.contains("longPress")
                    || "android.wallpaper.tap".equals(action))) {
                play();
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
            float dt = lastTickAt == 0L ? 0.016f : Math.min(0.12f, (now - lastTickAt) / 1000f);
            lastTickAt = now;
            try {
                long wall = System.currentTimeMillis();
                if (wall - lastCfgCheckAt > 2000L) {
                    lastCfgCheckAt = wall;
                    WallpaperConfig fresh = Store.config(ctx);
                    StringLife freshLife = Store.life(ctx, wall);
                    boolean lifeChanged = life == null || freshLife.setAt != life.setAt
                            || freshLife.lifeMs != life.lifeMs;
                    if (scene == null) scene = new RacketScene(fresh);
                    else scene.setConfig(fresh);
                    cfg = fresh;
                    life = freshLife;
                    if (lifeChanged && scene != null) scene.art().setStringLife(0f, false, life.setAt);
                }
                if (scene == null) scene = new RacketScene(cfg);
                scene.setDensity(density);
                scene.advance(dt);
                autoShow(now);
                drawFrame(dt, System.currentTimeMillis());
            } catch (Throwable t) {
                WpLog.e("engine", "tick 실패", t);
                safeFrame(t);
            } finally {
                /* 어떤 일이 있어도 다음 프레임을 예약합니다 — 이것이 v2 의 핵심입니다 */
                if (!destroyed) {
                    long gap = 66L;
                    try {
                        if (!visible) gap = 250L;
                        else if (scene != null && scene.motion() != null && scene.motion().active()) gap = 33L;
                    } catch (Throwable ignored) { }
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

        private void drawFrame(float dt, long wall) {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null) return;
            Canvas c = null;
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

        /* 끊어진 거트 안내 배지 — 처음 끊어진 순간과, 끊어진 상태에서 터치했을 때 */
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
                String head = "거트가 끊어졌어요";
                String sub = "셔틀릭스에서 새 거트로 교체해 주세요";
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
                p.setTextAlign(Paint.Align.CENTER);
                p.setTextSize(14f * d);
                float tw = p.measureText(sub);
                float pad = 14f * d;
                float bw = Math.min(w - 24f * d, Math.max(tw, p.measureText(head)) + pad * 2f);
                float bh = 54f * d;
                float cx = w * 0.5f;
                float cy = h * 0.82f;
                Rect box = new Rect((int) (cx - bw / 2f), (int) (cy - bh / 2f),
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
                p.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
                c.drawText(head, cx + 6f * d, cy - 3f * d, p);
                p.setTypeface(Typeface.DEFAULT);
                p.setTextSize(10.5f * d);
                p.setColor(0xB8CCD8DE);
                c.drawText(sub, cx + 6f * d, cy + 13f * d, p);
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
