package android.graphics;

/* 테스트 전용 — Android Rect 의 최소 대역(정수 사각형). */
public class Rect {
    public int left, top, right, bottom;

    public Rect() { }

    public Rect(int l, int t, int r, int b) { set(l, t, r, b); }

    public void set(int l, int t, int r, int b) {
        left = l; top = t; right = r; bottom = b;
    }

    public int width() { return right - left; }

    public int height() { return bottom - top; }
}
