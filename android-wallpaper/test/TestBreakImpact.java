/* TestBreakImpact — 거트 끊김 임팩트·끊긴 뒤 가시성 회귀 시험 (PC · 안드로이드 불필요)
 *
 *  통합 빌드 2026-12-23 추가. 확인하는 것:
 *   ① 정상 → 끊김 첫 프레임에 RacketScene 이 임팩트를 자동으로 터뜨린다
 *   ② 처음부터 끊겨 있던 장면은 임팩트 없이 끊긴 모습만 보여 준다
 *   ③ triggerStringBreak() 는 몇 번을 눌러도 다시 시작하고, cancelStringBreak() 는 즉시 멈춘다
 *   ④ 끊김 순간의 화면이 새 거트 · 안정된 끊김 화면보다 훨씬 밝고 다르다(플래시·링·스파크)
 *   ⑤ 진동(셰이크)은 0.02s 무렵 살아 있고 0.34s 뒤에는 정확히 0 이다
 *   ⑥ 임팩트는 BREAK_IMPACT_DUR 가 지나면 스스로 끝난다
 *   ⑦ 1080×2400(고해상도)에서도 임팩트·끊김 장면이 예외 없이 그려지고 화면이 비지 않는다
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperArt;
import com.shuttlix.wallpaper.WallpaperConfig;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.awt.image.BufferedImage;

public class TestBreakImpact {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }

    static final long NOW = 1765760400000L;
    static final String JSON = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\","
            + "\"grip\":\"black\",\"stencil\":\"none\",\"charm\":\"none\",\"effect\":\"none\"}";

    public static void main(String[] args) throws Exception {
        System.out.println("[BreakImpact] 거트 끊김 임팩트 · 끊긴 뒤 가시성 검증");

        WallpaperConfig cfg = WallpaperConfig.parse(JSON);
        StringLife fresh = new StringLife(NOW, 30L * StringLife.DAY);
        StringLife expired = new StringLife(NOW - 30L * StringLife.DAY - 60000L, 30L * StringLife.DAY);

        /* ---------- ① 정상 → 끊김 전환: 첫 프레임에 자동 임팩트 ---------- */
        RacketScene sc = new RacketScene(cfg);
        sc.setDensity(2f);
        Bitmap bmp = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        for (int i = 0; i < 8; i++) { sc.advance(1f / 30f); sc.draw(c, 360, 780, 0.5f, fresh, NOW, 1f / 30f); }
        check(!sc.isBroken(), "새 거트는 끊기지 않은 상태");
        check(!sc.breakImpactActive(), "새 거트에서는 임팩트 비활성");
        BufferedImage freshImg = copy(bmp.image());

        sc.draw(c, 360, 780, 0.5f, expired, NOW, 1f / 30f);
        check(sc.isBroken(), "수명이 지나면 끊긴 상태");
        check(sc.breakImpactActive(), "끊김으로 바뀐 첫 프레임에 임팩트가 자동으로 터진다");
        BufferedImage impact0 = copy(bmp.image());

        /* ---------- ② 처음부터 끊겨 있던 장면은 임팩트 없음 ---------- */
        RacketScene old = new RacketScene(cfg);
        old.setDensity(2f);
        Bitmap ob = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas oc = new Canvas(ob);
        old.draw(oc, 360, 780, 0.5f, expired, NOW, 1f / 30f);
        check(old.isBroken() && !old.breakImpactActive(),
                "이미 끊긴 라켓을 처음 열면 임팩트 없이 끊긴 모습만 보인다");
        BufferedImage settled = copy(ob.image());

        /* ---------- ③ 반복 트리거 · 취소 ---------- */
        for (int i = 0; i < 3; i++) {
            old.advance(0.2f);
            old.triggerStringBreak();
            check(old.breakImpactActive(), "triggerStringBreak() " + (i + 1) + "회차 활성");
        }
        old.cancelStringBreak();
        check(!old.breakImpactActive(), "cancelStringBreak() 는 즉시 멈춘다");

        /* ---------- ④ 임팩트 프레임이 더 밝고 뚜렷하게 다르다 ---------- */
        /* impact0 은 bt=0(첫 프레임) · 0.033s 진행분을 따로 그린다 */
        RacketScene im = new RacketScene(cfg);
        im.setDensity(2f);
        Bitmap ib = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas ic = new Canvas(ib);
        for (int i = 0; i < 8; i++) { im.advance(1f / 30f); im.draw(ic, 360, 780, 0.5f, fresh, NOW, 1f / 30f); }
        im.triggerStringBreak();
        im.advance(0.033f);
        im.draw(ic, 360, 780, 0.5f, expired, NOW, 1f / 30f);
        BufferedImage impact033 = copy(ib.image());
        check(energy(impact033) > energy(freshImg) * 1.02f,
                "임팩트 순간 빛 에너지가 새 거트보다 뚜렷이 높다 ("
                        + energy(impact033) + " vs " + energy(freshImg) + ")");
        check(energy(impact033) > energy(settled) * 1.04f,
                "임팩트 순간 빛 에너지가 안정된 끊김 화면보다 뚜렷이 높다 ("
                        + energy(impact033) + " vs " + energy(settled) + ")");
        check(diff(impact033, freshImg) > 300, "임팩트 순간은 새 거트와 크게 다르다 (" + diff(impact033, freshImg) + ")");
        check(diff(impact033, settled) > 200, "임팩트 순간은 안정된 끊김 화면과 크게 다르다 (" + diff(impact033, settled) + ")");

        /* ---------- ⑤ 진동 — 0.02s 살아 있고 0.34s 뒤 0 ---------- */
        RacketScene sh = new RacketScene(cfg);
        sh.setDensity(2f);
        for (int i = 0; i < 4; i++) { sh.advance(1f / 30f); sh.draw(ic, 360, 780, 0.5f, fresh, NOW, 1f / 30f); }
        sh.triggerStringBreak();
        sh.advance(0.02f);
        WallpaperArt a = sh.art();
        float maxShake = Math.max(Math.abs(a.breakShakeX()),
                Math.max(Math.abs(a.breakShakeY()), Math.abs(a.breakShakeRot())));
        check(maxShake > 0.5f, "끊김 진동이 0.02s 에 살아 있다 (최대 " + maxShake + ")");
        for (int i = 0; i < 16; i++) sh.advance(1f / 30f);   /* 합계 0.55s */
        check(a.breakShakeX() == 0f && a.breakShakeY() == 0f && a.breakShakeRot() == 0f,
                "진동은 0.34s 가 지나면 완전히 0");

        /* ---------- ⑥ 스스로 끝난다 ---------- */
        for (int i = 0; i < 24; i++) sh.advance(1f / 30f);   /* 합계 1.35s */
        check(!sh.breakImpactActive(), "임팩트는 시간이 지나면 스스로 끝난다");

        /* ---------- ⑦ 고해상도 1080×2400 ---------- */
        RacketScene hi = new RacketScene(cfg);
        hi.setDensity(2.75f);
        Bitmap hb = Bitmap.createBitmap(1080, 2400, Bitmap.Config.ARGB_8888);
        Canvas hc = new Canvas(hb);
        boolean ok = true;
        try {
            for (int i = 0; i < 4; i++) { hi.advance(1f / 30f); hi.draw(hc, 1080, 2400, 0.5f, fresh, NOW, 1f / 30f); }
            hi.draw(hc, 1080, 2400, 0.5f, expired, NOW, 1f / 30f);
            for (int i = 0; i < 34; i++) { hi.advance(1f / 30f); hi.draw(hc, 1080, 2400, 0.5f, expired, NOW, 1f / 30f); }
        } catch (Throwable t) {
            ok = false;
            check(false, "1080×2400 임팩트 그리기 예외 → " + t);
        }
        check(ok && bright(hb.image()) > 5000, "1080×2400 에서도 임팩트·끊김 장면이 예외 없이 그려진다 (밝은 픽셀 " + bright(hb.image()) + ")");

        /* ---------- ⑧ 끊긴 뒤 가시성: 구멍이 넓어 새 거트와 확실히 구분 ---------- */
        RacketScene br = new RacketScene(cfg);
        br.setDensity(2f);
        Bitmap bb = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas bc = new Canvas(bb);
        for (int i = 0; i < 8; i++) { br.advance(1f / 30f); br.draw(bc, 360, 780, 0.5f, fresh, NOW, 1f / 30f); }
        br.draw(bc, 360, 780, 0.5f, expired, NOW, 1f / 30f);
        for (int i = 0; i < 40; i++) { br.advance(1f / 30f); br.draw(bc, 360, 780, 0.5f, expired, NOW, 1f / 30f); }
        check(diff(freshImg, bb.image()) > 500,
                "끊긴 뒤(임팩트 후) 화면이 새 거트와 확실히 다르다 (" + diff(freshImg, bb.image()) + ")");

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    static BufferedImage copy(BufferedImage src) {
        BufferedImage out = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_ARGB);
        java.awt.Graphics2D g = out.createGraphics();
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return out;
    }

    static int luma(int rgb) {
        int r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
        return (r * 3 + g * 6 + b) / 10;
    }

    static long bright(BufferedImage img) {
        long n = 0;
        for (int y = 0; y < img.getHeight(); y += 2) {
            for (int x = 0; x < img.getWidth(); x += 2) {
                if (luma(img.getRGB(x, y)) > 90) n++;
            }
        }
        return n;
    }

    static long brightHigh(BufferedImage img) {
        long n = 0;
        for (int y = 0; y < img.getHeight(); y += 2) {
            for (int x = 0; x < img.getWidth(); x += 2) {
                if (luma(img.getRGB(x, y)) > 190) n++;
            }
        }
        return n;
    }

    /* 화면 전체 빛 에너지 합 — 플래시가 터진 프레임은 전체적으로 밝아집니다 */
    static long energy(BufferedImage img) {
        long s = 0;
        for (int y = 0; y < img.getHeight(); y += 2) {
            for (int x = 0; x < img.getWidth(); x += 2) {
                s += luma(img.getRGB(x, y));
            }
        }
        return s;
    }

    static int diff(BufferedImage a, BufferedImage b) {
        int n = 0;
        for (int y = 0; y < a.getHeight(); y += 2) {
            for (int x = 0; x < a.getWidth(); x += 2) {
                int ca = a.getRGB(x, y), cb = b.getRGB(x, y);
                int dr = Math.abs(((ca >> 16) & 255) - ((cb >> 16) & 255));
                int dg = Math.abs(((ca >> 8) & 255) - ((cb >> 8) & 255));
                int db = Math.abs((ca & 255) - (cb & 255));
                if (dr + dg + db > 36) n++;
            }
        }
        return n;
    }
}
