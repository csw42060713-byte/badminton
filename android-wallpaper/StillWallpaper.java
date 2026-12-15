/*
 * StillWallpaper — 라이브가 안 되는 폰을 위한 '정지 사진' 우회로 (v2 2026-12-15)
 *
 *  배경화면 엔진을 거치지 않고 WallpaperManager.setBitmap 으로 한 장을 직접 넣습니다.
 *  엔진이 표면을 못 받는 기기에서도 내 라켓이 홈 화면에 **반드시** 보이게 하는 마지막 길입니다.
 *  (움직이지 않으므로 거트 끊김도 그림에 그대로 담아 굽습니다.)
 */
package com.shuttlix.wallpaper;

import android.app.Activity;
import android.app.WallpaperManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.util.DisplayMetrics;
import android.widget.Toast;

public final class StillWallpaper {

    private static final long MAX_PIXELS = 4000000L;

    private StillWallpaper() { }

    /** 지금 화면 크기로 한 장을 그려 홈 화면(과 잠금 화면)에 넣습니다. 성공하면 true */
    public static boolean apply(Activity act, RacketScene scene, StringLife life) {
        if (act == null || scene == null) return false;
        Bitmap bmp = null;
        try {
            DisplayMetrics dm = act.getResources().getDisplayMetrics();
            int w = Math.max(360, dm.widthPixels);
            int h = Math.max(640, dm.heightPixels);
            /* 너무 큰 화면은 비율을 지켜 줄입니다(메모리 보호) */
            if ((long) w * (long) h > MAX_PIXELS) {
                double k = Math.sqrt((double) MAX_PIXELS / ((double) w * (double) h));
                w = (int) (w * k);
                h = (int) (h * k);
            }
            bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bmp);
            scene.setDensity(dm.density);
            scene.draw(c, w, h, 0.5f, life, System.currentTimeMillis(), 1f / 30f);

            WallpaperManager wm = WallpaperManager.getInstance(act);
            boolean ok = true;
            try {
                wm.setBitmap(bmp, null, true,
                        WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
            } catch (Throwable newer) {
                wm.setBitmap(bmp);
            }
            WpLog.step("still", "정지 배경화면 적용 " + w + "x" + h + " → " + ok);
            Toast.makeText(act, "홈 화면에 정지 사진으로 넣었어요 (움직이지 않는 사진)", Toast.LENGTH_LONG).show();
            return ok;
        } catch (Throwable t) {
            WpLog.e("still", "정지 배경화면 실패", t);
            Toast.makeText(act, "정지 사진도 넣지 못했어요 — 설정 화면의 '기록 복사'를 보내 주세요",
                    Toast.LENGTH_LONG).show();
            return false;
        } finally {
            if (bmp != null && !bmp.isRecycled()) bmp.recycle();
        }
    }
}
