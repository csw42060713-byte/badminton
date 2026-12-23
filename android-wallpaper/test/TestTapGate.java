/*
 * TestTapGate — vc216 '스와이프 할때는 안돌게 · 눌렀을때만 효과되게' 회귀 시험 (안드로이드 불필요 · PC)
 *
 *   javac -encoding UTF-8 -d out app/src/main/java/com/shuttlix/wallpaper/TapGate.java test/TestTapGate.java
 *   java -cp out TestTapGate
 *
 *  확인하는 것
 *   ① 짧게 톡 누른 탭(ACTION_DOWN → ACTION_UP < 350ms)만 1회 통과
 *   ② touchSlop 을 넘게 움직인 스와이프는 ACTION_UP 에서도 통과 못 함
 *   ③ 350ms 이상 누르고 있던 길게 누르기는 통과 못 함
 *   ④ ACTION_POINTER_DOWN(멀티터치·핀치) · ACTION_CANCEL(시스템 제스처)은 취소
 *   ⑤ onOffsetsChanged 로 xOffset 이 0.002 넘게 변한 뒤 250ms 안의 탭은 스와이프 끝으로 보고 무시
 *   ⑥ xOffset 이 0.002 이하로 미세하게 흔들린 것은 스와이프가 아님
 *   ⑦ onCommand — 명확한 tap 명령만 통과, longPress·secondary·lockscreen 은 거부, 터치와 겹치면 1회만
 *   ⑧ 첫 onOffsetsChanged 는 기준값일 뿐 스와이프가 아님 (바로 다음 탭이 막히지 않음)
 */
import com.shuttlix.wallpaper.TapGate;

public class TestTapGate {

    static int pass = 0, fail = 0;

