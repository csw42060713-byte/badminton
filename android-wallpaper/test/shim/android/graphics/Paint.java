package android.graphics;

/* 테스트 전용 — 안드로이드 없이 WallpaperArt 를 그려 보기 위한 얇은 대역(AWT).
 * 실제 기기 동작과 무관합니다. 모양·색·좌표가 맞는지만 눈으로 확인하는 용도. */
public class Paint {

    public static final int ANTI_ALIAS_FLAG = 1;
    public static final int FILTER_BITMAP_FLAG = 2;
    public static final int DITHER_FLAG = 4;
    public static final int SUBPIXEL_TEXT_FLAG = 64;

    public enum Style { FILL, STROKE, FILL_AND_STROKE }

    public enum Align { LEFT, CENTER, RIGHT }

    public enum Join { MITER, ROUND, BEVEL }

    /* bm-v1.154.0 — 실제 안드로이드 Paint.Cap 과 같은 이름. 깃털 아크가 둥근 끝을 씁니다. */
    public enum Cap { BUTT, ROUND, SQUARE }

    public Style style = Style.FILL;
    public Align align = Align.LEFT;
    public Join join = Join.MITER;
    public Cap cap = Cap.BUTT;
    public int color = 0xFF000000;
    public int alpha = 255;
    public float strokeWidth = 0f;
    public float textSize = 12f;
    public boolean bold = false;
    public Shader shader = null;

    public Paint() {}

    public Paint(int flags) {}

    public void reset() {
        style = Style.FILL;
        align = Align.LEFT;
        join = Join.MITER;
        cap = Cap.BUTT;
        color = 0xFF000000;
        alpha = 255;
        strokeWidth = 0f;
        textSize = 12f;
        bold = false;
        shader = null;
    }

    public void setAntiAlias(boolean b) {}

    public void setDither(boolean b) { dither = b; }

    public boolean dither = false;

    public void setStyle(Style s) { style = s; }

    public Style getStyle() { return style; }

    public void setColor(int c) { color = c; }

    public int getColor() { return color; }

    public void setAlpha(int a) { alpha = a; }

    public int getAlpha() { return alpha; }

    public void setStrokeWidth(float w) { strokeWidth = w; }

    public float getStrokeWidth() { return strokeWidth; }

    public void setShader(Shader s) { shader = s; }

    public Shader getShader() { return shader; }

    public void setTextAlign(Align a) { align = a; }

    public Align getTextAlign() { return align; }

    public void setTextSize(float s) { textSize = s; }

    public float getTextSize() { return textSize; }

    public void setFakeBoldText(boolean b) { bold = b; }

    public void setStrokeJoin(Join j) { join = j; }

    public void setStrokeCap(Cap c) { cap = c; }

    /* 진단 화면이 쓰는 두 가지 — 글꼴 지정과 글자 폭 재기 */
    public Object typeface = null;

    public void setTypeface(Object tf) { typeface = tf; }

    public void setColorFilter(ColorFilter cf) { }

    public float measureText(String text) {
        if (text == null) return 0f;
        java.awt.Font f = new java.awt.Font("SansSerif",
                bold || typeface == Typeface.DEFAULT_BOLD ? java.awt.Font.BOLD : java.awt.Font.PLAIN,
                Math.max(1, Math.round(textSize)));
        return (float) f.getStringBounds(text,
                new java.awt.font.FontRenderContext(null, true, true)).getWidth();
    }
}
