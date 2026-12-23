/*
 * TestSwipeLag — vc216 '스와이프 잔렉' 회귀 시험 (안드로이드 불필요 · PC shim)
 *
 *   javac -encoding UTF-8 -d out app/src/main/java/com/shuttlix/wallpaper/{WallpaperConfig,WallpaperArt,WallpaperMotion,StringLife,RacketScene,WpLog}.java \
 *         test/shim/android/graphics/*.java test/TestSwipeLag.java
 *   java -Djava.awt.headless=true -cp out TestSwipeLag
 *
 *  확인하는 것
 *   ① 첫 프레임에서 배경 비트맵이 딱 1회 구워진다
 *   ② xOffset 을 0→1 로 수십 번 연속 바꾸며(스와이프) 그려도 배경 재베이크는 0회 (총 1회 그대로)
 *   ③ 스와이프 중에도 라켓은 xOffset 에 따라 실제로 옮겨 간다 (패럴랙스 살아 있음)
 *   ④ 화면 크기가 바뀌면 배경을 다시 굽는다 (1회 추가)
 *   ⑤ 설정(프레임 색)이 바뀌면 배경을 다시 굽는다 (1회 추가)
 *   ⑥ 1080x2400 스와이프 프레임 평균 시간이 vc215 의 베이크 비용 없이 가볍다
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.awt.image.BufferedImage;

public class TestSwipeLag {

    static int pass = 0, fail = 0;

    static void check(String what, boolean ok, String detail) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("FAIL · " + what + "  (" + detail + ")");
        }
    }

    static final long NOW = 1765760400000L;
    static final String JSON = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\","
            + "\"grip\":\"black\",\"stencil\":\"none\",\"charm\":\"none\",\"effect\":\"none\"}";

    static int diff(BufferedImage a, BufferedImage b) {
        int n = 0;
        for (int y = 0; y < a.getHeight(); y += 2) {
            for (int x = 0; x < a.getWidth(); x += 2) {
                int ca = a.getRGB(x, y), cb = b.getRGB(x, y);
                if (ca != cb) n++;
            }
        }
        return n;
    }

    public static void main(String[] args) {
        System.out.println("[SwipeLag] vc216 스와이프 시 배경 재베이크 0회 · 패럴랙스 유지");

        WallpaperConfig cfg = WallpaperConfig.parse(JSON);
        StringLife fresh = new StringLife(NOW, 30L * StringLife.DAY);

        int W = 1080, H = 2400;
        RacketScene sc = new RacketScene(cfg);
        sc.setDensity(2.75f);
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);

        /* ① 첫 프레임 → 1회 */
        sc.advance(1f / 30f);
        sc.draw(c, W, H, 0.5f, fresh, NOW, 1f / 30f);
        check("첫 프레임에서 배경 1회 베이크", sc.bgBakeCount() == 1, "bakes=" + sc.bgBakeCount());

        /* ② xOffset 연속 변경 — 스와이프 120프레임 */
        int before = sc.bgBakeCount();
        for (int i = 0; i < 120; i++) {
            float x = 0.5f + 0.5f * (float) Math.sin(i * 0.35);     /* 0 ~ 1 왕복 */
            sc.advance(1f / 30f);
            sc.draw(c, W, H, x, fresh, NOW, 1f / 30f);
        }
        check("스와이프 120프레임 동안 재베이크 0회", sc.bgBakeCount() == before,
                "before=" + before + " after=" + sc.bgBakeCount());
        check("스와이프 후에도 총 베이크 1회", sc.bgBakeCount() == 1, "bakes=" + sc.bgBakeCount());

        /* ③ 패럴랙스 — xOffset 0.0 / 0.5 / 1.0 에서 라켓 위치가 실제로 다르다 */
        RacketScene a = new RacketScene(cfg);
        a.setDensity(2.75f);
        Bitmap ba = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas ca = new Canvas(ba);
        a.advance(1f / 30f);
        a.draw(ca, W, H, 0.0f, fresh, NOW, 1f / 30f);

        RacketScene b = new RacketScene(cfg);
        b.setDensity(2.75f);
        Bitmap bb = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cb = new Canvas(bb);
        b.advance(1f / 30f);
        b.draw(cb, W, H, 1.0f, fresh, NOW, 1f / 30f);

        check("xOffset 0.0 과 1.0 에서 그림이 다르다(라켓 패럴랙스)", diff(ba.image(), bb.image()) > 500,
                "differing=" + diff(ba.image(), bb.image()));
        check("두 장면 모두 베이크는 각각 1회", a.bgBakeCount() == 1 && b.bgBakeCount() == 1,
                a.bgBakeCount() + " / " + b.bgBakeCount());

        /* ④ 화면 크기 변경 → 1회 추가 */
        int b0 = sc.bgBakeCount();
        Bitmap b2 = Bitmap.createBitmap(720, 1600, Bitmap.Config.ARGB_8888);
        Canvas c2 = new Canvas(b2);
        sc.advance(1f / 30f);
        sc.draw(c2, 720, 1600, 0.5f, fresh, NOW, 1f / 30f);
        check("화면 크기가 바뀌면 배경을 1회 다시 굽는다", sc.bgBakeCount() == b0 + 1,
                "before=" + b0 + " after=" + sc.bgBakeCount());
        int b1 = sc.bgBakeCount();
        for (int i = 0; i < 30; i++) {
            sc.advance(1f / 30f);
            sc.draw(c2, 720, 1600, 0.2f + 0.02f * i, fresh, NOW, 1f / 30f);
        }
        check("같은 크기에서 스와이프해도 추가 베이크 없음", sc.bgBakeCount() == b1,
                "before=" + b1 + " after=" + sc.bgBakeCount());

        /* ⑤ 설정 변경 → 1회 추가 */
        int b2c = sc.bgBakeCount();
        WallpaperConfig red = WallpaperConfig.parse(JSON.replace("\"matte\"", "\"red\""));
        sc.setConfig(red);
        sc.advance(1f / 30f);
        sc.draw(c2, 720, 1600, 0.5f, fresh, NOW, 1f / 30f);
        check("설정(프레임 색)이 바뀌면 배경을 1회 다시 굽는다", sc.bgBakeCount() == b2c + 1,
                "before=" + b2c + " after=" + sc.bgBakeCount());
        int b3 = sc.bgBakeCount();
        for (int i = 0; i < 30; i++) {
            sc.advance(1f / 30f);
            sc.draw(c2, 720, 1600, 0.8f - 0.02f * i, fresh, NOW, 1f / 30f);
        }
        check("설정 변경 후 스와이프에도 추가 베이크 없음", sc.bgBakeCount() == b3,
                "before=" + b3 + " after=" + sc.bgBakeCount());

        /* ⑥ 1080x2400 스와이프 프레임 평균 시간 (참고 수치) */
        RacketScene sw = new RacketScene(cfg);
        sw.setDensity(2.75f);
        Bitmap sb = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas scv = new Canvas(sb);
        for (int i = 0; i < 8; i++) {
            sw.advance(1f / 30f);
            sw.draw(scv, W, H, 0.5f, fresh, NOW, 1f / 30f);
        }
        int N = 40;
        long t0 = System.nanoTime();
        for (int i = 0; i < N; i++) {
            float x = 0.5f + 0.5f * (float) Math.sin(i * 0.35);
            sw.advance(1f / 30f);
            sw.draw(scv, W, H, x, fresh, NOW, 1f / 30f);
        }
        double ms = (System.nanoTime() - t0) / 1e6 / N;
        check("스와이프 40프레임 평균이 1프레임 기준 40ms 미만(소프트웨어 PC 렌더)", ms < 40.0,
                String.format("%.2f ms/frame", ms));
        check("그 동안 베이크는 여전히 1회", sw.bgBakeCount() == 1, "bakes=" + sw.bgBakeCount());
        System.out.printf("  · 스와이프 1080x2400 PC 렌더 평균 %.2f ms/frame · 재베이크 %d회%n", ms, sw.bgBakeCount());

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }
}
