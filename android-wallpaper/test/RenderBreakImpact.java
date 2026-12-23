/* RenderBreakImpact — 거트 끊김 임팩트 비교 이미지 (PC 렌더 · 안드로이드 불필요)
 *
 *  통합 빌드 2026-12-23 — 사용자 요청 "거트 끊기는 임팩트가 더 확실하게 보였으면 좋겠어" 검증용.
 *  실기기에 들어가는 바로 그 코드(RacketScene · WallpaperArt)로 그립니다.
 *
 *  출력 (기본: downloads/wp-unified/)
 *   01-fresh.png             ① 새 거트
 *   02-impact-early.png      ② 끊어지는 순간 (t=0.033s — 플래시·충격 링·섬광 스윕·스파크)
 *   03-impact-mid.png        ② 끊어지는 순간 (t=0.100s — 링 확장·스파크 비산·진동)
 *   04-impact-late.png       ② 끊어지는 순간 (t=0.233s — 링 소멸·파편 낙하)
 *   05-broken-after.png      ③ 끊어진 후 (임팩트가 끝난 안정 상태 — 넓은 구멍·늘어진 가닥)
 *   06-compare-strip.png     ① 새 거트 | ② 임팩트 순간 | ③ 끊어진 후 — 나란히
 *   07-compare-closeup.png   같은 셋의 헤드 확대 (2배)
 *   08-impact-sequence.png   임팩트 5프레임 연속 (0.02 · 0.06 · 0.10 · 0.16 · 0.28s)
 */
import com.shuttlix.wallpaper.RacketScene;
import com.shuttlix.wallpaper.StringLife;
import com.shuttlix.wallpaper.WallpaperConfig;

import android.graphics.Bitmap;
import android.graphics.Canvas;

import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class RenderBreakImpact {

    static final int W = 540, H = 960;
    static final long NOW = 1765760400000L;   /* 2026-12-15 11:20 KST 근처 */
    static final String JSON = "{\"body\":\"power77\",\"name\":\"파워 77\",\"frame\":\"onyx\",\"string\":\"lime\","
            + "\"grip\":\"black\",\"stencil\":\"starcrown\",\"charm\":\"medal\","
            + "\"effect\":\"none\",\"tapAction\":\"both\",\"motion\":\"showcase\",\"initial\":\"SW\"}";

    public static void main(String[] args) throws Exception {
        String outDir = args.length > 0 ? args[0] : "downloads/wp-unified";
        File dir = new File(outDir);
        dir.mkdirs();

        WallpaperConfig cfg = WallpaperConfig.parse(JSON);
        StringLife fresh = new StringLife(NOW, 30L * StringLife.DAY);
        StringLife expired = new StringLife(NOW - 30L * StringLife.DAY - 60000L, 30L * StringLife.DAY);

        /* 새 거트 — 임팩트 없음 */
        RacketScene base = new RacketScene(cfg);
        base.setDensity(2f);
        for (int i = 0; i < 36; i++) { base.advance(1f / 30f); base.draw(newCanvas(0), W, H, 0.5f, fresh, NOW, 1f / 30f); }
        BufferedImage imgFresh = render(base, fresh, NOW);

        /* ① 끊김 트리거 → 시간별 스냅샷 */
        RacketScene sc = new RacketScene(cfg);
        sc.setDensity(2f);
        Bitmap warm = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas wc = new Canvas(warm);
        for (int i = 0; i < 36; i++) { sc.advance(1f / 30f); sc.draw(wc, W, H, 0.5f, fresh, NOW, 1f / 30f); }

        sc.triggerStringBreak();
        Bitmap buf = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(buf);

        BufferedImage img02 = step(sc, c, expired, 0.033f);   /* 1프레임 */
        BufferedImage img03 = step(sc, c, expired, 0.100f);
        BufferedImage img04 = step(sc, c, expired, 0.233f);
        BufferedImage imgSeq4 = step(sc, c, expired, 0.160f);
        BufferedImage img05 = step(sc, c, expired, 1.40f);    /* 임팩트 끝난 뒤 */

        /* 임팩트 시퀀스용 두 장 더 (처음부터 다시) */
        RacketScene sq = new RacketScene(cfg);
        sq.setDensity(2f);
        for (int i = 0; i < 36; i++) { sq.advance(1f / 30f); sq.draw(newCanvas(0), W, H, 0.5f, fresh, NOW, 1f / 30f); }
        sq.triggerStringBreak();
        Bitmap sbuf = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas scv = new Canvas(sbuf);
        BufferedImage seq0 = step(sq, scv, expired, 0.020f);
        BufferedImage seq1 = step(sq, scv, expired, 0.060f);
        BufferedImage seq2 = step(sq, scv, expired, 0.100f);
        BufferedImage seq3 = step(sq, scv, expired, 0.160f);
        BufferedImage seq4 = step(sq, scv, expired, 0.280f);

        save(imgFresh, new File(dir, "01-fresh.png"));
        save(img02, new File(dir, "02-impact-early.png"));
        save(img03, new File(dir, "03-impact-mid.png"));
        save(img04, new File(dir, "04-impact-late.png"));
        save(img05, new File(dir, "05-broken-after.png"));
        save(strip(imgFresh, img03, img05), new File(dir, "06-compare-strip.png"));
        save(strip(crop(imgFresh), crop(img03), crop(img05)), new File(dir, "07-compare-closeup.png"));
        save(strip(seq0, seq1, seq2, seq3, seq4), new File(dir, "08-impact-sequence.png"));

        System.out.println("끊김 임팩트 비교 이미지 저장: " + dir.getAbsolutePath());
    }

    static Canvas newCanvas(int unused) {
        return new Canvas(Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888));
    }

    static BufferedImage step(RacketScene sc, Canvas c, StringLife life, float seconds) {
        int n = Math.max(1, Math.round(seconds * 30f));
        for (int i = 0; i < n; i++) {
            sc.advance(1f / 30f);
        }
        sc.draw(c, W, H, 0.5f, life, NOW, 1f / 30f);
        return render(sc, life, NOW);
    }

    static BufferedImage render(RacketScene sc, StringLife life, long now) {
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        sc.draw(c, W, H, 0.5f, life, now, 1f / 30f);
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

    /* 헤드 부분 확대 (540x960 에서 헤드는 위쪽 15~55% 사이) */
    static BufferedImage crop(BufferedImage img) {
        float fx0 = 0.18f, fy0 = 0.18f, fx1 = 0.82f, fy1 = 0.56f, zoom = 1.6f;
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
