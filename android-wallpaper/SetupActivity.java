/*
 * SetupActivity — 셔틀릭스 앱이 보낸 라켓을 받는 문 (v2 2026-12-15)
 *
 *  받는 주소
 *   · shuttlixwp://wallpaper?c=<라켓 JSON>&tap=smash|spin|both&choose=1
 *   · intent://wallpaper?c=...#Intent;scheme=shuttlixwp;package=com.shuttlix.wallpaper;end
 *
 *  받은 라켓을 저장하고, ① OS 라이브 배경화면 선택창(우리 배경화면이 미리 선택된 상태)을 열고
 *  ② 그게 막히면 ③ 우리 설정 화면으로 물러납니다 — 막다른 길을 만들지 않습니다.
 *  화면은 translucent(투명)라 사용자에게는 '바로 배경화면 선택창'이 뜬 것처럼 보입니다.
 */
package com.shuttlix.wallpaper;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

public class SetupActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            handle(getIntent());
        } catch (Throwable t) {
            WpLog.e("setup", "라켓 받기 실패 — 설정 화면으로", t);
            openSettings(true);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        try {
            handle(intent);
        } catch (Throwable t) {
            WpLog.e("setup", "라켓 받기 실패(2) — 설정 화면으로", t);
            openSettings(true);
        }
    }

    private void handle(Intent intent) {
        if (intent == null) {
            openSettings(true);
            return;
        }
        Uri data = intent.getData();
        String json = intent.getStringExtra("c");
        String tap = intent.getStringExtra("tap");
        boolean choose = intent.getBooleanExtra("choose", false);
        boolean openSettingsDirectly = false;

        if (data != null) {
            try {
                if (json == null) json = data.getQueryParameter("c");
                if (tap == null) tap = data.getQueryParameter("tap");
                if ("1".equals(data.getQueryParameter("choose"))) choose = true;
                if ("settings".equals(data.getQueryParameter("open"))) openSettingsDirectly = true;
            } catch (Throwable t) {
                WpLog.e("setup", "주소 읽기 실패", t);
            }
        }

        if (json != null && json.length() > 0) {
            WallpaperConfig parsed = WallpaperConfig.parse(json);
            Store.saveCfgJson(this, json);
            WpLog.step("setup", "앱에서 받은 라켓 저장 — 바디 " + parsed.body + " · 프레임 "
                    + parsed.frame + " · 거트 " + parsed.string + " (" + json.length() + "자)");
            if (tap != null && tap.length() > 0) Store.setTap(this, tap);
            Toast.makeText(this, "셔틀릭스에서 꾸민 라켓을 받았어요", Toast.LENGTH_SHORT).show();
        }

        if (openSettingsDirectly) {
            openSettings(choose);
            return;
        }
        openChooser(choose);
    }

    /** ① OS 라이브 배경화면 선택창 — 우리 배경화면이 미리 선택돼 있습니다 */
    private void openChooser(boolean choose) {
        try {
            Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
            i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    new ComponentName(this, ShuttlixWallpaperService.class));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            WpLog.step("setup", "라이브 배경화면 선택창 열기");
            finish();
            return;
        } catch (Throwable t) {
            WpLog.e("setup", "CHANGE_LIVE_WALLPAPER 실패", t);
        }
        try {
            Intent i = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            WpLog.step("setup", "라이브 배경화면 목록 열기");
            finish();
            return;
        } catch (Throwable t) {
            WpLog.e("setup", "LIVE_WALLPAPER_CHOOSER 실패", t);
        }
        /* ③ 마지막 — 우리 설정 화면(거기서 '홈 화면에 적용'을 누를 수 있습니다) */
        openSettings(choose);
    }

    private void openSettings(boolean choose) {
        try {
            Intent i = new Intent(this, SettingsActivity.class);
            i.putExtra(SettingsActivity.EXTRA_APPLY, true);
            i.putExtra(SettingsActivity.EXTRA_CHOOSE, choose);
            startActivity(i);
        } catch (Throwable t) {
            WpLog.e("setup", "설정 화면도 못 열었습니다", t);
        }
        finish();
    }
}
