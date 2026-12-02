package android.graphics;

/* 테스트 전용 — 안드로이드 Shader 의 최소 대역 */
public class Shader {

    public enum TileMode { CLAMP, REPEAT, MIRROR }

    public float[] localRotate = null;   /* {degrees, cx, cy} */

    public void setLocalMatrix(Matrix m) {
        if (m == null) { localRotate = null; return; }
        localRotate = new float[]{m.degrees, 0f, 0f};
    }
}
