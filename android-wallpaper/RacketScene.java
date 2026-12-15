/*
 * RacketScene — 바탕화면과 설정 미리보기가 **같은 그림**을 그리는 한 곳 (v2 2026-12-15)
 *
 *  · v7~v14 는 바탕화면 서비스와 설정창 미리보기가 각자 그려서 모습이 어긋났습니다.
 *  · 이제 둘 다 이 클래스만 부릅니다 — 어두운 스튜디오 배경 + 떠 있는 라켓 + 오라 + 임팩트 + 거트 수명.
 *  · 안드로이드 Canvas 만 씁니다(WebView·셰이더 파일·비트맵 에셋 없음). 배경 비트맵 하나만 크기를
 *    처음 알았을 때 한 번 굽고, 그 뒤로는 매 프레임 만들지 않습니다.
 *
 *  좌표: WallpaperArt 와 같습니다 — 라켓 헤드 가운데가 원점, 단위 mm.
 */
package com.shuttlix.wallpaper;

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

import java.util.Random;

public final class RacketScene {

    private static final int MOTES = 22;
    /** 배경 비트맵 상한 — 큰 화면에서 OOM 으로 조용히 검게 되는 것을 막습니다 */
    private static final long MAX_BG_PIXELS = 3000000L;

    private WallpaperConfig cfg;
    private final WallpaperArt art;
    private final WallpaperMotion motion = new WallpaperMotion();

    private Bitmap bg;
    private Bitmap glow;
    private int bgW = -1, bgH = -1;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();
    private final Rect src = new Rect();

    private final float[] mX = new float[MOTES];
    private final float[] mY = new float[MOTES];
    private final float[] mV = new float[MOTES];
    private final float[] mS = new float[MOTES];
    private final float[] mP = new float[MOTES];
    private final Random rnd = new Random(1203L);

    private float density = 2f;
    private float t = 0f;

    /* 화면에 그릴 상태(설정 화면이 읽어 갑니다) */
    private float wear;
    private boolean broken;

    public RacketScene(WallpaperConfig cfg) {
        this.cfg = cfg == null ? WallpaperConfig.defaults() : cfg;
        this.art = new WallpaperArt(this.cfg);
        initMotes();
    }

    public WallpaperConfig config() { return cfg; }

    public WallpaperArt art() { return art; }

    public WallpaperMotion motion() { return motion; }

    public float wear() { return wear; }

    public boolean isBroken() { return broken; }

    public void setConfig(WallpaperConfig c) {
        if (c == null) return;
        cfg = c;
        art.setConfig(c);
    }

    public void setDensity(float d) {
        if (d > 0f && !Float.isInfinite(d) && !Float.isNaN(d)) density = d;
    }

    public void advance(float dt) {
        t += dt;
        if (t > 3600f) t = 0f;      /* float 정밀도 보호(한 시간마다) */
    }

    public float time() { return t; }

    /* ============================================================
     * 그리기
     * ============================================================ */
    public void draw(Canvas c, int w, int h, float xOffset, StringLife life, long now, float dt) {
        if (c == null || w <= 0 || h <= 0) return;

        /* 거트 수명 — 이 프레임의 값 */
        if (life != null) {
            wear = life.wear(now);
            broken = life.broken(now);
        }
        art.setStringLife(wear, broken, life == null ? 20261215L : life.setAt);

        /* ① 배경 — 한 번 구워 둔 비트맵(실패하면 그라데이션 직접) */
        ensureBg(w, h);
        if (bg != null) {
            src.set(0, 0, bg.getWidth(), bg.getHeight());
            rect.set(0f, 0f, w, h);
            c.drawBitmap(bg, src, rect, null);
        } else {
            c.drawColor(0xFF070B0F);
        }

        /* ② 떠 있는 먼지·빛가루 */
        drawMotes(c, w, h);

        /* ③ 라켓 */
        float padTop = WallpaperArt.topPad(cfg);
        float padBot = WallpaperArt.bottomPad(cfg);
        float padShift = (padTop - padBot) / 2f;
        float span = cfg.totalLength() + padTop + padBot;
        if (!(span > 1f)) span = 600f;
        float scale = h * 0.62f / span;
        float wide = w * 0.86f / (2f * Math.max(1f, art.halfWidth()));
        if (scale > wide) scale = wide;
        if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) scale = 1f;

