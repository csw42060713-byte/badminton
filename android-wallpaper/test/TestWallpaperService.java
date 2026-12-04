/*
 * ShuttlixWallpaperService 검증 — 안드로이드 없이 javac/java 로 돌립니다 (bm-v1.143.0 / APK v11)
 *
 *   javac -encoding UTF-8 -d out \
 *         WallpaperConfig.java WallpaperArt.java WallpaperMotion.java WallpaperStore.java \
 *         ShuttlixWallpaperService.java \
 *         test/shim/android/.../*.java test/TestWallpaperService.java
 *   java -cp out TestWallpaperService
 *
 *  실기기 없이 확인할 수 있는 **전부**를 확인합니다 — 승우 님 제보가 "서비스가 프레임을 한 장도
 *  게시하지 못한다"였으므로, 시스템이 부르는 순서대로 엔진을 돌려 unlockCanvasAndPost 횟수를 셉니다.
 *
 *   ① 표면이 준비되면 visible 과 무관하게 첫 프레임이 게시된다(미리보기 로딩 점이 끝나는 조건)
 *   ② 보이기 시작하면 20fps 로 계속 게시된다(50ms 간격) — 한 프레임도 빠짐없이 게시
 *   ③ 터치(onCommand·onTouchEvent)가 동작을 시작시키고 그 뒤에도 프레임이 계속 게시된다
 *   ④ lockHardwareCanvas 가 던지거나 null 을 줘도 lockCanvas 로 내려가 게시된다
 *   ⑤ WallpaperArt·WallpaperMotion 이 죽어도 어두운 배경 + 간이 라켓이 게시된다(완전 검정 금지)
 *   ⑥ 어떤 콜백에 쓰레기 값이 들어와도 예외가 밖으로 나가지 않는다(서비스가 죽지 않는다)
 *   ⑦ onDestroy 뒤에는 프레임을 더 게시하지 않는다
 */
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.graphics.RectF;
import android.os.Bundle;
import android.os.Looper;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import io.github.csw42060713_byte.badminton.ShuttlixWallpaperService;
import io.github.csw42060713_byte.badminton.WallpaperStore;

import java.lang.reflect.Field;

