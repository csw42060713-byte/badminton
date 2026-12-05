/*
 * Shuttlix — 바탕화면·설정 미리보기가 **같은 그림**을 그리게 하는 공용 화가 (bm-v1.127.0)
 *
 *  왜 한 파일로 모았나:
 *   · 예전에는 ShuttlixWallpaperService 가 라켓을, WallpaperSettingsActivity.RacketPreview 가
 *     미리보기를 **따로** 그렸습니다. 그래서 앱에서 보는 라켓(왕관·날개·오라·참·투톤 그립)과
 *     바탕화면이 어긋났습니다.
 *   · 이제 두 곳이 같은 WallpaperArt 를 씁니다 — 한쪽만 고쳐서 어긋나는 일이 없습니다.
 *
 *  좌표: 라켓 **헤드 가운데가 원점(0,0)**, 단위는 mm(js/racketcustom.js BODIES 와 같은 값).
 *        위(-y)가 헤드 정수리, 아래(+y)가 그립 끝. 화면 배율은 부르는 쪽이 정합니다.
 *
 *  그리는 것(웹앱 PARTS 전종):
 *   · 프레임 — 금속 광택(finish: metal) · 오팔 프리즘(celestia) · 무광(matte)
 *   · 거트 — 실제 색 + 은은한 광택
 *   · 스텐실 — 왕관 · 스타 크라운 · 챔피언 스타 · 번개 · 셔틀콕 · X자
 *   · 그립 — 기본 랩핑 · 타월(towel) · 투톤(twotone) · 천공(perf) · 대각선(diag)
 *   · 참 — 체전 메달 · 30일 · 연속 7일 · 에이스 · 심해 진주 · 프리즘 코멧 · 골드 셔틀
 *   · 효과 — 스피드 · 스파크 · 블레이즈 · 프리즘 · 불꽃 · 얼음 · 번개 · 골드 번개 ·
 *            보이드 · 윈드 · 블라썸 · 스노우 · 오로라 · 리프타이드 · 엠버 · 셀레스티얼
 *            (셀레스티얼 = 황금 왕관 + 양옆 날개 + 마법진 오라 — 웹앱 쇼룸과 같은 모습)
 *
 *  실존 선수·브랜드 이름은 쓰지 않습니다(색·모양만).
 */
package io.github.csw42060713_byte.badminton;

import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;

public final class WallpaperArt {

    private static final float TAU = 6.2831855f;

    /* ============================================================
     * 렌더 안전 가드 (bm-v1.141.0 / APK v9)
     *  · RadialGradient 는 반지름 <= 0 이면 IllegalArgumentException
     *  · LinearGradient 는 시작·끝이 같거나 NaN/Infinity 면 그리기 단계에서 예외
     *  Math.max(1f, NaN) 은 NaN 이라서 반드시 NaN 을 먼저 걸러야 합니다.
     *  깨진 설정값·0 크기가 한 프레임을 죽이지 않도록 모든 셰이더가 이 함수를 통과합니다.
     * ============================================================ */
    public static float safeRadius(float r) {
        if (Float.isNaN(r) || Float.isInfinite(r) || r < 1f) return 1f;
        return r;
    }

    public static float safeCoord(float v) {
        if (Float.isNaN(v) || Float.isInfinite(v)) return 0f;
        return v;
    }

    public static RadialGradient radial(float cx, float cy, float radius, int[] colors, float[] pos,
                                 Shader.TileMode mode) {
        shaderAllocations++;
        return new RadialGradient(safeCoord(cx), safeCoord(cy), safeRadius(radius), colors, pos, mode);
    }

    /** 진단용 — 지금까지 실제로 만든 셰이더 수(테스트가 프레임당 0개인지 확인합니다). */
    public static int shaderAllocations = 0;

    public static LinearGradient linear(float x0, float y0, float x1, float y1,
                                 int[] colors, float[] pos, Shader.TileMode mode) {
        float ax = safeCoord(x0), ay = safeCoord(y0);
        float bx = safeCoord(x1), by = safeCoord(y1);
        /* 시작과 끝이 같으면 그라데이션 구간이 0 이라 그리기 단계에서 예외 — 1px 밀어 둡니다 */
        if (Math.abs(bx - ax) + Math.abs(by - ay) < 0.01f) bx = ax + 1f;
        shaderAllocations++;
        return new LinearGradient(ax, ay, bx, by, colors, pos, mode);
    }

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

    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint glowP = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final Path path2 = new Path();
    private final RectF r = new RectF();
    private final RectF r2 = new RectF();
    private final Matrix matrix = new Matrix();

    /* ============================================================
     * 셰이더 캐시 (bm-v1.141.0 / APK v9 — 발열·터치 먹통 대응)
     *  매 프레임 new LinearGradient/RadialGradient 를 만들면 네이티브 객체와
     *  내부 비트맵이 계속 쌓여 GC·GPU 를 함께 갈아버립니다(승우 님 "뜨거워졌어").
     *  같은 모양·색의 셰이더는 한 번만 만들어 재사용하고, 설정이 바뀌면 통째로 버립니다.
     *  가만히 있는 동안에는 **새 Shader 0개** 가 되도록 모든 그라데이션이 이 캐시를 통과합니다.
     * ============================================================ */
    private static final int SHADER_CACHE = 192;
    private final long[] shKey = new long[SHADER_CACHE];
    private final Shader[] shVal = new Shader[SHADER_CACHE];
    private int shCount = 0;

    private static long hashF(long h, float v) {
        int b = Float.floatToIntBits(Math.round(v * 20f) / 20f);
        return (h ^ b) * 1099511628211L;
    }

    private static long hashI(long h, int v) {
        return (h ^ v) * 1099511628211L;
    }

    private Shader lookup(long key, boolean radial) {
        for (int i = 0; i < shCount; i++) {
            if (shKey[i] != key) continue;
            Shader s = shVal[i];
            if (radial ? s instanceof RadialGradient : s instanceof LinearGradient) return s;
        }
        return null;
    }

    private void store(long key, Shader s) {
        if (shCount >= SHADER_CACHE) shCount = 0;   /* 가득 차면 처음부터 — 메모리는 묶어 둡니다 */
        shKey[shCount] = key;
        shVal[shCount] = s;
        shCount++;
    }

    /** 같은 모양이면 다시 만들지 않는 LinearGradient */
    private LinearGradient linearCached(float x0, float y0, float x1, float y1,
                                        int[] colors, float[] pos, Shader.TileMode mode) {
        long h = 1469598103934665603L;
        h = hashF(h, x0); h = hashF(h, y0); h = hashF(h, x1); h = hashF(h, y1);
        h = hashI(h, colors == null ? 0 : colors.length);
        if (colors != null) for (int i = 0; i < colors.length; i++) h = hashI(h, colors[i]);
        if (pos != null) for (int i = 0; i < pos.length; i++) h = hashF(h, pos[i]);
        h = hashI(h, 0x4C4E);
        h = hashI(h, mode == null ? 0 : mode.ordinal());
        Shader s = lookup(h, false);
        if (s != null) return (LinearGradient) s;
        LinearGradient g = linear(x0, y0, x1, y1, colors, pos, mode);
        store(h, g);
        return g;
    }

