/*
 * WallpaperMotion 단독 검증 — 안드로이드 없이 javac/java 로 돌립니다 (bm-v1.141.0 / APK v9)
 *
 *   javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
 *         test/shim/android/graphics/*.java test/TestWallpaperMotion.java
 *   java -cp out TestWallpaperMotion
 *
 *  확인하는 것 — 승우 님 v8 제보("돌리기 모션도 다르고 오라 스매시 임팩트가 안 되는 것 같아"):
 *   ① 스매시가 **앱 타임라인**(0.25s 젖히기 → 0.096s 스윙 → 0.03s 히트스톱 → 0.346s 정타)대로
 *      움직이고, 정타 순간 충격파 링 3겹 + 방사형 빛줄기 + 섬광 + 화면 흔들림 + 셔틀콕이 터지는지
 *   ② 돌리기가 **앱 motionPose 와 같은 자세**(roll 회전 · yaw/pitch 원근 · dy 상승 · 착지 반동)인지
 *   ③ 앱 MOTION_FX 박자(회전 피크·착지)에 링·별가루가 나가는지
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

    static WallpaperConfig cfgOf(String motion, String effect) {
        WallpaperConfig c = WallpaperConfig.parse(CFG.toJson());
        c.motion = motion;
        c.effect = effect;
        c.effectColor = WallpaperConfig.paletteOf("effect", effect);
        return c;
    }

    static final float PAD = (WallpaperArt.topPad(CFG) - WallpaperArt.bottomPad(CFG)) / 2f;

    /* update 는 한 번에 0.1초까지만 진행(실기기 프레임과 같은 제한) — 테스트도 0.02초씩 밟습니다 */
    static void advance(WallpaperMotion mo, float seconds, WallpaperConfig k, float scale) {
        float acc = 0f;
        while (acc < seconds - 0.005f) {
            float step = Math.min(0.02f, seconds - acc);
            mo.update(step, k, PAD, 540f, 1200f, scale);
            acc += step;
        }
    }

    public static void main(String[] args) throws Exception {
        System.out.println("[WallpaperMotion] 바탕화면·미리보기 공용 동작 검증 (APK v9)");

        /* ---------- ① 스매시 타임라인 · 스윙 곡선 ---------- */
        near(WallpaperMotion.smashAngleAt(0f), 0f, 0.001f, "스매시 시작은 제자리");
        check(WallpaperMotion.smashAngleAt(0.13f) < -15f, "0.25초 전에 뒤로 감는다");
        check(WallpaperMotion.smashAngleAt(WallpaperMotion.SMASH_WIND) <= -21.9f, "젖히기 끝 -22°(화면 안 스윙)");
        check(WallpaperMotion.smashAngleAt(WallpaperMotion.SMASH_HIT) > 13f, "정타 순간 앞으로 내려친다");
        near(WallpaperMotion.smashAngleAt(1f), 0f, 0.5f, "끝나면 제자리");
        near(WallpaperMotion.SMASH_HIT, 0.346f, 0.002f, "정타 시각 346ms(앱과 같음)");
        near(WallpaperMotion.SMASH_TOTAL, 1.25f, 0.001f, "전체 1.25초(앱과 같음)");

        /* 이징은 음수·1 초과를 잘라 0..1 로 */
        near(WallpaperMotion.easeInOut(-0.5f), 0f, 0.0001f, "easeInOut 음수 → 0");
        near(WallpaperMotion.easeInOut(2f), 1f, 0.0001f, "easeInOut 1 초과 → 1");

        /* ---------- ② 스매시 한 번 — 정타 전후 ---------- */
        WallpaperMotion m = new WallpaperMotion();
        m.setViewport(1080, 2400, 2.75f);
        check(!m.active(), "처음엔 동작 없음");
        m.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 1000f);
        check(m.active() && m.isSmash(), "스매시 시작");
        near(m.sign(), 1f, 0.001f, "첫 터치는 +방향");

        /* 헤드 정타 지점 — 스윙 중에는 제자리에서 크게 움직입니다 */
        m.update(0f, CFG, PAD, 540f, 1200f, 1.8f);
        float restHeadY = m.headY();
        float restHeadX = m.headX();
        advance(m, 0.15f, CFG, 1.8f);
        check(Math.abs(m.headY() - restHeadY) > 20f || Math.abs(m.headX() - restHeadX) > 20f,
                "스윙 중 헤드가 움직인다");

        WallpaperMotion im = new WallpaperMotion();
        im.setViewport(1080, 2400, 2.75f);
        im.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 800f);
        advance(im, 0.30f, CFG, 1.8f);
        check(im.impacts() == 0, "정타(346ms) 전에는 임팩트 없음");
        check(im.shakeX() == 0f && im.shakeY() == 0f, "정타 전에는 화면 흔들림 없음");
        advance(im, 0.08f, CFG, 1.8f);
        check(im.impacts() == 1, "정타에서 임팩트가 터진다");
        check(im.particlesAlive() >= 50, "불티가 50개 이상 (" + im.particlesAlive() + ")");
        check(im.ringsAlive() >= 4, "충격 링이 4장 이상 (겹 3 + 바닥) (" + im.ringsAlive() + ")");
        check(im.streaksAlive() >= 14, "방사형 빛줄기 14줄 이상 (" + im.streaksAlive() + ")");
        check(im.flashAlive(), "정타 섬광이 살아 있다");
        check(im.shuttlesAlive() >= 1, "셔틀콕이 날아간다 (" + im.shuttlesAlive() + ")");
        check(im.shuttleY(0) >= 0f, "셔틀콕 좌표가 살아 있다");
        float shake0 = Math.abs(im.shakeX()) + Math.abs(im.shakeY());
        check(shake0 > 1f, "정타 직후 화면이 흔들린다 (" + shake0 + "px)");

        /* 흔들림은 곧 잠잠해집니다 */
        for (int i = 0; i < 12; i++) im.update(0.02f, CFG, PAD, 540f, 1200f, 1.8f);
        float shake1 = Math.abs(im.shakeX()) + Math.abs(im.shakeY());
        check(shake1 < shake0, "화면 흔들림이 잦아든다");

        /* ---------- ③ 끝나면 스스로 멈춘다 ---------- */
        for (int i = 0; i < 60; i++) im.update(0.02f, CFG, PAD, 540f, 1200f, 1.8f);
        check(!im.active(), "동작 시간(1.25초)이 지나면 멈춘다");
        check(im.impacts() == 1, "임팩트는 한 번만");
        im.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 800f);
        near(im.sign(), -1f, 0.001f, "두 번째 터치는 -방향");

        /* ---------- ④ 돌리기 = 앱 motionPose 그대로 ---------- */
        /* 앱 식 그대로인지 — 값으로 확인합니다 */
        float[] pose = WallpaperMotion.poseOf("showcase", 0.5f);
        check(pose[2] > 2.0f && pose[2] < 4.4f, "쇼케이스 중반 roll 이 반 바퀴 근처 (" + pose[2] + " rad)");
        near(WallpaperMotion.poseOf("showcase", 0f)[2], 0f, 0.001f, "쇼케이스 시작 roll 0");
        check(WallpaperMotion.poseOf("showcase", 1f)[2] > 6.2f, "쇼케이스 끝은 한 바퀴(2π)");
        float[] ps = WallpaperMotion.poseOf("prismspin", 0.5f);
        check(ps[3] < -20f, "프리즘 스핀은 공중으로 떠오른다 (" + ps[3] + "px)");
        check(WallpaperMotion.poseOf("prismspin", 1f)[2] > 12.4f, "프리즘 스핀은 두 바퀴(4π)");
        check(WallpaperMotion.poseOf("flip", 1f)[2] > 18.7f, "플립은 세 바퀴(6π)");
        check(WallpaperMotion.poseOf("twist", 0.4f)[0] != 0f, "트위스트는 좌우로 비틀린다");
        float[] cs = WallpaperMotion.poseOf("showcase", 0.97f);
        check(Math.abs(cs[4] - 1f) < 0.09f, "착지 반동 sq 는 1 근처로 돌아온다");

        WallpaperMotion sm = new WallpaperMotion();
        sm.setViewport(1080, 2400, 2.75f);
        WallpaperConfig show = cfgOf("showcase", "celestial");
        sm.start(WallpaperMotion.ACT_SPIN, show, 540f, 1000f);
        check(sm.isSpin(), "돌리기 시작");
        near(sm.progress(), 0f, 0.001f, "돌리기 진행 0");
        near(sm.spinScaleX(), WallpaperMotion.spinScaleOf(0f, 1f), 0.02f, "시작은 정면");

        boolean rotates = false, shrinks = false, lifted = false, landRing = false;
        float maxRoll = 0f;
        for (int i = 0; i < 100; i++) {
            sm.update(0.02f, show, PAD, 540f, 1200f, 1.8f);
            if (Math.abs(sm.poseRollDeg()) > 30f) rotates = true;
            maxRoll = Math.max(maxRoll, Math.abs(sm.poseRollDeg()));
            if (Math.abs(sm.spinScaleX()) < 0.85f) shrinks = true;
            if (sm.poseDy() < -1f) lifted = true;
            if (i > 80 && sm.ringsAlive() >= 3) landRing = true;
        }
        check(rotates, "화면 안에서 돈다(앱 roll)");
        check(maxRoll > 300f, "한 바퀴 이상 돈다 (" + maxRoll + "°)");
        check(shrinks, "회전 중 살짝 작아진다(앱과 같은 원근)");
        check(lifted, "떠오르는 움직임이 있다(dy)");
        check(landRing, "착지 순간 링이 터진다");
        check(!sm.active(), "돌리기도 1.8초 뒤 끝난다");

        /* 회전 중 살짝 작아지는 배율 — 0 으로 사라지지 않습니다 */
        check(WallpaperMotion.spinScaleOf(3.1f, 1f) > 0.55f, "회전 배율이 0.55 아래로 안 내려간다");
        check(WallpaperMotion.spinScaleOf(0f, 1f) > 0.99f, "정면 배율 1");

        /* 앱 모션 길이·회전 수 */
        near(WallpaperMotion.spinTurnsOf(show), 1f, 0.001f, "쇼케이스 = 한 바퀴");
        near(WallpaperMotion.spinTurnsOf(cfgOf("flip", "ice")), 3f, 0.001f, "flip = 3바퀴");
        near(WallpaperMotion.spinTurnsOf(cfgOf("prismspin", "ice")), 2f, 0.001f, "prismspin = 2바퀴");
        near(WallpaperMotion.spinTurnsOf(cfgOf("twist", "ice")), 0.5f, 0.001f, "twist = 반 바퀴");
        near(WallpaperMotion.motionDur("twist"), 1.70f, 0.001f, "twist 1.7초");
        near(WallpaperMotion.motionDur("showcase"), 1.80f, 0.001f, "showcase 1.8초");
        near(WallpaperMotion.motionDur("flip"), 2.00f, 0.001f, "flip 2.0초");
        near(WallpaperMotion.motionDur("prismspin"), 2.10f, 0.001f, "prismspin 2.1초");
        near(WallpaperMotion.landAt("showcase"), 1.80f * 0.95f, 0.01f, "쇼케이스 착지 0.95 지점");
        check(WallpaperMotion.eventTimes("flip").length == 4, "flip 은 한 방 4번");

        /* 돌리기도 링·셔틀콕을 냅니다 */
        WallpaperMotion sm2 = new WallpaperMotion();
        sm2.setViewport(1080, 2400, 2.75f);
        sm2.start(WallpaperMotion.ACT_SPIN, show, 540f, 900f);
        advance(sm2, 0.66f, show, 1.8f);   /* 첫 회전 피크(0.34×1.8 = 0.61초) 지난 뒤 */
        check(sm2.ringsAlive() >= 1, "회전 피크에 링이 나간다");
        check(sm2.particlesAlive() >= 3, "회전 피크에 별가루가 나간다");

        /* ---------- ⑤ 효과별 임팩트가 다르게 터지는가 ---------- */
        String[] fx = {"celestial", "fire", "ice", "thunder", "ember", "sakura", "void", "wind", "goldbolt"};
        int styles = 0;
        java.util.Set<String> seen = new java.util.HashSet<String>();
        for (int i = 0; i < fx.length; i++) {
            WallpaperConfig k = cfgOf("showcase", fx[i]);
            seen.add(k.impactStyle());
            check(k.impactColors().length >= 4, fx[i] + " 임팩트 4색");
        }
        styles = seen.size();
        check(styles >= 6, "효과마다 임팩트 결이 다르다 (" + styles + "가지)");
        check(WallpaperConfig.parse("{\"effect\":\"celestial\"}").impactPower() >= 0.99f, "셀레스티얼 임팩트가 가장 세다");

        /* 바닥 코트 반사 — 스매시에는 납작한 타원 링이 하나 있습니다 */
        WallpaperMotion gm = new WallpaperMotion();
        gm.setViewport(1080, 2400, 2.75f);
        gm.start(WallpaperMotion.ACT_SMASH, cfgOf("showcase", "fire"), 540f, 800f);
        advance(gm, 0.40f, cfgOf("showcase", "fire"), 1.8f);
        check(gm.ringsAlive() >= 5, "바닥 코트 물결까지 링이 5장 (" + gm.ringsAlive() + ")");

        /* ---------- ⑥ 화면에 실제로 그려지는가 ---------- */
        int painted = 0;
        painted += pixels(WallpaperMotion.ACT_SMASH, 0.42f, "smash", cfgOf("showcase", "celestial"));
        painted += pixels(WallpaperMotion.ACT_SPIN, 0.90f, "spin", cfgOf("prismspin", "celestial"));
        check(painted > 0, "동작 그림이 픽셀을 남긴다 (" + painted + ")");

        /* ---------- ⑦ v9 — 프레임 예산·런타임 안전 가드 ---------- */
        /* 바탕화면은 busy() 로 다음 프레임을 16ms(모션)/33ms(대기)로 고릅니다 */
        WallpaperMotion bm = new WallpaperMotion();
        bm.setViewport(1080, 2400, 2.75f);
        check(!bm.busy(), "가만히 있을 때는 대기 프레임 — busy false");
        bm.start(WallpaperMotion.ACT_SMASH, CFG, 540f, 800f);
        check(bm.busy(), "스매시 중에는 60fps — busy true");
        for (int i = 0; i < 90; i++) bm.update(0.02f, CFG, PAD, 540f, 1200f, 1.8f);
        check(!bm.active(), "동작은 1.25초에 끝난다");
        bm.clearEffects();
        check(!bm.busy(), "효과까지 모두 사라지면 대기 프레임으로 돌아간다");

        /* 셰이더 반지름·좌표 가드 — NaN·0·Infinity 가 들어가도 예외 없이 그려야 합니다 */
        near(WallpaperArt.safeRadius(Float.NaN), 1f, 0.0001f, "반지름 NaN → 1(0 반지름 예외 방지)");
        near(WallpaperArt.safeRadius(0f), 1f, 0.0001f, "반지름 0 → 1");
        near(WallpaperArt.safeRadius(Float.POSITIVE_INFINITY), 1f, 0.0001f, "반지름 Infinity → 1");
        near(WallpaperArt.safeCoord(Float.POSITIVE_INFINITY), 0f, 0.0001f, "좌표 Infinity → 0");
        check(WallpaperArt.linear(0f, 0f, 0f, 0f, new int[]{0xFFFFFFFF, 0},
                new float[]{0f, 1f}, android.graphics.Shader.TileMode.CLAMP) != null,
                "시작·끝이 같은 LinearGradient 도 예외 없이 만듭니다");
        check(WallpaperArt.radial(0f, 0f, 0f, new int[]{0xFFFFFFFF, 0},
                new float[]{0f, 1f}, android.graphics.Shader.TileMode.CLAMP) != null,
                "반지름 0 인 RadialGradient 도 예외 없이 만듭니다");

        /* 몸통 규격이 0 으로 깨진 설정 — 한 프레임(그리기 한 번)이 죽지 않아야 합니다 */
        WallpaperConfig broken = WallpaperConfig.parse(CFG.toJson());
        broken.rx = 0f;
        broken.ry = 0f;
        broken.hoop = 0f;
        broken.shaftLen = 0;
        broken.gripLen = 0;
        boolean survived = true;
        try {
            BufferedImage img2 = new BufferedImage(300, 600, BufferedImage.TYPE_INT_ARGB);
            Canvas c2 = new Canvas(img2);
            WallpaperArt ba = new WallpaperArt(broken);
            ba.drawScene(c2, 1f);
            WallpaperMotion mb = new WallpaperMotion();
            mb.setViewport(300, 600, 2f);
            mb.start(WallpaperMotion.ACT_SMASH, broken, 150f, 250f);
            for (int i = 0; i < 80; i++) mb.update(0.02f, broken, 0f, 150f, 250f, 1f);
            mb.drawTrail(c2, broken, 0f, new WallpaperMotion.Painter() {
                public void paint(Canvas cc) { }
            });
            mb.pushRacket(c2, broken, 0f);
            mb.popRacket(c2);
            mb.drawEffects(c2, broken);
        } catch (Throwable e) {
            survived = false;
            System.out.println("    깨진 규격 그리기 예외: " + e);
        }
        check(survived, "규격이 0 인 깨진 설정도 예외 없이 그린다(검은 화면 방지 가드)");

        /* 오라 빛줄기 10가닥 — 프레임당 새 Shader 없이 그려도 픽셀이 남는지 */
        BufferedImage img3 = new BufferedImage(300, 600, BufferedImage.TYPE_INT_ARGB);
        Canvas c3 = new Canvas(img3);
        c3.drawColor(0xFF04060A);
        WallpaperArt aa = new WallpaperArt(CFG);
        c3.save();
        c3.translate(150f, 300f);
        c3.scale(0.6f, 0.6f);
        aa.drawBehind(c3, 2.2f);
        c3.restore();
        int auraPx = 0;
        for (int y = 0; y < 600; y += 2) {
            for (int x = 0; x < 300; x += 2) {
                if ((img3.getRGB(x, y) & 0xFFFFFF) != 0x04060A) auraPx++;
            }
        }
        check(auraPx > 300, "오라 빛줄기가 셰이더 없이도 보인다 (" + auraPx + " 픽셀)");

        /* 가만히 있는 동안 새 셰이더가 거의 생기지 않는지 — 발열의 핵심 지표 */
        BufferedImage warmImg = new BufferedImage(360, 720, BufferedImage.TYPE_INT_ARGB);
        Canvas wc = new Canvas(warmImg);
        WallpaperArt wa = new WallpaperArt(CFG);
        for (int i = 0; i < 160; i++) {
            wc.save();
            wc.translate(180f, 360f);
            wa.drawBehind(wc, i * 0.05f);
            wa.drawRacket(wc, i * 0.05f);
            wc.restore();
        }
        int shaderBefore = WallpaperArt.shaderAllocations;
        for (int i = 0; i < 30; i++) {
            wc.save();
            wc.translate(180f, 360f);
            wa.drawBehind(wc, 1f + i * 0.05f);
            wa.drawRacket(wc, 1f + i * 0.05f);
            wc.restore();
        }
        int shaderAfter = WallpaperArt.shaderAllocations;
        check(shaderAfter - shaderBefore <= 6,
                "가만히 30프레임에 새 셰이더 " + (shaderAfter - shaderBefore) + "개(발열 방지 · 캐시 재사용)");

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }

    /* 동작 한 장면을 실제로 그려 보고, 배경과 다른 픽셀 수를 셉니다 */
    static int pixels(int kind, float at, String tag, WallpaperConfig k) throws IOException {
        float padShift = (WallpaperArt.topPad(k) - WallpaperArt.bottomPad(k)) / 2f;
        WallpaperMotion mm = new WallpaperMotion();
        mm.setViewport(400, 800, 2f);
        mm.start(kind, k, 200f, 340f);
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
        c.translate(200f + mm.shakeX(), 400f + mm.shakeY());
        c.scale(0.9f, 0.9f);
        c.translate(0f, -(k.shaftLen + k.gripLen) / 2f + padShift);
        mm.drawTrail(c, k, padShift, new WallpaperMotion.Painter() {
            public void paint(Canvas cc) {
                art.drawRacket(cc, t);
            }
        });
        mm.pushRacket(c, k, padShift);
        art.setFace(mm.faceCos());
        art.drawBehind(c, t);
        art.drawRacket(c, t);
        art.drawFront(c, t);
        mm.popRacket(c);
        c.restore();
        c.save();
        c.translate(mm.shakeX(), mm.shakeY());
        mm.drawEffects(c, k);
        c.restore();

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
