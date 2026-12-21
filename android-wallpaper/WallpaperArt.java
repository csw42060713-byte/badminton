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
package com.shuttlix.wallpaper;

import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.graphics.Typeface;

public final class WallpaperArt {

    private static final float TAU = 6.2831855f;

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

    private WallpaperConfig k;
    private boolean crown;
    private String fx;
    private String weave;

    /* ---- 거트 수명 (v2 2026-12-15) ----
     *   wear 0 → 1 : 마모·장력 풀림.  broken : 줄이 실제로 끊어진 상태.
     *   seed 는 끊기는 자리(어느 줄이 어디서 끊겼는지)를 정합니다 — 라켓마다 조금씩 다르게. */
    private float wear;
    private boolean broken;
    private long seed = 20261215L;
    private final Path sPath = new Path();
    /* 끊긴 자리 — drawStringBed 가 정하고 drawBreakOverlay 가 이어 그립니다 */
    private int cutJ = 9;
    private float cutX;
    private float cutGap;

    public void setStringLife(float wear, boolean broken, long seed) {
        if (wear < 0f) wear = 0f;
        if (wear > 1f) wear = 1f;
        this.wear = wear;
        this.broken = broken;
        this.seed = seed == 0L ? 20261215L : seed;
    }

    public float wear() { return wear; }

    public boolean isBroken() { return broken; }

    public WallpaperArt(WallpaperConfig cfg) {
        setConfig(cfg);
    }

    public void setConfig(WallpaperConfig cfg) {
        k = cfg == null ? WallpaperConfig.defaults() : cfg;
        fx = k.effect == null ? "none" : k.effect;
        crown = isCrown(fx);
        weave = WallpaperConfig.weaveOf(k.grip);
    }

    public WallpaperConfig config() { return k; }

