package android.graphics;

import java.awt.image.BufferedImage;

/* 테스트 전용 — Android Bitmap 의 최소 대역.
 * 배경화면 서비스가 배경 비트맵을 굽고 표면에 그리는 경로를 JVM 에서 그대로 돌리기 위한 것입니다. */
public class Bitmap {

    public enum Config { ALPHA_8, RGB_565, ARGB_4444, ARGB_8888 }

    private BufferedImage img;
    private boolean recycled = false;

    private Bitmap(BufferedImage i) {
        img = i;
    }

    public static Bitmap createBitmap(int w, int h, Config c) {
        if (w <= 0 || h <= 0) throw new IllegalArgumentException("width and height must be > 0");
        return new Bitmap(new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB));
    }

    public BufferedImage image() {
        return img;
    }

    public int getWidth() { return img == null ? 0 : img.getWidth(); }

    public int getHeight() { return img == null ? 0 : img.getHeight(); }

    public boolean isRecycled() { return recycled; }

    public void recycle() {
        recycled = true;
        img = null;
    }
}
