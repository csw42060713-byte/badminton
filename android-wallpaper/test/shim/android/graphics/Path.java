package android.graphics;

import java.awt.geom.Path2D;
import java.util.ArrayList;
import java.util.List;

/* 테스트 전용 — moveTo/lineTo/quadTo/close/addOval 만 지원 */
public class Path {

    public enum Direction { CW, CCW }

    public static class Seg {
        public final int kind;          /* 0 move, 1 line, 2 quad, 3 close */
        public final float[] v;
        public Seg(int k, float... v) { kind = k; this.v = v; }
    }

    public final List<Seg> segs = new ArrayList<Seg>();

    public void reset() { segs.clear(); }

    public boolean isEmpty() { return segs.isEmpty(); }

    public void moveTo(float x, float y) { segs.add(new Seg(0, x, y)); }

    public void lineTo(float x, float y) { segs.add(new Seg(1, x, y)); }

    public void quadTo(float x1, float y1, float x2, float y2) { segs.add(new Seg(2, x1, y1, x2, y2)); }

    public void cubicTo(float x1, float y1, float x2, float y2, float x3, float y3) {
        segs.add(new Seg(4, x1, y1, x2, y2, x3, y3));
    }

    public void close() { segs.add(new Seg(3)); }

    public void addOval(RectF r, Direction d) {
        /* 타원을 4개의 3차 베지어 대신 32점 폴리곤으로 */
        int n = 48;
        for (int i = 0; i < n; i++) {
            double a = Math.PI * 2 * i / n;
            float x = r.centerX() + (float) Math.cos(a) * r.width() / 2f;
            float y = r.centerY() + (float) Math.sin(a) * r.height() / 2f;
            if (i == 0) moveTo(x, y); else lineTo(x, y);
        }
        close();
    }

    public void addCircle(float cx, float cy, float radius, Direction d) {
        addOval(new RectF(cx - radius, cy - radius, cx + radius, cy + radius), d);
    }

    public Path2D.Float toPath2D() {
        Path2D.Float p = new Path2D.Float();
        for (Seg s : segs) {
            switch (s.kind) {
                case 0: p.moveTo(s.v[0], s.v[1]); break;
                case 1: p.lineTo(s.v[0], s.v[1]); break;
                case 2: p.quadTo(s.v[0], s.v[1], s.v[2], s.v[3]); break;
                case 4: p.curveTo(s.v[0], s.v[1], s.v[2], s.v[3], s.v[4], s.v[5]); break;
                default: p.closePath(); break;
            }
        }
        return p;
    }
}
