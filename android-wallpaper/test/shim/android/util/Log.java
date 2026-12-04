package android.util;

/* 테스트 전용 — 로그를 표준 출력으로. 실기기 로그 문구를 테스트가 그대로 확인할 수 있습니다. */
public final class Log {

    public static boolean quiet = true;

    private Log() {}

    private static int print(String level, String tag, String msg, Throwable tr) {
        if (!quiet) System.out.println(level + "/" + tag + ": " + msg);
        if (tr != null && !quiet) tr.printStackTrace(System.out);
        return 0;
    }

    public static int d(String tag, String msg) { return print("D", tag, msg, null); }
    public static int i(String tag, String msg) { return print("I", tag, msg, null); }
    public static int w(String tag, String msg) { return print("W", tag, msg, null); }
    public static int w(String tag, String msg, Throwable tr) { return print("W", tag, msg, tr); }
    public static int e(String tag, String msg) { return print("E", tag, msg, null); }
    public static int e(String tag, String msg, Throwable tr) { return print("E", tag, msg, tr); }
}
