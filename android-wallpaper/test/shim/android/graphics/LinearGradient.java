package android.graphics;

/* 테스트 전용 — 선형 그라데이션 */
public class LinearGradient extends Shader {
    public final float x0, y0, x1, y1;
    public final int[] colors;
    public final float[] positions;

    public LinearGradient(float x0, float y0, float x1, float y1,
                          int[] colors, float[] positions, TileMode mode) {
        this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
        this.colors = colors;
        this.positions = positions;
    }

    public LinearGradient(float x0, float y0, float x1, float y1,
                          int c0, int c1, TileMode mode) {
        this(x0, y0, x1, y1, new int[]{c0, c1}, new float[]{0f, 1f}, mode);
    }
}
