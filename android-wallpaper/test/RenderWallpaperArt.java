/*
 * WallpaperArt 를 **실제로 그려** PNG 로 떨어뜨리는 검증 (테스트 전용 · 안드로이드 불필요)
 *
 *   javac -encoding UTF-8 -d out test/shim/android/graphics/*.java WallpaperConfig.java WallpaperArt.java test/RenderWallpaperArt.java
 *   java -cp out RenderWallpaperArt <출력폴더>
 *
 *  · 파츠 전종(프레임 15 · 거트 13 · 그립 19 · 스텐실 7 · 참 8 · 효과 17)을 하나씩 그려
 *    '아무것도 안 그려지는 파츠'(빈 화면과 같은 픽셀)가 없는지 픽셀로 확인합니다.
 *  · 사용자의 실제 조합(셀레스티얼 오팔 · 스타라이트 · 로열 오로라 · 스타 크라운 · 프리즘 코멧 ·
 *    셀레스티얼 효과)을 크게 한 장으로 그려 눈으로 확인할 수 있게 저장합니다.
 */
import android.graphics.Canvas;

import io.github.csw42060713_byte.badminton.WallpaperArt;
import io.github.csw42060713_byte.badminton.WallpaperConfig;

import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.imageio.ImageIO;

public class RenderWallpaperArt {

    static final int W = 560, H = 980;

    public static void main(String[] args) throws Exception {
        File out = new File(args.length > 0 ? args[0] : ".");
        out.mkdirs();

        /* ---------- 1) 사용자의 실제 조합을 크게 ---------- */
        WallpaperConfig me = WallpaperConfig.parse(
                "{\"body\":\"power77\",\"frame\":\"celestia\",\"frameColor\":\"#3c3f8e\","
                        + "\"string\":\"starlight\",\"stringColor\":\"#dbe6ff\","
                        + "\"grip\":\"royalaurora\",\"gripColor\":\"#4b45b5\","
                        + "\"stencil\":\"starcrown\",\"stencilColor\":\"#efe6ff\","
                        + "\"charm\":\"comet\",\"charmColor\":\"#bfe3ff\","
                        + "\"effect\":\"celestial\",\"effectColor\":\"#a9c9ff\"}");
        save(new File(out, "wp-art-01-celestial.png"), me, 1.2f);
        save(new File(out, "wp-art-02-celestial-t42.png"), me, 4.2f);

        /* ---------- 2) 파츠 전종 — 하나도 빠짐없이 '무언가' 그리는지 ---------- */
        int empty = 0;
        StringBuilder log = new StringBuilder();

        WallpaperConfig base = WallpaperConfig.parse(null);
        long hNone = hash(base, 1.6f);
        String[] slots = {"frame", "string", "grip", "stencil", "charm", "effect"};
        int checked = 0;
        for (String slot : slots) {
            String[][] list = WallpaperConfig.presetsOf(slot);
            /* 같은 슬롯 안에서 두 파츠가 '똑같이' 그려지면 안 됩니다(하나가 빠졌다는 뜻) */
            Map<Long, String> seen = new LinkedHashMap<Long, String>();
            for (String[] item : list) {
                if ("none".equals(item[0])) continue;
                WallpaperConfig c = copy(base);
                set(c, slot, item[0]);
                long h = hash(c, 1.6f);
                if (h == hNone && !item[0].equals(defaultOf(base, slot))) {
                    empty++;
                    log.append("  ✗ ").append(slot).append(":").append(item[0]).append(" — 아무것도 안 그려짐\n");
                    continue;
                }
                checked++;
                if (seen.containsKey(h)) {
                    empty++;
                    log.append("  ✗ ").append(slot).append(":").append(item[0])
                       .append(" — ").append(seen.get(h)).append(" 와 똑같이 그려짐\n");
                } else {
                    seen.put(h, item[0]);
                }
            }
        }

        /* ---------- 3) 효과 17종 한 장에 ---------- */
        grid(new File(out, "wp-art-03-effects.png"),
                WallpaperConfig.EFFECT_PRESETS, "effect", 4, 5);
        /* ---------- 4) 그립 19종 ---------- */
        grid(new File(out, "wp-art-04-grips.png"), WallpaperConfig.GRIP_PRESETS, "grip", 4, 5);
        /* ---------- 5) 참 8종 + 스텐실 7종 ---------- */
        grid(new File(out, "wp-art-05-charms.png"), WallpaperConfig.CHARM_PRESETS, "charm", 4, 2);
        grid(new File(out, "wp-art-06-stencils.png"), WallpaperConfig.STENCIL_PRESETS, "stencil", 4, 2);
        /* ---------- 6) 프레임 15종 ---------- */
        grid(new File(out, "wp-art-07-frames.png"), WallpaperConfig.FRAME_PRESETS, "frame", 4, 4);
        /* ---------- 7) 거트 14종 — bm-v1.139.0 신규 '티타늄 그레이' 포함 ---------- */
        grid(new File(out, "wp-art-08-strings.png"), WallpaperConfig.STRING_PRESETS, "string", 4, 4);

        System.out.println("[RenderWallpaperArt] " + checked + "개 파츠 · 빈 파츠 " + empty + "개");
        if (log.length() > 0) System.out.print(log);
        if (empty > 0) System.exit(1);
    }

