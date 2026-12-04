package android.graphics;

import java.awt.AlphaComposite;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Composite;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.Shape;
import java.awt.TexturePaint;
import java.awt.geom.AffineTransform;
import java.awt.geom.Arc2D;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Line2D;
import java.awt.geom.Path2D;
import java.awt.geom.Rectangle2D;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.util.ArrayDeque;
import java.util.Deque;

/* 테스트 전용 — Android Canvas 의 최소 대역(AWT).
 * WallpaperArt 가 쓰는 그리기 명령만 구현했습니다. 기기 렌더링과 100% 같지는 않지만
 * 모양·색·배치를 눈으로 검증하기에 충분합니다. */
public class Canvas {

    private final Graphics2D g;
    private final Deque<AffineTransform> stack = new ArrayDeque<AffineTransform>();
    private final Deque<Shape> clips = new ArrayDeque<Shape>();
    private static final Shape NOCLIP = new Rectangle2D.Float(-100000f, -100000f, 200000f, 200000f);
    private float alphaMul = 1f;
    private final Deque<Float> alphaStack = new ArrayDeque<Float>();

    private int width = 0, height = 0;

    public Canvas(BufferedImage img) {
        g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        width = img.getWidth();
        height = img.getHeight();
    }

    /* 배경화면 서비스가 표면 비트맵에 그릴 때 쓰는 생성자 */
    public Canvas(Bitmap bmp) {
        this(bmp.image());
    }

    /** 실제 Android Canvas 처럼 캔버스(표면) 크기를 알려 줍니다. */
    public int getWidth() { return width; }

    public int getHeight() { return height; }

