/* TestStringLife — 거트 수명 시계 단독 시험 (안드로이드 불필요 · PC javac/java)
 *
 *  바탕화면의 '줄이 실제로 끊어지는' 판단은 전부 StringLife 하나에서 나옵니다.
 *  여기서 그 판단을 빠짐없이 확인합니다.
 *   ① 기본값                    ⑧ 사람이 읽는 남은 시간 표기
 *   ② 수명이 지나면 끊어짐       ⑨ 수명 표기 ↔ 되읽기(왕복)
 *   ③ 시계가 뒤로 가도 0 아래 없음 ⑩ 깨진 JSON·모르는 값 → 기본값
 *   ④ 장력 곡선                ⑪ 새 거트로 교체
 *   ⑤ 진행률                   ⑫ 수명 바꾸면 지금부터 다시
 *   ⑥ 경계(막 1ms 전 / 막 지난 뒤) ⑬ 30초·30일 프리셋이 그대로
 *   ⑦ 남은 시간(0 아래 없음)     ⑭ 아주 긴 값·0·음수 방어
 */
import com.shuttlix.wallpaper.StringLife;

public class TestStringLife {

    static int pass = 0, fail = 0;

    static void check(String what, boolean ok, String detail) {
        if (ok) {
            pass++;
        } else {
            fail++;
            System.out.println("FAIL · " + what + "  (" + detail + ")");
        }
    }

    static void eq(String what, long expect, long got) {
        check(what, expect == got, "기대 " + expect + " · 실제 " + got);
    }

    static void eqf(String what, float expect, float got, float tol) {
        check(what, Math.abs(expect - got) <= tol, "기대 " + expect + " · 실제 " + got);
    }

