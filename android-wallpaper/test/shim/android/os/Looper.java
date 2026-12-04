package android.os;

import java.util.ArrayList;

/* 테스트 전용 — Android Looper 의 대역.
 *
 *  배경화면 서비스는 메인 Looper 에 프레임을 예약합니다(post/postDelayed).
 *  기기 없이 그 흐름을 그대로 돌리기 위해 **가상 시계**를 둡니다:
 *    · Looper.now()            — 가상 시각(ms)
 *    · Looper.pumpUntil(ms, n) — 그 시각까지 예약된 작업을 시간 순서대로 실행
 *  덕분에 "첫 프레임이 게시되는가", "20fps 로 도는가"를 실제로 셀 수 있습니다. */
public final class Looper {

    private static final Looper MAIN = new Looper();

    private static final class Task {
        long when;
        long seq;
        Runnable r;
    }

    private static final ArrayList<Task> QUEUE = new ArrayList<Task>();
    private static long now = 0L;
    private static long seq = 0L;

    private Looper() {
    }

    public static Looper getMainLooper() {
        return MAIN;
    }

    public static Looper myLooper() {
        return MAIN;
    }

    /* ---------- 가상 시계 ---------- */
    public static long now() {
        return now;
    }

    public static void advanceTo(long t) {
        if (t > now) now = t;
    }

    /* ---------- 예약 ---------- */
    public static void schedule(Runnable r, long delayMs) {
        if (r == null) return;
        Task t = new Task();
        t.when = now + Math.max(0L, delayMs);
        t.seq = seq++;
        t.r = r;
        QUEUE.add(t);
    }

    public static void remove(Runnable r) {
        for (int i = QUEUE.size() - 1; i >= 0; i--) {
            if (QUEUE.get(i).r == r) QUEUE.remove(i);
        }
    }

    public static void clear() {
        QUEUE.clear();
    }

    public static int pending() {
        return QUEUE.size();
    }

    public static void reset() {
        QUEUE.clear();
        now = 0L;
        seq = 0L;
    }

    /** untilMs 까지 예약된 작업을 실행합니다. 실행한 작업 수를 돌려줍니다. */
    public static int pumpUntil(long untilMs, int maxTasks) {
        int done = 0;
        while (done < maxTasks) {
            Task next = null;
            for (int i = 0; i < QUEUE.size(); i++) {
                Task t = QUEUE.get(i);
                if (t.when > untilMs) continue;
                if (next == null || t.when < next.when
                        || (t.when == next.when && t.seq < next.seq)) {
                    next = t;
                }
            }
            if (next == null) break;
            QUEUE.remove(next);
            if (next.when > now) now = next.when;
            next.r.run();
            done++;
        }
        if (untilMs > now) now = untilMs;
        return done;
    }

    public static int pump(long ms, int maxTasks) {
        return pumpUntil(now + ms, maxTasks);
    }
}