    static void check(String what, boolean ok, String detail) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("FAIL · " + what + "  (" + detail + ")");
        }
    }

    static final float SLOP = 24f;      /* 16dp × 1.5 밀도 정도 */

    /** DOWN → UP 한 번: 통과하면 true */
    static boolean tap(TapGate g, long downAt, long heldMs) {
        g.onDown(500f, 900f, downAt);
        return g.onUp(502f, 901f, downAt + heldMs, SLOP);
    }

    public static void main(String[] args) {
        System.out.println("[TapGate] vc216 스와이프 차단 · 탭 전용 필터");

        long t = 100000L;

        /* ① 짧은 탭은 통과 (한 번만) */
        TapGate g = new TapGate();
        g.onDown(500f, 900f, t);
        check("짧은 탭 1회 통과", g.onUp(501f, 900f, t + 80L, SLOP), "80ms · 이동 1px");
        check("같은 터치로 두 번 통과하지 않음", !g.onUp(501f, 900f, t + 90L, SLOP), "중복 UP");
        check("DOWN 없는 UP 은 무시", !g.onUp(500f, 900f, t + 400L, SLOP), "고아 UP");

        /* ② 스와이프 — slop 초과 이동 후 UP */
        TapGate s = new TapGate();
        long ts = t + 1000L;
        s.onDown(500f, 900f, ts);
        s.onMove(520f, 900f, SLOP);      /* 20px < 24px — 아직 탭 후보 */
        s.onMove(560f, 900f, SLOP);      /* 60px > 24px — 스와이프 */
        check("스와이프(수평 60px)는 UP 에서 동작 안 함", !s.onUp(560f, 900f, ts + 120L, SLOP), "dx=60");
        TapGate sk = new TapGate();
        long tsk = t + 1500L;
        sk.onDown(500f, 900f, tsk);
        sk.onMove(520f, 900f, SLOP);     /* 20px < 24px — 아직 탭 후보 */
        check("slop 이내 미세 이동은 아직 탭", sk.onUp(520f, 900f, tsk + 90L, SLOP), "dx=20");
        TapGate sv = new TapGate();
        long tv = t + 2000L;
        sv.onDown(500f, 900f, tv);
        sv.onMove(500f, 960f, SLOP);     /* 세로 스와이프(알림창 내리기) */
        check("세로 스와이프(60px)는 동작 안 함", !sv.onUp(500f, 960f, tv + 150L, SLOP), "dy=60");
        /* UP 좌표가 DOWN 보다 멀면 MOVE 이벤트를 못 받았어도 스와이프로 판정 */
        TapGate su = new TapGate();
        long tu = t + 3000L;
        su.onDown(100f, 900f, tu);
        check("MOVE 없이 UP 좌표만 멀어도 스와이프로 거부", !su.onUp(400f, 900f, tu + 90L, SLOP), "dx=300");
        /* slop 경계 — 정확히 slop 이면(초과 아님) 아직 탭 */
        TapGate sb = new TapGate();
        long tb = t + 3500L;
        sb.onDown(100f, 100f, tb);
        sb.onMove(100f + SLOP, 100f, SLOP);
        check("이동 거리 == slop 은 아직 탭", sb.onUp(100f + SLOP, 100f, tb + 50L, SLOP), "경계");

        /* ③ 길게 누르기 — 350ms 이상 */
        TapGate lg = new TapGate();
        check("350ms 정확히는 탭 아님", !tap(lg, t + 4000L, 350L), "held=350");
        TapGate lg2 = new TapGate();
        check("349ms 는 탭", tap(lg2, t + 5000L, 349L), "held=349");
        TapGate lg3 = new TapGate();
        check("길게 누르기 800ms 거부", !tap(lg3, t + 6000L, 800L), "held=800");

        /* ④ 멀티터치 · CANCEL */
        TapGate mp = new TapGate();
        long tm = t + 7000L;
        mp.onDown(500f, 900f, tm);
        mp.onPointerDown();
        check("두 번째 손가락(POINTER_DOWN) 후 UP 거부", !mp.onUp(500f, 900f, tm + 100L, SLOP), "핀치");
        TapGate cc = new TapGate();
        long tc = t + 8000L;
        cc.onDown(500f, 900f, tc);
        cc.onCancel();
        check("ACTION_CANCEL 후 UP 거부", !cc.onUp(500f, 900f, tc + 60L, SLOP), "시스템 제스처");
        /* 취소된 뒤 새 터치는 정상 통과 */
        check("취소 다음의 새 탭은 정상 통과", tap(cc, tc + 1000L, 90L), "새 DOWN");

        /* ⑤ onOffsetsChanged 스와이프 가드 */
        TapGate og = new TapGate();
        long to = t + 10000L;
        check("첫 onOffsetsChanged 는 스와이프가 아님", !og.onOffsetsChanged(0.5f, to), "기준값");
        check("기준값 직후 탭은 통과", tap(og, to + 10L, 80L), "첫 탭");
        check("xOffset 0.10 변화는 스와이프로 기록", og.onOffsetsChanged(0.60f, to + 1000L), "0.5→0.6");
        check("스와이프 후 100ms 안 UP 은 거부", !tap(og, to + 1050L, 50L), "가드 안");
        check("스와이프 후 249ms UP 도 거부", !tap(og, to + 1200L, 49L), "249ms");
        check("스와이프 후 250ms 지난 탭은 통과", tap(og, to + 1250L, 10L), "260ms");
        /* 가드 중에는 onCommand 도 거부 */
        check("가드 안 tap 명령 거부", !og.acceptsCommand("android.wallpaper.tap", to + 1200L), "가드");
        check("가드 밖 tap 명령 통과", og.acceptsCommand("android.wallpaper.tap", to + 1400L), "가드 밖");

        /* ⑥ 0.002 이하 미세 흔들림은 스와이프 아님 */
        TapGate jg = new TapGate();
        long tj = t + 20000L;
        jg.onOffsetsChanged(0.500f, tj);
        check("0.0015 흔들림은 스와이프 아님", !jg.onOffsetsChanged(0.5015f, tj + 10L), "미세");
        check("미세 흔들림 직후 탭 통과", tap(jg, tj + 20L, 60L), "탭");
        check("0.0021 변화는 스와이프", jg.onOffsetsChanged(0.5036f, tj + 200L), "0.0021");
        check("그 직후 탭은 거부", !tap(jg, tj + 250L, 50L), "가드");

        /* ⑦ onCommand — 명확한 tap 명령만 */
        TapGate cg = new TapGate();
        long tk = t + 30000L;
        check("android.wallpaper.tap 통과", cg.acceptsCommand("android.wallpaper.tap", tk), "tap");
        check("곧바로 겹친 tap 명령은 두 번 동작 방지(120ms)", !cg.acceptsCommand("android.wallpaper.tap", tk + 50L), "중복");
        check("120ms 지난 tap 명령은 통과", cg.acceptsCommand("android.wallpaper.tap", tk + 200L), "다음");
        for (String bad : new String[]{"android.wallpaper.longpress", "android.wallpaper.long_press",
                "android.wallpaper.secondaryTap", "android.wallpaper.lockscreen", "android.wallpaper.lock_screen"}) {
            check("ambiguous 거부: " + bad, !cg.acceptsCommand(bad, tk + 1000L), bad);
        }
        check("null 거부", !cg.acceptsCommand(null, tk + 2000L), "null");
        check("모르는 명령 거부", !cg.acceptsCommand("android.wallpaper.drag", tk + 2100L), "drag");
        check("doubleTap 통과", cg.acceptsCommand("android.wallpaper.doubleTap", tk + 3000L), "doubleTap");
        /* 터치 탭 직후 같은 순간의 tap 명령은 두 번 동작하지 않음 */
        TapGate dg = new TapGate();
        long td = t + 40000L;
        dg.onDown(10f, 10f, td);
        check("터치 탭 통과", dg.onUp(10f, 10f, td + 60L, SLOP), "터치");
        check("같은 순간 tap 명령 거부(중복 방지)", !dg.acceptsCommand("android.wallpaper.tap", td + 60L), "명령 중복");

        System.out.println((fail == 0 ? "  ✓ " : "  ✗ ") + pass + "/" + (pass + fail) + " 통과");
        if (fail > 0) System.exit(1);
    }
}
