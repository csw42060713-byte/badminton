package android.content;

import android.content.res.Resources;

import java.util.HashMap;
import java.util.Map;

/* 테스트 전용 — Context 대역. 앱이 쓰는 것은 SharedPreferences 와 Resources 뿐입니다. */
public class Context {

    public static final int MODE_PRIVATE = 0;

    private final Map<String, SharedPreferences> prefs = new HashMap<String, SharedPreferences>();
    private final Resources resources = new Resources();

    public SharedPreferences getSharedPreferences(String name, int mode) {
        SharedPreferences p = prefs.get(name);
        if (p == null) {
            p = new SharedPreferences.Impl();
            prefs.put(name, p);
        }
        return p;
    }

    public Resources getResources() {
        return resources;
    }
}
