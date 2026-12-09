/*
 * 세로 사자성어 각오 배경 — WallpaperConfig 단독 검증 (안드로이드 없이 javac/java)
 *
 *   javac -d out WallpaperConfig.java test/TestPosterConfig.java
 *   java -cp out TestPosterConfig
 *
 * 웹(js/racketcustom.js SOLO)과 같은 다섯 글귀·같은 정리 규칙인지 확인합니다.
 */
import io.github.csw42060713_byte.badminton.WallpaperConfig;

public class TestPosterConfig {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) pass++;
        else { fail++; System.out.println("  ✗ " + name); }
    }

    static void eqS(String a, String b, String name) {
        check(a != null && a.equals(b), name + " → 기대 " + b + ", 실제 " + a);
    }

    public static void main(String[] args) {
        System.out.println("[WallpaperConfig] 세로 사자성어 각오 배경 검증");

        /* 1) 기본은 꺼짐 — 예전 웹·예전 저장값이 그대로 동작 */
        WallpaperConfig d = WallpaperConfig.parse(null);
        eqS(d.bg, "none", "기본 꺼짐");
        eqS(d.daily, "", "기본 빈 운동");
        check(!WallpaperConfig.presetHan(d.bg).contains("唯"), "꺼짐이면 한자 없음");

        /* 2) 다섯 글귀 — 웹과 같은 한자 */
        eqS(WallpaperConfig.presetHan("yado"), "唯我獨尊", "유아독존");
        eqS(WallpaperConfig.presetHan("baekjeon"), "百戰百勝", "백전백승");
        eqS(WallpaperConfig.presetHan("ilgyeok"), "一擊必殺", "일격필살");
        eqS(WallpaperConfig.presetHan("jagang"), "自强不息", "자강불식");
        eqS(WallpaperConfig.presetHan("choji"), "初志一貫", "초지일관");
        eqS(WallpaperConfig.presetKo("yado"), "유아독존", "한글 이름");
        eqS(WallpaperConfig.bgOf("BAEKJEON"), "baekjeon", "대소문자");
        eqS(WallpaperConfig.bgOf("on"), "yado", "예전 불리언 이름");
        eqS(WallpaperConfig.bgOf("모르는값"), "none", "모르는 값 → 꺼짐");

        /* 3) 매일 할 운동 — 줄바꿈 펴기 · 꺾쇠 제거 · 40자 */
        eqS(WallpaperConfig.dailyOf("스매시 100개\n스텝 20분"), "스매시 100개 스텝 20분", "줄바꿈 펴기");
        eqS(WallpaperConfig.dailyOf("  <b>스매시</b>  "), "b스매시/b", "꺾쇠 제거");
        check(WallpaperConfig.dailyOf("가".repeat(60)).length() == 40, "40자 상한");
        eqS(WallpaperConfig.dailyOf(null), "", "빈 값");

        /* 4) 웹이 보내는 JSON 그대로 — bg · daily 읽기 */
        String web = "{\"v\":2,\"frame\":\"onyx\",\"bg\":\"jagang\",\"daily\":\"스텝 20분 · 스매시 100개\"}";
        WallpaperConfig w = WallpaperConfig.parse(web);
        eqS(w.bg, "jagang", "bg 읽기");
        eqS(w.daily, "스텝 20분 · 스매시 100개", "daily 읽기");

        /* 5) 앱이 다시 저장할 때도 값이 보존된다 */
        String back = w.toJson();
        check(back.contains("\"bg\":\"jagang\""), "toJson 에 bg");
        check(back.contains("\"daily\":\""), "toJson 에 daily");
        WallpaperConfig w2 = WallpaperConfig.parse(back);
        eqS(w2.bg, "jagang", "왕복 bg");
        eqS(w2.daily, "스텝 20분 · 스매시 100개", "왕복 daily");

        System.out.println(pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }
}
