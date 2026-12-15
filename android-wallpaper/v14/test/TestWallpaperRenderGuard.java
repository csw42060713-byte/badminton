/*
 * TestWallpaperRenderGuard — 바탕화면 감시자 단독 시험 (안드로이드 없이 javac/java)
 *
 *  실제로 v7~v12 가 검게 남았던 '콜백 순서'를 그대로 흉내 냅니다.
 *  핵심은 하나입니다 — **어떤 순서로 와도 한 장은 그려야 하고, 못 그리면 1.2초 안에 말해야 한다.**
 */
import io.github.csw42060713_byte.badminton.WallpaperRenderGuard;

public class TestWallpaperRenderGuard {

    private static int pass = 0;
    private static int fail = 0;

    public static void main(String[] args) {
        surfaceChangedThenVisible();
        visibilityNeverArrives();
        surfaceChangedNeverArrives_thenCanvasSize();
        surfaceFrameFallback();
        lockAlwaysFails_watchdog();
        paintErrorShowsDiagnostic();
        paintErrorClearsAfterGoodFrames();
        watchdogRecovers();
        destroyedStopsDrawing();
        hiddenStillDraws();
        summaryShape();
        delayPolicy();

        System.out.println(pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    /* ① 정상 순서 — surfaceCreated → surfaceChanged → visible */
    private static void surfaceChangedThenVisible() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        check("①표면생성-그릴수있음", g.shouldDraw());
        check("①크기아직없음", !g.hasSize());
        g.noteSurfaceChanged(1080, 2340, 1010);
        g.noteVisible(true);
        check("①크기", g.hasSize() && g.width() == 1080 && g.height() == 2340);
        g.noteAttempt(1020);
        g.notePosted(1030);
        check("①게시1", g.posts() == 1);
        check("①진단없음", !g.showDiagnostic(1030));
    }

    /* ② visible 콜백이 오지 않는 기기(v7 이 검게 남은 경로) — 그래도 그려야 한다 */
    private static void visibilityNeverArrives() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1010);
        /* onVisibilityChanged 를 한 번도 부르지 않음 */
        check("②보임없어도그린다", g.shouldDraw());
        check("②보임=false", !g.visible());
        g.noteAttempt(1020);
        g.notePosted(1030);
        check("②게시됨", g.posts() == 1);
        check("②watchdog불필요", !g.needWatchdog(3000));
        check("②느린간격", g.nextDelayMs(false) == 250L);
    }

    /* ③ onSurfaceChanged 가 오지 않음 — 캔버스가 알려 준 크기를 받아들인다 */
    private static void surfaceChangedNeverArrives_thenCanvasSize() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        check("③크기없음", !g.hasSize());
        g.adoptCanvasSize(1080, 2340, 1040);
        check("③캔버스크기채택", g.hasSize() && g.sizeFromCanvas());
        g.noteAttempt(1050);
        g.notePosted(1060);
        check("③게시", g.posts() == 1);
    }

    /* ③-b getSurfaceFrame 경로 */
    private static void surfaceFrameFallback() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(0, 0, 1005);   /* 0 크기는 무시 */
        check("③b0크기무시", !g.hasSize());
        g.noteSurfaceChanged(720, 1280, 1006);
        check("③b프레임크기", g.width() == 720 && !g.sizeFromCanvas());
    }

    /* ④ 캔버스를 한 번도 못 잡음 — 1.2초 뒤 watchdog 이 말해야 한다 */
    private static void lockAlwaysFails_watchdog() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        for (int t = 1010; t <= 1200; t += 40) {
            g.noteAttempt(t);
            g.noteLockFailed("java.lang.IllegalStateException: Surface has been locked", t);
        }
        check("④1.2초전에는조용", !g.needWatchdog(2100));
        check("④1.2초뒤watchdog", g.needWatchdog(2200));
        g.noteWatchdog("캔버스를 잡지 못했습니다", 2200);
        check("④진단표시", g.showDiagnostic(2210));
        String body = g.diagnosticBody(2300);
        check("④본문에단계", body.contains("watchdog") || body.contains("단계"));
        check("④본문에상태", body.contains("게시 0"));
        check("④잠금실패셈", g.lockFails() > 0);
        /* 8초가 지나면 진단 글씨는 사라지고 다시 시도 */
        check("④8초뒤진단끝", !g.showDiagnostic(2200 + WallpaperRenderGuard.ERROR_HOLD_MS + 1));
    }

    /* ⑤ 그리기 예외 — 단계·클래스·메시지·스택 3줄이 남는다 */
    private static void paintErrorShowsDiagnostic() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        Throwable t;
        try {
            throw new IllegalStateException("배율 계산 실패 scale=NaN");
        } catch (Throwable e) {
            t = e;
        }
        g.noteAttempt(1100);
        g.notePaintError("render", t, 1100);
        check("⑤진단켜짐", g.showDiagnostic(1100));
        String title = g.diagnosticTitle();
        String body = g.diagnosticBody(1200);
        check("⑤제목에단계", title.contains("render"));
        check("⑤본문에클래스", body.contains("java.lang.IllegalStateException"));
        check("⑤본문에메시지", body.contains("배율 계산 실패"));
        check("⑤본문에스택", body.contains("  at "));
        check("⑤본문에화면크기", body.contains("1080x2340"));
        check("⑤그리기실패셈", g.paintFails() == 1);
    }

    /* ⑥ 정상 프레임 3장이 쌓이면 예외 글씨를 지운다 */
    private static void paintErrorClearsAfterGoodFrames() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        Throwable t;
        try {
            throw new RuntimeException("한 번만 터짐");
        } catch (Throwable e) {
            t = e;
        }
        g.notePaintError("render", t, 1100);
        check("⑥에러있음", g.hasError());
        g.notePosted(20000);
        check("⑥1장으로는아직", g.hasError());
        g.notePosted(20020);
        g.notePosted(20040);
        check("⑥3장뒤지움", !g.hasError());
        check("⑥진단꺼짐", !g.showDiagnostic(20040));
    }

    /* ⑦ watchdog 뒤에 정상으로 돌아오면 아래쪽 회복 안내만 남는다 */
    private static void watchdogRecovers() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        g.noteWatchdog("1.2초 동안 프레임이 한 장도 게시되지 않았습니다", 2300);
        check("⑦watchdog", g.watchdogFired());
        g.notePosted(3000);
        check("⑦회복", !g.watchdogFired());
        check("⑦회복안내", g.showRecoverNote(3200));
        check("⑦안내는12초까지", g.showRecoverNote(2300 + WallpaperRenderGuard.RECOVER_NOTE_MS - 1));
        check("⑦12초뒤안내끝", !g.showRecoverNote(2300 + WallpaperRenderGuard.RECOVER_NOTE_MS + 1));
        check("⑦게시1", g.posts() == 1);
    }

    /* ⑧ 표면이 사라지면 더 그리지 않는다 */
    private static void destroyedStopsDrawing() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        g.noteVisible(true);
        g.notePosted(1010);
        g.noteSurfaceDestroyed();
        check("⑧파괴뒤안그림", !g.shouldDraw());
        check("⑧크기초기화", !g.hasSize());
        check("⑧watchdog없음", !g.needWatchdog(9000));
    }

    /* ⑨ 안 보여도 4fps 로 계속 그린다(검정 방지) — 다만 0 보다 커야 함 */
    private static void hiddenStillDraws() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteVisible(false);
        check("⑨안보여도그림", g.shouldDraw());
        check("⑨간격250", g.nextDelayMs(true) == 250L);
        g.noteVisible(true);
        check("⑨보이면16", g.nextDelayMs(true) == 16L);
        check("⑨대기50", g.nextDelayMs(false) == 50L);
    }

    /* ⑩ 상태 한 줄 형식 — 진단 화면에 그대로 찍히는 문자열 */
    private static void summaryShape() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(1000);
        g.noteSurfaceChanged(1080, 2340, 1000);
        g.noteVisible(true);
        g.noteAttempt(1010);
        g.notePosted(1020);
        String s = g.summary(2020);
        check("⑩크기", s.contains("1080x2340"));
        check("⑩보임", s.contains("보임=예"));
        check("⑩게시", s.contains("게시 1"));
        check("⑩마지막", s.contains("마지막 게시"));
    }

    /* ⑪ 프레임 간격 정책 — 16/50/250 만 나온다(0 이하 금지) */
    private static void delayPolicy() {
        WallpaperRenderGuard g = new WallpaperRenderGuard();
        g.noteSurfaceCreated(0);
        g.noteVisible(true);
        check("⑪동작16", g.nextDelayMs(true) == 16L);
        check("⑪대기50", g.nextDelayMs(false) == 50L);
        g.noteVisible(false);
        check("⑪숨김250", g.nextDelayMs(true) == 250L && 250L > 0L);
    }

    private static void check(String name, boolean ok) {
        if (ok) {
            pass++;
        } else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }
}
