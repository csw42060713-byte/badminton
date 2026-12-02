/*
 * ShuttlixWallpaperService — 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면)
 *
 *  어두운 스튜디오 위에 내가 고른 커스텀 라켓이 천천히 떠 있고,
 *  바탕화면을 톡 치면 그 자리에서 불꽃·얼음·번개 셔틀콕 임팩트가 터집니다.
 *
 *  · 색은 WallpaperStore(SharedPreferences)에서 읽습니다 — 웹앱의 '📱 폰 바탕화면으로
 *    설정하기' 가 넘긴 값이 그대로 반영되고, 떠 있는 동안 값이 바뀌면 다시 읽습니다.
 *  · 프레임은 16ms 간격(60fps)으로 그리고, 배경(그라데이션·조명·바닥)은 화면 크기가
 *    바뀔 때 한 번만 비트맵에 구워 매 프레임 다시 만들지 않습니다.
 *  · lockHardwareCanvas(하드웨어 가속)로 그리고, 안 되는 기기는 lockCanvas 로 물러납니다.
 *
 *  bm-v1.117.0 — 실기기 제보 3건 수정
 *   ① 터치가 스매시로 안 이어지던 문제: 런처(삼성 One UI 등)는 onTouchEvent 대신
 *      onCommand("android.wallpaper.tap") 로 터치를 보냅니다. 두 길을 모두 받고
 *      120ms 짧은 중복 방지를 둡니다.
 *   ② 고른 터치 동작(tapAction) — smash(스매시 스윙) · spin(라켓 돌리기) · both(번갈아).
 *   ③ 색이 안 바뀌던 문제: onVisibilityChanged(true) 와 1초마다 저장값을 다시 읽습니다.
 */
package io.github.csw42060713_byte.badminton;

import android.app.WallpaperManager;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.Random;

public class ShuttlixWallpaperService extends WallpaperService {

    /* 프레임 간격 — 60fps(16ms) 목표 */
    private static final long FRAME_MS = 16L;

    private static int withAlpha(int color, int a) {
        return (color & 0x00FFFFFF) | ((a & 0xFF) << 24);
    }

    private static int mix(int a, int b, float t) {
        if (t < 0f) t = 0f;
        if (t > 1f) t = 1f;
        int ar = (a >> 16) & 0xFF, ag = (a >> 8) & 0xFF, ab = a & 0xFF, aa = (a >>> 24) & 0xFF;
        int br = (b >> 16) & 0xFF, bg = (b >> 8) & 0xFF, bb = b & 0xFF, ba = (b >>> 24) & 0xFF;
        int r = (int) (ar + (br - ar) * t);
        int g = (int) (ag + (bg - ag) * t);
        int bl = (int) (ab + (bb - ab) * t);
        int al = (int) (aa + (ba - aa) * t);
        return (al << 24) | (r << 16) | (g << 8) | bl;
    }

    static int lighten(int c, float t) { return mix(c, 0xFFFFFFFF, t); }

    static int darken(int c, float t) { return mix(c, 0xFF000000, t); }

    /* ---------- 스매시 스윙 · 이징 (bm-v1.117.0) ---------- */
    /* 스매시 스윙 각도 — 뒤로 감았다가(0.26) 내려치고(0.52) 제자리로 */
    static float smashAngle(float p) {
        if (p < 0.26f) return -46f * easeOut(p / 0.26f);
        if (p < 0.52f) return -46f + 72f * easeIn((p - 0.26f) / 0.26f);
        return 26f * (1f - easeInOut((p - 0.52f) / 0.48f));
    }

    static float easeOut(float k) {
        if (k < 0f) k = 0f;
        if (k > 1f) k = 1f;
        return 1f - (1f - k) * (1f - k);
    }

    static float easeIn(float k) {
        if (k < 0f) k = 0f;
        if (k > 1f) k = 1f;
        return k * k;
    }

    static float easeInOut(float k) {
        if (k < 0f) k = 0f;
        if (k > 1f) k = 1f;
        return k < 0.5f ? 2f * k * k : 1f - 2f * (1f - k) * (1f - k);
    }

    /* 별 하나 — 중심(cx, cy), 바깥 반지름 r, 안쪽 r2, 꼭짓점 n개 */
    static void starPath(Path p, float cx, float cy, float r, float r2, int n) {
        for (int i = 0; i < n * 2; i++) {
            double a = -Math.PI / 2.0 + Math.PI * i / n;
            float rr = (i % 2 == 0) ? r : r2;
            float x = cx + (float) Math.cos(a) * rr;
            float y = cy + (float) Math.sin(a) * rr;
            if (i == 0) p.moveTo(x, y);
            else p.lineTo(x, y);
        }
        p.close();
    }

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
        private boolean paintsReady = false;
        /* bm-v1.127.0 — 설정 미리보기와 같은 화가(왕관·날개·오라·참·투톤 그립까지 같은 코드) */
        private WallpaperArt art = new WallpaperArt(null);
        /* 이번 프레임의 헤드 정타 화면 좌표 — 스매시 셔틀콕이 여기서 튀어나갑니다 */
        private float headX = 0f, headY = 0f;
        /* 이번 프레임의 위·아래 여백(mm) — 스윙 궤적을 그릴 때 씁니다 */
        private float padTopMm = 0f, padBotMm = 0f;

