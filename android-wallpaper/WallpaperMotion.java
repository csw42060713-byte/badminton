/*
 * WallpaperMotion — 바탕화면과 설정창 미리보기가 **같은 동작**을 그리게 하는 공용 엔진
 *
 *  bm-v1.140.0 (APK v8) — 승우 님 실기기 제보
 *    "돌리기 모션도 다르고 오라 스매시 임팩트가 안되는거 같아" 반영.
 *   ① **돌리기를 앱(js/racketcustom.js motionPose)과 1:1로** — 예전에는 세로축 자전
 *      (scale(cosθ,1), 앞뒤가 뒤집히는 Y축 회전)이라 앱의 '손목 돌리기'와 전혀 달랐습니다.
 *      이제 앱의 네 모션(twist · showcase · flip · prismspin)의 **자세 값(yaw·pitch·roll·dy·sq)을
 *      같은 식으로 계산**해, 화면 안에서 도는 roll 회전 + 회전 중 살짝 작아지는 원근 + 위아래 뜨는
 *      움직임 + 착지 반동을 그대로 냅니다. 회전 수·이징·길이도 앱과 같은 값입니다.
 *   ② **스매시를 앱 타이밍으로** — 뒤로 젖히기 0.25s → 채찍 스윙 0.096s → 히트스톱 0.03s →
 *      정타 0.346s → 폭발 0.52s (전체 1.25s). 정타 순간 화면이 짧게 흔들리고(카메라 셰이크),
 *      충격파 링 3겹 + 방사형 빛줄기 14 + 섬광 + 헤드 잔상 + 셔틀콕 고속 궤적이 함께 터집니다.
 *   ③ **효과별 임팩트** — 불·얼음·번개·보이드·물결·용암·바람·꽃잎·금빛·네온·셀레스티얼마다
 *      파티클 모양(불티·얼음 조각·번개줄기·물방울·꽃잎·별가루)과 색이 다릅니다
 *      (색은 WallpaperConfig.SMASH_PALETTE — 앱 스매시 팔레트와 같은 값).
 *
 *  좌표 약속 (서비스·미리보기 공통):
 *    · 캔버스 원점 = **라켓 전체의 가운데**(헤드와 그립 사이). 부르는 쪽이 translate·scale 로 맞춥니다.
 *    · 단위는 mm — js/racketcustom.js BODIES 와 같은 값.
 *    · padShift = (WallpaperArt.topPad - WallpaperArt.bottomPad) / 2f — 왕관·참 여백 보정.
 *    · 임팩트·셔틀콕·충격 링은 **화면 좌표** 로 그립니다(headX/headY).
 */
package io.github.csw42060713_byte.badminton;

import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

import java.util.Random;

public final class WallpaperMotion {

    /* 동작 종류 — 서비스·미리보기가 같은 값을 씁니다 */
    public static final int ACT_NONE = 0;
    public static final int ACT_SMASH = 1;
    public static final int ACT_SPIN = 2;

    /* ---------- 스매시 타임라인(초) — js/racketcustom.js 와 같은 값 ----------
     *  WIND_MS 250 · SWING_MS 96 · HITSTOP_MS 30 · HIT_AT 346 · SMASH_MS 1250 */
    public static final float SMASH_WIND = 0.250f;
    public static final float SMASH_SWING = 0.096f;
    public static final float SMASH_HITSTOP = 0.030f;
    public static final float SMASH_HIT = SMASH_WIND + SMASH_SWING;   /* 0.346s */
    public static final float SMASH_BOOM = 0.520f;
    public static final float SMASH_TOTAL = 1.250f;

    private static final float TAU = 6.2831855f;

    /* ============================================================
     * 렌더 안전 가드 (bm-v1.141.0 / APK v9)
     *  · RadialGradient 는 반지름 <= 0 이면 IllegalArgumentException
     *  · LinearGradient 는 시작·끝이 같거나 NaN/Infinity 면 그리기 단계에서 예외
     *  Math.max(1f, NaN) 은 NaN 이라서 반드시 NaN 을 먼저 걸러야 합니다.
     *  깨진 설정값이 한 프레임을 죽여 바탕화면이 얼지 않게 모든 셰이더가 이 함수를 통과합니다.
     * ============================================================ */
    static float safeRadius(float r) {
        if (Float.isNaN(r) || Float.isInfinite(r) || r < 1f) return 1f;
        return r;
    }

    static float safeCoord(float v) {
        if (Float.isNaN(v) || Float.isInfinite(v)) return 0f;
        return v;
    }

    static RadialGradient radial(float cx, float cy, float radius, int[] colors, float[] pos,
                                Shader.TileMode mode) {
        return new RadialGradient(safeCoord(cx), safeCoord(cy), safeRadius(radius), colors, pos, mode);
    }

    /** 라켓 한 자루를 그려 주는 콜백 — 잔상은 이 콜백으로 옅게 다시 그립니다. */
    public interface Painter {
        void paint(Canvas c);
    }

    /* ---- 임팩트 파티클 ---- */
    private static final int MAX_P = 300;
    private final float[] pX = new float[MAX_P];
    private final float[] pY = new float[MAX_P];
    private final float[] pVX = new float[MAX_P];
    private final float[] pVY = new float[MAX_P];
    private final float[] pLife = new float[MAX_P];
    private final float[] pMax = new float[MAX_P];
    private final float[] pSize = new float[MAX_P];
    private final float[] pGrav = new float[MAX_P];
    private final int[] pCol = new int[MAX_P];
    private final int[] pShape = new int[MAX_P];      /* 0 동그라미 · 1 마름모(얼음·꽃잎) · 2 별가루 */
    private final float[] pSpin = new float[MAX_P];

    /* ---- 충격 링 ---- */
    private static final int MAX_R = 12;
    private final float[] rX = new float[MAX_R];
    private final float[] rY = new float[MAX_R];
    private final float[] rAge = new float[MAX_R];
    private final float[] rMaxR = new float[MAX_R];
    private final float[] rSquash = new float[MAX_R];   /* 1 원 · 0.3 바닥 물결 */
    private final int[] rCol = new int[MAX_R];

    /* ---- 방사형 빛줄기 ---- */
    private static final int MAX_ST = 40;
    private final float[] tX = new float[MAX_ST];
    private final float[] tY = new float[MAX_ST];
    private final float[] tAng = new float[MAX_ST];
    private final float[] tLen = new float[MAX_ST];
    private final float[] tWid = new float[MAX_ST];
    private final float[] tAge = new float[MAX_ST];
    private final int[] tCol = new int[MAX_ST];
    private int stSlot = 0;

    /* ---- 날아가는 셔틀콕 ---- */
    private static final int MAX_S = 10;
    private final float[] sX = new float[MAX_S];
    private final float[] sY = new float[MAX_S];
    private final float[] sVX = new float[MAX_S];
    private final float[] sVY = new float[MAX_S];
    private final float[] sRot = new float[MAX_S];
    private final float[] sAge = new float[MAX_S];
    private final int[] sCol = new int[MAX_S];
    private final float[] sSize = new float[MAX_S];
    private int sSlot = 0;

    private final Random rnd = new Random();
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint glowP = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final Path path2 = new Path();
    private final RectF r = new RectF();

    private int vw = 1080, vh = 2400;
    private float density = 2.4f;

    /* ---- 지금 동작 ---- */
    private int kind = ACT_NONE;
    private float age = 0f;
    private float dur = SMASH_TOTAL;
    private float sign = 1f;
    private int taps = 0;
    private float impactIn = -1f;      /* >0 이면 이만큼 뒤에 임팩트 */
    private float tapX = 0f, tapY = 0f;
    private float headSx = 0f, headSy = 0f;
    private int impacts = 0;
    private float swingK = 1f;
    private String program = "showcase";     /* 지금 도는 모션 id */

