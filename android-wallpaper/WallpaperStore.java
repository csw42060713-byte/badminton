/*
 * Shuttlix — 라이브 배경화면 설정 보관소(SharedPreferences 한 칸)
 *
 *  웹앱의 '📱 폰 바탕화면으로 설정하기' 가 넘긴 JSON 을 여기 저장하고,
 *  배경화면 서비스가 이 값을 읽어 그립니다.
 *
 *  bm-v1.117.0 — apply() 대신 commit() 으로 동기 저장합니다.
 *   · apply() 는 메모리에 먼저 쓰고 디스크는 나중이라, 배경화면 선택창이 곧바로 뜨는
 *     흐름에서 드물게 옛 설정이 읽히는 일이 있었습니다(승우 님 "색이 안 바뀐다" 제보).
 *   · commit() 은 그 자리에서 디스크까지 끝내고 리스너에게 알립니다 — 한 줄이라 비용도 작습니다.
 */
package io.github.csw42060713_byte.badminton;

import android.content.Context;
import android.content.SharedPreferences;

public final class WallpaperStore {

    public static final String PREFS = "shuttlix_wallpaper";
    public static final String KEY_CONFIG = "config";
    public static final String KEY_UPDATED = "updated_at";

    private WallpaperStore() {
    }

    public static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /* 동기 저장 — 저장이 끝난 뒤에 배경화면 선택창이 뜨도록 commit() 을 씁니다 */
    public static void save(Context ctx, String json) {
        if (json == null || json.length() == 0) return;
        prefs(ctx).edit()
                .putString(KEY_CONFIG, json)
                .putLong(KEY_UPDATED, System.currentTimeMillis())
                .commit();
    }

    /* 저장하기 전에 앱(Java) 쪽에서 값만 정리해서 넣습니다 — 깨진 JSON 이 들어가지 않게 */
    public static void saveConfig(Context ctx, WallpaperConfig cfg) {
        if (cfg == null) return;
        save(ctx, cfg.toJson());
    }

    /* 터치 동작만 바꿉니다(앱 안 설정 화면 · 웹 칩) */
    public static void saveTap(Context ctx, String tap) {
        String json = load(ctx);
        if (json == null || json.length() == 0) {
            WallpaperConfig c = WallpaperConfig.defaults();
            c.tapAction = WallpaperConfig.tapOf(tap);
            save(ctx, c.toJson());
            return;
        }
        save(ctx, WallpaperConfig.withTap(json, tap));
    }

    public static String load(Context ctx) {
        return prefs(ctx).getString(KEY_CONFIG, null);
    }

    public static long updatedAt(Context ctx) {
        return prefs(ctx).getLong(KEY_UPDATED, 0L);
    }

    public static WallpaperConfig config(Context ctx) {
        return WallpaperConfig.parse(load(ctx));
    }
}