        private long startedAt = 0L;
        private long lastFrameAt = 0L;
        private float t = 0f;
        private float xOffset = 0.5f;

        /* ---- 설정 다시 읽기(bm-v1.117.0) — 색이 안 바뀌는 문제의 안전장치 ---- */
        private long loadedUpdatedAt = -1L;
        private int frames = 0;

        /* ---- 터치 동작(bm-v1.117.0) ---- */
        private static final int ACT_NONE = 0, ACT_SMASH = 1, ACT_SPIN = 2;
        private static final long TAP_DEDUP_MS = 120L;   /* onTouchEvent + onCommand 중복 방지 */
        private int actKind = ACT_NONE;
        private float actAge = 0f;
        private float actDur = 0.62f;
        private float actSign = 1f;
        private int tapCount = 0;
        private long lastTapAt = -1000L;
        /* 스매시 임팩트는 스윙이 공에 닿는 순간(약 180ms 뒤)에 터뜨립니다 */
        private boolean impactPending = false;
        private long impactAt = 0L;
        private float impactX = 0f, impactY = 0f;

        /* ---- 화면에 그리는 도구 ---- */
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint glowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

        private Paint framePaint, rimPaint, innerRimPaint, stringPaint, jointPaint,
                shaftPaint, conePaint, gripPaint, wrapPaint, capPaint, stencilPaint,
                accentPaint, prismPaint, ringPaint, motePaint, linePaint, shadowPaint;

        private final Path headPath = new Path();
        private final Path shaftPath = new Path();
        private final Path conePath = new Path();
        private final Path scratch = new Path();
        private final RectF rect = new RectF();
        private final Matrix matrix = new Matrix();

        /* ---- 임팩트 파티클 ---- */
        private static final int MAX_P = 260;
        private final float[] pX = new float[MAX_P];
        private final float[] pY = new float[MAX_P];
        private final float[] pVX = new float[MAX_P];
        private final float[] pVY = new float[MAX_P];
        private final float[] pLife = new float[MAX_P];
        private final float[] pMax = new float[MAX_P];
        private final float[] pSize = new float[MAX_P];
        private final float[] pGrav = new float[MAX_P];
        private final int[] pCol = new int[MAX_P];

        /* ---- 충격 링 ---- */
        private static final int MAX_R = 6;
        private final float[] rX = new float[MAX_R];
        private final float[] rY = new float[MAX_R];
        private final float[] rAge = new float[MAX_R];
        private final float[] rMaxR = new float[MAX_R];
        private final int[] rCol = new int[MAX_R];

        /* ---- 날아가는 셔틀콕 ---- */
        private static final int MAX_S = 8;
        private final float[] sX = new float[MAX_S];
        private final float[] sY = new float[MAX_S];
        private final float[] sVX = new float[MAX_S];
        private final float[] sVY = new float[MAX_S];
        private final float[] sRot = new float[MAX_S];
        private final float[] sAge = new float[MAX_S];
        private final int[] sCol = new int[MAX_S];
        private final float[] sSize = new float[MAX_S];
        private int sSlot = 0;

        /* ---- 떠다니는 먼지 ---- */
        private static final int MOTES = 26;
        private final float[] mX = new float[MOTES];
        private final float[] mY = new float[MOTES];
        private final float[] mV = new float[MOTES];
        private final float[] mS = new float[MOTES];
        private final float[] mP = new float[MOTES];

