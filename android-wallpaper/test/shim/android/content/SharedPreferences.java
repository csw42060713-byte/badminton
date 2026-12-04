package android.content;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/* 테스트 전용 — SharedPreferences 대역. commit() 즉시 반영 + 리스너 통지까지 실제와 같게. */
public interface SharedPreferences {

    interface Editor {
        Editor putString(String key, String value);
        Editor putLong(String key, long value);
        Editor putBoolean(String key, boolean value);
        Editor putInt(String key, int value);
        boolean commit();
        void apply();
    }

    interface OnSharedPreferenceChangeListener {
        void onSharedPreferenceChanged(SharedPreferences prefs, String key);
    }

    String getString(String key, String def);
    long getLong(String key, long def);
    boolean getBoolean(String key, boolean def);
    int getInt(String key, int def);
    Editor edit();
    void registerOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l);
    void unregisterOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l);

    /* 테스트용 구현 */
    final class Impl implements SharedPreferences {
        private final Map<String, Object> map = new HashMap<String, Object>();
        private final Set<OnSharedPreferenceChangeListener> listeners =
                new HashSet<OnSharedPreferenceChangeListener>();

        public String getString(String key, String def) {
            Object v = map.get(key);
            return v instanceof String ? (String) v : def;
        }

        public long getLong(String key, long def) {
            Object v = map.get(key);
            return v instanceof Long ? (Long) v : def;
        }

        public boolean getBoolean(String key, boolean def) {
            Object v = map.get(key);
            return v instanceof Boolean ? (Boolean) v : def;
        }

        public int getInt(String key, int def) {
            Object v = map.get(key);
            return v instanceof Integer ? (Integer) v : def;
        }

        public Editor edit() {
            return new Editor() {
                private final Map<String, Object> pending = new HashMap<String, Object>();

                public Editor putString(String key, String value) { pending.put(key, value); return this; }
                public Editor putLong(String key, long value) { pending.put(key, value); return this; }
                public Editor putBoolean(String key, boolean value) { pending.put(key, value); return this; }
                public Editor putInt(String key, int value) { pending.put(key, value); return this; }

                public boolean commit() {
                    for (Map.Entry<String, Object> e : pending.entrySet()) {
                        map.put(e.getKey(), e.getValue());
                    }
                    for (OnSharedPreferenceChangeListener l : new HashSet<OnSharedPreferenceChangeListener>(listeners)) {
                        for (String k : pending.keySet()) l.onSharedPreferenceChanged(Impl.this, k);
                    }
                    pending.clear();
                    return true;
                }

                public void apply() { commit(); }
            };
        }

        public void registerOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) {
            if (l != null) listeners.add(l);
        }

        public void unregisterOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) {
            listeners.remove(l);
        }
    }
}