    public static void main(String[] args) {
        final long now = 1765760400000L;   /* 2026-12-15 11:20 KST 근처 */

        /* ① 기본값 — 한 달 */
        StringLife d = new StringLife(now, StringLife.DEFAULT_LIFE_MS);
        eq("기본 수명은 30일", 30L * StringLife.DAY, d.lifeMs);
        eqf("시작 직후 마모 0", 0f, d.wear(now), 0.0001f);
        check("시작 직후 끊기지 않음", !d.broken(now), "broken=" + d.broken(now));
        eqf("시작 직후 장력 1", 1f, d.tension(now), 0.0001f);

        /* ② 수명이 지나면 끊어짐 */
        StringLife s = new StringLife(now, 10L * StringLife.SECOND);
        check("9초 뒤 안 끊김", !s.broken(now + 9000L), "9초");
        check("10초 뒤 끊김", s.broken(now + 10000L), "10초");
        check("11초 뒤 끊김", s.broken(now + 11000L), "11초");
        eqf("끊어진 뒤 마모 1", 1f, s.wear(now + 60000L), 0.0001f);
        eqf("끊어진 뒤 장력 0", 0f, s.tension(now + 60000L), 0.0001f);

        /* ③ 시계가 뒤로 가도 0 아래로 내려가지 않음 */
        eqf("과거로 간 시계 → 마모 0", 0f, s.wear(now - 500000L), 0.0001f);
        eq("과거로 간 시계 → 남은 시간 = 수명", 10L * StringLife.SECOND, s.remainingMs(now - 500000L));

        /* ④ 장력 곡선 — 단조 감소 · 절반에서 0.835 */
        StringLife h = new StringLife(now, 100L * StringLife.SECOND);
        float prev = 2f;
        boolean mono = true;
        for (int i = 0; i <= 100; i++) {
            float t = h.tension(now + (long) i * 1000L);
            if (t > prev + 0.0001f) mono = false;
            prev = t;
        }
        check("장력은 시간이 갈수록 줄어듦", mono, "단조 감소 위반");
        eqf("절반 지나면 장력 0.835", 0.835f, h.tension(now + 50000L), 0.001f);
        eqf("끊어지기 직전 장력 0.34", 0.34f, h.tension(now + 99999L), 0.01f);

        /* ⑤ 진행률 */
        eqf("진행률 0", 0f, h.progress(now), 0.0001f);
        eqf("진행률 0.25", 0.25f, h.progress(now + 25000L), 0.0001f);
        eqf("진행률 1", 1f, h.progress(now + 200000L), 0.0001f);

        /* ⑥ 경계 — 막 1ms 전 / 막 지난 뒤 */
        check("1ms 전엔 안 끊김", !h.broken(now + 99999L), "99999ms");
        check("100000ms 에 끊김", h.broken(now + 100000L), "100000ms");
        eq("1ms 전 남은 시간 1ms", 1L, h.remainingMs(now + 99999L));

        /* ⑦ 남은 시간은 0 아래 없음 */
        eq("끊어진 뒤 남은 시간 0", 0L, h.remainingMs(now + 500000L));
        eq("한참 지나도 0", 0L, h.remainingMs(now + 5000000000L));

        /* ⑧ 사람이 읽는 표기 */
        eq("30일 표기", 0L, "30일".equals(StringLife.human(30L * StringLife.DAY)) ? 0L : 1L);
        check("3일 4시간", "3일 4시간".equals(StringLife.human(3L * StringLife.DAY + 4L * StringLife.HOUR)),
                StringLife.human(3L * StringLife.DAY + 4L * StringLife.HOUR));
        check("2시간 10분", "2시간 10분".equals(StringLife.human(2L * StringLife.HOUR + 10L * StringLife.MINUTE)),
                StringLife.human(2L * StringLife.HOUR + 10L * StringLife.MINUTE));
        check("1분 2초", "1분 2초".equals(StringLife.human(62000L)), StringLife.human(62000L));
        check("40초", "40초".equals(StringLife.human(40000L)), StringLife.human(40000L));
        check("0 → 0초", "0초".equals(StringLife.human(0L)), StringLife.human(0L));
        check("음수 → 0초", "0초".equals(StringLife.human(-5000L)), StringLife.human(-5000L));
        check("라벨: 남음", "40초 남음".equals(new StringLife(now, 60000L).label(now + 20000L)),
                new StringLife(now, 60000L).label(now + 20000L));
        check("라벨: 끊어짐", "끊어졌어요".equals(new StringLife(now, 60000L).label(now + 90000L)),
                new StringLife(now, 60000L).label(now + 90000L));

        /* ⑨ 수명 표기 ↔ 되읽기 왕복 */
        long[] lifes = {StringLife.SECOND * 30L, StringLife.MINUTE * 10L, StringLife.HOUR,
                StringLife.HOUR * 3L, StringLife.DAY, StringLife.DAY * 7L, StringLife.DAY * 30L};
        for (long ms : lifes) {
            String txt = StringLife.lifeText(ms);
            eq("수명 왕복 " + txt, ms, StringLife.parseLife(txt, -1L));
        }
        eq("단위 없는 30 = 30분", 30L * StringLife.MINUTE, StringLife.parseLife("30", -1L));
        eq("모르는 표기 → 기본", StringLife.DAY, StringLife.parseLife("zzz", StringLife.DAY));
        eq("빈 문자열 → 기본", StringLife.DAY, StringLife.parseLife("", StringLife.DAY));
        eq("null → 기본", StringLife.DAY, StringLife.parseLife(null, StringLife.DAY));

        /* ⑩ JSON 왕복 · 깨진 값 */
        StringLife j = new StringLife(row(now), StringLife.DAY * 7L);
        StringLife back = StringLife.parse(j.json());
        eq("JSON setAt 왕복", j.setAt, back.setAt);
        eq("JSON life 왕복", j.lifeMs, back.lifeMs);
        check("JSON 모양", j.json().contains("\"life\":\"7d\""), j.json());

        StringLife broken1 = StringLife.parse("{oops");
        check("깨진 JSON → 기본", broken1.lifeMs == StringLife.DEFAULT_LIFE_MS, broken1.json());
        StringLife none = StringLife.parse(null);
        check("null JSON → 기본", none.lifeMs == StringLife.DEFAULT_LIFE_MS, none.json());
        StringLife legacy = StringLife.parse("{\"setAt\":" + now + ",\"lifeMs\":" + (StringLife.HOUR) + "}");
        eq("옛 형식(ms 숫자) 읽기", StringLife.HOUR, legacy.lifeMs);
        StringLife neg = StringLife.parse("{\"setAt\":" + now + ",\"life\":\"0s\"}");
        eq("0s 는 최소값으로 올림", StringLife.MIN_LIFE_MS, neg.lifeMs);

        /* ⑪ 새 거트로 교체 */
        StringLife r = new StringLife(now, StringLife.SECOND * 10L);
        check("교체 전 끊김", r.broken(now + 20000L), "20초");
        r.renew(now + 20000L);
        check("교체 뒤 안 끊김", !r.broken(now + 20000L), "교체 직후");
        eqf("교체 뒤 마모 0", 0f, r.wear(now + 20000L), 0.0001f);
        eq("교체 뒤 남은 시간", StringLife.SECOND * 10L, r.remainingMs(now + 20000L));

        /* ⑫ 수명을 바꾸면 지금부터 다시 셈 */
        StringLife c = new StringLife(now - StringLife.DAY, StringLife.DAY * 30L);
        check("바꾸기 전 1일 지남", c.wear(now) > 0.03f, "wear=" + c.wear(now));
        c.setLifeFromNow(now, StringLife.DAY);
        eqf("바꾼 뒤 마모 0", 0f, c.wear(now), 0.0001f);
        eq("바꾼 수명 1일", StringLife.DAY, c.lifeMs);

        /* ⑬ 설정 화면 프리셋 6칸이 기대값 그대로 */
        long[] presets = {30L * StringLife.DAY, 7L * StringLife.DAY, StringLife.DAY,
                StringLife.HOUR, 10L * StringLife.MINUTE, 30L * StringLife.SECOND};
        String[] names = {"30일", "7일", "1일", "1시간", "10분", "30초"};
        for (int i = 0; i < presets.length; i++) {
            check("프리셋 " + names[i] + " 표기", StringLife.human(presets[i]).equals(names[i]),
                    StringLife.human(presets[i]));
            check("프리셋 " + names[i] + " 최소/최대 안", presets[i] >= StringLife.MIN_LIFE_MS
                    && presets[i] <= StringLife.MAX_LIFE_MS, "범위 밖");
        }

        /* ⑭ 방어 — 0·음수·아주 긴 값 */
        eq("0 수명 → 최소값", StringLife.MIN_LIFE_MS, new StringLife(now, 0L).lifeMs);
        eq("음수 수명 → 최소값", StringLife.MIN_LIFE_MS, new StringLife(now, -9000L).lifeMs);
        eq("아주 긴 수명 → 최대값", StringLife.MAX_LIFE_MS, new StringLife(now, 999L * StringLife.DAY).lifeMs);
        check("setAt 0 → 지금으로", new StringLife(0L, StringLife.DAY).setAt > 0L, "setAt=0 그대로");

        System.out.println("TestStringLife: " + pass + " / " + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    static long row(long v) { return v; }
}