        private final Runnable ticker = new Runnable() {
            @Override
            public void run() {
                if (!visible) return;
                long frameStart = SystemClock.uptimeMillis();
                draw();
                long spent = SystemClock.uptimeMillis() - frameStart;
                long delay = FRAME_MS - spent;
                if (delay < 1) delay = 1;
                handler.postDelayed(this, delay);
            }
        };

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            setTouchEventsEnabled(true);
            setOffsetNotificationsEnabled(true);
            density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 2f;
            startedAt = SystemClock.uptimeMillis();
            cfg = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            WallpaperStore.prefs(ShuttlixWallpaperService.this)
                    .registerOnSharedPreferenceChangeListener(this);
            initMotes();
            for (int i = 0; i < MAX_P; i++) pLife[i] = 0f;
            for (int i = 0; i < MAX_R; i++) rAge[i] = 1f;
            for (int i = 0; i < MAX_S; i++) { sAge[i] = 1f; sSize[i] = 1f; }
        }

        @Override
        public void onDestroy() {
            handler.removeCallbacks(ticker);
            try {
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .unregisterOnSharedPreferenceChangeListener(this);
            } catch (RuntimeException ignored) {
            }
            recycle();
            super.onDestroy();
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            visible = v;
            handler.removeCallbacks(ticker);
            if (v) {
                /* 홈으로 나갔다 돌아올 때마다 최신 설정을 다시 읽습니다
                 * (웹앱에서 색을 바꾸고 다시 들어와도 바로 반영) */
                reloadConfig();
                lastFrameAt = 0L;
                handler.post(ticker);
            }
        }

        private void reloadConfig() {
            WallpaperConfig next = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            cfg = next;
            art.setConfig(next);
            paintsReady = false;
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            w = width;
            h = height;
            buildBackground();
            paintsReady = false;
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            visible = false;
            handler.removeCallbacks(ticker);
            recycle();
            super.onSurfaceDestroyed(holder);
        }

        @Override
        public void onOffsetsChanged(float offsetX, float offsetY, float stepX, float stepY,
                                     int pixelsX, int pixelsY) {
            super.onOffsetsChanged(offsetX, offsetY, stepX, stepY, pixelsX, pixelsY);
            xOffset = offsetX;
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
            if (WallpaperStore.KEY_CONFIG.equals(key)) {
                cfg = WallpaperConfig.parse(prefs.getString(key, null));
                art.setConfig(cfg);
                loadedUpdatedAt = prefs.getLong(WallpaperStore.KEY_UPDATED, 0L);
                paintsReady = false;
            }
        }

        /* bm-v1.117.0 — 터치 길 ① 직접 터치를 받는 기기 */
        @Override
        public void onTouchEvent(MotionEvent event) {
            int a = event.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) {
                onTap(event.getX(), event.getY(), false);
            } else if (a == MotionEvent.ACTION_MOVE || a == MotionEvent.ACTION_UP) {
                /* 드래그 중인 손가락이 계속 찍히지 않게 — 아래 onCommand 길과 겹쳐도 한 번만 */
            }
            super.onTouchEvent(event);
        }

        /* bm-v1.117.0 — 터치 길 ② 런처가 명령으로 보내는 터치
         *  삼성 One UI·픽셀 런처 등은 WallpaperManager.COMMAND_TAP("android.wallpaper.tap")
         *  으로만 터치를 전달합니다. 이 길이 없어서 '눌러도 스매시가 안 나갔다'는 제보가 있었습니다. */
        @Override
        public Bundle onCommand(String action, int x, int y, int z, Bundle extras, boolean resultRequested) {
            if (WallpaperManager.COMMAND_TAP.equals(action)) {
                onTap(x, y, false);
            } else if (WallpaperManager.COMMAND_SECONDARY_TAP.equals(action)) {
                /* 길게 누르기 — 고른 동작의 반대(스매시 ↔ 돌리기)를 한 번 보여 줍니다 */
                onTap(x, y, true);
            } else if (WallpaperManager.COMMAND_DROP.equals(action)) {
                onTap(x, y, false);
            }
            return super.onCommand(action, x, y, z, extras, resultRequested);
        }

        /* 한 번의 터치 — 120ms 안에 두 길로 겹쳐 와도 한 번만 반응합니다 */
        private void onTap(float x, float y, boolean secondary) {
            long now = SystemClock.uptimeMillis();
            if (now - lastTapAt < TAP_DEDUP_MS) return;
            lastTapAt = now;
            tapCount++;
            if (x < 0f || y < 0f || (w > 0 && x > w) || (h > 0 && y > h)) {
                x = w * 0.5f;
                y = h * 0.42f;
            }

            String pick = cfg.tapAction;
            int kind;
            if (WallpaperConfig.TAP_SPIN.equals(pick)) {
                kind = ACT_SPIN;
            } else if (WallpaperConfig.TAP_BOTH.equals(pick)) {
                kind = (tapCount % 2 == 0) ? ACT_SPIN : ACT_SMASH;
            } else {
                kind = ACT_SMASH;
            }
            if (secondary) kind = (kind == ACT_SPIN) ? ACT_SMASH : ACT_SPIN;
            startAction(kind, x, y);
        }

        private void startAction(int kind, float x, float y) {
            actKind = kind;
            actAge = 0f;
            actSign = (tapCount % 2 == 0) ? -1f : 1f;
            if (kind == ACT_SMASH) {
                actDur = 0.62f;
                impactPending = true;
                impactAt = SystemClock.uptimeMillis() + 180L;
                impactX = x;
                impactY = y;
            } else {
                actDur = 0.78f;
                impactPending = false;
                int col = cfg.effectColor == 0 ? 0xFFE8F5C8 : cfg.effectColor;
                float big = Math.min(w, h) * 0.40f;
                spawnRing(x, y, withAlpha(col, 215), big);
                spawnRing(x, y, withAlpha(lighten(col, 0.4f), 190), big * 0.66f);
                spawnRing(x, y, withAlpha(0xFFFFFFFF, 160), big * 0.32f);
                /* bm-v1.127.0 — 돌리기에서도 셔틀콕이 함께 날아 눈에 띄게 */
                spawnShuttle(x, y, rnd.nextFloat() < 0.5f ? -1f : 1f, false);
                for (int i = 0; i < MAX_S; i++) if (sSize[i] == 0f) sSize[i] = 1f;
            }
        }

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
            if (bg != null) bg.recycle();
            bg = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bg);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

            /* 위아래로 깊어지는 스튜디오 벽 */
            p.setShader(new LinearGradient(0f, 0f, 0f, h,
                    new int[]{0xFF070A0E, 0xFF101A20, 0xFF0A1216, 0xFF04070A},
                    new float[]{0f, 0.38f, 0.72f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0f, 0f, w, h, p);

            /* 위쪽 키 라이트 */
            p.setShader(new RadialGradient(w * 0.5f, h * 0.16f, w * 0.98f,
                    new int[]{0x3A2E5060, 0x10203040, 0x00000000},
                    new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0f, 0f, w, h * 0.7f, p);

            /* 바닥 스포트라이트 풀 */
            float poolY = h * 0.79f;
            p.setShader(new RadialGradient(w * 0.5f, poolY, w * 0.72f,
                    new int[]{0x3A86B8D8, 0x143A5A6E, 0x00000000},
                    new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0f, h * 0.5f, w, h, p);

            /* 바닥 반사 원 + 얇은 링 */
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

            /* 바닥으로 모이는 옅은 선(스튜디오 바닥 결) */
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

            /* 가장자리 비네팅 */
            p.setStyle(Paint.Style.FILL);
            p.setShader(new RadialGradient(w * 0.5f, h * 0.46f, Math.max(w, h) * 0.78f,
                    new int[]{0x00000000, 0x22000000, 0x88000000},
                    new float[]{0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0f, 0f, w, h, p);
            p.setShader(null);
        }

        /* ============================================================
         * 그리기 도구 — 색이 바뀔 때 한 번 만듭니다
         * ============================================================ */
        private void ensurePaints() {
            if (paintsReady) return;

            WallpaperConfig k = cfg;
            art.setConfig(k);

            framePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            framePaint.setStyle(Paint.Style.STROKE);
            framePaint.setStrokeWidth(k.hoop * 1.12f);
            framePaint.setShader(new LinearGradient(-k.rx, -k.ry, k.rx * 0.9f, k.ry * 1.05f,
                    new int[]{lighten(k.frameColor, 0.58f), k.frameColor, darken(k.frameColor, 0.5f)},
                    new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));

            rimPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            rimPaint.setStyle(Paint.Style.STROKE);
            rimPaint.setStrokeWidth(1.5f);
            rimPaint.setColor(withAlpha(lighten(k.frameColor, 0.72f), 150));

            innerRimPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            innerRimPaint.setStyle(Paint.Style.STROKE);
            innerRimPaint.setStrokeWidth(1.8f);
            innerRimPaint.setColor(withAlpha(darken(k.frameColor, 0.62f), 150));

            stringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            stringPaint.setStyle(Paint.Style.STROKE);
            stringPaint.setStrokeWidth(0.85f);
            stringPaint.setColor(withAlpha(k.stringColor, 165));

            jointPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            jointPaint.setStyle(Paint.Style.FILL);
            jointPaint.setColor(darken(k.frameColor, 0.28f));

            shaftPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            shaftPaint.setStyle(Paint.Style.FILL);
            shaftPaint.setShader(new LinearGradient(-k.shaftR, 0f, k.shaftR, 0f,
                    new int[]{darken(k.frameColor, 0.42f), lighten(k.frameColor, 0.42f),
                            darken(k.frameColor, 0.5f)},
                    new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));

            conePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            conePaint.setStyle(Paint.Style.FILL);
            conePaint.setShader(new LinearGradient(-k.gripR, 0f, k.gripR, 0f,
                    new int[]{darken(k.frameColor, 0.55f), lighten(k.frameColor, 0.2f),
                            darken(k.frameColor, 0.6f)},
                    new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));

            gripPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            gripPaint.setStyle(Paint.Style.FILL);
            gripPaint.setShader(new LinearGradient(-k.gripR, 0f, k.gripR, 0f,
                    new int[]{lighten(k.gripColor, 0.3f), k.gripColor, darken(k.gripColor, 0.45f)},
                    new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));

            wrapPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            wrapPaint.setStyle(Paint.Style.STROKE);
            wrapPaint.setStrokeWidth(1.1f);
            wrapPaint.setColor(k.gripColor2 != 0
                    ? withAlpha(k.gripColor2, 165)
                    : withAlpha(darken(k.gripColor, 0.45f), 130));

            capPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            capPaint.setStyle(Paint.Style.FILL);
            capPaint.setColor(darken(k.gripColor, 0.55f));

            stencilPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            stencilPaint.setStyle(Paint.Style.FILL);
            stencilPaint.setColor(withAlpha(k.stencilColor, 78));

            accentPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            accentPaint.setStyle(Paint.Style.STROKE);
            accentPaint.setStrokeWidth(2f);
            accentPaint.setColor(withAlpha(k.effectColor, 150));

            prismPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            prismPaint.setStyle(Paint.Style.STROKE);
            prismPaint.setStrokeWidth(2.4f);

            linePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            linePaint.setStyle(Paint.Style.STROKE);
            linePaint.setStrokeWidth(1.2f);
            linePaint.setColor(withAlpha(k.effectColor, 160));

            shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            shadowPaint.setColorFilter(new PorterDuffColorFilter(0xFF000000, PorterDuff.Mode.SRC_IN));

            ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            ringPaint.setStyle(Paint.Style.STROKE);

            motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            motePaint.setStyle(Paint.Style.FILL);

            /* 터치 임팩트 색 — 라켓 효과를 그대로 따라갑니다 */
            int kind = k.impactKind();
            int glowCol;
            if (kind == 1) glowCol = 0xFFFF6A1E;
            else if (kind == 2) glowCol = 0xFFA9E8FF;
            else if (kind == 3) glowCol = 0xFF8FD0FF;
            else glowCol = 0xFFE8F5C8;

            if (glow == null) glow = buildGlowSprite();
            glowPaint.setColorFilter(new PorterDuffColorFilter(
                    glowCol & 0x00FFFFFF, PorterDuff.Mode.SRC_IN));
            glowPaint.setAlpha(90);

            headPath.reset();
            float irx = k.rx - k.hoop * 0.78f;
            float iry = k.ry - k.hoop * 0.78f;
            headPath.addOval(new RectF(-irx, -iry, irx, iry), Path.Direction.CW);

            paintsReady = true;
        }

        private Bitmap buildGlowSprite() {
            int n = 96;
            Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setShader(new RadialGradient(n / 2f, n / 2f, n / 2f,
                    new int[]{0xFFFFFFFF, 0xB0FFFFFF, 0x30FFFFFF, 0x00FFFFFF},
                    new float[]{0f, 0.32f, 0.65f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(n / 2f, n / 2f, n / 2f, p);
            return b;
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

            /* 터치 동작 진행 */
            if (actKind != ACT_NONE) {
                actAge += dt;
                if (actAge >= actDur) {
                    actKind = ACT_NONE;
                    actAge = 0f;
                }
            }
            if (impactPending && now >= impactAt) {
                impactPending = false;
                /* 헤드 정타 지점에서 터뜨립니다 — 손가락 위치는 작은 물결로만 */
                float hx = headX, hy = headY;
                if (hx <= 0f || hy <= 0f) { hx = impactX; hy = impactY; }
                spawnImpact(hx, hy, impactX, impactY);
                for (int i = 0; i < MAX_S; i++) if (sSize[i] == 0f) sSize[i] = 1f;
            }

            if (bg == null || bg.getWidth() != w || bg.getHeight() != h) buildBackground();
            ensurePaints();

            Canvas c = null;
            try {
                c = holder.lockHardwareCanvas();
            } catch (RuntimeException e) {
                c = null;
            }
            if (c == null) {
                try {
                    c = holder.lockCanvas();
                } catch (RuntimeException e) {
                    return;
                }
            }
            if (c == null) return;
            try {
                render(c, dt);
            } catch (RuntimeException e) {
                /* 한 프레임이 실패해도 배경화면은 계속 떠 있어야 합니다 */
            } finally {
                try {
                    holder.unlockCanvasAndPost(c);
                } catch (RuntimeException ignored) {
                }
            }
        }

        private void render(Canvas c, float dt) {
            c.drawColor(0xFF04060A);
            if (bg != null) c.drawBitmap(bg, 0f, 0f, null);

            drawMotes(c, dt);

            /* 라켓 배치 — 화면 높이의 62%, 넓이도 넘지 않게
             *  bm-v1.127.0 — 왕관(위)·참(아래)까지 잘리지 않게 여백을 넣어 배율을 잡습니다. */
            float padTop = WallpaperArt.topPad(cfg);
            float padBot = WallpaperArt.bottomPad(cfg);
            padTopMm = padTop;
            padBotMm = padBot;
            float span = cfg.totalLength() + padTop + padBot;
            float scale = h * 0.62f / span;
            float wide = w * 0.86f / (2f * art.halfWidth());
            if (scale > wide) scale = wide;

            float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
            float cy = h * 0.46f;
            float bob = (float) Math.sin(t * 0.85f) * 7f * density;
            float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

            drawContactShadow(c, cx, cy, scale, bob);

            /* 정타 지점(헤드 가운데)의 화면 좌표 — 스윙으로 라켓이 기울어도
             *  셔틀콕은 '맞는 순간의 헤드'에서 나가야 해서 스윙 각도로 함께 돌려 둡니다. */
            float gy0 = cfg.ry + (cfg.shaftLen + cfg.gripLen) / 2f;
            float swingNow = (actKind == ACT_SMASH && actAge > 0f)
                    ? smashAngle(Math.min(1f, actAge / actDur)) * actSign : 0f;
            double rad = Math.toRadians(swingNow);
            float headLocalY = -(cfg.shaftLen + cfg.gripLen) / 2f + (padTop - padBot) / 2f;
            float hx = 0f + (float) (Math.cos(rad) * 0f - Math.sin(rad) * (headLocalY - gy0));
            float hy = gy0 + (float) (Math.sin(rad) * 0f + Math.cos(rad) * (headLocalY - gy0));
            headX = cx + hx * scale;
            headY = cy + bob + hy * scale;

            float act = actKind == ACT_NONE ? 0f : Math.min(1f, actAge / actDur);

            c.save();
            c.translate(cx, cy + bob);
            c.rotate(tilt);
            c.scale(scale, scale);
            c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + (padTop - padBot) / 2f);   /* 라켓 가운데가 원점 */

            if (actKind == ACT_SPIN && act > 0f) {
                drawSpin(c, act * actSign);
            } else if (actKind == ACT_SMASH && act > 0f) {
                /* 그립 끝을 축으로 크게 휘두르는 스매시 스윙 (bm-v1.127.0 — 잔상·궤적 강화) */
                float gy = cfg.ry + (cfg.shaftLen + cfg.gripLen) / 2f;
                /* ① 하얀 스윙 궤적 — 헤드가 지나온 호 */
                drawSwingArc(c, gy, act);
                /* ② 라켓 잔상 두 장 — 스윙 방향 뒤쪽으로 옅게 */
                for (int gi = 2; gi >= 1; gi--) {
                    float past = Math.max(0f, act - gi * 0.05f);
                    c.save();
                    c.translate(0f, gy);
                    c.rotate(smashAngle(past) * actSign);
                    c.translate(0f, -gy);
                    c.saveLayerAlpha(-art.halfWidth() * 1.2f, -cfg.ry * 2.4f,
                            art.halfWidth() * 1.2f, cfg.ry + cfg.shaftLen + cfg.gripLen + 40f,
                            gi == 2 ? 34 : 66);
                    drawRacket(c);
                    c.restore();
                    c.restore();
                }
                c.translate(0f, gy);
                c.rotate(smashAngle(act) * actSign);
                c.translate(0f, -gy);
                drawEffectsBehind(c);
                drawRacket(c);
                drawEffectsFront(c);
            } else {
                drawEffectsBehind(c);
                drawRacket(c);
                drawEffectsFront(c);
            }
            c.restore();

            updateRings(c, dt);
            updateParticles(c, dt);
            updateShuttles(c, dt);
        }

        /* ---------- 스윙 궤적 — 헤드가 지나온 하얀 호 ---------- */
        private void drawSwingArc(Canvas c, float gy, float act) {
            float headLocalY = -(cfg.shaftLen + cfg.gripLen) / 2f + (padTopMm - padBotMm) / 2f;
            float radius = Math.abs(gy - headLocalY);
            if (!(radius > 1f)) return;
            float now = smashAngle(act) * actSign;
            float before = smashAngle(Math.max(0f, act - 0.16f)) * actSign;
            float a0 = Math.min(now, before), a1 = Math.max(now, before);
            if (a1 - a0 < 2f) return;
            rect.set(-radius, gy - radius, radius, gy + radius);
            /* 캔버스 각도는 +x 축 기준 — 헤드는 위(-90°)에 있습니다 */
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeWidth(Math.max(1.5f, cfg.hoop * 0.9f) * (1f - act * 0.4f));
            ringPaint.setColor(withAlpha(0xFFFFFFFF, (int) (120 * (1f - act))));
            c.drawArc(rect, -90f + a0, a1 - a0, false, ringPaint);
            ringPaint.setStrokeWidth(1.4f);
            ringPaint.setColor(withAlpha(0xFFEAF6FF, (int) (180 * (1f - act))));
            c.drawArc(rect, -90f + a0, a1 - a0, false, ringPaint);
        }

        /* ---------- 라켓 돌리기 — 360° 회전 + 빛나는 잔상 ---------- */
        private void drawSpin(Canvas c, float p) {
            float a = 360f * easeInOut(p);
            /* 잔상 두 장 — saveLayerAlpha 로 옅게 겹칩니다 */
            for (int i = 2; i >= 1; i--) {
                float pa = a - i * 24f * (p >= 0f ? 1f : -1f);
                int alpha = i == 2 ? 30 : 58;
                c.save();
                c.rotate(pa);
                c.saveLayerAlpha(-260f, -400f, 260f, 900f, alpha);
                drawRacket(c);
                c.restore();
                c.restore();
            }
            c.rotate(a);
            glowPaint.setAlpha(120);
            float gr = cfg.ry * 1.7f;
            rect.set(-gr, -gr * 1.15f, gr, gr * 1.15f);
            if (glow != null) c.drawBitmap(glow, null, rect, glowPaint);
            drawEffectsBehind(c);
            drawRacket(c);
            drawEffectsFront(c);
        }

        /* ---------- 바닥 그림자 ---------- */
        private void drawContactShadow(Canvas c, float cx, float cy, float scale, float bob) {
            if (glow == null) return;
            float bottom = cy + bob + (cfg.totalLength() / 2f + 14f) * scale;  /* 그립 끝 바로 아래 바닥 */
            float rw = cfg.rx * scale * 1.15f;
            rect.set(cx - rw, bottom - rw * 0.26f, cx + rw, bottom + rw * 0.26f);
            shadowPaint.setAlpha(120);
            c.drawBitmap(glow, null, rect, shadowPaint);
        }

        /* ---------- 라켓 · 효과 (bm-v1.127.0) ----------
         *  이제 그림은 WallpaperArt 한 곳에서만 그립니다 — 앱 설정 미리보기와 **같은 코드**라
         *  바탕화면과 미리보기가 어긋나지 않습니다. 여기서는 시간(t)만 넘깁니다. */
        private void drawRacket(Canvas c) {
            art.drawRacket(c, t);
        }

        private void drawEffectsBehind(Canvas c) {
            art.drawBehind(c, t);
        }

        private void drawEffectsFront(Canvas c) {
            art.drawFront(c, t);
        }

        /* ============================================================
         * 터치 임팩트 (bm-v1.127.0)
         *  · 스매시는 **헤드 정타 지점**에서 터집니다 — 손가락 위치가 아니라 라켓이 공을 맞는 자리.
         *  · 셔틀콕은 깃·코르크·빛 꼬리를 달고 화면을 가로질러 크게 날아갑니다.
         * ============================================================ */
        private void spawnImpact(float hx, float hy, float tapX, float tapY) {
            int[] cols = cfg.impactColors();

            /* ① 헤드에서 사방으로 튀는 불티 — 개수·속도·크기를 키워 확실히 보이게 */
            int n = 46;
            for (int i = 0; i < n; i++) {
                int slot = -1;
                for (int j = 0; j < MAX_P; j++) {
                    if (pLife[j] <= 0f) { slot = j; break; }
                }
                if (slot < 0) break;
                double a = (Math.PI * 2.0) * i / n + (rnd.nextDouble() - 0.5) * 0.28;
                float speed = (420f + rnd.nextFloat() * 760f) * density;
                pX[slot] = hx;
                pY[slot] = hy;
                pVX[slot] = (float) Math.cos(a) * speed;
                pVY[slot] = (float) Math.sin(a) * speed - 140f * density;
                pGrav[slot] = 1350f * density;
                pMax[slot] = 0.55f + rnd.nextFloat() * 0.5f;
                pLife[slot] = pMax[slot];
                pSize[slot] = (2.2f + rnd.nextFloat() * 4.6f) * density;
                pCol[slot] = cols[i % cols.length];
            }

            /* ② 충격 링 — 헤드에 큰 링 두 장, 손가락 자리에 작은 물결 하나 */
            spawnRing(hx, hy, cols[1], Math.min(w, h) * 0.34f);
            spawnRing(hx, hy, cols[0], Math.min(w, h) * 0.20f);
            spawnRing(tapX, tapY, cols[2], Math.min(w, h) * 0.12f);

            /* ③ 셔틀콕 — 헤드 정타에서 크게 */
            float dir = rnd.nextFloat() < 0.5f ? -1f : 1f;
            spawnShuttle(hx, hy, dir, true);
        }

        /* 셔틀콕 하나 — 방향(dir)은 좌우, 크기는 스매시가 가장 큽니다 */
        private void spawnShuttle(float x, float y, float dir, boolean strong) {
            int slot = sSlot % MAX_S;
            sSlot++;
            sX[slot] = x;
            sY[slot] = y;
            sVX[slot] = dir * (strong ? 620f : 380f) * density * (0.85f + rnd.nextFloat() * 0.35f);
            sVY[slot] = -(strong ? 860f : 520f) * density * (0.85f + rnd.nextFloat() * 0.3f);
            sRot[slot] = 0f;
            sAge[slot] = 0f;
            sCol[slot] = cfg.impactColors()[0];
            sSize[slot] = strong ? 1f : 0.82f;
        }

        private void spawnRing(float x, float y, int color, float maxR) {
            for (int i = 0; i < MAX_R; i++) {
                if (rAge[i] >= 1f || rAge[i] < 0f) {
                    rX[i] = x;
                    rY[i] = y;
                    rAge[i] = 0f;
                    rMaxR[i] = maxR;
                    rCol[i] = color;
                    return;
                }
            }
        }

        private void updateRings(Canvas c, float dt) {
            for (int i = 0; i < MAX_R; i++) {
                if (rAge[i] >= 1f) continue;
                rAge[i] += dt / 0.5f;
                float p = rAge[i];
                if (p >= 1f) continue;
                float ease = 1f - (1f - p) * (1f - p);
                float radius = rMaxR[i] * ease;
                ringPaint.setStrokeWidth(Math.max(0.6f, 8f * (1f - p)) * density);
                ringPaint.setColor(withAlpha(rCol[i], (int) (185 * (1f - p))));
                c.drawCircle(rX[i], rY[i], radius, ringPaint);
                ringPaint.setStrokeWidth(Math.max(0.4f, 3.4f * (1f - p)) * density);
                ringPaint.setColor(withAlpha(0xFFFFFFFF, (int) (140 * (1f - p))));
                c.drawCircle(rX[i], rY[i], radius * 0.86f, ringPaint);
            }
        }

        private void updateParticles(Canvas c, float dt) {
            paint.setStyle(Paint.Style.FILL);
            for (int i = 0; i < MAX_P; i++) {
                if (pLife[i] <= 0f) continue;
                pLife[i] -= dt;
                if (pLife[i] <= 0f) continue;
                float drag = 1f - 2.1f * dt;
                if (drag < 0.6f) drag = 0.6f;
                pVX[i] *= drag;
                pVY[i] = pVY[i] * drag + pGrav[i] * dt;
                pX[i] += pVX[i] * dt;
                pY[i] += pVY[i] * dt;
                float ratio = pLife[i] / pMax[i];
                float radius = pSize[i] * (0.35f + 0.65f * ratio);
                /* 바깥 번짐 + 알맹이 — 불티처럼 보이게 */
                paint.setColor(withAlpha(pCol[i], (int) (70 * ratio)));
                c.drawCircle(pX[i], pY[i], radius * 2.6f, paint);
                paint.setColor(withAlpha(pCol[i], (int) (240 * ratio)));
                c.drawCircle(pX[i], pY[i], radius, paint);
            }
        }

        /* ---------- 셔틀콕 — 깃 · 코르크 · 빛나는 꼬리 ---------- */
        private void updateShuttles(Canvas c, float dt) {
            for (int i = 0; i < MAX_S; i++) {
                if (sAge[i] >= 1f) continue;
                sAge[i] += dt / 1.15f;
                if (sAge[i] >= 1f) continue;
                sVY[i] += 780f * density * dt;
                sVX[i] *= (1f - 0.85f * dt);
                sX[i] += sVX[i] * dt;
                sY[i] += sVY[i] * dt;

                float fade = 1f - sAge[i];
                float sz = 15f * density * (sSize[i] <= 0f ? 1f : sSize[i]);
                float ang = (float) Math.toDegrees(Math.atan2(sVY[i], sVX[i])) + 90f;

                /* ① 빛나는 꼬리 — 지나온 자리에 남는 잔광 */
                for (int k = 1; k <= 5; k++) {
                    float gx = sX[i] - sVX[i] * 0.018f * k;
                    float gy = sY[i] - sVY[i] * 0.018f * k;
                    float ga = (1f - k / 5.5f) * fade;
                    paint.setStyle(Paint.Style.FILL);
                    paint.setColor(withAlpha(0xFFFFFFFF, (int) (105 * ga)));
                    c.drawCircle(gx, gy, sz * 0.34f * (1f - k * 0.12f), paint);
                    paint.setColor(withAlpha(sCol[i], (int) (80 * ga)));
                    c.drawCircle(gx, gy, sz * 0.6f * (1f - k * 0.12f), paint);
                }

                c.save();
                c.translate(sX[i], sY[i]);
                c.rotate(ang);

                /* ② 깃 — 흰 깃 네 장이 부채처럼 */
                for (int f = -1; f <= 1; f++) {
                    float spread = f * 5.2f;
                    scratch.reset();
                    scratch.moveTo(0f, 2f);
                    scratch.lineTo(spread - 4.6f, sz * 0.95f);
                    scratch.lineTo(spread + 4.6f, sz * 0.95f);
                    scratch.close();
                    paint.setStyle(Paint.Style.FILL);
                    paint.setColor(withAlpha(0xFFF7FBFA, (int) (215 * fade)));
                    c.drawPath(scratch, paint);
                    paint.setStyle(Paint.Style.STROKE);
                    paint.setStrokeWidth(0.8f);
                    paint.setColor(withAlpha(0xFFD8E6E4, (int) (170 * fade)));
                    c.drawPath(scratch, paint);
                }
                /* 깃 끝 밴드 */
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(withAlpha(0xFFE8F1EF, (int) (190 * fade)));
                scratch.reset();
                scratch.moveTo(-7f, sz * 0.92f);
                scratch.lineTo(7f, sz * 0.92f);
                scratch.lineTo(6.4f, sz * 1.06f);
                scratch.lineTo(-6.4f, sz * 1.06f);
                scratch.close();
                c.drawPath(scratch, paint);

                /* ③ 코르크 — 하얀 공 + 효과 색 테 */
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(withAlpha(0xFFFFFFFF, (int) (250 * fade)));
                c.drawCircle(0f, 0f, sz * 0.30f, paint);
                paint.setColor(withAlpha(sCol[i], (int) (185 * fade)));
                c.drawCircle(0f, 0f, sz * 0.30f, paint);
                paint.setColor(withAlpha(0xFFFFFFFF, (int) (235 * fade)));
                c.drawCircle(-sz * 0.08f, -sz * 0.09f, sz * 0.15f, paint);
                c.restore();
            }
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
                motePaint.setColor(withAlpha(0xFFCFE6F2, a));
                c.drawCircle(x, y, mS[i] * density, motePaint);
            }
        }
    }
}
