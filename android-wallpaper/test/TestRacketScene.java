/*
 * TestRacketScene — v2.1 장면·109품목 렌더 검증 (안드로이드 없이 javac/java · PC)
 *
 *   javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
 *         StringLife.java RacketScene.java WpLog.java test/shim/android/graphics/*.java \
 *         test/TestRacketScene.java
 *   java -Djava.awt.headless=true -cp out TestRacketScene
 *
 *  확인하는 것 — v2.1(3D-Parity)이 실기기에서 검게 되지 않을 근거를 숫자로.
 *   ① 여러 화면 크기(360×780 · 540×960 · 1080×2400)에서 배경·라켓이 실제로 픽셀을 남긴다
 *   ② 새 거트 → 마모 → 끊김 순서로 그림이 실제로 달라진다(끊긴 자리가 보인다)
 *   ③ 프레임·거트 색을 바꾸면 그림이 달라진다(캐시가 설정을 따라 다시 구워진다)
 *   ④ 109품목(바디 4 + 파츠 105) 전부가 예외 없이 그려지고 빈 화면이 아니다
 *   ⑤ 애니메이션(프레임 진행·터치 스매시/돌리기)이 반복돼도 예외 없이 픽셀을 유지한다
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperArt;
import com.shuttlix.wallpaper.WallpaperConfig;
import com.shuttlix.wallpaper.WallpaperMotion;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.awt.image.BufferedImage;

public class TestRacketScene {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }

    static final long NOW = 1765760400000L;
    static final String BASE = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\","
            + "\"grip\":\"black\",\"stencil\":\"none\",\"charm\":\"none\",\"effect\":\"none\"}";

    public static void main(String[] args) throws Exception {
        System.out.println("[RacketScene] v2.1 3D-Parity 장면 · 109품목 렌더 검증");

        /* ---------- ① 화면 크기별로 실제 픽셀이 그려진다 ---------- */
        int[][] sizes = {{360, 780}, {540, 960}, {1080, 2400}};
        for (int[] sz : sizes) {
            BufferedImage img = render(BASE, freshLife(), NOW, sz[0], sz[1], 1.0f);
            long lit = bright(img);
            check(lit > (long) sz[0] * sz[1] / 40, sz[0] + "x" + sz[1] + " 배경까지 밝은 픽셀이 충분 (" + lit + ")");
            /* 라켓이 있는 가운데 영역에는 윤곽 디테일(거트·프레임·여백)이 많다 */
            int varied = detail(img, sz[0] / 3, sz[1] / 8, sz[0] * 2 / 3, sz[1] * 4 / 5);
            check(varied > 500, sz[0] + "x" + sz[1] + " 라켓 영역 디테일 (" + varied + ")");
            /* 맨 위 모서리는 어둡다(스튜디오 비네트) */
            check(luma(img.getRGB(2, 2)) < 60, sz[0] + "x" + sz[1] + " 모서리는 어두운 스튜디오 배경");
        }

        /* ---------- ② 새 거트 → 마모 → 끊김 ---------- */
        BufferedImage a = render(BASE, freshLife(), NOW, 360, 780, 1.0f);
        StringLife wornL = new StringLife(NOW - (long) (30L * StringLife.DAY * 0.85), 30L * StringLife.DAY);
        BufferedImage b = render(BASE, wornL, NOW, 360, 780, 1.0f);
        StringLife brokenL = new StringLife(NOW - 30L * StringLife.DAY - 60000L, 30L * StringLife.DAY);
        BufferedImage c = render(BASE, brokenL, NOW, 360, 780, 1.0f);
        check(diff(a, b) > 200, "마모되면 거트 색·처짐이 달라진다 (다른 픽셀 " + diff(a, b) + ")");
        check(diff(a, c) > 400, "끊기면 그림이 크게 달라진다 (다른 픽셀 " + diff(a, c) + ")");
        check(diff(b, c) > 300, "마모 상태와 끊긴 상태가 구분된다 (" + diff(b, c) + ")");

        /* ---------- ③ 설정을 바꾸면 캐시가 다시 구워진다 ---------- */
        BufferedImage red = render(BASE.replace("\"matte\"", "\"red\""), freshLife(), NOW, 360, 780, 1.0f);
        BufferedImage blue = render(BASE.replace("\"matte\"", "\"navy\""), freshLife(), NOW, 360, 780, 1.0f);
        check(diff(a, red) > 300, "프레임 색을 바꾸면 달라진다 (" + diff(a, red) + ")");
        check(diff(red, blue) > 300, "빨강 ↔ 네이비 프레임이 구분된다 (" + diff(red, blue) + ")");
        BufferedImage white = render(BASE.replace("\"lime\"", "\"pink\""), freshLife(), NOW, 360, 780, 1.0f);
        check(diff(a, white) > 150, "거트 색을 바꾸면 달라진다 (" + diff(a, white) + ")");

        /* ---------- ④ 109품목 전부 ---------- */
        String[] slots = {"body", "frame", "string", "grip", "stencil", "charm", "effect"};
        int total = 0;
        for (int s = 0; s < slots.length; s++) {
            String slot = slots[s];
            String[][] list = WallpaperConfig.presetsOf(slot);
            for (int i = 0; i < list.length; i++) {
                String id = list[i][0];
                String json = jsonWith(slot, id);
                Bitmap bmp = Bitmap.createBitmap(200, 360, Bitmap.Config.ARGB_8888);
                Canvas cv = new Canvas(bmp);
                WallpaperConfig cfg = WallpaperConfig.parse(json);
                RacketScene sc = new RacketScene(cfg);
                sc.setDensity(2f);
                for (int f = 0; f < 6; f++) sc.advance(1f / 30f);
                try {
                    sc.draw(cv, 200, 360, 0.5f, freshLife(), NOW, 1f / 30f);
                } catch (Throwable t) {
                    check(false, "품목 그리기 예외 " + slot + ":" + id + " → " + t);
                    continue;
                }
                check(detail(bmp.image(), 40, 30, 160, 330) > 120, "품목 " + slot + ":" + id + " 이(가) 실제로 그려진다 (" + detail(bmp.image(), 40, 30, 160, 330) + ")");
                total++;
            }
        }
        /* 모션 5종 — 바탕화면은 라켓 동작으로 그립니다(파츠 105 안에 모션 5 포함) */
        String[] motions = {"twist", "showcase", "flip", "prismspin", "flare"};
        for (int i = 0; i < motions.length; i++) {
            String m = motions[i];
            String json = BASE.substring(0, BASE.length() - 1) + ",\"motion\":\"" + m + "\"}";
            WallpaperConfig cfg = WallpaperConfig.parse(json);
            check(m.equals(cfg.motion), "모션 " + m + " 반영");
            RacketScene sc = new RacketScene(cfg);
            sc.setDensity(2f);
            sc.motion().setViewport(200, 360, 2f);
            sc.motion().start(WallpaperMotion.ACT_SPIN, cfg, 100f, 140f);
            Bitmap bmp = Bitmap.createBitmap(200, 360, Bitmap.Config.ARGB_8888);
            Canvas cv = new Canvas(bmp);
            int maxDeg = 0;
            for (int f = 0; f < 45; f++) {
                sc.advance(1f / 30f);
                sc.motion().update(1f / 30f, cfg, 0f, 100f, 180f, 0.5f);
                maxDeg = Math.max(maxDeg, (int) Math.abs(sc.motion().spinAngle()));
                sc.draw(cv, 200, 360, 0.5f, freshLife(), NOW, 1f / 30f);
            }
            int need = "twist".equals(m) ? 3 : 90;   /* twist 는 손목 8자 스핀이라 회전각이 작습니다 */
            check(maxDeg > need, "모션 " + m + " 돌리기가 실제로 돈다 (" + maxDeg + "°)");
            total++;
        }
        System.out.println("  · 그린 품목 수: " + total + " (바디 4 + 파츠 100 + 모션 5 = 109 이어야 함)");
        check(total == 109, "109품목 전부 그려짐 (" + total + ")");

        /* ---------- 109품목 JSON 이 실제로 그 파츠로 들어갔나(안전장치) ---------- */
        check("crimson_carbon".equals(WallpaperConfig.parse(jsonWith("frame", "crimson_carbon")).frame),
                "크림슨 카본 프레임 반영");
        check("cobalt_wing".equals(WallpaperConfig.parse(jsonWith("charm", "cobalt_wing")).charm),
                "코발트 윙 참 반영");
        check("crimson_wing".equals(WallpaperConfig.parse(jsonWith("charm", "crimson_wing")).charm),
                "크림슨 윙 참 반영");
        check("emerald_wing".equals(WallpaperConfig.parse(jsonWith("charm", "emerald_wing")).charm),
                "에메랄드 윙(emerald_wing) 참 반영");
        check(WallpaperConfig.parse(jsonWith("charm", "emerald_wing")).charmColor == 0xFF1E7F5C,
                "에메랄드 윙 대표색 #1e7f5c");
        check("crimson_towel".equals(WallpaperConfig.parse(jsonWith("grip", "crimson_towel")).grip),
                "크림슨 타월 그립 반영");
        check(WallpaperConfig.parse(jsonWith("grip", "crimson_towel")).gripColor == 0xFF8E1E23,
                "크림슨 타월 대표색 #8e1e23");
        check("emerald_towel".equals(WallpaperConfig.parse(jsonWith("grip", "emerald_towel")).grip),
                "에메랄드 타월 그립 반영");
        check(WallpaperConfig.parse(jsonWith("grip", "emerald_towel")).gripColor == 0xFF17684A,
                "에메랄드 타월 대표색 #17684a");
        check("violet_crest".equals(WallpaperConfig.parse(jsonWith("stencil", "violet_crest")).stencil),
                "바이올렛 크레스트 스텐실 반영");
        check(WallpaperConfig.parse(jsonWith("stencil", "violet_crest")).stencilColor == 0xFF4A3AA8,
                "바이올렛 크레스트 대표색 #4a3aa8");

        /* ---------- ⑤ 반복 애니메이션·터치 동작이 예외 없이 유지된다 ---------- */
        WallpaperConfig cfg = WallpaperConfig.parse(
                "{\"body\":\"smash\",\"frame\":\"celestia\",\"string\":\"starlight\",\"grip\":\"royalaurora\","
                        + "\"stencil\":\"starcrown\",\"charm\":\"comet\",\"effect\":\"celestial\",\"initial\":\"SW\"}");
        RacketScene sc = new RacketScene(cfg);
        sc.setDensity(2.5f);
        Bitmap bmp = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        StringLife life = freshLife();
        int minLit = Integer.MAX_VALUE;
        for (int f = 0; f < 90; f++) {
            if (f == 20) sc.motion().start(WallpaperMotion.ACT_SMASH, cfg, 180f, 320f);
            if (f == 60) sc.motion().start(WallpaperMotion.ACT_SPIN, cfg, 180f, 320f);
            sc.advance(1f / 30f);
            try {
                sc.draw(cv, 360, 780, 0.5f, life, NOW, 1f / 30f);
            } catch (Throwable t) {
                check(false, "반복 그리기 예외 f=" + f + " → " + t);
                break;
            }
            if (f == 0 || f == 30 || f == 70) {
                int lit = (int) bright(bmp.image());
                if (lit < minLit) minLit = lit;
            }
        }
        check(minLit > 8000, "애니메이션·스매시·돌리기 중에도 화면이 비지 않는다 (최소 밝은 픽셀 " + minLit + ")");

        /* ---------- ⑥ v2.2 셔틀콕 스매시 연출 — 날아옴 → 스윗스팟 임팩트 → 반대 대각선 이탈 ---------- */
        WallpaperConfig sCfg = WallpaperConfig.parse(BASE);
        WallpaperMotion sm = new WallpaperMotion();
        sm.setViewport(1080, 2400, 2.75f);
        check(sm.shuttlesAlive() == 0 && !sm.incomingAlive(),
                "평상시(스매시 전)에는 셔틀콕이 완전히 숨겨져 있다");
        sm.start(WallpaperMotion.ACT_SMASH, sCfg, 540f, 960f);
        float pShift = (WallpaperArt.topPad(sCfg) - WallpaperArt.bottomPad(sCfg)) / 2f;
        sm.update(1f / 60f, sCfg, pShift, 540f, 1200f, 1.8f);
        check(sm.incomingAlive(), "스매시 탭 → 셔틀콕이 날아오기 시작한다");
        float d0 = dist(sm.incomingX(), sm.incomingY(), sm.headX(), sm.headY());
        for (int i = 0; i < 5; i++) sm.update(1f / 60f, sCfg, pShift, 540f, 1200f, 1.8f);
        float d1 = dist(sm.incomingX(), sm.incomingY(), sm.headX(), sm.headY());
        check(d1 < d0, "날아오는 셔틀콕이 스윗스팟(헤드 정타 지점)에 가까워진다 ("
                + Math.round(d0) + " → " + Math.round(d1) + " px)");
        check(sm.impacts() == 0 && sm.shuttlesAlive() == 0,
                "임팩트 전에는 튕겨 나가는 셔틀콕이 없다");
        for (int i = 0; i < 8; i++) sm.update(1f / 60f, sCfg, pShift, 540f, 1200f, 1.8f);
        check(sm.impacts() == 1, "스매시 임팩트가 터진다");
        check(!sm.incomingAlive(), "임팩트 순간 들어오던 셔틀콕은 사라진다");
        check(sm.impactFlashAlive(), "타격 플래시가 살아 있다");
        check(sm.streaksAlive() >= 2, "스피드 스트릭이 2개 이상 (" + sm.streaksAlive() + ")");
        check(sm.shuttlesAlive() >= 1, "튕겨 나가는 셔틀콕이 생긴다");
        float sx0 = sm.shuttleX(0), sy0 = sm.shuttleY(0);
        for (int i = 0; i < 12; i++) sm.update(1f / 60f, sCfg, pShift, 540f, 1200f, 1.8f);
        float sx1 = sm.shuttleX(0), sy1 = sm.shuttleY(0);
        check(sx1 >= 0f && sy1 >= 0f && sx1 < sx0 && sy1 > sy0,
                "셔틀콕이 반대 대각선 아래·바깥으로 날아간다 ("
                        + Math.round(sx0) + "," + Math.round(sy0) + " → "
                        + Math.round(sx1) + "," + Math.round(sy1) + ")");
        /* 실제 장면에서 날아옴 → 임팩트 → 이탈을 그려도 예외가 없고 화면이 비지 않는다 */
        RacketScene shScene = new RacketScene(sCfg);
        shScene.setDensity(2f);
        for (int i = 0; i < 6; i++) shScene.advance(1f / 30f);
        Bitmap sb = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas scv = new Canvas(sb);
        shScene.motion().start(WallpaperMotion.ACT_SMASH, sCfg, 180f, 300f);
        boolean drewOk = true;
        for (int f = 0; f < 20; f++) {
            shScene.advance(1f / 30f);
            try {
                shScene.draw(scv, 360, 780, 0.5f, freshLife(), NOW, 1f / 30f);
            } catch (Throwable t) {
                drewOk = false;
                check(false, "셔틀콕 장면 예외 f=" + f + " → " + t);
                break;
            }
        }
        check(drewOk && shScene.motion().impacts() == 1,
                "셔틀콕 날아옴→임팩트→이탈 장면이 예외 없이 그려진다");
        check(bright(sb.image()) > 5000, "셔틀콕 연출 중에도 화면이 비지 않는다");
        /* 셔틀콕 수명이 끝나면 완전히 사라진다 */
        for (int i = 0; i < 60; i++) shScene.motion().update(1f / 30f, sCfg, 0f, 180f, 390f, 0.9f);
        check(shScene.motion().shuttlesAlive() == 0 && !shScene.motion().impactFlashAlive()
                        && shScene.motion().streaksAlive() == 0 && !shScene.motion().incomingAlive(),
                "연출이 끝나면 셔틀콕·플래시·스트릭이 모두 사라진다");

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    static float dist(float ax, float ay, float bx, float by) {
        float dx = ax - bx, dy = ay - by;
        return (float) Math.sqrt(dx * dx + dy * dy);
    }

    static StringLife freshLife() {
        return new StringLife(NOW, 30L * StringLife.DAY);
    }

    static String jsonWith(String slot, String id) {
        String base = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\",\"grip\":\"black\","
                + "\"stencil\":\"none\",\"charm\":\"none\",\"effect\":\"none\"}";
        /* 간단히 해당 키만 바꿔 끼웁니다 */
        if ("body".equals(slot)) return base.replace("\"power77\"", "\"" + id + "\"");
        return base.replace("\"" + slot + "\":\"" + currentVal(slot) + "\"", "\"" + slot + "\":\"" + id + "\"");
    }

    static String currentVal(String slot) {
        if ("frame".equals(slot)) return "matte";
        if ("string".equals(slot)) return "lime";
        if ("grip".equals(slot)) return "black";
        if ("stencil".equals(slot)) return "none";
        if ("charm".equals(slot)) return "none";
        return "none";
    }

    static BufferedImage render(String json, StringLife life, long now, int w, int h, float density) {
        WallpaperConfig cfg = WallpaperConfig.parse(json);
        RacketScene scene = new RacketScene(cfg);
        scene.setDensity(density);
        for (int i = 0; i < 36; i++) scene.advance(1f / 30f);
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        scene.draw(c, w, h, 0.5f, life, now, 1f / 30f);
        scene.release();
        return bmp.image();
    }

    static int luma(int rgb) {
        int r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
        return (r * 3 + g * 6 + b) / 10;
    }

    static long bright(BufferedImage img) {
        long n = 0;
        for (int y = 0; y < img.getHeight(); y += 2) {
            for (int x = 0; x < img.getWidth(); x += 2) {
                if (luma(img.getRGB(x, y)) > 40) n++;
            }
        }
        return n;
    }

    /* 영역 안의 '윤곽 디테일' 픽셀 수 — 이웃보다 밝기가 확 달라지는 자리(라켓·거트·글자).
     *  빈 스튜디오 배경은 매끄러워서 거의 0 이고, 라켓이 그려지면 수천이 됩니다. */
    static int detail(BufferedImage img, int x0, int y0, int x1, int y1) {
        x0 = Math.max(4, x0); y0 = Math.max(4, y0);
        x1 = Math.min(img.getWidth() - 1, x1); y1 = Math.min(img.getHeight() - 1, y1);
        int n = 0;
        for (int y = y0; y < y1; y += 2) {
            for (int x = x0; x < x1; x += 2) {
                int l = luma(img.getRGB(x, y));
                if (Math.abs(l - luma(img.getRGB(x - 4, y))) > 10
                        || Math.abs(l - luma(img.getRGB(x, y - 4))) > 10) n++;
            }
        }
        return n;
    }

    /* 영역 안에서 8색 단위로 양자화한 색 가짓수 — 빈 화면이면 0~수십, 라켓이 있으면 수천 */
    static int variety(BufferedImage img, int x0, int y0, int x1, int y1) {
        java.util.HashSet<Integer> set = new java.util.HashSet<Integer>();
        x0 = Math.max(0, x0); y0 = Math.max(0, y0);
        x1 = Math.min(img.getWidth(), x1); y1 = Math.min(img.getHeight(), y1);
        for (int y = y0; y < y1; y += 2) {
            for (int x = x0; x < x1; x += 2) {
                int c = img.getRGB(x, y);
                int q = (((c >> 16) & 0xF0) << 4) | (((c >> 8) & 0xF0)) | ((c & 0xF0) >> 4);
                set.add(q);
            }
        }
        return set.size();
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