    /* ============================================================
     * 거트(줄) — 수명이 다하면 끊어집니다
     *
     *  · 마모(wear)가 오를수록: 색이 흐려지고(팔레트 → 마른 거트 회색), 줄이 조금씩 처지고,
     *    테두리 쪽에 풀린 섬유(잔털)가 하나씩 생깁니다.
     *  · 끊어진 뒤(broken): 장력이 사라져 줄이 크게 처지고, 한 줄이 실제로 끊겨
     *    가운데에 틈이 벌어지며, 끊긴 끝이 말려 올라가고, 늘어진 가닥이 아래로 흔들립니다.
     * ============================================================ */
    private void drawStringBed(Canvas c, float t, RectF head) {
        float irx = k.rx - k.hoop * 0.78f;
        float iry = k.ry - k.hoop * 0.78f;
        if (!(irx > 4f) || !(iry > 4f)) return;

        c.save();
        path2.reset();
        path2.addOval(head, Path.Direction.CW);
        c.clipPath(path2);

        /* ① 색 — 마모되면 누렇게 바래고, 끊어지면 줄 전체가 조금 더 마른 빛으로 */
        int col = broken ? mix(k.stringColor, 0xFF9A9078, 0.62f)
                : mix(k.stringColor, 0xFF8E856B, 0.58f * wear);
        int alpha = (int) (208f - (broken ? 22f : 62f) * wear);
        if (alpha < 125) alpha = 125;
        float stroke = 1.0f + 0.5f * wear;

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(stroke);
        p.setColor(withAlpha(col, alpha));

        int nv = 15, nh = 17;
        /* ② 장력 — 새 거트는 팽팽, 마모되면 조금 처지고, 끊어지면 크게 흘러내립니다 */
        float sag = broken ? iry * 0.085f : iry * 0.07f * wear * wear;

        /* ③ 끊긴 자리 — 헤드 아래쪽(스텐실 그림과 겹치지 않는 곳)에 작은 구멍 */
        cutJ = 12 + (int) (Math.abs(seed) % 2L);              /* 12~13 / 17 — 왕관 아래 빈 자리 */
        float cutY = -iry + (2f * iry) * cutJ / nh;
        cutX = (-0.32f + 0.16f * (Math.abs(seed / 7L) % 5L)) * irx;
        cutGap = irx * 0.24f;                                  /* 구멍 반폭 — 한눈에 보이게 넉넉히 */
        float gapY = iry * 0.155f;                             /* 구멍 반높이 */

        /* ④ 세로줄 — 구멍 안쪽은 사라지고, 끊어진 줄은 끝이 풀립니다 */
        for (int i = 1; i < nv; i++) {
            float x = -irx + (2f * irx) * i / nv;
            float bow = (float) Math.sin(i * 1.7f + t * 0.5f)
                    * irx * (broken ? 0.03f : 0.006f + 0.022f * wear);
            boolean inHoleX = broken && Math.abs(x - cutX) < cutGap * 0.85f;
            if (inHoleX) {
                sPath.reset();
                sPath.moveTo(x, -iry);
                sPath.quadTo(x + bow, cutY - gapY - (cutY + iry) * 0.05f, x + bow * 0.4f, cutY - gapY);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(x, iry);
                sPath.quadTo(x + bow, cutY + gapY + (iry - cutY) * 0.1f, x + bow * 0.4f, cutY + gapY);
                c.drawPath(sPath, p);
                continue;
            }
            sPath.reset();
            sPath.moveTo(x, -iry);
            sPath.quadTo(x + bow, 0f, x, iry);
            c.drawPath(sPath, p);
        }

        /* ⑤ 가로줄 — 구멍 안쪽이 끊겨 있고, 끊어진 줄 양 끝은 풀린 섬유로 남습니다(겹에서 다시) */
        for (int j = 1; j < nh; j++) {
            float y = -iry + (2f * iry) * j / nh;
            float droop = sag * (1f + 0.45f * (float) Math.cos(j * 0.95f));
            boolean inHoleY = broken && Math.abs(y - cutY) < gapY;
            if (broken && Math.abs(j - cutJ) == 1) droop *= 0.6f;
            if (inHoleY) {
                sPath.reset();
                sPath.moveTo(-irx, y);
                sPath.quadTo((cutX - cutGap) * 0.5f, y + droop, cutX - cutGap, y - droop * 0.18f);
                c.drawPath(sPath, p);
                sPath.reset();
                sPath.moveTo(irx, y);
                sPath.quadTo((cutX + cutGap) * 0.5f, y + droop, cutX + cutGap, y - droop * 0.14f);
                c.drawPath(sPath, p);
                continue;
            }
            sPath.reset();
            sPath.moveTo(-irx, y);
            sPath.quadTo(0f, y + droop, irx, y);
            c.drawPath(sPath, p);
        }

        /* ⑥ 스타라이트처럼 밝은 거트의 반짝임 — 마모되면 사라집니다 */
        if (!broken && wear < 0.75f
                && ("starlight".equals(k.string) || "white".equals(k.string))) {
            p.setStrokeWidth(0.55f);
            p.setColor(withAlpha(0xFFFFFFFF, (int) (90f * (1f - wear))));
            for (int i = 2; i < nv; i += 3) {
                float x = -irx + (2f * irx) * i / nv;
                c.drawLine(x, -iry, x, iry, p);
            }
        }

        /* ⑦ 마모 잔털 — 수명이 다할수록 테두리 안쪽에 풀린 섬유가 보입니다 */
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

        c.restore();
    }