    /** 같은 모양이면 다시 만들지 않는 RadialGradient (알파는 Paint.setAlpha 로) */
    private RadialGradient radialCached(float cx, float cy, float radius, int[] colors, float[] pos,
                                        Shader.TileMode mode) {
        long h = 1469598103934665603L;
        h = hashF(h, cx); h = hashF(h, cy); h = hashF(h, radius);
        h = hashI(h, colors == null ? 0 : colors.length);
        if (colors != null) for (int i = 0; i < colors.length; i++) h = hashI(h, colors[i]);
        if (pos != null) for (int i = 0; i < pos.length; i++) h = hashF(h, pos[i]);
        h = hashI(h, 0x5244);
        h = hashI(h, mode == null ? 0 : mode.ordinal());
        Shader s = lookup(h, true);
        if (s != null) return (RadialGradient) s;
        RadialGradient g = radial(cx, cy, radius, colors, pos, mode);
        store(h, g);
        return g;
    }

    private WallpaperConfig k;
    private boolean crown;
    private String fx;
    private String weave;
    /* bm-v1.141.0 — 프레임마다 새로 만들던 SweepGradient 두 장을 캐시합니다(설정이 바뀌면 버립니다) */
    private SweepGradient iridSweep = null;
    private SweepGradient prismSweep = null;
    /* bm-v1.140.0 — 자전할 때 앞면(+1)↔뒷면(-1). 앱의 3D 회전처럼 뒷면은 어둡게,
     *  정면은 하이라이트를 살립니다(2D 캔버스에서도 입체감이 살아나게). */
    private float face = 1f;

    public WallpaperArt(WallpaperConfig cfg) {
        setConfig(cfg);
    }

    /** 자전 각도의 앞뒤 — cos(각도) 를 그대로 받습니다. 1 정면 · 0 옆면 · -1 뒷면. */
    public void setFace(float f) {
        if (f < -1f) f = -1f;
        if (f > 1f) f = 1f;
        face = f;
    }

    public float face() { return face; }

    /* 앞뒤에 따른 밝기 — 옆·뒷면은 살짝 어두워지고 정면은 그대로 */
    private int litColor(int c) {
        if (face >= 0.98f) return c;
        float d = (1f - face) * 0.22f;
        if (d < 0f) d = 0f;
        if (d > 0.44f) d = 0.44f;
        return darken(c, d);
    }

    /* 정면일 때만 강한 하이라이트 — 옆·뒷면에서는 줄입니다 */
    private int hiColor(int c, float t) {
        return lighten(c, t * (0.45f + 0.55f * Math.max(0f, face)));
    }

    /* 자전 앞뒤를 반영한 파츠 색 — 뒷면은 살짝 어둡게 */
    private int fcol() { return litColor(k.frameColor); }
    private int gcol() { return litColor(k.gripColor); }
    private int scol() { return litColor(k.stringColor); }

    public void setConfig(WallpaperConfig cfg) {
        k = cfg == null ? WallpaperConfig.defaults() : cfg;
        fx = k.effect == null ? "none" : k.effect;
        crown = isCrown(fx);
        weave = WallpaperConfig.weaveOf(k.grip);
        /* 규격·색이 바뀌면 셰이더 캐시를 버립니다 */
        iridSweep = null;
        prismSweep = null;
        shCount = 0;
    }

    public WallpaperConfig config() { return k; }

    /* 라켓 + 왕관/날개를 넣은 전체 폭(반폭, mm) */
    public float halfWidth() {
        return crown ? k.rx * 1.95f : k.rx + k.hoop * 1.4f;
    }

    private int fxColor() {
        return k.effectColor == 0 ? 0xFFA9C9FF : k.effectColor;
    }

    /* ============================================================
     * ① 라켓 뒤 — 오라 · 마법진 · 날개 · 빛무리
     * ============================================================ */
    public void drawBehind(Canvas c, float t) {
        /* bm-v1.140.0 — 오라를 훨씬 진하고 두껍게. 어두운 코트 배경·홈 화면 아이콘 뒤에서도
         *  한눈에 보이도록 ① 겹친 글로우 3장 ② 바깥으로 뻗는 빛줄기 ③ 떠다니는 빛가루를
         *  어떤 효과에서든(없음 포함) 늘 그립니다. 효과 색·세기를 그대로 따라갑니다. */
        float breath = 0.5f + 0.5f * (float) Math.sin(t * 1.55f);
        boolean plain = "none".equals(fx);
        int halo = plain ? 0xFF9FD8FF : fxColor();
        float strength = plain ? 0.55f : k.impactPower();      /* 셀레스티얼·불꽃이 가장 진함 */

        /* ① 세 겹으로 번지는 호흡 글로우 — 숨 쉬는 오라. 바깥이 넓고 안쪽이 밝습니다 */
        softGlow(c, k.rx * (3.15f + 0.26f * breath), withAlpha(halo, (int) ((34 + 24 * breath) * strength)));
        softGlow(c, k.rx * (2.30f + 0.20f * breath), withAlpha(halo, (int) ((62 + 36 * breath) * strength)));
        softGlow(c, k.rx * (1.50f + 0.12f * breath), withAlpha(lighten(halo, 0.25f), (int) ((48 + 34 * breath) * strength)));

        /* ② 라켓 뒤로 뻗는 빛줄기 — 천천히 돌아가며 숨 쉼(aura 가 '살아 있는' 느낌) */
        auraRays(c, t, halo, strength);

        /* ③ 떠다니는 빛가루 — 늘 반짝입니다 */
        auraMotes(c, t, halo, plain ? 10 : 20, strength);

        if (plain) return;
        String style = k.impactStyle();
        if (crown) {
            celestialBehind(c, t);
            return;
        }
        if ("aurora".equals(style)) {
            auroraBehind(c, t);
            auraRing(c, t, halo, 1.86f, 2.6f, 150);
            return;
        }
        if ("void".equals(style) || "wind".equals(style)) {
            softGlow(c, k.rx * 3.0f, withAlpha(halo, 108));
            vortex(c, t, halo);
            return;
        }
        if ("fire".equals(style) || "lava".equals(style)) {
            softGlow(c, k.rx * 3.2f, withAlpha(0xFFFF8A2F, 116));
            auraRing(c, t, mix(0xFFFF8A2F, halo, 0.4f), 1.42f, 5.0f, 120);
            emberRise(c, t, halo, 16);
            return;
        }
        if ("ice".equals(style)) {
            softGlow(c, k.rx * 3.2f, withAlpha(0xFFA9E8FF, 104));
            auraRing(c, t, lighten(0xFFA9E8FF, 0.2f), 1.44f, 4.2f, 120);
            frostMotes(c, t, halo, 14);
            return;
        }
        if ("thunder".equals(style)) {
            softGlow(c, k.rx * 3.0f, withAlpha(halo, 96));
            arcRing(c, t, halo, 1.52f, 10);
            return;
        }
        if ("gold".equals(style) || "neon".equals(style)) {
            softGlow(c, k.rx * 2.9f, withAlpha(halo, 92));
            auraRing(c, t, halo, 1.62f, 2.4f, 140);
            sparkleRing(c, t, halo, 1.86f, 12);
            return;
        }
        if ("water".equals(style)) {
            softGlow(c, k.rx * 3.0f, withAlpha(halo, 96));
            rippleRing(c, t, halo);
            return;
        }
        if ("blossom".equals(style)) {
            softGlow(c, k.rx * 2.9f, withAlpha(halo, 88));
            petalDrift(c, t, halo, 16);
            return;
        }
        if ("celestial".equals(style)) {
            softGlow(c, k.rx * 3.1f, withAlpha(halo, 90));
            auraRing(c, t, halo, 1.66f, 3.0f, 150);
            sparkleRing(c, t, halo, 1.92f, 14);
            return;
        }
        /* 그 밖의 효과 — 효과 색으로 은은하게 */
        softGlow(c, k.rx * 2.8f, withAlpha(halo, (int) (78 + 18 * Math.sin(t * 2.1f))));
    }