    public void drawBitmap(Bitmap bmp, float x, float y, Paint paint) {
        if (bmp == null) return;
        Composite old = g.getComposite();
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alphaOf(paint) * alphaMul));
        g.drawImage(bmp.image(), Math.round(x), Math.round(y), null);
        g.setComposite(old);
    }

    public void drawBitmap(Bitmap bmp, Rect src, RectF dst, Paint paint) {
        if (bmp == null || dst == null) return;
        Composite old = g.getComposite();
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alphaOf(paint) * alphaMul));
        java.awt.image.BufferedImage img = bmp.image();
        if (src != null) {
            img = img.getSubimage(Math.max(0, src.left), Math.max(0, src.top),
                    Math.min(img.getWidth() - Math.max(0, src.left), Math.max(1, src.width())),
                    Math.min(img.getHeight() - Math.max(0, src.top), Math.max(1, src.height())));
        }
        g.drawImage(img, Math.round(dst.left), Math.round(dst.top),
                Math.round(dst.width()), Math.round(dst.height()), null);
        g.setComposite(old);
    }

    private static float alphaOf(Paint p) {
        if (p == null) return 1f;
        return Math.max(0f, Math.min(1f, p.alpha / 255f));
    }

    public Graphics2D awt() { return g; }

    public int save() {
        stack.push(g.getTransform());
        Shape cl = g.getClip();
        clips.push(cl == null ? NOCLIP : cl);
        alphaStack.push(alphaMul);
        return stack.size();
    }

    public void restore() {
        if (!stack.isEmpty()) g.setTransform(stack.pop());
        if (!clips.isEmpty()) g.setClip(clips.pop());
        if (!alphaStack.isEmpty()) alphaMul = alphaStack.pop();
    }

    public void translate(float dx, float dy) { g.translate(dx, dy); }

    public void rotate(float degrees) { g.rotate(Math.toRadians(degrees)); }

    public void scale(float sx, float sy) { g.scale(sx, sy); }

    public int saveLayerAlpha(float l, float t, float r, float b, int alpha) {
        stack.push(g.getTransform());
        Shape cl = g.getClip();
        clips.push(cl == null ? NOCLIP : cl);
        alphaStack.push(alphaMul);
        alphaMul *= (alpha / 255f);
        return stack.size();
    }

    public void clipRect(float l, float t, float r, float b) {
        g.clip(new Rectangle2D.Float(l, t, r - l, b - t));
    }

    public void clipRect(RectF r) { clipRect(r.left, r.top, r.right, r.bottom); }

    public void clipPath(Path p) { g.clip(p.toPath2D()); }

    public void drawColor(int color) {
        Shape old = g.getClip();
        g.setClip(null);
        g.setColor(new Color(color, true));
        g.fillRect(-100000, -100000, 200000, 200000);
        g.setClip(old);
    }

    public void drawLine(float x0, float y0, float x1, float y1, Paint paint) {
        Shape line = new Line2D.Float(x0, y0, x1, y1);
        paintShape(line, paint, false);
    }

    public void drawRect(float l, float t, float r, float b, Paint paint) {
        paintShape(new Rectangle2D.Float(l, t, r - l, b - t), paint, true);
    }

    public void drawRect(RectF rect, Paint paint) {
        paintShape(new Rectangle2D.Float(rect.left, rect.top, rect.width(), rect.height()), paint, true);
    }

    public void drawRoundRect(RectF rect, float rx, float ry, Paint paint) {
        paintShape(new RoundRectangle2D.Float(rect.left, rect.top, rect.width(), rect.height(),
                rx * 2f, ry * 2f), paint, true);
    }

    public void drawOval(RectF rect, Paint paint) {
        paintShape(new Ellipse2D.Float(rect.left, rect.top, rect.width(), rect.height()), paint, true);
    }

    public void drawCircle(float cx, float cy, float r, Paint paint) {
        paintShape(new Ellipse2D.Float(cx - r, cy - r, r * 2f, r * 2f), paint, true);
    }

    public void drawArc(RectF rect, float startAngle, float sweepAngle, boolean useCenter, Paint paint) {
        int type = useCenter ? Arc2D.PIE : Arc2D.OPEN;
        paintShape(new Arc2D.Float(rect.left, rect.top, rect.width(), rect.height(),
                startAngle, sweepAngle, type), paint, true);
    }

    public void drawPath(Path path, Paint paint) {
        paintShape(path.toPath2D(), paint, true);
    }

    public void drawText(String text, float x, float y, Paint paint) {
        g.setFont(new Font("SansSerif", paint.bold ? Font.BOLD : Font.PLAIN,
                Math.max(1, Math.round(paint.textSize))));
        g.setColor(withMul(colorOf(paint), alphaMul));
        int w = g.getFontMetrics().stringWidth(text);
        float dx = 0f;
        if (paint.align == Paint.Align.CENTER) dx = -w / 2f;
        else if (paint.align == Paint.Align.RIGHT) dx = -w;
        Shape old = g.getClip();
        g.setClip(g.getClip());
        g.drawString(text, x + dx, y);
        g.setClip(old);
    }

    /* ---------- 내부 ---------- */

    private void paintShape(Shape shape, Paint paint, boolean closed) {
        java.awt.Paint fillPaint = paintOf(paint);
        g.setPaint(fillPaint);
        if (paint.style == Paint.Style.FILL || paint.style == Paint.Style.FILL_AND_STROKE) {
            g.fill(shape);
        }
        if (paint.style == Paint.Style.STROKE || paint.style == Paint.Style.FILL_AND_STROKE) {
            float w = Math.max(0.35f, paint.strokeWidth);
            int cap = BasicStroke.CAP_ROUND;
            int join = paint.join == Paint.Join.ROUND ? BasicStroke.JOIN_ROUND
                    : (paint.join == Paint.Join.BEVEL ? BasicStroke.JOIN_BEVEL : BasicStroke.JOIN_MITER);
            g.setStroke(new BasicStroke(w, cap, join));
            /* 스트로크에 그라데이션이 걸려 있으면 채우기용 Paint 대신 선 색으로만 그립니다 */
            if (paint.shader != null && paint.style == Paint.Style.STROKE) {
                g.setPaint(fillPaint);
            }
            g.draw(shape);
            g.setStroke(new BasicStroke(1f));
        }
    }

    private java.awt.Paint paintOf(Paint p) {
        /* bm-v1.141.0 — Paint.setAlpha 와 saveLayerAlpha 가 **셰이더 색에도** 걸리도록 맞춥니다
         *  (softGlow 가 RadialGradient 대신 캐시된 셰이더 + setAlpha 로 알파를 줍니다) */
        float mul = (p.alpha / 255f) * alphaMul;
        if (p.shader instanceof LinearGradient) {
            LinearGradient lg = (LinearGradient) p.shader;
            return new java.awt.LinearGradientPaint(lg.x0, lg.y0, lg.x1, lg.y1,
                    fractions(lg.colors.length, lg.positions), colors(lg.colors, mul));
        }
        if (p.shader instanceof RadialGradient) {
            RadialGradient rg = (RadialGradient) p.shader;
            float[] fr = fractions(rg.colors.length, rg.positions);
            java.awt.Color[] cs = colors(rg.colors, mul);
            try {
                return new java.awt.RadialGradientPaint(
                        new java.awt.geom.Point2D.Float(rg.cx, rg.cy), Math.max(0.6f, rg.radius), fr, cs);
            } catch (RuntimeException e) {
                return cs[0];
            }
        }
        if (p.shader instanceof SweepGradient) {
            SweepGradient sg = (SweepGradient) p.shader;
            return conic(sg);
        }
        return colorOf(p);
    }

    private Color colorOf(Paint p) {
        return withMul(new Color(p.color, true), (p.alpha / 255f) * alphaMul);
    }

    private static Color withMul(Color c, float mul) {
        int a = Math.round(c.getAlpha() * mul);
        if (a < 0) a = 0;
        if (a > 255) a = 255;
        return new Color(c.getRed(), c.getGreen(), c.getBlue(), a);
    }

    private static float[] fractions(int n, float[] pos) {
        float[] f = new float[n];
        if (pos == null || pos.length != n) {
            for (int i = 0; i < n; i++) f[i] = i / (float) (n - 1);
        } else {
            for (int i = 0; i < n; i++) f[i] = Math.max(0f, Math.min(1f, pos[i]));
        }
        for (int i = 1; i < n; i++) if (f[i] <= f[i - 1]) f[i] = Math.min(1f, f[i - 1] + 0.0001f);
        return f;
    }

    private static Color[] colors(int[] argb, float mul) {
        Color[] out = new Color[argb.length];
        for (int i = 0; i < argb.length; i++) {
            Color c = new Color(argb[i], true);
            int a = Math.max(0, Math.min(255, Math.round(c.getAlpha() * mul)));
            out[i] = new Color(c.getRed(), c.getGreen(), c.getBlue(), a);
        }
        return out;
    }

    /* 원뿔 그라데이션 — 512px 텍스처로 근사 */
    private static java.awt.Paint conic(SweepGradient sg) {
        int n = 512;
        BufferedImage img = new BufferedImage(n, n, BufferedImage.TYPE_INT_ARGB);
        float rot = sg.localRotate == null ? 0f : sg.localRotate[0];
        for (int y = 0; y < n; y++) {
            for (int x = 0; x < n; x++) {
                double ang = Math.toDegrees(Math.atan2(y - n / 2.0, x - n / 2.0)) + rot;
                ang = ((ang % 360) + 360) % 360;
                img.setRGB(x, y, sample(sg.colors, (float) (ang / 360.0)));
            }
        }
        float r = Math.max(30f, Math.max(Math.abs(sg.cx), Math.abs(sg.cy)) + 60f);
        TexturePaint tp = new TexturePaint(img,
                new Rectangle2D.Float(sg.cx - r, sg.cy - r, r * 2f, r * 2f));
        return tp;
    }

    private static int sample(int[] colors, float t) {
        int n = colors.length;
        float pos = t * (n - 1);
        int i = (int) Math.floor(pos);
        if (i < 0) i = 0;
        if (i >= n - 1) return colors[n - 1];
        float f = pos - i;
        int a = colors[i], b = colors[i + 1];
        int aa = (a >>> 24) & 0xFF, ba = (b >>> 24) & 0xFF;
        int ar = (a >> 16) & 0xFF, br = (b >> 16) & 0xFF;
        int ag = (a >> 8) & 0xFF, bg = (b >> 8) & 0xFF;
        int ab = a & 0xFF, bb = b & 0xFF;
        int ra = (int) (aa + (ba - aa) * f), rr = (int) (ar + (br - ar) * f);
        int rg = (int) (ag + (bg - ag) * f), rb = (int) (ab + (bb - ab) * f);
        return (ra << 24) | (rr << 16) | (rg << 8) | rb;
    }
}