    /* ---- 자세(앱 motionPose 와 같은 값) ---- */
    private float poseYaw = 0f, posePitch = 0f, poseRoll = 0f, poseDy = 0f, poseSq = 1f;
    private float poseDx = 0f;

    /* ---- 충격 섬광 ---- */
    private float flashAge = -1f, flashX = 0f, flashY = 0f, flashR = 0f;
    private int flashCol = 0xFFFFFFFF;

    /* ---- 화면 흔들림 ---- */
    private float shakeX = 0f, shakeY = 0f;

    /* ---- 모션 '한 방' 시각(초) — 앱 MOTION_FX 와 같은 박자 ---- */
    private final float[] EV_AT = new float[6];
    private final float[] EV_POWER = new float[6];
    private final boolean[] EV_LAND = new boolean[6];
    private int evCount = 0;
    private int evDone = 0;

    public WallpaperMotion() {
        for (int i = 0; i < MAX_P; i++) pLife[i] = 0f;
        for (int i = 0; i < MAX_R; i++) rAge[i] = 1f;
        for (int i = 0; i < MAX_ST; i++) tAge[i] = 1f;
        for (int i = 0; i < MAX_S; i++) {
            sAge[i] = 1f;
            sSize[i] = 1f;
        }
    }

    /* ============================================================
     * 바깥에서 쓰는 값
     * ============================================================ */

    public void setViewport(int w, int h, float density) {
        vw = w > 0 ? w : 1080;
        vh = h > 0 ? h : 2400;
        this.density = density > 0f ? density : 2.4f;
    }

    public int kind() { return kind; }

    public boolean active() { return kind != ACT_NONE; }

    /** 그릴 것이 남아 있는가 — 바탕화면이 다음 프레임을 16ms(60fps)로 잡을지 판단합니다.
     *  동작이 끝난 뒤에도 링·파티클·셔틀콕이 남아 있으면 부드럽게 이어서 그립니다. */
    public boolean busy() {
        if (kind != ACT_NONE) return true;
        if (flashAge >= 0f && flashAge < 0.30f) return true;
        for (int i = 0; i < MAX_P; i++) if (pLife[i] > 0f) return true;
        for (int i = 0; i < MAX_R; i++) if (rAge[i] < 1f && rAge[i] >= 0f) return true;
        for (int i = 0; i < MAX_ST; i++) if (tAge[i] < 1f) return true;
        for (int i = 0; i < MAX_S; i++) if (sAge[i] < 1f) return true;
        return false;
    }

    public boolean isSmash() { return kind == ACT_SMASH; }

    public boolean isSpin() { return kind == ACT_SPIN; }

    public float sign() { return sign; }

    public int taps() { return taps; }

    public int impacts() { return impacts; }

    /** 0..1 — 지금 동작이 얼마나 진행됐나(끝나면 1). */
    public float progress() {
        if (dur <= 0f) return 1f;
        float v = age / dur;
        if (v < 0f) v = 0f;
        if (v > 1f) v = 1f;
        return v;
    }

    /** 이번 프레임 헤드 정타 지점(화면 좌표) — 임팩트·셔틀콕이 여기서 나갑니다. */
    public float headX() { return headSx; }

    public float headY() { return headSy; }

    /** 화면 흔들림(px) — 부르는 쪽이 이만큼 translate 하면 카메라 셰이크가 됩니다. */
    public float shakeX() { return shakeX; }

    public float shakeY() { return shakeY; }

    /** 자전 앞뒤 — cos(좌우 회전). 1 정면 · 0 옆면 · -1 뒷면(WallpaperArt 가 어둡게 그립니다). */
    public float faceCos() {
        return (float) Math.cos(poseYaw);
    }

    public float poseRollDeg() { return (float) Math.toDegrees(poseRoll); }

    public float poseYaw() { return poseYaw; }

    public float posePitch() { return posePitch; }

    public float poseDy() { return poseDy; }

    public float poseSq() { return poseSq; }

    public int particlesAlive() {
        int n = 0;
        for (int i = 0; i < MAX_P; i++) if (pLife[i] > 0f) n++;
        return n;
    }

    public int ringsAlive() {
        int n = 0;
        for (int i = 0; i < MAX_R; i++) if (rAge[i] < 1f) n++;
        return n;
    }

    public int streaksAlive() {
        int n = 0;
        for (int i = 0; i < MAX_ST; i++) if (tAge[i] < 1f) n++;
        return n;
    }

    public int shuttlesAlive() {
        int n = 0;
        for (int i = 0; i < MAX_S; i++) if (sAge[i] < 1f) n++;
        return n;
    }

    public boolean flashAlive() { return flashAge >= 0f && flashAge < 0.30f; }

    /* ============================================================
     * 이징 · 스윙 곡선 — 테스트가 직접 부릅니다
     * ============================================================ */

    /** 스매시 스윙 각도(초) — 앱 타임라인 그대로: 뒤로 젖히기 0.25s → 채찍 0.096s → 따라 흐르기.
     *  각도는 그립 축 ±22° — 앱의 3D 스매시(피치·전진 이동)를 2D 에서 같은 무게감으로 옮긴 값입니다.
     *  (46°로 크게 휘두르면 화면 폭이 모자라 헤드가 화면 밖으로 나가 스윙을 줄여야 했습니다) */
    public static float smashAngleAt(float t) {
        if (t <= 0f) return 0f;
        if (t < SMASH_WIND) return -22f * easeOut(t / SMASH_WIND);
        if (t < SMASH_HIT) return -22f + 36f * (float) Math.pow((t - SMASH_WIND) / SMASH_SWING, 1.55);
        float f = t - SMASH_HIT;
        return 22f * (1f - easeInOut(Math.min(1f, f / 0.33f)));
    }

    /** 예전 이름(진행률 0..1) — 진행률을 시간으로 바꿔 같은 곡선을 씁니다 */
    public static float smashAngle(float v) {
        return smashAngleAt(clamp(v) * SMASH_TOTAL);
    }

    public static float easeOut(float k) {
        k = clamp(k);
        return 1f - (1f - k) * (1f - k);
    }

    public static float easeIn(float k) {
        k = clamp(k);
        return k * k;
    }

    public static float easeInOut(float k) {
        k = clamp(k);
        return k < 0.5f ? 2f * k * k : 1f - 2f * (1f - k) * (1f - k);
    }

    /* 앱의 easeInOut3 (큐빅) — 모션 이징이 앱과 같아야 합니다 */
    static float easeInOut3(float k) {
        k = clamp(k);
        return k < 0.5f ? 4f * k * k * k : 1f - (float) Math.pow(-2.0 * k + 2.0, 3.0) / 2f;
    }

    private static float clamp(float k) {
        if (k < 0f) k = 0f;
        if (k > 1f) k = 1f;
        return k;
    }

    /* ============================================================
     * 앱 모션 자세 — js/racketcustom.js motionPose 를 그대로 옮겼습니다.
     *   반환 {yaw, pitch, roll, dy, sq} — roll 은 라디안(화면 안 회전),
     *   yaw/pitch 는 3D 좌우/앞뒤 회전(라디안), dy 는 px(390폭 기준), sq 는 착지 눌림.
     * ============================================================ */
    public static float[] poseOf(String motion, float p) {
        float[] out = new float[5];
        poseInto(motion, p, out);
        return out;
    }

