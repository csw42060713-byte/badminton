/*
 * WpLog — 바탕화면 엔진이 겪은 일을 남기는 작은 기록장 (v2 2026-12-15)
 *
 *  왜 필요한가: 검은 화면은 '아무 일도 안 일어난' 상태라 화면에도 안 남습니다.
 *  그래서 엔진이 시작했는지·표면을 받았는지·몇 장 그렸는지를 앱 폴더의 파일에 남기고,
 *  설정 화면에서 **그대로 복사**할 수 있게 합니다. 화면이 검어도 원인이 사라지지 않습니다.
 *
 *  · 안드로이드 로그(Logcat)는 사용자가 볼 수 없으므로 쓰지 않습니다.
 *  · 파일은 앱 전용 폴더(files/wallpaper.log)이고 최근 200줄만 남깁니다.
 */
package com.shuttlix.wallpaper;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public final class WpLog {

    public static final String FILE = "wallpaper.log";
    private static final int MAX_LINES = 200;
    private static final int MAX_READ = 12000;

    private static File dir;

    private WpLog() { }

    /** Application/서비스가 한 번 정해 줍니다(설정 화면도 같은 폴더를 봅니다). */
    public static void attach(File filesDir) {
        dir = filesDir;
    }

    public static synchronized void step(String tag, String msg) {
        write("·", tag, msg);
    }

    public static synchronized void e(String tag, String msg, Throwable t) {
        StringBuilder b = new StringBuilder(msg == null ? "" : msg);
        if (t != null) {
            b.append(" [").append(t.getClass().getSimpleName());
            if (t.getMessage() != null) b.append(": ").append(t.getMessage());
            b.append(']');
            StackTraceElement[] st = t.getStackTrace();
            for (int i = 0; i < st.length && i < 3; i++) b.append("\n    ").append(st[i]);
        }
        write("!", tag, b.toString());
    }

    private static void write(String mark, String tag, String msg) {
        File f = file();
        if (f == null) return;
        String line = new SimpleDateFormat("MM-dd HH:mm:ss", Locale.KOREA).format(new Date())
                + " " + mark + " " + (tag == null ? "" : tag) + " | " + msg + "\n";
        FileOutputStream out = null;
        try {
            out = new FileOutputStream(f, true);
            out.write(line.getBytes("UTF-8"));
            out.flush();
        } catch (Throwable ignored) {
            /* 기록 실패로 배경화면이 멈추면 안 됩니다 */
        } finally {
            if (out != null) try { out.close(); } catch (IOException ignored) { }
        }
        trim(f);
    }

    private static void trim(File f) {
        try {
            if (f.length() < 60000L) return;
            RandomAccessFile raf = new RandomAccessFile(f, "r");
            long len = raf.length();
            raf.seek(Math.max(0L, len - 30000L));
            byte[] buf = new byte[(int) (len - raf.getFilePointer())];
            raf.readFully(buf);
            raf.close();
            String all = new String(buf, "UTF-8");
            int cut = all.indexOf('\n');
            if (cut >= 0) all = all.substring(cut + 1);
            FileOutputStream out = new FileOutputStream(f, false);
            out.write(all.getBytes("UTF-8"));
            out.close();
        } catch (Throwable ignored) { }
    }

    public static File file() {
        File d = dir;
        if (d == null) return null;
        try {
            if (!d.exists()) d.mkdirs();
            return new File(d, FILE);
        } catch (Throwable t) {
            return null;
        }
    }

    /** 설정 화면에 보여 줄 최근 기록 */
    public static String read() {
        File f = file();
        if (f == null || !f.exists()) return "(기록 없음 — 배경화면을 아직 적용하지 않았어요)";
        try {
            byte[] all = new byte[(int) Math.min(f.length(), MAX_READ)];
            java.io.FileInputStream in = new java.io.FileInputStream(f);
            int n = in.read(all);
            in.close();
            String s = new String(all, 0, Math.max(0, n), "UTF-8");
            /* 최근 MAX_LINES 줄만 */
            String[] lines = s.split("\n");
            if (lines.length > MAX_LINES) {
                StringBuilder b = new StringBuilder();
                for (int i = lines.length - MAX_LINES; i < lines.length; i++) b.append(lines[i]).append('\n');
                s = b.toString();
            }
            return s.length() == 0 ? "(기록 없음)" : s;
        } catch (Throwable t) {
            return "(기록을 읽지 못했어요: " + t.getClass().getSimpleName() + ")";
        }
    }

    public static synchronized void clear() {
        File f = file();
        if (f == null) return;
        try { new FileOutputStream(f, false).close(); } catch (Throwable ignored) { }
    }
}
