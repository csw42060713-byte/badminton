package android.graphics;

/* 테스트 전용 — 색 필터는 모양 검증에 영향이 없어 통과만 시킵니다. */
public class PorterDuffColorFilter extends ColorFilter {
    public final int color;
    public final PorterDuff.Mode mode;

    public PorterDuffColorFilter(int color, PorterDuff.Mode mode) {
        this.color = color;
        this.mode = mode;
    }
}
