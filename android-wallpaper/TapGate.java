/*
 * TapGate — 바탕화면 터치를 '정확히 짧게 톡 누른 탭' 하나만 통과시키는 문지기 (vc216 · 2026-12-23)
 *
 *  왜: vc215 까지는 ACTION_DOWN·ACTION_UP·ACTION_POINTER_DOWN 에서 무조건 play() 를 불러,
 *      홈 화면 페이지를 스와이프하거나 알림창을 내리거나 두 손가락으로 핀치할 때도
 *      라켓이 원치 않게 스매시/돌리기가 나갔습니다.
 *
 *  통과 조건(ACTION_UP 에서만 판단 — 결과는 true 를 한 번만 돌려줍니다)
 *   ① ACTION_DOWN 으로 시작한 터치일 것
 *   ② ACTION_MOVE 로 손가락이 touchSlop 을 넘어 움직이지 않았을 것 (스와이프)
 *   ③ ACTION_POINTER_DOWN · ACTION_CANCEL 이 없었을 것 (멀티터치·핀치·시스템 제스처 취소)
 *   ④ 누르고 있던 시간이 350ms 미만일 것 (길게 누르기·드래그 시작 제외)
 *   ⑤ 최근 250ms 안에 xOffset(스와이프 패럴랙스)이 0.002 이상 실제로 변하지 않았을 것
 *
 *  안드로이드 클래스에 기대지 않는 순수 Java 라 PC 단위 테스트(TestTapGate)로 그대로 검증합니다.
 */
package com.shuttlix.wallpaper;

import java.util.Locale;

public final class TapGate {

    /** 이 시간 이상 누르고 있으면 탭이 아니라 길게 누르기로 봅니다 */
    public static final long MAX_TAP_MS = 350L;
    /** 스와이프(xOffset 변화) 직후 이 시간 안의 탭은 스와이프의 끝으로 봅니다 */
    public static final long SWIPE_GUARD_MS = 250L;
    /** xOffset 이 이보다 크게 움직여야 '스와이프'로 셉니다 */
    public static final float OFFSET_EPSILON = 0.002f;
    /** 탭 터치와 tap 명령(런처에 따라 둘 다 옴)이 겹쳐 두 번 동작하지 않게 하는 간격 */
    public static final long COMMAND_DEBOUNCE_MS = 120L;

    private float downX, downY;
    private long downAt;
    private boolean down;
    private boolean moved;
    private boolean cancelled;

    private float lastX = 0.5f;
    private boolean hasX;
    private long lastSwipeAt = Long.MIN_VALUE / 4;
    private long lastTapAt = Long.MIN_VALUE / 4;

    /** 새 터치 시작(ACTION_DOWN) */
    public void onDown(float x, float y, long uptime) {
        down = true;
        downX = x;
        downY = y;
        downAt = uptime;
        moved = false;
        cancelled = false;
    }

    /** 손가락 이동(ACTION_MOVE) — slop 을 넘으면 더 이상 탭이 아닙니다 */
    public void onMove(float x, float y, float slop) {
        if (!down || moved) return;
        float dx = x - downX;
        float dy = y - downY;
        if (dx * dx + dy * dy > slop * slop) moved = true;
    }

    /** 두 번째 손가락(ACTION_POINTER_DOWN) — 멀티터치·핀치 */
    public void onPointerDown() {
        if (down) cancelled = true;
    }

    /** 시스템이 터치를 가져간 경우(ACTION_CANCEL) */
    public void onCancel() {
        cancelled = true;
        down = false;
    }

    /**
     * 손가락을 뗐을 때(ACTION_UP) — 정확히 짧은 탭일 때만 true.
     *  true 를 돌려준 순간 이 탭은 소비되므로 다시 true 가 나오지 않습니다.
     */
    public boolean onUp(float x, float y, long uptime, float slop) {
        if (!down) return false;
        onMove(x, y, slop);      /* UP 좌표도 마지막 이동으로 반영 (MOVE 를 놓쳤어도 스와이프를 잡습니다) */
        down = false;
        if (moved || cancelled) return false;
        long held = uptime - downAt;
        if (held < 0L || held >= MAX_TAP_MS) return false;
        if (inSwipeGuard(uptime)) return false;
        lastTapAt = uptime;
        return true;
    }

    /**
     * onOffsetsChanged(xOffset) — xOffset 이 실제로 변했을 때만 스와이프로 기록합니다.
     *  @return 이번 호출로 xOffset 이 0.002 이상 변했으면 true
     */
    public boolean onOffsetsChanged(float x, long uptime) {
        if (!hasX) {
            hasX = true;
            lastX = x;
            return false;               /* 첫 값은 기준값일 뿐 스와이프가 아닙니다 */
        }
        if (Math.abs(x - lastX) > OFFSET_EPSILON) {
            lastX = x;
            lastSwipeAt = uptime;
            return true;
        }
        return false;
    }

    /** 최근 250ms 안에 스와이프가 있었나 */
    public boolean inSwipeGuard(long uptime) {
        long d = uptime - lastSwipeAt;
        return d >= 0L && d < SWIPE_GUARD_MS;
    }

    /**
     * onCommand 명령 — 명확한 탭 명령만 통과.
     *  longPress · secondary · lockscreen 계열은 스와이프/시스템 제스처와 겹칠 수 있어 제외합니다.
     *  최근 스와이프 직후이거나 방금 탭 터치를 처리했으면 무시합니다.
     */
    public boolean acceptsCommand(String action, long uptime) {
        if (action == null) return false;
        if (inSwipeGuard(uptime)) return false;
        String a = action.toLowerCase(Locale.US);
        if (a.contains("longpress") || a.contains("long_press") || a.contains("secondary")
                || a.contains("lockscreen") || a.contains("lock_screen")) return false;
        if (!a.contains("tap")) return false;
        long sinceTap = uptime - lastTapAt;
        if (sinceTap >= 0L && sinceTap < COMMAND_DEBOUNCE_MS) return false;
        lastTapAt = uptime;
        return true;
    }
}
