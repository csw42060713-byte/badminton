package android.os;

import java.util.HashMap;

/* 테스트 전용 — onCommand 의 extras 자리만 채우는 최소 대역 */
public class Bundle {
    private final HashMap<String, Object> map = new HashMap<String, Object>();

    public void putString(String k, String v) { map.put(k, v); }

    public String getString(String k) { return (String) map.get(k); }
}
