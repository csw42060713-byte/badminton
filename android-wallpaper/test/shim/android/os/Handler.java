package android.os;

/* 테스트 전용 — Handler 의 대역. 예약은 Looper 의 가상 시계로 넘깁니다. */
public class Handler {

    public Handler() {
    }

    public Handler(Looper looper) {
    }

    public Looper getLooper() {
        return Looper.getMainLooper();
    }

    public boolean post(Runnable r) {
        Looper.schedule(r, 0L);
        return true;
    }

    public boolean postDelayed(Runnable r, long delayMs) {
        Looper.schedule(r, delayMs);
        return true;
    }

    public void removeCallbacks(Runnable r) {
        Looper.remove(r);
    }

    public void removeCallbacksAndMessages(Object token) {
        if (token == null) Looper.clear();
    }
}
