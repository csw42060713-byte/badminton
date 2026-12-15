package android.graphics;

/* 테스트 전용 — Android Typeface 의 최소 대역. 굵기 구분만 있으면 됩니다. */
public class Typeface {
    public static final int NORMAL = 0;
    public static final int BOLD = 1;
    public static final int ITALIC = 2;

    public static final Typeface DEFAULT = new Typeface("normal");
    public static final Typeface DEFAULT_BOLD = new Typeface("bold");
    public static final Typeface MONOSPACE = new Typeface("mono");

    public static Typeface create(Typeface base, int style) {
        return (style & BOLD) != 0 ? DEFAULT_BOLD : DEFAULT;
    }

    public final String name;

    private Typeface(String name) { this.name = name; }
}
