/*
 * Shuttlix — 바탕화면·설정 미리보기가 **같은 그림**을 그리게 하는 공용 화가 (v2.1 3D-Parity · 2026-12-21)
 *
 *  v2.0 은 평평한 2D 스티커 그림이라 앱의 Three.js 3D 쇼룸(js/racket3d.js)과 너무 달랐습니다.
 *  v2.1 은 앱 쇼룸의 실제 재질·조명을 Java Canvas 로 옮깁니다.
 *   · 프레임  — 외경/내경 베벨, 원통 하이라이트, 금속/오팔(프리즘)/무광 카본 트윌, 스펙큘러 아크
 *   · 그로밋  — 안쪽 테두리를 따라 도는 작은 금속 고리(빛 반사 점)
 *   · 거트    — 19×21 촘촘한 격자, 광택 코어, 안쪽 그늘, 마모·끊김(수명)
 *   · 샤프트  — 슬림 테이퍼 카본 + 은빛 스펙큘러 줄, 콘 — 은색 메탈 플레어, 포인트 링
 *   · 그립    — 나선 랩핑/타월/투톤/천공 결, 좌우 원통 음영, 각인, 메탈 엔드캡
 *   · 참      — 손잡이 끝에서 흔들리는 금속 장식
 *
 *  성능: 정적인 라켓(프레임·그립·거트·스텐치)은 **고해상도 오프스크린 캐시 비트맵**에 한 번만 굽고
 *        (슈퍼샘플링 → 안티앨리어싱), 매 프레임은 그 비트맵 한 장 + 움직이는 것(참·끊긴 줄·효과)만
 *        그립니다. 그라데이션·페인트·사각형은 전부 미리 만들어 재사용 → 매 프레임 할당 0.
 *        (캐시 생성이 실패하면 캐시 없이 직접 그리기로 안전하게 내려갑니다)
 *
 *  좌표: 라켓 **헤드 가운데가 원점(0,0)**, 단위는 mm(js/racketcustom.js BODIES 와 같은 값).
 *        위(-y)가 헤드 정수리, 아래(+y)가 그립 끝. 화면 배율은 부르는 쪽이 정합니다.
 *
 *  실존 선수·브랜드 이름은 쓰지 않습니다(색·모양만).
 */
package com.shuttlix.wallpaper;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.graphics.Typeface;

public final class WallpaperArt {

    private static final float TAU = 6.2831855f;

    /* 고해상도 오프스크린 캐시 상한 — 큰 화면에서 OOM 으로 조용히 검게 되는 것을 막습니다 */
    private static final long MAX_CACHE_PIXELS = 1900000L;
    private static final float CACHE_SS = 1.7f;

    /* 색 도구 — ShuttlixWallpaperService · 미리보기가 같이 씁니다 */
    public static int withAlpha(int color, int a) {
        return (color & 0x00FFFFFF) | ((a & 0xFF) << 24);
    }

    public static int mix(int a, int b, float t) {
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

    public static int lighten(int c, float t) { return mix(c, 0xFFFFFFFF, t); }

    public static int darken(int c, float t) { return mix(c, 0xFF000000, t); }

    /* ============================================================
     * 위·아래 여백 — 왕관은 헤드 위로, 참은 그립 아래로 삐져나갑니다.
     *  서비스와 미리보기가 같은 값으로 배율을 잡아 잘리지 않게 합니다.
     * ============================================================ */
    public static float topPad(WallpaperConfig k) {
        if (k == null) return 6f;
        return isCrown(k.effect) ? k.rx * 0.58f + 7f : 8f;
    }

    public static float bottomPad(WallpaperConfig k) {
        if (k == null) return 6f;
        return hasCharm(k) ? 86f : 8f;
    }

    private static boolean isCrown(String fx) {
        return "celestial".equals(fx);
    }

    private static boolean hasCharm(WallpaperConfig k) {
        return k.charm != null && k.charm.length() > 0 && !"none".equals(k.charm);
    }

    /* ============================================================ */

    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private final Paint glowP = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private final Paint cacheP = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
    private final Path path = new Path();
    private final Path path2 = new Path();
    private final RectF r = new RectF();
    private final RectF r2 = new RectF();
    private final RectF sRect = new RectF();
    private final Rect srcRect = new Rect();
    private final RectF dstRect = new RectF();
    private final Matrix matrix = new Matrix();

    private WallpaperConfig k;
    private boolean crown;
    private String fx;
    private String weave;
    private String finish;
    private int fc;          /* 프레임 색 */
    private int accent;      /* 바디 포인트 색 */

    /* ---- 거트 수명 (v2 2026-12-15) ----
     *   wear 0 → 1 : 마모·장력 풀림.  broken : 줄이 실제로 끊어진 상태.
     *   seed 는 끊기는 자리(어느 줄이 어디서 끊겼는지)를 정합니다 — 라켓마다 조금씩 다르게. */
    private float wear;
    private boolean broken;
    private long seed = 20261215L;
    private final Path sPath = new Path();
    /* 끊긴 자리 — drawStringBed 가 정하고 drawBreakOverlay 가 이어 그립니다 */
    private int cutJ = 12;
    private float cutX;
    private float cutGap;

    /* ---- 미리 만들어 둔 그라데이션(매 프레임 새로 만들지 않습니다) ---- */
    private boolean shadersBuilt;
    private int stringBucket = -1;
    private LinearGradient hoopBase, hoopSheen, hoopRim, hoopInner, shaftSh, coneSh, gripSh, grip2Sh, capSh;
    private LinearGradient celBeamSh, crownBandSh, crownSpikeSh;
    private LinearGradient[] wingFeatherSh = new LinearGradient[3];
    private RadialGradient glowHaloSh, glowFxSh, glowWarmSh, glowColdSh, charmGlowSh, pearlGlowSh;
    private RadialGradient celGlowSh, wingGlowSh, crownGlowSh, stringTintSh;
    private SweepGradient celSweepSh, prismSweepSh;
    private float glowHaloR, glowFxR, glowWarmR, glowColdR;

    /* ---- 화면 배율·캐시 ---- */
    private float screenScale = 1.2f;      /* px / mm — 부르는 쪽(RacketScene)이 알려 줍니다 */
    private Bitmap cache;
    private int cacheW, cacheH;
    private int cacheSig = -1;
    private float cacheBx, cacheTop, cacheBot;

    public void setStringLife(float wear, boolean broken, long seed) {
        if (wear < 0f) wear = 0f;
        if (wear > 1f) wear = 1f;
        this.wear = wear;
        this.broken = broken;
        this.seed = seed == 0L ? 20261215L : seed;
    }

    public float wear() { return wear; }

    public boolean isBroken() { return broken; }

    /** 화면 배율(px/mm) — 캐시 해상도를 정합니다. 많이 달라지면 캐시를 다시 굽습니다. */
    public void setScreenScale(float scale) {
        if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) return;
        if (Math.abs(scale - screenScale) > screenScale * 0.02f) {
            screenScale = scale;
            cacheSig = -1;
        }
    }

    public WallpaperArt(WallpaperConfig cfg) {
        setConfig(cfg);
    }

    public void setConfig(WallpaperConfig cfg) {
        k = cfg == null ? WallpaperConfig.defaults() : cfg;
        fx = k.effect == null ? "none" : k.effect;
        crown = isCrown(fx);
        weave = WallpaperConfig.weaveOf(k.grip);
        finish = WallpaperConfig.frameFinish(k.frame);
        fc = k.frameColor;
        accent = k.accent;
        shadersBuilt = false;
        cacheSig = -1;
    }

    public WallpaperConfig config() { return k; }

    /* ============================================================
     * 그라데이션 준비 — 설정이 바뀔 때만
     * ============================================================ */
    private void ensureShaders() {
        if (!shadersBuilt) {
            buildShaders();
            shadersBuilt = true;
        }
        int bucket = broken ? 1000 : (int) (wear * 24f);
        if (bucket != stringBucket) {
            stringBucket = bucket;
            int col = broken ? mix(k.stringColor, 0xFF9A9078, 0.60f)
                    : mix(k.stringColor, 0xFF948A70, 0.46f * wear);
            float rad = Math.max(4f, k.ry * 0.98f);
            stringTintSh = new RadialGradient(0f, 0f, rad,
                    new int[]{withAlpha(col, 9), withAlpha(col, 3), withAlpha(col, 0)},
                    new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP);
            cacheSig = -1;
        }
    }

