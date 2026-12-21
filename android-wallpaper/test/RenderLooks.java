import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class RenderLooks {
    static final int W = 540, H = 960;
    public static void main(String[] args) throws Exception {
        String outDir = args.length > 0 ? args[0] : "downloads/wp-v21/looks";
        String only = args.length > 1 ? args[1] : "";
        File dir = new File(outDir); dir.mkdirs();
        long now = 1765760400000L;
        String[][] looks = {
            {"default", "{\"body\":\"power77\",\"frame\":\"matte\",\"string\":\"lime\",\"grip\":\"black\",\"stencil\":\"none\",\"charm\":\"none\",\"effect\":\"none\",\"initial\":\"\"}"},
            {"crimson", "{\"body\":\"power77\",\"frame\":\"crimson_carbon\",\"string\":\"lime\",\"grip\":\"black\",\"stencil\":\"crimson_crest\",\"charm\":\"none\",\"effect\":\"none\",\"initial\":\"\"}"},
            {"celestia", "{\"body\":\"power77\",\"frame\":\"celestia\",\"string\":\"starlight\",\"grip\":\"royalaurora\",\"stencil\":\"starcrown\",\"charm\":\"comet\",\"effect\":\"celestial\",\"initial\":\"SW\"}"},
            {"cobalt", "{\"body\":\"aero\",\"frame\":\"cobalt_carbon\",\"string\":\"cobalt\",\"grip\":\"cobalt_towel\",\"stencil\":\"cobalt_crest\",\"charm\":\"cobalt_wing\",\"effect\":\"thunder\",\"initial\":\"SW\"}"},
            {"emerald", "{\"body\":\"control\",\"frame\":\"onyx\",\"string\":\"emerald_nano\",\"grip\":\"emerald\",\"stencil\":\"emerald_crest\",\"charm\":\"wing_tag\",\"effect\":\"wind\",\"initial\":\"승우\"}"},
            {"ice", "{\"body\":\"smash\",\"frame\":\"ice\",\"string\":\"ice\",\"grip\":\"white\",\"stencil\":\"feather\",\"charm\":\"pearl\",\"effect\":\"snow\",\"initial\":\"SW\"}"},
            {"gold", "{\"body\":\"power77\",\"frame\":\"gold\",\"string\":\"orange\",\"grip\":\"crimson\",\"stencil\":\"bolt\",\"charm\":\"bolt_tag\",\"effect\":\"fire\",\"initial\":\"ACE\"}"},
            {"prism", "{\"body\":\"power77\",\"frame\":\"violet\",\"string\":\"violet\",\"grip\":\"purple\",\"stencil\":\"star\",\"charm\":\"ace\",\"effect\":\"prism\",\"initial\":\"7\"}"}
        };
        StringLife fresh = new StringLife(now, 30L * StringLife.DAY);
        for (String[] l : looks) {
            if (only.length() > 0 && !only.equals(l[0])) continue;
            render(l[1], fresh, now, new File(dir, l[0] + ".png"));
        }
    }
    static void render(String json, StringLife life, long now, File f) throws Exception {
        WallpaperConfig cfg = WallpaperConfig.parse(json);
        RacketScene scene = new RacketScene(cfg);
        scene.setDensity(2f);
        for (int i = 0; i < 36; i++) scene.advance(1f / 30f);
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        scene.draw(c, W, H, 0.5f, life, now, 1f / 30f);
        ImageIO.write(bmp.image(), "PNG", f);
        System.out.println("  " + f.getName());
    }
}
