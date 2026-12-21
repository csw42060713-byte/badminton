/*
 * RenderShuttle — v2.2 셔틀콕 스매시 연출 컷 (PC 렌더 · 안드로이드 불필요)
 *
 *   java -Djava.awt.headless=true -cp out RenderShuttle <outDir>
 *
 *  스매시 탭 후 시간 순서로 한 장씩:
 *   · shot-1-incoming.png  (0.10s) 화면 위/옆에서 스윗스팟으로 날아오는 중
 *   · shot-2-impact.png    (0.19s) 타격 순간 — 플래시 + 스트릭 + 스파크
 *   · shot-3-rebound.png   (0.24s) 반대 대각선 아래로 막 튕겨 나가는 셔틀콕
 *   · shot-4-fly.png       (0.36s) 고속 궤적으로 빠져나가는 중
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;
import com.shuttlix.wallpaper.WallpaperMotion;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.io.File;
import javax.imageio.ImageIO;

public class RenderShuttle {
    static final int W = 540, H = 960;

    public static void main(String[] args) throws Exception {
        String outDir = args.length > 0 ? args[0] : "/workspace/downloads/wp-v22/shots";
        String only = args.length > 1 ? args[1] : "default";
        File dir = new File(outDir);
        dir.mkdirs();
        long now = 1765760400000L;
        String json;
        if ("cobalt".equals(only)) {
            json = "{\"body\":\"aero\",\"frame\":\"cobalt_carbon\",\"string\":\"cobalt\","
                    + "\"grip\":\"cobalt_towel\",\"stencil\":\"cobalt_crest\",\"charm\":\"cobalt_wing\","
                    + "\"effect\":\"thunder\",\"initial\":\"SW\"}";
        } else if ("celestia".equals(only)) {
            json = "{\"body\":\"power77\",\"frame\":\"celestia\",\"string\":\"starlight\","
                    + "\"grip\":\"royalaurora\",\"stencil\":\"starcrown\",\"charm\":\"comet\","
                    + "\"effect\":\"celestial\",\"initial\":\"SW\"}";
        } else {
            json = "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\","
                    + "\"grip\":\"black\",\"stencil\":\"none\",\"charm\":\"none\","
                    + "\"effect\":\"none\",\"initial\":\"\"}";
        }
        WallpaperConfig cfg = WallpaperConfig.parse(json);
        StringLife fresh = new StringLife(now, 30L * StringLife.DAY);

        RacketScene scene = new RacketScene(cfg);
        scene.setDensity(2f);
        for (int i = 0; i < 36; i++) scene.advance(1f / 30f);

        /* 스매시 탭 */
        float tapX = W * 0.5f, tapY = H * 0.40f;
        scene.motion().start(WallpaperMotion.ACT_SMASH, cfg, tapX, tapY);

        float[] marks = {0.10f, 0.185f, 0.24f, 0.36f};
        String[] names = {"shot-1-incoming.png", "shot-2-impact.png", "shot-3-rebound.png", "shot-4-fly.png"};
        int mi = 0;
        float tRun = 0f;
        float dt = 1f / 60f;
        for (int f = 0; f < 40 && mi < marks.length; f++) {
            tRun += dt;
            scene.advance(dt);
            Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
            Canvas cv = new Canvas(bmp);
            scene.draw(cv, W, H, 0.5f, fresh, now, dt);
            if (tRun >= marks[mi] - dt * 0.5f) {
                File out = new File(dir, ("default".equals(only) ? "" : only + "-") + names[mi]);
                ImageIO.write(bmp.image(), "PNG", out);
                System.out.println("  " + out.getName() + "  t=" + String.format("%.3f", tRun)
                        + " impacts=" + scene.motion().impacts()
                        + " shuttles=" + scene.motion().shuttlesAlive()
                        + " streaks=" + scene.motion().streaksAlive()
                        + " flash=" + scene.motion().impactFlashAlive());
                mi++;
            }
        }
        scene.release();
    }
}