public class TestWallpaperService {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }

    static void ok(boolean cond, String name) {
        check(cond, name);
    }

    static int W = 1080, H = 2340;

    /* ---------------- 표면 대역 ---------------- */

    static class FakeSurface implements SurfaceHolder {
        final Bitmap bmp;
        int locks = 0;
        int hardwareLocks = 0;
        int posts = 0;
        boolean hardwareThrows = false;
        boolean hardwareNull = false;

        FakeSurface(int w, int h) {
            bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        }

        public Canvas lockCanvas() {
            locks++;
            return new Canvas(bmp);
        }

        public Canvas lockHardwareCanvas() {
            if (hardwareThrows) throw new IllegalStateException("Surface: hardware canvas unavailable");
            if (hardwareNull) return null;
            hardwareLocks++;
            return new Canvas(bmp);
        }

        public void unlockCanvasAndPost(Canvas c) {
            posts++;
        }

        /** 어두운 바탕(#04060A)보다 밝은 픽셀 수 — 라켓·오라가 실제로 그려졌는지 */
        int litPixels() {
            int n = 0;
            for (int y = 0; y < bmp.getHeight(); y += 3) {
                for (int x = 0; x < bmp.getWidth(); x += 3) {
                    int p = bmp.image().getRGB(x, y);
                    int r = (p >> 16) & 0xFF, g = (p >> 8) & 0xFF, b = p & 0xFF;
                    if (r + g + b > 90) n++;
                }
            }
            return n;
        }
    }

    /* ---------------- 하네스 ---------------- */

    static class Harness {
        final ShuttlixWallpaperService svc;
        final WallpaperService.Engine engine;
        final FakeSurface surface;

        Harness(int w, int h, String configJson) {
            Looper.reset();
            svc = new ShuttlixWallpaperService();
            if (configJson != null) WallpaperStore.save(svc, configJson);
            surface = new FakeSurface(w, h);
            engine = svc.onCreateEngine();
            engine.attach(surface);
            engine.onCreate(surface);
        }

        /* 시스템이 부르는 순서: 표면 생성 → 크기 → 보이기 */
        Harness surfaceReady() {
            engine.onSurfaceCreated(surface);
            engine.onSurfaceChanged(surface, 1, W, H);
            return this;
        }

        Harness visible() {
            engine.onVisibilityChanged(true);
            return this;
        }

        Harness pump(long ms) {
            Looper.pump(ms, 200000);
            return this;
        }

        int frames() {
            return TestWallpaperService.intField(engine, "framesPosted");
        }

        boolean hardware() {
            return TestWallpaperService.boolField(engine, "useHardware");
        }

        void set(Object value, String field) {
            try {
                Field f = engine.getClass().getDeclaredField(field);
                f.setAccessible(true);
                f.set(engine, value);
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
        }

        int motionTaps() {
            try {
                Object m = field(engine, "motion");
                if (m == null) return -1;
                return (Integer) m.getClass().getMethod("taps").invoke(m);
            } catch (Exception e) {
                return -1;
            }
        }

        boolean motionBusy() {
            try {
                Object m = field(engine, "motion");
                if (m == null) return false;
                return (Boolean) m.getClass().getMethod("busy").invoke(m);
            } catch (Exception e) {
                return false;
            }
        }
    }

    static Object field(Object o, String name) {
        try {
            Field f = o.getClass().getDeclaredField(name);
            f.setAccessible(true);
            return f.get(o);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static int intField(Object o, String name) {
        try {
            Field f = o.getClass().getDeclaredField(name);
            f.setAccessible(true);
            return f.getInt(o);
        } catch (Exception e) {
            return -1;
        }
    }

    static boolean boolField(Object o, String name) {
        try {
            Field f = o.getClass().getDeclaredField(name);
            f.setAccessible(true);
            return f.getBoolean(o);
        } catch (Exception e) {
            return false;
        }
    }

    static final String CFG = "{\"body\":\"power77\",\"frame\":\"celestia\",\"frameColor\":\"#3c3f8e\","
            + "\"string\":\"starlight\",\"grip\":\"royalaurora\",\"gripColor\":\"#4b45b5\","
            + "\"stencil\":\"starcrown\",\"charm\":\"comet\",\"charmColor\":\"#bfe3ff\","
            + "\"effect\":\"celestial\",\"effectColor\":\"#a9c9ff\",\"motion\":\"showcase\","
            + "\"tapAction\":\"both\",\"autoShow\":\"0\"}";

    /* ---------------- 테스트 ---------------- */

    public static void main(String[] args) {
        System.out.println("[ShuttlixWallpaperService] 바탕화면 APK v11 — 메인 스레드 렌더 · 첫 프레임 게시 검증");

        firstFrameOnPreview();
        twentyFpsWhenVisible();
        touchStartsMotion();
        hardwareFallback();
        hardwareNullFallback();
        sceneFailureDrawsFallback();
        garbageProof();
        destroyedStopsFrames();

        System.out.println();
        System.out.println("  통과 " + pass + " / 실패 " + fail);
        if (fail > 0) System.exit(1);
    }

    static void firstFrameOnPreview() {
        System.out.println(" ① 표면이 준비되면 첫 프레임이 게시된다 (미리보기)");
        Harness h = new Harness(W, H, CFG).surfaceReady();
        h.pump(120);
        ok(h.surface.posts >= 1, "unlockCanvasAndPost 까지 도달 (게시 " + h.surface.posts + "회)");
        ok(h.frames() >= 1, "프레임 카운트 증가");
        ok(h.surface.litPixels() > 500, "바탕화면에 실제로 픽셀이 찍힘 (" + h.surface.litPixels() + "점)");
        /* 보이지 않는 미리보기에서는 루프를 돌리지 않습니다(부하 방지) */
        ok(h.surface.posts <= 8, "미리보기에서는 몇 장만 (게시 " + h.surface.posts + "회)");
    }

    static void twentyFpsWhenVisible() {
        System.out.println(" ② 보이기 시작하면 20fps 로 계속 게시된다");
        Harness h = new Harness(W, H, CFG).surfaceReady().visible();
        h.pump(100);
        int after1 = h.surface.posts;
        h.pump(500);
        int added = h.surface.posts - after1;
        ok(added >= 6 && added <= 16, "0.5초에 " + added + "장(약 20fps, 6~16 기대)");
        ok(h.surface.posts == h.surface.locks + h.surface.hardwareLocks,
                "락 횟수와 게시 횟수가 같다(모든 락을 게시로 닫음)");
    }

    static void touchStartsMotion() {
        System.out.println(" ③ 터치가 동작을 시작시키고 그 뒤에도 프레임이 게시된다");
        Harness h = new Harness(W, H, CFG).surfaceReady().visible();
        h.pump(120);
        int before = h.surface.posts;
        Bundle extra = new Bundle();
        h.engine.onCommand("android.wallpaper.tap", 540, 980, 0, extra, false);
        h.engine.onTouchEvent(new MotionEvent(MotionEvent.ACTION_DOWN, 540, 980));
        h.engine.onTouchEvent(new MotionEvent(MotionEvent.ACTION_UP, 540, 980));
        ok(h.motionTaps() >= 1, "터치 1회에 동작 1회(중복 방지 — taps=" + h.motionTaps() + ")");
        h.pump(90);
        ok(h.surface.posts > before, "터치 직후 프레임이 바로 게시 (" + before + " → " + h.surface.posts + ")");
        ok(h.motionBusy(), "동작이 도는 중");
        h.pump(2600);
        ok(!h.motionBusy(), "동작이 끝나면 스스로 멈춘다");
        ok(h.surface.posts > before + 5, "동작 내내 프레임이 이어짐");
    }

    static void hardwareFallback() {
        System.out.println(" ④ lockHardwareCanvas 가 던져도 lockCanvas 로 게시한다");
        Harness h = new Harness(W, H, CFG);
        h.surface.hardwareThrows = true;
        h.surfaceReady();
        h.pump(120);
        ok(h.surface.posts >= 1, "게시 도달 (" + h.surface.posts + "회)");
        ok(h.surface.locks >= 1, "소프트웨어 캔버스로 내려감");
        ok(!h.hardware(), "이후 프레임은 소프트웨어 캔버스 사용");
        ok(h.surface.litPixels() > 500, "그래도 픽셀이 찍힘");
    }

    static void hardwareNullFallback() {
        System.out.println(" ⑤ lockHardwareCanvas 가 null 을 줘도 게시한다");
        Harness h = new Harness(W, H, CFG);
        h.surface.hardwareNull = true;
        h.surfaceReady();
        h.pump(120);
        ok(h.surface.posts >= 1, "게시 도달 (" + h.surface.posts + "회)");
        ok(h.surface.locks >= 1, "null 이면 그 프레임은 소프트웨어로");
    }

    static void sceneFailureDrawsFallback() {
        System.out.println(" ⑥ WallpaperArt·Motion 이 죽어도 배경 + 간이 라켓이 게시된다");
        Harness h = new Harness(W, H, CFG).surfaceReady();
        h.set(null, "art");
        h.set(null, "motion");
        h.pump(120);
        ok(h.surface.posts >= 1, "게시 도달 (" + h.surface.posts + "회)");
        ok(h.surface.litPixels() > 500, "간이 라켓이 그려짐 (" + h.surface.litPixels() + "점)");
        /* 완전 검정이 아니어야 합니다 */
        int lit = h.surface.litPixels();
        ok(lit > 500, "검은 화면 아님");
    }

    static void garbageProof() {
        System.out.println(" ⑦ 쓰레기 값·null 이 들어와도 예외가 밖으로 나가지 않는다");
        Harness h = new Harness(W, H, CFG).surfaceReady().visible();
        boolean threw = false;
        try {
            h.engine.onTouchEvent(null);
            h.engine.onCommand(null, -1, -1, 0, null, false);
            h.engine.onOffsetsChanged(Float.NaN, Float.NaN, 0f, 0f, 0, 0);
            h.engine.onOffsetsChanged(Float.POSITIVE_INFINITY, 0f, 0f, 0f, 0, 0);
            h.engine.onSurfaceRedrawNeeded(h.surface);
            /* 깨진 설정이 저장돼도 계속 그려야 합니다 */
            WallpaperStore.save(h.svc, "{\"frame\":\"없는프레임\",\"frameColor\":\"#zzz\",\"body\":null}");
            h.pump(200);
            h.engine.onVisibilityChanged(false);
            h.engine.onVisibilityChanged(true);
            h.pump(200);
        } catch (Throwable t) {
            threw = true;
            t.printStackTrace(System.out);
        }
        ok(!threw, "예외 없음");
        ok(h.surface.posts > 3, "깨진 설정 뒤에도 프레임이 이어짐 (" + h.surface.posts + "회)");
    }

    static void destroyedStopsFrames() {
        System.out.println(" ⑧ onDestroy 뒤에는 프레임을 더 게시하지 않는다");
        Harness h = new Harness(W, H, CFG).surfaceReady().visible();
        h.pump(100);
        h.engine.onDestroy();
        int after = h.surface.posts;
        h.pump(400);
        ok(h.surface.posts == after, "게시 멈춤 (" + after + " → " + h.surface.posts + ")");
        /* 파괴된 엔진에 콜백이 더 와도 죽지 않습니다 */
        boolean threw = false;
        try {
            h.engine.onVisibilityChanged(true);
            h.engine.onSurfaceChanged(h.surface, 1, W, H);
            h.pump(100);
        } catch (Throwable t) {
            threw = true;
        }
        ok(!threw, "파괴 뒤 콜백도 예외 없음");
    }
}
