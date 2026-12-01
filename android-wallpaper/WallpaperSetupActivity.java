/*
 * WallpaperSetupActivity — 웹앱의 '📱 폰 바탕화면으로 설정하기' 를 받는 문
 *
 *  웹앱은 세 가지 길로 부릅니다.
 *    ① 네이티브 브리지(WebView) — 자바스크립트가 setWallpaperConfig 를 부르면 여기로 인텐트
 *    ② 딥링크 — intent://wallpaper?c=<설정 JSON>#Intent;scheme=shuttlix;package=… (첫 번째 길)
 *       커스텀 스킴 shuttlix://wallpaper?c=<설정 JSON> 은 두 번째 길입니다 (bm-v1.122.0)
 *    ③ 배경화면 선택창을 그냥 열기 — 설정값 없이 불려도 동작
 *
 *  bm-v1.117.0 — 승우 님 실기기 제보 반영
 *   · choose=1 : 이미 셔틀릭스 배경화면이 떠 있어도 무조건 '홈 화면 / 홈 화면 및 잠금 화면'을
 *     다시 고르는 창을 엽니다. (잠금/홈을 바꾸는 버튼이 없던 문제)
 *   · tap=smash|spin|both : 터치 동작을 함께 저장합니다.
 *   · onNewIntent + singleTop : 앱이 이미 떠 있어도 새 설정을 놓치지 않습니다.
 *   · 설정이 와 있으면 값만 정리해서(commit) 저장한 뒤 창을 엽니다 — 색이 안 바뀌던 문제.
 */
package io.github.csw42060713_byte.badminton;

import android.app.Activity;
import android.app.WallpaperInfo;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

public class WallpaperSetupActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handle(getIntent());
    }

    /* singleTop 으로 다시 불릴 때 — onCreate 를 건너뛰므로 여기서 같은 처리를 합니다 */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handle(intent);
    }

    private void handle(Intent intent) {
        String json = null;
        String tap = null;
        boolean choose = false;

        Uri data = intent == null ? null : intent.getData();
        if (data != null) {
            json = data.getQueryParameter("c");
            if (json == null) json = data.getQueryParameter("config");
            tap = data.getQueryParameter("tap");
            if (tap == null) tap = data.getQueryParameter("tapAction");
            choose = truthy(data.getQueryParameter("choose")) || truthy(data.getQueryParameter("pick"));
            /* shuttlix://wallpaper?open=settings — 앱 안 설정 화면을 바로 엽니다 */
            if ("settings".equals(data.getQueryParameter("open"))) {
                String t2 = tap;
                if (t2 != null) WallpaperStore.saveTap(this, t2);
                startActivity(new Intent(this, WallpaperSettingsActivity.class)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                finish();
                return;
            }
        }
        if (intent != null) {
            if (json == null) {
                json = intent.getStringExtra("shuttlix_config");
                if (json == null) json = intent.getStringExtra("config");
            }
            if (tap == null) tap = intent.getStringExtra("tap");
            if (!choose) choose = intent.getBooleanExtra("choose", false);
        }

        /* 설정이 왔으면 정리해서 저장 — 웹 JSON 을 그대로 넣지 않고 한 번 파싱해 값만 남깁니다 */
        if (json != null && json.length() > 0) {
            WallpaperConfig cfg = WallpaperConfig.parse(json);
            if (tap != null) cfg.tapAction = WallpaperConfig.tapOf(tap);
            WallpaperStore.saveConfig(this, cfg);
        } else if (tap != null) {
            WallpaperStore.saveTap(this, tap);
        }
        boolean hasConfig = json != null && json.length() > 0;

        if (!choose && isAlreadyWallpaper()) {
            /* 이미 셔틀릭스 배경화면이 떠 있으면 색·동작만 바꿔 주고 끝냅니다
             * (배경화면이 SharedPreferences 를 지켜보고 있어 바로 다시 그립니다) */
            if (hasConfig || tap != null) {
                Toast.makeText(this, "바탕화면 라켓을 바꿨어요", Toast.LENGTH_SHORT).show();
            }
            finish();
            return;
        }

        openLiveWallpaperChooser();
        finish();
    }

    private static boolean truthy(String v) {
        if (v == null) return false;
        String s = v.trim();
        return "1".equals(s) || "true".equalsIgnoreCase(s) || "yes".equalsIgnoreCase(s) || "on".equals(s);
    }

    /* 지금 떠 있는 라이브 배경화면이 우리 서비스인가? */
    private boolean isAlreadyWallpaper() {
        try {
            WallpaperManager wm = WallpaperManager.getInstance(this);
            WallpaperInfo info = wm.getWallpaperInfo();
            if (info == null) return false;
            ComponentName cn = new ComponentName(this, ShuttlixWallpaperService.class);
            return getPackageName().equals(info.getPackageName())
                    && cn.getClassName().equals(info.getServiceName());
        } catch (RuntimeException e) {
            return false;
        }
    }

    /* 홈 화면 / 홈 화면 및 잠금 화면 — 두 가지를 고르는 안드로이드 기본 창을 엽니다 */
    private void openLiveWallpaperChooser() {
        ComponentName service = new ComponentName(this, ShuttlixWallpaperService.class);
        Intent change = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        change.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, service);
        change.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(change);
            return;
        } catch (RuntimeException ignored) {
            /* 일부 기기(예: 삼성 일부 모델)는 위 액션이 없습니다 — 전체 목록으로 물러납니다 */
        }

        Intent chooser = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(chooser);
        } catch (RuntimeException ignored) {
            /* 배경화면 선택창도 없으면 조용히 끝냅니다 — 사용자는 폰 설정에서 고를 수 있습니다 */
        }
    }
}