    private void buildShaders() {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float rxc = rx + hoop * 0.01f, ryc = ry + hoop * 0.01f;
        Shader.TileMode cl = Shader.TileMode.CLAMP;

        hoopBase = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{lighten(fc, 0.42f), lighten(fc, 0.13f), fc, darken(fc, 0.36f), darken(fc, 0.60f)},
                new float[]{0f, 0.22f, 0.50f, 0.80f, 1f}, cl);
        hoopSheen = new LinearGradient(-rxc, -ryc * 1.1f, rxc * 0.9f, ryc * 0.5f,
                new int[]{withAlpha(lighten(fc, 0.82f), 122), withAlpha(lighten(fc, 0.36f), 20),
                        withAlpha(darken(fc, 0.55f), 0), withAlpha(darken(fc, 0.70f), 110)},
                new float[]{0f, 0.30f, 0.55f, 1f}, cl);
        hoopRim = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{withAlpha(lighten(fc, 0.94f), 142), withAlpha(lighten(fc, 0.40f), 30),
                        withAlpha(darken(fc, 0.72f), 160)},
                new float[]{0f, 0.48f, 1f}, cl);
        hoopInner = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{withAlpha(darken(fc, 0.55f), 195), withAlpha(darken(fc, 0.78f), 230),
                        withAlpha(darken(fc, 0.42f), 200)},
                new float[]{0f, 0.55f, 1f}, cl);

        /* 샤프트 — 앱(js/racket3d.js)의 어두운 카본 + 은빛 스펙큘러 줄 */
        float sw = k.shaftR * 1.12f;
        shaftSh = new LinearGradient(-sw, 0f, sw, 0f,
                new int[]{0xFF1A1E22, 0xFF6E787F, 0xFFE6ECEF, 0xFF808A91, 0xFF101316},
                new float[]{0f, 0.24f, 0.38f, 0.58f, 1f}, cl);

        /* 콘 — 앱과 같은 은색 메탈 플레어 */
        float gr = k.gripR;
        coneSh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{0xFF3B4349, 0xFFBFC8CE, 0xFFF6FAFC, 0xFF9DA7AE, 0xFF262B2F, 0xFF111417},
                new float[]{0f, 0.22f, 0.40f, 0.58f, 0.82f, 1f}, cl);

        /* 그립 — 좌우 원통 음영 */
        int gc = k.gripColor;
        gripSh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{lighten(gc, 0.19f), lighten(gc, 0.06f), gc, darken(gc, 0.26f), darken(gc, 0.44f)},
                new float[]{0f, 0.20f, 0.48f, 0.82f, 1f}, cl);
        int gc2 = k.gripColor2 != 0 ? k.gripColor2 : 0xFF20252B;
        grip2Sh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{lighten(gc2, 0.28f), lighten(gc2, 0.08f), gc2, darken(gc2, 0.40f), darken(gc2, 0.62f)},
                new float[]{0f, 0.20f, 0.48f, 0.82f, 1f}, cl);
        capSh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{0xFF828C93, 0xFF3D444A, 0xFF16191D, 0xFF4C545A},
                new float[]{0f, 0.30f, 0.70f, 1f}, cl);

        /* 오라 — 효과 색에 맞춘 빛무리(숨쉬는 알파는 Paint.setAlpha 로) */
        int fxc = fxColor();
        glowHaloR = k.rx * 2.3f;
        glowHaloSh = new RadialGradient(0f, 0f, glowHaloR,
                new int[]{withAlpha(0xFF96DCCD, 92), withAlpha(0xFF96DCCD, 34), withAlpha(0xFF96DCCD, 0)},
                new float[]{0f, 0.42f, 1f}, cl);
        glowFxR = k.rx * 3.5f;
        glowFxSh = new RadialGradient(0f, 0f, glowFxR,
                new int[]{withAlpha(fxc, 170), withAlpha(fxc, 54), withAlpha(fxc, 0)},
                new float[]{0f, 0.42f, 1f}, cl);
        glowWarmR = k.rx * 3.0f;
        glowWarmSh = new RadialGradient(0f, 0f, glowWarmR,
                new int[]{withAlpha(0xFFFF8A2F, 170), withAlpha(0xFFFF8A2F, 52), withAlpha(0xFFFF8A2F, 0)},
                new float[]{0f, 0.42f, 1f}, cl);
        glowColdR = k.rx * 3.0f;
        glowColdSh = new RadialGradient(0f, 0f, glowColdR,
                new int[]{withAlpha(0xFFA9E8FF, 156), withAlpha(0xFFA9E8FF, 46), withAlpha(0xFFA9E8FF, 0)},
                new float[]{0f, 0.42f, 1f}, cl);

        int ccol = k.charmColor == 0 ? 0xFFF2C14E : k.charmColor;
        charmGlowSh = new RadialGradient(0f, 0f, 16f,
                new int[]{withAlpha(ccol, 120), withAlpha(ccol, 0)},
                new float[]{0f, 1f}, cl);
        pearlGlowSh = new RadialGradient(0f, 0f, 14f,
                new int[]{withAlpha(0xFFDFF6FF, 150), 0x00DFF6FF},
                new float[]{0f, 1f}, cl);

        celSweepSh = new SweepGradient(0f, 0f, new int[]{
                0x00FF8080, 0x66FFD9A8, 0x66A8FFC8, 0x668FD8FF,
                0x669C8CFF, 0x66FF9ED8, 0x00FF8080}, null);
        prismSweepSh = new SweepGradient(0f, 0f, new int[]{
                0xFFFF8080, 0xFFFFE07A, 0xFF7AFFA8, 0xFF7AD8FF,
                0xFFB47AFF, 0xFFFF80C8, 0xFFFF8080}, null);

        /* 셀레스티얼 크라운 */
        int aura = mix(fxc, 0xFFE8EEFF, 0.45f);
        celGlowSh = new RadialGradient(0f, 0f, k.ry * 2.5f,
                new int[]{withAlpha(aura, 112), withAlpha(aura, 48), 0x00FFFFFF},
                new float[]{0f, 0.5f, 1f}, cl);
        celBeamSh = new LinearGradient(0f, -k.ry * 1.95f, 0f, -k.ry * 1.25f,
                new int[]{0x00E8EEFF, withAlpha(aura, 40), withAlpha(aura, 4)},
                new float[]{0f, 0.6f, 1f}, cl);
        wingGlowSh = new RadialGradient(k.rx * 0.55f, 0f, k.rx * 0.95f,
                new int[]{withAlpha(0xFFEAF2FF, 90), 0x00EAF2FF},
                new float[]{0f, 1f}, cl);
        int feather = mix(fxc, 0xFFFFFFFF, 0.62f);
        for (int i = 0; i < 3; i++) {
            float len = k.rx * (1.02f - i * 0.16f);
            wingFeatherSh[i] = new LinearGradient(0f, 0f, len, 0f,
                    new int[]{withAlpha(0xFFFFFFFF, 240), withAlpha(feather, 205), withAlpha(fxc, 60)},
                    new float[]{0f, 0.55f, 1f}, cl);
        }
        float cw = k.rx * 0.52f, hh = cw * 1.02f, bandH = hh * 0.23f;
        crownGlowSh = new RadialGradient(0f, -hh * 0.55f, cw * 1.55f,
                new int[]{0x77FFE9A8, 0x22FFD76A, 0x00FFD76A},
                new float[]{0f, 0.5f, 1f}, cl);
        crownBandSh = new LinearGradient(0f, -bandH, 0f, 0f,
                new int[]{0xFFFFF8D8, 0xFFFFD76A, 0xFFD99A22, 0xFF8A5A12},
                new float[]{0f, 0.32f, 0.7f, 1f}, cl);
        crownSpikeSh = new LinearGradient(0f, -hh, 0f, -bandH,
                new int[]{0xFFFFFBE4, 0xFFFFDC7E, 0xFFC98A1C},
                new float[]{0f, 0.5f, 1f}, cl);
    }

    /* ============================================================
     * 거트(줄) — 수명이 다하면 끊어집니다
     *
     *  · 앱(racket3d.js)과 같은 19세로 × 21가로 격자, 안쪽 고리(그로밋)에 붙어 있습니다.
     *  · 마모(wear)가 오를수록: 색이 흐려지고(팔레트 → 마른 거트 회색), 줄이 조금씩 처지고,
     *    테두리 쪽에 풀린 섬유(잔털)가 하나씩 생깁니다.
     *  · 끊어진 뒤(broken): 장력이 사라져 줄이 크게 처지고, 한 줄이 실제로 끊겨
     *    가운데에 틈이 벌어지며, 끊긴 끝이 말려 올라가고, 늘어진 가닥이 아래로 흔들립니다.
     * ============================================================ */
    private void drawStringBed(Canvas c, float t) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float irx = rx - hoop * 0.56f;
        float iry = ry - hoop * 0.56f;
        if (!(irx > 6f) || !(iry > 6f)) return;

        sRect.set(-irx, -iry, irx, iry);
        c.save();
        path2.reset();
        path2.addOval(sRect, Path.Direction.CW);
        c.clipPath(path2);

        /* ⓪ 줄 뒤 은은한 색 기운 — 어두운 스튜디오에서도 거트가 살아 보이게 */
        if (stringTintSh != null) {
            glowP.reset();
            glowP.setAntiAlias(true);
            glowP.setStyle(Paint.Style.FILL);
            glowP.setShader(stringTintSh);
            glowP.setAlpha(255);
            c.drawCircle(0f, 0f, Math.max(irx, iry), glowP);
            glowP.setShader(null);
        }

        /* ① 색 — 마모되면 누렇게 바래고, 끊어지면 줄 전체가 조금 더 마른 빛으로 */
        /* 끊어진 거트는 마른 짚빛(밝게 바랜 색) — 어두운 배경에서도 빈 자리와 말린 끝이 또렷합니다 */
        int col = broken ? mix(k.stringColor, 0xFFE4D8B6, 0.66f)
                : mix(k.stringColor, 0xFF948A70, 0.46f * wear);
        int alpha = broken ? 214 : (int) (182f - 76f * wear);
        if (alpha < 108) alpha = 108;
        float stroke = 0.58f + 0.26f * wear;

        int nv = 19, nh = 21;
        float SX = rx * 0.93f, SY = ry * 0.93f;

        /* ② 장력 — 새 거트는 팽팽, 마모되면 조금 처지고, 끊어지면 크게 흘러내립니다 */
        float sag = broken ? SY * 0.085f : SY * 0.06f * wear * wear;

        /* ③ 끊긴 자리 — 헤드 아래쪽(스텐실 그림과 겹치지 않는 곳)에 작은 구멍 */
        cutJ = 14 + (int) (Math.abs(seed) % 2L);              /* 가로줄 14~15 / 20 — 스텐실 아래쪽 빈 자리 */
        float cutY = -SY + (2f * SY) * cutJ / 20f;
        cutX = (-0.30f + 0.15f * (Math.abs(seed / 7L) % 5L)) * SX;
        cutGap = SX * 0.32f;                                   /* 구멍 반폭 — 한눈에 보이게 넉넉히 */
        float gapY = SY * 0.175f;                              /* 구멍 반높이 */

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(stroke);
        p.setColor(withAlpha(col, alpha));

        /* ④ 세로줄 — 구멍 안쪽은 사라지고, 끊어진 줄은 끝이 풀립니다 */
        for (int i = 0; i < nv; i++) {
            float x = -SX + (2f * SX) * i / (nv - 1f);
            float bow = (float) Math.sin(i * 1.7f + t * 0.5f)
                    * SX * (broken ? 0.028f : 0.004f + 0.018f * wear);
            boolean inHoleX = broken && Math.abs(x - cutX) < cutGap * 0.86f;
            if (inHoleX) {
                sPath.reset();
                sPath.moveTo(x, -SY);
                sPath.quadTo(x + bow, cutY - gapY, x + bow * 0.4f, cutY - gapY);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(x, SY);
                sPath.quadTo(x + bow, cutY + gapY, x + bow * 0.4f, cutY + gapY);
                c.drawPath(sPath, p);
                continue;
            }
            sPath.reset();
            sPath.moveTo(x, -SY);
            sPath.quadTo(x + bow, 0f, x, SY);
            c.drawPath(sPath, p);
        }

        /* ⑤ 가로줄 — 구멍 안쪽이 끊겨 있고, 끊어진 줄 양 끝은 풀린 섬유로 남습니다(겹에서 다시) */
        for (int j = 0; j < nh; j++) {
            float y = -SY + (2f * SY) * j / (nh - 1f);
            float droop = sag * (1f + 0.45f * (float) Math.cos(j * 0.95f));
            boolean inHoleY = broken && Math.abs(y - cutY) < gapY;
            if (broken && Math.abs(j - cutJ) == 1) droop *= 0.6f;
            if (inHoleY) {
                sPath.reset();
                sPath.moveTo(-SX, y);
                sPath.quadTo(-SX * 0.6f, y + droop, cutX - cutGap, y - droop * 0.18f);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(SX, y);
                sPath.quadTo(SX * 0.6f, y + droop, cutX + cutGap, y - droop * 0.14f);
                c.drawPath(sPath, p);
                continue;
            }
            sPath.reset();
            sPath.moveTo(-SX, y);
            sPath.quadTo(0f, y + droop, SX, y);
            c.drawPath(sPath, p);
        }

        /* ⑥ 겉면 광택 코어 — 새 거트일수록 또렷한 가는 빛줄(마모되면 사라집니다) */
        if (!broken && wear < 0.85f) {
            p.setStrokeWidth(0.30f);
            p.setColor(withAlpha(lighten(col, 0.55f), (int) (24f * (1f - wear))));
            for (int i = 0; i < nv; i++) {
                float x = -SX + (2f * SX) * i / (nv - 1f);
                c.drawLine(x, -SY * 0.86f, x, SY * 0.86f, p);
            }
            for (int j = 0; j < nh; j++) {
                float y = -SY + (2f * SY) * j / (nh - 1f);
                c.drawLine(-SX * 0.86f, y, SX * 0.86f, y, p);
            }
        }

        /* ⑦ 스타라이트처럼 밝은 거트의 반짝임 — 마모되면 사라집니다 */
        if (!broken && wear < 0.75f
                && ("starlight".equals(k.string) || "white".equals(k.string))) {
            p.setStrokeWidth(0.55f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (90f * (1f - wear))));
            for (int i = 2; i < nv; i += 3) {
                float x = -SX + (2f * SX) * i / (nv - 1f);
                c.drawLine(x, -SY, x, SY, p);
            }
        }

        /* ⑧ 마모 잔털 — 수명이 다할수록 테두리 안쪽에 풀린 섬유가 보입니다 */
        int hairs = broken ? 10 : (int) (wear * 12f);
        if (hairs > 0) {
            p.setStrokeWidth(0.55f);
            p.setColor(withAlpha(0xFFF0E7CE, broken ? 150 : 100));
            for (int n = 0; n < hairs; n++) {
                double a = (n * 2.399963d + seed * 0.0007d) % 6.2831853d;
                float rr = 0.60f + 0.34f * (float) Math.abs(Math.sin(n * 1.3f + 0.7f));
                float hx = (float) Math.cos(a) * irx * rr;
                float hy = (float) Math.sin(a) * iry * rr;
                float len = 2.0f + (n % 3) * 1.4f;
                c.drawLine(hx, hy, hx + (float) Math.cos(a + 1.1f) * len,
                        hy + (float) Math.sin(a + 1.1f) * len, p);
            }
        }

        /* ⑨ 그로밋(줄 구멍 고리) — 앱 3D 쇼룸의 안쪽 테두리 작은 금속 고리.
         *    왼쪽 위에서 빛을 받는 쪽이 더 밝습니다. */
        float gx = rx - hoop * 0.80f;
        float gy = ry - hoop * 0.80f;
        int gromCol = mix(k.stringColor, 0xFFFFFFFF, 0.58f);
        p.setStyle(Paint.Style.FILL);
        int gN = 42;
        for (int n = 0; n < gN; n++) {
            double a = TAU * n / gN;
            float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
            float px = ca * gx, py = sa * gy;
            float lit = 0.5f + 0.5f * Math.max(0f, -(ca * 0.55f + sa * 0.84f));
            p.setColor(0xC40A0D10);
            c.drawCircle(px, py, 1.35f, p);
            p.setColor(withAlpha(gromCol, (int) (84 + 165 * lit)));
            c.drawCircle(px - 0.15f, py - 0.24f, 0.86f, p);
        }

        c.restore();
    }

    /* 끊어진 가로줄 한 줄 — 프레임 쪽에 남은 양 끝, 말린 끝, 아래로 늘어진 한 가닥, 풀린 섬유 */
    private void drawCutString(Canvas c, float t, float irx, float iry, float y,
                               float cutX, float gap, float droop, int col, int alpha) {
        p.setStyle(Paint.Style.STROKE);
        p.setColor(withAlpha(col, alpha));
        p.setStrokeWidth(1.6f);

        float lx = cutX - gap;
        float rx = cutX + gap;
        float ly = y - droop * 0.2f;
        float ry = y - droop * 0.15f;

        sPath.reset();
        sPath.moveTo(-irx, y);
        sPath.cubicTo(-irx * 0.55f, y + droop * 1.15f, lx - gap * 0.8f, y + droop * 0.95f, lx, ly);
        c.drawPath(sPath, p);

        sPath.reset();
        sPath.moveTo(irx, y);
        sPath.cubicTo(irx * 0.5f, y + droop * 1.15f, rx + gap * 0.8f, y + droop * 0.9f, rx, ry);
        c.drawPath(sPath, p);

        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.quadTo(lx - 3.2f, ly - droop * 0.5f, lx + 1.6f, ly - droop * 0.95f);
        c.drawPath(sPath, p);
        sPath.reset();
        sPath.moveTo(rx, ry);
        sPath.quadTo(rx + 3.0f, ry - droop * 0.45f, rx - 1.4f, ry - droop * 0.85f);
        c.drawPath(sPath, p);

        float sway = (float) Math.sin(t * 1.25f) * 2.0f;
        float len = (iry - y) * 0.9f + iry * 0.35f;
        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.cubicTo(lx - 5.0f + sway, y + len * 0.4f,
                lx + 6.0f + sway * 1.2f, y + len * 0.8f,
                lx + 2.0f + sway * 1.5f, y + len);
        c.drawPath(sPath, p);

        p.setStrokeWidth(0.6f);
        p.setColor(withAlpha(0xFFF6EED8, 205));
        for (int n = 0; n < 5; n++) {
            float ang = -2.6f + n * 0.34f;
            float ln = 2.6f + (n % 2) * 2.0f;
            c.drawLine(lx, ly, lx + (float) Math.cos(ang) * ln, ly + (float) Math.sin(ang) * ln, p);
        }
        for (int n = 0; n < 4; n++) {
            float ang = -0.6f - n * 0.36f;
            c.drawLine(rx, ry, rx + (float) Math.cos(ang) * 2.8f, ry + (float) Math.sin(ang) * 2.8f, p);
        }
        p.setStrokeWidth(1.0f);
    }

    /* 끊어진 자리의 겹 — 스텐실 위에 한 번 더 그려 '끊어졌다'가 반드시 보이게 (매 프레임 움직이는 부분) */
    private void drawBreakOverlay(Canvas c, float t, RectF head) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float irx = rx - hoop * 0.56f;
        float iry = ry - hoop * 0.56f;
        if (!(irx > 6f) || !(iry > 6f)) return;
        sRect.set(-irx, -iry, irx, iry);
        c.save();
        path2.reset();
        path2.addOval(sRect, Path.Direction.CW);
        c.clipPath(path2);

        float SX = rx * 0.93f, SY = ry * 0.93f;
        float cutY = -SY + (2f * SY) * cutJ / 20f;
        float gapY = SY * 0.175f;
        float sag = SY * 0.085f * (1f + 0.45f * (float) Math.cos(cutJ * 0.95f));
        int cream = 0xFFF7EFD9;

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setColor(cream);
        p.setStrokeWidth(2.2f);
        p.setStrokeCap(Paint.Cap.ROUND);

        /* ① 구멍 좌우의 줄 끝 — 살짝 튀어나와 위로 꺾입니다 */
        float lx = cutX - cutGap;
        float rx2 = cutX + cutGap;
        float ly = cutY + sag * 0.1f;
        float ry2 = cutY + sag * 0.06f;

        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.quadTo(lx - cutGap * 0.30f, ly - gapY * 0.35f, lx - cutGap * 0.52f, ly - gapY * 0.62f);
        c.drawPath(sPath, p);

        sPath.reset();
        sPath.moveTo(rx2, ry2);
        sPath.quadTo(rx2 + cutGap * 0.28f, ry2 - gapY * 0.3f, rx2 + cutGap * 0.46f, ry2 - gapY * 0.55f);
        c.drawPath(sPath, p);

        /* ② 구멍 위·아래로도 끊긴 끝 한 쌍(세로줄이 나간 자리) */
        float vx = cutX + cutGap * 0.12f;
        sPath.reset();
        sPath.moveTo(vx, cutY - gapY);
        sPath.quadTo(vx - gapY * 0.30f, cutY - gapY * 1.35f, vx - gapY * 0.55f, cutY - gapY * 1.7f);
        c.drawPath(sPath, p);
        sPath.reset();
        sPath.moveTo(vx, cutY + gapY);
        sPath.quadTo(vx + gapY * 0.26f, cutY + gapY * 1.3f, vx + gapY * 0.5f, cutY + gapY * 1.65f);
        c.drawPath(sPath, p);

        /* ③ 늘어진 한 가닥 — 다른 줄을 가로질러 헤드 아래까지 흔들립니다 */
        float sway = (float) Math.sin(t * 1.15f) * 2.0f;
        float len = iry * 0.62f;
        sPath.reset();
        sPath.moveTo(lx - cutGap * 0.5f, ly - gapY * 0.6f);
        sPath.cubicTo(lx - cutGap * 1.1f + sway, cutY + len * 0.4f,
                lx + cutGap * 0.5f + sway * 1.4f, cutY + len * 0.75f,
                lx + sway * 1.8f, cutY + len);
        c.drawPath(sPath, p);

        /* ④ 풀린 섬유 다발 — 네 끝에 */
        p.setStrokeWidth(0.7f);
        p.setColor(withAlpha(cream, 225));
        float[][] tips = {
                {lx - cutGap * 0.52f, ly - gapY * 0.62f, -2.5f},
                {rx2 + cutGap * 0.46f, ry2 - gapY * 0.55f, -0.6f},
                {vx - gapY * 0.55f, cutY - gapY * 1.7f, -2.0f},
                {vx + gapY * 0.5f, cutY + gapY * 1.65f, 1.0f}
        };
        for (int k2 = 0; k2 < tips.length; k2++) {
            for (int n = 0; n < 4; n++) {
                float ang = tips[k2][2] + (n - 1.5f) * 0.34f;
                float ln = 2.6f + (n % 2) * 2.1f;
                c.drawLine(tips[k2][0], tips[k2][1],
                        tips[k2][0] + (float) Math.cos(ang) * ln,
                        tips[k2][1] + (float) Math.sin(ang) * ln, p);
            }
        }

        /* ⑤ 끊어진 자리 표시 — 아주 옅은 붉은 기운(셰이더 없이 원 3겹) */
        float pulse = 0.55f + 0.45f * (float) Math.sin(t * 3.1f);
        p.setStyle(Paint.Style.FILL);
        for (int n = 0; n < 3; n++) {
            p.setColor(withAlpha(0xFFFF7A5E, (int) ((9f + n * 6f) * pulse)));
            c.drawCircle(cutX, cutY, irx * (0.17f + n * 0.11f), p);
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.BUTT);
        c.restore();
    }

    /* 라켓 + 왕관/날개를 넣은 전체 폭(반폭, mm) */
    public float halfWidth() {
        float hw = crown ? k.rx * 1.95f : k.rx + k.hoop * 1.4f;
        if ("wing".equals(k.stencil)) hw = Math.max(hw, k.rx * 1.12f);
        return hw;
    }

    private int fxColor() {
        return k.effectColor == 0 ? 0xFFA9C9FF : k.effectColor;
    }

    /* ============================================================
     * ① 라켓 뒤 — 오라 · 마법진 · 날개 · 빛무리
     * ============================================================ */
    public void drawBehind(Canvas c, float t) {
        ensureShaders();
        float breath = 0.5f + 0.5f * (float) Math.sin(t * 1.55f);
        /* 앱의 스튜디오 헤일로 — 어떤 효과를 골랐든 라켓 뒤에 숨 쉬는 은은한 빛 */
        drawGlow(c, glowHaloSh, glowHaloR, (int) (150 + 70 * breath));

        if ("none".equals(fx)) {
            return;
        }
        if (crown) {
            celestialBehind(c, t);
            return;
        }
        if ("aurora".equals(fx)) {
            auroraBehind(c, t);
            return;
        }
        if ("void".equals(fx)) {
            drawGlow(c, glowFxSh, glowFxR, 255);
            vortex(c, t, fxColor());
            return;
        }
        if ("wind".equals(fx)) {
            drawGlow(c, glowFxSh, glowFxR, 225);
            vortex(c, t, fxColor());
            return;
        }
        if ("blaze".equals(fx) || "fire".equals(fx) || "ember".equals(fx)) {
            drawGlow(c, glowWarmSh, glowWarmR, 245);
            return;
        }
        if ("ice".equals(fx) || "snow".equals(fx)) {
            drawGlow(c, glowColdSh, glowColdR, 235);
            return;
        }
        if ("prism".equals(fx) || "speed".equals(fx)) {
            drawGlow(c, glowFxSh, glowFxR, 215);
            return;
        }
        drawGlow(c, glowFxSh, glowFxR, (int) (190 + 46 * Math.sin(t * 2.1f)));
    }

    private void drawGlow(Canvas c, Shader sh, float radius, int alpha) {
        if (sh == null) return;
        if (alpha < 0) alpha = 0;
        if (alpha > 255) alpha = 255;
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(sh);
        glowP.setAlpha(alpha);
        c.drawCircle(0f, 0f, radius, glowP);
        glowP.setShader(null);
        glowP.setAlpha(255);
    }

    /* 소용돌이 — 보이드·윈드 */
    private void vortex(Canvas c, float t, int color) {
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < 3; i++) {
            float rr = k.rx * (1.25f + i * 0.24f);
            p.setStrokeWidth(2.6f - i * 0.6f);
            p.setColor(withAlpha(i == 1 ? lighten(color, 0.45f) : color, 120 - i * 26));
            r.set(-rr, -rr * 1.18f, rr, rr * 1.18f);
            c.save();
            c.rotate(t * (26f + i * 14f) * (i % 2 == 0 ? 1f : -1f));
            c.drawArc(r, 18f, 250f, false, p);
            c.restore();
        }
    }

    /* 오로라 — 라켓 뒤로 흐르는 초록·보라 빛의 띠 */
    private void auroraBehind(Canvas c, float t) {
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < 4; i++) {
            float ph = t * 0.7f + i * 1.3f;
            float amp = k.rx * (0.42f - i * 0.06f);
            float baseY = -k.ry * 0.75f + i * k.ry * 0.34f;
            path.reset();
            path.moveTo(-k.rx * 1.45f, baseY);
            for (int seg = 1; seg <= 6; seg++) {
                float x0 = -k.rx * 1.45f + (k.rx * 2.9f) * (seg - 1) / 6f;
                float x1 = -k.rx * 1.45f + (k.rx * 2.9f) * seg / 6f;
                path.quadTo(x0, baseY + (float) Math.sin(ph + seg * 0.9f) * amp,
                        x1, baseY + (float) Math.sin(ph + seg * 0.9f + 0.7f) * (float) Math.cos(seg * 0.8f) * amp);
            }
            int col = i % 2 == 0 ? 0xFF45E0B0 : 0xFFB08CFF;
            p.setStrokeWidth((7f - i) * 1.6f);
            p.setColor(withAlpha(col, 62 - i * 8));
            c.drawPath(path, p);
            p.setStrokeWidth(1.8f);
            p.setColor(withAlpha(lighten(col, 0.5f), 46 - i * 6));
            c.drawPath(path, p);
        }
    }

    /* ============================================================
     * ② 라켓 — 정적인 부분은 캐시 비트맵으로, 움직이는 부분은 매 프레임
     * ============================================================ */
    public void drawRacket(Canvas c, float t) {
        ensureShaders();
        ensureCache();

        if (cache != null && !cache.isRecycled()) {
            srcRect.set(0, 0, cacheW, cacheH);
            dstRect.set(-cacheBx, cacheTop, cacheBx, cacheBot);
            cacheP.setAlpha(255);
            c.drawBitmap(cache, srcRect, dstRect, cacheP);
        } else {
            drawStatic(c, 0f);          /* 캐시를 못 만들었으면 직접 그립니다 */
        }

        RectF head = r2;
        head.set(-k.rx, -k.ry, k.rx, k.ry);
        if (broken) drawBreakOverlay(c, t, head);
        if (hasCharm(k)) drawCharm(c, t, gripBottom());
    }

    private float gripBottom() {
        return k.ry + k.shaftLen + k.gripLen;
    }

    /* ---------- 캐시 비트맵 — 굽는 조건이 바뀔 때만 다시 ---------- */
    private int currentCacheSig() {
        int h = 17;
        h = h * 31 + Float.floatToIntBits(k.rx);
        h = h * 31 + Float.floatToIntBits(k.ry);
        h = h * 31 + Float.floatToIntBits(k.hoop);
        h = h * 31 + k.shaftLen;
        h = h * 31 + k.gripLen;
        h = h * 31 + fc;
        h = h * 31 + k.stringColor;
        h = h * 31 + k.gripColor;
        h = h * 31 + k.gripColor2;
        h = h * 31 + accent;
        h = h * 31 + (k.stencil == null ? 0 : k.stencil.hashCode());
        h = h * 31 + k.stencilColor;
        h = h * 31 + (k.initial == null ? 0 : k.initial.hashCode());
        h = h * 31 + (weave == null ? 0 : weave.hashCode());
        h = h * 31 + (finish == null ? 0 : finish.hashCode());
        h = h * 31 + (broken ? 1000 : (int) (wear * 24f));
        h = h * 31 + Math.round(screenScale * 40f);
        return h;
    }

    private void ensureCache() {
        int sig = currentCacheSig();
        if (cache != null && sig == cacheSig) return;
        cacheSig = sig;

        cacheBx = k.rx + k.hoop * 1.35f;
        cacheTop = -(k.ry + k.hoop * 1.35f);
        cacheBot = k.ry + k.shaftLen + k.gripLen + 8f;
        float mmW = cacheBx * 2f;
        float mmH = cacheBot - cacheTop;
        float pxPerMm = Math.max(0.35f, screenScale) * CACHE_SS;
        double px = (double) mmW * pxPerMm * (double) mmH * pxPerMm;
        if (px > MAX_CACHE_PIXELS) {
            pxPerMm = (float) Math.sqrt((double) MAX_CACHE_PIXELS / ((double) mmW * (double) mmH));
        }
        int w = Math.max(8, (int) Math.ceil(mmW * pxPerMm));
        int h = Math.max(8, (int) Math.ceil(mmH * pxPerMm));
        if (w > 4096 || h > 8192) {
            /* 비정상적으로 큰 화면 — 캐시 없이 직접 그리기 */
            releaseCache();
            cacheSig = sig;
            return;
        }
        try {
            Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas bc = new Canvas(b);
            bc.translate(w * 0.5f, -cacheTop * pxPerMm);
            bc.scale(pxPerMm, pxPerMm);
            drawStatic(bc, 0f);
            releaseCache();
            cache = b;
            cacheW = w;
            cacheH = h;
        } catch (Throwable tr) {
            releaseCache();
            WpLog.e("art", "라켓 캐시 실패 — 직접 그리기로 계속", tr);
        }
    }

    private void releaseCache() {
        if (cache != null && !cache.isRecycled()) {
            try { cache.recycle(); } catch (Throwable ignored) { }
        }
        cache = null;
        cacheW = 0;
        cacheH = 0;
    }

    /** 장면을 닫을 때 — 캐시 비트맵을 돌려줍니다 */
    public void release() {
        releaseCache();
    }

    /* ============================================================
     * ③ 정적인 라켓 한 벌 — 앱 3D 쇼룸(racket3d.js)의 재질과 순서를 그대로 옮깁니다
     *    (거트 → 스텐실 → T조인트 → 샤프트 → 콘 → 그립 → 캡 → 프레임)
     * ============================================================ */
    private void drawStatic(Canvas c, float t) {
        /* 앱 3D 와 같은 순서 — 스텐실 판이 거트 뒤에 깔리고, 그 위로 거트가 지나갑니다 */
        drawStencil(c);
        drawStringBed(c, t);
        drawNeckShaftGrip(c);
        drawFrame(c, t);
    }

    private void oval(Canvas c, float rx, float ry) {
        r.set(-rx, -ry, rx, ry);
        c.drawOval(r, p);
    }

    /* ---------- 목(T조인트) · 샤프트 · 콘 · 그립 · 엔드캡 ---------- */
    private void drawNeckShaftGrip(Canvas c) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float shaftR = k.shaftR, gripR = k.gripR;
        float tJ = k.tJoint, coneH = k.cone;
        float yNeck = ry + tJ * 0.72f;
        float yShaftEnd = ry + k.shaftLen - coneH * 0.55f;
        float yConeTop = ry + k.shaftLen - coneH;
        float yGripTop = ry + k.shaftLen;
        float yGripBot = yGripTop + k.gripLen;
        float swTop = shaftR * 1.12f;       /* 반폭 */
        float swBot = shaftR * 0.94f;

        /* ① T 조인트 — 목 아래로 좁아지는 어깨 */
        float nw = hoop * 1.18f;
        float nTop = ry - hoop * 0.20f;
        path.reset();
        path.moveTo(-nw, nTop);
        path.quadTo(-nw * 0.72f, yNeck - 2f, -swTop * 1.12f, yNeck + 3f);
        path.lineTo(swTop * 1.12f, yNeck + 3f);
        path.quadTo(nw * 0.72f, yNeck - 2f, nw, nTop);
        path.close();
        p.reset();
        p.setAntiAlias(true);
        p.setShader(hoopBase);
        p.setAlpha(255);
        p.setStyle(Paint.Style.FILL);
        c.drawPath(path, p);
        p.setShader(null);
        /* 왼쪽 어깨 하이라이트 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.7f);
        p.setColor(withAlpha(lighten(fc, 0.55f), 110));
        sPath.reset();
        sPath.moveTo(-nw * 0.92f, nTop + 1f);
        sPath.quadTo(-nw * 0.66f, yNeck - 3f, -swTop * 1.0f, yNeck + 1.5f);
        c.drawPath(sPath, p);

        /* 포인트 컬러 칼라 — 헤드 아래 목의 작은 포인트 (앱의 T조인트 장식) */
        p.setStyle(Paint.Style.FILL);
        p.setShader(hoopBase);
        r.set(-nw * 0.96f, ry - hoop * 0.55f, nw * 0.96f, ry + hoop * 0.16f);
        c.drawRoundRect(r, 2.4f, 2.4f, p);
        p.setShader(null);
        p.setColor(accent);
        r.set(-nw * 0.66f, ry - hoop * 0.16f, nw * 0.66f, ry + hoop * 0.24f);
        c.drawRoundRect(r, 1.6f, 1.6f, p);
        p.setColor(withAlpha(lighten(accent, 0.55f), 170));
        r.set(-nw * 0.56f, ry - hoop * 0.12f, nw * 0.30f, ry + hoop * 0.02f);
        c.drawRoundRect(r, 0.6f, 0.6f, p);

        /* ② 샤프트 — 슬림 테이퍼 카본 + 은빛 스펙큘러 */
        path.reset();
        path.moveTo(-swTop, yNeck);
        path.lineTo(swTop, yNeck);
        path.lineTo(swBot, yShaftEnd);
        path.lineTo(-swBot, yShaftEnd);
        path.close();
        p.setStyle(Paint.Style.FILL);
        p.setShader(shaftSh);
        c.drawPath(path, p);
        p.setShader(null);
        /* 가느다란 좌우 외곽선 — 어두운 배경에서 실루엣 유지 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.32f);
        p.setColor(0x66000000);
        c.drawPath(path, p);
        p.setStyle(Paint.Style.FILL);

        /* ③ 콘 — 은색 메탈 플레어 */
        float coneW = swTop * 1.45f;
        path.reset();
        path.moveTo(-coneW, yConeTop);
        path.quadTo(-gripR * 0.46f, yConeTop + (yGripTop - yConeTop) * 0.70f, -gripR * 0.98f, yGripTop);
        path.lineTo(gripR * 0.98f, yGripTop);
        path.quadTo(gripR * 0.46f, yConeTop + (yGripTop - yConeTop) * 0.70f, coneW, yConeTop);
        path.close();
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(coneSh);
        c.drawPath(path, p);
        p.setShader(null);
        /* 콘의 어두운 오른쪽 외곽 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.5f);
        p.setColor(0x59000000);
        c.drawPath(path, p);

        /* ④ 그립 — 좌우 원통 음영 + 감김 결 */
        drawGrip(c, yGripTop, yGripBot, gripR);

        /* ⑤ 콘/그립 경계의 포인트 링 (앱의 얇은 토러스) */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(accent);
        r.set(-gripR * 0.985f, yGripTop - 1.1f, gripR * 0.985f, yGripTop + 1.5f);
        c.drawRoundRect(r, 1.2f, 1.2f, p);
        p.setColor(withAlpha(lighten(accent, 0.60f), 165));
        r.set(-gripR * 0.86f, yGripTop - 0.9f, gripR * 0.42f, yGripTop - 0.1f);
        c.drawRoundRect(r, 0.4f, 0.4f, p);
        p.setColor(withAlpha(darken(accent, 0.55f), 120));
        r.set(-gripR * 0.985f, yGripTop + 0.8f, gripR * 0.985f, yGripTop + 1.6f);
        c.drawRoundRect(r, 0.4f, 0.4f, p);

        /* ⑥ 엔드캡 — 손잡이 끝의 짧은 금속 링 */
        float gB = gripR * 0.965f;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(capSh);
        r.set(-gB - 0.4f, yGripBot - 3.0f, gB + 0.4f, yGripBot + 4.0f);
        c.drawRoundRect(r, 2.8f, 2.8f, p);
        p.setShader(null);
        p.setColor(withAlpha(0xFFFFFFFF, 86));
        r.set(-gB * 0.82f, yGripBot - 2.3f, gB * 0.30f, yGripBot - 1.2f);
        c.drawRoundRect(r, 0.5f, 0.5f, p);
        p.setColor(0x88000000);
        r.set(-gB * 0.92f, yGripBot + 2.4f, gB * 0.92f, yGripBot + 3.7f);
        c.drawRoundRect(r, 0.6f, 0.6f, p);
    }

    /* ---------- 그립 — 웹앱 weave(towel·twotone·perf·diag) + 앱 3D 나선 결 ---------- */
    private void drawGrip(Canvas c, float top, float bot, float gripR) {
        float gT = gripR * 0.90f, gB = gripR * 0.965f;
        float hh = bot - top;

        path.reset();
        path.moveTo(-gT, top);
        path.lineTo(gT, top);
        path.lineTo(gB, bot - 2.6f);
        path.quadTo(gB, bot, gB - 2.6f, bot);
        path.lineTo(-gB + 2.6f, bot);
        path.quadTo(-gB, bot, -gB, bot - 2.6f);
        path.close();

        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(gripSh);
        p.setAlpha(255);
        c.drawPath(path, p);
        p.setShader(null);

        c.save();
        c.clipPath(path);

        p.setStyle(Paint.Style.STROKE);
        if ("twotone".equals(weave)) {
            /* 투톤 — 아래 절반을 둘째 색으로 */
            p.setStyle(Paint.Style.FILL);
            p.setShader(grip2Sh);
            r.set(-gB - 1f, top + hh * 0.46f, gB + 1f, bot + 1f);
            c.drawRect(r, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(0xFFFFFFFF, 70));
            c.drawLine(-gB, top + hh * 0.46f, gB, top + hh * 0.46f, p);
            drawWrapLines(c, top, bot, gB, k.gripColor, k.gripColor2, true);
        } else if ("diag".equals(weave)) {
            /* 네온 투톤 — 한 바퀴마다 색이 바뀌는 비스듬한 랩핑 */
            int c2 = k.gripColor2 != 0 ? k.gripColor2 : 0xFF20252B;
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(c2, 235));
            float step = 15f;
            for (float y = top - 30f; y < bot + 30f; y += step * 2f) {
                path.reset();
                path.moveTo(-gB - 1f, y);
                path.lineTo(gB + 1f, y - step * 1.15f);
                path.lineTo(gB + 1f, y - step * 0.02f);
                path.lineTo(-gB - 1f, y + step * 1.13f);
                path.close();
                c.drawPath(path, p);
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(0xFFFFFFFF, 46));
            for (float y = top - 30f; y < bot + 30f; y += step * 2f) {
                c.drawLine(-gB, y + step * 0.1f, gB, y - step * 1.05f, p);
            }
        } else if ("perf".equals(weave)) {
            /* 천공 오버그립 — 촘촘한 구멍 + 비스듬한 랩핑 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(darken(k.gripColor, 0.62f), 150));
            float step = 4.6f, row = 0;
            for (float y = top + 3f; y < bot - 2f; y += step, row++) {
                float off = (row % 2 == 0) ? 0f : step * 0.5f;
                for (float x = -gB + 2.6f + off; x < gB - 2.2f; x += step) {
                    c.drawCircle(x, y, 1.1f, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.8f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.42f), 64));
            for (float y = top - 6f; y < bot + 6f; y += 7.4f) {
                c.drawLine(-gB, y, gB, y - 3.2f, p);
            }
        } else if ("towel".equals(weave)) {
            /* 타월 — 보송한 가로 결 + 나선 감김 홈 */
            p.setStyle(Paint.Style.STROKE);
            for (float y = top + 1.2f; y < bot; y += 1.9f) {
                p.setStrokeWidth(0.62f);
                p.setColor(withAlpha(darken(k.gripColor, 0.40f), 74));
                c.drawLine(-gB - 1f, y, gB + 1f, y - 0.5f, p);
                p.setStrokeWidth(0.42f);
                p.setColor(withAlpha(lighten(k.gripColor, 0.48f), 34));
                c.drawLine(-gB - 1f, y + 0.75f, gB + 1f, y + 0.25f, p);
            }
            p.setStrokeWidth(0.42f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.45f), 24));
            for (float x = -gB + 2.2f; x < gB; x += 3.0f) {
                c.drawLine(x, top, x, bot, p);
            }
            /* 타월 위로 한 번씩 감기는 홈 */
            p.setStrokeWidth(1.0f);
            p.setColor(withAlpha(darken(k.gripColor, 0.58f), 86));
            for (float y = top - 8f; y < bot + 8f; y += 13.5f) {
                c.drawLine(-gB - 1f, y, gB + 1f, y - 3.6f, p);
            }
        } else {
            /* 기본 랩핑 — 앱 3D 나선 겹침 */
            drawWrapLines(c, top, bot, gB, k.gripColor, 0, false);
        }

        /* 오른쪽 가장자리 그늘 · 왼쪽 세로 광택 — 원통 느낌 */
        p.setStyle(Paint.Style.FILL);
        p.setShader(null);
        p.setColor(withAlpha(0x48000000, 255));
        r.set(gB * 0.45f, top - 1f, gB + 1f, bot + 1f);
        c.drawRect(r, p);
        p.setColor(withAlpha(0x10FFFFFF, 255));
        r.set(-gB * 0.72f, top - 1f, -gB * 0.42f, bot + 1f);
        c.drawRect(r, p);
        /* 위/아래 접힘 그늘 */
        p.setColor(0x33000000);
        r.set(-gB - 1f, top, gB + 1f, top + 3.2f);
        c.drawRect(r, p);
        r.set(-gB - 1f, bot - 3.6f, gB + 1f, bot + 1f);
        c.drawRect(r, p);

        /* 그립 각인(이니셜) — 그립 축을 따라 세로로.
         *  어두운 그립엔 밝은 금색 · 밝은 그립엔 짙은 잉크(웹앱 inkOf 와 같음). */
        String ink = WallpaperConfig.initialOf(k.initial);
        if (ink.length() > 0) {
            int inkColor = lumOf(k.gripColor) < 0.32f ? 0xFFF8DC96 : 0xFF1B1F26;
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(Math.max(4f, Math.min(gB * 1.24f, hh * 0.25f)));
            c.save();
            c.translate(0f, top + hh * 0.5f);
            c.rotate(-90f);
            p.setColor(withAlpha(0xCC000000, 255));
            c.drawText(ink, 0.45f, p.getTextSize() * 0.35f + 0.45f, p);
            p.setColor(withAlpha(inkColor, 232));
            c.drawText(ink, 0f, p.getTextSize() * 0.35f, p);
            c.restore();
        }
        c.restore();
    }

    /* 나선 랩핑 홈 — 아래→위로 비스듬히 감긴 선(그늘 + 미세 하이라이트) */
    private void drawWrapLines(Canvas c, float top, float bot, float gB, int c1, int c2, boolean darkOnly) {
        p.setStyle(Paint.Style.STROKE);
        float pitch = 4.4f;
        float tilt = 2.8f;
        for (float y = top - 8f; y < bot + 8f; y += pitch) {
            p.setStrokeWidth(0.82f);
            p.setColor(withAlpha(darken(c1, 0.60f), 170));
            c.drawLine(-gB - 1f, y, gB + 1f, y - tilt, p);
            if (!darkOnly) {
                p.setStrokeWidth(0.42f);
                p.setColor(withAlpha(lighten(c1, 0.42f), 82));
                c.drawLine(-gB - 1f, y + 0.62f, gB + 1f, y - tilt + 0.62f, p);
            }
        }
    }

    /* 그립 색 밝기 — 각인 글자색을 고릅니다(웹앱 lumOf 와 같은 식) */
    static float lumOf(int color) {
        float r = ((color >> 16) & 0xFF) / 255f;
        float g = ((color >> 8) & 0xFF) / 255f;
        float b = (color & 0xFF) / 255f;
        return 0.2126f * lin(r) + 0.7152f * lin(g) + 0.0722f * lin(b);
    }

    private static float lin(float c) {
        return c <= 0.03928f ? c / 12.92f : (float) Math.pow((c + 0.055f) / 1.055f, 2.4f);
    }

    /* ---------- 프레임 — 외경/내경 베벨 · 원통 하이라이트 · 재질별 마감 ---------- */
    private void drawFrame(Canvas c, float t) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float rxc = rx + hoop * 0.01f, ryc = ry + hoop * 0.01f;
        float hw = hoop * 1.14f;
        boolean metal = "metal".equals(finish);
        boolean irid = "irid".equals(finish);

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);

        /* (a) 기본 원통 — 왼쪽 위 밝음 → 오른쪽 아래 어두움 */
        p.setStrokeWidth(hw);
        p.setShader(hoopBase);
        p.setAlpha(255);
        oval(c, rxc, ryc);
        p.setShader(null);

        /* (b) 무광/카본 — 미세 카본 트윌(비스듬한 실 두 겹) */
        if (!metal && !irid) {
            int n = 88;
            p.setStrokeWidth(0.30f);
            for (int i = 0; i < n; i++) {
                double a = TAU * i / n + 0.035;
                float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
                float px = ca * rxc, py = sa * ryc;
                /* 바깥 법선 */
                float nx = ca / rxc, ny = sa / ryc;
                float nl = (float) Math.sqrt(nx * nx + ny * ny);
                if (nl > 0f) { nx /= nl; ny /= nl; }
                /* 접선 */
                float tx = -sa * rxc, ty = ca * ryc;
                float tl = (float) Math.sqrt(tx * tx + ty * ty);
                if (tl > 0f) { tx /= tl; ty /= tl; }
                float dx = tx + nx * 0.75f, dy = ty + ny * 0.75f;
                float dl = (float) Math.sqrt(dx * dx + dy * dy);
                if (dl > 0f) { dx /= dl; dy /= dl; }
                float l2 = hw * 0.38f;
                if ((i & 1) == 0) {
                    p.setColor(withAlpha(lighten(fc, 0.55f), 40));
                } else {
                    p.setColor(withAlpha(darken(fc, 0.62f), 62));
                }
                c.drawLine(px - dx * l2, py - dy * l2, px + dx * l2, py + dy * l2, p);
            }
        }

        /* (c) 원통 하이라이트 띠(가운데 능선) */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(hw * 0.46f);
        p.setShader(hoopSheen);
        oval(c, rxc, ryc);
        p.setShader(null);

        /* (d) 바깥 테두리 림 라이트 — 실루엣을 잡아 줍니다 */
        p.setStrokeWidth(hoop * 0.24f);
        p.setShader(hoopRim);
        oval(c, rxc + hoop * 0.40f, ryc + hoop * 0.40f);
        p.setShader(null);

        /* (e) 안쪽 베벨 그늘 + 안쪽 입술 하이라이트 */
        p.setStrokeWidth(hoop * 0.26f);
        p.setShader(hoopInner);
        oval(c, rxc - hoop * 0.44f, ryc - hoop * 0.44f);
        p.setShader(null);
        p.setStrokeWidth(hoop * 0.06f);
        p.setColor(withAlpha(lighten(fc, 0.50f), 58));
        oval(c, rxc - hoop * 0.30f, ryc - hoop * 0.30f);

        /* (f) 재질별 스펙큘러 아크 */
        if (irid) {
            matrix.setRotate(t * 24f);
            celSweepSh.setLocalMatrix(matrix);
            p.setShader(celSweepSh);
            p.setStrokeWidth(hw * 0.74f);
            oval(c, rxc, ryc);
            p.setShader(null);
        }
        p.setStyle(Paint.Style.STROKE);
        if (metal) {
            p.setStrokeWidth(hw * 0.36f);
            p.setColor(withAlpha(lighten(fc, 0.90f), 180));
            ovalArc(c, rxc, ryc, 198f, 112f);
            p.setStrokeWidth(hw * 0.17f);
            p.setColor(withAlpha(0xFFFFFFFF, 215));
            ovalArc(c, rxc, ryc, 214f, 44f);
            p.setStrokeWidth(hw * 0.30f);
            p.setColor(withAlpha(lighten(fc, 0.40f), 82));
            ovalArc(c, rxc, ryc, 16f, 66f);
            p.setStrokeWidth(hw * 0.22f);
            p.setColor(withAlpha(darken(fc, 0.55f), 86));
            ovalArc(c, rxc, ryc, 100f, 62f);
        } else if (!irid) {
            p.setStrokeWidth(hw * 0.46f);
            p.setColor(withAlpha(lighten(fc, 0.62f), 36));
            ovalArc(c, rxc, ryc, 196f, 116f);
            p.setStrokeWidth(hw * 0.17f);
            p.setColor(withAlpha(lighten(fc, 0.90f), 58));
            ovalArc(c, rxc, ryc, 212f, 46f);
            p.setStrokeWidth(hw * 0.28f);
            p.setColor(withAlpha(lighten(fc, 0.40f), 24));
            ovalArc(c, rxc, ryc, 14f, 62f);
            p.setStrokeWidth(hw * 0.30f);
            p.setColor(withAlpha(darken(fc, 0.62f), 78));
            ovalArc(c, rxc, ryc, 102f, 58f);
        }

        /* (g) 포인트 컬러 데칼 — 3시·9시의 작은 표식 + 12시 자리 밴드 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStrokeWidth(hoop * 0.58f);
        p.setColor(accent);
        ovalArc(c, rxc, ryc, -8f, 16f);
        ovalArc(c, rxc, ryc, 172f, 16f);
        p.setStrokeWidth(hoop * 0.16f);
        p.setColor(withAlpha(lighten(accent, 0.60f), 190));
        ovalArc(c, rxc, ryc, -5f, 10f);
        ovalArc(c, rxc, ryc, 175f, 10f);
        /* 12시 — 바디별 데칼 밴드(밝게 빛나는 짧은 띠) */
        p.setStrokeWidth(hoop * 0.50f);
        p.setColor(withAlpha(mix(lighten(fc, 0.50f), accent, 0.28f), 165));
        ovalArc(c, rxc, ryc, 265f, 10f + ("slash".equals(k.decal) ? 4f : 0f));
        p.setStrokeWidth(hoop * 0.14f);
        p.setColor(withAlpha(lighten(mix(fc, accent, 0.30f), 0.60f), 140));
        ovalArc(c, rxc, ryc, 267f, 6f);
        p.setStrokeCap(Paint.Cap.BUTT);
    }

    /* 타원 호 — 중심 (0,0), 반지름 (rx, ry) */
    private void ovalArc(Canvas c, float rx, float ry, float start, float sweep) {
        r.set(-rx, -ry, rx, ry);
        c.drawArc(r, start, sweep, false, p);
    }

    /* ---------- 스텐실 — 앱 3D 쇼룸(stencilTexture)의 256×256 좌표를 그대로 옮깁니다 ----------
     *  앱은 rx*0.86 × ry*0.80 판에 256px 텍스처를 입히므로, 텍스처 픽셀 한 칸이
     *  가로 0.86*rx/256 mm · 세로 0.80*ry/256 mm 입니다. 그래서 이전 v2 보다 마크가 작고
     *  앱 3D 쇼룸과 같은 비율·같은 굵기로 보입니다. */
    private void drawStencil(Canvas c) {
        String st = k.stencil == null ? "none" : k.stencil;
        if ("none".equals(st)) return;
        int col = k.stencilColor == 0 ? 0xFFF2C14E : k.stencilColor;
        float rx = k.rx, ry = k.ry;
        float ux = 0.86f * rx / 256f;      /* 텍스처 1px → mm (가로) */
        float uy = 0.80f * ry / 256f;      /* 텍스처 1px → mm (세로) */
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);

        if ("x".equals(st)) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(15f * ux);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(withAlpha(col, 232));
            c.drawLine((58f - 128f) * ux, (58f - 128f) * uy, (198f - 128f) * ux, (198f - 128f) * uy, p);
            c.drawLine((198f - 128f) * ux, (58f - 128f) * uy, (58f - 128f) * ux, (198f - 128f) * uy, p);
            p.setStrokeCap(Paint.Cap.BUTT);
        } else if ("bolt".equals(st)) {
            float[][] pts = {{150, 34}, {78, 132}, {124, 132}, {104, 222}, {182, 112}, {134, 112}};
            path.reset();
            for (int i = 0; i < pts.length; i++) {
                float px = (pts[i][0] - 128f) * ux, py = (pts[i][1] - 128f) * uy;
                if (i == 0) path.moveTo(px, py); else path.lineTo(px, py);
            }
            path.close();
            p.setColor(withAlpha(col, 240));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(3f * ux);
            p.setColor(withAlpha(0xFFFFFFFF, 90));
            c.drawPath(path, p);
        } else if ("crown".equals(st)) {
            float[][] pts = {{48, 176}, {60, 74}, {104, 128}, {128, 58}, {152, 128}, {196, 74}, {208, 176}};
            path.reset();
            for (int i = 0; i < pts.length; i++) {
                float px = (pts[i][0] - 128f) * ux, py = (pts[i][1] - 128f) * uy;
                if (i == 0) path.moveTo(px, py); else path.lineTo(px, py);
            }
            path.close();
            p.setColor(withAlpha(col, 238));
            c.drawPath(path, p);
            r.set((52f - 128f) * ux, (184f - 128f) * uy, (204f - 128f) * ux, (200f - 128f) * uy);
            c.drawRect(r, p);
        } else if ("star".equals(st)) {
            float R1 = 92f, R2 = 38f;
            float cx = 0f, cy0 = 0f;
            path.reset();
            for (int i = 0; i < 10; i++) {
                float rr = (i % 2 == 0) ? R1 : R2;
                double aa = -Math.PI / 2.0 + (i * Math.PI) / 5.0;
                float px = cx + (float) Math.cos(aa) * rr * ux;
                float py = cy0 + (float) Math.sin(aa) * rr * uy;
                if (i == 0) path.moveTo(px, py); else path.lineTo(px, py);
            }
            path.close();
            p.setColor(withAlpha(col, 238));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2f * ux);
            p.setColor(withAlpha(lighten(col, 0.6f), 180));
            c.drawPath(path, p);
        } else if ("starcrown".equals(st)) {
            /* 별빛 왕관 — 왕관 실루엣(가는 선) + 봉우리의 네 갈래 별 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeJoin(Paint.Join.ROUND);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(withAlpha(col, 240));
            p.setStrokeWidth(8f * ux);
            path.reset();
            path.moveTo((56f - 128f) * ux, (196f - 128f) * uy);
            path.lineTo((62f - 128f) * ux, (112f - 128f) * uy);
            path.lineTo((101f - 128f) * ux, (150f - 128f) * uy);
            path.lineTo((128f - 128f) * ux, (98f - 128f) * uy);
            path.lineTo((155f - 128f) * ux, (150f - 128f) * uy);
            path.lineTo((194f - 128f) * ux, (112f - 128f) * uy);
            path.lineTo((200f - 128f) * ux, (196f - 128f) * uy);
            c.drawPath(path, p);
            p.setStrokeWidth(12f * ux);
            c.drawLine((52f - 128f) * ux, (204f - 128f) * uy, (204f - 128f) * ux, (204f - 128f) * uy, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 250));
            sparklePath(path, 0f, (78f - 128f) * uy, 30f * ux);
            c.drawPath(path, p);
            sparklePath(path, (58f - 128f) * ux, (88f - 128f) * uy, 17f * ux);
            c.drawPath(path, p);
            sparklePath(path, (198f - 128f) * ux, (88f - 128f) * uy, 17f * ux);
            c.drawPath(path, p);
            sparklePath(path, (86f - 128f) * ux, (172f - 128f) * uy, 8f * ux);
            c.drawPath(path, p);
            sparklePath(path, 0f, (166f - 128f) * uy, 10f * ux);
            c.drawPath(path, p);
            sparklePath(path, (170f - 128f) * ux, (172f - 128f) * uy, 8f * ux);
            c.drawPath(path, p);
            p.setStrokeJoin(Paint.Join.MITER);
            p.setStrokeCap(Paint.Cap.BUTT);
        } else if ("shuttle".equals(st)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 238));
            c.drawCircle(0f, (78f - 128f) * uy, 22f * ux, p);
            path.reset();
            path.moveTo((104f - 128f) * ux, (92f - 128f) * uy);
            path.lineTo((54f - 128f) * ux, (196f - 128f) * uy);
            path.lineTo((202f - 128f) * ux, (196f - 128f) * uy);
            path.lineTo((152f - 128f) * ux, (92f - 128f) * uy);
            path.close();
            p.setColor(withAlpha(col, 228));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(3f * ux);
            p.setColor(0x59000000);
            for (int i = 1; i < 5; i++) {
                float tt = i / 5f;
                float xa = 112f + (68f - 112f) * tt, xb = 144f + (188f - 144f) * tt;
                float yy = 100f + (186f - 100f) * tt;
                c.drawLine((xa - 128f) * ux, (yy - 128f) * uy, (xb - 128f) * ux, (yy - 128f) * uy, p);
            }
        } else if ("wing".equals(st)) {
            float[][] F = {
                    {0.08f, -0.06f, 0.60f, -0.64f, 1.04f, -0.80f, 0.54f, -0.10f, 0.82f},
                    {0.08f, 0.14f, 0.54f, -0.06f, 0.94f, 0.20f, 0.46f, 0.38f, 0.52f}
            };
            for (int i = 0; i < F.length; i++) {
                float[] f = F[i];
                for (int side = -1; side <= 1; side += 2) {
                    path.reset();
                    path.moveTo(side * f[0] * 112f * ux, f[1] * 120f * uy);
                    path.quadTo(side * f[2] * 112f * ux, f[3] * 120f * uy, side * f[4] * 112f * ux, f[5] * 120f * uy);
                    path.quadTo(side * f[6] * 112f * ux, f[7] * 120f * uy, side * f[0] * 112f * ux, f[1] * 120f * uy);
                    path.close();
                    p.setColor(withAlpha(col, Math.round(f[8] * 255)));
                    c.drawPath(path, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(7f * ux);
            p.setColor(withAlpha(0xFFDFE7EF, 220));
            for (int i = 0; i < F.length; i++) {
                float[] f = F[i];
                for (int side = -1; side <= 1; side += 2) {
                    c.drawLine(side * f[0] * 112f * ux, f[1] * 120f * uy,
                            side * f[4] * 112f * ux, f[5] * 120f * uy, p);
                }
            }
            p.setStyle(Paint.Style.FILL);
        } else if ("emerald_crest".equals(st) || "cobalt_crest".equals(st) || "crimson_crest".equals(st)) {
            int crestLight = "crimson_crest".equals(st) ? 0xFFFFE4E6
                    : ("cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6);
            float cx = 112f * ux, cy = 120f * uy;
            float[][] plate = {
                    {-0.44f, -0.50f}, {0.44f, -0.50f}, {0.44f, -0.06f}, {0.30f, 0.20f},
                    {0f, 0.52f}, {-0.30f, 0.20f}, {-0.44f, -0.06f}
            };
            path.reset();
            for (int i = 0; i < plate.length; i++) {
                float px = plate[i][0] * cx, py = plate[i][1] * cy;
                if (i == 0) path.moveTo(px, py); else path.lineTo(px, py);
            }
            path.close();
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 219));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(5f * ux);
            p.setColor(withAlpha(crestLight, 245));
            c.drawPath(path, p);
            float[][] wings = {
                    {-0.36f, -0.24f, 0f, 0.02f, 0.36f, -0.24f, 1.7f},
                    {-0.26f, 0.12f, 0f, 0.32f, 0.26f, 0.12f, 1.2f}
            };
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            for (int i = 0; i < wings.length; i++) {
                float[] w = wings[i];
                p.setStrokeWidth(w[6] * 6f * ux);
                p.setColor(withAlpha(crestLight, 245));
                path.reset();
                path.moveTo(w[0] * cx, w[1] * cy);
                path.lineTo(w[2] * cx, w[3] * cy);
                path.lineTo(w[4] * cx, w[5] * cy);
                c.drawPath(path, p);
            }
            p.setStrokeCap(Paint.Cap.BUTT);
            p.setStrokeJoin(Paint.Join.MITER);
            p.setStyle(Paint.Style.FILL);
        } else if ("feather".equals(st)) {
            float[][] A = {
                    {-0.78f, 0.16f, 0.00f, -1.02f, 0.78f, 0.16f, 2.2f},
                    {-0.62f, 0.50f, 0.00f, -0.48f, 0.62f, 0.50f, 1.6f},
                    {-0.44f, 0.76f, 0.00f, 0.00f, 0.44f, 0.76f, 1.3f}
            };
            float fx2 = 112f * ux, fy2 = 120f * uy;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            for (int i = 0; i < A.length; i++) {
                float[] a = A[i];
                p.setStrokeWidth(a[6] * 4.4f * ux);
                p.setColor(withAlpha(col, 240));
                path.reset();
                path.moveTo(a[0] * fx2, a[1] * fy2);
                path.quadTo(a[2] * fx2, a[3] * fy2, a[4] * fx2, a[5] * fy2);
                c.drawPath(path, p);
                p.setStrokeWidth(a[6] * 3.6f * ux);
                p.setColor(withAlpha(0xFFC6F24E, 240));
                for (int e = 0; e < 2; e++) {
                    float px = e == 0 ? a[0] : a[4], py = e == 0 ? a[1] : a[5];
                    float dx = px - a[2], dy = py - a[3];
                    float len = (float) Math.sqrt(dx * dx + dy * dy);
                    if (!(len > 0f)) continue;
                    c.drawLine(px * fx2, py * fy2,
                            (px + dx / len * 0.16f) * fx2, (py + dy / len * 0.16f) * fy2, p);
                }
            }
            p.setStrokeCap(Paint.Cap.BUTT);
            p.setStyle(Paint.Style.FILL);
        }
    }

    /* 네 갈래로 반짝이는 별 — 앱 stencilTexture 의 sparkle 과 같은 곡선 */
    private static void sparklePath(Path path, float cx, float cy, float r) {
        path.reset();
        path.moveTo(cx, cy - r);
        path.quadTo(cx + r * 0.15f, cy - r * 0.15f, cx + r, cy);
        path.quadTo(cx + r * 0.15f, cy + r * 0.15f, cx, cy + r);
        path.quadTo(cx - r * 0.15f, cy + r * 0.15f, cx - r, cy);
        path.quadTo(cx - r * 0.15f, cy - r * 0.15f, cx, cy - r);
        path.close();
    }

    /* ---------- 참 — 손잡이 끝에서 흔들리는 장식 ---------- */
    private void drawCharm(Canvas c, float t, float gripBot) {
        float swing = (float) Math.sin(t * 1.5f) * 7f;         /* 천천히 좌우로 */
        int col = k.charmColor == 0 ? 0xFFF2C14E : k.charmColor;
        c.save();
        c.translate(0f, gripBot + 2f);
        c.rotate(swing);
        c.scale(1.8f, 1.8f);
        /* 줄 */
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.1f);
        p.setColor(withAlpha(0xFFE8EEF4, 170));
        c.drawLine(0f, 0f, 0f, 15f, p);
        c.translate(0f, 18f);
        /* 참 뒤 은은한 빛 */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setShader(charmGlowSh);
        glowP.setAlpha(255);
        c.drawCircle(0f, 0f, 16f, glowP);
        glowP.setShader(null);

        String id = k.charm;
        if ("medal".equals(id)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(0xFFD8452F, 220));
            path.reset();
            path.moveTo(-4f, -8f); path.lineTo(0f, 0f); path.lineTo(4f, -8f);
            path.lineTo(0f, -5f); path.close();
            c.drawPath(path, p);
            p.setColor(col);
            c.drawCircle(0f, 5f, 9.5f, p);
            p.setColor(withAlpha(lighten(col, 0.55f), 230));
            c.drawCircle(-2.6f, 2.4f, 4.2f, p);
            p.setColor(withAlpha(0xFF8A5A12, 200));
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.4f);
            c.drawCircle(0f, 5f, 9.5f, p);
        } else if ("attend30".equals(id)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(col);
            r.set(-8f, -8f, 8f, 8f);
            c.drawRoundRect(r, 3f, 3f, p);
            p.setColor(withAlpha(0xFF20252B, 220));
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(9f);
            p.setFakeBoldText(true);
            c.drawText("30", 0f, 4.2f, p);
            p.setFakeBoldText(false);
        } else if ("streak".equals(id)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 235));
            path.reset();
            path.moveTo(0f, -11f);
            path.quadTo(7.5f, -1f, 0f, 9f);
            path.quadTo(-7.5f, -1f, 0f, -11f);
            path.close();
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFF0B0, 210));
            c.drawCircle(0f, 1.5f, 3.2f, p);
        } else if ("ace".equals(id)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 235));
            starPath(path, 0f, 0f, 10f, 4.4f, 5);
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFFFFF, 200));
            starPath(path, 0f, 0f, 4.4f, 2f, 5);
            c.drawPath(path, p);
        } else if ("pearl".equals(id)) {
            glowP.reset();
            glowP.setAntiAlias(true);
            glowP.setShader(pearlGlowSh);
            glowP.setAlpha(255);
            c.drawCircle(0f, 0f, 14f, glowP);
            glowP.setShader(null);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFF2FBFF);
            c.drawCircle(0f, 0f, 7.4f, p);
            p.setColor(withAlpha(0xFF8FD0FF, 160));
            c.drawCircle(1.8f, 2.2f, 4.6f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 235));
            c.drawCircle(-2.6f, -2.8f, 2.4f, p);
        } else if ("comet".equals(id)) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(k.charmColor == 0 ? 0xFFBFE3FF : col, 120));
            path.reset();
            path.moveTo(0f, -4f);
            path.lineTo(-12f, 12f);
            path.lineTo(0f, 6f);
            path.close();
            c.drawPath(path, p);
            p.setColor(col);
            path.reset();
            path.moveTo(0f, -9f);
            path.lineTo(6.4f, 0f);
            path.lineTo(0f, 9f);
            path.lineTo(-6.4f, 0f);
            path.close();
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFFFFF, 220));
            path.reset();
            path.moveTo(0f, -9f);
            path.lineTo(3.2f, 0f);
            path.lineTo(0f, 9f);
            path.close();
            c.drawPath(path, p);
        } else if ("bolt_tag".equals(id)) {
            int lime = 0xFFC6F24E;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            p.setColor(col);
            c.drawCircle(0f, -5.6f, 1.5f, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(0xFF8A5A12, 235));
            r.set(-5.3f, -4.9f, 5.3f, 7.3f);
            c.drawRoundRect(r, 2.6f, 2.6f, p);
            r.set(-4.8f, -4.4f, 4.8f, 6.7f);
            p.setColor(withAlpha(col, 235));
            c.drawRoundRect(r, 2.2f, 2.2f, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(lime, 245));
            path.reset();
            path.moveTo(1.6f, -3.2f);
            path.lineTo(-2.6f, 0.2f);
            path.lineTo(-0.2f, 0.2f);
            path.lineTo(-1.6f, 5.0f);
            path.lineTo(2.6f, 0.0f);
            path.lineTo(0.2f, 0.0f);
            path.close();
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFF3C4, 150));
            r.set(-4.2f, -3.8f, -3.5f, 6.0f);
            c.drawRoundRect(r, 0.6f, 0.6f, p);
        } else if ("wing_tag".equals(id) || "cobalt_wing".equals(id)) {
            int feather = "cobalt_wing".equals(id) ? 0xFFE8F3FF : 0xFFE9FFF6;
            int tagEdge = "cobalt_wing".equals(id) ? 0xFF0E2A5C : 0xFF0E4534;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            p.setColor(col);
            c.drawCircle(0f, -6.2f, 1.4f, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(tagEdge, 235));
            r.set(-4.3f, -5.6f, 4.3f, 6.6f);
            c.drawRoundRect(r, 2.4f, 2.4f, p);
            r.set(-3.8f, -5.1f, 3.8f, 6.1f);
            p.setColor(withAlpha(col, 235));
            c.drawRoundRect(r, 2.0f, 2.0f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 110));
            r.set(-2.6f, -4.6f, -2.0f, 5.4f);
            c.drawRoundRect(r, 0.5f, 0.5f, p);
            p.setColor(withAlpha(feather, 245));
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2.2f);
            path.reset();
            path.moveTo(-3.4f, -2.6f); path.lineTo(-9.0f, -6.4f);
            path.moveTo(-3.6f, -0.4f); path.lineTo(-9.8f, -1.0f);
            path.moveTo(-3.4f, 1.9f); path.lineTo(-8.8f, 4.4f);
            path.moveTo(3.4f, -2.6f); path.lineTo(9.0f, -6.4f);
            path.moveTo(3.6f, -0.4f); path.lineTo(9.8f, -1.0f);
            path.moveTo(3.4f, 1.9f); path.lineTo(8.8f, 4.4f);
            c.drawPath(path, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(feather, 235));
            c.drawCircle(0f, 0f, 1.6f, p);
        } else {   /* goldshuttle — 손잡이 끝의 금빛 미니 셔틀콕 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(col, 235));
            path.reset();
            path.moveTo(0f, -12f);
            path.lineTo(6.6f, 2f);
            path.lineTo(-6.6f, 2f);
            path.close();
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFF3C4, 220));
            path.reset();
            path.moveTo(0f, -12f);
            path.lineTo(2.8f, 2f);
            path.lineTo(-2.8f, 2f);
            path.close();
            c.drawPath(path, p);
            p.setColor(0xFFF7F3E6);
            c.drawCircle(0f, 4.4f, 4f, p);
            p.setColor(withAlpha(0xFFE0A32A, 220));
            c.drawCircle(0f, 4.4f, 2.2f, p);
        }
        c.restore();
    }

    /* ============================================================
     * ④ 라켓 앞 — 효과의 앞쪽 결
     * ============================================================ */
    public void drawFront(Canvas c, float t) {
        if ("none".equals(fx)) return;
        ensureShaders();
        if (crown) {
            drawCrown(c, t);
            return;
        }
        int col = fxColor();
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);

        if ("speed".equals(fx)) {
            for (int i = 0; i < 3; i++) {
                float pad = 4f + i * 8f;
                p.setStrokeWidth(3.2f - i * 0.7f);
                p.setColor(withAlpha(i == 0 ? 0xFFFFFFFF : col, 150 - i * 36));
                r.set(-k.rx - pad, -k.ry - pad, k.rx + pad, k.ry + pad);
                c.save();
                c.rotate(t * (52f + i * 12f) * (i % 2 == 0 ? 1f : -1f));
                c.drawArc(r, 10f + i * 26f, 96f, false, p);
                c.restore();
            }
        } else if ("spark".equals(fx) || "thunder".equals(fx) || "goldbolt".equals(fx)) {
            /* 앱(js/racket3d.js)의 번개 효과처럼 — 헤드에서 사방으로 갈라지는 지그재그 줄기 +
             *  둘레를 떠도는 불티 + 가끔 헤드 전체가 번쩍. */
            int arms = "thunder".equals(fx) ? 14 : 11;
            for (int i = 0; i < arms; i++) {
                double a = Math.toRadians(i * (360.0 / arms) + Math.sin(t * 1.4f + i * 1.3f) * 12.0);
                float dx = (float) Math.cos(a), dy = (float) Math.sin(a);
                float sx = dx * (k.rx + k.hoop * 0.20f);
                float sy = dy * (k.ry + k.hoop * 0.20f);
                float len = (float) (15.0 + 24.0 * Math.abs(Math.sin(t * 4.4f + i * 1.7f)));
                lightningArm(c, sx, sy, dx, dy, len, withAlpha(lighten(col, 0.45f), 215), i);
            }
            /* 둘레의 불티 — 천천히 돌며 반짝입니다 */
            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 22; i++) {
                double a = Math.toRadians(i * 137.5 + t * 22.0 * ((i & 1) == 0 ? 1 : -1));
                float rr = 1.02f + 0.42f * ((i * 0.37f) % 1f);
                float px = (float) Math.cos(a) * k.rx * rr;
                float py = (float) Math.sin(a) * k.ry * rr;
                float tw = 0.55f + 0.45f * (float) Math.abs(Math.sin(t * 2.9f + i * 1.1f));
                p.setColor(withAlpha(0xFFFFFFFF, (int) (200 * tw)));
                c.drawCircle(px, py, 1.1f + (i % 3) * 0.5f, p);
                p.setColor(withAlpha(lighten(col, 0.35f), (int) (80 * tw)));
                c.drawCircle(px, py, 2.4f + (i % 3) * 0.8f, p);
            }
            /* 가끔 헤드 전체가 번쩍 */
            float flash = (float) Math.max(0f, Math.sin(t * 3.1f) - 0.78f) * 4.5f;
            if (flash > 0f) {
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(2.2f);
                p.setColor(withAlpha(0xFFFFFFFF, (int) Math.min(255, 140 * flash)));
                r.set(-k.rx - 4f, -k.ry - 4f, k.rx + 4f, k.ry + 4f);
                c.drawOval(r, p);
            }
        } else if ("ice".equals(fx)) {
            for (int i = 0; i < 6; i++) {
                double a = Math.toRadians(i * 60.0 + t * 8.0);
                float bx = (float) Math.cos(a) * (k.rx + 7f);
                float by = (float) Math.sin(a) * (k.ry + 7f);
                c.save();
                c.translate(bx, by);
                c.rotate(i * 60f + t * 10f);
                path.reset();
                path.moveTo(0f, -9f);
                path.lineTo(4f, 0f);
                path.lineTo(0f, 9f);
                path.lineTo(-4f, 0f);
                path.close();
                p.setStyle(Paint.Style.FILL);
                p.setColor(withAlpha(0xFFEAFBFF, 150));
                c.drawPath(path, p);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(1f);
                p.setColor(withAlpha(col, 220));
                c.drawPath(path, p);
                c.restore();
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2f);
            p.setColor(withAlpha(0xFFEAFBFF, 90));
            r.set(-k.rx - 5f, -k.ry - 5f, k.rx + 5f, k.ry + 5f);
            c.drawOval(r, p);
        } else if ("fire".equals(fx) || "blaze".equals(fx) || "ember".equals(fx)) {
            int flame = mix(col, 0xFFFF7A2F, 0.45f);
            int flameHi = mix(col, 0xFFFFE39A, 0.55f);
            if ("ember".equals(fx)) {
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(2.4f);
                for (int i = 0; i < 5; i++) {
                    float bx = -k.rx * 0.9f + k.rx * 1.8f * i / 4f;
                    path.reset();
                    path.moveTo(bx, k.ry + k.shaftLen + k.gripLen + 10f);
                    path.lineTo(bx + 6f, k.ry + k.shaftLen + k.gripLen + 2f);
                    path.lineTo(bx - 4f, k.ry + k.shaftLen + k.gripLen - 6f);
                    p.setColor(withAlpha(flame, 170));
                    c.drawPath(path, p);
                }
                p.setStyle(Paint.Style.FILL);
                for (int i = 0; i < 16; i++) {
                    float ph = (t * 0.7f + i * 0.0625f) % 1f;
                    float ex = -k.rx * 0.8f + k.rx * 1.6f * ((i * 0.37f) % 1f);
                    float ey = k.ry + k.shaftLen + k.gripLen - ph * (k.ry * 1.4f);
                    p.setColor(withAlpha(i % 2 == 0 ? flameHi : flame, (int) (230 * (1f - ph))));
                    c.drawCircle(ex, ey, 2.2f + (i % 3), p);
                }
            } else {
                int tongues = "blaze".equals(fx) ? 9 : 7;
                for (int i = 0; i < tongues; i++) {
                    float tx = -k.rx * 0.78f + (1.56f * k.rx) * i / (tongues - 1f);
                    float base = (float) (Math.sqrt(Math.max(0f,
                            1f - (tx / k.rx) * (tx / k.rx))) * k.ry);
                    float flick = (float) (9.0 + 12.0 * Math.abs(Math.sin(t * 6.2f + i * 1.3f)));
                    path.reset();
                    path.moveTo(tx - 8f, -base + 6f);
                    path.quadTo(tx, -base - flick, tx + 8f, -base + 6f);
                    path.close();
                    p.setStyle(Paint.Style.FILL);
                    p.setColor(withAlpha(flame, 140));
                    c.drawPath(path, p);
                    path.reset();
                    path.moveTo(tx - 3.8f, -base + 5f);
                    path.quadTo(tx, -base - flick * 0.66f, tx + 3.8f, -base + 5f);
                    path.close();
                    p.setColor(withAlpha(flameHi, 180));
                    c.drawPath(path, p);
                }
                if ("blaze".equals(fx)) {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(3.2f);
                    p.setColor(withAlpha(flame, 130));
                    r.set(-k.rx - 6f, -k.ry - 6f, k.rx + 6f, k.ry + 6f);
                    c.drawOval(r, p);
                    p.setStrokeWidth(1.4f);
                    p.setColor(withAlpha(flameHi, 160));
                    r.set(-k.rx - 10f, -k.ry - 10f, k.rx + 10f, k.ry + 10f);
                    c.drawOval(r, p);
                }
                p.setStyle(Paint.Style.FILL);
                for (int i = 0; i < 12; i++) {
                    float ph = (t * 0.55f + i * 0.083f) % 1f;
                    float ex = (float) Math.sin(i * 2.7f + t * 1.4f) * k.rx * 0.85f;
                    float ey = -k.ry * 0.2f - ph * k.ry * 1.6f;
                    p.setColor(withAlpha(i % 3 == 0 ? flameHi : flame, (int) (225 * (1f - ph))));
                    c.drawCircle(ex, ey, 1.7f + (i % 3) * 0.9f, p);
                }
            }
        } else if ("snow".equals(fx)) {
            for (int i = 0; i < 14; i++) {
                float ph = (t * 0.24f + i * 0.093f) % 1f;
                float sx = -k.rx * 1.05f + (2.1f * k.rx) * ((i * 0.37f + (float) Math.sin(t * 0.7f + i) * 0.08f) % 1f);
                float sy = -k.ry * 1.25f + ph * (2.7f * k.ry);
                float rr = (1.6f + (i % 3) * 1.2f);
                p.setStyle(Paint.Style.FILL);
                p.setColor(withAlpha(0xFFFFFFFF, (int) (220 * (1f - Math.abs(ph - 0.45f) * 1.3f))));
                c.drawCircle(sx, sy, rr, p);
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2.4f);
            p.setColor(withAlpha(0xFFDFF3FF, 80));
            r.set(-k.rx - 6f, -k.ry - 6f, k.rx + 6f, k.ry + 6f);
            c.drawOval(r, p);
        } else if ("riptide".equals(fx)) {
            for (int i = 0; i < 3; i++) {
                float ph = (t * 0.55f + i * 0.33f) % 1f;
                float grow = 1f + ph * 0.55f;
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(2.4f * (1f - ph * 0.6f));
                p.setColor(withAlpha(col, (int) (190 * (1f - ph))));
                r.set(-k.rx * grow, -k.ry * grow, k.rx * grow, k.ry * grow);
                c.drawOval(r, p);
            }
            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 8; i++) {
                float ph = (t * 0.7f + i * 0.125f) % 1f;
                float dx = (float) Math.cos(i * 2.1f) * k.rx * (1f + ph * 0.5f);
                float dy = k.ry * 0.7f - ph * k.ry * 1.2f;
                p.setColor(withAlpha(0xFFCDFBFF, (int) (200 * (1f - ph))));
                c.drawCircle(dx, dy, 2.2f, p);
            }
        } else if ("aurora".equals(fx)) {
            p.setStyle(Paint.Style.STROKE);
            for (int i = 0; i < 3; i++) {
                float pad = 5f + i * 10f + (float) Math.sin(t * 1.6f + i * 1.7f) * 4f;
                p.setStrokeWidth(3.6f - i * 0.7f);
                p.setColor(withAlpha(i == 1 ? lighten(col, 0.45f) : mix(col, 0xFFB08CFF, 0.5f), 96 - i * 18));
                r.set(-k.rx - pad, -k.ry - pad, k.rx + pad, k.ry + pad);
                c.drawOval(r, p);
            }
        } else if ("prism".equals(fx)) {
            matrix.setRotate(t * 36f);
            prismSweepSh.setLocalMatrix(matrix);
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(3f);
            p.setShader(prismSweepSh);
            p.setAlpha(170);
            r.set(-k.rx - 3f, -k.ry - 3f, k.rx + 3f, k.ry + 3f);
            c.drawOval(r, p);
            p.setShader(null);
            p.setAlpha(255);
        } else if ("void".equals(fx)) {
            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 10; i++) {
                double a = Math.toRadians(i * 36 + t * 30);
                float rr = k.rx * (1.05f + 0.18f * (float) Math.sin(t * 2f + i));
                float dx = (float) Math.cos(a) * rr;
                float dy = (float) Math.sin(a) * rr * 1.15f;
                p.setColor(withAlpha(col, 190));
                c.drawCircle(dx, dy, 1.9f, p);
            }
        } else if ("wind".equals(fx)) {
            p.setStyle(Paint.Style.STROKE);
            for (int i = 0; i < 2; i++) {
                float rr = k.rx * (1.15f + i * 0.22f);
                p.setStrokeWidth(2.6f - i * 0.6f);
                p.setColor(withAlpha(i == 0 ? 0xFFFFFFFF : col, 130 - i * 30));
                r.set(-rr, -rr * 1.2f, rr, rr * 1.2f);
                c.save();
                c.rotate(-t * (48f + i * 18f));
                c.drawArc(r, 30f, 210f, false, p);
                c.drawArc(r, 240f, 90f, false, p);
                c.restore();
            }
        } else if ("blossom".equals(fx)) {
            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 14; i++) {
                float ph = (t * 0.28f + i * 0.071f) % 1f;
                float px = -k.rx * 1.2f + (2.4f * k.rx) * ((i * 0.29f + (float) Math.sin(t * 0.6f + i) * 0.12f) % 1f);
                float py = -k.ry * 1.1f + ph * (2.5f * k.ry);
                float sz = 3.4f + (i % 3);
                c.save();
                c.translate(px, py);
                c.rotate(ph * 220f + i * 30f);
                path.reset();
                path.moveTo(0f, -sz);
                path.quadTo(sz * 0.9f, 0f, 0f, sz);
                path.quadTo(-sz * 0.9f, 0f, 0f, -sz);
                path.close();
                p.setColor(withAlpha(i % 2 == 0 ? 0xFFFFC0DA : 0xFFFF9EC4, (int) (210 * (1f - ph * 0.7f))));
                c.drawPath(path, p);
                c.restore();
            }
        } else if ("celestial".equals(fx)) {
            /* drawCrown 이 처리합니다 */
        } else {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2.4f);
            p.setColor(withAlpha(col, 130));
            r.set(-k.rx - 4f, -k.ry - 4f, k.rx + 4f, k.ry + 4f);
            c.drawOval(r, p);
        }
    }

    /* 번개 한 줄 */
    private void bolt(Canvas c, float x, float y, float dx, float dy, float len, int color) {
        lightningArm(c, x, y, dx, dy, len, color, 0);
    }

    /* 지그재그 번개 줄기 — 헤드 둘레에서 바깥으로 갈라지는 3마디 */
    private void lightningArm(Canvas c, float x, float y, float dx, float dy, float len, int color, int seed) {
        float nx = -dy, ny = dx;
        float w1 = ((seed & 1) == 0 ? 1f : -1f) * 3.6f;
        float w2 = ((seed & 2) == 0 ? -1f : 1f) * 2.8f;
        float x1 = x + dx * len * 0.36f + nx * w1, y1 = y + dy * len * 0.36f + ny * w1;
        float x2 = x + dx * len * 0.68f + nx * w2, y2 = y + dy * len * 0.68f + ny * w2;
        float x3 = x + dx * len, y3 = y + dy * len;
        path.reset();
        path.moveTo(x, y);
        path.lineTo(x1, y1);
        path.lineTo(x2, y2);
        path.lineTo(x3, y3);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.7f);
        p.setColor(color);
        c.drawPath(path, p);
        p.setStrokeWidth(0.8f);
        p.setColor(withAlpha(0xFFFFFFFF, 215));
        c.drawPath(path, p);
        /* 줄기 끝의 작은 가지 하나 */
        path.reset();
        path.moveTo(x2, y2);
        path.lineTo(x2 + dx * len * 0.14f + nx * (w2 * 0.9f), y2 + dy * len * 0.14f + ny * (w2 * 0.9f));
        p.setStrokeWidth(0.8f);
        p.setColor(withAlpha(color, 170));
        c.drawPath(path, p);
    }

    /* ============================================================
     * 👑 셀레스티얼 크라운 — 별빛 왕관 + 양옆 날개 + 마법진 오라
     *   웹앱 3D 쇼룸(오팔 프레임·스타라이트 거트·로열 오로라 그립·셀레스티얼 효과)과 같은 모습.
     * ============================================================ */
    private void celestialBehind(Canvas c, float t) {
        int col = fxColor();
        int aura = mix(col, 0xFFE8EEFF, 0.45f);

        /* ① 아래에서 올라오는 빛무리 (스튜디오 조명) */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(celGlowSh);
        glowP.setAlpha(255);
        c.drawCircle(0f, 0f, k.ry * 2.5f, glowP);
        glowP.setShader(null);

        /* ② 위에서 내려오는 빛줄기(콘) — 쇼룸의 스포트라이트 */
        float beamTop = -k.ry * 1.95f;
        for (int b = 0; b < 2; b++) {
            float spread = b == 0 ? 1.0f : 0.62f;
            path.reset();
            path.moveTo(-k.rx * 0.30f * spread, -k.ry * 1.30f);
            path.lineTo(k.rx * 0.30f * spread, -k.ry * 1.30f);
            path.lineTo(k.rx * 0.92f * spread, beamTop);
            path.lineTo(-k.rx * 0.92f * spread, beamTop);
            path.close();
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setShader(celBeamSh);
            p.setAlpha(b == 0 ? 255 : 255);
            c.drawPath(path, p);
            p.setShader(null);
        }

        /* ③ 마법진 — 두 겹 고리 + 회전하는 눈금 + 기울어진 궤도 */
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        float ringA = k.rx * 1.42f, ringB = k.ry * 1.34f;
        p.setStrokeWidth(1.9f);
        p.setColor(withAlpha(aura, 140));
        r.set(-ringA, -ringB, ringA, ringB);
        c.drawOval(r, p);
        p.setStrokeWidth(1.1f);
        p.setColor(withAlpha(0xFFFFFFFF, 110));
        r.set(-ringA * 0.9f, -ringB * 0.9f, ringA * 0.9f, ringB * 0.9f);
        c.drawOval(r, p);
        p.setStrokeWidth(2.6f);
        p.setColor(withAlpha(col, 90));
        r.set(-ringA * 1.16f, -ringB * 1.12f, ringA * 1.16f, ringB * 1.12f);
        c.drawOval(r, p);

        p.setStrokeWidth(1.6f);
        p.setColor(withAlpha(0xFFFFFFFF, 150));
        int ticks = 60;
        for (int i = 0; i < ticks; i++) {
            double a = Math.toRadians(i * (360.0 / ticks) + t * 9.0);
            float cxx = (float) Math.cos(a), cyy = (float) Math.sin(a);
            c.drawLine(cxx * ringA * 1.04f, cyy * ringB * 1.04f,
                    cxx * ringA * 1.11f, cyy * ringB * 1.11f, p);
        }
        for (int i = 0; i < 8; i++) {
            double a = Math.toRadians(i * 45 + t * 9.0);
            float cxx = (float) Math.cos(a), cyy = (float) Math.sin(a);
            p.setStrokeWidth(2.6f);
            p.setColor(withAlpha(aura, 190));
            c.drawLine(cxx * ringA * 1.0f, cyy * ringB * 1.0f,
                    cxx * ringA * 1.18f, cyy * ringB * 1.14f, p);
            p.setStyle(Paint.Style.FILL);
            starPath(path, cxx * ringA * 1.26f, cyy * ringB * 1.2f, 4.6f, 1.9f, 5);
            p.setColor(withAlpha(0xFFFFFFFF, 205));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
        }

        c.save();
        c.rotate(-16f);
        p.setStrokeWidth(2.2f);
        p.setColor(withAlpha(mix(col, 0xFFB08CFF, 0.4f), 105));
        r.set(-k.rx * 1.62f, -k.ry * 0.52f, k.rx * 1.62f, k.ry * 0.52f);
        c.drawOval(r, p);
        for (int i = 0; i < 3; i++) {
            double a = Math.toRadians(t * 26.0 + i * 120.0);
            float ox = (float) Math.cos(a) * k.rx * 1.62f;
            float oy = (float) Math.sin(a) * k.ry * 0.52f;
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(0xFFFFFFFF, 190));
            c.drawCircle(ox, oy, 2.6f, p);
            p.setStyle(Paint.Style.STROKE);
        }
        c.restore();

        drawWing(c, t, -1f);
        drawWing(c, t, 1f);

        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < 18; i++) {
            float ph = (t * 0.16f + i * 0.055f) % 1f;
            double a = Math.toRadians(i * 20 + t * 12.0);
            float rad = 0.55f + 0.62f * ph;
            float sx = (float) Math.cos(a) * ringA * rad;
            float sy = (float) Math.sin(a) * ringB * rad;
            float tw = 1.1f + (float) Math.abs(Math.sin(t * 2.6f + i)) * 1.9f;
            p.setColor(withAlpha(0xFFFFFFFF, (int) (215 * (1f - ph * 0.55f))));
            c.drawCircle(sx, sy, tw, p);
            p.setColor(withAlpha(aura, 70));
            c.drawCircle(sx, sy, tw * 2.8f, p);
        }
    }

    /* 날개 한 쪽 — side(-1 왼쪽, +1 오른쪽) */
    private void drawWing(Canvas c, float t, float side) {
        float flap = (float) Math.sin(t * 1.3f + (side > 0 ? 1.1f : 0f));
        c.save();
        c.scale(side, 1f);
        c.translate(k.rx * 0.88f, -k.ry * 0.34f);

        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(wingGlowSh);
        glowP.setAlpha(255);
        c.drawCircle(k.rx * 0.55f, 0f, k.rx * 0.95f, glowP);
        glowP.setShader(null);

        int feather = mix(fxColor(), 0xFFFFFFFF, 0.62f);
        for (int i = 0; i < 3; i++) {
            float len = k.rx * (1.02f - i * 0.16f);
            float hgt = k.ry * (0.30f - i * 0.06f);
            c.save();
            c.rotate(-38f + i * 16f + flap * 4.5f);
            path.reset();
            path.moveTo(0f, 0f);
            path.quadTo(len * 0.52f, -hgt * 1.35f, len, -hgt * 0.5f);
            path.quadTo(len * 0.74f, hgt * 0.30f, len * 0.30f, hgt * 0.62f);
            path.quadTo(len * 0.12f, hgt * 0.30f, 0f, 0f);
            path.close();
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setShader(wingFeatherSh[i]);
            c.drawPath(path, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.2f);
            p.setColor(withAlpha(0xFFFFFFFF, 210));
            c.drawPath(path, p);
            p.setStrokeWidth(0.7f);
            p.setColor(withAlpha(fxColor(), 160));
            for (int r = 1; r <= 3; r++) {
                float q = r / 4f;
                c.drawLine(len * q * 0.9f, -hgt * (0.8f - q * 0.4f),
                        len * q * 0.96f, hgt * (0.18f + q * 0.2f), p);
            }
            c.restore();
        }
        c.restore();
    }

    /* 황금 왕관 — 헤드 정수리 위에 살짝 떠 있습니다 */
    private void drawCrown(Canvas c, float t) {
        float cw = k.rx * 0.52f;
        float baseY = -k.ry - 6f - (float) Math.sin(t * 1.1f) * 1.6f;
        float hh = cw * 1.02f;

        c.save();
        c.translate(0f, baseY);

        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setShader(crownGlowSh);
        glowP.setAlpha(255);
        c.drawCircle(0f, -hh * 0.55f, cw * 1.55f, glowP);
        glowP.setShader(null);

        /* ① 띠 */
        float bandH = hh * 0.23f;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(crownBandSh);
        r.set(-cw, -bandH, cw, 0f);
        c.drawRoundRect(r, 2.4f, 2.4f, p);
        p.setShader(null);

        /* ② 뾰족이 다섯 */
        float[] px = {-cw * 0.74f, -cw * 0.37f, 0f, cw * 0.37f, cw * 0.74f};
        float[] ph = {hh * 0.46f, hh * 0.68f, hh * 1.02f, hh * 0.68f, hh * 0.46f};
        float bw = cw * 0.30f;
        for (int i = 0; i < 5; i++) {
            path.reset();
            path.moveTo(px[i] - bw, -bandH + 0.5f);
            path.quadTo(px[i] - bw * 0.45f, -bandH - ph[i] * 0.55f, px[i], -bandH - ph[i]);
            path.quadTo(px[i] + bw * 0.45f, -bandH - ph[i] * 0.55f, px[i] + bw, -bandH + 0.5f);
            path.close();
            p.setStyle(Paint.Style.FILL);
            p.setShader(crownSpikeSh);
            c.drawPath(path, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            p.setColor(withAlpha(0xFFFFFFFF, 200));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(i == 2 ? 0xFFE8FBFF : 0xFFFFE9F2, 240));
            c.drawCircle(px[i], -bandH - ph[i], 2.3f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 255));
            c.drawCircle(px[i], -bandH - ph[i], 1.1f, p);
        }

        /* ③ 띠 위 장식 */
        starPath(path, 0f, -bandH * 0.52f, bandH * 0.42f, bandH * 0.17f, 5);
        p.setStyle(Paint.Style.FILL);
        p.setColor(withAlpha(0xFFFFF8D8, 245));
        c.drawPath(path, p);
        p.setColor(withAlpha(0xFFE8FBFF, 230));
        c.drawCircle(-cw * 0.74f, -bandH * 0.52f, bandH * 0.14f, p);
        c.drawCircle(cw * 0.74f, -bandH * 0.52f, bandH * 0.14f, p);

        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.2f);
        p.setColor(withAlpha(0xFF7A4B08, 170));
        c.drawLine(-cw * 0.96f, -0.6f, cw * 0.96f, -0.6f, p);
        c.restore();
    }

    /* 별 — 중심(cx,cy), 바깥 R, 안쪽 r, 꼭짓점 n */
    static void starPath(Path path, float cx, float cy, float R, float rr, int n) {
        path.reset();
        for (int i = 0; i < n * 2; i++) {
            double a = -Math.PI / 2.0 + Math.PI * i / n;
            float rad = (i % 2 == 0) ? R : rr;
            float x = cx + (float) Math.cos(a) * rad;
            float y = cy + (float) Math.sin(a) * rad;
            if (i == 0) path.moveTo(x, y);
            else path.lineTo(x, y);
        }
        path.close();
    }

    /* 장면 전체 — 헤드 원점 그대로 그립니다(부르는 쪽이 translate·scale). 미리보기용 */
    public void drawScene(Canvas c, float t) {
        drawBehind(c, t);
        drawRacket(c, t);
        drawFront(c, t);
    }
}
