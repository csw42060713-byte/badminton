/*
 * Shuttlix — 바탕화면 렌더 감시자 (APK v13 · 2026-12-07)
 *
 *  왜 이 파일이 생겼나 — 승우 님 제보 "설치는 됐는데 검은 화면·로딩만 뜸"이
 *  v7·v8·v9·v10·v11·v12 **여섯 번 연속**이었습니다. 그런데 여섯 벌의 코드는
 *  화면을 그리는 방식이 다 달랐는데도 결과가 똑같이 '검정'이었습니다.
 *  공통점은 하나였습니다 — **한 장도 게시되지 않아도 아무도 몰랐고, 아무도 다시 시도하지 않았다.**
 *  (`catch (Throwable ignored)` 가 모든 단계를 덮고 있었습니다.)
 *
 *  그래서 그리는 코드와 '그려졌는지 확인하는 코드'를 분리했습니다.
 *  이 클래스는 안드로이드 API 를 하나도 쓰지 않습니다 → PC 의 javac 로 그대로 시험할 수 있습니다.
 *
 *  감시자가 하는 일
 *   ① 표면이 준비됐는지(onSurfaceCreated/Changed) · 크기를 아는지 추적
 *   ② 가시성 콜백이 오지 않아도 그릴 수 있게 '그릴 조건'을 느슨하게 판단
 *   ③ 잠금/그리기/게시 시도의 성공·실패를 센다
 *   ④ **1.2초 안에 한 장도 게시되지 않으면 watchdog 발동** → 화면에 원인을 글씨로 그리게 한다
 *   ⑤ 예외가 나면 단계·클래스·메시지·스택 3줄을 보관 → 화면에 그대로 그린다
 *   ⑥ 진단 글씨는 8초만 띄우고, 그 뒤에도 회복하지 못하면 계속 다시 띄운다
 */
package io.github.csw42060713_byte.badminton;

public final class WallpaperRenderGuard {

    /* 첫 프레임을 기다려 주는 시간 — 이 시간이 지나도 게시가 0장이면 watchdog */
    public static final long FIRST_FRAME_GRACE_MS = 1200L;
    /* 예외·watchdog 글씨를 화면에 남겨 두는 시간 */
    public static final long ERROR_HOLD_MS = 8000L;
    /* watchdog 뒤에 정상으로 돌아왔을 때 아래쪽에 상태를 남겨 두는 시간 */
    public static final long RECOVER_NOTE_MS = 12000L;
    /* 연속 정상 프레임이 이만큼 쌓이면 예외 기록을 지운다 */
    public static final int CLEAR_AFTER_GOOD = 3;

    /* ---- 표면 ---- */
    private boolean surfaceReady = false;
    private long surfaceReadyAt = -1L;
    private int w = 0, h = 0;
    private boolean sizeFromCanvas = false;
    private boolean visible = false;

    /* ---- 시도/게시 ---- */
    private int attempts = 0;
    private int posts = 0;
    private int lockFails = 0;
    private int paintFails = 0;
    private long lastAttemptAt = -1L;
    private long lastPostAt = -1L;
    private int goodInARow = 0;

    /* ---- 예외 ---- */
    private String errorStage = null;
    private String errorClass = null;
    private String errorMessage = null;
    private String[] errorStack = null;
    private long errorAt = -1L;

    /* ---- watchdog ---- */
    private boolean watchdogFired = false;
    private long watchdogAt = -1L;
    private boolean watchdogRecovered = false;
    private String watchdogReason = null;

    private String lastLockError = null;

    /* ============================================================
     * 표면 생명주기
     * ============================================================ */

    public void noteSurfaceCreated(long now) {
        surfaceReady = true;
        if (surfaceReadyAt < 0L) surfaceReadyAt = now;
    }

    /** onSurfaceChanged · getSurfaceFrame · Canvas 크기 어느 길로 알았든 여기로 모입니다. */
    public void noteSurfaceChanged(int width, int height, long now) {
        if (width <= 0 || height <= 0) return;
        if (!surfaceReady) {
            surfaceReady = true;
            if (surfaceReadyAt < 0L) surfaceReadyAt = now;
        }
        w = width;
        h = height;
    }

