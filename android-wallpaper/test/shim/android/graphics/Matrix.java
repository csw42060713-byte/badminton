package android.graphics;

/* 테스트 전용 — 회전만 씁니다 */
public class Matrix {
    public float degrees = 0f;

    public void setRotate(float d) { degrees = d; }

    public void reset() { degrees = 0f; }
}