    static String defaultOf(WallpaperConfig c, String slot) {
        if ("frame".equals(slot)) return c.frame;
        if ("string".equals(slot)) return c.string;
        if ("grip".equals(slot)) return c.grip;
        if ("stencil".equals(slot)) return c.stencil;
        if ("charm".equals(slot)) return c.charm;
        return c.effect;
    }

    static WallpaperArt art(WallpaperConfig k) {
        return new WallpaperArt(k);
    }

    static WallpaperConfig copy(WallpaperConfig src) {
        return WallpaperConfig.parse(src.toJson());
    }

    static void set(WallpaperConfig c, String slot, String id) {
        if ("frame".equals(slot)) { c.frame = id; c.frameColor = WallpaperConfig.paletteOf(slot, id); }
        else if ("string".equals(slot)) { c.string = id; c.stringColor = WallpaperConfig.paletteOf(slot, id); }
        else if ("grip".equals(slot)) {
            c.grip = id;
            c.gripColor = WallpaperConfig.paletteOf(slot, id);
            c.gripColor2 = WallpaperConfig.secondColorOf(slot, id);
        } else if ("stencil".equals(slot)) {
            c.stencil = id;
            c.stencilColor = WallpaperConfig.paletteOf(slot, id);
        } else if ("charm".equals(slot)) {
            c.charm = id;
            c.charmColor = WallpaperConfig.paletteOf(slot, id);
        } else if ("effect".equals(slot)) {
            c.effect = id;
            c.effectColor = WallpaperConfig.paletteOf(slot, id);
        }
    }

    static BufferedImage image() {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);
        android.graphics.Paint bg = new android.graphics.Paint();
        bg.setShader(new android.graphics.LinearGradient(0, 0, 0, H,
                new int[]{0xFF070A0E, 0xFF101A20, 0xFF0A1216, 0xFF04070A},
                new float[]{0f, 0.38f, 0.72f, 1f}, android.graphics.Shader.TileMode.CLAMP));
        c.drawRect(0f, 0f, W, H, bg);
        return img;
    }

    static void drawInto(Canvas c, WallpaperConfig k, float t, float cx, float cy, float s) {
        c.save();
        c.translate(cx, cy);
        c.scale(s, s);
        WallpaperArt art = new WallpaperArt(k);
        art.drawScene(c, t);
        c.restore();
    }

    static void save(File f, WallpaperConfig k, float t) throws IOException {
        BufferedImage img = image();
        Canvas c = new Canvas(img);
        float top = WallpaperArt.topPad(k), bot = WallpaperArt.bottomPad(k);
        float span = k.totalLength() + top + bot;
        float s = Math.min((H - 50f) / span, (W * 0.92f) / (art(k).halfWidth() * 2f));
        float cy = H * 0.5f - (span / 2f - top - k.ry) * s;   /* 라켓 전체가 가운데 오게 */
        drawInto(c, k, t, W * 0.5f, cy, s);
        ImageIO.write(img, "png", f);
    }

    static long hash(WallpaperConfig k, float t) {
        BufferedImage img = image();
        Canvas c = new Canvas(img);
        drawInto(c, k, t, W * 0.5f, H * 0.5f, 0.55f);
        long h = 1125899906842597L;
        for (int y = 0; y < H; y += 3) {
            for (int x = 0; x < W; x += 3) {
                h = 31 * h + img.getRGB(x, y);
            }
        }
        return h;
    }

    /* 여러 파츠를 한 장에 — 이름을 아래에 적습니다 */
    static void grid(File f, String[][] items, String slot, int cols, int rows) throws IOException {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);
        android.graphics.Paint bg = new android.graphics.Paint();
        bg.setColor(0xFF070B0F);
        c.drawRect(0f, 0f, W, H, bg);

        int n = Math.min(items.length, cols * rows);
        int cw = W / cols, ch = H / rows;
        for (int i = 0; i < n; i++) {
            WallpaperConfig k = WallpaperConfig.parse(null);
            set(k, slot, items[i][0]);
            float cx = (i % cols) * cw + cw / 2f;
            float cy = (i / cols) * ch + ch * 0.46f;
            float s = Math.min((ch * 0.66f) / (k.totalLength() + WallpaperArt.topPad(k) + WallpaperArt.bottomPad(k)),
                    (cw * 0.82f) / (k.rx * 4f));
            drawInto(c, k, 1.2f, cx, cy, s);
            android.graphics.Paint tp = new android.graphics.Paint();
            tp.setColor(0xFFB9C7D0);
            tp.setTextSize(15f);
            tp.setTextAlign(android.graphics.Paint.Align.CENTER);
            c.drawText(items[i][1], cx, (i / cols) * ch + ch - 10f, tp);
        }
        ImageIO.write(img, "png", f);
    }
}