    static void poseInto(String motion, float p, float[] out) {
        p = clamp(p);
        out[0] = 0f; out[1] = 0f; out[2] = 0f; out[3] = 0f; out[4] = 1f;
        String m = motion == null ? "" : motion;

        if ("twist".equals(m)) {
            float w = p * TAU * 2f;
            float env = Math.min(1f, (float) Math.pow(clamp(p / 0.07f), 0.6));
            float rel = p > 0.9f ? 1f - easeInOut3((p - 0.9f) / 0.1f) : 1f;
            float beat = 0.88f + 0.12f * (float) Math.abs(Math.cos(w * 0.5f));
            float snp = (float) Math.sin(w * 0.5f);
            out[0] = (float) Math.sin(w) * 0.7f * env * rel * beat;
            out[1] = (float) Math.sin(p * TAU) * 0.18f * rel;
            out[2] = (float) (Math.cos(w + 0.6f) * 0.13f * rel + snp * snp * snp * 0.05f * rel);
            out[3] = (float) Math.sin(p * TAU) * 2.2f * rel;
            out[4] = 1f + 0.018f * (float) Math.abs(snp) * rel;
            return;
        }

        if ("showcase".equals(m)) {
            float t2 = clamp((p - 0.04f) / 0.92f);
            float e2;
            if (t2 <= 0.08f) e2 = (float) Math.pow(t2 / 0.08f, 1.4) * 0.055f;
            else if (t2 <= 0.95f) e2 = 0.055f + (t2 - 0.08f) * (0.893f / 0.87f);
            else e2 = 0.948f + (float) Math.pow((t2 - 0.95f) / 0.05f, 0.7) * 0.052f;
            out[2] = TAU * Math.min(1f, e2);
            out[0] = (float) Math.sin(t2 * Math.PI) * 0.26f;
            out[1] = 0.26f * (float) Math.sin(t2 * Math.PI) - 0.05f * (1f - t2);
            out[3] = -6f * (float) Math.sin(t2 * Math.PI);
            float lts = p - 0.96f;
            if (lts > 0f) {
                float decs = (float) Math.exp(-lts * 30f);
                out[4] = 1f - 0.05f * decs * (float) Math.sin(lts * 220f);
                out[3] += 4f * decs * (float) Math.sin(lts * 200f);
            }
            return;
        }

        if ("prismspin".equals(m)) {
            float ps0 = 0.12f, ps1 = 0.88f;
            float liftP = (float) Math.sin(clamp((p - 0.05f) / 0.86f) * Math.PI);
            out[3] = -liftP * 38f;
            float psp = clamp((p - ps0) / (ps1 - ps0));
            float pe = psp * psp * (3f - 2f * psp);
            out[2] = pe * TAU * 2f;
            out[0] = liftP * 0.50f + (float) Math.sin(psp * TAU) * 0.18f;
            out[1] = -liftP * 0.20f + (float) Math.sin(psp * Math.PI * 3f) * 0.055f * liftP;
            float pt = p - ps1;
            if (pt > 0f) {
                float p2 = Math.max(0f, pt - 0.03f);
                float pdec = (float) Math.exp(-p2 * 11f);
                out[3] += 4.6f * pdec * (float) Math.sin(p2 * 26f);
                out[4] = 1f - 0.045f * pdec * (float) Math.sin(p2 * 30f);
            }
            return;
        }

        /* flip — 공중 3연속 스핀 (1080°) */
        float spin0 = 0.10f, spin1 = 0.86f;
        float crouch = p < 0.08f ? (float) Math.sin((p / 0.08f) * Math.PI) * 2.4f : 0f;
        float lift = (float) Math.sin(clamp((p - 0.06f) / 0.80f) * Math.PI);
        out[3] = -lift * 54f + crouch;
        float sp = clamp((p - spin0) / (spin1 - spin0));
        float e;
        if (sp <= 0.11f) e = (float) Math.pow(sp / 0.11f, 1.45) * 0.075f;
        else if (sp <= 0.95f) e = 0.075f + (sp - 0.11f) * (0.873f / 0.84f);
        else e = 0.948f + (float) Math.pow((sp - 0.95f) / 0.05f, 0.7) * 0.052f;
        float anti = -0.18f * (float) Math.sin(clamp(p / spin0) * Math.PI);
        out[2] = anti + e * TAU * 3f;
        out[0] = lift * 0.85f + (float) Math.sin(sp * TAU) * 0.32f;
        out[1] = -lift * 0.32f + (float) Math.sin(sp * Math.PI * 3f) * 0.09f * lift;
        float lt = p - spin1;
        if (lt > 0f) {
            float l2 = Math.max(0f, lt - 0.035f);
            float dec = (float) Math.exp(-l2 * 9f);
            out[3] += 7f * dec * (float) Math.sin(l2 * 30f);
            out[4] = 1f - 0.075f * dec * (float) Math.sin(l2 * 34f);
        }
    }

    /* 앱 모션 길이(초) — MOTION_MS 와 같은 값 */
    public static float motionDur(String motion) {
        if ("twist".equals(motion)) return 1.70f;
        if ("showcase".equals(motion)) return 1.80f;
        if ("flip".equals(motion)) return 2.00f;
        if ("prismspin".equals(motion)) return 2.10f;
        return 1.80f;
    }

    /** 앱 MOTION_FX 의 '한 방' 시각(초) — spin(회전 피크)과 land(착지) */
    public static float[] eventTimes(String motion) {
        float d = motionDur(motion);
        float[] f = eventFractions(motion);
        float[] out = new float[f.length];
        for (int i = 0; i < f.length; i++) out[i] = f[i] * d;
        return out;
    }

    public static float[] eventFractions(String motion) {
        if ("twist".equals(motion)) return new float[]{0.20f, 0.47f, 0.72f, 0.90f};
        if ("flip".equals(motion)) return new float[]{0.33f, 0.52f, 0.72f, 0.86f};
        if ("prismspin".equals(motion)) return new float[]{0.30f, 0.52f, 0.74f, 0.90f};
        return new float[]{0.34f, 0.64f, 0.95f};
    }

    public static float[] eventPowers(String motion) {
        if ("twist".equals(motion)) return new float[]{0.42f, 0.52f, 0.58f, 0.72f};
        if ("flip".equals(motion)) return new float[]{0.55f, 0.70f, 0.85f, 1.00f};
        if ("prismspin".equals(motion)) return new float[]{0.52f, 0.70f, 0.88f, 1.00f};
        return new float[]{0.55f, 0.70f, 0.85f};
    }

    /* 마지막 '한 방'(착지) 시각 — 화면 흔들림·셔틀콕이 여기 맞춰 터집니다 */
    public static float landAt(String motion) {
        float[] f = eventFractions(motion);
        return f[f.length - 1] * motionDur(motion);
    }

    /* ============================================================
     * 시작 — 한 번의 터치
     * ============================================================ */

    public void start(int kind, WallpaperConfig k, float x, float y) {
        this.kind = (kind == ACT_SPIN) ? ACT_SPIN : ACT_SMASH;
        age = 0f;
        taps++;
        sign = (taps % 2 == 0) ? -1f : 1f;
        tapX = (x > 0f) ? x : vw * 0.5f;
        tapY = (y > 0f) ? y : vh * 0.42f;
        poseYaw = 0f;
        posePitch = 0f;
        poseRoll = 0f;
        poseDy = 0f;
        poseDx = 0f;
        poseSq = 1f;
        shakeX = 0f;
        shakeY = 0f;
        evDone = 0;
        evCount = 0;

        if (this.kind == ACT_SMASH) {
            dur = SMASH_TOTAL;
            impactIn = SMASH_HIT;
            return;
        }

        /* 돌리기 — 앱에서 고른 모션(twist·showcase·flip·prismspin)을 그대로 따릅니다 */
        program = WallpaperConfig.motionOf(k == null ? null : k.motion);
        dur = motionDur(program);
        impactIn = -1f;
        float[] f = eventFractions(program);
        float[] pw = eventPowers(program);
        for (int i = 0; i < f.length && i < EV_AT.length; i++) {
            EV_AT[i] = f[i] * dur;
            EV_POWER[i] = pw[i];
            EV_LAND[i] = (i == f.length - 1);
            evCount = i + 1;
        }
    }

