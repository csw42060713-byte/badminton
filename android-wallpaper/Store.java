/*
 * Store — 바탕화면 설정 한 칸(SharedPreferences) (v2 2026-12-15)
 *
 *  저장하는 것
 *   · cfg  : 셔틀릭스 앱이 넘긴 라켓 JSON (WallpaperConfig.parse 가 읽습니다)
 *   · life : 거트 수명 {"setAt":…,"life":"30d"} (StringLife)
 *   · tap  : 터치 동작 smash · spin · both
 *   · auto : 가만히 있어도 18초에 한 번 움직이기 (기본 꺼짐 — vc216부터 '톡 눌렀을 때만')
 *   · hw   : 그리기 방식 — 자동(하드웨어 캔버스, 기본) / 호환(소프트웨어 캔버스)
 *
 *  설정 화면과 바탕화면 엔진이 같은 칸을 읽으므로, 앱/설정에서 바꾸면 떠 있는 바탕화면에도
 *  몇 초 안에 그대로 반영됩니다(엔진이 2초에 한 번 바뀐 값을 확인합니다).
 */
package com.shuttlix.wallpaper;

import android.content.Context;
import android.content.SharedPreferences;

public final class Store {

    public static final String PREF = "shuttlix_wallpaper";
    public static final String K_CFG = "cfg";
    public static final String K_LIFE = "life";
    public static final String K_TAP = "tap";
    public static final String K_AUTO = "auto";
    public static final String K_HW = "hwCanvas";

    private Store() { }

    public static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    public static String cfgJson(Context c) {
        try {
            return prefs(c).getString(K_CFG, "");
        } catch (Throwable t) {
            return "";
        }
    }

    /** 거트 수명 원본 문자열 — 엔진이 2초마다 비교해 바뀌었을 때만 파싱합니다 */
    public static String lifeJson(Context c) {
        try {
            return prefs(c).getString(K_LIFE, "");
        } catch (Throwable t) {
            return "";
        }
    }

    public static void saveCfgJson(Context c, String json) {
        if (json == null) return;
        try {
            prefs(c).edit().putString(K_CFG, json).commit();
        } catch (Throwable ignored) { }
    }

    public static WallpaperConfig config(Context c) {
        return WallpaperConfig.parse(cfgJson(c));
    }

    public static StringLife life(Context c, long now) {
        StringLife l;
        try {
            l = StringLife.parse(prefs(c).getString(K_LIFE, ""));
        } catch (Throwable t) {
            l = new StringLife();
        }
        if (l.setAt <= 0L) {
            l = new StringLife(now, StringLife.DEFAULT_LIFE_MS);
            saveLife(c, l);
        }
        return l;
    }

    public static void saveLife(Context c, StringLife l) {
        if (l == null) return;
        try {
            prefs(c).edit().putString(K_LIFE, l.json()).commit();
        } catch (Throwable ignored) { }
    }

    public static String tap(Context c) {
        try {
            String v = prefs(c).getString(K_TAP, WallpaperConfig.TAP_SMASH);
            if (WallpaperConfig.TAP_SPIN.equals(v) || WallpaperConfig.TAP_BOTH.equals(v)) return v;
        } catch (Throwable ignored) { }
        return WallpaperConfig.TAP_SMASH;
    }

    public static void setTap(Context c, String tap) {
        try {
            prefs(c).edit().putString(K_TAP, WallpaperConfig.tapOf(tap)).commit();
        } catch (Throwable ignored) { }
    }

    /** 가만히 있어도 움직이기 — vc216부터 기본 꺼짐(사용자가 톡 눌렀을 때만 동작) */
    public static boolean auto(Context c) {
        try {
            return prefs(c).getBoolean(K_AUTO, false);
        } catch (Throwable t) {
            return false;
        }
    }

    public static void setAuto(Context c, boolean on) {
        try {
            prefs(c).edit().putBoolean(K_AUTO, on).commit();
        } catch (Throwable ignored) { }
    }

    /** 그리기 방식 — true: 자동(하드웨어 캔버스, 기본) · false: 호환(소프트웨어 캔버스) */
    public static boolean hwCanvas(Context c) {
        try {
            return prefs(c).getBoolean(K_HW, true);
        } catch (Throwable t) {
            return true;
        }
    }

    public static void setHwCanvas(Context c, boolean on) {
        try {
            prefs(c).edit().putBoolean(K_HW, on).commit();
        } catch (Throwable ignored) { }
    }
}
