/*
 * RenderWallpaperMotion — 동작(스매시 · 돌리기 · 임팩트 · 셔틀콕)을 PC 에서 실제로 그려 PNG 로 저장 (bm-v1.128.0)
 *
 *   javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
 *         test/shim/android/graphics/*.java test/RenderWallpaperMotion.java
 *   java -Djava.awt.headless=true -cp out RenderWallpaperMotion downloads/wp-art-v7
 *
 *  폰에서 보이는 것과 **같은 코드**(WallpaperArt + WallpaperMotion)로 그립니다.
 *  프레임을 이어 붙인 한 장(콘택트 시트)으로 저장해, 동작이 눈으로 이어져 보입니다.
 */
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.Shader;

import io.github.csw42060713_byte.badminton.WallpaperArt;
import io.github.csw42060713_byte.badminton.WallpaperConfig;
import io.github.csw42060713_byte.badminton.WallpaperMotion;

import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;

import javax.imageio.ImageIO;

public class RenderWallpaperMotion {

    static final int W = 420, H = 740;      /* 한 프레임 크기 */
    static final int COLS = 4;

    public static void main(String[] args) throws Exception {
        File out = new File(args.length > 0 ? args[0] : "wp-art-v7");
        out.mkdirs();

        WallpaperConfig me = WallpaperConfig.parse(
                "{\"body\":\"power77\",\"frame\":\"celestia\",\"frameColor\":\"#3c3f8e\","
                        + "\"string\":\"starlight\",\"stringColor\":\"#dbe6ff\","
                        + "\"grip\":\"royalaurora\",\"gripColor\":\"#4b45b5\","
                        + "\"stencil\":\"starcrown\",\"stencilColor\":\"#efe6ff\","
                        + "\"charm\":\"comet\",\"charmColor\":\"#bfe3ff\","
                        + "\"effect\":\"celestial\",\"effectColor\":\"#a9c9ff\","
                        + "\"motion\":\"showcase\",\"initial\":\"SW\"}");

        /* ① 스매시 — 뒤로 감았다가 내려치고 임팩트 · 셔틀콕 */
        float[] smash = {0.06f, 0.16f, 0.24f, 0.32f, 0.42f, 0.50f, 0.60f, 0.95f};
        sheet(new File(out, "wp-motion-01-smash.png"), me, WallpaperMotion.ACT_SMASH, smash, "스매시 스윙");

        /* ② 라켓 돌리기 — 제자리 세로축 자전(앞면 → 옆면 → 뒷면 → 앞면) */
        float[] spin = {0.02f, 0.12f, 0.25f, 0.38f, 0.50f, 0.62f, 0.78f, 0.98f};
        sheet(new File(out, "wp-motion-02-spin.png"), me, WallpaperMotion.ACT_SPIN, spin, "제자리 자전");

        /* ③ 임팩트 — 링 · 파티클 · 셔틀콕이 퍼지는 순간들 */
        float[] hit = {0.20f, 0.26f, 0.34f, 0.44f, 0.60f, 0.80f, 1.05f, 1.35f};
        sheet(new File(out, "wp-motion-03-impact.png"), me, WallpaperMotion.ACT_SMASH, hit, "임팩트 · 셔틀콕");

        /* ④ 효과별 임팩트 — 효과를 바꾸면 터지는 색·불티가 달라진다 */
        String[] fx = {"fire", "ice", "thunder", "aurora", "celestial", "void", "blossom", "riptide"};
        BufferedImage fxSheet = new BufferedImage(W * COLS, H * 2, BufferedImage.TYPE_INT_ARGB);
        for (int i = 0; i < fx.length; i++) {
            WallpaperConfig c = WallpaperConfig.parse(me.toJson());
            c.effect = fx[i];
            c.effectColor = WallpaperConfig.paletteOf("effect", fx[i]);
            BufferedImage f = frame(c, WallpaperMotion.ACT_SMASH, 0.34f);
            paste(fxSheet, f, (i % COLS) * W, (i / COLS) * H);
            label(fxSheet, WallpaperConfig.nameOf("effect", fx[i]), (i % COLS) * W + 12, (i / COLS) * H + H - 14);
        }
        ImageIO.write(fxSheet, "png", new File(out, "wp-motion-04-effects.png"));

        /* ⑤ 앱 모션 4종의 돌리기 — 회전 수가 다르다 */
        String[] motions = {"twist", "showcase", "flip", "prismspin"};
        BufferedImage moSheet = new BufferedImage(W * COLS, H, BufferedImage.TYPE_INT_ARGB);
        for (int i = 0; i < motions.length; i++) {
            WallpaperConfig c = WallpaperConfig.parse(me.toJson());
            c.motion = motions[i];
            BufferedImage f = frame(c, WallpaperMotion.ACT_SPIN, 0.34f);
            paste(moSheet, f, i * W, 0);
            label(moSheet, motions[i] + " (" + WallpaperMotion.spinTurnsOf(c) + "바퀴)", i * W + 12, H - 14);
        }
        ImageIO.write(moSheet, "png", new File(out, "wp-motion-05-motions.png"));

        System.out.println("[RenderWallpaperMotion] " + out.getPath() + " — 5장 저장(스매시 8 · 자전 8 · 임팩트 8 · 효과 8 · 모션 4 프레임)");
    }

