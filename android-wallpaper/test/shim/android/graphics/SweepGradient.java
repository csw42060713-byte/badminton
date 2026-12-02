package android.graphics;

/* 테스트 전용 — 회전(원뿔) 그라데이션 */
public class SweepGradient extends Shader {
    public final float cx, cy;
    public final int[] colors;
    public final float[] positions;

    public SweepGradient(float cx, float cy, int[] colors, float[] positions) {
        this.cx = cx; this.cy = cy;
        this.colors = colors;
        this.positions = positions;
    }
}
