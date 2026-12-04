package android.content.res;

import android.util.DisplayMetrics;

/* 테스트 전용 */
public class Resources {
    private final DisplayMetrics metrics = new DisplayMetrics();

    public DisplayMetrics getDisplayMetrics() {
        return metrics;
    }
}
