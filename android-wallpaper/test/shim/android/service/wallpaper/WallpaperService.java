package android.service.wallpaper;

import android.content.Context;
import android.content.res.Resources;
import android.os.Bundle;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

/* 테스트 전용 — WallpaperService 대역.
 *  실기기에서 시스템이 부르는 순서(attach → onCreate → onSurfaceCreated → onSurfaceChanged →
 *  onVisibilityChanged → onSurfaceDestroyed → onDestroy)를 테스트가 그대로 흉내 낼 수 있게 했습니다. */
public abstract class WallpaperService extends Context {

    public abstract Engine onCreateEngine();

    public class Engine {

        private SurfaceHolder holder;

        /* 테스트가 시스템 역할을 대신하기 위한 연결점 */
        public void attach(SurfaceHolder h) {
            holder = h;
        }

        public SurfaceHolder getSurfaceHolder() {
            return holder;
        }

        public Resources getResources() {
            return WallpaperService.this.getResources();
        }

        public Context getContext() {
            return WallpaperService.this;
        }

        public void setTouchEventsEnabled(boolean enabled) {
        }

        public void setOffsetNotificationsEnabled(boolean enabled) {
        }

        public void onCreate(SurfaceHolder surfaceHolder) {
        }

        public void onDestroy() {
        }

        public void onVisibilityChanged(boolean visible) {
        }

        public void onSurfaceCreated(SurfaceHolder surfaceHolder) {
        }

        public void onSurfaceChanged(SurfaceHolder surfaceHolder, int format, int width, int height) {
        }

        public void onSurfaceRedrawNeeded(SurfaceHolder surfaceHolder) {
        }

        public void onSurfaceDestroyed(SurfaceHolder surfaceHolder) {
        }

        public void onOffsetsChanged(float xOffset, float yOffset, float xOffsetStep,
                                     float yOffsetStep, int xPixelOffset, int yPixelOffset) {
        }

        public void onTouchEvent(MotionEvent event) {
        }

        public Bundle onCommand(String action, int x, int y, int z, Bundle extras,
                                boolean resultRequested) {
            return null;
        }
    }
}