    public void noteSurfaceDestroyed() {
        surfaceReady = false;
        surfaceReadyAt = -1L;
        w = 0;
        h = 0;
        sizeFromCanvas = false;
        visible = false;
        goodInARow = 0;
        watchdogFired = false;
        watchdogRecovered = false;
    }

    public void noteVisible(boolean v) {
        visible = v;
    }

    /** onSurfaceChanged 없이 Canvas 만 잡힌 경우 — 캔버스가 알려 준 크기를 받아들입니다. */
    public void adoptCanvasSize(int width, int height, long now) {
        if (width <= 0 || height <= 0) return;
        noteSurfaceChanged(width, height, now);
        sizeFromCanvas = true;
    }

    public boolean surfaceReady() { return surfaceReady; }
    public boolean hasSize() { return w > 0 && h > 0; }
    public int width() { return w; }
    public int height() { return h; }
    public boolean visible() { return visible; }
    public boolean sizeFromCanvas() { return sizeFromCanvas; }

    /* ============================================================
     * 그릴 때인가 — 가시성/크기 콜백이 와도 오지 않아도 한 장은 그립니다
     * ============================================================ */

    /** 표면만 있으면 그립니다. 가시성은 '속도'만 정합니다(검정 화면 방지). */
    public boolean shouldDraw() {
        return surfaceReady;
    }

    /** 다음 프레임까지 쉬는 시간 — 보이면 부드럽게, 안 보이면 아주 느리게(4fps) */
    public long nextDelayMs(boolean motionActive) {
        if (!visible) return 250L;
        return motionActive ? 16L : 50L;
    }

    /* ============================================================
     * 시도 · 게시 · 예외 기록
     * ============================================================ */

    public void noteAttempt(long now) {
        attempts++;
        lastAttemptAt = now;
    }

    /** '라켓까지 온전히 그려 게시했다' — 이때만 부릅니다. */
    public void notePosted(long now) {
        posts++;
        lastPostAt = now;
        goodInARow++;
        if (watchdogFired) {
            watchdogFired = false;
            watchdogRecovered = true;
        }
        if (errorAt > 0L && goodInARow >= CLEAR_AFTER_GOOD) {
            clearError();
        }
    }

    /** 잠금 실패 · 게시 실패 등 '프레임을 만들지 못한' 실패 */
    public void noteLockFailed(String why, long now) {
        lockFails++;
        goodInARow = 0;
        lastLockError = why;
        if (errorAt < 0L) {
            errorStage = "lock/unlock";
            errorClass = "java.lang.IllegalStateException";
            errorMessage = why;
            errorStack = null;
            errorAt = now;
        } else if ("lock/unlock".equals(errorStage)) {
            /* 계속 잠기지 않는다 — 글씨가 8초 뒤에 사라져 다시 검정이 되지 않게 시각을 갱신 */
            errorMessage = why;
            errorAt = now;
        }
    }

    public void notePaintError(String stage, Throwable t, long now) {
        paintFails++;
        goodInARow = 0;
        String cls = t == null ? "java.lang.Throwable" : t.getClass().getName();
        String msg = t == null ? "(null)" : String.valueOf(t.getMessage());
        errorStage = stage;
        errorClass = cls;
        errorMessage = msg;
        errorStack = stackOf(t);
        errorAt = now;
    }

    private void clearError() {
        errorStage = null;
        errorClass = null;
        errorMessage = null;
        errorStack = null;
        errorAt = -1L;
    }

    private static String[] stackOf(Throwable t) {
        if (t == null) return null;
        StackTraceElement[] e = t.getStackTrace();
        if (e == null) return null;
        int n = Math.min(3, e.length);
        String[] out = new String[n];
        for (int i = 0; i < n; i++) out[i] = "  at " + e[i].toString();
        return out;
    }

    public boolean hasError() { return errorAt >= 0L; }

    /* ============================================================
     * watchdog — 표면은 잡혔는데 한 장도 게시되지 않았을 때
     * ============================================================ */

    public boolean needWatchdog(long now) {
        if (!surfaceReady || surfaceReadyAt < 0L) return false;
        if (posts > 0) return false;
        if (watchdogFired) return false;
        return now - surfaceReadyAt >= FIRST_FRAME_GRACE_MS;
    }

