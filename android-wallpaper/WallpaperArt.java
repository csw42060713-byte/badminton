/*
 * Shuttlix — 바탕화면·설정 미리보기가 **같은 그림**을 그리게 하는 공용 화가 (v2.2 3D-Closeup · 2026-12-22)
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

    /* 고해상도 오프스크린 캐시 상한 — 큰 화면에서 OOM 으로 조용히 검게 되는 것을 막고,
     * 소프트웨어 Canvas 에서 회전·확대 블릿 비용을 줄입니다(통합 빌드: 1.9M → 0.95M px · SS 1.7 → 1.18). */
    private static final long MAX_CACHE_PIXELS = 950000L;
    private static final float CACHE_SS = 1.5f;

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

    /* v2.2 — 채도를 키웁니다(코발트·크림슨처럼 앱 3D에서 진하게 보이는 프레임용) */
    public static int saturate(int c, float k) {
        int r = (c >> 16) & 0xFF, g = (c >> 8) & 0xFF, b = c & 0xFF;
        float l = 0.2126f * r + 0.7152f * g + 0.0722f * b;
        r = clamp255(l + (r - l) * k);
        g = clamp255(l + (g - l) * k);
        b = clamp255(l + (b - l) * k);
        return 0xFF000000 | (r << 16) | (g << 8) | b;
    }

    private static int clamp255(float v) {
        int i = (int) (v + 0.5f);
        return i < 0 ? 0 : (i > 255 ? 255 : i);
    }

    private static float chromaOf(int c) {
        int r = (c >> 16) & 0xFF, g = (c >> 8) & 0xFF, b = c & 0xFF;
        int mx = Math.max(r, Math.max(g, b)), mn = Math.min(r, Math.min(g, b));
        return (mx - mn) / 255f;
    }

    /* v2.2 거트 — 앱 3D의 어두운 스튜디오 속 거트처럼 형광 채도를 죽이고 차분하게 */
    private static int softenString(int c) {
        float ch = chromaOf(c);
        if (ch > 0.25f) {
            int m = mix(c, 0xFF8E9992, 0.56f);
            return darken(m, 0.18f);
        }
        int m = mix(c, 0xFFCFD9DA, 0.22f);
        return darken(m, 0.14f);
    }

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
    private float cutY;
    private float cutGap;
    private float gapY;

    /* ---- 거트 끊김 임팩트 (통합 빌드 2026-12-23) ----
     *   broken 으로 바뀌는 순간 triggerStringBreak() 가 breakT = 0 으로 시작합니다.
     *    · 0.00~0.30s  끊긴 지점 강한 플래시(금색 후광 + 백색 심 + 십자 광선)
     *    · 0.00~0.22s  스트링 베드 중앙을 스치는 짧은 백색 섬광 스윕
     *    · 0.00~0.42s  충격 링 2겹(백색 · 따뜻한 금색) 이 easeOut 으로 퍼지며 사라짐
     *    · 0.00~0.34s  감쇠 진동(셰이크) — RacketScene 이 라켓 변환에 적용
     *    · 0.00~0.95s  끊긴 섬유 · 스파크 파티클이 사방으로 튀어 중력으로 떨어짐
     *   모든 버퍼는 미리 잡아 두어 트리거 · 매 프레임에서 new 가 없습니다. */
    private static final int MAX_BSPARK = 40;
    private static final int MAX_BFIBER = 14;
    private static final float BREAK_IMPACT_DUR = 1.15f;
    private static final float BREAK_SHAKE_DUR = 0.34f;
    private static final int[] BSPARK_COL = {0xFFFFFBF0, 0xFFF7E9C6, 0xFFFFC968, 0xFFFFDFA0};
    private float breakT = -1f;
    private int breakSeq = 0;
    private long breakRng = 0x2545F4914F6CDD1DL;
    private final float[] bsX = new float[MAX_BSPARK];
    private final float[] bsY = new float[MAX_BSPARK];
    private final float[] bsVX = new float[MAX_BSPARK];
    private final float[] bsVY = new float[MAX_BSPARK];
    private final float[] bsLife = new float[MAX_BSPARK];
    private final float[] bsMax = new float[MAX_BSPARK];
    private final float[] bsSize = new float[MAX_BSPARK];
    private final int[] bsCol = new int[MAX_BSPARK];
    private final float[] bfX = new float[MAX_BFIBER];
    private final float[] bfY = new float[MAX_BFIBER];
    private final float[] bfVX = new float[MAX_BFIBER];
    private final float[] bfVY = new float[MAX_BFIBER];
    private final float[] bfLife = new float[MAX_BFIBER];
    private final float[] bfMax = new float[MAX_BFIBER];
    private final float[] bfRot = new float[MAX_BFIBER];
    private final float[] bfVr = new float[MAX_BFIBER];
    private final float[] bfLen = new float[MAX_BFIBER];

    /* ---- 미리 만들어 둔 그라데이션(매 프레임 새로 만들지 않습니다) ---- */
    private boolean shadersBuilt;
    private int stringBucket = -1;
    private LinearGradient hoopBase, hoopTube, hoopSheen, hoopRim, hoopInner, shaftSh, coneSh, gripSh, grip2Sh, capSh;
    private LinearGradient celBeamSh, crownBandSh, crownSpikeSh, crownSideSh, crownRimSh;
    private LinearGradient[] wingFeatherSh = new LinearGradient[3];
    private RadialGradient glowHaloSh, glowFxSh, glowWarmSh, glowColdSh, charmGlowSh, pearlGlowSh;
    private RadialGradient celGlowSh, celOpalSh, celOpalWarmSh, celOpalCoolSh, wingGlowSh, crownGlowSh, stringTintSh;
    private RadialGradient thunderAuraSh, thunderCoreSh, thunderRaySh;
    private int frameHi, frameLit, frameMid, frameDark;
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

    /* ============================================================
     * 거트 끊김 임팩트 — 트리거 · 진행 · 조회
     * ============================================================ */

    private float nextRand() {
        breakRng ^= (breakRng << 13);
        breakRng ^= (breakRng >>> 7);
        breakRng ^= (breakRng << 17);
        return ((breakRng >>> 40) & 0xFFFFFF) / 16777216f;
    }

    /** 끊긴 구멍의 자리·크기를 정합니다. v2.2 보다 구멍을 넓혀 한눈에 보이게. */
    private void computeCut() {
        float rx = k.rx, ry = k.ry;
        float SX = rx * 0.93f, SY = ry * 0.93f;
        cutJ = 14 + (int) (Math.abs(seed) % 2L);
        cutY = -SY + (2f * SY) * cutJ / 20f;
        cutX = (-0.30f + 0.15f * (Math.abs(seed / 7L) % 5L)) * SX;
        cutGap = SX * 0.42f;     /* 구멍 반폭 */
        gapY = SY * 0.23f;       /* 구멍 반높이 */
    }

    /** 거트가 끊기는 순간 — 임팩트(플래시 · 충격 링 · 진동 · 파편)를 처음부터 재생합니다. */
    public void triggerStringBreak() {
        computeCut();
        breakT = 0f;
        breakSeq++;
        breakRng = 0x9E3779B97F4A7C15L ^ (seed * 0x2545F491L) ^ ((long) breakSeq * 0x632BE59BD9B4E019L);
        if (breakRng == 0L) breakRng = 1L;
        float cx = cutX, cy = cutY;
        for (int i = 0; i < MAX_BSPARK; i++) {
            double a = (Math.PI * 2.0) * i / MAX_BSPARK + (nextRand() - 0.5f) * 0.55f;
            float sp = 135f + nextRand() * 470f;
            bsX[i] = cx + (float) Math.cos(a) * (1.5f + nextRand() * 3f);
            bsY[i] = cy + (float) Math.sin(a) * (1.5f + nextRand() * 3f);
            bsVX[i] = (float) Math.cos(a) * sp;
            bsVY[i] = (float) Math.sin(a) * sp - 70f;
            bsMax[i] = 0.32f + nextRand() * 0.48f;
            bsLife[i] = bsMax[i];
            bsSize[i] = 0.85f + nextRand() * 1.45f;
            bsCol[i] = BSPARK_COL[i % BSPARK_COL.length];
        }
        for (int i = 0; i < MAX_BFIBER; i++) {
            double a = (Math.PI * 2.0) * i / MAX_BFIBER + (nextRand() - 0.5f) * 0.8f;
            float sp = 55f + nextRand() * 160f;
            bfX[i] = cx + (float) Math.cos(a) * 2f;
            bfY[i] = cy + (float) Math.sin(a) * 2f;
            bfVX[i] = (float) Math.cos(a) * sp;
            bfVY[i] = (float) Math.sin(a) * sp - 45f;
            bfMax[i] = 0.55f + nextRand() * 0.42f;
            bfLife[i] = bfMax[i];
            bfRot[i] = nextRand() * TAU;
            bfVr[i] = (nextRand() - 0.5f) * 16f;
            bfLen[i] = 4.5f + nextRand() * 6.5f;
        }
    }

    /** 새 거트로 교체 등 — 진행 중인 끊김 임팩트를 멈춥니다. */
    public void cancelStringBreak() {
        breakT = -1f;
        for (int i = 0; i < MAX_BSPARK; i++) bsLife[i] = 0f;
        for (int i = 0; i < MAX_BFIBER; i++) bfLife[i] = 0f;
    }

    public boolean breakImpactActive() {
        return breakT >= 0f && breakT < BREAK_IMPACT_DUR;
    }

    /** RacketScene.advance(dt) 가 매 프레임 부릅니다 — 임팩트 시간과 파편을 진행. */
    public void advance(float dt) {
        if (breakT >= 0f) {
            if (dt > 0f) {
                if (dt > 0.05f) dt = 0.05f;
                breakT += dt;
                stepBreakParticles(dt);
            }
            if (breakT >= BREAK_IMPACT_DUR) breakT = -1f;
        }
    }

    private void stepBreakParticles(float dt) {
        float drag = 1f - 2.4f * dt;
        if (drag < 0.5f) drag = 0.5f;
        for (int i = 0; i < MAX_BSPARK; i++) {
            if (bsLife[i] <= 0f) continue;
            bsLife[i] -= dt;
            if (bsLife[i] <= 0f) continue;
            bsVX[i] *= drag;
            bsVY[i] = bsVY[i] * drag + 460f * dt;
            bsX[i] += bsVX[i] * dt;
            bsY[i] += bsVY[i] * dt;
        }
        for (int i = 0; i < MAX_BFIBER; i++) {
            if (bfLife[i] <= 0f) continue;
            bfLife[i] -= dt;
            if (bfLife[i] <= 0f) continue;
            bfVX[i] *= (1f - 1.7f * dt);
            bfVY[i] = bfVY[i] * (1f - 1.7f * dt) + 210f * dt;
            bfX[i] += bfVX[i] * dt;
            bfY[i] += bfVY[i] * dt;
            bfRot[i] += bfVr[i] * dt;
        }
    }

    private float breakShakeEnv() {
        float env = (float) Math.exp(-breakT * 10.5f);
        float ramp = breakT < 0.014f ? breakT / 0.014f : 1f;   /* 시작 한 프레임 팝 */
        return env * ramp;
    }

    /** 끊김 진동 — RacketScene 이 라켓 변환에 적용 (mm · 도) */
    public float breakShakeX() {
        if (breakT < 0f || breakT >= BREAK_SHAKE_DUR) return 0f;
        return (float) Math.sin(breakT * 47f) * 9f * breakShakeEnv();
    }

    public float breakShakeY() {
        if (breakT < 0f || breakT >= BREAK_SHAKE_DUR) return 0f;
        return (float) Math.cos(breakT * 41f + 0.4f) * 6.5f * breakShakeEnv();
    }

    public float breakShakeRot() {
        if (breakT < 0f || breakT >= BREAK_SHAKE_DUR) return 0f;
        return (float) Math.sin(breakT * 54f + 0.7f) * 2.8f * breakShakeEnv();
    }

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
            int soft = softenString(k.stringColor);
            int col = broken ? mix(soft, 0xFF9A9078, 0.55f)
                    : mix(soft, 0xFF948A70, 0.36f * wear);
            float rad = Math.max(4f, k.ry * 0.98f);
            stringTintSh = new RadialGradient(0f, 0f, rad,
                    new int[]{withAlpha(col, 7), withAlpha(col, 2), withAlpha(col, 0)},
                    new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP);
            cacheSig = -1;
        }
    }

    private void buildShaders() {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float rxc = rx + hoop * 0.01f, ryc = ry + hoop * 0.01f;
        Shader.TileMode cl = Shader.TileMode.CLAMP;

        /* v2.2 — 프레임 색을 앱 3D 쇼룸의 재질감에 맞춥니다.
         *  · 채도 있는 색(코발트·크림슨·셀레스티아)은 진하게 살리고
         *  · 어두운 무광(매트·카본)은 푸른 회색 환경광을 은은하게 얹습니다. */
        float chroma = chromaOf(fc);
        boolean colorFrame = chroma > 0.16f;
        int fVivid = colorFrame ? saturate(fc, 1.20f) : fc;
        frameMid = colorFrame ? fVivid : mix(fc, 0xFF323E44, 0.36f);
        frameLit = colorFrame ? lighten(fVivid, 0.11f) : mix(fc, 0xFF4E6068, 0.52f);
        frameHi = colorFrame ? mix(frameLit, 0xFFFFFFFF, 0.18f) : mix(fc, 0xFF74868E, 0.56f);
        frameDark = colorFrame ? darken(fVivid, 0.44f) : darken(fc, 0.44f);

        hoopBase = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{frameHi, frameLit, frameMid, frameDark, darken(frameDark, 0.24f)},
                new float[]{0f, 0.18f, 0.46f, 0.82f, 1f}, cl);
        /* 위가 밝고 아래가 어두운 원통형 하이라이트 — 유리·카본의 곡면 광택 */
        hoopTube = new LinearGradient(0f, -ryc, 0f, ryc,
                new int[]{withAlpha(frameHi, 22), withAlpha(frameLit, 10), withAlpha(frameDark, 0),
                        withAlpha(frameDark, 86), withAlpha(0xFF000000, 136)},
                new float[]{0f, 0.26f, 0.48f, 0.78f, 1f}, cl);
        hoopSheen = new LinearGradient(-rxc, -ryc * 1.1f, rxc * 0.9f, ryc * 0.5f,
                new int[]{withAlpha(frameHi, 88), withAlpha(frameLit, 20),
                        withAlpha(frameDark, 0), withAlpha(frameDark, 82)},
                new float[]{0f, 0.28f, 0.54f, 1f}, cl);
        hoopRim = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{withAlpha(frameHi, 118), withAlpha(frameLit, 24),
                        withAlpha(frameDark, 120)},
                new float[]{0f, 0.46f, 1f}, cl);
        hoopInner = new LinearGradient(-rxc, -ryc, rxc, ryc,
                new int[]{withAlpha(frameDark, 150), withAlpha(darken(frameDark, 0.45f), 200),
                        withAlpha(frameDark, 140)},
                new float[]{0f, 0.55f, 1f}, cl);

        /* 샤프트 — 앱(js/racket3d.js)의 어두운 카본 + 가느다란 은빛 스펙큘러 줄 */
        float sw = k.shaftR * 1.12f;
        shaftSh = new LinearGradient(-sw, 0f, sw, 0f,
                new int[]{0xFF13171A, 0xFF48545B, 0xFFD9E2E6, 0xFF8C989F, 0xFF333D43, 0xFF0D1013},
                new float[]{0f, 0.20f, 0.34f, 0.50f, 0.74f, 1f}, cl);

        /* 콘 — 앱과 같은 은색 크롬 플레어: 밝은 스펙큘러 띠 + 어두운 반사 밴드 */
        float gr = k.gripR;
        coneSh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{0xFF232A2F, 0xFFAAB6BC, 0xFFFFFFFF, 0xFFD4DDE2, 0xFF414D54, 0xFF9BA7AD, 0xFF14181B},
                new float[]{0f, 0.16f, 0.30f, 0.40f, 0.58f, 0.76f, 1f}, cl);

        /* 그립 — 좌우 원통 음영 (살짝 차분하게) */
        int gc = k.gripColor;
        gripSh = new LinearGradient(-gr, 0f, gr, 0f,
                new int[]{lighten(gc, 0.10f), lighten(gc, 0.04f), gc, darken(gc, 0.20f), darken(gc, 0.36f)},
                new float[]{0f, 0.20f, 0.50f, 0.82f, 1f}, cl);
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
                0x00FF8080, 0x88FFD9A8, 0x88A8FFC8, 0x888FD8FF,
                0x889C8CFF, 0x88FF9ED8, 0x00FF8080}, null);
        prismSweepSh = new SweepGradient(0f, 0f, new int[]{
                0xFFFF8080, 0xFFFFE07A, 0xFF7AFFA8, 0xFF7AD8FF,
                0xFFB47AFF, 0xFFFF80C8, 0xFFFF8080}, null);

        /* 셀레스티얼 — v2.2: 평면 벡터 마법진 대신 앱 3D같은 다층 오팔 발광 구름 */
        int aura = mix(fxc, 0xFFE8EEFF, 0.45f);
        celGlowSh = new RadialGradient(0f, 0f, k.ry * 2.15f,
                new int[]{withAlpha(aura, 56), withAlpha(aura, 22), 0x00FFFFFF},
                new float[]{0f, 0.5f, 1f}, cl);
        celOpalSh = new RadialGradient(0f, 0f, k.rx * 2.65f,
                new int[]{withAlpha(0xFFE6EEFF, 86), withAlpha(0xFFD2E8FF, 68), withAlpha(0xFFC6DEFF, 44),
                        withAlpha(0xFFD4C6FF, 20), withAlpha(0xFFD4C6FF, 6), 0x00FFFFFF},
                new float[]{0f, 0.26f, 0.48f, 0.70f, 0.88f, 1f}, cl);
        celOpalWarmSh = new RadialGradient(0f, 0f, k.rx * 1.85f,
                new int[]{withAlpha(0xFFFFF8EC, 108), withAlpha(0xFFFFEACC, 60),
                        withAlpha(0xFFFFD4E4, 24), 0x00FFD4E4},
                new float[]{0f, 0.30f, 0.66f, 1f}, cl);
        celOpalCoolSh = new RadialGradient(0f, 0f, k.rx * 2.05f,
                new int[]{withAlpha(0xFF9DDCFF, 70), withAlpha(0xFF8FD0FF, 40),
                        withAlpha(0xFF8FB8FF, 16), 0x008FB8FF},
                new float[]{0f, 0.34f, 0.68f, 1f}, cl);
        celBeamSh = new LinearGradient(0f, -k.ry * 1.95f, 0f, -k.ry * 1.10f,
                new int[]{0x00E8EEFF, withAlpha(aura, 16), 0x00E8EEFF},
                new float[]{0f, 0.55f, 1f}, cl);
        wingGlowSh = new RadialGradient(k.rx * 0.45f, 0f, k.rx * 0.95f,
                new int[]{withAlpha(0xFFEAF2FF, 76), withAlpha(0xFFC8DCFF, 30), 0x00EAF2FF},
                new float[]{0f, 0.55f, 1f}, cl);
        int feather = mix(fxc, 0xFFFFFFFF, 0.62f);
        for (int i = 0; i < 3; i++) {
            float len = k.rx * (1.02f - i * 0.16f);
            wingFeatherSh[i] = new LinearGradient(0f, 0f, len, 0f,
                    new int[]{withAlpha(0xFFFFFFFF, 128), withAlpha(feather, 102),
                            withAlpha(0xFFBFE0FF, 44), 0x00BFE0FF},
                    new float[]{0f, 0.35f, 0.72f, 1f}, cl);
        }
        float cw = k.rx * 0.54f, hh = cw * 1.02f, bandH = hh * 0.24f;
        crownGlowSh = new RadialGradient(0f, -hh * 0.55f, cw * 1.55f,
                new int[]{0x70FFE3A0, 0x24FFD06A, 0x00FFD06A},
                new float[]{0f, 0.48f, 1f}, cl);
        crownBandSh = new LinearGradient(0f, -bandH, 0f, 0f,
                new int[]{0xFFFFF2C0, 0xFFFFD56C, 0xFFE2A62C, 0xFFAA6C12, 0xFF6C4208},
                new float[]{0f, 0.18f, 0.46f, 0.78f, 1f}, cl);
        crownSideSh = new LinearGradient(-cw, 0f, cw, 0f,
                new int[]{0x99FFF8DC, 0x00FFFFFF, 0x00000000, 0x88000000},
                new float[]{0f, 0.28f, 0.55f, 1f}, cl);
        crownSpikeSh = new LinearGradient(0f, -hh, 0f, -bandH,
                new int[]{0xFFFFF4C8, 0xFFFFD470, 0xFFD0901F, 0xFF9C6410},
                new float[]{0f, 0.34f, 0.72f, 1f}, cl);
        crownRimSh = new LinearGradient(-cw, 0f, cw, 0f,
                new int[]{withAlpha(0xFFFFFFFF, 180), withAlpha(0xFFFFFFFF, 60), withAlpha(0xFFFFFFFF, 0)},
                new float[]{0f, 0.55f, 1f}, cl);

        /* 번개 계열 — v2.2: 거트 중앙에서 터지는 푸른 발광 코어 + 번짐 아우라 */
        int tfx = fxColor();
        thunderAuraSh = new RadialGradient(0f, 0f, k.rx * 3.35f,
                new int[]{withAlpha(tfx, 118), withAlpha(tfx, 58), withAlpha(tfx, 18), withAlpha(tfx, 0)},
                new float[]{0f, 0.32f, 0.66f, 1f}, cl);
        thunderCoreSh = new RadialGradient(0f, 0f, k.rx * 1.10f,
                new int[]{withAlpha(lighten(tfx, 0.58f), 158), withAlpha(lighten(tfx, 0.32f), 122),
                        withAlpha(tfx, 58), withAlpha(tfx, 0)},
                new float[]{0f, 0.30f, 0.64f, 1f}, cl);
        thunderRaySh = new RadialGradient(0f, 0f, k.rx * 1.9f,
                new int[]{withAlpha(0xFFFFFFFF, 104), withAlpha(lighten(tfx, 0.4f), 46), withAlpha(tfx, 0)},
                new float[]{0f, 0.38f, 1f}, cl);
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
        int soft = softenString(k.stringColor);
        int col = broken ? mix(soft, 0xFFEFE2BE, 0.70f)
                : mix(soft, 0xFF948A70, 0.38f * wear);
        int alpha = broken ? 224 : (int) (184f - 66f * wear);
        if (alpha < 100) alpha = 100;
        float stroke = broken ? 0.84f : 0.50f + 0.24f * wear;

        int nv = 19, nh = 21;
        float SX = rx * 0.93f, SY = ry * 0.93f;

        /* ② 장력 — 새 거트는 팽팽, 마모되면 조금 처지고, 끊어지면 크게 흘러내립니다 */
        float sag = broken ? SY * 0.115f : SY * 0.06f * wear * wear;

        /* ③ 끊긴 자리 — computeCut() 이 정합니다 (넓어진 구멍) */
        computeCut();

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);

        /* ③-b 안쪽 테두리 그늘 — 거트가 프레임에 닿는 가장자리를 살짝 어둡게(깊이감) */
        p.setStrokeWidth(hoop * 0.80f);
        p.setColor(0x3A000000);
        r.set(-irx + hoop * 0.34f, -iry + hoop * 0.34f, irx - hoop * 0.34f, iry - hoop * 0.34f);
        c.drawOval(r, p);

        /* ③-c 줄 뒤 아주 옅은 번짐 — 실물 거트가 스튜디오 빛을 받아 보이도록 */
        p.setStrokeWidth(1.45f);
        p.setColor(withAlpha(col, 13));
        for (int i = 0; i < nv; i++) {
            float x = -SX + (2f * SX) * i / (nv - 1f);
            c.drawLine(x, -SY, x, SY, p);
        }
        for (int j = 0; j < nh; j++) {
            float y = -SY + (2f * SY) * j / (nh - 1f);
            c.drawLine(-SX, y, SX, y, p);
        }

        p.setStrokeWidth(stroke);
        p.setColor(withAlpha(col, alpha));

        /* ④ 세로줄 — 구멍 안쪽은 사라지고, 끊어진 줄은 끝이 풀립니다 */
        for (int i = 0; i < nv; i++) {
            float x = -SX + (2f * SX) * i / (nv - 1f);
            int la = (int) (alpha * (0.78f + 0.22f * (float) Math.abs(Math.sin(i * 1.37f + 0.6f))));
            p.setColor(withAlpha(col, la));
            float bow = (float) Math.sin(i * 1.7f + t * 0.5f)
                    * SX * (broken ? 0.028f : 0.004f + 0.018f * wear);
            /* 끊긴 구멍은 타원 — 세로줄이 사라지는 높이는 x 위치에 따라 달라집니다(자연스러운 타진 자리) */
            boolean inHoleX = broken && Math.abs(x - cutX) < cutGap;
            if (inHoleX) {
                float u = (x - cutX) / cutGap;
                float eY = gapY * (float) Math.sqrt(Math.max(0f, 1f - u * u));
                float c1 = SX * 0.035f + bow;
                sPath.reset();
                sPath.moveTo(x, -SY);
                sPath.quadTo(x - c1 * 0.2f, cutY - eY - gapY * 0.25f, x + c1, cutY - eY);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(x, SY);
                sPath.quadTo(x + c1 * 0.2f, cutY + eY + gapY * 0.25f, x - c1, cutY + eY);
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
            int la = (int) (alpha * (0.72f + 0.24f * (float) Math.abs(Math.cos(j * 1.13f + 0.4f))));
            p.setColor(withAlpha(col, la));
            float droop = sag * (1f + 0.45f * (float) Math.cos(j * 0.95f));
            boolean inHoleY = broken && Math.abs(y - cutY) < gapY;
            if (broken && Math.abs(j - cutJ) == 1) droop *= 0.6f;
            if (inHoleY) {
                float v = (y - cutY) / gapY;
                float eX = cutGap * (float) Math.sqrt(Math.max(0f, 1f - v * v));
                sPath.reset();
                sPath.moveTo(-SX, y);
                sPath.quadTo(-SX * 0.55f, y + droop * 1.25f, cutX - eX, y - droop * 0.30f);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(SX, y);
                sPath.quadTo(SX * 0.55f, y + droop * 1.25f, cutX + eX, y - droop * 0.24f);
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
            p.setStrokeWidth(0.26f);
            p.setColor(withAlpha(lighten(col, 0.38f), (int) (18f * (1f - wear))));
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
            p.setStrokeWidth(0.45f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (58f * (1f - wear))));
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
        int gromCol = mix(col, 0xFFDCE6E2, 0.40f);
        p.setStyle(Paint.Style.FILL);
        int gN = 42;
        for (int n = 0; n < gN; n++) {
            double a = TAU * n / gN;
            float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
            float px = ca * gx, py = sa * gy;
            float lit = 0.5f + 0.5f * Math.max(0f, -(ca * 0.55f + sa * 0.84f));
            p.setColor(0xB40A0D10);
            c.drawCircle(px, py, 1.18f, p);
            p.setColor(withAlpha(gromCol, (int) (34 + 92 * lit)));
            c.drawCircle(px - 0.13f, py - 0.20f, 0.70f, p);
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

    /* 끊어진 자리의 겹 — 스텐실 위에 한 번 더 그려 '끊어졌다'가 반드시 보이게 (매 프레임 움직이는 부분)
     *  통합 빌드 2026-12-23: 구멍을 넓히고, 끊어진 빈 자리(어두운 그늘) · 말려 올라간 끝 ·
     *  길게 아래로 처져 흔들리는 세로·가로 가닥(각 3가닥) · 풀린 섬유를 굵고 밝게 그립니다. */
    private void drawBreakOverlay(Canvas c, float t, RectF head) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float irx = rx - hoop * 0.56f;
        float iry = ry - hoop * 0.56f;
        if (!(irx > 6f) || !(iry > 6f)) return;
        computeCut();
        sRect.set(-irx, -iry, irx, iry);
        c.save();
        path2.reset();
        path2.addOval(sRect, Path.Direction.CW);
        c.clipPath(path2);

        int cream = 0xFFFBF3DD;
        int creamEdge = 0xCC241E14;

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);

        /* ⓪ 끊어진 빈 자리 — 스텐실·배경이 비쳐 보이지 않게 어두운 그늘 3겹(부드러운 가장자리) */
        p.setStyle(Paint.Style.FILL);
        float hw = cutGap * 1.02f, hh = gapY * 1.02f;
        p.setColor(0x66020A07);
        bfOval(c, cutX, cutY, hw * 1.12f, hh * 1.12f);
        p.setColor(0x99020A07);
        bfOval(c, cutX, cutY, hw * 0.88f, hh * 0.88f);
        p.setColor(0xCC010604);
        bfOval(c, cutX, cutY, hw * 0.56f, hh * 0.56f);

        /* ① 말려 올라간 끊긴 줄 끝 4곳 — 어두운 테두리 + 밝은 크림 코어(대비 강화) */
        float lx = cutX - cutGap, rx2 = cutX + cutGap;
        float ly = cutY + gapY * 0.10f, ry2 = cutY - gapY * 0.06f;
        float vx = cutX + cutGap * 0.10f;
        float topY = cutY - gapY, botY = cutY + gapY;

        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        for (int pass = 0; pass < 2; pass++) {
            p.setStrokeWidth(pass == 0 ? 4.6f : 2.6f);
            p.setColor(pass == 0 ? creamEdge : cream);

            /* 왼쪽 가로줄 끝 — 살짝 위로 꺾여 말림(짧게) */
            sPath.reset();
            sPath.moveTo(lx, ly);
            sPath.cubicTo(lx - cutGap * 0.24f, ly - gapY * 0.10f,
                    lx - cutGap * 0.36f, ly - gapY * 0.34f,
                    lx - cutGap * 0.24f, ly - gapY * 0.58f);
            c.drawPath(sPath, p);

            /* 오른쪽 가로줄 끝 */
            sPath.reset();
            sPath.moveTo(rx2, ry2);
            sPath.cubicTo(rx2 + cutGap * 0.24f, ry2 - gapY * 0.10f,
                    rx2 + cutGap * 0.36f, ry2 - gapY * 0.32f,
                    rx2 + cutGap * 0.24f, ry2 - gapY * 0.56f);
            c.drawPath(sPath, p);

            /* 위쪽 세로줄 끝 — 위로 말려 */
            sPath.reset();
            sPath.moveTo(vx, topY);
            sPath.cubicTo(vx - gapY * 0.18f, topY - gapY * 0.20f,
                    vx - gapY * 0.34f, topY - gapY * 0.40f,
                    vx - gapY * 0.22f, topY - gapY * 0.60f);
            c.drawPath(sPath, p);

            /* 아래쪽 세로줄 끝 */
            sPath.reset();
            sPath.moveTo(vx, botY);
            sPath.cubicTo(vx + gapY * 0.18f, botY + gapY * 0.20f,
                    vx + gapY * 0.34f, botY + gapY * 0.40f,
                    vx + gapY * 0.22f, botY + gapY * 0.60f);
            c.drawPath(sPath, p);
        }

        /* ② 길게 아래로 처져 흔들리는 세로 가닥 3개 (구멍 위쪽에서 아래로) — 라켓마다 조금씩 다르게 */
        float swayA = (float) Math.sin(t * 1.35f) * 2.6f;
        float swayB = (float) Math.sin(t * 1.18f + 1.7f) * 2.2f;
        for (int pass = 0; pass < 2; pass++) {
            p.setStrokeWidth(pass == 0 ? 2.3f : 1.15f);
            p.setColor(pass == 0 ? creamEdge : cream);
            for (int i = 0; i < 3; i++) {
                float j = (float) Math.abs(Math.sin(seed * 0.0013d + i * 2.1d));
                float hx = cutX + ((i - 1) * 0.50f + (i == 1 ? 0.10f : 0f) + (j - 0.5f) * 0.16f) * cutGap;
                float endY = cutY + gapY + iry * (0.60f + 0.20f * j);
                float len = endY - cutY;
                float sw = (i % 2 == 0 ? swayA : swayB) * (1f + 0.18f * i);
                sPath.reset();
                sPath.moveTo(hx, cutY - gapY + 1f);
                sPath.cubicTo(hx + sw * 0.5f, cutY - gapY + len * 0.30f,
                        hx - sw * 0.9f, cutY + gapY + len * 0.72f,
                        hx + sw, endY);
                c.drawPath(sPath, p);
                /* 끝이 살짝 말려 올라감 */
                sPath.reset();
                sPath.moveTo(hx + sw, endY);
                sPath.quadTo(hx + sw + 2.4f, endY + 3.2f, hx + sw - 1.6f, endY + 5.0f);
                c.drawPath(sPath, p);
            }
        }

        /* ③ 가로줄 가닥 3개 — 구멍 좌우 끝에서 아래로 길게 흘러내려 흔들림 */
        for (int pass = 0; pass < 2; pass++) {
            p.setStrokeWidth(pass == 0 ? 2.3f : 1.15f);
            p.setColor(pass == 0 ? creamEdge : cream);
            for (int i = 0; i < 3; i++) {
                float y0 = cutY - gapY * 0.55f + gapY * 0.62f * i;
                float sw = (i % 2 == 0 ? swayB : swayA) * 1.15f;
                float drop = iry * (0.50f + 0.10f * i);
                float ex = (i % 2 == 0) ? cutX - cutGap * 0.18f : cutX + cutGap * 0.20f;
                float ey = cutY + drop;
                sPath.reset();
                sPath.moveTo(lx + cutGap * 0.04f, y0);
                sPath.cubicTo(lx + cutGap * 0.20f + sw * 0.4f, y0 + drop * 0.34f,
                        ex - cutGap * 0.30f - sw * 0.6f, y0 + drop * 0.72f,
                        ex + sw, ey);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(ex + sw, ey);
                sPath.quadTo(ex + sw - 2.2f, ey + 3.0f, ex + sw + 1.8f, ey + 4.6f);
                c.drawPath(sPath, p);
                if (i != 1) {
                    /* 오른쪽 끝에서도 한 가닥 */
                    sPath.reset();
                    sPath.moveTo(rx2 - cutGap * 0.04f, y0 + gapY * 0.12f);
                    sPath.cubicTo(rx2 - cutGap * 0.22f - sw * 0.3f, y0 + drop * 0.30f,
                            cutX + cutGap * 0.46f + sw * 0.5f, y0 + drop * 0.62f,
                            cutX + cutGap * 0.34f - sw * 0.8f, cutY + drop * 0.78f);
                    c.drawPath(sPath, p);
                }
            }
        }

        /* ④ 풀린 섬유 다발 — 네 끝에 밝은 크림(굵기·길이 강화) */
        p.setStrokeWidth(0.78f);
        p.setColor(withAlpha(cream, 240));
        float[][] tips = {
                {lx - cutGap * 0.24f, ly - gapY * 0.58f, -2.4f},
                {rx2 + cutGap * 0.24f, ry2 - gapY * 0.56f, -0.7f},
                {vx - gapY * 0.22f, topY - gapY * 0.60f, -2.0f},
                {vx + gapY * 0.22f, botY + gapY * 0.60f, 1.0f}
        };
        for (int k2 = 0; k2 < tips.length; k2++) {
            for (int n = 0; n < 6; n++) {
                float ang = tips[k2][2] + (n - 2.5f) * 0.30f;
                float ln = 3.0f + (n % 3) * 2.0f;
                c.drawLine(tips[k2][0], tips[k2][1],
                        tips[k2][0] + (float) Math.cos(ang) * ln,
                        tips[k2][1] + (float) Math.sin(ang) * ln, p);
            }
        }

        /* ⑤ 끊어진 자리 표시 — 아주 옅은 따뜻한 금빛 기운(셰이더 없이 원 3겹) */
        float pulse = 0.55f + 0.45f * (float) Math.sin(t * 3.1f);
        p.setStyle(Paint.Style.FILL);
        for (int n = 0; n < 3; n++) {
            p.setColor(withAlpha(0xFFFFC46A, (int) ((8f + n * 5f) * pulse)));
            c.drawCircle(cutX, cutY, irx * (0.16f + n * 0.11f), p);
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.BUTT);
        c.restore();
    }

    private void bfOval(Canvas c, float cx, float cy, float hrx, float hry) {
        r.set(cx - hrx, cy - hry, cx + hrx, cy + hry);
        c.drawOval(r, p);
    }

    /* 끊어지는 순간의 임팩트 — 플래시 · 방사형 버스트 · 섬광 스윕 · 충격 링 2겹 · 튀는 섬유/스파크.
     *  "탁! 핑!" 하고 터지는 느낌이 한눈에 보이도록 통합 빌드에서 한층 키웠습니다.
     *  라켓 로컬 좌표(mm)에서 그립니다. 매 프레임 할당 없음. */
    private void drawBreakImpact(Canvas c, float t) {
        float bt = breakT;
        if (bt < 0f) return;
        float rx = k.rx, ry = k.ry;
        computeCut();

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);

        /* ⓪ 헤드 전체를 감싸는 짧은 확산 섬광 — 터지는 순간 화면이 '번쩍' */
        if (bt < 0.16f) {
            float a = 1f - bt / 0.16f;
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(0xFFFFE7B0, (int) (34 * a * a)));
            c.drawCircle(cutX, cutY, rx * 1.02f, p);
            p.setColor(withAlpha(0xFFFFF6E0, (int) (58 * a * a * a)));
            c.drawCircle(cutX, cutY, rx * 0.70f, p);
        }

        /* ① 충격 링 2겹 — 백색(빠름) + 따뜻한 금색(조금 늦고 크게), 헤드 밖까지 퍼짐 */
        for (int i = 0; i < 2; i++) {
            float delay = i == 0 ? 0f : 0.045f;
            float kk = (bt - delay) / 0.42f;
            if (kk <= 0f || kk >= 1f) continue;
            float e = 1f - (1f - kk) * (1f - kk);          /* easeOut */
            float rad = 3f + rx * (i == 0 ? 1.18f : 1.44f) * e;
            float a = 1f - kk;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(0.8f, (i == 0 ? 5.6f : 4.0f) * a + 0.6f));
            p.setColor(i == 0 ? withAlpha(0xFFFFFFFF, (int) (250 * a * a))
                    : withAlpha(0xFFFFC66E, (int) (235 * a)));
            c.drawCircle(cutX, cutY, rad, p);
            if (i == 0) {
                /* 흰 링 안쪽 얇은 보조 링 — '핑' 하고 번지는 느낌 */
                p.setStrokeWidth(Math.max(0.6f, 2.0f * a + 0.4f));
                p.setColor(withAlpha(0xFFFFF4DC, (int) (200 * a * a)));
                c.drawCircle(cutX, cutY, rad * 0.80f, p);
            } else {
                /* 금색 링 바깥 얇은 잔물결 */
                p.setStrokeWidth(Math.max(0.5f, 1.6f * a + 0.4f));
                p.setColor(withAlpha(0xFFFFE3A8, (int) (150 * a * a)));
                c.drawCircle(cutX, cutY, rad * 1.10f, p);
            }
        }

        /* ①-b 방사형 버스트 — 끊긴 지점에서 사방으로 뻗는 백색·금색 광선 10줄기 */
        if (bt < 0.20f) {
            float kk = bt / 0.20f;
            float a = 1f - kk;
            float e = 1f - (1f - kk) * (1f - kk);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            float r0 = rx * 0.16f + rx * 0.20f * e;
            float r1 = rx * (0.50f + 0.55f * e);
            for (int i = 0; i < 10; i++) {
                double ang = Math.PI * 2.0 * i / 10.0 + 0.22;
                float ca = (float) Math.cos(ang), sa = (float) Math.sin(ang);
                float len = (i % 2 == 0) ? r1 : (r1 * 0.74f);
                p.setStrokeWidth(Math.max(0.6f, ((i % 2 == 0) ? 2.6f : 1.7f) * a + 0.4f));
                p.setColor(i % 2 == 0 ? withAlpha(0xFFFFFFFF, (int) (225 * a * a))
                        : withAlpha(0xFFFFC66E, (int) (205 * a)));
                c.drawLine(cutX + ca * r0, cutY + sa * r0,
                        cutX + ca * len, cutY + sa * len, p);
            }
            p.setStrokeCap(Paint.Cap.BUTT);
        }

        /* ② 스트링 베드 중앙을 스치는 짧은 백색 섬광 스윕 (두껍고 밝게) */
        if (bt < 0.24f) {
            float kk = bt / 0.24f;
            float e = 1f - (1f - kk) * (1f - kk);
            float sweepY = cutY - ry * 0.58f + ry * 1.16f * e;
            float a = (1f - kk) * (1f - kk);
            float sx = rx * 0.93f;
            c.save();
            sRect.set(-rx + k.hoop * 0.56f, -ry + k.hoop * 0.56f, rx - k.hoop * 0.56f, ry - k.hoop * 0.56f);
            path2.reset();
            path2.addOval(sRect, Path.Direction.CW);
            c.clipPath(path2);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeWidth(15f * (1f - kk * 0.5f));
            p.setColor(withAlpha(0xFFFFF1D2, (int) (88 * a)));
            c.drawLine(-sx, sweepY, sx, sweepY, p);
            p.setStrokeWidth(5.2f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (240 * a)));
            c.drawLine(-sx, sweepY, sx, sweepY, p);
            p.setStrokeWidth(2.6f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (180 * a)));
            c.drawLine(cutX, sweepY - ry * 0.34f, cutX, sweepY + ry * 0.34f, p);
            p.setStrokeCap(Paint.Cap.BUTT);
            c.restore();
        }

        /* ③ 끊긴 지점의 강한 플래시 — 따뜻한 금색 후광 + 백색 중앙 + 백색 심 + 큰 십자 광선 */
        if (bt < 0.34f) {
            float kk = bt / 0.34f;
            float a = 1f - kk;
            float grow = 0.55f + 0.45f * (1f - (1f - kk) * (1f - kk));
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(0xFFFFB24D, (int) (120 * a * a)));
            c.drawCircle(cutX, cutY, rx * 0.62f * grow, p);
            p.setColor(withAlpha(0xFFFFE3A8, (int) (175 * a * a)));
            c.drawCircle(cutX, cutY, rx * 0.38f * grow, p);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (235 * a * a * a)));
            c.drawCircle(cutX, cutY, rx * 0.22f * grow, p);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (255 * a)));
            c.drawCircle(cutX, cutY, Math.max(1.4f, rx * 0.075f * (0.4f + a)), p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeWidth(Math.max(0.7f, 2.8f * a + 0.5f));
            p.setColor(withAlpha(0xFFFFFFFF, (int) (220 * a * a)));
            float fl = rx * 0.86f * grow;
            c.drawLine(cutX - fl, cutY, cutX + fl, cutY, p);
            c.drawLine(cutX, cutY - fl * 0.72f, cutX, cutY + fl * 0.72f, p);
            /* 대각선 짧은 광선 4개 */
            p.setStrokeWidth(Math.max(0.5f, 1.7f * a + 0.4f));
            p.setColor(withAlpha(0xFFFFE9BF, (int) (170 * a * a)));
            float dg = fl * 0.48f;
            c.drawLine(cutX - dg, cutY - dg * 0.72f, cutX + dg, cutY + dg * 0.72f, p);
            c.drawLine(cutX - dg, cutY + dg * 0.72f, cutX + dg, cutY - dg * 0.72f, p);
            p.setStrokeCap(Paint.Cap.BUTT);
        }

        /* ④ 끊긴 거트 섬유 — 짧은 곡선 조각이 회전하며 튀어 중력으로 떨어짐 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        for (int i = 0; i < MAX_BFIBER; i++) {
            if (bfLife[i] <= 0f) continue;
            float ratio = bfLife[i] / bfMax[i];
            float a = ratio < 0.35f ? ratio / 0.35f : 1f;
            float len = bfLen[i];
            float ca = (float) Math.cos(bfRot[i]), sa = (float) Math.sin(bfRot[i]);
            p.setStrokeWidth(0.72f);
            p.setColor(withAlpha(0xFFF8F0DA, (int) (235 * a)));
            sPath.reset();
            sPath.moveTo(bfX[i] - ca * len * 0.5f, bfY[i] - sa * len * 0.5f);
            sPath.quadTo(bfX[i] - sa * len * 0.34f, bfY[i] + ca * len * 0.34f,
                    bfX[i] + ca * len * 0.5f, bfY[i] + sa * len * 0.5f);
            c.drawPath(sPath, p);
        }
        p.setStrokeCap(Paint.Cap.BUTT);

        /* ⑤ 스파크 — 속도 방향 꼬리 + 밝은 심, 따뜻한 금색·백색 */
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < MAX_BSPARK; i++) {
            if (bsLife[i] <= 0f) continue;
            float ratio = bsLife[i] / bsMax[i];
            float a = ratio < 0.4f ? ratio / 0.4f : 1f;
            float r = bsSize[i] * (0.45f + 0.55f * ratio);
            float vx = bsVX[i], vy = bsVY[i];
            float sp = (float) Math.sqrt(vx * vx + vy * vy);
            if (sp > 30f) {
                float tail = Math.min(16f, sp * 0.030f);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeCap(Paint.Cap.ROUND);
                p.setStrokeWidth(Math.max(0.55f, r * 0.95f));
                p.setColor(withAlpha(bsCol[i], (int) (170 * a)));
                c.drawLine(bsX[i], bsY[i],
                        bsX[i] - vx / sp * tail, bsY[i] - vy / sp * tail, p);
                p.setStyle(Paint.Style.FILL);
            }
            p.setColor(withAlpha(bsCol[i], (int) (250 * a)));
            c.drawCircle(bsX[i], bsY[i], r, p);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (220 * a)));
            c.drawCircle(bsX[i], bsY[i], Math.max(0.4f, r * 0.45f), p);
        }
        p.setStrokeCap(Paint.Cap.BUTT);
    }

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
        /* 통합 빌드: 기본 효과(none)의 숨 쉬는 헤일로는 RacketScene 배경 베이크에 들어갔습니다.
         *  매 프레임 큰 방사형 그라데이션을 다시 칠하던 비용을 없앴습니다. */
        if ("none".equals(fx)) {
            return;
        }
        float breath = 0.5f + 0.5f * (float) Math.sin(t * 1.55f);
        /* 앱의 스튜디오 헤일로 — 어떤 효과를 골랐든 라켓 뒤에 숨 쉬는 은은한 빛 */
        if ("thunder".equals(fx) || "spark".equals(fx) || "goldbolt".equals(fx)) {
            /* v2.2 번개 계열 — 헤드 뒤로 번지는 푸른 발광 구름 + 거트 뒤 코어 발광.
             *  코어를 라켓 뒤에 깔아 거트 격자와 스텐실이 또렷하게 살아나게 합니다. */
            drawGlow(c, thunderAuraSh, k.rx * 3.35f, (int) (188 + 44 * Math.sin(t * 1.9f)));
            drawGlow(c, thunderCoreSh, k.rx * 1.06f, (int) (186 + 26 * Math.sin(t * 6.9f)));
            return;
        }
        drawGlow(c, glowHaloSh, glowHaloR, (int) (120 + 56 * breath));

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
        if (breakT >= 0f) drawBreakImpact(c, t);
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
        float swTop = shaftR * 1.10f;       /* 반폭 */
        float swBot = shaftR * 0.86f;       /* 아래로 슬림하게 떨어지는 테이퍼 */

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
        p.setStrokeWidth(0.6f);
        p.setColor(withAlpha(frameHi, 78));
        sPath.reset();
        sPath.moveTo(-nw * 0.92f, nTop + 1f);
        sPath.quadTo(-nw * 0.66f, yNeck - 3f, -swTop * 1.0f, yNeck + 1.5f);
        c.drawPath(sPath, p);

        /* T 조인트 목 칼라 — v2.2: 작고 차분하게 스며든 포인트 (앱의 T조인트 장식) */
        p.setStyle(Paint.Style.FILL);
        p.setShader(hoopBase);
        r.set(-nw * 0.92f, ry - hoop * 0.50f, nw * 0.92f, ry + hoop * 0.14f);
        c.drawRoundRect(r, 2.4f, 2.4f, p);
        p.setShader(hoopTube);
        c.drawRoundRect(r, 2.4f, 2.4f, p);
        p.setShader(null);
        p.setColor(withAlpha(mix(accent, frameMid, 0.14f), 228));
        r.set(-nw * 0.50f, ry - hoop * 0.14f, nw * 0.50f, ry + hoop * 0.22f);
        c.drawRoundRect(r, 1.5f, 1.5f, p);
        p.setColor(withAlpha(lighten(accent, 0.50f), 118));
        r.set(-nw * 0.42f, ry - hoop * 0.10f, nw * 0.20f, ry + hoop * 0.02f);
        c.drawRoundRect(r, 0.5f, 0.5f, p);
        p.setColor(withAlpha(darken(accent, 0.55f), 105));
        r.set(-nw * 0.48f, ry + hoop * 0.14f, nw * 0.48f, ry + hoop * 0.22f);
        c.drawRoundRect(r, 0.5f, 0.5f, p);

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
        p.setStrokeWidth(0.26f);
        p.setColor(0x33000000);
        c.drawPath(path, p);
        p.setStyle(Paint.Style.FILL);

        /* ③ 콘 — v2.2: 은색 크롬 플레어 (수직 스펙큘러 띠 · 어두운 반사 밴드 · 얇은 목 칼라) */
        float coneW = swBot * 1.72f;
        path.reset();
        path.moveTo(-coneW, yConeTop);
        path.cubicTo(-coneW * 0.90f, yConeTop + (yGripTop - yConeTop) * 0.46f,
                -gripR * 0.64f, yConeTop + (yGripTop - yConeTop) * 0.80f,
                -gripR * 0.99f, yGripTop);
        path.lineTo(gripR * 0.99f, yGripTop);
        path.cubicTo(gripR * 0.64f, yConeTop + (yGripTop - yConeTop) * 0.80f,
                coneW * 0.90f, yConeTop + (yGripTop - yConeTop) * 0.46f,
                coneW, yConeTop);
        path.close();
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(coneSh);
        c.drawPath(path, p);
        p.setShader(null);
        /* 콘 위 가느다란 수직 스펙큘러 — 왼쪽 위에서 떨어지는 빛 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(0.85f);
        p.setColor(withAlpha(0xFFFFFFFF, 150));
        c.drawLine(-coneW * 0.36f, yConeTop + 2.4f, -gripR * 0.34f, yGripTop - 2.6f, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        /* 콘의 어두운 오른쪽 외곽 — 부드럽게 */
        p.setStrokeWidth(0.42f);
        p.setColor(0x42000000);
        c.drawPath(path, p);
        /* 목 칼라 — 샤프트와 콘 사이의 얇은 메탈 링 */
        p.setStyle(Paint.Style.FILL);
        p.setShader(coneSh);
        r.set(-swBot * 1.08f, yConeTop - 1.8f, swBot * 1.08f, yConeTop + 1.5f);
        c.drawRoundRect(r, 0.9f, 0.9f, p);
        p.setShader(null);
        p.setColor(withAlpha(0xFFFFFFFF, 110));
        r.set(-swBot * 0.80f, yConeTop - 1.4f, swBot * 0.10f, yConeTop - 0.5f);
        c.drawRoundRect(r, 0.3f, 0.3f, p);

        /* ④ 그립 — 좌우 원통 음영 + 감김 결 */
        drawGrip(c, yGripTop, yGripBot, gripR);

        /* ⑤ 콘/그립 경계의 포인트 링 (앱의 얇은 토러스) */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(withAlpha(mix(accent, 0xFFFFFFFF, 0.05f), 236));
        r.set(-gripR * 0.985f, yGripTop - 0.8f, gripR * 0.985f, yGripTop + 1.2f);
        c.drawRoundRect(r, 1.1f, 1.1f, p);
        p.setColor(withAlpha(lighten(accent, 0.55f), 120));
        r.set(-gripR * 0.84f, yGripTop - 0.55f, gripR * 0.34f, yGripTop + 0.10f);
        c.drawRoundRect(r, 0.4f, 0.4f, p);
        p.setColor(withAlpha(darken(accent, 0.55f), 100));
        r.set(-gripR * 0.980f, yGripTop + 0.75f, gripR * 0.980f, yGripTop + 1.35f);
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
        p.setColor(withAlpha(0xFFFFFFFF, 58));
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
            p.setStrokeWidth(0.8f);
            p.setColor(withAlpha(0xFFFFFFFF, 46));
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
            p.setStrokeWidth(0.8f);
            p.setColor(withAlpha(0xFFFFFFFF, 30));
            for (float y = top - 30f; y < bot + 30f; y += step * 2f) {
                c.drawLine(-gB, y + step * 0.1f, gB, y - step * 1.05f, p);
            }
        } else if ("perf".equals(weave)) {
            /* 천공 오버그립 — 촘촘한 구멍 + 비스듬한 랩핑 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(darken(k.gripColor, 0.55f), 104));
            float step = 4.6f, row = 0;
            for (float y = top + 3f; y < bot - 2f; y += step, row++) {
                float off = (row % 2 == 0) ? 0f : step * 0.5f;
                for (float x = -gB + 2.6f + off; x < gB - 2.2f; x += step) {
                    c.drawCircle(x, y, 1.1f, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.72f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.36f), 38));
            for (float y = top - 6f; y < bot + 6f; y += 7.4f) {
                c.drawLine(-gB, y, gB, y - 3.2f, p);
            }
        } else if ("towel".equals(weave)) {
            /* 타월 — 보송한 가로 결 + 나선 감김 홈 */
            p.setStyle(Paint.Style.STROKE);
            for (float y = top + 1.2f; y < bot; y += 1.9f) {
                p.setStrokeWidth(0.58f);
                p.setColor(withAlpha(darken(k.gripColor, 0.38f), 50));
                c.drawLine(-gB - 1f, y, gB + 1f, y - 0.5f, p);
                p.setStrokeWidth(0.40f);
                p.setColor(withAlpha(lighten(k.gripColor, 0.42f), 24));
                c.drawLine(-gB - 1f, y + 0.75f, gB + 1f, y + 0.25f, p);
            }
            p.setStrokeWidth(0.40f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.40f), 16));
            for (float x = -gB + 2.2f; x < gB; x += 3.0f) {
                c.drawLine(x, top, x, bot, p);
            }
            /* 타월 보송한 미세 결 (캐시에 한 번만 굽습니다) */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(lighten(k.gripColor, 0.40f), 18));
            int tr = 0;
            for (float y = top + 1.4f; y < bot - 1f; y += 2.3f, tr++) {
                float off = (tr & 1) == 0 ? 0f : 2.1f;
                for (float x = -gB + 1.8f + off; x < gB - 1.2f; x += 4.2f) {
                    c.drawCircle(x, y, 0.52f, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            /* 타월 위로 한 번씩 감기는 홈 */
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(darken(k.gripColor, 0.52f), 58));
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
        p.setColor(0x36000000);
        r.set(gB * 0.45f, top - 1f, gB + 1f, bot + 1f);
        c.drawRect(r, p);
        p.setColor(0x14FFFFFF);
        r.set(-gB * 0.74f, top - 1f, -gB * 0.50f, bot + 1f);
        c.drawRect(r, p);
        p.setColor(0x0AFFFFFF);
        r.set(-gB * 0.44f, top - 1f, -gB * 0.30f, bot + 1f);
        c.drawRect(r, p);
        /* 위/아래 접힘 그늘 */
        p.setColor(0x26000000);
        r.set(-gB - 1f, top, gB + 1f, top + 3.2f);
        c.drawRect(r, p);
        r.set(-gB - 1f, bot - 3.6f, gB + 1f, bot + 1f);
        c.drawRect(r, p);

        /* 그립 각인(이니셜) — 그립 축을 따라 세로로.
         *  어두운 그립엔 밝은 금색 · 밝은 그립엔 짙은 잉크(웹앱 inkOf 와 같음). */
        String ink = WallpaperConfig.initialOf(k.initial);
        if (ink.length() > 0) {
            int inkColor = lumOf(k.gripColor) < 0.32f ? 0xFFEEDCA4 : 0xFF1B1F26;
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(Math.max(4f, Math.min(gB * 1.06f, hh * 0.215f)));
            c.save();
            c.translate(0f, top + hh * 0.5f);
            c.rotate(-90f);
            p.setColor(0x70000000);
            c.drawText(ink, 0.30f, p.getTextSize() * 0.35f + 0.30f, p);
            p.setColor(withAlpha(inkColor, 174));
            c.drawText(ink, 0f, p.getTextSize() * 0.35f, p);
            c.restore();
        }
        c.restore();
    }

    /* 나선 랩핑 홈 — 아래→위로 비스듬히 감긴 선(그늘 + 미세 하이라이트) */
    private void drawWrapLines(Canvas c, float top, float bot, float gB, int c1, int c2, boolean darkOnly) {
        p.setStyle(Paint.Style.STROKE);
        float pitch = 5.0f;
        float tilt = 2.6f;
        for (float y = top - 8f; y < bot + 8f; y += pitch) {
            p.setStrokeWidth(0.70f);
            p.setColor(withAlpha(darken(c1, 0.52f), darkOnly ? 110 : 86));
            c.drawLine(-gB - 1f, y, gB + 1f, y - tilt, p);
            if (!darkOnly) {
                p.setStrokeWidth(0.36f);
                p.setColor(withAlpha(lighten(c1, 0.36f), 40));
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

    /* ---------- 프레임 — v2.2: 앱 3D의 말끔한 곡면 셰이딩(하드 아웃라인 완화, 다중 그라데이션) ---------- */
    private void drawFrame(Canvas c, float t) {
        float rx = k.rx, ry = k.ry, hoop = k.hoop;
        float rxc = rx + hoop * 0.01f, ryc = ry + hoop * 0.01f;
        float hw = hoop * 1.14f;
        boolean metal = "metal".equals(finish);
        boolean irid = "irid".equals(finish);
        boolean colorFrame = chromaOf(fc) > 0.16f;

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);

        /* (a) 기본 원통 — 대각선 환경광 + 위/아래 원통 그라데이션을 겹쳐 곡면처럼 */
        p.setStrokeWidth(hw);
        p.setShader(hoopBase);
        p.setAlpha(255);
        oval(c, rxc, ryc);
        p.setStrokeWidth(hw * 0.96f);
        p.setShader(hoopTube);
        oval(c, rxc, ryc);
        p.setShader(null);

        /* (b) 카본 트윌 — 아주 옅게 (앱 3D의 미세 카본 결) */
        if (!metal && !irid) {
            int n = 72;
            p.setStrokeWidth(0.28f);
            for (int i = 0; i < n; i++) {
                double a = TAU * i / n + 0.035;
                float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
                float px = ca * rxc, py = sa * ryc;
                float nx = ca / rxc, ny = sa / ryc;
                float nl = (float) Math.sqrt(nx * nx + ny * ny);
                if (nl > 0f) { nx /= nl; ny /= nl; }
                float tx = -sa * rxc, ty = ca * ryc;
                float tl = (float) Math.sqrt(tx * tx + ty * ty);
                if (tl > 0f) { tx /= tl; ty /= tl; }
                float dx = tx + nx * 0.75f, dy = ty + ny * 0.75f;
                float dl = (float) Math.sqrt(dx * dx + dy * dy);
                if (dl > 0f) { dx /= dl; dy /= dl; }
                float l2 = hw * 0.38f;
                if ((i & 1) == 0) {
                    p.setColor(withAlpha(frameHi, 26));
                } else {
                    p.setColor(withAlpha(darken(frameDark, 0.25f), 44));
                }
                c.drawLine(px - dx * l2, py - dy * l2, px + dx * l2, py + dy * l2, p);
            }
        }

        /* (c) 원통 하이라이트 띠(가운데 능선) — 살짝 좁고 부드럽게 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(hw * 0.40f);
        p.setShader(hoopSheen);
        oval(c, rxc, ryc);
        p.setShader(null);

        /* (d) 바깥 테두리 림 라이트 — 딱딱한 선 대신 얇은 빛 띠 */
        p.setStrokeWidth(hoop * 0.18f);
        p.setShader(hoopRim);
        oval(c, rxc + hoop * 0.43f, ryc + hoop * 0.43f);
        p.setShader(null);

        /* (e) 안쪽 베벨 그늘 + 안쪽 입술 하이라이트 */
        p.setStrokeWidth(hoop * 0.24f);
        p.setShader(hoopInner);
        oval(c, rxc - hoop * 0.44f, ryc - hoop * 0.44f);
        p.setShader(null);
        p.setStrokeWidth(hoop * 0.05f);
        p.setColor(withAlpha(frameHi, 40));
        oval(c, rxc - hoop * 0.30f, ryc - hoop * 0.30f);

        /* (f) 재질별 스펙큘러 아크 */
        if (irid) {
            matrix.setRotate(t * 24f);
            celSweepSh.setLocalMatrix(matrix);
            p.setShader(celSweepSh);
            p.setStrokeWidth(hw * 0.62f);
            oval(c, rxc, ryc);
            p.setShader(null);
            p.setStrokeWidth(hw * 0.20f);
            p.setColor(withAlpha(0xFFFFFFFF, 128));
            ovalArc(c, rxc, ryc, 206f, 54f);
            p.setStrokeWidth(hw * 0.26f);
            p.setColor(withAlpha(0xFFA9D8FF, 74));
            ovalArc(c, rxc, ryc, 16f, 72f);
            p.setStrokeWidth(hw * 0.14f);
            p.setColor(withAlpha(0xFFD8C4FF, 86));
            ovalArc(c, rxc, ryc, 102f, 56f);
        }
        p.setStyle(Paint.Style.STROKE);
        if (metal) {
            p.setStrokeWidth(hw * 0.32f);
            p.setColor(withAlpha(frameHi, 130));
            ovalArc(c, rxc, ryc, 198f, 108f);
            p.setStrokeWidth(hw * 0.13f);
            p.setColor(withAlpha(0xFFFFFFFF, 158));
            ovalArc(c, rxc, ryc, 214f, 42f);
            p.setStrokeWidth(hw * 0.26f);
            p.setColor(withAlpha(frameLit, 66));
            ovalArc(c, rxc, ryc, 16f, 62f);
            p.setStrokeWidth(hw * 0.20f);
            p.setColor(withAlpha(darken(frameDark, 0.4f), 74));
            ovalArc(c, rxc, ryc, 100f, 58f);
        } else if (!irid) {
            /* 무광(매트·카본) — 왼쪽 위 환경 반사와 오른쪽 아래 반사 */
            p.setStrokeWidth(hw * 0.40f);
            p.setColor(withAlpha(frameHi, colorFrame ? 44 : 34));
            ovalArc(c, rxc, ryc, 194f, 108f);
            p.setStrokeWidth(hw * 0.15f);
            p.setColor(withAlpha(frameHi, colorFrame ? 72 : 52));
            ovalArc(c, rxc, ryc, 208f, 50f);
            p.setStrokeWidth(hw * 0.26f);
            p.setColor(withAlpha(frameLit, 24));
            ovalArc(c, rxc, ryc, 14f, 64f);
            p.setStrokeWidth(hw * 0.24f);
            p.setColor(withAlpha(darken(frameDark, 0.35f), 46));
            ovalArc(c, rxc, ryc, 98f, 54f);
            if (colorFrame) {
                /* 코발트·크림슨 — 금속성 림 글로우(앱 3D처럼 프레임 자체가 빛을 머금음) */
                p.setStrokeWidth(hw * 0.22f);
                p.setColor(withAlpha(lighten(frameLit, 0.30f), 60));
                ovalArc(c, rxc, ryc, 262f, 56f);
                p.setColor(withAlpha(lighten(frameLit, 0.25f), 48));
                ovalArc(c, rxc, ryc, 168f, 30f);
            }
        }

        /* (g) 포인트 컬러 데칼 — v2.2: 두꺼운 스티커 블록 → 프레임 안쪽 굴곡을 따라
         *     얇고 자연스럽게 스며든 음영형 밴드 */
        float decalRx = rxc - hoop * 0.12f, decalRy = ryc - hoop * 0.12f;
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.BUTT);
        /* 번짐 받침 */
        p.setStrokeWidth(hoop * 0.46f);
        p.setColor(withAlpha(accent, 30));
        ovalArc(c, decalRx, decalRy, -3.6f, 7.2f);
        ovalArc(c, decalRx, decalRy, 176.4f, 7.2f);
        /* 본 밴드 — 살짝 어둡게 섞어 프레임 재질에 스며들게 */
        p.setStrokeWidth(hoop * 0.24f);
        p.setColor(withAlpha(mix(accent, frameMid, 0.16f), 212));
        ovalArc(c, decalRx, decalRy, -3.2f, 6.4f);
        ovalArc(c, decalRx, decalRy, 176.8f, 6.4f);
        /* 안쪽 하이라이트 */
        p.setStrokeWidth(hoop * 0.075f);
        p.setColor(withAlpha(lighten(accent, 0.52f), 150));
        ovalArc(c, decalRx, decalRy, -2.5f, 4.2f);
        ovalArc(c, decalRx, decalRy, 177.5f, 4.2f);
        /* 아래 그늘 */
        p.setStrokeWidth(hoop * 0.09f);
        p.setColor(withAlpha(darken(accent, 0.55f), 120));
        ovalArc(c, decalRx, decalRy, -3.0f, 6.0f);
        ovalArc(c, decalRx, decalRy, 177.0f, 6.0f);

        /* 12시 — 바디별 데칼 밴드(밝게 빛나는 짧은 띠) — 은은하게 */
        p.setStrokeWidth(hoop * 0.34f);
        p.setColor(withAlpha(mix(lighten(fc, 0.40f), accent, 0.22f), 92));
        ovalArc(c, decalRx, decalRy, 265f, 9f + ("slash".equals(k.decal) ? 3f : 0f));
        p.setStrokeWidth(hoop * 0.10f);
        p.setColor(withAlpha(lighten(mix(fc, accent, 0.28f), 0.50f), 74));
        ovalArc(c, decalRx, decalRy, 267f, 5f);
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
        } else if ("emerald_crest".equals(st) || "cobalt_crest".equals(st) || "crimson_crest".equals(st) || "violet_crest".equals(st)) {
            int crestLight = "crimson_crest".equals(st) ? 0xFFFFE4E6
                    : ("cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6);
            /* bm-v1.229.0 — 바이올렛 크레스트: 판은 바이올렛(#4a3aa8), 밝은 선은 연보라 실버(#EDE8FF)입니다. */
            if ("violet_crest".equals(st)) crestLight = 0xFFEDE8FF;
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
        } else if ("wing_tag".equals(id) || "cobalt_wing".equals(id) || "crimson_wing".equals(id) || "emerald_wing".equals(id)) {
            /* bm-v1.214.0 — 크림슨 윙: 크림슨 메탈 태그(#9e1f24) · 핑크 실버 깃털(#ffe4e6), 모양은 에메랄드·코발트 윙과 같습니다. */
            /* bm-v1.221.0 — 에메랄드 윙: 에메랄드 메탈 태그(#1e7f5c) · 화이트 깃털(#e9fff6), 모양은 wing_tag 와 같습니다. */
            int feather = "crimson_wing".equals(id) ? 0xFFFFE4E6
                    : ("cobalt_wing".equals(id) ? 0xFFE8F3FF : 0xFFE9FFF6);
            int tagEdge = "crimson_wing".equals(id) ? 0xFF5E0F14
                    : ("cobalt_wing".equals(id) ? 0xFF0E2A5C : 0xFF0E4534);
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
        if ("spark".equals(fx) || "thunder".equals(fx) || "goldbolt".equals(fx)) {
            thunderFront(c, t, col);
            return;
        }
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
     * ⚡ 번개 계열 — v2.2: 가는 지그재그 선 → 앱 3D 같은 중앙 발광 + 번짐 아크 + 보케
     * ============================================================ */
    private static float hash01(float x) {
        float v = (float) Math.sin(x * 12.9898f + 78.233f) * 43758.5453f;
        return v - (float) Math.floor(v);
    }

    private void thunderFront(Canvas c, float t, int col) {
        boolean gold = "goldbolt".equals(fx);
        /* ① 거트 한가운데서 바깥으로 번지는 푸른 발광 코어 */
        int pulse = (int) (54 + 16 * Math.sin(t * 7.3f));
        drawGlow(c, thunderCoreSh, k.rx * 1.0f, pulse);
        /* ② 코어에서 가로·세로로 길게 번지는 렌즈 플레어 */
        c.save();
        c.scale(1.26f, 0.085f);
        drawGlow(c, thunderRaySh, k.rx * 1.9f, 126);
        c.restore();
        c.save();
        c.scale(0.085f, 1.20f);
        drawGlow(c, thunderRaySh, k.rx * 1.9f, 102);
        c.restore();

        /* ③ 번개 아크 — 80ms 마다 새로 뽑아 찌지직 떨립니다 (번짐→몸통→흰 코어 3중) */
        int arms = "thunder".equals(fx) ? 11 : 9;
        int bucket = (int) (t * 12.5f);
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        for (int i = 0; i < arms; i++) {
            int tb = bucket / 2 + i * 7;
            float h = hash01(tb * 3 + i * 17);
            double a = Math.toRadians(i * (360.0 / arms) + (hash01(i * 5 + tb) - 0.5f) * 26f);
            float dx = (float) Math.cos(a), dy = (float) Math.sin(a);
            float len = k.rx * (0.44f + 0.56f * h);
            float sx = dx * k.rx * (0.14f + 0.12f * hash01(i + tb * 2));
            float sy = dy * k.ry * (0.14f + 0.12f * hash01(i + tb * 2));
            int bodyCol = withAlpha(lighten(col, 0.55f), 158);
            strayBolt(c, sx, sy, dx, dy, len, i * 13 + tb, 4.4f, withAlpha(col, 32));
            strayBolt(c, sx, sy, dx, dy, len, i * 13 + tb, 2.0f, bodyCol);
            strayBolt(c, sx, sy, dx, dy, len, i * 13 + tb, 0.80f, withAlpha(0xFFFFFFFF, 224));
            if ((i & 1) == 0) {
                float bx = sx + dx * len * 0.55f, by = sy + dy * len * 0.55f;
                float ang2 = (float) (a + ((i & 3) == 0 ? 0.55 : -0.55));
                float l2 = len * (0.24f + 0.20f * hash01(tb + i * 3));
                float bx2 = (float) Math.cos(ang2), by2 = (float) Math.sin(ang2);
                strayBolt(c, bx, by, bx2, by2, l2, i * 29 + tb, 2.6f, withAlpha(col, 50));
                strayBolt(c, bx, by, bx2, by2, l2, i * 29 + tb, 0.8f, withAlpha(0xFFFFFFFF, 196));
            }
        }
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStrokeJoin(Paint.Join.MITER);

        /* ④ 헤드 둘레를 스치는 짧은 스트릭(광선) 12개 */
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < 12; i++) {
            float h1 = hash01(i * 11 + 3), h2 = hash01(i * 7 + 5);
            double a = Math.toRadians(i * 30.0 + (h1 - 0.5f) * 18f + Math.sin(t * 0.9f + i) * 5.0);
            float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
            float r0 = 1.02f + 0.20f * h2;
            float r1 = r0 + 0.16f + 0.20f * (float) Math.abs(Math.sin(t * 3.4f + i * 1.7f));
            float tw = 0.45f + 0.55f * (float) Math.abs(Math.sin(t * 4.1f + i * 1.3f));
            p.setStrokeWidth(2.8f);
            p.setColor(withAlpha(col, (int) (32 * tw)));
            c.drawLine(ca * k.rx * r0, sa * k.ry * r0, ca * k.rx * r1, sa * k.ry * r1, p);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (165 * tw)));
            c.drawLine(ca * k.rx * r0, sa * k.ry * r0, ca * k.rx * r1, sa * k.ry * r1, p);
        }

        /* ⑤ 둥글게 번지는 보케 스파크 입자 34개 */
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < 40; i++) {
            float h1 = hash01(i * 3.1f + 1.2f), h2 = hash01(i * 5.7f + 4.1f), h3 = hash01(i * 9.3f + 2.7f);
            double ang = Math.toRadians(i * 137.5 + t * (14.0 + h1 * 30.0) * ((i & 1) == 0 ? 1f : -1f));
            float rr = 0.66f + 1.10f * h2;
            float px = (float) Math.cos(ang) * k.rx * rr;
            float py = (float) Math.sin(ang) * k.ry * rr;
            float tw = 0.42f + 0.58f * (float) Math.abs(Math.sin(t * 2.8f + i * 1.31f));
            float sz2 = 1.5f + h3 * 2.9f;
            p.setColor(withAlpha(col, (int) (36 * tw)));
            c.drawCircle(px, py, sz2 * 2.6f, p);
            p.setColor(withAlpha(lighten(col, 0.45f), (int) (92 * tw)));
            c.drawCircle(px, py, sz2 * 1.7f, p);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (222 * tw)));
            c.drawCircle(px, py, sz2, p);
        }

        /* ⑥ 가끔 헤드 전체가 번쩍 — 부드러운 링 */
        float flash = (float) Math.max(0f, Math.sin(t * 3.1f) - 0.80f) * 5.0f;
        if (flash > 0f) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(4.6f);
            p.setColor(withAlpha(col, (int) Math.min(170, 56 * flash)));
            r.set(-k.rx - 3f, -k.ry - 3f, k.rx + 3f, k.ry + 3f);
            c.drawOval(r, p);
            p.setStrokeWidth(1.6f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) Math.min(230, 116 * flash)));
            c.drawOval(r, p);
        }
        if (gold) {
            /* 금빛 낙뢰 — 코어에 따뜻한 금빛 한 겹 */
            c.save();
            c.scale(1f, 1f);
            drawGlow(c, glowWarmSh, k.rx * 1.9f, 70);
            c.restore();
        }
    }

    /* 번짐·몸통·코어 3중 레이어 지그재그 아크 */
    private void strayBolt(Canvas c, float x, float y, float dx, float dy, float len,
                           int seed, float width, int color) {
        float nx = -dy, ny = dx;
        sPath.reset();
        sPath.moveTo(x, y);
        int segs = 4;
        for (int i = 1; i <= segs; i++) {
            float u = i / (float) segs;
            float jitter = (i == segs) ? 0f : (hash01(seed * 7.1f + i * 3.3f) - 0.5f) * len * 0.34f;
            sPath.lineTo(x + dx * len * u + nx * jitter, y + dy * len * u + ny * jitter);
        }
        p.setStrokeWidth(width);
        p.setColor(color);
        c.drawPath(sPath, p);
    }

    /* ============================================================
     * 👑 셀레스티얼 — v2.2: 평면 마법진/딱딱한 날개 → 앱 3D 같은
     *   다층 오팔 발광 구름 · 부드러운 빛의 고리/궤도 링 · 프리즘 리본 ·
     *   입체 광택 골드 왕관 · 별빛/보케
     * ============================================================ */
    private void celestialBehind(Canvas c, float t) {
        int col = fxColor();
        int aura = mix(col, 0xFFE8EEFF, 0.45f);
        float breath = 0.5f + 0.5f * (float) Math.sin(t * 1.35f);

        /* ① 오팔 구름 — 여러 겹의 부드러운 발광 덩어리 (앱 3D의 프리즘 후광) */
        drawGlow(c, celGlowSh, k.ry * 2.15f, (int) (150 + 40 * breath));
        c.save();
        c.translate(k.rx * 0.10f, -k.ry * 0.12f);
        drawGlow(c, celOpalSh, k.rx * 2.55f, (int) (150 + 42 * breath));
        c.restore();
        c.save();
        c.translate(k.rx * 0.48f, -k.ry * 0.42f);
        drawGlow(c, celOpalWarmSh, k.rx * 1.65f, (int) (116 + 44 * (float) Math.sin(t * 0.9f + 0.7f)));
        c.restore();
        c.save();
        c.translate(-k.rx * 0.40f, k.ry * 0.34f);
        drawGlow(c, celOpalCoolSh, k.rx * 1.95f, (int) (116 + 40 * (float) Math.sin(t * 1.1f + 2.1f)));
        c.restore();

        /* ② 부드럽게 퍼지는 빛의 고리 / 궤도 링 — 콤파스 눈금 없이 은은하게 */
        c.save();
        c.rotate(-15f + (float) Math.sin(t * 0.21f) * 5f);
        softRing(c, k.rx * 1.34f, k.ry * 1.26f, aura, 30, 70, k.rx * 0.026f);
        softRing(c, k.rx * 1.62f, k.ry * 1.48f, 0xFFBFE0FF, 18, 46, k.rx * 0.018f);
        c.restore();
        c.save();
        c.rotate(10f + (float) Math.sin(t * 0.18f + 1.3f) * 4f);
        c.scale(1f, 0.56f);
        softRing(c, k.rx * 1.78f, k.rx * 1.78f, mix(col, 0xFFD4B8FF, 0.45f), 22, 54, k.rx * 0.022f);
        c.restore();

        /* ③ 나선형 프리즘 리본 3겹 — 라켓을 감아 도는 부드러운 빛줄기 */
        int[] ribCols = {0xFFFFFFFF, 0xFFFFF0D8, 0xFFFFD8EC};
        for (int i = 0; i < 3; i++) swirlRibbon(c, t, i, ribCols[i], aura);

        /* ④ 부드러운 깃털 날개 — 하드 외곽선 없이 빛으로 스며드는 plume */
        drawWing(c, t, -1f);
        drawWing(c, t, 1f);

        /* ⑤ 보케 — 아주 옅은 둥근 빛이 천천히 떠오릅니다 */
        int[] bokehCol = {0xFFA9C9FF, 0xFFFFE4C2, 0xFFE2CCFF, 0xFFFFC9E2};
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        for (int i = 0; i < 9; i++) {
            float ph = (t * (0.045f + (i % 4) * 0.012f) + i * 0.137f) % 1f;
            float bx = (float) Math.cos(i * 0.785f + 0.9f) * k.rx * (1.02f + (i % 3) * 0.40f)
                    + (float) Math.sin(t * 0.5f + i) * 5f;
            float by = k.ry * 1.18f - ph * k.ry * 2.40f;
            float bs = (5.0f + (i % 4) * 3.2f) * (0.72f + 0.30f * (float) Math.sin(ph * Math.PI));
            int ba = (int) (26f * (float) Math.sin(ph * Math.PI) * (0.55f + 0.45f * (float) Math.sin(t * 1.7f + i * 1.9f)));
            if (ba < 0) ba = 0;
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(bokehCol[i % 4], ba));
            c.drawCircle(bx, by, bs, p);
            p.setColor(withAlpha(0xFFFFFFFF, ba / 3));
            c.drawCircle(bx - bs * 0.18f, by - bs * 0.18f, bs * 0.45f, p);
        }

        /* ⑥ 별자리 — 네 갈래 별 9개가 제 박자로 반짝입니다 */
        for (int i = 0; i < 9; i++) {
            float a0 = (i / 9f) * TAU + 0.55f;
            float sr = k.rx * (1.20f + (i % 3) * 0.28f);
            float sx = (float) Math.cos(a0) * sr;
            float sy = (float) Math.sin(a0) * k.ry * (0.92f + (i % 4) * 0.14f);
            float tw = (float) Math.pow(Math.max(0f, Math.sin(t * (0.85f + (i % 3) * 0.33f) + i * 1.7f)), 2.2);
            int sc = i % 3 == 0 ? 0xFFFFE4B0 : (i % 3 == 1 ? 0xFFFFFFFF : 0xFFBFE6FF);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(sc, (int) (40 + 196 * tw)));
            sparklePath(path, sx, sy, 3.8f + (i % 4) * 1.4f + 2.8f * tw);
            c.drawPath(path, p);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (20 + 68 * tw)));
            c.drawCircle(sx, sy, 1.5f + 1.0f * tw, p);
        }

        /* ⑦ 빛 입자 — 원 궤도를 천천히 도는 작은 빛 24개 */
        for (int i = 0; i < 24; i++) {
            float h1 = hash01(i * 4.3f + 1.1f), h2 = hash01(i * 7.9f + 2.6f);
            double ang = Math.toRadians(i * 15f + t * (9.0 + h1 * 14.0) * ((i & 1) == 0 ? 1f : -1f));
            float rr = 0.84f + 0.70f * h2;
            float px = (float) Math.cos(ang) * k.rx * rr;
            float py = (float) Math.sin(ang) * k.ry * rr;
            float tw = 0.45f + 0.55f * (float) Math.abs(Math.sin(t * 2.1f + i * 1.3f));
            int pc = i % 3 == 0 ? 0xFFFFE6B8 : (i % 3 == 1 ? 0xFFFFFFFF : 0xFFB8E4FF);
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(aura, (int) (34 * tw)));
            c.drawCircle(px, py, 2.5f + h1 * 1.6f, p);
            p.setColor(withAlpha(pc, (int) (212 * tw)));
            c.drawCircle(px, py, 0.9f + h2 * 0.9f, p);
        }
    }

    /* 부드럽게 퍼지는 빛의 고리 — 넓은 번짐 → 중간 링 → 가는 흰 코어 */
    private void softRing(Canvas c, float rx, float ry, int col, int wideA, int coreA, float coreW) {
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        r.set(-rx, -ry, rx, ry);
        p.setStrokeWidth(coreW * 5.6f);
        p.setColor(withAlpha(col, wideA));
        c.drawOval(r, p);
        p.setStrokeWidth(coreW * 2.0f);
        p.setColor(withAlpha(col, wideA + 14));
        c.drawOval(r, p);
        p.setStrokeWidth(coreW * 0.50f);
        p.setColor(withAlpha(0xFFFFFFFF, coreA / 2));
        c.drawOval(r, p);
    }

    /* 궤도 빛줄기 — 라켓을 크게 감아 도는 부드러운 타원 궤도 (앱 3D의 성좌 궤도 링) */
    private void swirlRibbon(Canvas c, float t, int idx, int tint, int aura) {
        float rx = k.rx * (1.58f + idx * 0.20f);
        float ry = k.ry * (0.70f - idx * 0.11f);
        float rot = (idx == 0 ? -24f : (idx == 1 ? 16f : -7f)) + (float) Math.sin(t * 0.22f + idx * 1.7f) * 6f;
        float spin = t * (idx % 2 == 0 ? 14f : -11f) + idx * 80f;
        c.save();
        c.translate(0f, k.ry * 0.10f);
        c.rotate(rot);
        r.set(-rx, -ry, rx, ry);
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        /* 넓은 번짐 → 중간 → 가는 코어 (얇은 흰 선이 얼굴을 가로지르지 않도록 은은하게) */
        p.setStrokeWidth(k.rx * 0.20f);
        p.setColor(withAlpha(aura, 10));
        c.drawArc(r, spin, 220f, false, p);
        p.setStrokeWidth(k.rx * 0.085f);
        p.setColor(withAlpha(aura, 18));
        c.drawArc(r, spin, 220f, false, p);
        p.setStrokeWidth(k.rx * 0.032f);
        p.setColor(withAlpha(tint, 32));
        c.drawArc(r, spin, 220f, false, p);
        p.setStrokeWidth(k.rx * 0.010f);
        p.setColor(withAlpha(0xFFFFFFFF, 24));
        c.drawArc(r, spin, 220f, false, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        c.restore();
    }

    /* 날개 한 쪽 — v2.2: 딱딱한 벡터 날개 → 빛으로 스며드는 부드러운 날개결(plume) */
    private void drawWing(Canvas c, float t, float side) {
        float flap = (float) Math.sin(t * 1.25f + (side > 0 ? 1.1f : 0f));
        c.save();
        c.scale(side, 1f);
        c.translate(k.rx * 0.72f, -k.ry * 0.22f);

        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(wingGlowSh);
        glowP.setAlpha(224);
        c.drawCircle(k.rx * 0.42f, 0f, k.rx * 0.95f, glowP);
        glowP.setShader(null);

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        for (int i = 0; i < 3; i++) {
            float len = k.rx * (1.02f - i * 0.16f);
            float lift = k.ry * (0.34f - i * 0.06f);
            c.save();
            c.rotate(-34f + i * 15f + flap * 5f);
            path.reset();
            path.moveTo(0f, 0f);
            path.quadTo(len * 0.45f, -lift * 1.15f, len, -lift * 0.35f);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            p.setStrokeWidth(k.rx * 0.16f);
            p.setColor(withAlpha(0xFFDCE8FF, 13));
            c.drawPath(path, p);
            p.setStrokeWidth(k.rx * 0.070f);
            p.setColor(withAlpha(0xFFE8F2FF, 30));
            c.drawPath(path, p);
            p.setStrokeWidth(k.rx * 0.028f);
            p.setColor(withAlpha(0xFFFFFFFF, 52));
            c.drawPath(path, p);
            p.setStrokeWidth(k.rx * 0.010f);
            p.setColor(withAlpha(0xFFFFFFFF, 82));
            c.drawPath(path, p);
            c.restore();
        }
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStrokeJoin(Paint.Join.MITER);
        c.restore();
    }

    /* 황금 왕관 — v2.2: 입체감 있는 부드러운 광택 골드 (림 하이라이트 + 빛 번짐 + 보석) */
    private void drawCrown(Canvas c, float t) {
        float cw = k.rx * 0.56f;
        float bob = (float) Math.sin(t * 1.1f) * 1.8f;
        float tilt = -2.5f + (float) Math.sin(t * 0.72f + 0.4f) * 3.0f;
        float baseY = -k.ry - 7f + bob;
        float hh = cw * 1.06f;
        float bandH = hh * 0.23f;

        c.save();
        c.translate(0f, baseY);
        c.rotate(tilt);

        /* ⓪ 따뜻한 빛 번짐 — 왕관이 공기 중에 떠 있는 느낌 */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(crownGlowSh);
        glowP.setAlpha(255);
        c.drawCircle(0f, -hh * 0.55f, cw * 1.75f, glowP);
        glowP.setShader(null);
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);

        /* ① 띠 — 아래는 어둡고 위로 갈수록 밝은 골드 + 좌우 원통 음영 */
        p.setStyle(Paint.Style.FILL);
        p.setShader(crownBandSh);
        r.set(-cw, -bandH, cw, 0f);
        c.drawRoundRect(r, 2.6f, 2.6f, p);
        p.setShader(crownSideSh);
        c.drawRoundRect(r, 2.6f, 2.6f, p);
        p.setShader(null);
        p.setColor(withAlpha(0xFFFFF2C4, 118));
        r.set(-cw * 0.90f, -bandH * 0.16f, cw * 0.40f, -bandH * 0.04f);
        c.drawRoundRect(r, 0.5f, 0.5f, p);

        /* ② 띠 위 보석 2개 + 가는 테두리 홈 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.9f);
        p.setColor(withAlpha(0xFFFFFFFF, 118));
        c.drawLine(-cw * 0.96f, -bandH * 0.86f, cw * 0.96f, -bandH * 0.86f, p);
        p.setColor(withAlpha(0xFF7A4B08, 146));
        c.drawLine(-cw * 0.94f, -bandH * 0.12f, cw * 0.94f, -bandH * 0.12f, p);
        int[] gem = {0xFFBFF0FF, 0xFFFFD6EC};
        float[] gx = {-cw * 0.58f, cw * 0.58f};
        for (int i = 0; i < 2; i++) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xCC6A3F06);
            c.drawCircle(gx[i], -bandH * 0.50f, bandH * 0.17f, p);
            p.setColor(gem[i]);
            c.drawCircle(gx[i], -bandH * 0.50f, bandH * 0.13f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 235));
            c.drawCircle(gx[i] - bandH * 0.045f, -bandH * 0.54f, bandH * 0.045f, p);
        }

        /* ③ 뾰족이 다섯 — 왼쪽은 밝고 오른쪽은 어두운 곡면 + 끝 구슬 */
        float[] px = {-cw * 0.76f, -cw * 0.38f, 0f, cw * 0.38f, cw * 0.76f};
        float[] ph = {hh * 0.46f, hh * 0.72f, hh * 1.08f, hh * 0.72f, hh * 0.46f};
        float bw = cw * 0.27f;
        for (int i = 0; i < 5; i++) {
            path.reset();
            path.moveTo(px[i] - bw, -bandH + 0.6f);
            path.quadTo(px[i] - bw * 0.42f, -bandH - ph[i] * 0.56f, px[i], -bandH - ph[i]);
            path.quadTo(px[i] + bw * 0.42f, -bandH - ph[i] * 0.56f, px[i] + bw, -bandH + 0.6f);
            path.close();
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setShader(crownSpikeSh);
            c.drawPath(path, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(0xFFFFFFFF, 148));
            sPath.reset();
            sPath.moveTo(px[i] - bw * 0.92f, -bandH + 0.6f);
            sPath.quadTo(px[i] - bw * 0.38f, -bandH - ph[i] * 0.52f, px[i], -bandH - ph[i]);
            c.drawPath(sPath, p);
            p.setColor(withAlpha(0xFF6E4304, 108));
            sPath.reset();
            sPath.moveTo(px[i] + bw * 0.92f, -bandH + 0.6f);
            sPath.quadTo(px[i] + bw * 0.38f, -bandH - ph[i] * 0.52f, px[i], -bandH - ph[i]);
            c.drawPath(sPath, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFD99A22);
            c.drawCircle(px[i], -bandH - ph[i], 2.5f, p);
            p.setColor(withAlpha(0xFFFFF6D6, 250));
            c.drawCircle(px[i], -bandH - ph[i], 1.7f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 255));
            c.drawCircle(px[i] - 0.5f, -bandH - ph[i] - 0.5f, 0.75f, p);
        }

        /* ④ 가운데 별 + 꼭대기 반짝임 */
        p.setStyle(Paint.Style.FILL);
        p.setColor(withAlpha(0xFFFFFBE8, 245));
        starPath(path, 0f, -bandH * 0.5f, bandH * 0.34f, bandH * 0.14f, 5);
        c.drawPath(path, p);
        float tw = (float) Math.abs(Math.sin(t * 2.3f));
        p.setColor(withAlpha(0xFFFFFFFF, (int) (110 + 120 * tw)));
        sparklePath(path, 0f, -bandH - hh * 1.02f - 4f, 2.6f + 2.4f * tw);
        c.drawPath(path, p);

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
