/*
 * RacketScene — 바탕화면과 설정 미리보기가 **같은 그림**을 그리는 한 곳 (v2.2 3D-Closeup · 2026-12-22)
 *
 *  · v7~v14 는 바탕화면 서비스와 설정창 미리보기가 각자 그려서 모습이 어긋났습니다.
 *  · 이제 둘 다 이 클래스만 부릅니다.
 *  · v2.1: 배경을 앱 3D 쇼룸(js/racket3d.js)의 **어두운 에메랄드 스튜디오**로 맞췄습니다.
 *      - 배경 비트맵 : 깊은 에메랄드 그라데이션 + 라켓 뒤 민트 헤일로 + 비네트 (크기 바뀔 때 한 번)
 *      - 바닥        : 원형 스포트라이트 풀 + 가는 링 + 접지 그림자 (매 프레임, 미리 만든 셰이더만 사용)
 *      - 라켓        : WallpaperArt v2.1(캐시 비트맵) · 동작: WallpaperMotion
 *  · 안드로이드 Canvas 만 씁니다(WebView·셰이더 파일·비트맵 에셋 없음). 매 프레임 할당 0.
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

    private static final int MOTES = 12;
    /** 배경 비트맵 상한 — 큰 화면에서 OOM 으로 조용히 검게 되는 것을 막습니다 */
    private static final long MAX_BG_PIXELS = 3000000L;

    private WallpaperConfig cfg;
    private final WallpaperArt art;
    private final WallpaperMotion motion = new WallpaperMotion();

    private Bitmap bg;
    private Bitmap glow;
    private int bgW = -1, bgH = -1;
    private int bgSig = -1;
    private int bgBakes = 0;          /* 배경 비트맵을 실제로 구운 횟수 — 스와이프(xOffset)로는 증가하지 않아야 합니다 */
    private boolean breakInit = false;
    private boolean prevBroken = false;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private final Paint bgPaint = new Paint(Paint.DITHER_FLAG);   /* RGB_565 밴딩 완화 — 점묘(dither) 블릿 */
    private final Paint motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint poolPaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private final Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint ringGlowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();
    private final RectF floorRect = new RectF();
    private final Rect src = new Rect();

    /* 바닥 셰이더 — headPx(화면에서의 헤드 반지름)가 바뀔 때만 다시 만듭니다 */
    private int floorSig = -1;
    private float floorHeadPx = 0f;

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
        try {
            bgPaint.setDither(true);
        } catch (Throwable ignored) { }
        initMotes();
    }

    /** 배경 비트맵을 실제로 구운 횟수 (vc216 — 스와이프 시 재베이크 0회 검증용) */
    public int bgBakeCount() { return bgBakes; }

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
        if (dt > 0.05f) dt = 0.05f;      /* dt 급등 방지 — 스윙·셔틀콕·임팩트가 끊겨 보이지 않게 */
        t += dt;
        if (t > 3600f) t = 0f;      /* float 정밀도 보호(한 시간마다) */
        art.advance(dt);            /* 거트 끊김 임팩트 진행 */
    }

    public float time() { return t; }

    /* 거트 끊김 임팩트 — 설정 화면 버튼·엔진 setAt 변경 감지에서 즉시 호출 */
    public void triggerStringBreak() {
        art.triggerStringBreak();
        prevBroken = true;
        breakInit = true;
    }

    public void cancelStringBreak() {
        art.cancelStringBreak();
        prevBroken = false;
    }

    public boolean breakImpactActive() { return art.breakImpactActive(); }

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
        /* 정상 → 끊김으로 넘어가는 첫 프레임에 임팩트를 자동으로 터뜨립니다.
         *  (처음부터 이미 끊겨 있던 장면은 임팩트 없이 끊긴 모습만 보여 줍니다) */
        if (!breakInit) {
            breakInit = true;
            prevBroken = broken;
        } else if (broken != prevBroken) {
            if (broken) art.triggerStringBreak();
            else art.cancelStringBreak();
            prevBroken = broken;
        }
        art.setStringLife(wear, broken, life == null ? 20261215L : life.setAt);

        /* ② 라켓 배치 계산 (배경 베이크·바닥 위치에 필요하므로 먼저) */
        float padTop = WallpaperArt.topPad(cfg);
        float padBot = WallpaperArt.bottomPad(cfg);
        float padShift = (padTop - padBot) / 2f;
        float span = cfg.totalLength() + padTop + padBot;
        if (!(span > 1f)) span = 600f;
        float scale = h * 0.680f / span;
        float wide = w * 0.90f / (2f * Math.max(1f, art.halfWidth()));
        if (scale > wide) scale = wide;
        if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) scale = 1f;

        float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
        float cy = h * 0.445f;
        float bob = (float) Math.sin(t * 0.85f) * 7f * density;
        float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

        float bottomY = cy + (cfg.ry + (cfg.shaftLen + cfg.gripLen) / 2f + padShift) * scale;
        float headPx = cfg.rx * scale;
        float ringRx = headPx * 1.78f;
        float ringRy = ringRx * 0.27f;
        float floorY = bottomY + ringRy + headPx * 0.30f;
        ensureFloor(headPx);

        /* ① 배경 + 바닥 — 화면 크기·설정이 바뀔 때만 1회 베이크 (RGB_565 + dither).
         *    vc216: 스와이프(xOffset)는 배경을 다시 굽지 않습니다. 배경·바닥은 화면 가운데 고정,
         *    xOffset 패럴랙스는 위의 cx(라켓 위치)만 살짝 옮기는 것으로 처리합니다. */
        float bgCx = w * 0.5f;
        ensureBg(w, h, bgCx, cy, headPx, bottomY, ringRx, ringRy, floorY);
        if (bg != null && !bg.isRecycled()) {
            src.set(0, 0, bg.getWidth(), bg.getHeight());
            rect.set(0f, 0f, w, h);
            c.drawBitmap(bg, src, rect, bgPaint);
        } else {
            c.drawColor(0xFF070C0B);
            drawFloor(c, bgCx, bottomY, headPx, ringRx, ringRy, floorY, w, h);
        }

        /* ④ 떠 있는 먼지·빛가루 */
        drawMotes(c, w, h);

        /* ⑤ 라켓 */
        art.setScreenScale(scale);
        motion.setViewport(w, h, density);
        motion.update(dt > 0f && dt < 0.2f ? dt : 1f / 30f, cfg, padShift, cx, cy + bob, scale);

        c.save();
        try {
            c.translate(cx, cy + bob);
            c.rotate(tilt);
            c.scale(scale, scale);
            c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + padShift);
            if (art.breakImpactActive()) {
                /* 끊어지는 순간의 감쇠 진동 — 헤드를 축으로 짧고 세게 흔들립니다 */
                c.translate(art.breakShakeX(), art.breakShakeY());
                c.rotate(art.breakShakeRot());
            }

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

    /* 스튜디오 배경 + 바닥 — 오직 화면 크기 · 설정이 바뀔 때만 1번 베이크.
     *  (vc216: xOffset 스와이프는 베이크 조건에 넣지 않습니다 — 스와이프 중 재베이크 0회)
     *  ① 깊은 에메랄드 스튜디오 그라데이션  ② 라켓 뒤 민트 헤일로(예전 매 프레임 drawBehind 헤일로 포함)
     *  ③ 비네트  ④ 바닥 그늘  ⑤ 스포트라이트 풀 · 링 · 접지 그림자
     *  Bitmap.Config.RGB_565 + dither 로 만들어 소프트웨어 Canvas 의 메모리 대역폭을 절반으로 줄이고
     *  어두운 그라데이션의 계단무늬(밴딩)를 점묘로 완화합니다. */
    private void ensureBg(int w, int h, float cx, float cy, float headPx, float bottomY,
                          float ringRx, float ringRy, float floorY) {
        int sig = bgSignature();
        if (bgW == w && bgH == h && bgSig == sig) return;
        bgBakes++;
        releaseBg();
        bgW = w;
        bgH = h;
        bgSig = sig;
        if ((long) w * (long) h > MAX_BG_PIXELS) {
            /* 아주 큰 화면 — 비트맵 없이 단색(+drawFloor)으로(검게 되지 않게) */
            return;
        }
        try {
            /* 접지 그림자용 부드러운 원 — 바닥 베이크 전에 */
            if (glow == null || glow.isRecycled()) {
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
            }
            Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.RGB_565);
            Canvas bc = new Canvas(b);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
            try {
                p.setDither(true);
            } catch (Throwable ignored) { }
            /* 깔끔한 저녁빛 블랙 바탕 */
            bc.drawColor(0xFF040807);
            /* ① 깊은 에메랄드 스튜디오 그라데이션 — 앱 실측 중심 (17,28,23) · 측면 (12,25,19) · 모서리 (6,12,9) */
            p.setShader(new RadialGradient(w * 0.5f, h * 0.455f, Math.max(w, h) * 0.60f,
                    new int[]{0xFF182722, 0xFF101D18, 0xFF09110E, 0xFF040807},
                    new float[]{0f, 0.40f, 0.76f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            /* ② 라켓 뒤 민트 헤일로 — 은은하게 + 헤드 중심 헤일로(기본 효과 none 도 여기서 보입니다) */
            p.setShader(new RadialGradient(w * 0.5f, h * 0.40f, h * 0.36f,
                    new int[]{0x208FD6C8, 0x0A8FD6C8, 0x008FD6C8},
                    new float[]{0f, 0.48f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            p.setShader(new RadialGradient(cx, cy, Math.max(8f, headPx * 2.3f),
                    new int[]{0x24A8E6D2, 0x0FA8E6D2, 0x00A8E6D2},
                    new float[]{0f, 0.46f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            /* ③ 비네트 — 가장자리로 갈수록 어둡게 */
            p.setShader(new RadialGradient(w * 0.5f, h * 0.47f, Math.max(w, h) * 0.80f,
                    new int[]{0x00000000, 0x00000000, 0x74000000, 0xBC000000},
                    new float[]{0f, 0.46f, 0.80f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, 0f, w, h, p);
            /* ④ 아래쪽 바닥 그늘 */
            p.setShader(new LinearGradient(0f, h * 0.80f, 0f, h,
                    new int[]{0x00000000, 0x64000000}, new float[]{0f, 1f}, Shader.TileMode.CLAMP));
            bc.drawRect(0f, h * 0.80f, w, h, p);
            p.setShader(null);

            /* ⑤ 바닥 — 스포트라이트 풀 · 링 · 접지 그림자 (v2.2 는 매 프레임 그렸지만 이제 베이크 1번) */
            if (poolPaint.getShader() != null) {
                bc.save();
                bc.translate(cx, floorY);
                bc.scale(1f, 0.30f);
                bc.drawCircle(0f, 0f, ringRx * 1.75f, poolPaint);
                bc.restore();
            }
            floorRect.set(cx - ringRx, floorY - ringRy, cx + ringRx, floorY + ringRy);
            bc.drawOval(floorRect, ringGlowPaint);
            bc.drawOval(floorRect, ringPaint);
            if (glow != null && !glow.isRecycled()) {
                float sw = headPx * 1.05f;
                float sh = sw * 0.22f;
                rect.set(cx - sw, bottomY - sh * 0.55f, cx + sw, bottomY + sh * 0.85f);
                src.set(0, 0, glow.getWidth(), glow.getHeight());
                shadowPaint.setAlpha(150);
                bc.drawBitmap(glow, src, rect, shadowPaint);
            }
            bg = b;
        } catch (Throwable tr) {
            releaseBg();
            WpLog.e("scene", "배경 비트맵 실패 — 단색으로 계속", tr);
        }
    }

    private int bgSignature() {
        int s = 17;
        s = s * 31 + Float.floatToIntBits(cfg.rx);
        s = s * 31 + Float.floatToIntBits(cfg.ry);
        s = s * 31 + Float.floatToIntBits(cfg.hoop);
        s = s * 31 + cfg.shaftLen;
        s = s * 31 + cfg.gripLen;
        s = s * 31 + (cfg.effect == null ? 0 : cfg.effect.hashCode());
        s = s * 31 + cfg.effectColor;
        s = s * 31 + cfg.frameColor;
        s = s * 31 + cfg.accent;
        return s;
    }

    private void releaseBg() {
        if (bg != null && !bg.isRecycled()) bg.recycle();
        if (glow != null && !glow.isRecycled()) glow.recycle();
        bg = null;
        glow = null;
    }

    /* 바닥 셰이더 — 헤드 반지름(px)에 맞춰 한 번만 */
    private void ensureFloor(float headPx) {
        int sig = Math.round(headPx * 4f);
        if (sig == floorSig && floorHeadPx > 0f) return;
        floorSig = sig;
        floorHeadPx = headPx;
        try {
            float poolR = Math.max(8f, headPx * 1.78f * 1.75f);
            poolPaint.setStyle(Paint.Style.FILL);
            poolPaint.setShader(new RadialGradient(0f, 0f, poolR,
                    new int[]{0x36D6FFDC, 0x16B4F0C8, 0x068CD2B4, 0x008CD2B4},
                    new float[]{0f, 0.35f, 0.70f, 1f}, Shader.TileMode.CLAMP));
            float ringRx = Math.max(4f, headPx * 1.78f);
            float rw = Math.max(1.05f, ringRx * 0.012f);
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeWidth(rw);
            ringPaint.setColor(0x30D8FFD0);
            ringGlowPaint.setStyle(Paint.Style.STROKE);
            ringGlowPaint.setStrokeWidth(rw * 4.2f);
            ringGlowPaint.setColor(0x10D8FFD0);
        } catch (Throwable tr) {
            WpLog.e("scene", "바닥 셰이더 실패 — 바닥 없이 계속", tr);
        }
    }

    private void drawFloor(Canvas c, float cx, float bottomY, float headPx,
                           float ringRx, float ringRy, float floorY, int w, int h) {
        /* ① 스포트라이트 풀 — 가로로 넓고 세로로 납작한 타원(바닥 원근) */
        if (poolPaint.getShader() != null) {
            c.save();
            c.translate(cx, floorY);
            c.scale(1f, 0.30f);
            c.drawCircle(0f, 0f, ringRx * 1.75f, poolPaint);
            c.restore();
        }
        /* ② 링 — 가는 민트빛 원 */
        floorRect.set(cx - ringRx, floorY - ringRy, cx + ringRx, floorY + ringRy);
        c.drawOval(floorRect, ringGlowPaint);
        c.drawOval(floorRect, ringPaint);

        /* ③ 접지 그림자 — 라켓 그립 끝 아래 */
        if (glow != null && !glow.isRecycled()) {
            float sw = headPx * 1.05f;
            float sh = sw * 0.22f;
            rect.set(cx - sw, bottomY - sh * 0.55f, cx + sw, bottomY + sh * 0.85f);
            src.set(0, 0, glow.getWidth(), glow.getHeight());
            shadowPaint.setAlpha(150);
            c.drawBitmap(glow, src, rect, shadowPaint);
        }
    }

    private void initMotes() {
        for (int i = 0; i < MOTES; i++) {
            mX[i] = rnd.nextFloat();
            mY[i] = rnd.nextFloat();
            mV[i] = 0.005f + rnd.nextFloat() * 0.016f;
            mS[i] = 0.6f + rnd.nextFloat() * 1.5f;
            mP[i] = rnd.nextFloat() * 6.28f;
        }
    }

    private void drawMotes(Canvas c, int w, int h) {
        motePaint.setStyle(Paint.Style.FILL);
        motePaint.setShader(null);
        for (int i = 0; i < MOTES; i++) {
            mY[i] -= mV[i];
            if (mY[i] < -0.02f) {
                mY[i] = 1.02f;
                mX[i] = rnd.nextFloat();
            }
            float x = mX[i] * w + (float) Math.sin(t * 0.4f + mP[i]) * 14f * density;
            float y = mY[i] * h;
            int a = (int) (16 + 30 * Math.abs(Math.sin(t * 0.7f + mP[i])));
            motePaint.setColor(WallpaperArt.withAlpha(0xFFCFE6F2, a));
            c.drawCircle(x, y, mS[i] * density * 0.8f, motePaint);
        }
    }

    public void release() {
        releaseBg();
        art.release();
    }
}