        float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
        float cy = h * 0.46f;
        float bob = (float) Math.sin(t * 0.85f) * 7f * density;
        float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

        drawContactShadow(c, cx, cy, scale, bob);

        motion.setViewport(w, h, density);
        motion.update(dt > 0f && dt < 0.2f ? dt : 1f / 30f, cfg, padShift, cx, cy + bob, scale);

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

    private final WallpaperMotion.Painter racketPainter = new WallpaperMotion.Painter() {
        @Override public void paint(Canvas c) {
            art.drawBehind(c, t);
            art.drawRacket(c, t);
            art.drawFront(c, t);
        }
    };

    /* 오라 — 라켓 뒤 빛무리 비트맵을 한 번만 만듭니다(매 프레임 RadialGradient 금지) */
    private void ensureBg(int w, int h) {
        if (bgW == w && bgH == h) return;
        bgW = w;
        bgH = h;
        releaseBg();
        if ((long) w * (long) h > MAX_BG_PIXELS) {
            /* 아주 큰 화면 — 비트맵 없이 단색+그라데이션으로만(검게 되지 않게) */
            return;
        }
        try {
            Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas bc = new Canvas(b);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setShader(new LinearGradient(0f, 0f, 0f, h,
                    new int[]{0xFF0A1116, 0xFF11202A, 0xFF05080B},
                    new float[]{0f, 0.46f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            p.setShader(null);
            /* 라켓 뒤 따뜻한 빛 — 화면 가운데 위쪽 */
            p.setShader(new RadialGradient(w * 0.5f, h * 0.42f, Math.max(w, h) * 0.52f,
                    new int[]{0x2E7FD8FF, 0x14A9C9FF, 0x00000000},
                    new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            p.setShader(null);
            /* 위/아래를 살짝 눌러 주는 비네트 */
            p.setShader(new LinearGradient(0f, 0f, 0f, h,
                    new int[]{0x55000000, 0x00000000, 0x00000000, 0x66000000},
                    new float[]{0f, 0.22f, 0.72f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            bg = b;

            /* 접지 그림자용 부드러운 원 */
            int gs = Math.max(48, Math.min(320, w / 3));
            Bitmap g = Bitmap.createBitmap(gs, gs, Bitmap.Config.ARGB_8888);
            Canvas gc = new Canvas(g);
            Paint gp = new Paint(Paint.ANTI_ALIAS_FLAG);
            gp.setShader(new RadialGradient(gs / 2f, gs / 2f, gs / 2f,
                    new int[]{0xFF000000, 0x66000000, 0x00000000},
                    new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
            gc.drawCircle(gs / 2f, gs / 2f, gs / 2f, gp);
            glow = g;
            shadowPaint.setColorFilter(new PorterDuffColorFilter(0xFF000000, PorterDuff.Mode.SRC_IN));
        } catch (Throwable tr) {
            releaseBg();
            WpLog.e("scene", "배경 비트맵 실패 — 단색으로 계속", tr);
        }
    }

    private void releaseBg() {
        if (bg != null && !bg.isRecycled()) bg.recycle();
        if (glow != null && !glow.isRecycled()) glow.recycle();
        bg = null;
        glow = null;
    }

    private void drawContactShadow(Canvas c, float cx, float cy, float scale, float bob) {
        if (glow == null || glow.isRecycled()) return;
        float bottom = cy + bob + (cfg.totalLength() / 2f + 14f) * scale;
        float rw = cfg.rx * scale * 1.25f;
        rect.set(cx - rw, bottom - rw * 0.24f, cx + rw, bottom + rw * 0.24f);
        shadowPaint.setAlpha(150);
        src.set(0, 0, glow.getWidth(), glow.getHeight());
        c.drawBitmap(glow, src, rect, shadowPaint);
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

    private void drawMotes(Canvas c, int w, int h) {
        motePaint.setStyle(Paint.Style.FILL);
        for (int i = 0; i < MOTES; i++) {
            mY[i] -= mV[i];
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

    public void release() {
        releaseBg();
    }
}
