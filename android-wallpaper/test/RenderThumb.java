/* RenderThumb — 폰 설정 '라이브 배경화면' 목록에 쓸 썸네일(360×780)을
 *  실기기와 **같은 코드**로 굽습니다(정적 PNG). */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import java.io.File;
import javax.imageio.ImageIO;

public class RenderThumb {
    public static void main(String[] a) throws Exception {
        long now = 1765760400000L;
        String json = "{\"body\":\"power77\",\"frame\":\"onyx\",\"string\":\"lime\","
                + "\"grip\":\"black\",\"stencil\":\"starcrown\",\"charm\":\"medal\","
                + "\"effect\":\"emerald\",\"initial\":\"SW\"}";
        WallpaperConfig cfg = WallpaperConfig.parse(json);
        RacketScene scene = new RacketScene(cfg);
        scene.setDensity(2f);
        for (int i = 0; i < 36; i++) scene.advance(1f / 30f);
        Bitmap b = Bitmap.createBitmap(360, 780, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        scene.draw(c, 360, 780, 0.5f, new StringLife(now, 30L * StringLife.DAY), now, 1f / 30f);
        File out = new File(a[0]);
        out.getParentFile().mkdirs();
        ImageIO.write(b.image(), "PNG", out);
        System.out.println("thumb → " + out.getAbsolutePath());
    }
}
