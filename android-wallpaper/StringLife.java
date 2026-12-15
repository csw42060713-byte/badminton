/*
 * StringLife — 거트(줄) 수명 시계 (순수 자바 · 안드로이드 API 0개 → PC 에서 그대로 시험)
 *
 *  사용자가 설정한 시간이 지나면 바탕화면 라켓의 거트가 **실제로 끊어지게** 하는 계산을 한 곳에 모읍니다.
 *
 *   · setAt  — 새 거트를 맨 시각(epoch ms)
 *   · lifeMs — 그 거트의 수명(ms). 30초 ~ 365일
 *   · wear(now)   0 → 1  (수명 대비 지난 비율. 시작 직후 0, 끝에서 1)
 *   · broken(now) true  수명이 다 돼 줄이 끊어진 상태
 *   · tension(now) 1 → 0.34 → 0 (화면이 장력을 그리는 데 쓰는 값)
 *
 *  시간 단위 표기: "30d"(일) · "12h"(시간) · "30m"(분) · "30s"(초).
 *  단위가 없으면 분으로 읽습니다("30" = 30분). 저장·전송은 짧은 이 표기를 그대로 씁니다.
 *
 *  설정 화면과 바탕화면 엔진이 **같은 클래스**를 쓰므로 두 화면의 '남은 시간·끊김' 판단이 어긋나지 않습니다.
 */
package com.shuttlix.wallpaper;

public final class StringLife {

    public static final long SECOND = 1000L;
    public static final long MINUTE = 60L * SECOND;
    public static final long HOUR = 60L * MINUTE;
    public static final long DAY = 24L * HOUR;

    /** 기본 거트 수명 — 한 달(앱의 라켓 거트 교체 주기와 같은 결) */
    public static final long DEFAULT_LIFE_MS = 30L * DAY;
    /** 테스트로 바로 확인할 수 있는 가장 짧은 수명 */
    public static final long MIN_LIFE_MS = 10L * SECOND;
    public static final long MAX_LIFE_MS = 365L * DAY;

    /** 이 라켓의 거트를 맨 시각(epoch ms) */
    public long setAt;
    /** 이 거트의 수명(ms) */
    public long lifeMs;

    public StringLife() {
        this(System.currentTimeMillis(), DEFAULT_LIFE_MS);
    }

    public StringLife(long setAt, long lifeMs) {
        this.setAt = setAt > 0L ? setAt : System.currentTimeMillis();
        this.lifeMs = clampLife(lifeMs);
    }

    public static long clampLife(long ms) {
        if (ms < MIN_LIFE_MS) return MIN_LIFE_MS;
        if (ms > MAX_LIFE_MS) return MAX_LIFE_MS;
        return ms;
    }

    /* ============================================================
     * 계산
     * ============================================================ */

    /** 0(새 거트) → 1(막 끊어짐). 시계가 뒤로 가도 0 아래로 내려가지 않습니다. */
    public float wear(long now) {
        long span = lifeMs > 0L ? lifeMs : DEFAULT_LIFE_MS;
        long past = now - setAt;
        if (past <= 0L) return 0f;
        if (past >= span) return 1f;
        return (float) ((double) past / (double) span);
    }

    public boolean broken(long now) {
        long span = lifeMs > 0L ? lifeMs : DEFAULT_LIFE_MS;
        return now - setAt >= span;
    }

    /** 남은 시간(ms). 이미 끊어졌으면 0 · 시계가 뒤로 가도 수명보다 길지 않습니다. */
    public long remainingMs(long now) {
        long span = lifeMs > 0L ? lifeMs : DEFAULT_LIFE_MS;
        long left = span - (now - setAt);
        if (left > span) left = span;
        return left > 0L ? left : 0L;
    }

    /** 장력 1.0 → 0.34, 끊어지면 0. (화면이 줄의 팽팽함·처짐을 정하는 값) */
    public float tension(long now) {
        if (broken(now)) return 0f;
        float w = wear(now);
        return 1f - 0.66f * w * w;
    }

    /** 이번 수명의 '끊어질 때까지 남은 정도'를 0~1 로 — 진행 막대에 씁니다(0=막 시작, 1=끊어짐) */
    public float progress(long now) {
        return wear(now);
    }

    /* ============================================================
     * 바꾸기
     * ============================================================ */

    /** 새 거트를 맵니다 — 지금부터 다시 셉니다. */
    public void renew(long now) {
        this.setAt = now > 0L ? now : System.currentTimeMillis();
    }

    /** 수명만 바꿉니다(남은 시간은 그대로 두고 싶을 때는 renew 와 함께). */
    public void setLife(long ms) {
        this.lifeMs = clampLife(ms);
    }

    /** 수명을 바꾸면 '지금'을 새 출발점으로 삼습니다 — 사용자가 방금 고른 값이 바로 보이도록. */
    public void setLifeFromNow(long now, long ms) {
        this.lifeMs = clampLife(ms);
        renew(now);
    }

