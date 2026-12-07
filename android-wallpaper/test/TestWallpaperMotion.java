/*
 * WallpaperMotion 단독 검증 — 안드로이드 없이 javac/java 로 돌립니다 (bm-v1.128.0)
 *
 *   javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
 *         test/shim/android/graphics/*.java test/TestWallpaperMotion.java
 *   java -cp out TestWallpaperMotion
 *
 *  확인하는 것 — 승우 님 제보("스매시·돌리기·임팩트·셔틀·오라가 안 나온다")의 원인이
 *  다시 생기지 않도록, 동작의 처음부터 끝까지를 숫자로 검사합니다.
 *   ① 스매시 스윙 곡선(뒤로 → 내려치기 → 제자리)과 이징의 음수 처리
 *   ② 돌리기가 **제자리 세로축 자전**인지(가로 배율 cosθ, 0 으로 사라지지 않음)
 *   ③ 임팩트가 180ms 뒤에 실제로 터지는지(파티클·링·셔틀콕 개수)
 *   ④ 동작이 끝나면 스스로 멈추고, 다음 터치에 다시 나가는지
 *   ⑤ 화면에 실제로 픽셀이 찍히는지(빈 화면이 아닌지)
 */
import android.graphics.Canvas;
import android.graphics.Paint;

import io.github.csw42060713_byte.badminton.WallpaperArt;
import io.github.csw42060713_byte.badminton.WallpaperConfig;
import io.github.csw42060713_byte.badminton.WallpaperMotion;

import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;

import javax.imageio.ImageIO;

public class TestWallpaperMotion {

    static int pass = 0, fail = 0;