    /* 끊어진 가로줄 한 줄 — 프레임 쪽에 남은 양 끝, 말린 끝, 아래로 늘어진 한 가닥, 풀린 섬유
     *
     *  실기기 헤드 지름이 200px 안팎이라 잔가닥만으로는 '끊어졌다'가 안 보입니다. 그래서
     *   ① 끊긴 구간을 헤드 폭의 38%까지 비우고
     *   ② 양 끝을 위로 살짝 말아 올리고
     *   ③ 한쪽 끝에서 다른 줄을 가로질러 헤드 아래까지 늘어진 가닥을 그립니다.
     */
    private void drawCutString(Canvas c, float t, float irx, float iry, float y,
                               float cutX, float gap, float droop, int col, int alpha) {
        p.setStyle(Paint.Style.STROKE);
        p.setColor(withAlpha(col, alpha));
        p.setStrokeWidth(1.6f);

        float lx = cutX - gap;
        float rx = cutX + gap;
        float ly = y - droop * 0.2f;
        float ry = y - droop * 0.15f;

        /* ㉠ 왼쪽 조각 — 처지다가 끝에서 살짝 들립니다 */
        sPath.reset();
        sPath.moveTo(-irx, y);
        sPath.cubicTo(-irx * 0.55f, y + droop * 1.15f, lx - gap * 0.8f, y + droop * 0.95f, lx, ly);
        c.drawPath(sPath, p);

        /* ㉡ 오른쪽 조각 */
        sPath.reset();
        sPath.moveTo(irx, y);
        sPath.cubicTo(irx * 0.5f, y + droop * 1.15f, rx + gap * 0.8f, y + droop * 0.9f, rx, ry);
        c.drawPath(sPath, p);

        /* ㉢ 끝이 말려 올라간 모양 */
        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.quadTo(lx - 3.2f, ly - droop * 0.5f, lx + 1.6f, ly - droop * 0.95f);
        c.drawPath(sPath, p);
        sPath.reset();
        sPath.moveTo(rx, ry);
        sPath.quadTo(rx + 3.0f, ry - droop * 0.45f, rx - 1.4f, ry - droop * 0.85f);
        c.drawPath(sPath, p);

        /* ㉣ 늘어진 한 가닥 — 다른 줄을 가로질러 아래로 흔들립니다 */
        float sway = (float) Math.sin(t * 1.25f) * 2.0f;
        float len = (iry - y) * 0.9f + iry * 0.35f;
        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.cubicTo(lx - 5.0f + sway, y + len * 0.4f,
                lx + 6.0f + sway * 1.2f, y + len * 0.8f,
                lx + 2.0f + sway * 1.5f, y + len);
        c.drawPath(sPath, p);

        /* ㉤ 끊긴 끝의 풀린 섬유 — 마른 거트 빛 */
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

    /* 끊어진 자리의 겹 — 스텐실 위에 한 번 더 그려 '끊어졌다'가 반드시 보이게
     *
     *  실제 끊어진 거트는 이렇게 보입니다.
     *   ① 구멍(끊긴 구간) — 그 자리만 줄이 없습니다.
     *   ② 구멍 양쪽에서 **곧게 튀어나온 끝**(스냅된 줄) — 마른 거트 빛깔로 밝게.
     *   ③ 그 끝에 풀린 섬유 다발.
     *   ④ 한 가닥이 아래로 길게 흘러내려 천천히 흔들립니다.
     */
    private void drawBreakOverlay(Canvas c, float t, RectF head) {
        float irx = k.rx - k.hoop * 0.78f;
        float iry = k.ry - k.hoop * 0.78f;
        if (!(irx > 4f) || !(iry > 4f)) return;
        c.save();
        path2.reset();
        path2.addOval(head, Path.Direction.CW);
        c.clipPath(path2);

        float cutY = -iry + (2f * iry) * cutJ / 17f;
        float gapY = iry * 0.155f;
        float sag = iry * 0.085f * (1f + 0.45f * (float) Math.cos(cutJ * 0.95f));
        int cream = 0xFFF7EFD9;

        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setColor(cream);
        p.setStrokeWidth(1.9f);
        p.setStrokeCap(Paint.Cap.ROUND);

        /* ① 구멍 좌우의 줄 끝 — 살짝 튀어나와 위로 꺾입니다 */
        float lx = cutX - cutGap;
        float rx = cutX + cutGap;
        float ly = cutY + sag * 0.1f;
        float ry = cutY + sag * 0.06f;

        sPath.reset();
        sPath.moveTo(lx, ly);
        sPath.quadTo(lx - cutGap * 0.30f, ly - gapY * 0.35f, lx - cutGap * 0.52f, ly - gapY * 0.62f);
        c.drawPath(sPath, p);

        sPath.reset();
        sPath.moveTo(rx, ry);
        sPath.quadTo(rx + cutGap * 0.28f, ry - gapY * 0.3f, rx + cutGap * 0.46f, ry - gapY * 0.55f);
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
                {rx + cutGap * 0.46f, ry - gapY * 0.55f, -0.6f},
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
            p.setColor(withAlpha(0xFFFF7A5E, (int) ((6f + n * 4f) * pulse)));
            c.drawCircle(cutX, cutY, irx * (0.17f + n * 0.11f), p);
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.BUTT);
        c.restore();
    }

