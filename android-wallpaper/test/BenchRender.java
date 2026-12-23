/* BenchRender — 1080×2400 PC 소프트웨어 Canvas 렌더 벤치마크 (AWT shim)
 *  같은 test/shim 으로 wp-v2(개선 전) · shuttlix-unified(개선 후) 양쪽에 컴파일해
 *  draw() 1회 평균 소요 ms 를 잽니다. 실기기 GPU/CPU 와 절대 수치는 다르지만
 *  '한 프레임에 얼마나 많은 픽셀 작업을 하는가'의 상대 비교 지표로 씁니다. */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;
import com.shuttlix.wallpaper.WallpaperMotion;

import android.graphics.Bitmap;
import android.graphics.Canvas;

public class BenchRender {

    static final long NOW = 1765760400000L;
    static final String JSON = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\","
            + "\"grip\":\"black\",\"stencil\":\"starcrown\",\"charm\":\"medal\",\"effect\":\"none\"}";

    public static void main(String[] args) {
        int W = 1080, H = 2400;
        WallpaperConfig cfg = WallpaperConfig.parse(JSON);
        StringLife fresh = new StringLife(NOW, 30L * StringLife.DAY);
        StringLife expired = new StringLife(NOW - 30L * StringLife.DAY - 60000L, 30L * StringLife.DAY);

        /* ---- ① 가만히(idle) ---- */
        RacketScene sc = new RacketScene(cfg);
        sc.setDensity(2.75f);
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        for (int i = 0; i < 15; i++) { sc.advance(1f / 30f); sc.draw(c, W, H, 0.5f, fresh, NOW, 1f / 30f); }

        int N = 60;
        long t0 = System.nanoTime();
        for (int i = 0; i < N; i++) {
            sc.advance(1f / 30f);
            sc.draw(c, W, H, 0.5f, fresh, NOW, 1f / 30f);
        }
        double idle = (System.nanoTime() - t0) / 1e6 / N;

        /* ---- ② 동작 중(스매시 + 셔틀콕) ---- */
        sc.motion().setViewport(W, H, 2.75f);
        sc.motion().start(WallpaperMotion.ACT_SMASH, cfg, W * 0.5f, H * 0.42f);
        int NA = 45;
        t0 = System.nanoTime();
        for (int i = 0; i < NA; i++) {
            sc.advance(1f / 30f);
            sc.draw(c, W, H, 0.5f, fresh, NOW, 1f / 30f);
        }
        double active = (System.nanoTime() - t0) / 1e6 / NA;

        /* ---- ③ 끊긴 상태 유지(오버레이 매 프레임) ---- */
        RacketScene br = new RacketScene(cfg);
        br.setDensity(2.75f);
        Bitmap bb = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas bc = new Canvas(bb);
        for (int i = 0; i < 15; i++) { br.advance(1f / 30f); br.draw(bc, W, H, 0.5f, expired, NOW, 1f / 30f); }
        int NB = 45;
        t0 = System.nanoTime();
        for (int i = 0; i < NB; i++) {
            br.advance(1f / 30f);
            br.draw(bc, W, H, 0.5f, expired, NOW, 1f / 30f);
        }
        double broken = (System.nanoTime() - t0) / 1e6 / NB;

        /* ---- ④ 스와이프 — 매 프레임 xOffset 을 바꾸며 그린다 (vc216: 재베이크 0회 증명) ---- */
        RacketScene sw = new RacketScene(cfg);
        sw.setDensity(2.75f);
        Bitmap sb = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas swc = new Canvas(sb);
        for (int i = 0; i < 10; i++) { sw.advance(1f / 30f); sw.draw(swc, W, H, 0.5f, fresh, NOW, 1f / 30f); }
        int bakesBefore = sw.bgBakeCount();
        int NS = 60;
        t0 = System.nanoTime();
        for (int i = 0; i < NS; i++) {
            float x = 0.5f + 0.5f * (float) Math.sin(i * 0.35);
            sw.advance(1f / 30f);
            sw.draw(swc, W, H, x, fresh, NOW, 1f / 30f);
        }
        double swipe = (System.nanoTime() - t0) / 1e6 / NS;
        int rebakes = sw.bgBakeCount() - bakesBefore;

        System.out.printf("BenchRender 1080x2400 — idle %.2f ms/frame · active(smash) %.2f ms/frame · broken %.2f ms/frame%n",
                idle, active, broken);
        System.out.printf("BenchRender 1080x2400 — swipe(xOffset 연속 변경) %.2f ms/frame · 재베이크 %d회%n",
                swipe, rebakes);
        if (rebakes != 0) {
            System.out.println("FAIL — 스와이프 중 배경이 " + rebakes + "회 다시 구워졌습니다");
            System.exit(1);
        }
    }
}
