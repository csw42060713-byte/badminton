package android.os;

/* 테스트 전용 — 실제 시간 대신 Looper 의 가상 시계를 씁니다. */
public final class SystemClock {
    private SystemClock() {}

    public static long uptimeMillis() {
        return Looper.now();
    }

    public static void sleep(long ms) {
        Looper.advanceTo(Looper.now() + ms);
    }
}
