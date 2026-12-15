/*
 * App — 앱이 켜질 때 기록장(WpLog)이 쓸 폴더를 정해 둡니다 (v2 2026-12-15)
 *
 *  배경화면 서비스와 설정 화면이 **같은 기록 파일**을 보게 하려면 앱 시작 시점에 폴더를 알려 줘야 합니다.
 *  (서비스가 먼저 뜨는 경우에도 서비스 onCreate 에서 한 번 더 붙입니다.)
 */
package com.shuttlix.wallpaper;

import android.app.Application;

public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        try {
            WpLog.attach(getFilesDir());
            WpLog.step("app", "앱 시작 " + ShuttlixWallpaperService.BUILD);
        } catch (Throwable ignored) { }
    }
}