    /* 한 동작의 여러 시점을 한 장에 */
    static void sheet(File f, WallpaperConfig k, int kind, float[] at, String title) throws IOException {
        int rows = (at.length + COLS - 1) / COLS;
        BufferedImage sheet = new BufferedImage(W * COLS, H * rows, BufferedImage.TYPE_INT_ARGB);
        for (int i = 0; i < at.length; i++) {
            BufferedImage img = frame(k, kind, at[i]);
            paste(sheet, img, (i % COLS) * W, (i / COLS) * H);
            label(sheet, String.format("%.2fs", at[i]), (i % COLS) * W + 12, (i / COLS) * H + H - 14);
        }
        ImageIO.write(sheet, "png", f);
    }

    static void paste(BufferedImage dst, BufferedImage src, int x0, int y0) {
        for (int y = 0; y < src.getHeight(); y++) {
            for (int x = 0; x < src.getWidth(); x++) {
                int px = src.getRGB(x, y);
                if ((px >>> 24) != 0) dst.setRGB(x0 + x, y0 + y, px);
            }
        }
    }

    static void label(BufferedImage img, String s, int x, int y) {
        java.awt.Graphics2D g = img.createGraphics();
        g.setColor(java.awt.Color.WHITE);
        g.setFont(new java.awt.Font("SansSerif", java.awt.Font.BOLD, 16));
        g.drawString(s, x, y);
        g.dispose();
    }

    /* 한 프레임 — 폰 바탕화면과 같은 순서로 그립니다 */
    static BufferedImage frame(WallpaperConfig k, int kind, float seconds) {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);

        /* 배경 — 어두운 스튜디오 */
        Paint bg = new Paint();
        bg.setShader(new RadialGradient(W * 0.5f, H * 0.42f, Math.max(W, H) * 0.8f,
                new int[]{0xFF17232A, 0xFF0C1318, 0xFF070B0E},
                new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
        c.drawRect(0f, 0f, W, H, bg);
        bg.setShader(null);
        bg.setColor(0xC0070B0F);
        c.drawRect(0f, 0f, W, H, bg);
        bg.setColor(0xFF070B0F);
        c.drawRect(0f, 0f, W, H, bg);

        WallpaperArt art = new WallpaperArt(k);
        WallpaperMotion motion = new WallpaperMotion();
        motion.setViewport(W, H, 2.2f);
        motion.start(kind, k, W * 0.5f, H * 0.42f);

        float padTop = WallpaperArt.topPad(k), padBot = WallpaperArt.bottomPad(k);
        float padShift = (padTop - padBot) / 2f;
        float span = k.totalLength() + padTop + padBot;
        float scale = Math.min((H * 0.74f) / span, (W * 0.94f) / (2f * art.halfWidth()));
        float cx = W * 0.5f, cy = H * 0.47f;

        /* 촬영 시점까지 16ms 씩 진행 — 실제 폰과 같은 dt */
        float acc = 0f;
        while (acc < seconds) {
            float dt = Math.min(0.016f, seconds - acc);
            motion.update(dt, k, padShift, cx, cy, scale);
            acc += dt;
        }

        final float t = 1.4f;
        c.save();
        c.translate(cx, cy);
        c.scale(scale, scale);
        c.translate(0f, -(k.shaftLen + k.gripLen) / 2f + padShift);
        motion.drawTrail(c, k, padShift, new WallpaperMotion.Painter() {
            public void paint(Canvas cc) {
                art.drawBehind(cc, t);
                art.drawRacket(cc, t);
                art.drawFront(cc, t);
            }
        });
        motion.pushRacket(c, k, padShift);
        art.drawBehind(c, t);
        art.drawRacket(c, t);
        art.drawFront(c, t);
        motion.popRacket(c);
        c.restore();

        motion.drawEffects(c, k);
        return img;
    }
}
