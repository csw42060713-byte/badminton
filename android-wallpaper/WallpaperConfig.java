/*
 * Shuttlix — 폰 바탕화면(라이브 배경화면) 설정값
 *
 *  웹앱(js/wallpaper.js)이 넘긴 JSON 한 줄을 그대로 읽습니다. 안드로이드 API 를 쓰지
 *  않는 순수 자바라 같은 파일을 javac 로 단독 검증할 수 있습니다.
 *
 *  받는 키(웹앱과 약속 · bm-v1.117.0 에서 tapAction 추가):
 *    v(=2) · body · name · frame · frameColor · string · stringColor ·
 *    grip · gripColor · gripColor2 · stencil · stencilColor · effect · effectColor ·
 *    tapAction(smash|spin|both)
 *
 *  색은 #rrggbb 또는 #aarrggbb. 색이 없으면 파츠 이름(id)으로 기본 팔레트에서 찾습니다.
 *  (웹앱이 새 파츠를 넣어도 배경화면이 검게 깨지지 않게 하는 안전장치)
 *  팔레트는 js/racketcustom.js PARTS 의 실제 색과 같게 맞춰 두었습니다 — 한쪽만 바꾸지 마세요.
 */
package io.github.csw42060713_byte.badminton;

import java.util.HashMap;
import java.util.Map;

public final class WallpaperConfig {

    public static final String TAP_SMASH = "smash";
    public static final String TAP_SPIN = "spin";
    public static final String TAP_BOTH = "both";

    /* ---- 지금 입은 라켓 ---- */
    public String body = "power77";
    public String name = "파워 77";

    public String frame = "matte";
    public int frameColor = 0xFF23272B;

    public String string = "lime";
    public int stringColor = 0xFFC6F24E;

    public String grip = "black";
    public int gripColor = 0xFF1D2124;
    public int gripColor2 = 0;              /* 투톤 그립의 둘째 색(없으면 0) */

    public String stencil = "none";
    public int stencilColor = 0;

    public String effect = "none";
    public int effectColor = 0xFF7FD8FF;

    /* ---- 터치 동작(bm-v1.117.0) — smash · spin · both ---- */
    public String tapAction = TAP_SMASH;

    /* ---- 바디별 실제 규격(mm) — 웹앱 BODIES 와 같은 값 ---- */
    public float rx = 98f;
    public float ry = 120.5f;
    public float hoop = 10.4f;
    public float shaftR = 3.6f;
    public float gripR = 13.6f;
    public int shaftLen = 236;
    public int gripLen = 198;

    public WallpaperConfig() {
    }

    public static WallpaperConfig defaults() {
        return new WallpaperConfig();
    }

    /* ---------- 읽기 ---------- */

    public static WallpaperConfig parse(String json) {
        WallpaperConfig c = new WallpaperConfig();
        Map<String, String> m = flat(json);
        if (m.isEmpty()) return c;

        c.body = pick(m.get("body"), new String[]{"power77", "aero", "control", "smash"}, c.body);
        String nm = m.get("name");
        if (nm != null && nm.length() > 0 && nm.length() <= 24) c.name = nm;

        /* 프레임 · 거트 · 그립 · 스텐실 · 효과 — 앱에 있는 모든 파츠 이름을 받습니다 */
        c.frame = pick(m.get("frame"), null, c.frame);
        c.frameColor = color(m.get("frameColor"), framePalette(c.frame));

        c.string = pick(m.get("string"), null, c.string);
        c.stringColor = color(m.get("stringColor"), stringPalette(c.string));

        c.grip = pick(m.get("grip"), null, c.grip);
        c.gripColor = color(m.get("gripColor"), gripPalette(c.grip));
        c.gripColor2 = color(m.get("gripColor2"), "twotone".equals(c.grip) ? 0xFF20252B : 0);

        c.stencil = pick(m.get("stencil"), null, c.stencil);
        c.stencilColor = color(m.get("stencilColor"), stencilPalette(c.stencil));

        c.effect = pick(m.get("effect"), null, c.effect);
        c.effectColor = color(m.get("effectColor"), effectPalette(c.effect));

        c.tapAction = tapOf(m.get("tapAction") != null ? m.get("tapAction") : m.get("tap"));

        c.applyBody();
        return c;
    }

