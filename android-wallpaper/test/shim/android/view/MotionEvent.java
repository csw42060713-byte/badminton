package android.view;

/* 테스트 전용 — 터치 이벤트 대역 */
public class MotionEvent {

    public static final int ACTION_DOWN = 0;
    public static final int ACTION_UP = 1;
    public static final int ACTION_MOVE = 2;
    public static final int ACTION_POINTER_DOWN = 5;

    private final int action;
    private final float x, y;

    public MotionEvent(int action, float x, float y) {
        this.action = action;
        this.x = x;
        this.y = y;
    }

    public int getActionMasked() { return action; }

    public float getX() { return x; }

    public float getY() { return y; }
}
