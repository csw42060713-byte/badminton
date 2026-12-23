/*
 * RacketPreview — 설정 화면 안의 미리보기 (v2 2026-12-15)
 *
 *  바탕화면 서비스와 **같은 RacketScene** 을 씁니다. 그래서 여기서 보는 모습(거트 마모·끊김 포함)이
 *  홈 화면에 그대로 뜹니다. 터치하면 바탕화면과 똑같이 스매시/돌리기가 나갑니다.
 */
package com.shuttlix.wallpaper;

import android.content.Context;
import android.graphics.Canvas;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;

public class RacketPreview extends View {

    private final Handler handler = new Handler(Looper.getMainLooper());
    private RacketScene scene;
    private StringLife life;
    private long lastAt;
    private boolean running;

    private final Runnable loop = new Runnable() {
        @Override public void run() {
            if (!running) return;
            long now = SystemClock.uptimeMillis();
            float dt = lastAt == 0L ? 0.016f : Math.min(0.05f, (now - lastAt) / 1000f);
            lastAt = now;
            if (scene != null) scene.advance(dt);
            invalidate();
            boolean hot = scene != null && (scene.motion().active() || scene.breakImpactActive());
            handler.postDelayed(this, hot ? 33L : 72L);
        }
    };

    public RacketPreview(Context ctx, RacketScene scene, StringLife life) {
        super(ctx);
        this.scene = scene;
        this.life = life;
        setBackgroundColor(0xFF070B0F);
    }

    public RacketScene scene() { return scene; }

    public void setLife(StringLife l) { life = l; invalidate(); }

    /** 끊김 임팩트를 미리보기에서 즉시 재생 (설정 화면 「지금 끊어진 모습 보기」) */
    public void triggerBreakImpact() {
        if (scene != null) scene.triggerStringBreak();
        lastAt = 0L;
        invalidate();
    }

    public void setScene(RacketScene s) {
        scene = s;
        invalidate();
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        running = true;
        lastAt = 0L;
        handler.post(loop);
    }

    @Override
    protected void onDetachedFromWindow() {
        running = false;
        handler.removeCallbacks(loop);
        super.onDetachedFromWindow();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        if (scene == null) {
            canvas.drawColor(0xFF070B0F);
            return;
        }
        try {
            scene.setDensity(getResources().getDisplayMetrics().density);
            scene.draw(canvas, getWidth(), getHeight(), 0.5f, life,
                    System.currentTimeMillis(), 1f / 30f);
        } catch (Throwable t) {
            WpLog.e("preview", "미리보기 그리기 실패", t);
            ShuttlixWallpaperService.safeFrameOn(canvas, t);
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        if (event.getActionMasked() == MotionEvent.ACTION_DOWN && scene != null) {
            try {
                String tap = Store.tap(getContext());
                boolean spin = WallpaperConfig.TAP_SPIN.equals(tap)
                        || (WallpaperConfig.TAP_BOTH.equals(tap) && scene.motion().taps() % 2 != 0);
                scene.motion().setViewport(Math.max(1, getWidth()), Math.max(1, getHeight()),
                        getResources().getDisplayMetrics().density);
                scene.motion().start(spin ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH,
                        scene.config(), getWidth() * 0.5f, getHeight() * 0.42f);
                lastAt = 0L;
                invalidate();
            } catch (Throwable t) {
                WpLog.e("preview", "미리보기 터치 실패", t);
            }
        }
        return true;
    }
}
