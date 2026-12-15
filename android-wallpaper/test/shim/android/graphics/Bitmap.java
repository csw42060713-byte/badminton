package android.graphics;

import java.awt.image.BufferedImage;

/* 테스트 전용 — Android Bitmap 의 최소 대역(BufferedImage 한 장). */
public class Bitmap {

    public enum Config { ALPHA_8, RGB_565, ARGB_4444, ARGB_8888 }

    private final BufferedImage img;
    private boolean recycled;

    private Bitmap(BufferedImage img) { this.img = img; }

    public static Bitmap createBitmap(int w, int h, Config config) {
        int type = (config == Config.RGB_565) ? BufferedImage.TYPE_USHORT_565_RGB
                : BufferedImage.TYPE_INT_ARGB;
        return new Bitmap(new BufferedImage(Math.max(1, w), Math.max(1, h), type));
    }

    public int getWidth() { return img.getWidth(); }

    public int getHeight() { return img.getHeight(); }

    public boolean isRecycled() { return recycled; }

    public void recycle() { recycled = true; }

    /** 테스트 하니스가 PNG 로 저장할 때 씁니다(안드로이드에는 없는 메서드). */
    public BufferedImage image() { return img; }
}
