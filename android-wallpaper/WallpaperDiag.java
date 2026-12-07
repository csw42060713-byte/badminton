/*
 * WallpaperDiag — 바탕화면 '진단 화면' 화가 (APK v13)
 *
 *  검은 화면 대신 **원인을 글씨로** 그리는 곳입니다.
 *  서비스(RacketEngine) · 엔진 생성 실패(DiagnosticEngine) · PC 렌더 시험(RenderWallpaperDiag)이
 *  모두 이 한 곳을 씁니다 — 그래서 '실기기에서 보이는 글씨'와 'PC 에서 확인한 그림'이 같습니다.
 *
 *  그리는 것
 *   · 배경 #0B0D10 + 위쪽 노란 띠
 *   · 노란 제목(굵게) — "렌더 예외 · render" / "첫 프레임이 게시되지 않았습니다"
 *   · 흰 본문 — 단계 · 예외 클래스: 메시지 · 스택 첫 3줄 · 표면 크기 · 게시 수
 *   · 회색 안내 — "이 화면을 캡처해서 보내 주시면 원인을 바로 고칠 수 있어요."
 *
 *  글자는 화면 폭에 맞춰 줄바꿈하고, 한 단어가 폭보다 길면 글자 단위로 쪼갭니다.
 *  (긴 클래스 이름·경로가 화면 밖으로 나가 잘리지 않게)
 */
package io.github.csw42060713_byte.badminton;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class WallpaperDiag {

    private WallpaperDiag() {
    }

    /** 예외 → "클래스: 메시지" 한 줄 */
    public static String describe(Throwable t) {
        if (t == null) return "(null)";
        String m = t.getMessage();
        return t.getClass().getName() + (m == null ? "" : ": " + m);
    }

    /** 예외 스택 첫 n줄 */
    public static String[] stackOf(Throwable t, int n) {
        if (t == null) return null;
        StackTraceElement[] e = t.getStackTrace();
        if (e == null) return null;
        int k = Math.min(n, e.length);
        String[] out = new String[k];
        for (int i = 0; i < k; i++) out[i] = "  at " + e[i].toString();
        return out;
    }

    public static String seconds(long ms) {
        return String.format(Locale.US, "%.1f", ms / 1000f);
    }

    /**
     * 진단 화면 한 장.
     *
     * @param c       잠근 캔버스
     * @param density 화면 밀도 (글자 크기 기준)
     * @param title   노란 제목
     * @param body    흰 본문(여러 줄)
     */
    public static void paint(Canvas c, float density, String title, String body) {
        int cw, ch;
        try {
            cw = c.getWidth();
            ch = c.getHeight();
        } catch (Throwable ignored) {
            return;
        }
        if (cw <= 0 || ch <= 0) return;
        float d = density > 0f ? density : 2f;

        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.FILL);
        p.setColor(0xFF0B0D10);
        c.drawRect(0f, 0f, cw, ch, p);

        /* 위쪽 노란 띠 — '검정 화면'이 아니라 '진단 화면'임을 한눈에 */
        p.setColor(0xFFFFD400);
        c.drawRect(0f, 0f, cw, Math.max(3f, 4f * d), p);

        float left = Math.max(14f * d, cw * 0.055f);
        float maxW = cw - left * 2f;
        float y = Math.max(3f, 4f * d) + 34f * d;

        p.setTypeface(Typeface.DEFAULT_BOLD);
        p.setTextSize(13f * d);
        p.setColor(0xFFFFD400);
        y = drawWrapped(c, title == null ? "" : title, left, y, maxW, 18f * d, p);

        y += 10f * d;
        p.setTypeface(Typeface.DEFAULT);
        p.setTextSize(11f * d);
        p.setColor(0xFFFFFFFF);
        y = drawWrapped(c, body == null ? "" : body, left, y, maxW, 15.5f * d, p);

        y += 16f * d;
        p.setTextSize(9.5f * d);
        p.setColor(0xFF8FA3B0);
        drawWrapped(c, "이 화면을 캡처해서 보내 주시면 원인을 바로 고칠 수 있어요.",
                left, y, maxW, 13f * d, p);
    }

    /** 아래쪽 한 줄 띠 — watchdog 에서 회복했을 때만 잠깐 남깁니다. */
    public static void paintRecoverNote(Canvas c, float density, int w, int h,
                                        String line1, String line2) {
        if (w <= 0 || h <= 0) return;
        float d = density > 0f ? density : 2f;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.FILL);
        p.setColor(0xCC0B0D10);
        float top = h - 74f * d;
        c.drawRect(0f, top, w, h, p);
        p.setColor(0xFFFFD400);
        c.drawRect(0f, top, w, top + Math.max(2f, 2f * d), p);
        p.setTextSize(10f * d);
        p.setColor(0xFFFFFFFF);
        c.drawText(line1 == null ? "" : line1, 14f * d, top + 20f * d, p);
        p.setTextSize(9f * d);
        p.setColor(0xFF8FA3B0);
        c.drawText(line2 == null ? "" : line2, 14f * d, top + 38f * d, p);
    }

    private static float drawWrapped(Canvas c, String text, float left, float y,
                                     float maxW, float lineH, Paint p) {
        List<String> lines = wrap(text, p, maxW);
        for (int i = 0; i < lines.size(); i++) {
            c.drawText(lines.get(i), left, y, p);
            y += lineH;
        }
        return y;
    }

    static List<String> wrap(String text, Paint p, float maxW) {
        List<String> out = new ArrayList<String>();
        if (text == null || text.length() == 0) return out;
        String[] rows = text.split("\n", -1);
        for (int r = 0; r < rows.length; r++) {
            String line = rows[r];
            if (line.length() == 0) {
                out.add("");
                continue;
            }
            StringBuilder cur = new StringBuilder();
            int i = 0;
            while (i < line.length()) {
                int j = i;
                while (j < line.length() && line.charAt(j) != ' ') j++;
                if (j < line.length()) j++;      /* 공백 포함 */
                String word = line.substring(i, j);
                String trial = cur.length() == 0 ? word : cur.toString() + word;
                if (cur.length() == 0 || p.measureText(trial) <= maxW) {
                    cur.setLength(0);
                    cur.append(trial);
                } else {
                    out.add(cur.toString());
                    cur.setLength(0);
                    cur.append(word);
                }
                if (cur.length() > 0 && p.measureText(cur.toString()) > maxW) {
                    String s = cur.toString();
                    cur.setLength(0);
                    for (int k = 0; k < s.length(); k++) {
                        String trial2 = cur.toString() + s.charAt(k);
                        if (cur.length() > 0 && p.measureText(trial2) > maxW) {
                            out.add(cur.toString());
                            cur.setLength(0);
                        }
                        cur.append(s.charAt(k));
                    }
                }
                i = j;
            }
            out.add(cur.toString());
        }
        return out;
    }
}