    /* 앱 모션의 회전 수 — 테스트·미리보기용 */
    public static float spinTurnsOf(WallpaperConfig k) {
        String m = (k == null || k.motion == null) ? "" : k.motion;
        if ("flip".equals(m)) return 3f;
        if ("prismspin".equals(m)) return 2f;
        if ("twist".equals(m)) return 0.5f;
        return 1f;
    }

    public static float spinDurOf(WallpaperConfig k) {
        return motionDur(k == null ? null : k.motion);
    }

    public String program() { return program; }

    /* ============================================================
     * 진행 — 매 프레임
     * ============================================================ */

    public void update(float dt, WallpaperConfig k, float padShift,
                       float cx, float cy, float scale) {
        if (dt < 0f) dt = 0f;
        if (dt > 0.1f) dt = 0.1f;

        updateSwingLimit(k, padShift, scale);

        if (kind != ACT_NONE) {
            float before = age;
            age += dt;

            if (kind == ACT_SMASH) {
                /* 스매시 자세 — 뒤로 젖히기 → 스윙 → 따라 흐르기 */
                float a = age;
                if (a > SMASH_HIT + SMASH_HITSTOP) a -= SMASH_HITSTOP;   /* 히트스톱 */
                if (a < SMASH_WIND) {
                    float e = easeOut(a / SMASH_WIND);
                    posePitch = -0.55f * e;
                    poseYaw = -0.46f * e;
                    poseDx = 10f * e;
                    poseDy = -8f * e;
                } else if (a < SMASH_HIT) {
                    float q = (a - SMASH_WIND) / SMASH_SWING;
                    float e = (float) Math.pow(clamp(q), 1.55);
                    posePitch = -0.55f + 0.97f * e;
                    poseYaw = -0.46f + 0.66f * e;
                    poseDx = 10f + (-30f - 10f) * e;
                    poseDy = -8f + (16f + 8f) * e;
                } else {
                    float f = a - SMASH_HIT;
                    float out = easeOut(Math.min(1f, f / 0.07f));
                    posePitch = 0.42f + 0.18f * out;
                    poseYaw = 0.20f + 0.10f * out;
                    poseDx = -30f - 10f * out;
                    poseDy = 16f + 6f * out;
                    float home = clamp((f - 0.11f) / 0.43f);
                    float h = easeInOut(home);
                    posePitch *= (1f - h);
                    poseYaw *= (1f - h);
                    poseDx *= (1f - h);
                    poseDy *= (1f - h);
                }
                poseRoll = 0f;
                poseSq = 1f;

                if (impactIn > 0f) {
                    impactIn -= dt;
                    if (impactIn <= 0f) {
                        impactIn = -1f;
                        updateHead(k, padShift, cx, cy, scale);
                        spawnImpact(k, headSx, headSy, tapX, tapY);
                        addShake(9f * (vw / 390f));
                    }
                }
                if (before < SMASH_HIT && age >= SMASH_HIT) {
                    /* 정타 순간의 히트스톱 — 짧게 멈칫하는 무게감 */
                    updateHead(k, padShift, cx, cy, scale);
                }
            } else {
                float p = progress();
                poseInto(program, p, POSE_TMP);
                poseYaw = POSE_TMP[0];
                posePitch = POSE_TMP[1];
                poseRoll = POSE_TMP[2] * sign;
                poseDy = POSE_TMP[3];
                poseSq = POSE_TMP[4];

                /* 앱 MOTION_FX 박자에 맞춰 작은 터짐 · 착지 한 방 */
                while (evDone < evCount && age >= EV_AT[evDone]) {
                    fireSpinEvent(EV_LAND[evDone], EV_POWER[evDone], k);
                    evDone++;
                }
            }

            updateHead(k, padShift, cx, cy, scale);

            if (age >= dur) {
                kind = ACT_NONE;
                age = 0f;
                impactIn = -1f;
                poseRoll = 0f;
                poseYaw = 0f;
                posePitch = 0f;
                poseDy = 0f;
                poseSq = 1f;
            }
        }

        /* 화면 흔들림 감쇠 */
        if (shakeX != 0f || shakeY != 0f) {
            float amp = (float) Math.hypot(shakeX, shakeY);
            amp *= (float) Math.pow(0.0008f, dt);          /* 약 0.15초에 절반 */
            if (amp < 0.6f) {
                shakeX = 0f;
                shakeY = 0f;
            } else {
                float a = (float) Math.atan2(shakeY, shakeX);
                shakeX = (float) Math.cos(a) * amp;
                shakeY = (float) Math.sin(a) * amp;
            }
        }
        if (flashAge >= 0f) {
            flashAge += dt;
            if (flashAge > 0.34f) flashAge = -1f;
        }

        stepParticles(dt);
        stepRings(dt);
        stepStreaks(dt);
        stepShuttles(dt);
    }

    private final float[] POSE_TMP = new float[5];

