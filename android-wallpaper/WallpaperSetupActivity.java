/*
 * WallpaperSetupActivity — 웹앱의 '📱 폰 바탕화면으로 설정하기' 를 받는 문
 *
 *  웹앱은 세 가지 길로 부릅니다.
 *    ① 네이티브 브리지(WebView) — 자바스크립트가 setWallpaperConfig 를 부르면 여기로 인텐트
 *    ② 딥링크 — shuttlix://wallpaper?c=<설정 JSON>  (크롬·TWA 에서 그대로 열립니다)
 *    ③ 배경화면 선택창을 그냥 열기 — 설정값 없이 불려도 동작
 *
 *  bm-v1.121.0 — 승우 님 실기기 제보 "내 라켓으로 되지도 않고 홈으로 바뀌지도 않아" 반영
 *   · OS 선택창을 띄울 때 FLAG_ACTIVITY_NEW_TASK + 즉시 finish() 를 쓰면 삼성 One UI 에서
 *     창이 씹혔습니다. 이제 startActivityForResult(intent, 101) 로 띄우고, 창에서 돌아온
 *     뒤(onActivityResult · onResume)에 이 화면을 닫습니다. (Manifest 의 noHistory 도 제거)
 *   · ACTION_CHANGE_LIVE_WALLPAPER 는 기기에 따라 '없는 것처럼' 무반응일 수 있어
 *     resolveActivity 로 먼저 확인하고, 안 되면 ACTION_LIVE_WALLPAPER_CHOOSER 로 물러납니다.
 *   · 이미 켜져 있어 색만 바꾸는 경우에는 토스트로 알리고, 홈/잠금을 바꾸려는 길
 *     ('잠금·홈 다시 고르기' · 앱 아이콘 길게 → '바탕화면 설정')을 함께 안내합니다.
 *   · 어느 창도 못 열면 조용히 끝내지 않고 앱 안 설정 화면을 열어 줍니다 — 브라우저가
 *     딥링크를 막아도 사용자가 색을 고를 길이 남습니다.
 *
 *  bm-v1.125.0 — 승우 님 실기기 제보 "눌러도 바탕화면이 안 바뀌어" 반영
 *   · 원인: targetSdk 36 인데 매니페스트에 <queries> 가 없어 resolveActivity 가 항상 null 이라
 *     OS 선택창을 시도조차 하지 않았습니다(Android 11+ 패키지 가시성).
 *   · 이제 resolveActivity 로 미루지 않고 '직접 띄워 보고 실패하면 다음 길' 순서로 시도합니다:
 *     ACTION_CHANGE_LIVE_WALLPAPER → ACTION_LIVE_WALLPAPER_CHOOSER → ACTION_SET_WALLPAPER
 *     → 앱 안 설정 화면. (삼성 One UI 포함, 어느 길로도 막다른 길이 없게)
 *   · 이미 셔틀릭스 배경화면이 떠 있는데 색만 바꾼 경우에도 토스트로 분명히 알립니다.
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

    /* OS 배경화면 선택창 · 앱 안 설정 화면 요청 코드 */
    private static final int REQ_CHOOSER = 101;
    private static final int REQ_SETTINGS = 102;

    /* 창을 띄운 뒤, 그 창에서 돌아오면(onResume) 이 화면을 닫습니다.
     *  · 곧바로 finish() 하면 삼성 One UI 에서 새 창이 씹히기 때문입니다. */
    private boolean launched = false;
    private boolean pausedSinceLaunch = false;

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
        launched = false;
        pausedSinceLaunch = false;
        handle(intent);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (launched) pausedSinceLaunch = true;
    }

    @Override
    protected void onResume() {
        super.onResume();
        /* 창에서 돌아왔으면(결과가 안 와도) 이 투명 화면은 할 일이 끝났습니다 */
        if (launched && pausedSinceLaunch) finish();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CHOOSER || requestCode == REQ_SETTINGS) finish();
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
                if (tap != null) WallpaperStore.saveTap(this, tap);
                if (launch(new Intent(this, WallpaperSettingsActivity.class), REQ_SETTINGS)) return;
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
        boolean hasConfig = json != null && json.length() > 0;
        if (hasConfig) {
            WallpaperConfig cfg = WallpaperConfig.parse(json);
            if (tap != null) cfg.tapAction = WallpaperConfig.tapOf(tap);
            WallpaperStore.saveConfig(this, cfg);
        } else if (tap != null) {
            WallpaperStore.saveTap(this, tap);
        }

        boolean running = isAlreadyWallpaper();

        /* ① 아직 셔틀릭스 배경화면이 아니면 → 무조건 OS 선택창(홈 / 홈+잠금) */
        if (!running) {
            if (openLiveWallpaperChooser()) return;
            /* 창을 하나도 못 열면 앱 안 설정 화면으로 — 색은 저장되어 있으니 거기서 마무리 */
            Toast.makeText(this, "여기서 색을 고르고 '홈 화면 · 잠금 화면 적용하기'를 눌러 주세요",
                    Toast.LENGTH_LONG).show();
            if (launch(new Intent(this, WallpaperSettingsActivity.class), REQ_SETTINGS)) return;
            finish();
            return;
        }

        /* ② 이미 떠 있는데 '잠금·홈 다시 고르기'(choose=1) 를 눌렀으면 → 같은 창을 다시 */
        if (choose) {
            if (openLiveWallpaperChooser()) return;
            Toast.makeText(this, "폰 설정 > 배경화면에서 '셔틀릭스'를 골라 홈/잠금을 바꿀 수 있어요",
                    Toast.LENGTH_LONG).show();
            finish();
            return;
        }

        /* ③ 이미 떠 있고 색·동작만 바뀐 경우 → 저장은 끝났고 배경화면이 1초 안에 다시 그립니다 */
        if (hasConfig || tap != null) {
            Toast.makeText(this, "바탕화면 라켓을 바꿨어요 · 홈·잠금은 '잠금·홈 다시 고르기'로",
                    Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        /* ④ 설정도 없고 이미 떠 있으면 할 일이 없습니다 → 앱 안 설정 화면을 열어 줍니다 */
        if (launch(new Intent(this, WallpaperSettingsActivity.class), REQ_SETTINGS)) return;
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

    /* 액티비티를 띄우고(결과를 기다린 뒤) 이 투명 화면은 닫습니다. 띄웠으면 true.
     *  bm-v1.125.0 — startActivityForResult 가 막히는 기기(일부 삼성·샤오미)를 위해
     *  FLAG_ACTIVITY_NEW_TASK 로 한 번 더 시도합니다. */
    private boolean launch(Intent intent, int requestCode) {
        if (intent == null) return false;
        launched = true;
        try {
            startActivityForResult(intent, requestCode);
            return true;
        } catch (RuntimeException ignored) { /* 아래 두 번째 길 */ }
        try {
            Intent again = new Intent(intent);
            again.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(again);
            return true;
        } catch (RuntimeException ignored) { /* 못 열었다고 알립니다 */ }
        launched = false;
        return false;
    }

    /* 홈 화면 / 홈 화면 및 잠금 화면 — 안드로이드 기본 창을 '확실히' 띄웁니다
     *  bm-v1.125.0 — resolveActivity 로 먼저 거르지 않고 순서대로 직접 시도합니다.
     *   · Android 11+ 에서 <queries> 가 없으면 resolveActivity 는 null 이지만 인텐트는 실제로 열립니다.
     *   · 삼성 One UI 는 ACTION_CHANGE_LIVE_WALLPAPER 를 '있는 것처럼' 두고도 무반응일 때가 있어
     *     전체 목록(LIVE_WALLPAPER_CHOOSER) → 정적 배경화면(SET_WALLPAPER) 순으로 물러납니다. */
    private boolean openLiveWallpaperChooser() {
        ComponentName service = new ComponentName(this, ShuttlixWallpaperService.class);

        Intent change = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        change.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, service);
        if (launch(change, REQ_CHOOSER)) return true;

        Intent chooser = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
        if (launch(chooser, REQ_CHOOSER)) {
            Toast.makeText(this, "목록에서 '셔틀릭스'를 골라 주세요", Toast.LENGTH_LONG).show();
            return true;
        }

        Intent legacy = new Intent(Intent.ACTION_SET_WALLPAPER);
        if (launch(legacy, REQ_CHOOSER)) {
            Toast.makeText(this, "'라이브 배경화면'에서 '셔틀릭스'를 골라 주세요", Toast.LENGTH_LONG).show();
            return true;
        }
        return false;
    }
}
