package android.view;

import android.graphics.Canvas;

/* 테스트 전용 — SurfaceHolder 대역. lock/unlock 횟수를 세어 "프레임이 실제로 게시됐는지" 확인합니다. */
public interface SurfaceHolder {

    Canvas lockCanvas();

    Canvas lockHardwareCanvas();

    void unlockCanvasAndPost(Canvas canvas);
}