    /** watchdog 발동 — 이 순간부터 8초 동안 화면에 진단 글씨를 그립니다. */
    public void noteWatchdog(String reason, long now) {
        watchdogFired = true;
        watchdogAt = now;
        watchdogRecovered = false;
        watchdogReason = reason;
        errorStage = "watchdog (첫 프레임 대기)";
        errorClass = null;
        errorMessage = null;
        errorStack = null;
        errorAt = now;
    }

    public boolean watchdogFired() { return watchdogFired; }
    public long watchdogAt() { return watchdogAt; }

    /* ============================================================
     * 화면에 그릴 진단 글
     * ============================================================ */

    /** 지금 화면 전체를 진단 글로 덮어야 하나? (예외·watchdog 직후 8초) */
    public boolean showDiagnostic(long now) {
        return errorAt >= 0L && (now - errorAt) <= ERROR_HOLD_MS;
    }

    /** watchdog 에서 회복했을 때, 아래쪽에만 상태를 남길 시간인가? */
    public boolean showRecoverNote(long now) {
        if (!watchdogRecovered || watchdogAt < 0L) return false;
        return now - watchdogAt <= RECOVER_NOTE_MS;
    }

    public String diagnosticTitle() {
        if (watchdogFired) return "첫 프레임이 게시되지 않았습니다";
        if (errorAt >= 0L) return "렌더 예외 · " + (errorStage == null ? "?" : errorStage);
        if (watchdogRecovered) return "첫 프레임이 늦게 시작됐습니다";
        return "";
    }

    /**
     * 진단 본문 — 사용자가 이 화면을 캡처해 보내면 원인을 100% 알 수 있게
     * "단계 · 예외 · 스택 3줄" 그리고 "표면 크기 · 경로 · 프레임 수"를 담습니다.
     */
    public String diagnosticBody(long now) {
        StringBuilder b = new StringBuilder();
        if (watchdogFired) {
            b.append("단계: [watchdog] 첫 프레임 대기\n");
            b.append(watchdogReason == null
                    ? "1.2초 동안 프레임이 한 장도 게시되지 않았습니다" : watchdogReason);
            b.append('\n');
        } else if (errorAt >= 0L) {
            b.append("단계: [").append(errorStage == null ? "?" : errorStage).append("]\n");
            if (watchdogRecovered) {
                b.append("첫 프레임이 ").append(elapsed(now, watchdogAt)).append("초 늦게 시작됐습니다\n");
            }
            b.append(errorClass == null ? "" : errorClass);
            if (errorMessage != null && errorMessage.length() > 0) {
                if (errorClass != null) b.append(": ");
                b.append(errorMessage);
            }
            if (errorClass != null) b.append('\n');
            if (errorStack != null) {
                for (int i = 0; i < errorStack.length; i++) {
                    b.append(errorStack[i]).append('\n');
                }
            }
        }
        b.append(summary(now));
        return b.toString();
    }

    /** 상태 한 줄 — 진단 화면·로그·테스트가 함께 씁니다. */
    public String summary(long now) {
        StringBuilder b = new StringBuilder();
        b.append("화면 ").append(w).append('x').append(h)
                .append(sizeFromCanvas ? "(캔버스)" : "(콜백)")
                .append(" · 보임=").append(visible ? "예" : "아니오")
                .append(" · 시도 ").append(attempts)
                .append(" · 게시 ").append(posts)
                .append(" · 잠금실패 ").append(lockFails)
                .append(" · 그리기실패 ").append(paintFails);
        if (lastPostAt > 0L) {
            b.append(" · 마지막 게시 ").append(elapsed(now, lastPostAt)).append("초 전");
        }
        return b.toString();
    }

    private static String elapsed(long now, long then) {
        if (then < 0L) return "?";
        return String.format(java.util.Locale.US, "%.1f", (now - then) / 1000f);
    }

    public int posts() { return posts; }
    public int attempts() { return attempts; }
    public int lockFails() { return lockFails; }
    public int paintFails() { return paintFails; }
    public String lastLockError() { return lastLockError; }
    public long surfaceReadyAt() { return surfaceReadyAt; }
    public long lastPostAt() { return lastPostAt; }
}