    /* 착지·회전 피크의 한 방 — 링·별가루·화면 흔들림 */
    private void fireSpinEvent(boolean land, float power, WallpaperConfig k) {
        float hx = headSx, hy = headSy;
        int[] cols = k == null ? WallpaperConfig.defaults().impactColors() : k.impactColors();
        float minDim = Math.min(vw, vh);
        if (land) {
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[1], 230), minDim * (0.34f + 0.10f * power));
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[0], 210), minDim * 0.24f);
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[2], 190), minDim * 0.15f);
            burstSparks(hx, hy, cols, (int) (10 + 12 * power), 260f * power + 120f, 0f);
            spawnStreaks(hx, hy, cols, 8, minDim * 0.16f);
            spawnShuttle(k, hx, hy, rnd.nextFloat() < 0.5f ? -1f : 1f, true);
            startFlash(hx, hy, minDim * 0.20f, cols[0]);
            addShake(7f * power * (vw / 390f));
        } else {
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[2], 190), minDim * (0.13f + 0.06f * power));
            burstSparks(hx, hy, cols, 8, 200f + 180f * power, 0f);
        }
    }

    /* 화면 흔들림 더하기 — 방향은 매번 다르게 */
    private void addShake(float amp) {
        double a = rnd.nextDouble() * Math.PI * 2.0;
        shakeX = (float) Math.cos(a) * amp;
        shakeY = (float) Math.sin(a) * amp * 0.55f;
    }

    /* 라켓 좌표(헤드 중심이 0) — 그립 끝과 라켓 가운데(회전축) */
    static float gripY(WallpaperConfig k) {
        return k.ry + k.shaftLen + k.gripLen;
    }

    static float centerY(WallpaperConfig k) {
        return gripY(k) * 0.5f;
    }

    /* 화면 폭에 맞춘 스윙 각도 — 헤드가 화면 폭의 36% 를 넘지 않게 */
    private void updateSwingLimit(WallpaperConfig k, float padShift, float scale) {
        if (k == null || !(scale > 0f)) return;
        float headLocalY = -(k.shaftLen + k.gripLen) / 2f + padShift;
        float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
        float reachPx = Math.abs(gy - headLocalY) * scale;
        if (!(reachPx > 1f)) {
            swingK = 1f;
            return;
        }
        float kk = (vw * 0.44f) / (reachPx * 0.3746f);          /* sin 22° — 스윙 각도에 맞춘 여유 */
        if (kk < 0.55f) kk = 0.55f;
        if (kk > 1f) kk = 1f;
        swingK = kk;
    }

    /** 이번 프레임 스윙 각도(도) — 화면에 맞춰 줄어든 값 */
    public float swingAngle() {
        return smashAngleAt(age) * sign * swingK;
    }

    /** 이번 프레임 헤드 정타 지점 — 스윙·자전으로 라켓이 움직이면 같이 따라갑니다. */
    public void updateHead(WallpaperConfig k, float padShift, float cx, float cy, float scale) {
        if (k == null) return;
        /* 부르는 쪽이 translate(0, m0) 한 뒤 라켓을 그립니다 — 그만큼 헤드가 위로 올라가 있습니다 */
        float m0 = -(k.shaftLen + k.gripLen) / 2f + padShift;
        float hx = 0f, hy = m0;
        if (kind == ACT_SMASH) {
            float gy = gripY(k);
            double rad = Math.toRadians(swingAngle());
            float dy = -gy;                                 /* 헤드(0)에서 그립 끝까지 */
            float dyK = vw / 390f;
            hx = (float) (-Math.sin(rad) * dy) + poseDx * dyK;
            hy = m0 + gy + (float) (Math.cos(rad) * dy) + poseDy * dyK;
        } else if (kind == ACT_SPIN) {
            /* 자전 — 라켓 가운데를 축으로 헤드도 그 둘레를 돕니다 */
            float mid = centerY(k);
            float off = -mid;                               /* 축에서 헤드까지(음수 = 위) */
            double r = poseRoll;
            float sc = spinScaleOf(poseRoll, poseSq);
            hx = (float) (-Math.sin(r) * off) * sc * (float) Math.cos(poseYaw);
            hy = m0 + mid + (float) (Math.cos(r) * off) * sc + poseDy * (vw / 390f);
        }
        headSx = cx + hx * scale;
        headSy = cy + hy * scale;
    }

    /* ============================================================
     * 라켓 변환 — 스매시는 그립 축, 돌리기는 제자리 회전(앱 roll)
     * ============================================================ */

    /** 캔버스를 저장하고 라켓 자세를 적용합니다. 반드시 popRacket 과 짝. */
    public void pushRacket(Canvas c, WallpaperConfig k, float padShift) {
        c.save();
        if (k == null) return;
        float dyK = vw / 390f;
        if (kind == ACT_SMASH) {
            float gy = gripY(k);
            c.translate(0f, gy);
            c.rotate(swingAngle());
            c.translate(0f, -gy);
            /* 스윙하며 살짝 앞으로 눌리는 원근(앱 POSE_HIT 의 yaw) */
            float sy = (float) Math.cos(posePitch * 0.55f);
            if (sy < 0.72f) sy = 0.72f;
            c.scale(1f, sy);
            /* 앱 스매시의 이동(dx·dy) — 뒤로 갔다가 앞·아래로 내려치며 따라 흐릅니다 */
            c.translate(poseDx * dyK, poseDy * dyK);
        } else if (kind == ACT_SPIN) {
            /* ① 라켓 가운데를 축으로 화면 안 회전(앱 roll) + 회전 중 살짝 작아짐.
             *  라켓 가운데는 헤드에서 (ry + 샤프트 + 그립)/2 만큼 아래 —
             *  캔버스 원점은 헤드 자리라, 그만큼 옮겨서 돌립니다. */
            float mid = centerY(k);
            float sc = spinScaleOf(poseRoll, poseSq);
            c.translate(0f, mid);
            c.scale(sc, sc);
            c.rotate((float) Math.toDegrees(poseRoll));
            c.translate(0f, -mid);
            /* ② 좌우 회전(yaw)에 따른 가로 원근 — 옆으로 돌면 좁아집니다 */
            float sx = (float) Math.cos(poseYaw);
            if (sx < -1f) sx = -1f;
            if (sx > 1f) sx = 1f;
            float ax = (float) Math.abs(sx);
            if (ax < 0.42f) ax = 0.42f;
            c.scale(sx < 0f ? -ax : ax, 1f);
            /* ③ 앞뒤 회전(pitch)에 따른 세로 원근 */
            float sy = (float) Math.cos(posePitch);
            if (sy < 0.62f) sy = 0.62f;
            if (sy > 1.05f) sy = 1.05f;
            c.scale(1f, sy);
            /* ④ 위로 떠오르는 움직임(flip · prismspin) */
            c.translate(0f, poseDy * dyK);
        }
    }

    /* 앱과 같은 '회전 중 살짝 작아짐' — 360° 부근에서 화면 밖으로 나가지 않게 */
    public static float spinScaleOf(float roll, float sq) {
        float s = 1f - 0.38f * Math.min(1f, Math.abs(roll) / 3.1f);
        if (sq > 0f) s *= sq;
        return s;
    }

    public void popRacket(Canvas c) {
        c.restore();
    }

    /** 자전 가로 배율 — 호환용(예전 테스트·미리보기) */
    public float spinScaleX() {
        return spinScaleOf(poseRoll, poseSq) * (float) Math.cos(poseYaw);
    }

    /** 자전 각도(라디안) — 잔상·광택이 같이 씁니다 */
    public float spinAngle() {
        return poseRoll;
    }

    /* ============================================================
     * 잔상 · 스윙 궤적 — 라켓을 그리기 전에
     * ============================================================ */

    public void drawTrail(Canvas c, WallpaperConfig k, float padShift, Painter painter) {
        if (k == null || painter == null || kind == ACT_NONE) return;

        if (kind == ACT_SMASH) {
            drawSwingArc(c, k, padShift);
            float gy = gripY(k);
            /* 헤드 잔상 **1장** — bm-v1.141.0(APK v9): 두 장을 saveLayerAlpha 로 겹치면
             *  오프스크린 비트맵을 두 번 만들며 발열·터치 먹통을 만들었습니다(승우 님 제보).
             *  이제 프레임당 saveLayerAlpha 는 최대 1회입니다. */
            float past = Math.max(0f, age - 0.022f);
            c.save();
            c.translate(0f, gy);
            c.rotate(smashAngleAt(past) * sign * swingK);
            c.translate(0f, -gy);
            layer(c, k, 46, painter);
            c.restore();
        } else {
            float dyK = vw / 390f;
            float pivot = centerY(k);
            float[] past = POSE_TMP2;
            /* 잔상 2장 — 라켓 가운데를 축으로 돈 '지나온 자세'(앱 모션 블러와 같은 결) */
            for (int gi = 1; gi >= 1; gi--) {
                float pp = Math.max(0f, progress() - gi * 0.05f);
                poseInto(program, pp, past);
                float roll = past[2] * sign;
                float sc = spinScaleOf(roll, past[4]);
                c.save();
                c.translate(0f, pivot);
                c.scale(sc, sc);
                c.rotate((float) Math.toDegrees(roll));
                c.translate(0f, -pivot);
                float sx2 = (float) Math.cos(past[0]);
                float ax = Math.max(0.42f, Math.abs(sx2));
                c.scale(sx2 < 0f ? -ax : ax, 1f);
                c.translate(0f, past[3] * dyK);
                layer(c, k, 34, painter);
                c.restore();
            }
        }
    }

    private final float[] POSE_TMP2 = new float[5];

    /* 옅은 잔상 한 장 — saveLayerAlpha 로 통째로 흐리게
     *  bm-v1.141.0 — alpha/영역이 비었거나 NaN 이면 레이어를 열지 않습니다(빈 레이어는 낭비입니다). */
    private void layer(Canvas c, WallpaperConfig k, int alpha, Painter painter) {
        if (c == null || k == null || painter == null || alpha <= 0) return;
        float left = -k.rx * 2.4f;
        float right = k.rx * 2.4f;
        float top = -k.ry * 2.8f;
        float bot = k.ry + k.shaftLen + k.gripLen + 150f;
        if (!finite(left) || !finite(right) || !finite(top) || !finite(bot)) return;
        if (!(right > left) || !(bot > top)) return;
        c.saveLayerAlpha(left, top, right, bot, alpha);
        try {
            painter.paint(c);
        } catch (Throwable ignored) {
            /* 잔상 한 장이 실패해도 라켓 본체는 그대로 그립니다 */
        } finally {
            c.restore();
        }
    }

    private static boolean finite(float v) {
        return !Float.isNaN(v) && !Float.isInfinite(v);
    }

    /* 스윙 궤적 — 헤드가 지나온 하얀 호 */
    private void drawSwingArc(Canvas c, WallpaperConfig k, float padShift) {
        float gy = gripY(k);
        float radius = gy;
        if (!(radius > 1f)) return;
        float now = swingAngle();
        float before = smashAngleAt(Math.max(0f, age - 0.12f)) * sign * swingK;
        float a0 = Math.min(now, before), a1 = Math.max(now, before);
        if (a1 - a0 < 2f) return;
        r.set(-radius, gy - radius, radius, gy + radius);
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1.5f, k.hoop * 0.9f) * (1f - progress() * 0.4f));
        float fade = 1f - clamp(age / SMASH_TOTAL);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (160 * fade)));
        c.drawArc(r, -90f + a0, a1 - a0, false, p);
        p.setStrokeWidth(1.6f);
        p.setColor(WallpaperArt.withAlpha(0xFFEAF6FF, (int) (220 * fade)));
        c.drawArc(r, -90f + a0, a1 - a0, false, p);
    }

    /* ============================================================
     * 임팩트 · 셔틀콕 · 링 — 라켓을 그린 뒤 화면 좌표로
     * ============================================================ */

    public void drawEffects(Canvas c, WallpaperConfig k) {
        if (kind == ACT_SPIN) drawSpinGlow(c, k);
        drawRings(c);
        drawStreaks(c);
        drawParticles(c);
        drawShuttles(c);
        drawIncoming(c, k);
        drawFlash(c);
    }

    private void drawIncoming(Canvas c, WallpaperConfig k) {
        if (kind != ACT_SMASH) return;
        if (age > SMASH_HIT) return;
        float q = clamp(age / SMASH_HIT);
        /* 멀리(오른쪽 위)에서 정타 지점으로 — 빠를수록 잔상이 길어집니다 */
        float x0 = headSx + vw * 0.30f, y0 = headSy - vh * 0.30f;
        float e = (float) Math.pow(q, 1.5);
        float x = x0 + (headSx - x0) * e;
        float y = y0 + (headSy - y0) * e - (float) Math.sin(q * Math.PI) * vh * 0.03f;
        float sc = 0.34f + 0.66f * e;
        int col = k == null ? 0xFFFFFFFF : k.impactColors()[0];
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 4; i >= 1; i--) {
            float qq = Math.max(0f, q - i * 0.03f);
            float ee = (float) Math.pow(qq, 1.5);
            float gx = x0 + (headSx - x0) * ee;
            float gy = y0 + (headSy - y0) * ee;
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (70 * q * (1f - i / 6f))));
            c.drawCircle(gx, gy, Math.max(1.5f, 3.5f * density * sc * (1f - i / 8f)), p);
        }
        /* 셔틀콕 — 깃 세 장 + 코르크 */
        float sz = 13f * density * sc;
        c.save();
        c.translate(x, y);
        c.rotate((float) Math.toDegrees(Math.atan2(headSy - y0, headSx - x0)) + 90f + (float) Math.sin(q * 7f) * 6f);
        p.setStyle(Paint.Style.FILL);
        for (int f = -1; f <= 1; f++) {
            path.reset();
            path.moveTo(0f, 2f);
            path.lineTo(f * 4.4f - 3.8f, sz * 0.92f);
            path.lineTo(f * 4.4f + 3.8f, sz * 0.92f);
            path.close();
            p.setColor(WallpaperArt.withAlpha(0xFFF7FBFA, 230));
            c.drawPath(path, p);
        }
        p.setColor(0xFFFFFFFF);
        c.drawCircle(0f, 0f, sz * 0.32f, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1f, sz * 0.06f));
        p.setColor(WallpaperArt.withAlpha(col, 220));
        c.drawCircle(0f, 0f, sz * 0.32f, p);
        c.restore();
    }

    private void drawSpinGlow(Canvas c, WallpaperConfig k) {
        int col = (k == null || k.effectColor == 0) ? 0xFFE8F5C8 : k.effectColor;
        float p2 = progress();
        float pulse = (float) Math.abs(Math.sin(p2 * Math.PI));
        float rad = Math.min(vw, vh) * (0.20f + 0.18f * pulse);
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(radial(headSx, headSy, Math.max(1f, rad),
                new int[]{WallpaperArt.withAlpha(col, (int) (150 * pulse)),
                        WallpaperArt.withAlpha(col, 0),},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(headSx, headSy, Math.max(1f, rad), glowP);
        glowP.setShader(null);
    }

    private void startFlash(float x, float y, float radius, int color) {
        flashAge = 0f;
        flashX = x;
        flashY = y;
        flashR = radius;
        flashCol = color;
    }

    private void drawFlash(Canvas c) {
        if (flashAge < 0f) return;
        float t = clamp(flashAge / 0.30f);
        float a = (float) Math.pow(1f - t, 1.6);
        if (a <= 0.01f) return;
        float rad = Math.max(1f, flashR * (0.5f + 1.2f * t));
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(radial(flashX, flashY, rad,
                new int[]{WallpaperArt.withAlpha(0xFFFFFFFF, (int) (170 * a)),
                        WallpaperArt.withAlpha(flashCol, (int) (96 * a)),
                        WallpaperArt.withAlpha(flashCol, 0)},
                new float[]{0f, 0.36f, 1f}, Shader.TileMode.CLAMP));
        c.drawCircle(flashX, flashY, Math.max(1f, rad), glowP);
        glowP.setShader(null);
    }

    /* ---------- 스매시 임팩트 — 앱처럼 여러 겹으로 ---------- */
    private void spawnImpact(WallpaperConfig k, float hx, float hy, float tx, float ty) {
        impacts++;
        WallpaperConfig cfg = k == null ? WallpaperConfig.defaults() : k;
        int[] cols = cfg.impactColors();
        float power = cfg.impactPower();
        float minDim = Math.min(vw, vh);
        String style = cfg.impactStyle();
        int count = (int) (34 + 16 * power);

        /* ① 파티클 — 효과 결에 맞는 모양·색·중력 */
        burstSparks(hx, hy, cols, count, 420f + 760f * power, gravityOf(style));
        /* ② 충격파 링 3겹 — 바깥 · 가운데 · 코어(하얀) */
        spawnRing(hx, hy, WallpaperArt.withAlpha(cols[2], 226), minDim * (0.44f + 0.10f * power));
        spawnRing(hx, hy, WallpaperArt.withAlpha(cols[1], 214), minDim * 0.30f);
        spawnRing(hx, hy, WallpaperArt.withAlpha(cols[0], 240), minDim * 0.19f);
        /* ③ 손가락 자리 작은 물결 */
        spawnRing(tx, ty, WallpaperArt.withAlpha(cols[2], 170), minDim * 0.13f);
        /* ④ 바닥 코트 반사 — 화면 아래 코트에 퍼지는 타원 물결 + 빛무리 */
        float courtY = vh * 0.80f;
        spawnRingSquash(vw * 0.5f, courtY, WallpaperArt.withAlpha(cols[2], 120), vw * 0.36f, 0.24f);
        spawnRingSquash(vw * 0.5f, courtY, WallpaperArt.withAlpha(cols[1], 95), vw * 0.24f, 0.22f);
        /* ⑤ 방사형 빛줄기 14 — 정타 지점에서 사방으로 */
        spawnStreaks(hx, hy, cols, 14, minDim * (0.22f + 0.10f * power));
        /* ⑥ 섬광 */
        startFlash(hx, hy, minDim * (0.15f + 0.04f * power), cols[1]);
        /* ⑦ 셔틀콕 */
        spawnShuttle(cfg, hx, hy, rnd.nextFloat() < 0.5f ? -1f : 1f, true);
        /* ⑧ 효과별 한 방 — 불꽃 고리·얼음 결정·번개 줄기 등 */
        styleBurst(cfg, hx, hy, cols, power, style);
    }

    private static float gravityOf(String style) {
        if ("fire".equals(style) || "lava".equals(style)) return -420f;   /* 불티는 위로 */
        if ("wind".equals(style) || "blossom".equals(style)) return 240f;
        return 900f;
    }

    private void styleBurst(WallpaperConfig cfg, float hx, float hy, int[] cols,
                            float power, String style) {
        float minDim = Math.min(vw, vh);
        if ("ice".equals(style) || "celestial".equals(style)) {
            /* 얼음 결정·프리즘 조각 — 마름모 조각이 사방으로 튀고, 유리 같은 고리가 하나 더 */
            burstShards(hx, hy, cols, 14, minDim * 0.34f);
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[1], 170), minDim * 0.40f);
            spawnStreaks(hx, hy, cols, 10, minDim * 0.26f);
        } else if ("thunder".equals(style)) {
            /* 번개 줄기 — 굵고 긴 빛줄기 10 + 흰 심 */
            spawnStreaks(hx, hy, cols, 10, minDim * 0.34f);
            spawnStreaks(hx, hy, new int[]{0xFFFFFFFF, cols[0], cols[2], cols[1]}, 6, minDim * 0.40f);
        } else if ("water".equals(style)) {
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[1], 180), minDim * 0.36f);
            spawnRing(hx, hy, WallpaperArt.withAlpha(cols[0], 150), minDim * 0.26f);
        } else if ("void".equals(style)) {
            spawnRing(hx, hy, WallpaperArt.withAlpha(0xFF8F6BFF, 200), minDim * 0.30f);
        } else if ("gold".equals(style) || "neon".equals(style)) {
            spawnStreaks(hx, hy, cols, 10, minDim * 0.34f);
        }
    }


    private void burstSparks(float x, float y, int[] cols, int n, float speed, float grav) {
        int shape = 0;
        for (int i = 0; i < n; i++) {
            int slot = -1;
            for (int j = 0; j < MAX_P; j++) {
                if (pLife[j] <= 0f) {
                    slot = j;
                    break;
                }
            }
            if (slot < 0) break;
            double a = (Math.PI * 2.0) * i / n + (rnd.nextDouble() - 0.5) * 0.30;
            float sp = (speed * (0.55f + rnd.nextFloat() * 0.85f)) * density * 0.42f;
            pX[slot] = x;
            pY[slot] = y;
            pVX[slot] = (float) Math.cos(a) * sp;
            pVY[slot] = (float) Math.sin(a) * sp - 120f * density;
            pGrav[slot] = grav * density;
            pMax[slot] = 0.60f + rnd.nextFloat() * 0.55f;
            pLife[slot] = pMax[slot];
            pSize[slot] = (1.7f + rnd.nextFloat() * 2.8f) * density;
            pCol[slot] = cols[i % cols.length];
            pShape[slot] = shape;
            pSpin[slot] = rnd.nextFloat() * 6.28f;
        }
    }

    /* 마름모·조각 파티클 — 얼음 결정·꽃잎·프리즘 조각 */
    private void burstShards(float x, float y, int[] cols, int n, float speed) {
        for (int i = 0; i < n; i++) {
            int slot = -1;
            for (int j = 0; j < MAX_P; j++) {
                if (pLife[j] <= 0f) { slot = j; break; }
            }
            if (slot < 0) return;
            double a = (Math.PI * 2.0) * i / n + 0.15;
            float sp = speed * (0.55f + rnd.nextFloat() * 0.75f) * density * 0.9f;
            pX[slot] = x;
            pY[slot] = y;
            pVX[slot] = (float) Math.cos(a) * sp;
            pVY[slot] = (float) Math.sin(a) * sp - 90f * density;
            pGrav[slot] = 620f * density;
            pMax[slot] = 0.75f + rnd.nextFloat() * 0.5f;
            pLife[slot] = pMax[slot];
            pSize[slot] = (3.0f + rnd.nextFloat() * 3.4f) * density;
            pCol[slot] = cols[i % cols.length];
            pShape[slot] = 1;
            pSpin[slot] = rnd.nextFloat() * 6.28f;
        }
    }

    private void spawnStreaks(float x, float y, int[] cols, int n, float len) {
        for (int i = 0; i < n; i++) {
            int slot = stSlot % MAX_ST;
            stSlot++;
            tX[slot] = x;
            tY[slot] = y;
            tAng[slot] = (float) (Math.PI * 2.0 * i / n + 0.2);
            tLen[slot] = len * (0.6f + rnd.nextFloat() * 0.8f);
            tWid[slot] = (1.8f + rnd.nextFloat() * 2.4f) * density;
            tAge[slot] = 0f;
            tCol[slot] = (i % 3 == 0) ? cols[0] : cols[2];
        }
    }

    private void spawnShuttle(WallpaperConfig k, float x, float y, float dir, boolean strong) {
        int slot = sSlot % MAX_S;
        sSlot++;
        sX[slot] = x;
        sY[slot] = y;
        sVX[slot] = dir * (strong ? 640f : 330f) * density * (0.85f + rnd.nextFloat() * 0.35f);
        sVY[slot] = -(strong ? 820f : 460f) * density * (0.85f + rnd.nextFloat() * 0.3f);
        sRot[slot] = 0f;
        sAge[slot] = 0f;
        int[] cols = (k == null ? WallpaperConfig.defaults() : k).impactColors();
        sCol[slot] = cols[0];
        sSize[slot] = strong ? 1.05f : 0.82f;
    }

    private void spawnRing(float x, float y, int color, float maxR) {
        spawnRingSquash(x, y, color, maxR, 1f);
    }

    private void spawnRingSquash(float x, float y, int color, float maxR, float squash) {
        for (int i = 0; i < MAX_R; i++) {
            if (rAge[i] >= 1f || rAge[i] < 0f) {
                rX[i] = x;
                rY[i] = y;
                rAge[i] = 0f;
                rMaxR[i] = maxR;
                rSquash[i] = squash;
                rCol[i] = color;
                return;
            }
        }
    }

    private void stepRings(float dt) {
        for (int i = 0; i < MAX_R; i++) {
            if (rAge[i] >= 1f) continue;
            rAge[i] += dt / 0.55f;
        }
    }

    private void stepStreaks(float dt) {
        for (int i = 0; i < MAX_ST; i++) {
            if (tAge[i] >= 1f) continue;
            tAge[i] += dt / 0.36f;
        }
    }

    private void stepParticles(float dt) {
        for (int i = 0; i < MAX_P; i++) {
            if (pLife[i] <= 0f) continue;
            pLife[i] -= dt;
            if (pLife[i] <= 0f) continue;
            float drag = 1f - 2.0f * dt;
            if (drag < 0.62f) drag = 0.62f;
            pVX[i] *= drag;
            pVY[i] = pVY[i] * drag + pGrav[i] * dt;
            pX[i] += pVX[i] * dt;
            pY[i] += pVY[i] * dt;
        }
    }

    private void drawRings(Canvas c) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        for (int i = 0; i < MAX_R; i++) {
            if (rAge[i] >= 1f || rAge[i] < 0f) continue;
            float pr = rAge[i];
            float ease = 1f - (1f - pr) * (1f - pr);
            float radius = rMaxR[i] * ease;
            float sq = rSquash[i] <= 0f ? 1f : rSquash[i];
            r.set(rX[i] - radius, rY[i] - radius * sq, rX[i] + radius, rY[i] + radius * sq);
            p.setStrokeWidth(Math.max(0.8f, 10f * (1f - pr)) * density);
            p.setColor(WallpaperArt.withAlpha(rCol[i], (int) (205 * (1f - pr))));
            c.drawOval(r, p);
            p.setStrokeWidth(Math.max(0.5f, 4.2f * (1f - pr)) * density);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (160 * (1f - pr))));
            c.drawOval(r, p);
        }
    }

    private void drawStreaks(Canvas c) {
        for (int i = 0; i < MAX_ST; i++) {
            if (tAge[i] >= 1f) continue;
            float t = tAge[i];
            float a = (1f - t) * (1f - t);
            float grow = 0.35f + 0.65f * (1f - (1f - t) * (1f - t));
            float len = tLen[i] * grow;
            float x0 = tX[i] + (float) Math.cos(tAng[i]) * len * 0.30f;
            float y0 = tY[i] + (float) Math.sin(tAng[i]) * len * 0.30f;
            float x1 = tX[i] + (float) Math.cos(tAng[i]) * len;
            float y1 = tY[i] + (float) Math.sin(tAng[i]) * len;
            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(tWid[i] * 1.9f);
            p.setColor(WallpaperArt.withAlpha(tCol[i], (int) (120 * a)));
            c.drawLine(x0, y0, x1, y1, p);
            p.setStrokeWidth(tWid[i]);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (215 * a)));
            c.drawLine(x0, y0, x1, y1, p);
        }
    }

    private void drawParticles(Canvas c) {
        p.reset();
        p.setAntiAlias(true);
        for (int i = 0; i < MAX_P; i++) {
            if (pLife[i] <= 0f) continue;
            float ratio = pLife[i] / pMax[i];
            float radius = pSize[i] * (0.35f + 0.65f * ratio) * (1f + 0.35f * (1f - ratio));
            /* 뒤 glow */
            p.setStyle(Paint.Style.FILL);
            p.setColor(WallpaperArt.withAlpha(pCol[i], (int) (52 * ratio)));
            c.drawCircle(pX[i], pY[i], radius * 1.9f, p);
            /* 몸통 */
            p.setColor(WallpaperArt.withAlpha(pCol[i], (int) (245 * ratio)));
            if (pShape[i] == 1) {
                c.save();
                c.translate(pX[i], pY[i]);
                c.rotate((float) Math.toDegrees(pSpin[i]) + (1f - ratio) * 220f);
                path.reset();
                path.moveTo(0f, -radius * 1.5f);
                path.lineTo(radius, 0f);
                path.lineTo(0f, radius * 1.5f);
                path.lineTo(-radius, 0f);
                path.close();
                c.drawPath(path, p);
                c.restore();
            } else {
                c.drawCircle(pX[i], pY[i], radius, p);
            }
        }
    }

    private void stepShuttles(float dt) {
        for (int i = 0; i < MAX_S; i++) {
            if (sAge[i] >= 1f) continue;
            sAge[i] += dt / 1.15f;
            if (sAge[i] >= 1f) continue;
            sVY[i] += 780f * density * dt;
            sVX[i] *= (1f - 0.85f * dt);
            sX[i] += sVX[i] * dt;
            sY[i] += sVY[i] * dt;
            sRot[i] = (float) Math.toDegrees(Math.atan2(sVY[i], sVX[i])) + 90f;
        }
    }

    /* 셔틀콕 — 깃 · 코르크 · 빛나는 꼬리 */
    private void drawShuttles(Canvas c) {
        /* 셔틀콕 — 깃 · 코르크 · 빛나는 꼬리 (화면 앞으로 빠르게 지나갑니다) */
        for (int i = 0; i < MAX_S; i++) {
            if (sAge[i] >= 1f) continue;
            float fade = 1f - sAge[i];
            float sz = 21f * density * (sSize[i] <= 0f ? 1f : sSize[i]);

            glowP.reset();
            glowP.setAntiAlias(true);
            glowP.setStyle(Paint.Style.FILL);
            /* ⓪ 뒤에 은은한 빛 — 파티클 틈에서도 셔틀콕이 보이게 */
            glowP.setShader(radial(sX[i], sY[i], sz * 2.6f,
                    new int[]{WallpaperArt.withAlpha(0xFFFFFFFF, (int) (130 * fade)),
                            WallpaperArt.withAlpha(sCol[i], (int) (70 * fade)),
                            WallpaperArt.withAlpha(sCol[i], 0)},
                    new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(sX[i], sY[i], safeRadius(sz * 2.6f), glowP);
            glowP.setShader(null);

            p.reset();
            p.setAntiAlias(true);
            p.setStyle(Paint.Style.FILL);
            for (int k = 1; k <= 6; k++) {
                float gx = sX[i] - sVX[i] * 0.016f * k;
                float gy = sY[i] - sVY[i] * 0.016f * k;
                float ga = (1f - k / 6.5f) * fade;
                p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (115 * ga)));
                c.drawCircle(gx, gy, sz * 0.36f * (1f - k * 0.10f), p);
                p.setColor(WallpaperArt.withAlpha(sCol[i], (int) (95 * ga)));
                c.drawCircle(gx, gy, sz * 0.64f * (1f - k * 0.10f), p);
            }

            c.save();
            c.translate(sX[i], sY[i]);
            c.rotate(sRot[i]);

            for (int f = -1; f <= 1; f++) {
                float spread = f * 5.2f;
                path.reset();
                path.moveTo(0f, 2f);
                path.lineTo(spread - 4.6f, sz * 0.95f);
                path.lineTo(spread + 4.6f, sz * 0.95f);
                path.close();
                p.setStyle(Paint.Style.FILL);
                p.setColor(WallpaperArt.withAlpha(0xFFF7FBFA, (int) (225 * fade)));
                c.drawPath(path, p);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(0.8f);
                p.setColor(WallpaperArt.withAlpha(0xFFD8E6E4, (int) (180 * fade)));
                c.drawPath(path, p);
            }
            p.setStyle(Paint.Style.FILL);
            p.setColor(WallpaperArt.withAlpha(0xFFE8F1EF, (int) (200 * fade)));
            path.reset();
            path.moveTo(-7f, sz * 0.92f);
            path.lineTo(7f, sz * 0.92f);
            path.lineTo(6.4f, sz * 1.06f);
            path.lineTo(-6.4f, sz * 1.06f);
            path.close();
            c.drawPath(path, p);

            /* ③ 코르크 테두리 — 하얀 공 + 터치 색 테 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (252 * fade)));
            c.drawCircle(0f, 0f, sz * 0.34f, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(1.2f, sz * 0.055f));
            p.setColor(WallpaperArt.withAlpha(sCol[i], (int) (235 * fade)));
            c.drawCircle(0f, 0f, sz * 0.34f, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (245 * fade)));
            c.drawCircle(-sz * 0.09f, -sz * 0.10f, sz * 0.16f, p);
            c.restore();
        }
    }

    /* 테스트·미리보기용 — 남은 셔틀콕의 자리(화면 밖이면 -1) */
    public float shuttleX(int i) {
        if (i < 0 || i >= MAX_S || sAge[i] >= 1f) return -1f;
        return sX[i];
    }

    public float shuttleY(int i) {
        if (i < 0 || i >= MAX_S || sAge[i] >= 1f) return -1f;
        return sY[i];
    }

    /* 테스트용 — 모든 파티클·링·셔틀콕을 지웁니다 */
    public void clearEffects() {
        for (int i = 0; i < MAX_P; i++) pLife[i] = 0f;
        for (int i = 0; i < MAX_R; i++) rAge[i] = 1f;
        for (int i = 0; i < MAX_ST; i++) tAge[i] = 1f;
        for (int i = 0; i < MAX_S; i++) sAge[i] = 1f;
        kind = ACT_NONE;
        age = 0f;
        impactIn = -1f;
        flashAge = -1f;
        shakeX = 0f;
        shakeY = 0f;
    }
}
