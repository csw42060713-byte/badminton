package android.graphics;

/* 테스트 전용 — 원형 그라데이션 */
public class RadialGradient extends Shader {
    public final float cx, cy, radius;
    public final int[] colors;
    public final float[] positions;

    public RadialGradient(float cx, float cy, float radius,
                          int[] colors, float[] positions, TileMode mode) {
        this.cx = cx; this.cy = cy; this.radius = radius;
        this.colors = colors;
        this.positions = positions;
    }

    public RadialGradient(float cx, float cy, float radius, int c0, int c1, TileMode mode) {
        this(cx, cy, radius, new int[]{c0, c1}, new float[]{0f, 1f}, mode);
    }
}
