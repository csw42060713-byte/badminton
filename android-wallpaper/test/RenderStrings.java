/* RenderStrings — 바탕화면 그림을 PC 에서 그대로 그려 PNG 로 (안드로이드 불필요)
 *
 *  WallpaperArt · WallpaperMotion · RacketScene · StringLife 는 안드로이드 의존이 Canvas/Paint 정도라,
 *  test/shim 의 AWT 대역만 있으면 **실기기에 들어갈 바로 그 코드**로 그림을 만들 수 있습니다.
 *
 *  출력 (downloads/wp-v2/)
 *   · 01-fresh.png   새 거트 (수명 30일 · 막 맨 상태)
 *   · 02-worn.png    수명 80% 지남 — 색이 바래고 줄이 처지고 잔털이 생김
 *   · 03-broken.png  수명이 다 돼 실제로 끊어진 상태 (틈·말린 끝·늘어진 가닥)
 *   · 04-strip.png   세 상태를 나란히
 *   · 05-emerald_nano-broken.png  에메랄드 나노 거트가 끊어진 모습
 *   · 06-closeup.png 끊어진 헤드 확대
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class RenderStrings {

    static final int W = 540, H = 960;

    public static void main(String[] args) throws Exception {
        String outDir = args.length > 0 ? args[0] : "downloads/wp-v2";
        File dir = new File(outDir);
        dir.mkdirs();

        long now = 1765760400000L;
        String json = "{\"body\":\"power77\",\"name\":\"파워 77\",\"frame\":\"onyx\",\"string\":\"lime\","
                + "\"grip\":\"black\",\"stencil\":\"starcrown\",\"charm\":\"medal\","
                + "\"effect\":\"emerald\",\"tapAction\":\"both\",\"motion\":\"showcase\",\"initial\":\"SW\"}";

        StringLife fresh = new StringLife(now, 30L * StringLife.DAY);
        StringLife worn = new StringLife(now - (long) (30L * StringLife.DAY * 0.8), 30L * StringLife.DAY);
        StringLife broken = new StringLife(now - 30L * StringLife.DAY - 60000L, 30L * StringLife.DAY);

        BufferedImage a = render(json, fresh, now, 1.2f);
        BufferedImage b = render(json, worn, now, 1.2f);
        BufferedImage c = render(json, broken, now, 1.2f);
        save(a, new File(dir, "01-fresh.png"));
        save(b, new File(dir, "02-worn.png"));
        save(c, new File(dir, "03-broken.png"));
        save(strip(a, b, c), new File(dir, "04-strip.png"));

        String emerald = json.replace("\"string\":\"lime\"", "\"string\":\"emerald_nano\"");
        save(render(emerald, broken, now, 1.2f), new File(dir, "05-emerald_nano-broken.png"));
        save(crop(c, 0.20f, 0.10f, 0.80f, 0.52f, 2.0f), new File(dir, "06-closeup.png"));

        /* 수명 진행 4단 — 끊어지기 직전까지 자연스럽게 마모되는지 */
        StringLife p25 = new StringLife(now - 30L * StringLife.DAY / 4L, 30L * StringLife.DAY);
        StringLife p50 = new StringLife(now - 30L * StringLife.DAY / 2L, 30L * StringLife.DAY);
        StringLife p95 = new StringLife(now - (long) (30L * StringLife.DAY * 0.95), 30L * StringLife.DAY);
        save(strip(strip(a, render(json, p25, now, 1.2f)), strip(render(json, p50, now, 1.2f),
                render(json, p95, now, 1.2f))), new File(dir, "07-wear-4.png"));
        System.out.println("그림 저장: " + dir.getAbsolutePath());
    }

    static BufferedImage render(String json, StringLife life, long now, float seconds) {
        WallpaperConfig cfg = WallpaperConfig.parse(json);
        RacketScene scene = new RacketScene(cfg);
        scene.setDensity(2f);
        for (int i = 0; i < (int) (seconds * 30f); i++) scene.advance(1f / 30f);
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        scene.draw(c, W, H, 0.5f, life, now, 1f / 30f);
        return bmp.image();
    }

    static void save(BufferedImage img, File f) throws Exception {
        ImageIO.write(img, "PNG", f);
        System.out.println("  " + f.getName() + "  " + img.getWidth() + "x" + img.getHeight());
    }

    static BufferedImage strip(BufferedImage... imgs) {
        int gap = 8;
        int w = 0;
        for (BufferedImage i : imgs) w += i.getWidth() + gap;
        BufferedImage out = new BufferedImage(Math.max(1, w), imgs[0].getHeight(), BufferedImage.TYPE_INT_ARGB);
        java.awt.Graphics2D g = out.createGraphics();
        g.setColor(new java.awt.Color(0x10, 0x14, 0x18));
        g.fillRect(0, 0, out.getWidth(), out.getHeight());
        int x = 0;
        for (BufferedImage i : imgs) {
            g.drawImage(i, x, 0, null);
            x += i.getWidth() + gap;
        }
        g.dispose();
        return out;
    }

    static BufferedImage crop(BufferedImage img, float fx0, float fy0, float fx1, float fy1, float zoom) {
        int x0 = (int) (img.getWidth() * fx0), y0 = (int) (img.getHeight() * fy0);
        int x1 = (int) (img.getWidth() * fx1), y1 = (int) (img.getHeight() * fy1);
        BufferedImage part = img.getSubimage(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
        int w = (int) (part.getWidth() * zoom), h = (int) (part.getHeight() * zoom);
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        java.awt.Graphics2D g = out.createGraphics();
        g.setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION,
                java.awt.RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(part, 0, 0, w, h, null);
        g.dispose();
        return out;
    }
}