    /* 터치 동작 이름 하나로 — 모르는 값이면 스매시 */
    public static String tapOf(String v) {
        if (v == null) return TAP_SMASH;
        String s = v.trim().toLowerCase();
        if (TAP_SPIN.equals(s) || TAP_BOTH.equals(s) || TAP_SMASH.equals(s)) return s;
        return TAP_SMASH;
    }

    /* 설정 JSON 한 줄의 터치 동작만 바꿔 돌려줍니다(앱 안 설정 화면이 씁니다) */
    public static String withTap(String json, String tap) {
        WallpaperConfig c = parse(json);
        c.tapAction = tapOf(tap);
        return c.toJson();
    }

    /* 다시 JSON 으로 — 앱이 저장할 때 값이 정리되어 들어갑니다 */
    public String toJson() {
        StringBuilder b = new StringBuilder(320);
        b.append("{\"v\":2");
        b.append(",\"body\":").append(q(body));
        b.append(",\"name\":").append(q(name));
        b.append(",\"frame\":").append(q(frame)).append(",\"frameColor\":").append(q(hex(frameColor)));
        b.append(",\"string\":").append(q(string)).append(",\"stringColor\":").append(q(hex(stringColor)));
        b.append(",\"grip\":").append(q(grip)).append(",\"gripColor\":").append(q(hex(gripColor)));
        if (gripColor2 != 0) b.append(",\"gripColor2\":").append(q(hex(gripColor2)));
        b.append(",\"stencil\":").append(q(stencil));
        if (stencilColor != 0) b.append(",\"stencilColor\":").append(q(hex(stencilColor)));
        b.append(",\"effect\":").append(q(effect));
        if (effectColor != 0) b.append(",\"effectColor\":").append(q(hex(effectColor)));
        b.append(",\"tapAction\":").append(q(tapAction));
        b.append("}");
        return b.toString();
    }

