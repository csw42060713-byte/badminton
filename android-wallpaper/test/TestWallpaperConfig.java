/*
 * WallpaperConfig 단독 검증 — 안드로이드 없이 javac/java 로 돌립니다.
 *
 *   javac -d out WallpaperConfig.java TestWallpaperConfig.java
 *   java -cp out TestWallpaperConfig
 *
 * 웹앱(js/wallpaper.js)이 넘기는 JSON 을 그대로 넣어 배경화면이 쓰는 값을 확인합니다.
 */
import io.github.csw42060713_byte.badminton.WallpaperArt;
import io.github.csw42060713_byte.badminton.WallpaperConfig;

public class TestWallpaperConfig {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) {
            pass++;
        } else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }

    static void eq(int a, int b, String name) {
        check(a == b, name + " → 기대 " + Integer.toHexString(b) + ", 실제 " + Integer.toHexString(a));
    }

    static void eqS(String a, String b, String name) {
        check(a != null && a.equals(b), name + " → 기대 " + b + ", 실제 " + a);
    }

    public static void main(String[] args) {
        System.out.println("[WallpaperConfig] 셔틀릭스 폰 바탕화면 설정 검증");

        /* 1) 값이 없으면 기본 라켓(매트 블랙 · 형광 라임 · 블랙 그립) */
        WallpaperConfig d = WallpaperConfig.parse(null);
        eqS(d.frame, "matte", "기본 프레임");
        eq(d.frameColor, 0xFF23272B, "매트 블랙 색");
        eq(d.stringColor, 0xFFC6F24E, "형광 라임 색");
        eqS(d.grip, "black", "기본 그립");
        eq(d.gripColor, 0xFF1D2124, "블랙 그립 색");
        eqS(d.effect, "none", "기본 효과");

        /* 2) 웹앱이 실제로 보내는 모양 그대로 */
        String web = "{\"v\":1,\"body\":\"smash\",\"name\":\"스매시 맥스\","
                + "\"frame\":\"onyx\",\"frameColor\":\"#1b1f26\","
                + "\"string\":\"cobalt\",\"stringColor\":\"#3f7cf2\","
                + "\"grip\":\"twotone\",\"gripColor\":\"#c6f24e\",\"gripColor2\":\"#20252b\","
                + "\"stencil\":\"crown\",\"stencilColor\":\"#f2c14e\","
                + "\"effect\":\"ice\",\"effectColor\":\"#a9e8ff\"}";
        WallpaperConfig w = WallpaperConfig.parse(web);
        eqS(w.body, "smash", "바디");
        eqS(w.name, "스매시 맥스", "이름");
        eq(w.frameColor, 0xFF1B1F26, "오닉스 티타늄");
        eq(w.stringColor, 0xFF3F7CF2, "코발트 블루");
        eq(w.gripColor, 0xFFC6F24E, "투톤 네온 첫 색");
        eq(w.gripColor2, 0xFF20252B, "투톤 네온 둘째 색");
        eq(w.stencilColor, 0xFFF2C14E, "왕관 금색");
        eqS(w.effect, "ice", "얼음 효과");
        eq(w.effectColor, 0xFFA9E8FF, "얼음 색");
        eq(w.impactKind(), 2, "얼음 → 얼음 임팩트");

        /* 3) 색이 깨져도 팔레트로 되살아난다(웹앱이 새 파츠를 넣어도 안전) */
        WallpaperConfig broken = WallpaperConfig.parse(
                "{\"frame\":\"red\",\"frameColor\":\"#zzzzzz\",\"string\":\"gold\",\"grip\":\"towel\"}");
        eq(broken.frameColor, 0xFFE0433C, "파이어 레드 팔레트");
        eq(broken.stringColor, 0xFFF2C14E, "골드 팔레트");
        eq(broken.gripColor, 0xFFD9C6A5, "타월 베이지 팔레트");

        /* 4) 모르는 파츠 이름은 기본으로 */
        WallpaperConfig unknown = WallpaperConfig.parse("{\"frame\":\"neon-rainbow\",\"body\":\"proto9\"}");
        eqS(unknown.frame, "neon-rainbow", "이름은 보존");
        eq(unknown.frameColor, 0xFF23272B, "모르는 프레임 → 매트 블랙");
        eqS(unknown.body, "power77", "모르는 바디 → 파워 77");

        /* 5) #rgb · #aarrggbb 도 읽는다 */
        eq(WallpaperConfig.color("#abc", 0), 0xFFAABBCC, "#rgb");
        eq(WallpaperConfig.color("#80FF0000", 0), 0x80FF0000, "#aarrggbb");
        eq(WallpaperConfig.color("", 0x11223344), 0x11223344, "빈 색 → 기본");

        /* 6) 효과 → 터치 임팩트 */
        eq(WallpaperConfig.parse("{\"effect\":\"fire\"}").impactKind(), 1, "불꽃");
        eq(WallpaperConfig.parse("{\"effect\":\"blaze\"}").impactKind(), 1, "블레이즈 → 불꽃");
        eq(WallpaperConfig.parse("{\"effect\":\"thunder\"}").impactKind(), 3, "번개");
        eq(WallpaperConfig.parse("{\"effect\":\"spark\"}").impactKind(), 3, "스파크 → 번개");
        eq(WallpaperConfig.parse("{\"effect\":\"prism\"}").impactKind(), 3, "프리즘 → 금빛 임팩트(앱 IMPACT_MAP 과 같음)");

        /* 6-1) bm-v1.117.0 — 새 파츠·터치 동작 */
        eqS(WallpaperConfig.parse(null).tapAction, "smash", "기본 터치 동작 = 스매시");
        eqS(WallpaperConfig.parse("{\"tapAction\":\"spin\"}").tapAction, "spin", "터치 동작 spin");
        eqS(WallpaperConfig.parse("{\"tap\":\"both\"}").tapAction, "both", "tap 별칭");
        eqS(WallpaperConfig.parse("{\"tapAction\":\"dance\"}").tapAction, "smash", "모르는 동작 → 스매시");
        eq(WallpaperConfig.parse("{\"effect\":\"snow\"}").impactKind(), 2, "스노우 → 눈 임팩트");
        eq(WallpaperConfig.parse("{\"effect\":\"riptide\"}").impactKind(), 4, "리프타이드 → 물결");
        eq(WallpaperConfig.parse("{\"effect\":\"celestial\"}").impactKind(), 5, "셀레스티얼 → 프리즘");
        eq(WallpaperConfig.parse("{\"effect\":\"ember\"}").impactKind(), 1, "용암 → 불꽃");
        eq(WallpaperConfig.parse("{\"effect\":\"aurora\"}").impactKind(), 5, "오로라");
        eq(WallpaperConfig.parse("{\"effect\":\"void\"}").impactKind(), 6, "보이드");
        eq(WallpaperConfig.parse("{\"effect\":\"blossom\"}").impactKind(), 8, "블라썸");
        eq(WallpaperConfig.parse("{\"effect\":\"wind\"}").impactKind(), 7, "윈드");
        eq(WallpaperConfig.parse("{\"effect\":\"goldbolt\"}").impactKind(), 3, "골드 번개");

        /* 6-2) 색 없이 이름만 와도 최신 파츠 팔레트가 맞는다(웹→앱 색 누락 대비) */
        eq(WallpaperConfig.parse("{\"frame\":\"silver\"}").frameColor, 0xFFB7BEC6, "매트 실버 팔레트");
        eq(WallpaperConfig.parse("{\"frame\":\"celestia\"}").frameColor, 0xFF3C3F8E, "셀레스티얼 팔레트");
        eq(WallpaperConfig.parse("{\"string\":\"starlight\"}").stringColor, 0xFFDBE6FF, "스타라이트 팔레트");
        eq(WallpaperConfig.parse("{\"string\":\"aqua\"}").stringColor, 0xFF7FF0E6, "아쿠아 거트 팔레트");
        eq(WallpaperConfig.parse("{\"grip\":\"royalaurora\"}").gripColor, 0xFF4B45B5, "로열 오로라 팔레트");
        eq(WallpaperConfig.parse("{\"grip\":\"sunset\"}").gripColor, 0xFFFF8A5C, "선셋 팔레트");
        eq(WallpaperConfig.parse("{\"effect\":\"riptide\"}").effectColor, 0xFF5FF0E6, "리프타이드 색");
        eq(WallpaperConfig.parse("{\"stencil\":\"star\"}").stencilColor, 0xFFFFD84A, "챔피언 스타 색");

        /* 6-3) 저장 왕복 — toJson 으로 다시 읽어도 값이 그대로 */
        WallpaperConfig rt = WallpaperConfig.parse(web);
        rt.tapAction = "spin";
        WallpaperConfig back = WallpaperConfig.parse(rt.toJson());
        eqS(back.frame, "onyx", "왕복 프레임");
        eq(back.frameColor, 0xFF1B1F26, "왕복 프레임 색");
        eq(back.gripColor2, 0xFF20252B, "왕복 투톤 둘째 색");
        eqS(back.tapAction, "spin", "왕복 터치 동작");
        eqS(WallpaperConfig.withTap(web, "both"), WallpaperConfig.parse(WallpaperConfig.withTap(web, "both")).toJson(), "withTap 왕복");
        check(WallpaperConfig.withTap(web, "both").indexOf("\"tapAction\":\"both\"") > 0, "withTap 이 동작만 바꾼다");
        eqS(WallpaperConfig.hex(0xFF1B1F26), "#1b1f26", "hex #rrggbb");
        eqS(WallpaperConfig.hex(0x80202020), "#80202020", "hex #aarrggbb");

        /* 7) 바디 4종 비율(웹앱 BODIES 와 같은 값) */
        WallpaperConfig aero = WallpaperConfig.parse("{\"body\":\"aero\"}");
        check(Math.abs(aero.shaftLen - 241) < 0.01, "에어로 샤프트 241mm");
        check(Math.abs(aero.gripR - 13.2f) < 0.01, "에어로 그립 13.2mm");
        WallpaperConfig ctrl = WallpaperConfig.parse("{\"body\":\"control\"}");
        check(Math.abs(ctrl.gripLen - 204) < 0.01, "컨트롤 롱 그립 204mm");
        WallpaperConfig power = WallpaperConfig.parse("{\"body\":\"power77\"}");
        check(Math.abs(power.totalLength() - 674f) < 3f, "전체 길이 약 674mm (" + power.totalLength() + ")");
        check(Math.abs(aero.rx - 97f) < 0.01 && Math.abs(ctrl.ry - 120f) < 0.01, "헤드 비율");

        /* 8) 키가 많아도 필요한 값만 읽는다(중첩·숫자 섞임) */
        WallpaperConfig extra = WallpaperConfig.parse(
                "{\"v\":1,\"nested\":{\"x\":1},\"frame\":\"navy\",\"frameColor\":\"#22409f\",\"extra\":\"zzz\"}");
        eqS(extra.frame, "navy", "중첩 무시 · 프레임");
        eq(extra.frameColor, 0xFF22409F, "로열 네이비");

        /* 9) bm-v1.121.0 — 최신 파츠가 팔레트에 모두 매핑되어 있나
         *    (웹앱에 파츠를 새로 넣고 앱 팔레트를 안 넣으면 배경화면이 엉뚱한 색이 됩니다) */
        eq(WallpaperConfig.parse("{\"grip\":\"neon2tone\"}").gripColor, 0xFFC6F24E, "네온 투톤 그립 색");
        eq(WallpaperConfig.parse("{\"grip\":\"neon2tone\"}").gripColor2, 0xFF20252B, "네온 투톤 둘째 색");
        eq(WallpaperConfig.parse("{\"grip\":\"neon2tone\",\"gripColor2\":\"#123456\"}").gripColor2, 0xFF123456, "네온 투톤 둘째 색 지정");
        eq(WallpaperConfig.parse("{\"charm\":\"goldshuttle\"}").charmColor, 0xFFF2C14E, "골드 셔틀 참 색");
        eq(WallpaperConfig.parse("{\"charm\":\"comet\"}").charmColor, 0xFFBFE3FF, "프리즘 코멧 참 색");
        eq(WallpaperConfig.parse(null).stencilColor, 0, "스텐실 없음 → 색 없음");
        eq(WallpaperConfig.parse("{\"stencil\":\"none\"}").stencilColor, 0, "스텐실 none 색 없음");
        eqS(WallpaperConfig.parse("{\"charm\":\"goldshuttle\",\"charmColor\":\"\"}").charm, "goldshuttle", "참 이름 보존");
        check(WallpaperConfig.parse("{\"charm\":\"goldshuttle\"}").toJson().indexOf("\"charm\":\"goldshuttle\"") > 0, "참 toJson 에 담김");
        check(WallpaperConfig.parse("{\"charm\":\"goldshuttle\"}").toJson().indexOf("\"charmColor\":\"#f2c14e\"") > 0, "참 색 toJson 에 담김");
        check(WallpaperConfig.parse("{\"charm\":\"none\"}").toJson().indexOf("charm") < 0, "참 none 은 저장 안 함");

        /* 9-1) 앱 설정창 목록(id·이름) 과 팔레트가 정확히 같은 집합인가 — 전수 검사
         *  bm-v1.127.0 — 참(charm)도 설정창에서 고를 수 있게 되어 검사에 포함합니다. */
        String[] paletteSlots = {"frame", "string", "grip", "stencil", "charm", "effect"};
        for (int s = 0; s < paletteSlots.length; s++) {
            String slot = paletteSlots[s];
            String[][] presets = WallpaperConfig.presetsOf(slot);
            java.util.Set<String> ids = WallpaperConfig.partIds(slot);
            check(presets.length == ids.size(), slot + " 파츠 수 일치 (목록 " + presets.length + " / 팔레트 " + ids.size() + ")");
            for (int i = 0; i < presets.length; i++) {
                check(WallpaperConfig.hasPart(slot, presets[i][0]), slot + " 팔레트에 있음: " + presets[i][0]);
                check(presets[i][1] != null && presets[i][1].length() > 0, slot + " 이름 있음: " + presets[i][0]);
                for (int j = i + 1; j < presets.length; j++) {
                    check(!presets[i][0].equals(presets[j][0]), slot + " 목록 중복 없음: " + presets[i][0]);
                }
            }
            java.util.Iterator<String> it = ids.iterator();
            while (it.hasNext()) {
                String id = it.next();
                check(!WallpaperConfig.nameOf(slot, id).equals(id), slot + " 팔레트 키에 이름 있음: " + id);
            }
            eqS(WallpaperConfig.nameOf(slot, "없는파츠"), "없는파츠", slot + " 모르는 이름은 id 그대로");
        }

        /* 9-3) bm-v1.127.0 — 웹앱이 실제로 보내는 최신 조합(사용자 라켓)이 그대로 도착하나
         *      웹은 v1.126.0까지 charm 키를 아예 보내지 않았습니다(참이 바탕화면에 안 뜬 원인). */
        String me = "{\"v\":2,\"body\":\"power77\",\"frame\":\"celestia\",\"frameColor\":\"#3c3f8e\","
                + "\"string\":\"starlight\",\"stringColor\":\"#dbe6ff\","
                + "\"grip\":\"royalaurora\",\"gripColor\":\"#4b45b5\","
                + "\"stencil\":\"starcrown\",\"stencilColor\":\"#efe6ff\","
                + "\"charm\":\"comet\",\"charmColor\":\"#bfe3ff\","
                + "\"effect\":\"celestial\",\"effectColor\":\"#a9c9ff\",\"tapAction\":\"smash\"}";
        WallpaperConfig mine = WallpaperConfig.parse(me);
        eqS(mine.frame, "celestia", "사용자 프레임");
        eqS(mine.string, "starlight", "사용자 거트");
        eqS(mine.grip, "royalaurora", "사용자 그립");
        eqS(mine.stencil, "starcrown", "사용자 스텐실");
        eqS(mine.charm, "comet", "사용자 참(웹이 보낸 값)");
        eq(mine.charmColor, 0xFFBFE3FF, "사용자 참 색");
        eqS(mine.effect, "celestial", "사용자 효과");
        eqS(WallpaperConfig.parse(mine.toJson()).charm, "comet", "참 저장 왕복");
        eqS(WallpaperConfig.withTap(mine.toJson(), "spin") == null ? null : WallpaperConfig.parse(WallpaperConfig.withTap(mine.toJson(), "spin")).charm,
                "comet", "터치 동작만 바꿔도 참이 남는다");
        check(WallpaperArt.topPad(mine) > mine.rx * 0.4f, "왕관이면 위 여백이 생긴다");
        check(WallpaperArt.bottomPad(mine) > 40f, "참이면 아래 여백이 생긴다");
        check(WallpaperArt.topPad(WallpaperConfig.parse(null)) < 20f, "기본은 위 여백 작음");
        check(WallpaperArt.bottomPad(WallpaperConfig.parse(null)) < 20f, "기본은 아래 여백 작음");

        /* 9-4) 그립 감김 결 · 프레임 마감 — 웹앱 weave/finish 와 같은 값 */
        eqS(WallpaperConfig.weaveOf("twotone"), "twotone", "투톤 그립");
        eqS(WallpaperConfig.weaveOf("neon2tone"), "diag", "네온 투톤(대각선)");
        eqS(WallpaperConfig.weaveOf("towel"), "towel", "타월 그립");
        eqS(WallpaperConfig.weaveOf("white"), "towel", "아크 화이트 타월");
        eqS(WallpaperConfig.weaveOf("royalaurora"), "perf", "로열 오로라 천공");
        eqS(WallpaperConfig.weaveOf("gold"), "perf", "골드 천공");
        eqS(WallpaperConfig.weaveOf("black"), "", "기본 그립은 기본 랩핑");
        eqS(WallpaperConfig.weaveOf(null), "", "그립 없음");
        eqS(WallpaperConfig.frameFinish("celestia"), "irid", "셀레스티얼 오팔");
        eqS(WallpaperConfig.frameFinish("gold"), "metal", "챔피언 골드 금속");
        eqS(WallpaperConfig.frameFinish("silver"), "matte", "매트 실버 무광");
        eqS(WallpaperConfig.frameFinish("matte"), "matte", "매트 블랙");

        /* 9-5) 참 목록 8종 — 설정창에서 이름으로 보인다 */
        check(WallpaperConfig.CHARM_PRESETS.length == 8, "참 8종");
        eqS(WallpaperConfig.nameOf("charm", "goldshuttle"), "골드 셔틀 참", "참 이름");
        eqS(WallpaperConfig.nameOf("charm", "comet"), "프리즘 코멧", "코멧 이름");

        /* 9-2) 바디 목록 · 바디만 바꿨을 때 이름이 바디 이름으로 */
        check(WallpaperConfig.BODY_PRESETS.length == 4, "바디 4종");
        eqS(WallpaperConfig.parse("{\"body\":\"aero\"}").name, "스피드 에어로", "바디만 바뀌면 바디 이름");
        eqS(WallpaperConfig.parse("{\"body\":\"aero\",\"name\":\"내 라켓\"}").name, "내 라켓", "웹앱이 보낸 이름은 그대로");
        eqS(WallpaperConfig.parse("{\"body\":\"aero\",\"name\":\"파워 77\"}").name, "스피드 에어로", "옛 바디 이름은 새 바디로");

        /* 10) bm-v1.128.0 — 앱 그대로 연동(2): 모션 · 그립 각인 · 가만히 있어도 움직이기 */
        eqS(WallpaperConfig.parse(null).motion, "showcase", "기본 모션 = 쇼케이스");
        eqS(WallpaperConfig.parse("{\"motion\":\"flip\"}").motion, "flip", "모션 flip");
        eqS(WallpaperConfig.parse("{\"motion\":\"prismspin\"}").motion, "prismspin", "모션 prismspin");
        eqS(WallpaperConfig.parse("{\"motion\":\"twist\"}").motion, "twist", "모션 twist");
        eqS(WallpaperConfig.parse("{\"motion\":\"dance\"}").motion, "showcase", "모르는 모션 → 쇼케이스");
        eqS(WallpaperConfig.parse("{\"initial\":\"SW\"}").initial, "SW", "그립 각인");
        eqS(WallpaperConfig.parse("{\"gripInitial\":\"나래\"}").initial, "나래", "각인 별칭 gripInitial");
        eqS(WallpaperConfig.parse("{\"initial\":\"<b>ABC</b>\"}").initial, "bABC/b", "각인은 꺾쇠를 지운다");
        eqS(WallpaperConfig.parse("{\"initial\":\"ABCDEFGH\"}").initial, "ABCDEF", "각인은 6자까지");
        eqS(WallpaperConfig.parse("{\"initial\":\"\"}").initial, "", "각인 비움");
        check(WallpaperConfig.parse(null).autoShow, "가만히 있어도 움직이기 기본 켜짐");
        check(!WallpaperConfig.parse("{\"autoShow\":\"0\"}").autoShow, "autoShow 0 → 꺼짐");
        check(WallpaperConfig.parse("{\"autoShow\":\"1\"}").autoShow, "autoShow 1 → 켜짐");
        WallpaperConfig mine2 = WallpaperConfig.parse(me);
        mine2.motion = "flip";
        mine2.initial = "SW";
        mine2.autoShow = false;
        WallpaperConfig back2 = WallpaperConfig.parse(mine2.toJson());
        eqS(back2.motion, "flip", "모션 저장 왕복");
        eqS(back2.initial, "SW", "각인 저장 왕복");
        check(!back2.autoShow, "autoShow 저장 왕복");
        eqS(back2.effect, "celestial", "모션·각인을 더해도 효과가 남는다");
        eqS(back2.charm, "comet", "모션·각인을 더해도 참이 남는다");

        /* 11) bm-v1.140.0 (APK v8) — bm-v1.139.0 신규 거트 '티타늄 그레이' + 임팩트 팔레트 */
        eq(WallpaperConfig.parse("{\"string\":\"titanium\"}").stringColor, 0xFFB9C2CC, "티타늄 그레이 색");
        eqS(WallpaperConfig.nameOf("string", "titanium"), "티타늄 그레이", "티타늄 그레이 이름");
        eqS(WallpaperConfig.stringFinish("titanium"), "metal", "티타늄은 금속 광택 거트");
        eqS(WallpaperConfig.stringFinish("lime"), "", "일반 거트는 금속 아님");
        check(WallpaperConfig.hasPart("string", "titanium"), "티타늄이 거트 팔레트에 매핑됨");
        check(WallpaperConfig.STRING_PRESETS.length == 14, "거트 14종(티타늄 포함)");

        /* 임팩트 색이 앱 스매시 팔레트(SMASH_PALETTE)와 같은가 */
        int[] cel = WallpaperConfig.parse("{\"effect\":\"celestial\"}").impactColors();
        eq(cel[0], 0xFFFFFFFF, "셀레스티얼 코어 화이트");
        eq(cel[2], 0xFFA9C9FF, "셀레스티얼 가운데 색");
        int[] fire = WallpaperConfig.parse("{\"effect\":\"fire\"}").impactColors();
        eq(fire[2], 0xFFFF8A2F, "불꽃 가운데 색");
        eq(fire[3], 0xFFFF3B2F, "불꽃 깊은 색");
        int[] gold = WallpaperConfig.parse("{\"effect\":\"goldbolt\"}").impactColors();
        eq(gold[2], 0xFFFFD84A, "골드 번개 색");
        check(WallpaperConfig.parse("{\"effect\":\"fire\"}").impactPower() >= 0.9f, "불꽃 임팩트 세기");

        /* 11-1) 파츠 한 칸만 바꾸기 — 다른 파츠(스텐실 왕관·참·효과)가 사라지지 않는가
         *   승우 님 제보 "효과 넣으면 왕관 같은 게 다 사라져" 가 다시 생기지 않게 전수 검사 */
        WallpaperConfig keep = WallpaperConfig.parse(me);
        WallpaperConfig.applyPart(keep, "effect", "fire");
        eqS(keep.stencil, "starcrown", "효과를 바꿔도 스텐실(왕관) 유지");
        eqS(keep.charm, "comet", "효과를 바꿔도 참 유지");
        eqS(keep.frame, "celestia", "효과를 바꿔도 프레임 유지");
        eq(keep.effectColor, 0xFFFF7A2F, "효과 색이 새 효과 색으로");
        WallpaperConfig.applyPart(keep, "effect", "none");
        eq(keep.effectColor, 0, "효과 없음이면 효과 색도 비움");
        eqS(keep.stencil, "starcrown", "효과 없음으로 바꿔도 왕관 유지");
        WallpaperConfig.applyPart(keep, "string", "titanium");
        eq(keep.stringColor, 0xFFB9C2CC, "거트를 티타늄으로");
        eqS(keep.charm, "comet", "거트를 바꿔도 참 유지");
        WallpaperConfig mine3 = WallpaperConfig.parse(me);
        WallpaperConfig.applyPart(mine3, "body", "aero");
        eqS(mine3.name, "스피드 에어로", "바디를 바꾸면 바디 기본 이름으로");
        WallpaperConfig named = WallpaperConfig.parse(me);
        named.name = "내 라켓";
        WallpaperConfig.applyPart(named, "body", "smash");
        eqS(named.name, "내 라켓", "직접 지은 이름은 바디를 바꿔도 유지");

        /* 11-2) 깨진 딥링크로 저장값을 덮어쓰지 않게 — 읽을 키가 있는지 */
        check(!WallpaperConfig.hasAnyKey(null), "빈 값은 키 없음");
        check(!WallpaperConfig.hasAnyKey("not-json"), "깨진 값은 키 없음");
        check(WallpaperConfig.hasAnyKey("{\"frame\":\"gold\"}"), "정상 JSON 은 키 있음");

        /* 12) 웹앱(js/racketcustom.js) PARTS 와 **전수 대조** — 빠진 파츠가 하나도 없어야 합니다.
         *   파츠 이름·색·모션·개수까지 앱과 같은지 자동으로 확인합니다. */
        parity();

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    /* ---------- 웹앱 PARTS 자동 대조 ----------
     *  js/racketcustom.js 의 PARTS 블록을 읽어 슬롯별 id·색을 꺼내 WallpaperConfig 와 비교합니다.
     *  (앱 팔레트에 파츠가 빠지면 바탕화면이 엉뚱한 색으로 그려지므로, 새 파츠를 넣을 때
     *   양쪽을 같이 고치지 않으면 이 테스트가 실패합니다) */
    static void parity() {
        String src = readJs();
        if (src == null) {
            check(false, "js/racketcustom.js 를 찾지 못했습니다 (android-wallpaper 폴더에서 실행해 주세요)");
            return;
        }
        int from = src.indexOf("var PARTS = {");
        int to = src.indexOf("var MOTIONS =", from);
        if (from < 0 || to < 0) {
            check(false, "PARTS 블록을 찾지 못했습니다");
            return;
        }
        /* PARTS.motion(모션 칩)은 효과 목록 뒤에 따로 붙어 있어, 그 앞에서 자릅니다 */
        int motionStart = src.indexOf("PARTS.motion", from);
        if (motionStart > from && motionStart < to) to = motionStart;
        String block = src.substring(from, to);
        String[] slots = {"frame", "string", "grip", "stencil", "charm", "effect"};
        for (int s = 0; s < slots.length; s++) {
            String slot = slots[s];
            int a = block.indexOf("\n    " + slot + ": {");
            if (a < 0) {
                check(false, slot + " 슬롯을 PARTS 에서 찾지 못했습니다");
                continue;
            }
            int b = block.length();
            for (int t = 0; t < slots.length; t++) {
                int c = block.indexOf("\n    " + slots[t] + ": {", a + 4);
                if (c > a && c < b) b = c;
            }
            String part = block.substring(a, b);
            java.util.List<String> ids = idsOf(part);
            java.util.Map<String, Integer> colors = colorsOf(part);
            java.util.Set<String> known = WallpaperConfig.partIds(slot);
            check(ids.size() == known.size(),
                    slot + " 파츠 수가 웹앱과 같다 (웹 " + ids.size() + " / 앱 " + known.size() + ")");
            for (int i = 0; i < ids.size(); i++) {
                String id = ids.get(i);
                check(WallpaperConfig.hasPart(slot, id), slot + " 팔레트에 빠진 파츠: " + id);
                Integer col = colors.get(id);
                if (col != null) {
                    eq(WallpaperConfig.paletteOf(slot, id), col.intValue(), slot + " 색 일치: " + id);
                }
            }
            /* 앱 설정창 목록(순서 포함)도 웹앱과 같아야 같은 자리에서 찾습니다 */
            String[][] presets = WallpaperConfig.presetsOf(slot);
            check(presets.length == ids.size(), slot + " 목록 수가 웹앱과 같다");
            for (int i = 0; i < presets.length && i < ids.size(); i++) {
                eqS(presets[i][0], ids.get(i), slot + " 목록 순서 " + i);
            }
        }
        /* 모션 4종도 같은가 */
        int m0 = src.indexOf("var MOTIONS = [", to);
        if (m0 > 0) {
            int m1 = src.indexOf("]", m0);
            String list = src.substring(m0 + 15, m1);
            String[] ids = list.replace("'", "").replace(" ", "").split(",");
            check(ids.length == WallpaperConfig.MOTIONS.length,
                    "모션 수가 웹앱과 같다 (웹 " + ids.length + " / 앱 " + WallpaperConfig.MOTIONS.length + ")");
            for (int i = 0; i < ids.length && i < WallpaperConfig.MOTIONS.length; i++) {
                eqS(WallpaperConfig.MOTIONS[i], ids[i], "모션 id " + i);
            }
        }
    }

    /* { id: 'x' ... } 를 순서대로 */
    static java.util.List<String> idsOf(String part) {
        java.util.List<String> out = new java.util.ArrayList<String>();
        int i = 0;
        while (true) {
            int a = part.indexOf("id: '", i);
            if (a < 0) break;
            int b = part.indexOf("'", a + 5);
            if (b < 0) break;
            out.add(part.substring(a + 5, b));
            i = b + 1;
        }
        return out;
    }

    /* id → color('#rrggbb') — transparent 는 건너뜁니다 */
    static java.util.Map<String, Integer> colorsOf(String part) {
        java.util.Map<String, Integer> out = new java.util.HashMap<String, Integer>();
        int i = 0;
        while (true) {
            int a = part.indexOf("id: '", i);
            if (a < 0) break;
            int b = part.indexOf("'", a + 5);
            if (b < 0) break;
            String id = part.substring(a + 5, b);
            int end = part.indexOf("}", b);
            if (end < 0) end = part.length();
            String item = part.substring(b, end);
            int c = item.indexOf("color: '#");
            if (c >= 0 && c + 10 <= item.length()) {
                String hex = item.substring(c + 9, c + 15);
                try {
                    out.put(id, (int) (0xFF000000L | Long.parseLong(hex, 16)));
                } catch (NumberFormatException ignored) { }
            }
            i = end;
        }
        return out;
    }

    static String readJs() {
        String[] paths = {"../js/racketcustom.js", "js/racketcustom.js",
                "android-wallpaper/../js/racketcustom.js", "../../js/racketcustom.js"};
        for (int i = 0; i < paths.length; i++) {
            try {
                java.io.File f = new java.io.File(paths[i]);
                if (!f.isFile()) continue;
                byte[] buf = new byte[(int) f.length()];
                java.io.FileInputStream in = new java.io.FileInputStream(f);
                int n = 0;
                while (n < buf.length) {
                    int r = in.read(buf, n, buf.length - n);
                    if (r < 0) break;
                    n += r;
                }
                in.close();
                return new String(buf, 0, n, "UTF-8");
            } catch (java.io.IOException ignored) { }
        }
        return null;
    }
}
