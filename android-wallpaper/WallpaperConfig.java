/*
 * Shuttlix — 폰 바탕화면(라이브 배경화면) 설정값
 *
 *  웹앱(js/wallpaper.js)이 넘긴 JSON 한 줄을 그대로 읽습니다. 안드로이드 API 를 쓰지
 *  않는 순수 자바라 같은 파일을 javac 로 단독 검증할 수 있습니다.
 *
 *  받는 키(웹앱과 약속 · bm-v1.121.0 에서 charm 추가):
 *    v(=2) · body · name · frame · frameColor · string · stringColor ·
 *    grip · gripColor · gripColor2 · stencil · stencilColor · effect · effectColor ·
 *    charm · charmColor · tapAction(smash|spin|both)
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

    /* bm-v1.121.0 — 라켓 참(손잡이 끝 장식)
     * bm-v1.127.0 — 이제 바탕화면·설정 미리보기가 참을 **실제로 그립니다**(WallpaperArt). */
    public String charm = "none";
    public int charmColor = 0;

    public String effect = "none";
    public int effectColor = 0xFF7FD8FF;

    /* ---- 터치 동작(bm-v1.117.0) — smash · spin · both ---- */
    public String tapAction = TAP_SMASH;

    /* bm-v1.128.0 — 앱 그대로 연동(2): 앱에서 고른 **모션**과 **그립 각인**, 그리고
     *  바탕화면이 가만히 있어도 한 번씩 움직일지(autoShow).
     *   · motion — js/racketcustom.js PARTS.motion (twist · showcase · flip · prismspin).
     *     돌리기(스핀)의 회전 수·속도가 이 값을 그대로 따릅니다(앱과 같은 결).
     *   · initial — ✍️ 그립 이니셜 각인(최대 6자). 그립 축을 따라 세로로 새깁니다.
     *   · autoShow — 기본 켜짐. 런처가 터치를 넘겨주지 않는 기기에서도 동작이 실제로
     *     나가는지 눈으로 볼 수 있게 18초에 한 번 스스로 한 번씩 움직입니다.
     *     (설정 화면의 '가만히 있어도 움직이기' 칩으로 끌 수 있습니다) */
    public String motion = "showcase";
    public String initial = "";
    public boolean autoShow = true;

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
        c.gripColor2 = color(m.get("gripColor2"), isTwoToneGrip(c.grip) ? 0xFF20252B : 0);

        c.stencil = pick(m.get("stencil"), null, c.stencil);
        c.stencilColor = color(m.get("stencilColor"), stencilPalette(c.stencil));

        c.charm = pick(m.get("charm"), null, c.charm);
        c.charmColor = color(m.get("charmColor"), charmPalette(c.charm));

        c.effect = pick(m.get("effect"), null, c.effect);
        c.effectColor = color(m.get("effectColor"), effectPalette(c.effect));

        c.tapAction = tapOf(m.get("tapAction") != null ? m.get("tapAction") : m.get("tap"));

        /* bm-v1.128.0 — 모션 · 그립 각인 · 가만히 있어도 움직이기 */
        c.motion = motionOf(m.get("motion"));
        c.initial = initialOf(m.get("initial") != null ? m.get("initial") : m.get("gripInitial"));
        String auto = m.get("autoShow");
        if (auto != null) c.autoShow = !("0".equals(auto) || "false".equalsIgnoreCase(auto) || "no".equalsIgnoreCase(auto));

        c.applyBody();
        return c;
    }

    /* 앱 모션 id 하나로 — 모르는 값이면 쇼케이스 스핀 */
    public static final String[] MOTIONS = {"twist", "showcase", "flip", "prismspin"};

    public static String motionOf(String v) {
        if (v == null) return "showcase";
        String s = v.trim().toLowerCase();
        for (int i = 0; i < MOTIONS.length; i++) if (MOTIONS[i].equals(s)) return s;
        return "showcase";
    }

    /* 그립 각인 — 영문·숫자·한글 최대 6자, 꺾쇠·제어문자는 지웁니다(웹앱 normalizeInitial 과 같음) */
    public static String initialOf(String v) {
        if (v == null) return "";
        StringBuilder b = new StringBuilder(8);
        for (int i = 0; i < v.length() && b.length() < 6; i++) {
            char ch = v.charAt(i);
            if (ch < 0x20 || (ch >= 0x7f && ch <= 0x9f)) continue;
            if (ch == '<' || ch == '>' || ch == '&' || ch == '"' || ch == '\'' || ch == '`') continue;
            b.append(ch);
        }
        return b.toString().trim();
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
        if (charm != null && charm.length() > 0 && !"none".equals(charm)) {
            b.append(",\"charm\":").append(q(charm));
            if (charmColor != 0) b.append(",\"charmColor\":").append(q(hex(charmColor)));
        }
        b.append(",\"effect\":").append(q(effect));
        if (effectColor != 0) b.append(",\"effectColor\":").append(q(hex(effectColor)));
        b.append(",\"tapAction\":").append(q(tapAction));
        b.append(",\"motion\":").append(q(motionOf(motion)));
        if (initial != null && initial.length() > 0) b.append(",\"initial\":").append(q(initialOf(initial)));
        b.append(",\"autoShow\":").append(autoShow ? "1" : "0");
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
        /* 이름은 웹앱이 보낸 라켓 이름을 그대로 씁니다. 비어 있거나 바디 기본 이름이면
         * 지금 바디 이름으로 맞춥니다(바디만 바꿨을 때 옛 이름이 남지 않게). */
        String bodyName = nameOf("body", body);
        if (name == null || name.length() == 0 || isBodyName(name)) name = bodyName;
    }

    private static boolean isBodyName(String s) {
        if (s == null) return true;
        for (int i = 0; i < BODY_PRESETS.length; i++) if (BODY_PRESETS[i][1].equals(s)) return true;
        return false;
    }

    static boolean isTwoToneGrip(String id) {
        return "twotone".equals(id) || "neon2tone".equals(id);
    }

    /* ---------- 그립 감김 결 · 프레임 마감 (bm-v1.127.0) ----------
     *  js/racketcustom.js 의 weave · finish 값을 그대로 옮겼습니다 —
     *  바탕화면과 설정 미리보기가 웹앱과 같은 질감(타월·투톤·천공·대각선, 금속·오팔)을 냅니다. */
    public static String weaveOf(String grip) {
        String w = grip == null ? null : GRIP_WEAVE.get(grip);
        return w == null ? "" : w;
    }

    public static String frameFinish(String frame) {
        if (frame == null) return "matte";
        if ("celestia".equals(frame)) return "irid";
        String f = FRAME_FINISH.get(frame);
        return f == null ? "matte" : f;
    }

    /* 거트 마감 — bm-v1.139.0 티타늄 그레이는 금속 광택(finish: 'metal')입니다.
     *  바탕화면 거트도 앱처럼 줄 사이에 은회색 금속 빛이 흐르게 그립니다. */
    public static String stringFinish(String string) {
        if ("titanium".equals(string)) return "metal";
        return "";
    }

    public float totalLength() { return 2f * ry + shaftLen + gripLen; }

    /* 터치 임팩트 종류 — 라켓 효과가 그대로 바탕화면 터치 색이 됩니다
     *  0 기본(라임·화이트) · 1 불꽃 · 2 얼음/눈 · 3 번개 · 4 물결
     *  5 오로라/프리즘 · 6 어둠 · 7 바람/자연 · 8 꽃잎 */
    public int impactKind() {
        String s = impactStyle();
        if ("fire".equals(s) || "lava".equals(s)) return 1;
        if ("ice".equals(s)) return 2;
        if ("thunder".equals(s) || "gold".equals(s)) return 3;
        if ("water".equals(s)) return 4;
        if ("aurora".equals(s) || "celestial".equals(s) || "neon".equals(s)) return 5;
        if ("void".equals(s)) return 6;
        if ("wind".equals(s)) return 7;
        if ("blossom".equals(s)) return 8;
        return 0;
    }

    /* bm-v1.140.0 — 임팩트 결을 js/racket3d.js 의 IMPACT_MAP 과 같은 이름으로 분류합니다.
     *  파티클 모양(불티·얼음 조각·번개·물결·별가루·네온 줄기)과 충격 연출이 이 값을 따릅니다. */
    public String impactStyle() {
        String e = effect == null ? "none" : effect.trim();
        if ("lightning".equals(e) || "voidbolt".equals(e) || "spark".equals(e)
                || "thunder".equals(e)) return "thunder";
        if ("void".equals(e)) return "void";
        if ("ice".equals(e) || "snow".equals(e) || "frost".equals(e) || "snowstorm".equals(e)) return "ice";
        if ("fire".equals(e) || "flame".equals(e) || "blaze".equals(e) || "pillar".equals(e)) return "fire";
        if ("blossom".equals(e)) return "blossom";
        if ("wind".equals(e) || "cyclone".equals(e)) return "wind";
        if ("goldbolt".equals(e) || "prism".equals(e) || "confetti".equals(e)
                || "champion".equals(e) || "gold".equals(e)) return "gold";
        if ("speed".equals(e) || "cyber".equals(e) || "neon".equals(e)) return "neon";
        if ("riptide".equals(e) || "abyss".equals(e) || "aquaRipple".equals(e)) return "water";
        if ("ember".equals(e) || "magmaCore".equals(e) || "copperForge".equals(e)) return "lava";
        if ("celestial".equals(e) || "celestialCrown".equals(e)) return "celestial";
        if ("aurora".equals(e)) return "aurora";
        return "none";
    }

    /* 앱(js/racketcustom.js SMASH_PALETTE)과 **같은 4색** — {코어, 뜨거운색, 중간색, 깊은색}
     *  바탕화면 터치 임팩트가 앱 스매시와 같은 색으로 터지게 하는 표입니다. 한쪽만 바꾸지 마세요. */
    static final Map<String, int[]> SMASH_PALETTE = new HashMap<String, int[]>();

    static {
        SMASH_PALETTE.put("fire", new int[]{0xFFFFF7DC, 0xFFFFD166, 0xFFFF8A2F, 0xFFFF3B2F});
        SMASH_PALETTE.put("ice", new int[]{0xFFFFFFFF, 0xFFD8F6FF, 0xFF7FD8FF, 0xFF4AA9FF});
        SMASH_PALETTE.put("thunder", new int[]{0xFFFFFFFF, 0xFFD6ECFF, 0xFF7FD8FF, 0xFF3F7CF2});
        SMASH_PALETTE.put("goldbolt", new int[]{0xFFFFFCE0, 0xFFFFF2A8, 0xFFFFD84A, 0xFFC99000});
        SMASH_PALETTE.put("void", new int[]{0xFFF2ECFF, 0xFFCBB8FF, 0xFF8F6BFF, 0xFF4A2FB0});
        SMASH_PALETTE.put("wind", new int[]{0xFFF0FFF8, 0xFFB6FFE6, 0xFF45E0B0, 0xFF0F8F68});
        SMASH_PALETTE.put("blossom", new int[]{0xFFFFF6FA, 0xFFFFD3E6, 0xFFFF9EC4, 0xFFC94A7A});
        SMASH_PALETTE.put("snow", new int[]{0xFFFFFFFF, 0xFFEAFAFF, 0xFFC6ECFF, 0xFF7FB6D9});
        SMASH_PALETTE.put("aurora", new int[]{0xFFF4FFFF, 0xFFC6FFE9, 0xFF7CE7D0, 0xFF4F7BE0});
        SMASH_PALETTE.put("riptide", new int[]{0xFFF4FFFF, 0xFFCDFBFF, 0xFF5FF0E6, 0xFF1C8FA8});
        SMASH_PALETTE.put("ember", new int[]{0xFFFFF6E0, 0xFFFFCF8A, 0xFFFF8B3C, 0xFFB8340C});
        SMASH_PALETTE.put("celestial", new int[]{0xFFFFFFFF, 0xFFEAF2FF, 0xFFA9C9FF, 0xFF4A4BB8});
        SMASH_PALETTE.put("none", new int[]{0xFFFFFFFF, 0xFFEAFFB0, 0xFFC6F24E, 0xFF7FD8FF});
    }

    /* 임팩트 4색 — 효과 id 가 앱 팔레트에 있으면 그 색 그대로(앱과 1:1),
     *  새 효과는 결(impactStyle)에 맞춰 고른 색에서 만듭니다. */
    public int[] impactColors() {
        int[] known = SMASH_PALETTE.get(effect == null ? "none" : effect);
        if (known != null) return new int[]{known[0], known[1], known[2], known[3]};
        int base = effectColor == 0 ? 0xFFC6F24E : effectColor;
        String s = impactStyle();
        if ("fire".equals(s) || "lava".equals(s)) {
            return new int[]{0xFFFFF7DC, 0xFFFFD166, mixTo(base, 0xFFFF8A2F, 0.55f), 0xFFFF3B2F};
        }
        if ("ice".equals(s)) {
            return new int[]{0xFFFFFFFF, 0xFFEAFBFF, lightenTo(base, 0.35f), 0xFF6FC8F0};
        }
        if ("thunder".equals(s)) {
            return new int[]{0xFFFFFFFF, 0xFFEAF4FF, lightenTo(base, 0.45f), base};
        }
        if ("water".equals(s)) {
            return new int[]{0xFFF4FFFF, 0xFFCDFBFF, base, 0xFF1C8FA8};
        }
        if ("aurora".equals(s) || "celestial".equals(s) || "neon".equals(s)) {
            return new int[]{0xFFF4FFFF, 0xFFE8EEFF, base, 0xFF7AA0FF};
        }
        if ("void".equals(s)) {
            return new int[]{0xFFF2ECFF, 0xFFCBB8FF, base, 0xFF4A2FB0};
        }
        if ("wind".equals(s)) {
            return new int[]{0xFFF0FFF8, 0xFFB6FFE6, base, 0xFF0F8F68};
        }
        if ("blossom".equals(s)) {
            return new int[]{0xFFFFF6FA, 0xFFFFD3E6, base, 0xFFC94A7A};
        }
        if ("gold".equals(s)) {
            return new int[]{0xFFFFFCE0, 0xFFFFF2A8, lightenTo(base, 0.3f), 0xFFC99000};
        }
        return new int[]{0xFFFFFFFF, 0xFFC6F24E, 0xFFF2C14E, 0xFFEAFBFF};
    }

    /* 이 효과의 임팩트 세기(0.6~1.0) — 셀레스티얼·불꽃·용암이 가장 크게 터집니다 */
    public float impactPower() {
        String s = impactStyle();
        if ("celestial".equals(s)) return 1f;
        if ("lava".equals(s) || "fire".equals(s) || "thunder".equals(s)) return 0.92f;
        if ("gold".equals(s) || "aurora".equals(s) || "void".equals(s)) return 0.88f;
        if ("ice".equals(s) || "water".equals(s) || "blossom".equals(s) || "wind".equals(s)) return 0.84f;
        return 0.78f;
    }

    /* ---------- 파츠 한 칸 바꾸기 — 설정창·테스트가 같이 씁니다 ----------
     *  고른 슬롯만 바꾸고 다른 파츠(왕관 스텐실·참·효과 색 등)는 절대 건드리지 않습니다.
     *  ("효과를 바꾸면 왕관이 사라진다" 제보가 다시 생기지 않게 한 곳으로 모았습니다) */
    public static void applyPart(WallpaperConfig c, String slot, String id) {
        if (c == null || slot == null || id == null) return;
        if ("body".equals(slot)) {
            String oldBodyName = nameOf("body", c.body);
            c.body = id;
            c.applyBody();
            /* 앱에서 지은 이름은 지키고, 바디 기본 이름만 새 바디 이름으로 */
            if (c.name == null || c.name.length() == 0 || c.name.equals(oldBodyName) || isBodyName(c.name)) {
                c.name = nameOf("body", c.body);
            }
        } else if ("frame".equals(slot)) {
            c.frame = id;
            c.frameColor = paletteOf("frame", id);
        } else if ("string".equals(slot)) {
            c.string = id;
            c.stringColor = paletteOf("string", id);
        } else if ("grip".equals(slot)) {
            c.grip = id;
            c.gripColor = paletteOf("grip", id);
            c.gripColor2 = secondColorOf("grip", id);
        } else if ("stencil".equals(slot)) {
            c.stencil = id;
            c.stencilColor = "none".equals(id) ? 0 : paletteOf("stencil", id);
        } else if ("charm".equals(slot)) {
            c.charm = id;
            c.charmColor = "none".equals(id) ? 0 : paletteOf("charm", id);
        } else if ("effect".equals(slot)) {
            c.effect = id;
            /* 효과를 '없음'으로 바꾸면 색도 비웁니다 — 남은 효과 색이 오라에 비치지 않게 */
            c.effectColor = "none".equals(id) ? 0 : paletteOf("effect", id);
        }
    }

    /* 깨진/빈 딥링크로 저장된 라켓을 덮어쓰지 않게 — 읽어 낼 키가 하나라도 있나 */
    public static boolean hasAnyKey(String json) {
        return !flat(json).isEmpty();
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
    static final Map<String, Integer> CHARMS = new HashMap<String, Integer>();
    static final Map<String, Integer> EFFECTS = new HashMap<String, Integer>();
    static final Map<String, String> GRIP_WEAVE = new HashMap<String, String>();
    static final Map<String, String> FRAME_FINISH = new HashMap<String, String>();

    /* 금속/무광 프레임 — 웹앱 finish 와 같은 값. 오팔(celestia)은 프리즘(irid)으로 따로 다룹니다. */
    static final String[][] FRAME_METAL = {
            {"onyx", "metal"}, {"gold", "metal"}, {"ice", "metal"}, {"emerald", "metal"},
            {"violet", "metal"}, {"rose", "metal"}, {"teal", "metal"}, {"copper", "metal"},
            {"silver", "matte"}, {"celestia", "irid"}
    };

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
        /* bm-v1.140.0 — bm-v1.139.0 신규 거트 '티타늄 그레이'(메탈릭 은회색) */
        STRINGS.put("titanium", 0xFFB9C2CC);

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
        /* bm-v1.119.0 — 네온 투톤(대각선 랩핑): 네온 라임 + 차콜 */
        GRIPS.put("neon2tone", 0xFFC6F24E);

        /* 스텐실 8종 (none 은 색 없음) — bm-v1.142.0 스피드 윙까지 */
        STENCILS.put("none", 0);
        STENCILS.put("x", 0xFFF2C14E);
        STENCILS.put("bolt", 0xFFC6F24E);
        STENCILS.put("crown", 0xFFF2C14E);
        STENCILS.put("shuttle", 0xFFEEF2F4);
        STENCILS.put("star", 0xFFFFD84A);
        STENCILS.put("wing", 0xFFE8C86A);
        STENCILS.put("starcrown", 0xFFEFE6FF);

        /* 참 8종 (none 은 색 없음) — bm-v1.119.0 골드 셔틀 참까지 */
        CHARMS.put("none", 0);
        CHARMS.put("medal", 0xFFF2C14E);
        CHARMS.put("attend30", 0xFFC6F24E);
        CHARMS.put("streak", 0xFFFF9A8B);
        CHARMS.put("ace", 0xFF8FD0FF);
        CHARMS.put("pearl", 0xFFDFF6FF);
        CHARMS.put("comet", 0xFFBFE3FF);
        CHARMS.put("goldshuttle", 0xFFF2C14E);

            /* 그립 감김 결 — 웹앱 PARTS.grip 의 weave 값 */
        GRIP_WEAVE.put("towel", "towel");
        GRIP_WEAVE.put("white", "towel");
        GRIP_WEAVE.put("twotone", "twotone");
        GRIP_WEAVE.put("neon2tone", "diag");
        GRIP_WEAVE.put("gold", "perf");
        GRIP_WEAVE.put("ice", "perf");
        GRIP_WEAVE.put("violet", "perf");
        GRIP_WEAVE.put("aqua", "perf");
        GRIP_WEAVE.put("royalaurora", "perf");

        /* 프레임 마감 — 웹앱 PARTS.frame 의 finish 값 */
        for (String[] f : FRAME_METAL) FRAME_FINISH.put(f[0], f[1]);

        /* 효과 17종 (none 은 색 없음) */
        EFFECTS.put("none", 0xFF7FD8FF);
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

    static int charmPalette(String id) {
        Integer v = id == null ? null : CHARMS.get(id);
        return v == null ? 0xFFF2C14E : v.intValue();
    }

    /* ---------- 앱 안 설정창이 쓰는 목록 (id · 한글 이름) ----------
     *  순서는 웹앱 PARTS(js/racketcustom.js)와 같게 두었습니다 — 화면에서 보이는 순서가
     *  같아야 사용자가 웹앱에서 고른 파츠를 앱 설정창에서도 같은 자리에서 찾습니다.
     *  TestWallpaperConfig 가 팔레트(색)와 이 목록이 어긋나지 않는지 전수 검사합니다. */
    public static final String[][] BODY_PRESETS = {
            {"power77", "파워 77"}, {"aero", "스피드 에어로"},
            {"control", "컨트롤 아크"}, {"smash", "스매시 맥스"}
    };
    public static final String[][] FRAME_PRESETS = {
            {"matte", "매트 블랙"}, {"carbon", "스텔스 카본"}, {"white", "아크 화이트"},
            {"navy", "로열 네이비"}, {"red", "파이어 레드"}, {"onyx", "오닉스 티타늄"},
            {"gold", "챔피언 골드"}, {"ice", "글레이셔 블루"}, {"emerald", "에메랄드 티탄"},
            {"violet", "미드나잇 바이올렛"}, {"rose", "로즈 쿼츠"}, {"teal", "딥 틸 티탄"},
            {"copper", "코퍼 브론즈"}, {"silver", "매트 실버"}, {"celestia", "셀레스티얼 오팔"}
    };
    public static final String[][] STRING_PRESETS = {
            {"lime", "형광 라임"}, {"white", "화이트"}, {"gold", "골드"},
            {"cobalt", "코발트 블루"}, {"pink", "핑크"}, {"crimson", "크림슨"},
            {"black", "미드나잇 블랙"}, {"ice", "아이스 블루"}, {"violet", "바이올렛"},
            {"emerald", "에메랄드"}, {"aqua", "아쿠아"}, {"copper", "코퍼"},
            {"titanium", "티타늄 그레이"}, {"starlight", "스타라이트"}
    };
    public static final String[][] GRIP_PRESETS = {
            {"black", "블랙"}, {"neon", "네온 라임"}, {"mint", "파스텔 민트"},
            {"coral", "코랄 핑크"}, {"purple", "퍼플"}, {"towel", "타월 베이지"},
            {"twotone", "투톤 네온"}, {"gold", "골드"}, {"crimson", "크림슨"},
            {"ice", "아이스 블루"}, {"emerald", "에메랄드"}, {"violet", "바이올렛"},
            {"rose", "로즈 핑크"}, {"white", "아크 화이트"}, {"sunset", "선셋 오렌지"},
            {"aqua", "아쿠아"}, {"copper", "코퍼"}, {"royalaurora", "로열 오로라"},
            {"neon2tone", "네온 투톤"}
    };
    public static final String[][] CHARM_PRESETS = {
            {"none", "없음"}, {"medal", "체전 메달"}, {"attend30", "30일 출석"},
            {"streak", "연속 7일"}, {"ace", "에이스"}, {"pearl", "심해 진주"},
            {"comet", "프리즘 코멧"}, {"goldshuttle", "골드 셔틀 참"}
    };
    public static final String[][] STENCIL_PRESETS = {
            {"none", "없음"}, {"x", "X자 셔틀"}, {"bolt", "번개"}, {"crown", "왕관"},
            {"shuttle", "셔틀콕"}, {"star", "챔피언 스타"}, {"wing", "스피드 윙"}, {"starcrown", "스타 크라운"}
    };
    public static final String[][] EFFECT_PRESETS = {
            {"none", "없음"}, {"speed", "스피드 링"}, {"spark", "스파크 전기"},
            {"blaze", "블레이즈 오라"}, {"prism", "챔피언 프리즘"}, {"fire", "불꽃 스매시"},
            {"ice", "얼음 스매시"}, {"thunder", "번개 셔틀"}, {"goldbolt", "골드 번개"},
            {"void", "보이드 스파크"}, {"wind", "에메랄드 윈드"}, {"blossom", "체리 블라썸"},
            {"snow", "스노우 스톰"}, {"aurora", "오로라"}, {"riptide", "아쿠아 리플"},
            {"ember", "용암 균열"}, {"celestial", "셀레스티얼 프리즘"}
    };

    public static String[][] presetsOf(String slot) {
        if ("body".equals(slot)) return BODY_PRESETS;
        if ("frame".equals(slot)) return FRAME_PRESETS;
        if ("string".equals(slot)) return STRING_PRESETS;
        if ("grip".equals(slot)) return GRIP_PRESETS;
        if ("stencil".equals(slot)) return STENCIL_PRESETS;
        if ("charm".equals(slot)) return CHARM_PRESETS;
        if ("effect".equals(slot)) return EFFECT_PRESETS;
        return new String[0][];
    }

    public static String nameOf(String slot, String id) {
        String[][] list = presetsOf(slot);
        for (int i = 0; i < list.length; i++) if (list[i][0].equals(id)) return list[i][1];
        return id == null ? "" : id;
    }

    /* 파츠 id → 그 파츠의 대표 색(웹앱 PARTS 의 color). 모르는 id 는 슬롯 기본색. */
    public static int paletteOf(String slot, String id) {
        if ("frame".equals(slot)) return framePalette(id);
        if ("string".equals(slot)) return stringPalette(id);
        if ("grip".equals(slot)) return gripPalette(id);
        if ("stencil".equals(slot)) return stencilPalette(id);
        if ("effect".equals(slot)) return effectPalette(id);
        if ("charm".equals(slot)) return charmPalette(id);
        return 0;
    }

    /* 두 번째 색(투톤 계열 그립만) */
    public static int secondColorOf(String slot, String id) {
        if ("grip".equals(slot) && isTwoToneGrip(id)) return 0xFF20252B;
        return 0;
    }

    /* 이 슬롯의 팔레트가 이 id 를 실제로 알고 있나 (모르면 슬롯 기본색으로 떨어집니다) */
    public static boolean hasPart(String slot, String id) {
        java.util.Set<String> keys = partIds(slot);
        return id != null && keys.contains(id);
    }

    /* 팔레트에 매핑된 id 전부 — 테스트가 '빠진 파츠'를 잡아냅니다 */
    public static java.util.Set<String> partIds(String slot) {
        if ("frame".equals(slot)) return FRAMES.keySet();
        if ("string".equals(slot)) return STRINGS.keySet();
        if ("grip".equals(slot)) return GRIPS.keySet();
        if ("stencil".equals(slot)) return STENCILS.keySet();
        if ("effect".equals(slot)) return EFFECTS.keySet();
        if ("charm".equals(slot)) return CHARMS.keySet();
        return new java.util.HashSet<String>();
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
