package android.graphics;

/* 테스트 전용 — 안드로이드 없이 WallpaperArt 를 그려 보기 위한 얇은 대역(AWT).
 * 실제 기기 동작과 무관합니다. 모양·색·좌표가 맞는지만 눈으로 확인하는 용도. */
public class Paint {

    public static final int ANTI_ALIAS_FLAG = 1;

    public enum Style { FILL, STROKE, FILL_AND_STROKE }

    public enum Align { LEFT, CENTER, RIGHT }

    public enum Join { MITER, ROUND, BEVEL }

    public Style style = Style.FILL;
    public Align align = Align.LEFT;
    public Join join = Join.MITER;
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
        color = 0xFF000000;
        alpha = 255;
        strokeWidth = 0f;
        textSize = 12f;
        bold = false;
        shader = null;
    }

    public void setAntiAlias(boolean b) {}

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

    public void setColorFilter(ColorFilter f) { /* 테스트에서는 무시 */ }

    public ColorFilter getColorFilter() { return null; }

    public void setTextAlign(Align a) { align = a; }

    public Align getTextAlign() { return align; }

    public void setTextSize(float s) { textSize = s; }

    public float getTextSize() { return textSize; }

    public void setFakeBoldText(boolean b) { bold = b; }

    public void setStrokeJoin(Join j) { join = j; }

    public void setStrokeCap(Object c) {}
}