    /* 라켓 + 왕관/날개를 넣은 전체 폭(반폭, mm) */
    public float halfWidth() {
        float hw = crown ? k.rx * 1.95f : k.rx + k.hoop * 1.4f;
        /* bm-v1.142.0 — 스피드 윙 스텐실은 헤드 양옆으로 뻗으므로 폭에 포함합니다
         *  (빼면 배율이 라켓 기준으로 잡혀 날개 끝이 화면 밖으로 잘립니다). */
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
        /* bm-v1.128.0 — 어떤 효과를 골랐든 라켓 뒤에 '숨 쉬는 오라'가 늘 있습니다.
         *  (효과가 없을 때도 은은한 스튜디오 광채) — "오라가 안 보인다" 제보 반영.
         *  효과 색 · 세기 모두 이펙트를 그대로 따라가서, 설정창과 바탕화면이 같은 빛을 냅니다. */
        float breath = 0.5f + 0.5f * (float) Math.sin(t * 1.55f);
        int halo = "none".equals(fx) ? 0xFF9FD8FF : fxColor();
        softGlow(c, k.rx * (2.55f + 0.22f * breath), withAlpha(halo, (int) (36 + 30 * breath)));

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
            softGlow(c, k.rx * 2.9f, withAlpha(fxColor(), 92));
            vortex(c, t, fxColor());
            return;
        }
        if ("wind".equals(fx)) {
            softGlow(c, k.rx * 2.7f, withAlpha(fxColor(), 80));
            vortex(c, t, fxColor());
            return;
        }
        if ("blaze".equals(fx) || "fire".equals(fx) || "ember".equals(fx)) {
            softGlow(c, k.rx * 3.0f, withAlpha(0xFFFF8A2F, 96));
            return;
        }
        if ("ice".equals(fx) || "snow".equals(fx)) {
            softGlow(c, k.rx * 3.0f, withAlpha(0xFFA9E8FF, 84));
            return;
        }
        if ("prism".equals(fx) || "speed".equals(fx)) {
            softGlow(c, k.rx * 2.8f, withAlpha(fxColor(), 76));
            return;
        }
        /* 그 밖의 효과 — 효과 색으로 은은하게 */
        softGlow(c, k.rx * 2.7f, withAlpha(fxColor(), (int) (62 + 16 * Math.sin(t * 2.1f))));
    }

    private void softGlow(Canvas c, float radius, int color) {
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(new RadialGradient(0f, 0f, radius,
                new int[]{color, withAlpha(color, 0)},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(0f, 0f, radius, glowP);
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

        /* 거트 — 헤드 안쪽만 (수명에 따라 늘어지고, 시간이 다 되면 끊어집니다) */
        drawStringBed(c, t, head);

        /* 스텐실 */
        drawStencil(c);

        /* 끊긴 줄의 '끊어진 모습'은 스텐실 **뒤에** 다시 — 스텐실 그림에 가려지지 않게
         *  (실제로도 끊긴 가닥은 줄 위에 얹혀 있습니다) */
        if (broken) drawBreakOverlay(c, t, head);

        /* T 조인트 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(darken(k.frameColor, 0.3f));
        r.set(-13f, k.ry - 7f, 13f, k.ry + 11f);
        c.drawRoundRect(r, 5f, 5f, p);
        p.setColor(withAlpha(lighten(k.frameColor, 0.5f), 110));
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
        p.setShader(new LinearGradient(-sw * 0.55f, 0f, sw * 0.55f, 0f,
                new int[]{darken(k.frameColor, 0.45f), lighten(k.frameColor, 0.5f),
                        darken(k.frameColor, 0.5f)},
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
        p.setShader(new LinearGradient(-gw * 0.5f, 0f, gw * 0.5f, 0f,
                new int[]{darken(k.frameColor, 0.55f), lighten(k.frameColor, 0.18f),
                        darken(k.frameColor, 0.6f)},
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
        p.setColor(darken(k.gripColor, 0.55f));
        r.set(-gw / 2f, gripBot - 4f, gw / 2f, gripBot + 3.5f);
        c.drawRoundRect(r, 4f, 4f, p);
        p.setColor(withAlpha(lighten(k.gripColor, 0.4f), 120));
        r.set(-gw / 2f + 1.5f, gripBot - 3.4f, gw / 2f - 1.5f, gripBot - 1.4f);
        c.drawRoundRect(r, 2f, 2f, p);

        /* 프레임 — 바깥 테두리 */
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(k.hoop * 1.12f);
        p.setShader(new LinearGradient(-k.rx, -k.ry, k.rx * 0.9f, k.ry * 1.05f,
                new int[]{lighten(k.frameColor, 0.62f), k.frameColor, darken(k.frameColor, 0.5f)},
                new float[]{0f, 0.42f, 1f}, Shader.TileMode.CLAMP));
        c.drawOval(head, p);
        p.setShader(null);

        frameFinish(c, t, head);

        /* 안쪽 그늘 + 바깥 하이라이트 */
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.7f);
        p.setColor(withAlpha(darken(k.frameColor, 0.62f), 150));
        r.set(-k.rx + k.hoop * 0.62f, -k.ry + k.hoop * 0.62f,
                k.rx - k.hoop * 0.62f, k.ry - k.hoop * 0.62f);
        c.drawOval(r, p);
        p.setStrokeWidth(1.3f);
        p.setColor(withAlpha(lighten(k.frameColor, 0.72f), 150));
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
        p.setShader(new LinearGradient(-w / 2f, 0f, w / 2f, 0f,
                new int[]{lighten(k.gripColor, 0.32f), k.gripColor, darken(k.gripColor, 0.45f)},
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
            p.setColor(withAlpha(darken(k.gripColor, 0.6f), 150));
            float step = 5.4f, row = 0;
            for (float y = top + 3f; y < bot - 2f; y += step, row++) {
                float off = (row % 2 == 0) ? 0f : step * 0.5f;
                for (float x = -w / 2f + 3f + off; x < w / 2f - 2.4f; x += step) {
                    c.drawCircle(x, y, 1.35f, p);
                }
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.4f), 70));
            for (float y = top + 1.5f; y < bot; y += 11f) {
                c.drawLine(-w / 2f, y + 2f, w / 2f, y - 2f, p);
            }
        } else if ("towel".equals(weave)) {
            /* 타월 — 보송한 가로 결 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            for (float y = top + 1f; y < bot; y += 2.4f) {
                p.setColor(withAlpha(darken(k.gripColor, 0.28f), 60));
                c.drawLine(-w / 2f, y, w / 2f, y, p);
            }
            p.setStrokeWidth(0.8f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.5f), 42));
            for (float x = -w / 2f + 2f; x < w / 2f; x += 4.2f) {
                c.drawLine(x, top, x, bot, p);
            }
        } else {
            /* 기본 랩핑 — 비스듬한 감김 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.15f);
            p.setColor(withAlpha(darken(k.gripColor, 0.5f), 130));
            for (float y = top - 20f; y < bot + 20f; y += 8f) {
                c.drawLine(-w / 2f, y, w / 2f, y - 4.2f, p);
            }
            p.setStrokeWidth(0.7f);
            p.setColor(withAlpha(lighten(k.gripColor, 0.45f), 54));
            for (float y = top - 16f; y < bot + 20f; y += 16f) {
                c.drawLine(-w / 2f, y, w / 2f, y - 4.2f, p);
            }
        }
        c.restore();

        /* 그립 각인(이니셜) — bm-v1.128.0 · 웹앱 ✍️ 각인을 바탕화면에도 그대로 새깁니다.
         *  그립 축을 따라 세로로, 어두운 그립엔 밝은 금색 · 밝은 그립엔 짙은 잉크(웹앱 inkOf 와 같음). */
        String ink = WallpaperConfig.initialOf(k.initial);
        if (ink.length() > 0) {
            int inkColor = lumOf(k.gripColor) < 0.32f ? 0xFFF8DC96 : 0xFF1B1F26;
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(Math.max(4f, Math.min(w * 0.62f, hh * 0.26f)));
            p.setColor(withAlpha(inkColor, 225));
            c.save();
            /* v2 — 원점(헤드 가운데)이 아니라 **그립 가운데**로 옮긴 뒤 세로로 새깁니다.
             *  (예전에는 원점에서 회전해 글자가 헤드 한가운데 찍혔습니다) */
            c.translate(0f, top + hh * 0.5f);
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
            /* 셀레스티얼 오팔 — 각도마다 무지갯빛이 흐르는 프리즘 코팅 */
            SweepGradient sg = new SweepGradient(0f, 0f, new int[]{
                    0x00FF8080, 0x66FFD9A8, 0x66A8FFC8, 0x668FD8FF,
                    0x669C8CFF, 0x66FF9ED8, 0x00FF8080}, null);
            matrix.setRotate(t * 24f);
            sg.setLocalMatrix(matrix);
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(k.hoop * 0.62f);
            p.setShader(sg);
            c.drawOval(head, p);
            p.setShader(null);
        }
        if ("metal".equals(finish) || "irid".equals(finish)) {
            /* 금속 하이라이트 — 왼쪽 위에서 떨어지는 빛 */
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(k.hoop * 0.42f);
            p.setColor(withAlpha(lighten(k.frameColor, 0.85f), 120));
            r.set(-k.rx, -k.ry, k.rx, k.ry);
            c.drawArc(r, 168f, 96f, false, p);
            p.setStrokeWidth(k.hoop * 0.3f);
            p.setColor(withAlpha(0xFFFFFFFF, 70));
            c.drawArc(r, 186f, 52f, false, p);
            /* 아래쪽 반사 */
            p.setStrokeWidth(k.hoop * 0.34f);
            p.setColor(withAlpha(lighten(k.frameColor, 0.35f), 56));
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
            /* bm-v1.142.0 — 스피드 윙: 헤드 양옆으로 뻗은 세 깃 날개.
             *  금빛 면(대표색) 위에 은빛 앞깃 선을 얹습니다 — 웹앱 3D 쇼룸과 같은 결.
             *  셰이더·비트맵 없이 Path 두 장만 쓰므로 저사양 기기에서도 가볍습니다. */
            /* 여기서만 헤드 실제 크기(k.rx·k.ry)를 씁니다 — 다른 스텐실처럼 46% 로 줄이면
             *  날개가 헤드 안에 작게 갇힙니다. */
            float wx = k.rx, wy = k.rx * 1.16f;   /* 앱 미니 라켓(wx 19 · wy 22)과 같은 비율 */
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
        } else if ("emerald_crest".equals(st) || "cobalt_crest".equals(st) || "crimson_crest".equals(st)) {
            /* bm-v1.178.0 — 에메랄드 크레스트: 짙은 에메랄드 방패 판 위에 화이트 테두리 + V자 날개 아크 두 겹.
             *  앱 미니 라켓·3D 텍스처와 같은 정규화 좌표(헤드 중심 0,0 · 반폭·반높이 1)를 씁니다.
             *  판은 에메랄드로 반투명하게 깔고(col), 흰 선은 고정 화이트로 얹습니다. */
            /* bm-v1.199.0 — 코발트 크레스트는 판 색만 코발트로 바뀌고 모양은 같습니다.
             *  밝은 선은 코발트 쪽이 아이스 실버(#E8F3FF), 에메랄드 쪽이 화이트민트(#E9FFF6)입니다. */
            /* bm-v1.208.0 — 크림슨 크레스트: 판은 크림슨(#9e1f24), 밝은 선은 핑크 실버(#FFE4E6)입니다. */
            int crestLight = "crimson_crest".equals(st) ? 0xFFFFE4E6
                    : ("cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6);
            float cx = k.rx * 0.95f, cy = k.ry * 0.95f;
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
            p.setStrokeWidth(Math.max(1f, k.rx * 0.028f));
            p.setColor(withAlpha(crestLight, 245));
            c.drawPath(path, p);
            /* V자 날개 아크 두 겹 — 위쪽이 길고 굵으며, 아래쪽은 짧게 받칩니다 */
            float[][] wings = {
                    {-0.36f, -0.24f, 0f, 0.02f, 0.36f, -0.24f, 1.7f},
                    {-0.26f, 0.12f, 0f, 0.32f, 0.26f, 0.12f, 1.2f}
            };
            p.setStrokeCap(Paint.Cap.ROUND);
            for (int i = 0; i < wings.length; i++) {
                float[] w = wings[i];
                p.setStrokeWidth(Math.max(1.2f, k.rx * 0.048f * (w[6] / 1.7f)));
                p.setColor(withAlpha(crestLight, 245));
                path.reset();
                path.moveTo(w[0] * cx, w[1] * cy);
                path.lineTo(w[2] * cx, w[3] * cy);
                path.lineTo(w[4] * cx, w[5] * cy);
                c.drawPath(path, p);
            }
            p.setStrokeCap(Paint.Cap.BUTT);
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
        } else if ("feather".equals(st)) {
            /* bm-v1.154.0 — 깃털 아크: 앱 미니 라켓·3D 텍스처와 같은 정규화 좌표 세 겹.
             *  화이트 아크(col) + 끝마다 라임 깃꼬리 — 셔틀 깃털의 곡선을 그대로 본떴습니다.
             *  굵기는 헤드 크기에 비례해 작은 미리보기에서도 뭉개지지 않게 합니다. */
            float fx = k.rx, fy = k.ry;
            float[][] A = {
                    {-0.78f, 0.16f, 0.00f, -1.02f, 0.78f, 0.16f, 2.2f},
                    {-0.62f, 0.50f, 0.00f, -0.48f, 0.62f, 0.50f, 1.6f},
                    {-0.44f, 0.76f, 0.00f, 0.00f, 0.44f, 0.76f, 1.3f}
            };
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            for (int i = 0; i < A.length; i++) {
                float[] a = A[i];
                float kk2 = a[6] / 2.2f;
                p.setStrokeWidth(fx * 0.126f * kk2);
                p.setColor(withAlpha(col, 232));
                path.reset();
                path.moveTo(a[0] * fx, a[1] * fy);
                path.quadTo(a[2] * fx, a[3] * fy, a[4] * fx, a[5] * fy);
                c.drawPath(path, p);
                p.setStrokeWidth(fx * 0.10f * kk2);
                p.setColor(withAlpha(0xFFC6F24E, 230));
                for (int e = 0; e < 2; e++) {
                    float px = e == 0 ? a[0] : a[4], py = e == 0 ? a[1] : a[5];
                    float dx = px - a[2], dy = py - a[3];
                    float len = (float) Math.sqrt(dx * dx + dy * dy);
                    if (!(len > 0f)) continue;
                    c.drawLine(px * fx, py * fy,
                            (px + dx / len * 0.16f) * fx, (py + dy / len * 0.16f) * fy, p);
                }
            }
            p.setStrokeCap(Paint.Cap.BUTT);
            p.setStyle(Paint.Style.FILL);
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
        glowP.setShader(new RadialGradient(0f, 0f, 16f,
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
            glowP.setShader(new RadialGradient(0f, 0f, 14f,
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
        } else if ("bolt_tag".equals(id)) {
            /* bm-v1.145.0 — 번개 태그: 금빛 메탈 태그(둥근 사각) 위에 라임 번개.
             *  · 고리 → 태그 → 번개 순서. 미니 라켓(js/racketcustom.js)과 같은 비율입니다. */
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
            /* bm-v1.174.0 — 에메랄드 윙: 에메랄드 메탈 태그 위에 화이트 깃털 세 장씩.
             *  · 고리 → 태그(세로로 긴 카드) → 흰 깃 여섯 장. 미니 라켓(js/racketcustom.js)과 같은 비율입니다. */
            /* bm-v1.201.0 — 코발트 윙은 같은 모양에 태그 코발트(#1e4fa3) · 깃 아이스 실버(#e8f3ff)입니다.
             *  단색 설정창이 보내는 charmColor 는 태그 대표색이므로, 깃은 여기서 파츠별로 정합니다. */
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
            /* 깃 여섯 장 — 왼쪽 세 장 · 오른쪽 세 장(끝이 바깥·위아래로 벌어짐) */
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
            SweepGradient sg = new SweepGradient(0f, 0f, new int[]{
                    0xFFFF8080, 0xFFFFE07A, 0xFF7AFFA8, 0xFF7AD8FF,
                    0xFFB47AFF, 0xFFFF80C8, 0xFFFF8080}, null);
            matrix.setRotate(t * 36f);
            sg.setLocalMatrix(matrix);
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(3f);
            p.setShader(sg);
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
        glowP.setShader(new RadialGradient(0f, 0f, k.ry * 2.1f,
                new int[]{withAlpha(aura, 96), withAlpha(aura, 40), 0x00FFFFFF},
                new float[]{0f, 0.52f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(0f, 0f, k.ry * 2.1f, glowP);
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
            p.setShader(new LinearGradient(0f, beamTop, 0f, -k.ry * 1.25f,
                    new int[]{0x00E8EEFF, withAlpha(aura, b == 0 ? 34 : 40), withAlpha(aura, 4)},
                    new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(path, p);
            p.setShader(null);
        }

        /* ③ 마법진 — 두 겹 고리 + 회전하는 눈금 + 기울어진 궤도 */
        p.reset();
        p.setAntiAlias(true);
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

        /* 눈금 — 두 고리 사이의 짧은 선이 천천히 돕니다 */
        p.setStrokeWidth(1.6f);
        p.setColor(withAlpha(0xFFFFFFFF, 150));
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
            p.setColor(withAlpha(0xFFFFFFFF, 205));
            c.drawPath(path, p);
            p.setStyle(Paint.Style.STROKE);
        }

        /* 기울어진 궤도 링 — 행성 궤도처럼 */
        c.save();
        c.rotate(-16f);
        p.setStrokeWidth(2.2f);
        p.setColor(withAlpha(mix(col, 0xFFB08CFF, 0.4f), 105));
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
        glowP.setShader(new RadialGradient(k.rx * 0.55f, 0f, k.rx * 0.95f,
                new int[]{withAlpha(0xFFEAF2FF, 90), 0x00EAF2FF},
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
            p.setShader(new LinearGradient(0f, 0f, len, 0f,
                    new int[]{withAlpha(0xFFFFFFFF, 240), withAlpha(feather, 205),
                            withAlpha(fxColor(), 60)},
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
        glowP.setShader(new RadialGradient(0f, -hh * 0.55f, cw * 1.55f,
                new int[]{0x77FFE9A8, 0x22FFD76A, 0x00FFD76A},
                new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(0f, -hh * 0.55f, cw * 1.55f, glowP);
        glowP.setShader(null);

        /* ① 띠 — 낮고 반듯한 금띠 */
        float bandH = hh * 0.23f;
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        p.setShader(new LinearGradient(0f, -bandH, 0f, 0f,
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
            p.setShader(new LinearGradient(0f, -bandH - ph[i], 0f, -bandH,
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

    /* bm-v1.167.0 — 각오 배경(세로 사자성어·낙관·매일 할 운동) 제거:
     *   세로 글귀를 그리던 함수를 걷어냈습니다. 바탕화면은 3D 라켓과 코트만 그립니다. */

    public void drawScene(Canvas c, float t) {
        drawBehind(c, t);
        drawRacket(c, t);
        drawFront(c, t);
    }
}
