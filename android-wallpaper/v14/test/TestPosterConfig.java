/*
 * 각오 배경 제거 — WallpaperConfig 단독 검증 (안드로이드 없이 javac/java)
 *
 *   javac -d out WallpaperConfig.java test/TestPosterConfig.java
 *   java -cp out TestPosterConfig
 *
 * bm-v1.167.0 — 세로 사자성어(bg)·매일 할 운동(daily)을 없앴습니다.
 *  · 예전 웹·예전 APK 가 그 두 키를 보내도 parse 가 조용히 건너뜁니다(바탕화면은 라켓만).
 *  · 앱이 다시 저장할 때도 bg·daily 를 쓰지 않습니다.
 *  · 라켓 설정(프레임·거트·그립·모션·터치 동작)은 그대로입니다.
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
        System.out.println("[WallpaperConfig] 각오 배경 제거 검증 (bm-v1.167.0)");

        /* 1) 기본값 — 예전 웹·예전 저장값이 그대로 동작 */
        WallpaperConfig d = WallpaperConfig.parse(null);
        eqS(d.body, "power77", "기본 바디");
        eqS(d.motion, "showcase", "기본 모션");

        /* 2) 예전 웹이 bg·daily 를 보내도 오류 없이 무시한다 */
        String old = "{\"v\":2,\"frame\":\"onyx\",\"bg\":\"jagang\",\"daily\":\"스텝 20분 · 스매시 100개\"}";
        WallpaperConfig w = WallpaperConfig.parse(old);
        eqS(w.frame, "onyx", "다른 설정은 그대로");
        eqS(w.string, "lime", "모르는 키는 기본값");

        /* 3) 앱이 다시 저장할 때도 bg·daily 를 쓰지 않는다 */
        String back = w.toJson();
        check(!back.contains("\"bg\""), "toJson 에 bg 없음");
        check(!back.contains("\"daily\""), "toJson 에 daily 없음");
        check(!back.contains("唯"), "toJson 에 한자 없음");

        /* 4) 왕복해도 라켓 설정이 그대로 */
        WallpaperConfig w2 = WallpaperConfig.parse(back);
        eqS(w2.frame, "onyx", "왕복 프레임");
        eqS(w2.tapAction, w.tapAction, "왕복 터치 동작");

        System.out.println(pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }
}