    /* 라켓 뒤로 뻗는 빛줄기 — 10 가닥이 천천히 돌면서 숨 쉽니다.
     *  bm-v1.141.0(APK v9) — 예전에는 **매 프레임 LinearGradient 10개**를 새로 만들어
     *  (60fps 에서 초당 600개) GC·렌더가 함께 무거워졌습니다. 이제 셰이더 없이
     *  알파를 4단으로 겹친 삼각형으로 같은 부드러운 꼬리를 냅니다 — 프레임당 새 Shader 0개. */
    private void auraRays(Canvas c, float t, int color, float strength) {
        int n = 10;
        int baseA = (int) (56 * strength);
        if (baseA <= 3) return;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            double a = Math.toRadians(i * (360.0 / n) + t * 7.0);
            float ca = (float) Math.cos(a), sa = (float) Math.sin(a);
            float len = k.rx * (1.9f + 0.55f * (float) Math.abs(Math.sin(t * 0.9f + i * 1.7f)));
            if (Float.isNaN(len) || Float.isInfinite(len) || len < 2f) continue;
            float w = 0.06f + 0.05f * (i % 3);
            float bx0 = (float) Math.cos(a - w) * k.rx * 0.9f;
            float by0 = (float) Math.sin(a - w) * k.ry * 0.9f;
            float bx1 = (float) Math.cos(a + w) * k.rx * 0.9f;
            float by1 = (float) Math.sin(a + w) * k.ry * 0.9f;
            /* 바깥(길고 흐림) → 안쪽(짧고 밝음) 4단 — 겹칠수록 밝아져 그라데이션처럼 보입니다 */
            for (int s = 0; s < 4; s++) {
                float q = 1f - s * 0.22f;
                path.reset();
                path.moveTo(bx0, by0);
                path.lineTo(ca * len * q, sa * len * 1.12f * q);
                path.lineTo(bx1, by1);
                path.close();
                p.setColor(withAlpha(color, (baseA * (2 + s)) / 16));
                c.drawPath(path, p);
            }
        }
    }

    /* 떠다니는 빛가루 — 오라 안을 천천히 떠오듭니다(상태 없이 시간으로만) */
    private void auraMotes(Canvas c, float t, int color, int n, float strength) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            float ph = (t * 0.11f + i * 0.137f) % 1f;
            double a = Math.toRadians(i * 37.0 + t * 9.0);
            float rad = k.rx * (0.55f + 0.95f * (0.4f + 0.6f * ((i * 0.37f) % 1f)));
            float x = (float) Math.cos(a) * rad;
            float y = (float) Math.sin(a) * rad * 0.78f - ph * k.ry * 1.5f;
            float tw = (0.9f + 1.9f * (float) Math.abs(Math.sin(t * 2.2f + i * 2.1f))) * 1.25f;
            p.setColor(withAlpha(0xFFFFFFFF, (int) (150 * (1f - ph * 0.6f) * strength)));
            c.drawCircle(x, y, tw, p);
            p.setColor(withAlpha(color, (int) (76 * (1f - ph * 0.5f) * strength)));
            c.drawCircle(x, y, tw * 3.2f, p);
        }
    }

    /* 크고 굵은 고리 한 장 — 바탕화면에서 또렷하게 보이도록 면으로 그립니다 */
    private void auraRing(Canvas c, float t, int color, float scale, float width, int alpha) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        float pulse = 1f + 0.035f * (float) Math.sin(t * 1.4f);
        float rx2 = k.rx * scale * pulse, ry2 = k.ry * scale * pulse * 0.94f;
        p.setStrokeWidth(width * 2.6f);
        p.setColor(withAlpha(color, (int) (alpha * 0.35f)));
        r.set(-rx2, -ry2, rx2, ry2);
        c.drawOval(r, p);
        p.setStrokeWidth(width);
        p.setColor(withAlpha(lighten(color, 0.35f), alpha));
        c.drawOval(r, p);
        p.setStrokeWidth(Math.max(0.8f, width * 0.34f));
        p.setColor(withAlpha(0xFFFFFFFF, (int) (alpha * 0.8f)));
        c.drawOval(r, p);
    }

    /* 번개 고리 — 고리 위를 짧은 번개가 돕니다 */
    private void arcRing(Canvas c, float t, int color, float scale, int n) {
        auraRing(c, t, color, scale, 2.0f, 120);
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < n; i++) {
            double a = Math.toRadians(i * (360.0 / n) + t * 24.0);
            float x0 = (float) Math.cos(a) * k.rx * scale;
            float y0 = (float) Math.sin(a) * k.ry * scale * 0.94f;
            float x1 = (float) Math.cos(a + 0.16) * k.rx * (scale + 0.34f);
            float y1 = (float) Math.sin(a + 0.16) * k.ry * (scale + 0.34f);
            path.reset();
            path.moveTo(x0, y0);
            path.lineTo((x0 + x1) * 0.5f + 5f, (y0 + y1) * 0.5f - 6f);
            path.lineTo(x1, y1);
            p.setStrokeWidth(2.6f);
            p.setColor(withAlpha(color, 190));
            c.drawPath(path, p);
            p.setStrokeWidth(1f);
            p.setColor(withAlpha(0xFFFFFFFF, 210));
            c.drawPath(path, p);
        }
    }

    /* 반짝이는 별가루 고리 — 금·네온·셀레스티얼 */
    private void sparkleRing(Canvas c, float t, int color, float scale, int n) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            double a = Math.toRadians(i * (360.0 / n) + t * 11.0);
            float x = (float) Math.cos(a) * k.rx * scale;
            float y = (float) Math.sin(a) * k.ry * scale * 0.94f;
            float tw = 1.6f + 2.2f * (float) Math.abs(Math.sin(t * 2.4f + i * 1.9f));
            starPath(path, x, y, tw * 1.7f, tw * 0.6f, 4);
            p.setColor(withAlpha(0xFFFFFFFF, 220));
            c.drawPath(path, p);
            p.setColor(withAlpha(color, 120));
            c.drawCircle(x, y, tw * 2.6f, p);
        }
    }

    /* 물결 — 라켓 둘레로 퍼지는 물빛 고리 두 겹 */
    private void rippleRing(Canvas c, float t, int color) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < 2; i++) {
            float ph = (t * 0.42f + i * 0.5f) % 1f;
            float sc = 1.45f + ph * 0.85f;
            p.setStrokeWidth(3.4f * (1f - ph * 0.5f));
            p.setColor(withAlpha(color, (int) (150 * (1f - ph))));
            r.set(-k.rx * sc, -k.ry * sc * 0.94f, k.rx * sc, k.ry * sc * 0.94f);
            c.drawOval(r, p);
            p.setStrokeWidth(1.2f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (120 * (1f - ph))));
            c.drawOval(r, p);
        }
    }

    /* 불티가 솟아오릅니다 — 불꽃·용암 */
    private void emberRise(Canvas c, float t, int color, int n) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            float ph = (t * 0.5f + i * 0.073f) % 1f;
            float x = (float) Math.sin(i * 2.3f + t * 1.2f) * k.rx * 0.82f;
            float y = k.ry * 0.75f - ph * k.ry * 2.1f;
            p.setColor(withAlpha(i % 3 == 0 ? 0xFFFFE39A : color, (int) (230 * (1f - ph))));
            c.drawCircle(x, y, 1.7f + (i % 3) * 1.1f, p);
        }
    }

    /* 서리 가루 — 차갑게 반짝입니다 */
    private void frostMotes(Canvas c, float t, int color, int n) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            float ph = (t * 0.13f + i * 0.061f) % 1f;
            float x = -k.rx * 1.1f + 2.2f * k.rx * ((i * 0.37f + 0.1f) % 1f);
            float y = -k.ry * 1.2f + ph * k.ry * 2.6f;
            c.save();
            c.translate(x, y);
            c.rotate(t * 22f + i * 30f);
            path.reset();
            path.moveTo(0f, -3.2f);
            path.lineTo(1.4f, 0f);
            path.lineTo(0f, 3.2f);
            path.lineTo(-1.4f, 0f);
            path.close();
            p.setColor(withAlpha(0xFFFFFFFF, 200));
            c.drawPath(path, p);
            p.setColor(withAlpha(color, 90));
            c.drawCircle(0f, 0f, 4.6f, p);
            c.restore();
        }
    }

    /* 꽃잎 — 분홍 잎이 흩날립니다 */
    private void petalDrift(Canvas c, float t, int color, int n) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < n; i++) {
            float ph = (t * 0.17f + i * 0.059f) % 1f;
            float x = -k.rx * 1.25f + 2.5f * k.rx * ((i * 0.29f + 0.08f) % 1f)
                    + (float) Math.sin(t * 0.8f + i) * k.rx * 0.12f;
            float y = -k.ry * 1.15f + ph * k.ry * 2.6f;
            c.save();
            c.translate(x, y);
            c.rotate(ph * 260f + i * 24f);
            float sz = 3.6f + (i % 3);
            path.reset();
            path.moveTo(0f, -sz);
            path.quadTo(sz, 0f, 0f, sz);
            path.quadTo(-sz, 0f, 0f, -sz);
            path.close();
            p.setColor(withAlpha(i % 2 == 0 ? lighten(color, 0.3f) : 0xFFFF9EC4,
                    (int) (225 * (1f - ph * 0.55f))));
            c.drawPath(path, p);
            c.restore();
        }
    }

    private void softGlow(Canvas c, float radius, int color) {
        float r0 = safeRadius(radius);
        int a = (color >>> 24) & 0xFF;
        if (a <= 0 || r0 < 1f) return;
        /* 반지름을 1mm 단위로 고정 — 오라 호흡의 0.5mm 차이는 눈에 보이지 않지만,
         *  셰이더는 한 바퀴(≈80프레임) 돌면 모두 캐시에 올라가 그 뒤 **새 Shader 0개**가 됩니다. */
        float q = Math.max(1f, Math.round(r0));
        int rgb = color & 0x00FFFFFF;
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(radialCached(0f, 0f, q,
                new int[]{rgb | 0xFF000000, rgb},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
        glowP.setAlpha(a);
        c.drawCircle(0f, 0f, q, glowP);
        glowP.setAlpha(255);
        glowP.setShader(null);
    }

    /* 소용돌이 — 보이드·윈드 */
    private void vortex(Canvas c, float t, int color) {
        p.reset();
        p.setAntiAlias(true);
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
     * ② 라켓 — 프레임 · 거트 · 스텐실 · 샤프트 · 그립 · 엔드캡 · 참
     * ============================================================ */
    public void drawRacket(Canvas c, float t) {
        RectF head = r2;
        head.set(-k.rx, -k.ry, k.rx, k.ry);

        /* 거트 — 헤드 안쪽만 */
        float irx = k.rx - k.hoop * 0.78f;
        float iry = k.ry - k.hoop * 0.78f;
        c.save();
        path2.reset();
        path2.addOval(head, Path.Direction.CW);
        c.clipPath(path2);
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth("metal".equals(WallpaperConfig.stringFinish(k.string)) ? 1.1f : 0.9f);
        p.setColor(withAlpha(scol(), 205));
        int nv = 15, nh = 17;
        for (int i = 1; i < nv; i++) {
            float x = -irx + (2f * irx) * i / nv;
            c.drawLine(x, -iry, x, iry, p);
        }
        for (int j = 1; j < nh; j++) {
            float y = -iry + (2f * iry) * j / nh;
            c.drawLine(-irx, y, irx, y, p);
        }
        /* 스타라이트처럼 밝은 거트는 한 줄씩 반짝이는 결 */
        if ("starlight".equals(k.string) || "white".equals(k.string)) {
            p.setStrokeWidth(0.55f);
            p.setColor(withAlpha(0xFFFFFFFF, 90));
            for (int i = 2; i < nv; i += 3) {
                float x = -irx + (2f * irx) * i / nv;
                c.drawLine(x, -iry, x, iry, p);
            }
        }
        /* bm-v1.140.0 — bm-v1.139.0 신규 거트 '티타늄 그레이'(메탈릭 은회색)
         *  · 앱 3D 쇼룸처럼 줄 자체가 금속 재질로 반짝입니다: 띠마다 밝은 은빛 결 + 지나가는 광택.
         *  · 자전할 때(face) 빛이 미끄러지듯 함께 움직입니다. */
        if ("metal".equals(WallpaperConfig.stringFinish(k.string))) {
            p.setStrokeWidth(0.62f);
            p.setColor(withAlpha(lighten(scol(), 0.55f), 130));
            for (int i = 2; i < nv; i += 4) {
                float x = -irx + (2f * irx) * i / nv;
                c.drawLine(x, -iry, x, iry, p);
            }
            p.setColor(withAlpha(0xFFFFFFFF, 120));
            for (int j = 3; j < nh; j += 5) {
                float y = -iry + (2f * iry) * j / nh;
                c.drawLine(-irx, y, irx, y, p);
            }
            /* 지나가는 금속 광택 — 자전·시간에 따라 좌우로 흐릅니다 */
            float bandX = (float) Math.sin(t * 0.85f + face * 1.4f) * irx * 0.72f;
            p.setStrokeWidth(2.6f);
            p.setColor(withAlpha(0xFFFFFFFF, 150));
            c.drawLine(bandX, -iry, bandX + 5f, iry, p);
            p.setStrokeWidth(1.2f);
            p.setColor(withAlpha(lighten(scol(), 0.3f), 120));
            c.drawLine(bandX + 9f, -iry, bandX + 17f, iry, p);
        }
        c.restore();

        /* 스텐실 */
        drawStencil(c);

        /* T 조인트 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(darken(fcol(), 0.3f));
        r.set(-13f, k.ry - 7f, 13f, k.ry + 11f);
        c.drawRoundRect(r, 5f, 5f, p);
        p.setColor(withAlpha(lighten(fcol(), 0.5f), 110));
        r.set(-11f, k.ry - 6f, 11f, k.ry - 1f);
        c.drawRoundRect(r, 3f, 3f, p);

        /* 샤프트 */
        float y0 = k.ry + 2f;
        float y1 = k.ry + k.shaftLen;
        float sw = k.shaftR * 2.1f;
        path.reset();
        path.moveTo(-sw * 0.55f, y0);
        path.lineTo(sw * 0.55f, y0);
        path.lineTo(sw * 0.42f, y1);
        path.lineTo(-sw * 0.42f, y1);
        path.close();
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(linearCached(-sw * 0.55f, 0f, sw * 0.55f, 0f,
                new int[]{darken(fcol(), 0.45f), lighten(fcol(), 0.5f),
                        darken(fcol(), 0.5f)},
                new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));
        c.drawPath(path, p);
        p.setShader(null);

        /* 콘 */
        float gw = k.gripR * 2f;
        float coneEnd = y1 + 20f;
        path.reset();
        path.moveTo(-sw * 0.42f, y1);
        path.lineTo(sw * 0.42f, y1);
        path.lineTo(gw * 0.46f, coneEnd);
        path.lineTo(-gw * 0.46f, coneEnd);
        path.close();
        p.setShader(linearCached(-gw * 0.5f, 0f, gw * 0.5f, 0f,
                new int[]{darken(fcol(), 0.55f), lighten(fcol(), 0.18f),
                        darken(fcol(), 0.6f)},
                new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));
        c.drawPath(path, p);
        p.setShader(null);

        /* 그립 */
        float gripTop = coneEnd - 2f;
        float gripBot = gripTop + k.gripLen;
        r.set(-gw / 2f, gripTop, gw / 2f, gripBot);
        drawGrip(c, t, gripTop, gripBot, gw);

        /* 엔드 캡 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(darken(gcol(), 0.55f));
        r.set(-gw / 2f, gripBot - 4f, gw / 2f, gripBot + 3.5f);
        c.drawRoundRect(r, 4f, 4f, p);
        p.setColor(withAlpha(lighten(gcol(), 0.4f), 120));
        r.set(-gw / 2f + 1.5f, gripBot - 3.4f, gw / 2f - 1.5f, gripBot - 1.4f);
        c.drawRoundRect(r, 2f, 2f, p);

        /* 프레임 — 바깥 테두리 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(k.hoop * 1.12f);
        p.setShader(linearCached(-k.rx, -k.ry, k.rx * 0.9f, k.ry * 1.05f,
                new int[]{lighten(fcol(), 0.62f), fcol(), darken(fcol(), 0.5f)},
                new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));
        c.drawOval(head, p);
        p.setShader(null);

        frameFinish(c, t, head);

        /* 안쪽 그늘 + 바깥 하이라이트 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.7f);
        p.setColor(withAlpha(darken(fcol(), 0.62f), 150));
        r.set(-k.rx + k.hoop * 0.62f, -k.ry + k.hoop * 0.62f,
                k.rx - k.hoop * 0.62f, k.ry - k.hoop * 0.62f);
        c.drawOval(r, p);
        p.setStrokeWidth(1.3f);
        p.setColor(withAlpha(lighten(fcol(), 0.72f), 150));
        c.drawOval(head, p);

        /* 참 */
        if (hasCharm(k)) drawCharm(c, t, gripBot);
    }

    /* ---------- 그립 — 웹앱 weave(towel·twotone·perf·diag)까지 ---------- */
    private void drawGrip(Canvas c, float t, float top, float bot, float gw) {
        float w = gw, hh = bot - top;
        r.set(-w / 2f, top, w / 2f, bot);
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(linearCached(-w / 2f, 0f, w / 2f, 0f,
                new int[]{lighten(gcol(), 0.32f), gcol(), darken(gcol(), 0.45f)},
                new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, 7f, 7f, p);
        p.setShader(null);

        c.save();
        c.clipRect(-w / 2f + 0.6f, top + 0.6f, w / 2f - 0.6f, bot - 0.6f);

        if ("twotone".equals(weave)) {
            int c2 = k.gripColor2 != 0 ? k.gripColor2 : 0xFF20252B;
            p.setStyle(Paint.Style.FILL);
            p.setColor(c2);
            r.set(-w / 2f, top + hh * 0.46f, w / 2f, bot);
            c.drawRect(r, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.2f);
            p.setColor(withAlpha(0xFFFFFFFF, 60));
            c.drawLine(-w / 2f, top + hh * 0.46f, w / 2f, top + hh * 0.46f, p);
        } else if ("diag".equals(weave)) {
            /* 네온 투톤 — 한 바퀴마다 색이 바뀌는 비스듬한 랩핑 */
            int c2 = k.gripColor2 != 0 ? k.gripColor2 : 0xFF20252B;
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(c2, 235));
            float step = 15f;
            for (float y = top - 30f; y < bot + 30f; y += step * 2f) {
                path.reset();
                path.moveTo(-w / 2f, y);
                path.lineTo(w / 2f, y - step * 1.15f);
                path.lineTo(w / 2f, y - step * 0.02f);
                path.lineTo(-w / 2f, y + step * 1.13f);
                path.close();
                c.drawPath(path, p);
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(0xFFFFFFFF, 46));
            for (float y = top - 30f; y < bot + 30f; y += step * 2f) {
                c.drawLine(-w / 2f, y + step * 0.1f, w / 2f, y - step * 1.05f, p);
            }
        } else if ("perf".equals(weave)) {
            /* 천공 오버그립 — 촘촘한 구멍 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(darken(gcol(), 0.6f), 150));
            float step = 5.4f, row = 0;
            for (float y = top + 3f; y < bot - 2f; y += step, row++) {
                float off = (row % 2 == 0) ? 0f : step * 0.5f;
                for (float x = -w / 2f + 3f + off; x < w / 2f - 2.4f; x += step) {
                    c.drawCircle(x, y, 1.35f, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1f);
            p.setColor(withAlpha(lighten(gcol(), 0.4f), 70));
            for (float y = top + 1.5f; y < bot; y += 11f) {
                c.drawLine(-w / 2f, y + 2f, w / 2f, y - 2f, p);
            }
        } else if ("towel".equals(weave)) {
            /* 타월 — 보송한 가로 결 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            for (float y = top + 1f; y < bot; y += 2.4f) {
                p.setColor(withAlpha(darken(gcol(), 0.28f), 60));
                c.drawLine(-w / 2f, y, w / 2f, y, p);
            }
            p.setStrokeWidth(0.8f);
            p.setColor(withAlpha(lighten(gcol(), 0.5f), 42));
            for (float x = -w / 2f + 2f; x < w / 2f; x += 4.2f) {
                c.drawLine(x, top, x, bot, p);
            }
        } else {
            /* 기본 랩핑 — 비스듬한 감김 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.15f);
            p.setColor(withAlpha(darken(gcol(), 0.5f), 130));
            for (float y = top - 20f; y < bot + 20f; y += 8f) {
                c.drawLine(-w / 2f, y, w / 2f, y - 4.2f, p);
            }
            p.setStrokeWidth(0.7f);
            p.setColor(withAlpha(lighten(gcol(), 0.45f), 54));
            for (float y = top - 16f; y < bot + 20f; y += 16f) {
                c.drawLine(-w / 2f, y, w / 2f, y - 4.2f, p);
            }
        }
        c.restore();

        /* 그립 각인(이니셜) — bm-v1.128.0 · 웹앱 ✍️ 각인을 바탕화면에도 그대로 새깁니다.
         *  그립 축을 따라 세로로, 어두운 그립엔 밝은 금색 · 밝은 그립엔 짙은 잉크(웹앱 inkOf 와 같음). */
        String ink = WallpaperConfig.initialOf(k.initial);
        if (ink.length() > 0) {
            int inkColor = lumOf(gcol()) < 0.32f ? 0xFFF8DC96 : 0xFF1B1F26;
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(Math.max(4f, Math.min(w * 0.62f, hh * 0.26f)));
            p.setColor(withAlpha(inkColor, 225));
            c.save();
            c.rotate(-90f);
            c.drawText(ink, 0f, p.getTextSize() * 0.35f, p);
            c.restore();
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

    /* ---------- 프레임 마감 — 금속 · 오팔(프리즘) · 무광 ---------- */
    private void frameFinish(Canvas c, float t, RectF head) {
        String finish = WallpaperConfig.frameFinish(k.frame);
        if ("irid".equals(finish)) {
            /* 셀레스티얼 오팔 — 각도마다 무지갯빛이 흐르는 프리즘 코팅.
             *  bm-v1.141.0 — SweepGradient 는 한 번만 만들고 localMatrix 로만 돌립니다
             *  (매 프레임 새로 만들면 텍스처를 매번 다시 만듭니다). */
            if (iridSweep == null) {
                iridSweep = new SweepGradient(0f, 0f, new int[]{
                        0x00FF8080, 0x66FFD9A8, 0x66A8FFC8, 0x668FD8FF,
                        0x669C8CFF, 0x66FF9ED8, 0x00FF8080}, null);
            }
            matrix.setRotate(t * 24f);
            iridSweep.setLocalMatrix(matrix);
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(k.hoop * 0.62f);
            p.setShader(iridSweep);
            c.drawOval(head, p);
            p.setShader(null);
        }
        if ("metal".equals(finish) || "irid".equals(finish)) {
            /* 금속 하이라이트 — 왼쪽 위에서 떨어지는 빛 */
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(k.hoop * 0.42f);
            p.setColor(withAlpha(lighten(fcol(), 0.85f), 120));
            r.set(-k.rx, -k.ry, k.rx, k.ry);
            c.drawArc(r, 168f, 96f, false, p);
            p.setStrokeWidth(k.hoop * 0.3f);
            p.setColor(withAlpha(0xFFFFFFFF, 70));
            c.drawArc(r, 186f, 52f, false, p);
            /* 아래쪽 반사 */
            p.setStrokeWidth(k.hoop * 0.34f);
            p.setColor(withAlpha(lighten(fcol(), 0.35f), 56));
            c.drawArc(r, 8f, 54f, false, p);
        }
    }

    /* ---------- 스텐실 ---------- */
    private void drawStencil(Canvas c) {
        String st = k.stencil == null ? "none" : k.stencil;
        if ("none".equals(st)) return;
        int col = k.stencilColor == 0 ? 0xFFF2C14E : k.stencilColor;
        float rx = k.rx * 0.46f, ry = k.ry * 0.46f;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);

        if ("crown".equals(st)) {
            path.reset();
            path.moveTo(-rx, ry * 0.55f);
            path.lineTo(-rx, -ry * 0.18f);
            path.lineTo(-rx * 0.5f, ry * 0.24f);
            path.lineTo(0f, -ry * 0.62f);
            path.lineTo(rx * 0.5f, ry * 0.24f);
            path.lineTo(rx, -ry * 0.18f);
            path.lineTo(rx, ry * 0.55f);
            path.close();
            p.setColor(withAlpha(col, 120));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.6f);
            p.setColor(withAlpha(lighten(col, 0.5f), 170));
            c.drawPath(path, p);
        } else if ("starcrown".equals(st)) {
            path.reset();
            path.moveTo(-rx, ry * 0.5f);
            path.lineTo(-rx, -ry * 0.1f);
            path.lineTo(-rx * 0.5f, ry * 0.28f);
            path.lineTo(0f, -ry * 0.5f);
            path.lineTo(rx * 0.5f, ry * 0.28f);
            path.lineTo(rx, -ry * 0.1f);
            path.lineTo(rx, ry * 0.5f);
            path.close();
            p.setColor(withAlpha(col, 110));
            c.drawPath(path, p);
            p.setColor(withAlpha(lighten(col, 0.4f), 190));
            starPath(path, 0f, -ry * 1.02f, rx * 0.2f, rx * 0.09f, 5);
            c.drawPath(path, p);
            starPath(path, -rx * 0.64f, -ry * 0.45f, rx * 0.15f, rx * 0.07f, 5);
            c.drawPath(path, p);
            starPath(path, rx * 0.64f, -ry * 0.45f, rx * 0.15f, rx * 0.07f, 5);
            c.drawPath(path, p);
        } else if ("star".equals(st)) {
            starPath(path, 0f, 0f, rx * 0.95f, rx * 0.4f, 5);
            p.setColor(withAlpha(col, 130));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.4f);
            p.setColor(withAlpha(lighten(col, 0.55f), 180));
            c.drawPath(path, p);
        } else if ("bolt".equals(st)) {
            path.reset();
            path.moveTo(rx * 0.3f, -ry);
            path.lineTo(-rx * 0.4f, ry * 0.14f);
            path.lineTo(rx * 0.02f, ry * 0.14f);
            path.lineTo(-rx * 0.24f, ry);
            path.lineTo(rx * 0.48f, -ry * 0.2f);
            path.lineTo(rx * 0.02f, -ry * 0.2f);
            path.close();
            p.setColor(withAlpha(col, 150));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.2f);
            p.setColor(withAlpha(lighten(col, 0.5f), 150));
            c.drawPath(path, p);
        } else if ("wing".equals(st)) {
            /* bm-v1.142.0 — 스피드 윙: 헤드 양옆으로 뻗은 세 깃 날개(금빛 면 + 은빛 앞깃 선).
             *  웹앱(js/racketcustom.js WING_FEATHERS)과 같은 정규화 좌표를 헤드 크기로 키워 그립니다. */
            float wx = rx * 1.90f, wy = ry * 2.10f;
            float[][] F = {
                    {0.08f, -0.06f, 0.60f, -0.64f, 1.04f, -0.80f, 0.54f, -0.10f, 0.82f},
                    {0.08f, 0.14f, 0.54f, -0.06f, 0.94f, 0.20f, 0.46f, 0.38f, 0.52f}
            };
            for (int i = 0; i < F.length; i++) {
                float[] f = F[i];
                for (int side = -1; side <= 1; side += 2) {
                    path.reset();
                    path.moveTo(side * f[0] * wx, f[1] * wy);
                    path.quadTo(side * f[2] * wx, f[3] * wy, side * f[4] * wx, f[5] * wy);
                    path.quadTo(side * f[6] * wx, f[7] * wy, side * f[0] * wx, f[1] * wy);
                    path.close();
                    p.setColor(withAlpha(col, Math.round(f[8] * 255)));
                    c.drawPath(path, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.8f);
            p.setColor(withAlpha(0xFFDFE7EF, 205));
            for (int i = 0; i < F.length; i++) {
                float[] f = F[i];
                for (int side = -1; side <= 1; side += 2) {
                    c.drawLine(side * f[0] * wx, f[1] * wy, side * f[4] * wx, f[5] * wy, p);
                }
            }
            p.setStyle(Paint.Style.FILL);
        } else if ("shuttle".equals(st)) {
            path.reset();
            path.moveTo(-rx * 0.5f, ry * 0.8f);
            path.lineTo(-rx * 0.14f, -ry * 0.26f);
            path.lineTo(rx * 0.14f, -ry * 0.26f);
            path.lineTo(rx * 0.5f, ry * 0.8f);
            path.close();
            p.setColor(withAlpha(col, 110));
            c.drawPath(path, p);
            p.setColor(withAlpha(col, 190));
            c.drawCircle(0f, -ry * 0.52f, rx * 0.2f, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1f);
            p.setColor(withAlpha(lighten(col, 0.4f), 130));
            for (int i = -1; i <= 1; i++) {
                c.drawLine(i * rx * 0.16f, -ry * 0.24f, i * rx * 0.36f, ry * 0.78f, p);
            }
        } else {   /* X자 셔틀 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(9f);
            p.setColor(withAlpha(col, 80));
            c.drawLine(-rx, -ry * 0.65f, rx, ry * 0.65f, p);
            c.drawLine(rx, -ry * 0.65f, -rx, ry * 0.65f, p);
            p.setStrokeWidth(2.4f);
            p.setColor(withAlpha(lighten(col, 0.4f), 150));
            c.drawLine(-rx, -ry * 0.65f, rx, ry * 0.65f, p);
            c.drawLine(rx, -ry * 0.65f, -rx, ry * 0.65f, p);
        }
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
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.1f);
        p.setColor(withAlpha(0xFFE8EEF4, 170));
        c.drawLine(0f, 0f, 0f, 15f, p);
        c.translate(0f, 18f);
        /* 참 뒤 은은한 빛 */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setShader(radialCached(0f, 0f, 16f,
                new int[]{withAlpha(col, 120), withAlpha(col, 0)},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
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
            glowP.setShader(radialCached(0f, 0f, 14f,
                    new int[]{withAlpha(0xFFDFF6FF, 150), 0x00DFF6FF},
                    new float[]{0f, 1f}, Shader.TileMode.CLAMP));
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
     * ③ 라켓 앞 — 효과의 앞쪽 결
     * ============================================================ */
    public void drawFront(Canvas c, float t) {
        if ("none".equals(fx)) return;
        if (crown) {
            drawCrown(c, t);
            return;
        }
        int col = fxColor();

        if ("speed".equals(fx)) {
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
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
            int bolts = "thunder".equals(fx) ? 6 : 5;
            for (int i = 0; i < bolts; i++) {
                double a = Math.toRadians(i * (360.0 / bolts) + Math.sin(t * 1.4f + i) * 9.0);
                float bx = (float) Math.cos(a) * (k.rx + k.hoop * 0.4f);
                float by = (float) Math.sin(a) * (k.ry + k.hoop * 0.4f);
                float len = (float) (11.0 + 10.0 * Math.abs(Math.sin(t * 5.3f + i * 1.7f)));
                bolt(c, bx, by, (float) Math.cos(a), (float) Math.sin(a), len,
                        withAlpha(lighten(col, 0.3f), 200));
            }
            /* 가끔 헤드 전체가 번쩍 */
            float flash = (float) Math.max(0f, Math.sin(t * 3.1f) - 0.86f) * 6f;
            if (flash > 0f) {
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(2.2f);
                p.setColor(withAlpha(0xFFFFFFFF, (int) (110 * flash)));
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
                /* 용암 균열 — 라켓 아래 바닥이 갈라지고 불티가 솟습니다 */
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
                    /* 블레이즈 오라 — 헤드를 감싸는 불꽃 고리 */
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
            /* bm-v1.141.0 — 프리즘도 SweepGradient 한 장을 재사용합니다 */
            if (prismSweep == null) {
                prismSweep = new SweepGradient(0f, 0f, new int[]{
                        0xFFFF8080, 0xFFFFE07A, 0xFF7AFFA8, 0xFF7AD8FF,
                        0xFFB47AFF, 0xFFFF80C8, 0xFFFF8080}, null);
            }
            matrix.setRotate(t * 36f);
            prismSweep.setLocalMatrix(matrix);
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(3f);
            p.setShader(prismSweep);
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
            /* 이름을 모르는 새 효과도 색으로 은은하게 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2.4f);
            p.setColor(withAlpha(col, 130));
            r.set(-k.rx - 4f, -k.ry - 4f, k.rx + 4f, k.ry + 4f);
            c.drawOval(r, p);
        }
    }

    /* 번개 한 줄 */
    private void bolt(Canvas c, float x, float y, float dx, float dy, float len, int color) {
        float nx = -dy, ny = dx;
        path.reset();
        path.moveTo(x, y);
        path.lineTo(x + dx * len * 0.42f + nx * 4.2f, y + dy * len * 0.42f + ny * 4.2f);
        path.lineTo(x + dx * len * 0.62f - nx * 2.8f, y + dy * len * 0.62f - ny * 2.8f);
        path.lineTo(x + dx * len, y + dy * len);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(2.2f);
        p.setColor(color);
        c.drawPath(path, p);
        p.setStrokeWidth(0.9f);
        p.setColor(withAlpha(0xFFFFFFFF, 210));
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
        glowP.setShader(radialCached(0f, 0f, k.ry * 1.55f,
                new int[]{withAlpha(aura, 78), withAlpha(aura, 30), 0x00FFFFFF},
                new float[]{0f, 0.52f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(0f, 0f, k.ry * 1.55f, glowP);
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
            p.setShader(linearCached(0f, beamTop, 0f, -k.ry * 1.25f,
                    new int[]{0x00E8EEFF, withAlpha(aura, b == 0 ? 40 : 50), withAlpha(aura, 5)},
                    new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(path, p);
            p.setShader(null);
        }

        /* ③ 마법진 — 두 겹 고리 + 회전하는 눈금 + 기울어진 궤도 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        float ringA = k.rx * 1.42f, ringB = k.ry * 1.34f;
        p.setStrokeWidth(2.8f);
        p.setColor(withAlpha(aura, 205));
        r.set(-ringA, -ringB, ringA, ringB);
        c.drawOval(r, p);
        p.setStrokeWidth(1.5f);
        p.setColor(withAlpha(0xFFFFFFFF, 170));
        r.set(-ringA * 0.9f, -ringB * 0.9f, ringA * 0.9f, ringB * 0.9f);
        c.drawOval(r, p);
        p.setStrokeWidth(3.4f);
        p.setColor(withAlpha(col, 140));
        r.set(-ringA * 1.16f, -ringB * 1.12f, ringA * 1.16f, ringB * 1.12f);
        c.drawOval(r, p);

        /* 눈금 — 두 고리 사이의 짧은 선이 천천히 돕니다 */
        p.setStrokeWidth(2.1f);
        p.setColor(withAlpha(0xFFFFFFFF, 215));
        int ticks = 60;
        for (int i = 0; i < ticks; i++) {
            double a = Math.toRadians(i * (360.0 / ticks) + t * 9.0);
            float cxx = (float) Math.cos(a), cyy = (float) Math.sin(a);
            float r0 = 1.04f, r1 = 1.11f;
            c.drawLine(cxx * ringA * r0, cyy * ringB * r0,
                    cxx * ringA * r1, cyy * ringB * r1, p);
        }
        /* 긴 눈금 8개 + 별 */
        for (int i = 0; i < 8; i++) {
            double a = Math.toRadians(i * 45 + t * 9.0);
            float cxx = (float) Math.cos(a), cyy = (float) Math.sin(a);
            p.setStrokeWidth(2.6f);
            p.setColor(withAlpha(aura, 190));
            c.drawLine(cxx * ringA * 1.0f, cyy * ringB * 1.0f,
                    cxx * ringA * 1.18f, cyy * ringB * 1.14f, p);
            p.setStyle(Paint.Style.FILL);
            starPath(path, cxx * ringA * 1.26f, cyy * ringB * 1.2f, 4.6f, 1.9f, 5);
            p.setColor(withAlpha(0xFFFFFFFF, 240));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
        }

        /* 기울어진 궤도 링 — 행성 궤도처럼 */
        c.save();
        c.rotate(-16f);
        p.setStrokeWidth(2.8f);
        p.setColor(withAlpha(mix(col, 0xFFB08CFF, 0.4f), 155));
        r.set(-k.rx * 1.62f, -k.ry * 0.52f, k.rx * 1.62f, k.ry * 0.52f);
        c.drawOval(r, p);
        /* 궤도 위의 작은 빛 */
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

        /* ④ 날개 — 헤드 양옆에서 천천히 펄럭입니다 */
        drawWing(c, t, -1f);
        drawWing(c, t, 1f);

        /* ⑤ 별가루 — 마법진을 따라 떠오릅니다 */
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < 26; i++) {
            float ph = (t * 0.16f + i * 0.055f) % 1f;
            double a = Math.toRadians(i * 20 + t * 12.0);
            float rad = 0.55f + 0.62f * ph;
            float sx = (float) Math.cos(a) * ringA * rad;
            float sy = (float) Math.sin(a) * ringB * rad;
            float tw = 1.1f + (float) Math.abs(Math.sin(t * 2.6f + i)) * 1.9f;
            p.setColor(withAlpha(0xFFFFFFFF, (int) (245 * (1f - ph * 0.45f))));
            c.drawCircle(sx, sy, tw, p);
            p.setColor(withAlpha(aura, 118));
            c.drawCircle(sx, sy, tw * 3.4f, p);
        }
    }

    /* 날개 한 쪽 — side(-1 왼쪽, +1 오른쪽)
     *  긴 깃 세 장을 부채처럼 펼칩니다. 흰 깃에 효과 색 테두리, 뒤에 은은한 빛. */
    private void drawWing(Canvas c, float t, float side) {
        float flap = (float) Math.sin(t * 1.3f + (side > 0 ? 1.1f : 0f));
        c.save();
        c.scale(side, 1f);
        c.translate(k.rx * 0.88f, -k.ry * 0.34f);

        /* 날개 뒤 빛 */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(radialCached(k.rx * 0.55f, 0f, k.rx * 0.95f,
                new int[]{withAlpha(0xFFEAF2FF, 96), 0x00EAF2FF},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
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
            p.setShader(linearCached(0f, 0f, len, 0f,
                    new int[]{withAlpha(0xFFFFFFFF, 255), withAlpha(feather, 235),
                            withAlpha(fxColor(), 112)},
                    new float[]{0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(path, p);
            p.setShader(null);
            /* 깃대 */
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

        /* 왕관 뒤 빛 */
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setShader(radialCached(0f, -hh * 0.55f, cw * 1.55f,
                new int[]{0x77FFE9A8, 0x22FFD76A, 0x00FFD76A},
                new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(0f, -hh * 0.55f, cw * 1.55f, glowP);
        glowP.setShader(null);

        /* ① 띠 — 낮고 반듯한 금띠 */
        float bandH = hh * 0.23f;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(linearCached(0f, -bandH, 0f, 0f,
                new int[]{0xFFFFF8D8, 0xFFFFD76A, 0xFFD99A22, 0xFF8A5A12},
                new float[]{0f, 0.32f, 0.7f, 1f}, Shader.TileMode.CLAMP));
        r.set(-cw, -bandH, cw, 0f);
        c.drawRoundRect(r, 2.4f, 2.4f, p);
        p.setShader(null);

        /* ② 뾰족이 다섯 — 가운데가 가장 높고, 끝에 작은 보석 */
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
            p.setShader(linearCached(0f, -bandH - ph[i], 0f, -bandH,
                    new int[]{0xFFFFFBE4, 0xFFFFDC7E, 0xFFC98A1C},
                    new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(path, p);
            p.setShader(null);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            p.setColor(withAlpha(0xFFFFFFFF, 200));
            c.drawPath(path, p);
            /* 끝 보석 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(withAlpha(i == 2 ? 0xFFE8FBFF : 0xFFFFE9F2, 240));
            c.drawCircle(px[i], -bandH - ph[i], 2.3f, p);
            p.setColor(withAlpha(0xFFFFFFFF, 255));
            c.drawCircle(px[i], -bandH - ph[i], 1.1f, p);
        }

        /* ③ 띠 위 장식 — 가운데 별 + 좌우 점 */
        starPath(path, 0f, -bandH * 0.52f, bandH * 0.42f, bandH * 0.17f, 5);
        p.setStyle(Paint.Style.FILL);
        p.setColor(withAlpha(0xFFFFF8D8, 245));
        c.drawPath(path, p);
        p.setColor(withAlpha(0xFFE8FBFF, 230));
        c.drawCircle(-cw * 0.74f, -bandH * 0.52f, bandH * 0.14f, p);
        c.drawCircle(cw * 0.74f, -bandH * 0.52f, bandH * 0.14f, p);

        /* ④ 띠 아래 그림자 */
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

    /* ============================================================
     * 장면 전체 — 헤드 원점 그대로 그립니다(부르는 쪽이 translate·scale).
     *  미리보기용: 뒤 → 라켓 → 앞
     * ============================================================ */
    public void drawScene(Canvas c, float t) {
        drawBehind(c, t);
        drawRacket(c, t);
        drawFront(c, t);
    }
}