    static void check(boolean ok, String name) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("  ✗ " + name);
        }
    }

    static void near(float a, float b, float tol, String name) {
        check(Math.abs(a - b) <= tol, name + " → 기대 " + b + ", 실제 " + a);
    }

    static final WallpaperConfig CFG = WallpaperConfig.parse(
            "{\"body\":\"power77\",\"frame\":\"celestia\",\"frameColor\":\"#3c3f8e\","
                    + "\"string\":\"starlight\",\"grip\":\"royalaurora\",\"gripColor\":\"#4b45b5\","
                    + "\"stencil\":\"starcrown\",\"charm\":\"comet\",\"charmColor\":\"#bfe3ff\","
                    + "\"effect\":\"celestial\",\"effectColor\":\"#a9c9ff\",\"motion\":\"showcase\"}");

    public static void main(String[] args) throws Exception {
        System.out.println("[WallpaperMotion] 바탕화면·미리보기 공용 동작 검증");

        /* ---------- ① 스윙 곡선 ---------- */
        near(WallpaperMotion.smashAngle(0f), 0f, 0.001f, "스매시 시작은 제자리");
        check(WallpaperMotion.smashAngle(0.13f) < -30f, "0.26 전에 뒤로 감는다");
        check(WallpaperMotion.smashAngle(0.26f) <= -45.9f, "가장 뒤 -46°");
        check(WallpaperMotion.smashAngle(0.48f) > 0f, "0.52 전에 앞으로 내려친다");
        near(WallpaperMotion.smashAngle(1f), 0f, 0.001f, "끝나면 제자리");

        /* 이징은 음수·1 초과를 잘라 0..1 로 — 예전 drawSpin 은 음수를 넣어 부호가 꼬였습니다 */
        near(WallpaperMotion.easeInOut(-0.5f), 0f, 0.0001f, "easeInOut 음수 → 0");
        near(WallpaperMotion.easeInOut(2f), 1f, 0.0001f, "easeInOut 1 초과 → 1");
        near(WallpaperMotion.easeIn(-0.3f), 0f, 0.0001f, "easeIn 음수 → 0");
        near(WallpaperMotion.easeOut(2f), 1f, 0.0001f, "easeOut 1 초과 → 1");
        check(WallpaperMotion.easeInOut(0.5f) - WallpaperMotion.easeInOut(0.4f) > 0f, "easeInOut 단조 증가(중반)");

        /* ---------- ② 스매시 한 번 ---------- */
        WallpaperMotion m = new WallpaperMotion();
        m.setViewport(1080, 2400, 2.75f);
        check(!m.active(), "처음엔 동작 없음");
        m.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 1000f);
        check(m.active() && m.isSmash(), "스매시 시작");
        near(m.progress(), 0f, 0.001f, "진행 0");
        near(m.sign(), 1f, 0.001f, "첫 터치는 +방향");

        /* 헤드 정타 지점 — 스윙 중에는 제자리에서 벗어납니다 */
        float padShift = (WallpaperArt.topPad(CFG) - WallpaperArt.bottomPad(CFG)) / 2f;
        m.update(0f, CFG, padShift, 540f, 1200f, 1.8f);
        float restHeadY = m.headY();
        m.update(0.13f, CFG, padShift, 540f, 1200f, 1.8f);
        check(Math.abs(m.headY() - restHeadY) > 20f, "스윙 중 헤드가 움직인다");

        /* ---------- ③ 임팩트 · 셔틀콕 ---------- */
        WallpaperMotion im = new WallpaperMotion();
        im.setViewport(1080, 2400, 2.75f);
        im.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 800f);
        im.update(0.10f, CFG, padShift, 540f, 1200f, 1.8f);
        check(im.impacts() == 0, "180ms 전에는 임팩트 없음");
        im.update(0.10f, CFG, padShift, 540f, 1200f, 1.8f);
        check(im.impacts() == 1, "180ms 뒤 임팩트가 터진다");
        check(im.particlesAlive() >= 40, "불티가 40개 이상 (" + im.particlesAlive() + ")");
        check(im.ringsAlive() >= 3, "충격 링이 3장 이상 (" + im.ringsAlive() + ")");
        check(im.shuttlesAlive() >= 1, "셔틀콕이 날아간다 (" + im.shuttlesAlive() + ")");
        check(im.shuttleY(0) >= 0f, "셔틀콕 좌표가 살아 있다");

        /* ---------- ④ 끝나면 스스로 멈춘다 ---------- */
        for (int i = 0; i < 40; i++) im.update(0.05f, CFG, padShift, 540f, 1200f, 1.8f);
        check(!im.active(), "동작 시간이 지나면 멈춘다");
        check(im.impacts() == 1, "임팩트는 한 번만");

        /* 두 번째 터치는 반대 방향 */
        im.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 800f);
        near(im.sign(), -1f, 0.001f, "두 번째 터치는 -방향");

        /* ---------- ⑤ 돌리기 = 앱과 같은 화면 안 회전(roll) ---------- */
        WallpaperMotion sm = new WallpaperMotion();
        sm.setViewport(1080, 2400, 2.75f);
        sm.start(WallpaperMotion.ACT_SPIN, CFG, 540f, 1000f);
        check(sm.isSpin(), "돌리기 시작");
        near(sm.progress(), 0f, 0.001f, "돌리기 진행 0");
        near(sm.spinAngle(), 0f, 1f, "시작은 정면(0°)");
        near(sm.spinScaleX(), 1f, 0.03f, "시작은 원래 크기");

        float maxDeg = 0f, minScale = 2f, maxScale = 0f;
        boolean landAtEnd = false;
        for (int i = 1; i <= 100; i++) {          /* 2.0초 — showcase 1.8초를 넘깁니다 */
            sm.update(0.02f, CFG, padShift, 540f, 1200f, 1.8f);
            float deg = Math.abs(sm.spinAngle());
            if (deg > maxDeg) maxDeg = deg;
            float sc = sm.spinScaleX();
            if (sc < minScale) minScale = sc;
            if (sc > maxScale) maxScale = sc;
            if (!sm.active()) landAtEnd = true;
        }
        check(maxDeg > 350f && maxDeg < 361f, "한 바퀴(360°)를 화면 안에서 돈다 (" + maxDeg + "°)");
        check(minScale > 0.70f, "회전 중에도 라켓이 사라지지 않는다 (최소 " + minScale + ")");
        check(maxScale <= 1.05f, "회전 중 크기가 튀지 않는다 (최대 " + maxScale + ")");
        near(sm.spinScaleX(), 1f, 0.03f, "360° 로 끝나면 원래 크기로 돌아온다");
        check(landAtEnd && !sm.active(), "돌리기도 끝난다");

        /* 앱 모션을 그대로 따른다 — 회전 수·길이는 js/racketcustom.js MOTION_MS 와 같은 값 */
        WallpaperConfig flip = WallpaperConfig.parse("{\"motion\":\"flip\",\"effect\":\"ice\"}");
        near(WallpaperMotion.spinTurnsOf(flip), 3f, 0.001f, "flip = 3바퀴");
        near(WallpaperMotion.spinDurOf(flip), 2.00f, 0.001f, "flip = 2.00초(앱 2000ms)");
        near(WallpaperMotion.spinDurOf(WallpaperConfig.parse("{\"motion\":\"twist\"}")), 1.70f, 0.001f, "twist = 1.70초(앱 1700ms)");
        near(WallpaperMotion.spinDurOf(WallpaperConfig.parse("{\"motion\":\"prismspin\"}")), 2.10f, 0.001f, "prismspin = 2.10초(앱 2100ms)");
        near(WallpaperMotion.spinDurOf(WallpaperConfig.parse(null)), 1.80f, 0.001f, "showcase = 1.80초(앱 1800ms)");
        near(WallpaperMotion.spinTurnsOf(WallpaperConfig.parse("{\"motion\":\"twist\"}")), 0.5f, 0.001f, "twist = 반 바퀴");
        near(WallpaperMotion.spinTurnsOf(WallpaperConfig.parse("{\"motion\":\"prismspin\"}")), 2f, 0.001f, "prismspin = 2바퀴");
        near(WallpaperMotion.spinTurnsOf(WallpaperConfig.parse(null)), 1f, 0.001f, "기본 = 한 바퀴");
        /* bm-v1.149.0 — 플레어 백스핀: 1.5바퀴 휘감기 + 반 바퀴 정착 = 2바퀴 · 1.95초 */
        near(WallpaperMotion.spinTurnsOf(WallpaperConfig.parse("{\"motion\":\"flare\"}")), 2f, 0.001f, "flare = 두 바퀴(정면 안착)");
        near(WallpaperMotion.spinDurOf(WallpaperConfig.parse("{\"motion\":\"flare\"}")), 1.95f, 0.001f, "flare = 1.95초(앱 1950ms)");

        /* flip(3바퀴)도 1080°까지 실제로 돕니다 */
        WallpaperMotion fm = new WallpaperMotion();
        fm.setViewport(1080, 2400, 2.75f);
        fm.start(WallpaperMotion.ACT_SPIN, flip, 540f, 1000f);
        float fmax = 0f;
        for (int i = 0; i < 100; i++) {
            fm.update(0.02f, flip, padShift, 540f, 1200f, 1.8f);
            float deg = Math.abs(fm.spinAngle());
            if (deg > fmax) fmax = deg;
        }
        check(fmax > 1060f && fmax < 1081f, "flip = 세 바퀴(1080°) (" + fmax + "°)");

        /* 돌리기도 링·셔틀콕을 냅니다(예전과 같은 결) */
        WallpaperMotion sm2 = new WallpaperMotion();
        sm2.setViewport(1080, 2400, 2.75f);
        sm2.start(WallpaperMotion.ACT_SPIN, CFG, 540f, 900f);
        check(sm2.ringsAlive() >= 3, "돌리기 링 3장");
        check(sm2.shuttlesAlive() >= 1, "돌리기 셔틀콕 1마리");

        /* ---------- ⑥ 화면에 실제로 그려지는가 ---------- */
        int painted = 0;
        painted += pixels(m, 0.20f, "smash");
        painted += pixels(sm2, 0.40f, "spin");
        check(painted > 0, "동작 그림이 픽셀을 남긴다 (" + painted + ")");

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    /* 동작 한 장면을 실제로 그려 보고, 배경과 다른 픽셀 수를 셉니다 */
    static int pixels(WallpaperMotion mo, float at, String tag) throws IOException {
        WallpaperConfig k = CFG;
        float padShift = (WallpaperArt.topPad(k) - WallpaperArt.bottomPad(k)) / 2f;
        WallpaperMotion mm = new WallpaperMotion();
        mm.setViewport(400, 800, 2f);
        mm.start(mo.isSpin() ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH, k, 200f, 340f);
        float acc = 0f;
        while (acc < at) {
            mm.update(0.02f, k, padShift, 200f, 400f, 0.9f);
            acc += 0.02f;
        }

        BufferedImage img = new BufferedImage(400, 800, BufferedImage.TYPE_INT_ARGB);
        Canvas c = new Canvas(img);
        Paint bg = new Paint();
        bg.setColor(0xFF070B0F);
        c.drawRect(0f, 0f, 400f, 800f, bg);

        WallpaperArt art = new WallpaperArt(k);
        final float t = 1.3f;
        c.save();
        c.translate(200f, 400f);
        c.scale(0.9f, 0.9f);
        c.translate(0f, -(k.shaftLen + k.gripLen) / 2f + padShift);
        mm.drawTrail(c, k, padShift, new WallpaperMotion.Painter() {
            public void paint(Canvas cc) {
                art.drawBehind(cc, t);
                art.drawRacket(cc, t);
                art.drawFront(cc, t);
            }
        });
        mm.pushRacket(c, k, padShift);
        art.drawBehind(c, t);
        art.drawRacket(c, t);
        art.drawFront(c, t);
        mm.popRacket(c);
        c.restore();
        mm.drawEffects(c, k);

        int count = 0;
        for (int y = 0; y < 800; y += 2) {
            for (int x = 0; x < 400; x += 2) {
                int px = img.getRGB(x, y);
                if ((px & 0xFFFFFF) != 0x070B0F) count++;
            }
        }
        try {
            File dir = new File(System.getProperty("java.io.tmpdir"), "wp-motion-check");
            dir.mkdirs();
            ImageIO.write(img, "png", new File(dir, tag + "-" + at + ".png"));
        } catch (IOException ignored) { }
        return count;
    }
}