    /* ============================================================
     * 사람이 읽는 말
     * ============================================================ */

    /** "3일 남음" · "2시간 10분 남음" · "40초 남음" · "끊어졌어요" */
    public String label(long now) {
        if (broken(now)) return "끊어졌어요";
        long left = remainingMs(now);
        return human(left) + " 남음";
    }

    /** 62,000 → "1분 2초" 처럼 두 단위까지만 */
    public static String human(long ms) {
        if (ms <= 0L) return "0초";
        long s = ms / 1000L;
        long d = s / 86400L;
        long h = (s % 86400L) / 3600L;
        long m = (s % 3600L) / 60L;
        long sec = s % 60L;
        if (d > 0L) return h > 0L ? d + "일 " + h + "시간" : d + "일";
        if (h > 0L) return m > 0L ? h + "시간 " + m + "분" : h + "시간";
        if (m > 0L) return sec > 0L ? m + "분 " + sec + "초" : m + "분";
        return sec + "초";
    }

    /** 수명 표기 "30d" · "12h" · "30m" · "30s" */
    public static String lifeText(long ms) {
        if (ms % DAY == 0L) return (ms / DAY) + "d";
        if (ms % HOUR == 0L) return (ms / HOUR) + "h";
        if (ms % MINUTE == 0L) return (ms / MINUTE) + "m";
        return (ms / SECOND) + "s";
    }

    public String lifeLabel() {
        return human(lifeMs);
    }

    /* ============================================================
     * 저장 · 읽기 — {"setAt":1700000000000,"life":"30d"}
     *  · 깨진 값·모르는 값이 와도 예외 없이 기본값으로 물러납니다(설정 화면이 검게 죽지 않게).
     * ============================================================ */

    public String json() {
        return "{\"setAt\":" + setAt + ",\"life\":\"" + lifeText(lifeMs) + "\"}";
    }

    public static StringLife parse(String json) {
        long setAt = 0L;
        long life = DEFAULT_LIFE_MS;
        try {
            if (json != null) {
                String s = json.trim();
                int i = s.indexOf("\"setAt\"");
                if (i >= 0) {
                    int c = s.indexOf(':', i);
                    if (c > 0) setAt = number(s, c + 1);
                }
                int j = s.indexOf("\"life\"");
                if (j < 0) j = s.indexOf("\"lifeMs\"");
                if (j >= 0) {
                    int c = s.indexOf(':', j);
                    if (c > 0) {
                        int q = s.indexOf('"', c + 1);
                        if (q >= 0) {
                            int q2 = s.indexOf('"', q + 1);
                            if (q2 > q) life = parseLife(s.substring(q + 1, q2), life);
                        } else {
                            long raw = number(s, c + 1);
                            if (raw > 0L) life = raw;   /* 옛 형식: ms 숫자 */
                        }
                    }
                }
            }
        } catch (RuntimeException ignored) {
            return new StringLife();
        }
        if (setAt <= 0L) return new StringLife();
        return new StringLife(setAt, life);
    }

    /** 긴 숫자 하나 읽기(구분 기호에서 끊습니다) */
    private static long number(String s, int from) {
        long v = 0L;
        boolean any = false;
        for (int i = from; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= '0' && ch <= '9') {
                if (v > 900000000000000000L) break;     /* 넘침 방지 */
                v = v * 10L + (ch - '0');
                any = true;
            } else if (any) {
                break;
            } else if (ch != ' ' && ch != '"') {
                break;
            }
        }
        return any ? v : 0L;
    }

    /** "30d" → 30일 · "12h" · "30m" · "30s" · "90"(단위 없음 = 분) · 모르면 def */
    public static long parseLife(String text, long def) {
        if (text == null) return def;
        String s = text.trim().toLowerCase();
        if (s.length() == 0) return def;
        long mult;
        char last = s.charAt(s.length() - 1);
        if (last == 'd' || last == '일') {
            mult = DAY;
            s = s.substring(0, s.length() - 1);
        } else if (last == 'h' || last == '시') {
            mult = HOUR;
            s = s.substring(0, s.length() - 1);
        } else if (last == 'm' || last == '분') {
            mult = MINUTE;
            s = s.substring(0, s.length() - 1);
        } else if (last == 's' || last == '초') {
            mult = SECOND;
            s = s.substring(0, s.length() - 1);
        } else {
            mult = MINUTE;      /* 단위가 없으면 분 */
        }
        long n = number(s, 0);
        /* 숫자가 아예 없으면(오타·빈 값) 기본값, '0'이라고 적었으면 가장 짧은 수명 */
        if (n <= 0L) {
            boolean anyDigit = false;
            for (int i = 0; i < s.length(); i++) {
                char ch = s.charAt(i);
                if (ch >= '0' && ch <= '9') { anyDigit = true; break; }
            }
            return anyDigit ? MIN_LIFE_MS : clampLife(def);
        }
        if (n > 100000L) n = 100000L;
        return clampLife(n * mult);
    }
}