    private static String q(String s) {
        if (s == null) s = "";
        StringBuilder b = new StringBuilder(s.length() + 2);
        b.append('"');
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '"' || ch == '\\') b.append('\\');
            b.append(ch);
        }
        b.append('"');
        return b.toString();
    }

    /* 0xAARRGGBB → #rrggbb (불투명) 또는 #aarrggbb */
    public static String hex(int color) {
        int a = (color >>> 24) & 0xFF;
        String rgb = String.format("%06x", color & 0xFFFFFF);
        if (a == 0xFF) return "#" + rgb;
        return "#" + String.format("%02x", a) + rgb;
    }

    /* 바디 4종의 비율 — 웹앱 js/racketcustom.js BODIES 와 같습니다 */
    public void applyBody() {
        if ("aero".equals(body)) {
            rx = 97f; ry = 119f; hoop = 9.2f; shaftR = 3.4f; gripR = 13.2f; shaftLen = 241; gripLen = 196;
        } else if ("control".equals(body)) {
            rx = 97.5f; ry = 120f; hoop = 9.9f; shaftR = 3.5f; gripR = 13.5f; shaftLen = 231; gripLen = 204;
        } else if ("smash".equals(body)) {
            rx = 95f; ry = 118f; hoop = 11.2f; shaftR = 3.8f; gripR = 13.9f; shaftLen = 245; gripLen = 190;
        } else {
            body = "power77";
            rx = 98f; ry = 120.5f; hoop = 10.4f; shaftR = 3.6f; gripR = 13.6f; shaftLen = 236; gripLen = 198;
        }
        if (name == null || name.length() == 0) name = "파워 77";
    }

    public float totalLength() { return 2f * ry + shaftLen + gripLen; }

    /* 터치 임팩트 종류 — 라켓 효과가 그대로 바탕화면 터치 색이 됩니다
     *  0 기본(라임·화이트) · 1 불꽃 · 2 얼음/눈 · 3 번개 · 4 물결
     *  5 오로라/프리즘 · 6 어둠 · 7 바람/자연 · 8 꽃잎 */
    public int impactKind() {
        String e = effect == null ? "none" : effect;
        if ("fire".equals(e) || "blaze".equals(e) || "ember".equals(e)) return 1;
        if ("ice".equals(e) || "snow".equals(e)) return 2;
        if ("thunder".equals(e) || "spark".equals(e) || "goldbolt".equals(e)) return 3;
        if ("riptide".equals(e)) return 4;
        if ("aurora".equals(e) || "prism".equals(e) || "celestial".equals(e)) return 5;
        if ("void".equals(e)) return 6;
        if ("wind".equals(e)) return 7;
        if ("blossom".equals(e)) return 8;
        return 0;
    }

    /* 임팩트 4색 — 고른 효과 색을 바탕으로 밝고 진한 색을 만듭니다 */
    public int[] impactColors() {
        int base = effectColor == 0 ? 0xFFC6F24E : effectColor;
        switch (impactKind()) {
            case 1:  /* 불꽃 */
                return new int[]{0xFFFFF1C9, 0xFFFFD27A, mixTo(base, 0xFFFF7A2F, 0.55f), 0xFFFF4A18};
            case 2:  /* 얼음 · 눈 */
                return new int[]{0xFFFFFFFF, 0xFFEAFBFF, lightenTo(base, 0.35f), 0xFF6FC8F0};
            case 3:  /* 번개 */
                return new int[]{0xFFFFFFFF, 0xFFFFF7B0, lightenTo(base, 0.45f), base};
            case 4:  /* 물결 */
                return new int[]{0xFFF4FFFF, 0xFFCDFBFF, base, 0xFF1C8FA8};
            case 5:  /* 오로라 · 프리즘 */
                return new int[]{0xFFF4FFFF, 0xFFC6FFE9, base, 0xFF7AA0FF};
            case 6:  /* 어둠 */
                return new int[]{0xFFF2ECFF, 0xFFCBB8FF, base, 0xFF4A2FB0};
            case 7:  /* 바람 */
                return new int[]{0xFFF0FFF8, 0xFFB6FFE6, base, 0xFF0F8F68};
            case 8:  /* 꽃잎 */
                return new int[]{0xFFFFF6FA, 0xFFFFD3E6, base, 0xFFC94A7A};
            default: /* 기본 스매시(라임·화이트) */
                return new int[]{0xFFFFFFFF, 0xFFC6F24E, 0xFFF2C14E, 0xFFEAFBFF};
        }
    }

    private static int lightenTo(int c, float t) {
        return mixTo(c, 0xFFFFFFFF, t);
    }

    private static int mixTo(int a, int b, float t) {
        if (t < 0f) t = 0f;
        if (t > 1f) t = 1f;
        int ar = (a >> 16) & 0xFF, ag = (a >> 8) & 0xFF, ab = a & 0xFF;
        int br = (b >> 16) & 0xFF, bg = (b >> 8) & 0xFF, bb = b & 0xFF;
        int r = (int) (ar + (br - ar) * t);
        int g = (int) (ag + (bg - ag) * t);
        int bl = (int) (ab + (bb - ab) * t);
        return 0xFF000000 | (r << 16) | (g << 8) | bl;
    }

    /* ---------- 작은 도구들 ---------- */

    private static String pick(String v, String[] allowed, String def) {
        if (v == null) return def;
        String s = v.trim();
        if (s.length() == 0 || s.length() > 24) return def;
        if (allowed == null) return s;
        for (String a : allowed) if (a.equals(s)) return s;
        return def;
    }

    public static int color(String hex, int def) {
        if (hex == null) return def;
        String h = hex.trim();
        if (h.length() == 0) return def;
        if (h.startsWith("#")) h = h.substring(1);
        try {
            if (h.length() == 3) {
                StringBuilder b = new StringBuilder(6);
                for (int i = 0; i < 3; i++) { b.append(h.charAt(i)).append(h.charAt(i)); }
                h = b.toString();
            }
            if (h.length() == 6) return (int) (0xFF000000L | Long.parseLong(h, 16));
            if (h.length() == 8) return (int) Long.parseLong(h, 16);
        } catch (NumberFormatException e) {
            return def;
        }
        return def;
    }

    /* ---------- 팔레트 — js/racketcustom.js PARTS 와 같은 색 ---------- */

    static final Map<String, Integer> FRAMES = new HashMap<String, Integer>();
    static final Map<String, Integer> STRINGS = new HashMap<String, Integer>();
    static final Map<String, Integer> GRIPS = new HashMap<String, Integer>();
    static final Map<String, Integer> STENCILS = new HashMap<String, Integer>();
    static final Map<String, Integer> EFFECTS = new HashMap<String, Integer>();

    static {
        /* 프레임 15종 */
        FRAMES.put("matte", 0xFF23272B);
        FRAMES.put("carbon", 0xFF3E4A55);
        FRAMES.put("white", 0xFFEEF2F4);
        FRAMES.put("navy", 0xFF22409F);
        FRAMES.put("red", 0xFFE0433C);
        FRAMES.put("onyx", 0xFF1B1F26);
        FRAMES.put("gold", 0xFFE6B53C);
        FRAMES.put("ice", 0xFF8FC9E6);
        FRAMES.put("emerald", 0xFF1F9D78);
        FRAMES.put("violet", 0xFF4A3AA8);
        FRAMES.put("rose", 0xFFD97D95);
        FRAMES.put("teal", 0xFF11697A);
        FRAMES.put("copper", 0xFFA8653A);
        FRAMES.put("silver", 0xFFB7BEC6);
        FRAMES.put("celestia", 0xFF3C3F8E);

        /* 거트 13종 */
        STRINGS.put("lime", 0xFFC6F24E);
        STRINGS.put("white", 0xFFF3F7EF);
        STRINGS.put("gold", 0xFFF2C14E);
        STRINGS.put("cobalt", 0xFF3F7CF2);
        STRINGS.put("pink", 0xFFFF7FB0);
        STRINGS.put("crimson", 0xFFD63C3C);
        STRINGS.put("black", 0xFF2B3036);
        STRINGS.put("ice", 0xFFA9E8FF);
        STRINGS.put("violet", 0xFF8F7BF2);
        STRINGS.put("emerald", 0xFF2FD6A5);
        STRINGS.put("aqua", 0xFF7FF0E6);
        STRINGS.put("copper", 0xFFE08A4A);
        STRINGS.put("starlight", 0xFFDBE6FF);

        /* 그립 18종 */
        GRIPS.put("black", 0xFF1D2124);
        GRIPS.put("neon", 0xFFC6F24E);
        GRIPS.put("mint", 0xFFA8E6CF);
        GRIPS.put("coral", 0xFFFF9A8B);
        GRIPS.put("purple", 0xFF8F7BF2);
        GRIPS.put("towel", 0xFFD9C6A5);
        GRIPS.put("twotone", 0xFFC6F24E);
        GRIPS.put("gold", 0xFFE8B93F);
        GRIPS.put("crimson", 0xFFC9302C);
        GRIPS.put("ice", 0xFFA9E8FF);
        GRIPS.put("emerald", 0xFF2FBF92);
        GRIPS.put("violet", 0xFF6F55D6);
        GRIPS.put("rose", 0xFFFFB0C6);
        GRIPS.put("white", 0xFFEEF2F4);
        GRIPS.put("sunset", 0xFFFF8A5C);
        GRIPS.put("aqua", 0xFF63E0D6);
        GRIPS.put("copper", 0xFFB97247);
        GRIPS.put("royalaurora", 0xFF4B45B5);

        /* 스텐실 7종 (none 은 색 없음) */
        STENCILS.put("x", 0xFFF2C14E);
        STENCILS.put("bolt", 0xFFC6F24E);
        STENCILS.put("crown", 0xFFF2C14E);
        STENCILS.put("shuttle", 0xFFEEF2F4);
        STENCILS.put("star", 0xFFFFD84A);
        STENCILS.put("starcrown", 0xFFEFE6FF);

        /* 효과 17종 */
        EFFECTS.put("speed", 0xFF7FD8FF);
        EFFECTS.put("spark", 0xFF9FD8FF);
        EFFECTS.put("blaze", 0xFFFF8A2F);
        EFFECTS.put("prism", 0xFFF2C14E);
        EFFECTS.put("fire", 0xFFFF7A2F);
        EFFECTS.put("ice", 0xFFA9E8FF);
        EFFECTS.put("thunder", 0xFF8FD0FF);
        EFFECTS.put("goldbolt", 0xFFFFD84A);
        EFFECTS.put("void", 0xFF8F6BFF);
        EFFECTS.put("wind", 0xFF45E0B0);
        EFFECTS.put("blossom", 0xFFFF9EC4);
        EFFECTS.put("snow", 0xFFDFF3FF);
        EFFECTS.put("aurora", 0xFF9BE7FF);
        EFFECTS.put("riptide", 0xFF5FF0E6);
        EFFECTS.put("ember", 0xFFFF8B3C);
        EFFECTS.put("celestial", 0xFFA9C9FF);
    }

    static int framePalette(String id) {
        Integer v = id == null ? null : FRAMES.get(id);
        return v == null ? 0xFF23272B : v.intValue();
    }

    static int stringPalette(String id) {
        Integer v = id == null ? null : STRINGS.get(id);
        return v == null ? 0xFFC6F24E : v.intValue();
    }

    static int gripPalette(String id) {
        Integer v = id == null ? null : GRIPS.get(id);
        return v == null ? 0xFF1D2124 : v.intValue();
    }

    static int stencilPalette(String id) {
        Integer v = id == null ? null : STENCILS.get(id);
        return v == null ? 0xFFF2C14E : v.intValue();
    }

    static int effectPalette(String id) {
        Integer v = id == null ? null : EFFECTS.get(id);
        return v == null ? 0xFF7FD8FF : v.intValue();
    }

    /* 아주 단순한 '평평한' JSON 리더 — 문자열/숫자 값만 있는 우리 설정 한 줄이면 충분합니다 */
    static Map<String, String> flat(String s) {
        Map<String, String> out = new HashMap<String, String>();
        if (s == null) return out;
        int i = 0, n = s.length();
        while (i < n) {
            int k0 = s.indexOf('"', i);
            if (k0 < 0) break;
            int k1 = s.indexOf('"', k0 + 1);
            if (k1 < 0) break;
            String key = s.substring(k0 + 1, k1);
            int c = s.indexOf(':', k1 + 1);
            if (c < 0) break;
            int v = c + 1;
            while (v < n && Character.isWhitespace(s.charAt(v))) v++;
            String val;
            if (v < n && s.charAt(v) == '"') {
                int v1 = s.indexOf('"', v + 1);
                if (v1 < 0) break;
                val = s.substring(v + 1, v1);
                i = v1 + 1;
            } else {
                int v1 = v;
                while (v1 < n && s.charAt(v1) != ',' && s.charAt(v1) != '}') v1++;
                val = s.substring(v, v1).trim();
                i = v1 + 1;
            }
            if (key.length() > 0) out.put(key, val);
        }
        return out;
    }
}
