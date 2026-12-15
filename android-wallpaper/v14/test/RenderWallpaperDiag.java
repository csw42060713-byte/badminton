/*
 * RenderWallpaperDiag — 진단 화면을 PC 에서 그려 PNG 로 저장 (안드로이드 불필요)
 *
 *  실기기에서 이 화면이 어떻게 보이는지 미리 확인합니다.
 *   ① 렌더 예외(스택 3줄)
 *   ② watchdog(첫 프레임 없음)
 *   ③ 회복 안내 띠
 *
 *   java -Djava.awt.headless=true -cp out RenderWallpaperDiag downloads/wp-art-v13
 */
import android.graphics.Canvas;

import io.github.csw42060713_byte.badminton.WallpaperDiag;
import io.github.csw42060713_byte.badminton.WallpaperRenderGuard;

import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class RenderWallpaperDiag {

    private static final int W = 1080;
    private static final int H = 2340;
    private static final float DENSITY = 2.75f;   /* 1080p 삼성 기준 */

    public static void main(String[] args) throws Exception {
        String outDir = args.length > 0 ? args[0] : ".";
        File dir = new File(outDir);
        if (!dir.exists()) dir.mkdirs();

        /* ① 렌더 예외 */
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000L);
        g.noteSurfaceChanged(W, H, 1000L);
        g.noteVisible(true);
        g.noteAttempt(1100L);
        Throwable t;
        try {
            throw new IllegalStateException("배율 계산 실패 scale=NaN span=0.0 h=2340");
        } catch (Throwable e) {
            t = e;
        }
        g.notePaintError("render", t, 1200L);
        save(dir, "diag-01-render-error.png", g.diagnosticTitle(), g.diagnosticBody(1300L));

        /* ② watchdog — 캔버스를 한 번도 못 잡은 경우 */
        WallpaperRenderGuard w = new WallpaperRenderGuard();
        w.noteSurfaceCreated(1000L);
        w.noteSurfaceChanged(W, H, 1000L);
        for (int i = 0; i < 30; i++) {
            w.noteAttempt(1010L + i * 40L);
            w.noteLockFailed("java.lang.IllegalStateException: Surface has been locked", 1010L + i * 40L);
        }
        w.noteWatchdog("캔버스를 잡지 못했습니다 · java.lang.IllegalStateException: Surface has been locked", 2300L);
        save(dir, "diag-02-watchdog.png", w.diagnosticTitle(), w.diagnosticBody(2400L));

        /* ③ 회복 안내 — 정상 라켓 위에 아래쪽 띠만 */
        saveRecover(dir, "diag-03-recover-note.png", w);
        System.out.println("저장 완료: " + dir.getAbsolutePath());
    }

    private static void save(File dir, String name, String title, String body) throws Exception {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);
        WallpaperDiag.paint(c, DENSITY, title, body);
        ImageIO.write(img, "png", new File(dir, name));
        System.out.println("  · " + name + "  [" + title + "]");
    }

    private static void saveRecover(File dir, String name, WallpaperRenderGuard g) throws Exception {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);
        /* 어두운 배경만 칠하고 띠를 얹어 '정상 화면 + 안내' 모습을 확인 */
        android.graphics.Paint p = new android.graphics.Paint();
        p.setColor(0xFF0C1218);
        c.drawRect(0f, 0f, W, H, p);
        WallpaperDiag.paintRecoverNote(c, DENSITY, W, H,
                "v13 / 125 · 첫 프레임이 늦게 시작됐습니다 · 게시 12장",
                g.summary(3000L));
        ImageIO.write(img, "png", new File(dir, name));
        System.out.println("  · " + name + "  [회복 안내]");
    }
}
