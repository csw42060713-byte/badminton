/*
 * WallpaperMotion — 바탕화면과 설정창 미리보기가 **같은 동작**을 그리게 하는 공용 엔진 (bm-v1.128.0 · v2.2 리얼 셔틀콕)
 *
 *  왜 한 파일로 모았나:
 *   · bm-v1.127.0 까지는 스매시·돌리기·임팩트·셔틀콕이 ShuttlixWallpaperService 안에만 있었습니다.
 *     그래서 설정창 미리보기(RacketPreview)는 터치해도 아무 일도 없었고, 두 화면의 동작이
 *     조금씩 달라질 수 있었습니다.
 *   · 이제 이 파일 하나가 ① 스매시 스윙 ② 라켓 돌리기(제자리 세로축 자전) ③ 임팩트 파티클
 *     ④ 충격 링 ⑤ 셔틀콕 ⑥ 잔상·스윙 궤적 을 모두 맡습니다.
 *     바탕화면 서비스와 설정창 미리보기는 이 클래스만 부르므로 **동작이 1:1로 같습니다**.
 *
 *  좌표 약속 (서비스·미리보기 공통):
 *    · 캔버스 원점 = **라켓 전체의 가운데**(헤드와 그립 사이). 부르는 쪽이 translate·scale 로 맞춥니다.
 *    · 단위는 mm — js/racketcustom.js BODIES 와 같은 값.
 *    · padShift = (WallpaperArt.topPad - WallpaperArt.bottomPad) / 2f — 왕관·참 여백 보정.
 *
 *  동작 (js/racket3d.js 트릭 모션과 같은 결):
 *    · 스매시  — 그립 끝을 축으로 뒤로 감았다가(0.26) 내려치고(0.52) 제자리로.
 *                헤드가 지나온 하얀 호 + 잔상 2장 + 180ms 뒤 헤드 정타 지점에서 임팩트.
 *    · 돌리기  — **그 자리에서 세로축 자전**. 2D 캔버스에서는 scale(cosθ, 1) 로 앞뒤가
 *                바뀌는 3D 회전을 그립니다(앱의 Y축 회전과 같은 느낌). 회전 수·속도는
 *                앱에서 고른 모션(twist·showcase·flip·prismspin)을 그대로 따릅니다.
 *
 *  실존 선수·브랜드 이름은 쓰지 않습니다(색·모양만).
 */
package com.shuttlix.wallpaper;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;

import java.util.Random;

public final class WallpaperMotion {

    /* 동작 종류 — 서비스·미리보기가 같은 값을 씁니다 */
    public static final int ACT_NONE = 0;
    public static final int ACT_SMASH = 1;
    public static final int ACT_SPIN = 2;

    /** 라켓 한 자루를 그려 주는 콜백 — 잔상은 이 콜백으로 옅게 다시 그립니다. */
    public interface Painter {
        void paint(Canvas c);
    }

    /* ---- 임팩트 파티클 ---- */
    private static final int MAX_P = 260;
    private final float[] pX = new float[MAX_P];
    private final float[] pY = new float[MAX_P];
    private final float[] pVX = new float[MAX_P];
    private final float[] pVY = new float[MAX_P];
    private final float[] pLife = new float[MAX_P];
    private final float[] pMax = new float[MAX_P];
    private final float[] pSize = new float[MAX_P];
    private final float[] pGrav = new float[MAX_P];
    private final int[] pCol = new int[MAX_P];

    /* ---- 충격 링 ---- */
    private static final int MAX_R = 8;
    private final float[] rX = new float[MAX_R];
    private final float[] rY = new float[MAX_R];
    private final float[] rAge = new float[MAX_R];
    private final float[] rMaxR = new float[MAX_R];
    private final int[] rCol = new int[MAX_R];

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
    private final float[] sDur = new float[MAX_S];
    private final float[] sSpin = new float[MAX_S];
    private int sSlot = 0;

    /* ---- v2.2 리얼 셔틀콕 — 들어오는 셔틀 · 임팩트 플래시 · 스피드 스트릭 ---- */
    private static final int MAX_STREAK = 8;
    private final float[] stX = new float[MAX_STREAK];
    private final float[] stY = new float[MAX_STREAK];
    private final float[] stAng = new float[MAX_STREAK];
    private final float[] stLen = new float[MAX_STREAK];
    private final float[] stAge = new float[MAX_STREAK];
    private final int[] stCol = new int[MAX_STREAK];
    private float flashAge = 1f;
    private float flashX, flashY;
    private int flashCol = 0xFFFFFFFF;
    private float flashSize = 1f;

    private boolean incoming = false;
    private boolean inStarted = false;
    private float inT = 0f;
    private float inDur = 0.18f;
    private float inX = 0f, inY = 0f;
    private float inSX = 0f, inSY = 0f;
    private float inTX = 0f, inTY = 0f;
    private float inH1X = 0f, inH1Y = 0f;
    private float inH2X = 0f, inH2Y = 0f;
    private float inSide = 1f;
    private float inAng = 0f;

    private static final int SHUTTLE_BMP_PX = 256;
    private Bitmap shuttleBmp;
    private final Paint shuttlePaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Rect shuttleSrc = new Rect();
    private final RectF shuttleDst = new RectF();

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
    private float dur = 0.62f;
    private float sign = 1f;
    private int taps = 0;
    private float impactIn = -1f;      /* >0 이면 이만큼 뒤에 임팩트 */
    private float tapX = 0f, tapY = 0f;
    private float headSx = 0f, headSy = 0f;
    private float spinTurns = 1f;
    /* bm-v1.142.0(APK v12) — 앱 모션 자세(js/racketcustom.js motionPose).
     *  예전에는 돌리기를 세로축 자전(scale(cosθ,1))으로 그려 앱의 '손목 돌리기'와 달랐습니다.
     *  이제 앱과 같은 **화면 안 회전(roll)** 에 살짝 원근(yaw·pitch)을 얹습니다.
     *  값은 매 프레임 이 네 칸에만 덮어써서 객체를 만들지 않습니다(60fps 부하 0). */
    private float poseYaw = 0f, posePitch = 0f, poseRoll = 0f, poseDy = 0f, poseSq = 1f;
    private int impacts = 0;
    /* 스매시 각도 제한(0.3~1) — 화면이 작거나 라켓이 크면 헤드가 화면 밖으로
     *  날아가지 않게 스윙을 줄입니다. 폰·미리보기 모두 '화면 폭의 36%'까지만 휘두릅니다. */
    private float swingK = 1f;

    public WallpaperMotion() {
        for (int i = 0; i < MAX_P; i++) pLife[i] = 0f;
        for (int i = 0; i < MAX_R; i++) rAge[i] = 1f;
        for (int i = 0; i < MAX_S; i++) {
            sAge[i] = 1f;
            sSize[i] = 1f;
            sDur[i] = 1.15f;
        }
        for (int i = 0; i < MAX_STREAK; i++) stAge[i] = 1f;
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

    public int shuttlesAlive() {
        int n = 0;
        for (int i = 0; i < MAX_S; i++) if (sAge[i] < 1f) n++;
        return n;
    }

    /* v2.2 셔틀콕 연출 상태 — 테스트·확인용 */
    public boolean incomingAlive() { return incoming && inStarted; }

    public int streaksAlive() {
        int n = 0;
        for (int i = 0; i < MAX_STREAK; i++) if (stAge[i] < 1f) n++;
        return n;
    }

    public boolean impactFlashAlive() { return flashAge < 1f; }

    public float incomingX() { return inX; }

    public float incomingY() { return inY; }

    /* ============================================================
     * 이징 · 스윙 곡선 — 테스트가 직접 부릅니다
     * ============================================================ */

    /** 스매시 스윙 각도 — 뒤로 감았다가(0.26) 내려치고(0.52) 제자리로. 0→-46→+26→0 */
    public static float smashAngle(float v) {
        if (v < 0f) v = 0f;
        if (v > 1f) v = 1f;
        if (v < 0.26f) return -46f * easeOut(v / 0.26f);
        if (v < 0.52f) return -46f + 72f * easeIn((v - 0.26f) / 0.26f);
        return 26f * (1f - easeInOut((v - 0.52f) / 0.48f));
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

    /* 0..1 로 자르되 음수도 0 으로 — 예전 drawSpin 은 음수를 넣어 부호가 꼬였습니다 */
    private static float clamp(float k) {
        if (k < 0f) k = 0f;
        if (k > 1f) k = 1f;
        return k;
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

        if (this.kind == ACT_SMASH) {
            dur = 0.62f;
            impactIn = 0.18f;
            /* v2.2 — 스윗스팟으로 날아오는 셔틀콕 준비 */
            incoming = true;
            inStarted = false;
            inT = 0f;
            inDur = 0.18f;
            inSide = sign;              /* 첫 탭: 오른쪽 위 → 왼쪽 아래 대각선으로 빠집니다 */
            inAng = 0f;
        } else {
            spinTurns = spinTurnsOf(k);
            dur = spinDurOf(k);
            poseYaw = 0f; posePitch = 0f; poseRoll = 0f; poseDy = 0f; poseSq = 1f;
            impactIn = -1f;
            /* 돌리기 — 손가락 자리에 링 세 장 + 셔틀콕 한 마리(예전 서비스와 같습니다) */
            int col = (k == null || k.effectColor == 0) ? 0xFFE8F5C8 : k.effectColor;
            float big = Math.min(vw, vh) * 0.40f;
            spawnRing(tapX, tapY, WallpaperArt.withAlpha(col, 215), big);
            spawnRing(tapX, tapY, WallpaperArt.withAlpha(WallpaperArt.lighten(col, 0.4f), 190), big * 0.66f);
            spawnRing(tapX, tapY, WallpaperArt.withAlpha(0xFFFFFFFF, 160), big * 0.32f);
            spawnShuttle(k, tapX, tapY, rnd.nextFloat() < 0.5f ? -1f : 1f, false);
        }
    }

    /* 앱에서 고른 모션(js/racketcustom.js PARTS.motion)을 그대로 따릅니다 */
    public static float spinTurnsOf(WallpaperConfig k) {
        String m = (k == null || k.motion == null) ? "" : k.motion;
        if ("flip".equals(m)) return 3f;
        if ("prismspin".equals(m)) return 2f;
        if ("flare".equals(m)) return 2f;
        if ("twist".equals(m)) return 0.5f;
        return 1f;                    /* showcase · 기본 */
    }

    /** 돌리기 길이(초) — 앱 MOTION_MS 와 같은 값(twist 1.7 · showcase 1.8 · flip 2.0 · prismspin 2.1 · flare 1.95). */
    public static float spinDurOf(WallpaperConfig k) {
        String m = (k == null || k.motion == null) ? "" : k.motion;
        if ("flip".equals(m)) return 2.00f;
        if ("prismspin".equals(m)) return 2.10f;
        if ("flare".equals(m)) return 1.95f;
        if ("twist".equals(m)) return 1.70f;
        return 1.80f;
    }

    /* ============================================================
     * 앱 모션 자세 — js/racketcustom.js motionPose 를 그대로 옮겼습니다.
     *  roll = 화면 안에서 도는 각(라디안) · yaw/pitch = 옆·앞뒤 원근 · dy = 위로 뜨는 높이(px) · sq = 눌림.
     *  JS 와 같은 식이라 회전 수·박자·착지 반동이 앱과 같습니다. 매 프레임 할당 없음.
     * ============================================================ */
    private static final float TAU = 6.2831855f;

    private void computePose(WallpaperConfig k) {
        computePose(k, progress());
    }

    private void computePose(WallpaperConfig k, float p) {
        String m = (k == null || k.motion == null) ? "showcase" : k.motion;
        float yaw = 0f, pitch = 0f, roll = 0f, dy = 0f, sq = 1f;

        if ("twist".equals(m)) {
            /* 손목 트위스트 — 8자 스핀. 첫 비트가 0.07 만에 '확' 꺾이고, 끝은 딱 풀립니다. */
            float w = p * TAU * 2f;
            float env = Math.min(1f, (float) Math.pow(clamp(p / 0.07f), 0.6));
            float rel = p > 0.9f ? 1f - easeInOut((p - 0.9f) / 0.1f) : 1f;
            float beat = 0.88f + 0.12f * Math.abs((float) Math.cos(w * 0.5f));
            float snp = (float) Math.sin(w * 0.5f);
            yaw = (float) Math.sin(w) * 0.7f * env * rel * beat;
            pitch = (float) Math.sin(p * TAU) * 0.18f * rel;
            roll = (float) Math.cos(w + 0.6f) * 0.13f * rel + snp * snp * snp * 0.05f * rel;
            dy = (float) Math.sin(p * TAU) * 2.2f * rel;
            sq = 1f + 0.018f * Math.abs(snp) * rel;
        } else if ("prismspin".equals(m)) {
            /* 프리즘 크라운 스핀 — 살짝 떠올라 두 바퀴(720°), 마지막에 별빛처럼 내려앉습니다. */
            float lift = (float) Math.sin(clamp((p - 0.05f) / 0.86f) * Math.PI);
            dy = -lift * 38f;
            float psp = clamp((p - 0.12f) / 0.76f);
            float pe = psp * psp * (3f - 2f * psp);
            roll = pe * TAU * 2f;
            yaw = lift * 0.5f + (float) Math.sin(psp * TAU) * 0.18f;
            pitch = -lift * 0.20f + (float) Math.sin(psp * Math.PI * 3f) * 0.055f * lift;
            float pt = p - 0.88f;
            if (pt > 0f) {
                float p2 = Math.max(0f, pt - 0.03f);
                float dec = (float) Math.exp(-p2 * 11f);
                dy += 4.6f * dec * (float) Math.sin(p2 * 26f);
                sq = 1f - 0.045f * dec * (float) Math.sin(p2 * 30f);
            }
        } else if ("flare".equals(m)) {
            /* 플레어 백스핀 — bm-v1.149.0 · js/racketcustom.js motionPose 와 같은 식
             *  테이크백(-0.42) → 1.5바퀴(540°) 휘감기 → 마지막 반 바퀴 정착(정면, 4π). */
            float wind = 0.14f, snap = 0.80f, back = -0.42f;
            if (p < wind) {
                float fw = 1f - (float) Math.pow(1f - clamp(p / wind), 3);
                roll = back * fw;
                pitch = -0.30f * fw;
                yaw = 0.24f * fw;
                dy = 2.0f * (float) Math.sin((p / wind) * Math.PI);
            } else if (p < snap) {
                float fq = (p - wind) / (snap - wind);
                float fe;
                if (fq <= 0.10f) fe = (float) Math.pow(fq / 0.10f, 1.35f) * 0.06f;
                else if (fq <= 0.94f) fe = 0.06f + (fq - 0.10f) * (0.90f / 0.84f);
                else fe = 0.96f + (float) Math.pow((fq - 0.94f) / 0.06f, 0.8f) * 0.04f;
                roll = back + (TAU * 1.5f - back) * Math.min(1f, fe);
                yaw = 0.24f * (1f - fq) + (float) Math.sin(fq * Math.PI) * 0.42f;
                pitch = -0.30f * (1f - fq) + (float) Math.sin(fq * Math.PI) * 0.22f;
                dy = -8f * (float) Math.sin(fq * Math.PI);
                sq = 1f + 0.02f * Math.abs((float) Math.sin(fq * Math.PI * 3f));
            } else {
                float fs = (p - snap) / (1f - snap);
                float fse = fs * fs * (3f - 2f * fs);
                roll = TAU * 1.5f + (float) Math.PI * fse;
                yaw = -0.14f * (float) Math.sin(fs * Math.PI);
                pitch = 0.05f * (float) Math.sin(fs * Math.PI);
                dy = -2.4f * (float) Math.sin(fs * Math.PI);
                float fl = fs - 0.62f;
                if (fl > 0f) {
                    float fdec = (float) Math.exp(-fl * 14f);
                    dy += 3.4f * fdec * (float) Math.sin(fl * 55f);
                    sq = 1f - 0.05f * fdec * (float) Math.sin(fl * 45f);
                }
            }
        } else if ("flip".equals(m)) {
            /* 공중 3연속 스핀 — 1080°(3바퀴). 스냅 가속 → 초고속 유지 → 딱 멈춤 → 착지 반동. */
            float crouch = p < 0.08f ? (float) Math.sin((p / 0.08f) * Math.PI) * 2.4f : 0f;
            float lift = (float) Math.sin(clamp((p - 0.06f) / 0.80f) * Math.PI);
            dy = -lift * 54f + crouch;
            float sp = clamp((p - 0.10f) / 0.76f);
            float e;
            if (sp <= 0.11f) e = (float) Math.pow(sp / 0.11f, 1.45f) * 0.075f;
            else if (sp <= 0.95f) e = 0.075f + (sp - 0.11f) * (0.873f / 0.84f);
            else e = 0.948f + (float) Math.pow((sp - 0.95f) / 0.05f, 0.7f) * 0.052f;
            float anti = -0.18f * (float) Math.sin(clamp(p / 0.10f) * Math.PI);
            roll = anti + e * TAU * 3f;
            yaw = lift * 0.85f + (float) Math.sin(sp * TAU) * 0.32f;
            pitch = -lift * 0.32f + (float) Math.sin(sp * Math.PI * 3f) * 0.09f * lift;
            float lt = p - 0.86f;
            if (lt > 0f) {
                float l2 = Math.max(0f, lt - 0.035f);
                float dec = (float) Math.exp(-l2 * 9f);
                dy += 7f * dec * (float) Math.sin(l2 * 30f);
                sq = 1f - 0.075f * dec * (float) Math.sin(l2 * 34f);
            }
        } else {
            /* 쇼케이스 스핀 — 한 바퀴(360°)를 '확' 돌고 딱 섭니다. */
            float t2 = clamp((p - 0.04f) / 0.92f);
            float e2;
            if (t2 <= 0.08f) e2 = (float) Math.pow(t2 / 0.08f, 1.4f) * 0.055f;
            else if (t2 <= 0.95f) e2 = 0.055f + (t2 - 0.08f) * (0.893f / 0.87f);
            else e2 = 0.948f + (float) Math.pow((t2 - 0.95f) / 0.05f, 0.7f) * 0.052f;
            roll = TAU * Math.min(1f, e2);
            yaw = (float) Math.sin(t2 * Math.PI) * 0.26f;
            pitch = 0.26f * (float) Math.sin(t2 * Math.PI) - 0.05f * (1f - t2);
            dy = -6f * (float) Math.sin(t2 * Math.PI);
            float lts = p - 0.96f;
            if (lts > 0f) {
                float decs = (float) Math.exp(-lts * 30f);
                sq = 1f - 0.05f * decs * (float) Math.sin(lts * 220f);
                dy += 4f * decs * (float) Math.sin(lts * 200f);
            }
        }

        poseYaw = yaw;
        posePitch = pitch;
        poseRoll = roll * sign;
        poseDy = dy;
        poseSq = sq;
    }

    /* 회전 중 살짝 작아지는 원근 — 라켓이 옆으로 누운 순간(90°·270°)에 가장 작아집니다.
     *  시작(0°)과 마무리(180°·360°·720°·1080°)에서는 정확히 1 로 돌아오므로
     *  회전이 끝날 때 크기가 튀지 않고, 도는 동안 헤드가 화면 밖으로 나가지 않습니다. */
    public static float spinScaleOf(float roll, float sq) {
        float s = 1f - 0.28f * Math.abs((float) Math.sin(roll));
        if (sq > 0f) s *= sq;
        return s;
    }

    /* ============================================================
     * 진행 — 매 프레임
     * ============================================================ */

    /**
     * @param dt      이번 프레임 시간(초)
     * @param cx,cy   라켓 가운데의 화면 좌표
     * @param scale   mm → 화면 픽셀 배율
     */
    public void update(float dt, WallpaperConfig k, float padShift,
                       float cx, float cy, float scale) {
        if (dt < 0f) dt = 0f;
        if (dt > 0.1f) dt = 0.1f;

        updateSwingLimit(k, padShift, scale);

        if (kind != ACT_NONE) {
            age += dt;
            if (kind == ACT_SPIN) computePose(k);
            updateHead(k, padShift, cx, cy, scale);
            if (kind == ACT_SMASH && incoming) {
                /* 들어오는 셔틀콕 — 스윗스팟(헤드 정타 지점)으로 부드럽게 날아옵니다 */
                inTX = headSx;
                inTY = headSy;
                if (!inStarted) {
                    inStarted = true;
                    inSX = headSx + inSide * vw * 0.46f;
                    inSY = headSy - vh * 0.15f;
                    inX = inSX;
                    inY = inSY;
                    inH1X = inSX;
                    inH1Y = inSY;
                    inH2X = inSX;
                    inH2Y = inSY;
                }
                inT += dt / Math.max(0.06f, inDur);
                if (inT > 1f) inT = 1f;
                float e = (float) Math.pow(inT, 1.32f);
                float arc = (float) Math.sin(e * Math.PI);
                float nX = inSX + (inTX - inSX) * e - inSide * arc * k.rx * scale * 0.34f;
                float nY = inSY + (inTY - inSY) * e - arc * (inTY - inSY) * 0.10f;
                float dx = (inTX - inSX) * 0.45f;
                float dy = (inTY - inSY) * 0.45f;
                inAng = (float) Math.toDegrees(Math.atan2(dy, dx)) - 90f;
                inH2X = inH1X;
                inH2Y = inH1Y;
                inH1X = inX;
                inH1Y = inY;
                inX = nX;
                inY = nY;
            }
            if (impactIn > 0f) {
                impactIn -= dt;
                if (impactIn <= 0f) {
                    impactIn = -1f;
                    spawnImpact(k, headSx, headSy, tapX, tapY);
                }
            }
            if (age >= dur) {
                kind = ACT_NONE;
                age = 0f;
                impactIn = -1f;
                incoming = false;
            }
        }

        stepParticles(dt);
        stepRings(dt);
        stepShuttles(dt);
        stepStreaks(dt);
    }

    /* 화면 폭에 맞춘 스윙 각도 — v2.2: 헤드가 화면 폭의 22% 를 넘지 않게
     *  (스윗스팟 임팩트와 반대 대각선으로 튕겨 나가는 셔틀콕이 화면 안에 보이도록) */
    private void updateSwingLimit(WallpaperConfig k, float padShift, float scale) {
        if (k == null || !(scale > 0f)) return;
        float headLocalY = -(k.shaftLen + k.gripLen) / 2f + padShift;
        float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
        float reachPx = Math.abs(gy - headLocalY) * scale;     /* 축에서 헤드까지(픽셀) */
        if (!(reachPx > 1f)) {
            swingK = 1f;
            return;
        }
        float kk = (vw * 0.22f) / (reachPx * 0.7193f);          /* sin 46° */
        if (kk < 0.30f) kk = 0.30f;
        if (kk > 1f) kk = 1f;
        swingK = kk;
    }

    /** 이번 프레임 스윙 각도(도) — 화면에 맞춰 줄어든 값 */
    public float swingAngle() {
        return smashAngle(progress()) * sign * swingK;
    }

    /** 이번 프레임 헤드 정타 지점 — 스윙·자전으로 라켓이 움직이면 같이 따라갑니다. */
    public void updateHead(WallpaperConfig k, float padShift, float cx, float cy, float scale) {
        if (k == null) return;
        float headLocalY = -(k.shaftLen + k.gripLen) / 2f + padShift;
        float hx = 0f, hy = headLocalY;
        if (kind == ACT_SMASH) {
            float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
            double rad = Math.toRadians(swingAngle());
            float dy = headLocalY - gy;
            hx = (float) (-Math.sin(rad) * dy);
            hy = gy + (float) (Math.cos(rad) * dy);
        } else if (kind == ACT_SPIN) {
            /* 라켓 가운데를 축으로 헤드도 그 둘레를 돕니다 — 앱 roll 회전과 같은 자리. */
            float mid = centerY(k);
            float off = -mid;
            float sc = spinScaleOf(poseRoll, poseSq);
            hx = (float) (-Math.sin(poseRoll) * off) * sc * (float) Math.cos(poseYaw);
            hy = mid + (float) (Math.cos(poseRoll) * off) * sc + poseDy * (vw / 390f);
        }
        headSx = cx + hx * scale;
        headSy = cy + hy * scale;
    }

    /* ============================================================
     * 라켓 변환 — 스매시는 그립 축, 돌리기는 제자리 세로축
     * ============================================================ */

    /** 캔버스를 저장하고 라켓 자세를 적용합니다. 반드시 popRacket 과 짝. */
    public void pushRacket(Canvas c, WallpaperConfig k, float padShift) {
        c.save();
        if (k == null) return;
        if (kind == ACT_SMASH) {
            float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
            c.translate(0f, gy);
            c.rotate(swingAngle());
            c.translate(0f, -gy);
        } else if (kind == ACT_SPIN) {
            /* 앱과 같은 화면 안 회전(roll) — 라켓 가운데를 축으로 돕니다.
             *  ① 회전 + 회전 중 살짝 작아지는 원근  ② 옆으로 돌 때의 가로 원근(yaw)
             *  ③ 앞뒤로 돌 때의 세로 원근(pitch)  ④ 위로 떠오르는 움직임(dy)
             *  모두 캔버스 변환뿐이라 프레임마다 새로 만드는 객체가 없습니다. */
            float mid = centerY(k);
            float sc = spinScaleOf(poseRoll, poseSq);
            c.translate(0f, mid);
            c.scale(sc, sc);
            c.rotate((float) Math.toDegrees(poseRoll));
            c.translate(0f, -mid);
            float sx = (float) Math.cos(poseYaw);
            if (sx < -1f) sx = -1f;
            if (sx > 1f) sx = 1f;
            float ax = Math.abs(sx);
            if (ax < 0.55f) ax = 0.55f;          /* 완전히 사라져 보이지 않게 */
            c.scale(sx < 0f ? -ax : ax, 1f);
            float sy = (float) Math.cos(posePitch);
            if (sy < 0.72f) sy = 0.72f;
            if (sy > 1.05f) sy = 1.05f;
            c.scale(1f, sy);
            c.translate(0f, poseDy * (vw / 390f));
        }
    }

    public void popRacket(Canvas c) {
        c.restore();
    }

    /** 이번 프레임 회전으로 살짝 작아진 배율(1 근처) */
    public float spinScaleX() {
        return spinScaleOf(poseRoll, poseSq);
    }

    /** 이번 프레임 회전 각도(도) — 잔상·광택이 같이 씁니다 */
    public float spinAngle() {
        return (float) Math.toDegrees(poseRoll);
    }

    /** 라켓 가운데의 로컬 y — 헤드(0)에서 샤프트·그립 절반만큼 아래 */
    private static float centerY(WallpaperConfig k) {
        return (k.ry + (k.shaftLen + k.gripLen) / 2f);
    }

    /* ============================================================
     * 잔상 · 스윙 궤적 — 라켓을 그리기 전에
     * ============================================================ */

    public void drawTrail(Canvas c, WallpaperConfig k, float padShift, Painter painter) {
        if (k == null || painter == null || kind == ACT_NONE) return;

        if (kind == ACT_SMASH) {
            drawSwingArc(c, k, padShift);
            float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
            /* 통합 빌드: 소프트웨어 Canvas 의 saveLayerAlpha 비용을 줄이려 잔상 2겹 → 1겹 */
            for (int gi = 1; gi >= 1; gi--) {
                float past = Math.max(0f, progress() - gi * 0.06f);
                c.save();
                c.translate(0f, gy);
                c.rotate(smashAngle(past) * sign * swingK);
                c.translate(0f, -gy);
                layer(c, k, 58, painter);
                c.restore();
            }
        }
        /* 돌리기에는 라켓 잔상을 그리지 않습니다 — 앱도 돌릴 때 따라다니는 선·리본을 쓰지 않고
         * (사용자 피드백), 바탕화면에서는 라켓이 여러 자루로 겹쳐 보입니다.
         * 회전의 '한 방'은 drawEffects 의 광택·링이 맡습니다. */
    }

    /* 옅은 잔상 한 장 — saveLayerAlpha 로 통째로 흐리게 */
    private void layer(Canvas c, WallpaperConfig k, int alpha, Painter painter) {
        float top = -k.ry * 2.8f;
        float bot = k.ry + k.shaftLen + k.gripLen + 150f;
        c.saveLayerAlpha(-k.rx * 2.4f, top, k.rx * 2.4f, bot, alpha);
        painter.paint(c);
        c.restore();
    }

    /* 스윙 궤적 — 헤드가 지나온 하얀 호 */
    private void drawSwingArc(Canvas c, WallpaperConfig k, float padShift) {
        float headLocalY = -(k.shaftLen + k.gripLen) / 2f + padShift;
        float gy = k.ry + (k.shaftLen + k.gripLen) / 2f + padShift;
        float radius = Math.abs(gy - headLocalY);
        if (!(radius > 1f)) return;
        float now = swingAngle();
        float before = smashAngle(Math.max(0f, progress() - 0.16f)) * sign * swingK;
        float a0 = Math.min(now, before), a1 = Math.max(now, before);
        if (a1 - a0 < 2f) return;
        r.set(-radius, gy - radius, radius, gy + radius);
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1.5f, k.hoop * 0.9f) * (1f - progress() * 0.4f));
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (120 * (1f - progress()))));
        c.drawArc(r, -90f + a0, a1 - a0, false, p);
        p.setStrokeWidth(1.4f);
        p.setColor(WallpaperArt.withAlpha(0xFFEAF6FF, (int) (180 * (1f - progress()))));
        c.drawArc(r, -90f + a0, a1 - a0, false, p);
    }

    /* ============================================================
     * 임팩트 · 셔틀콕 · 링 — 라켓을 그린 뒤 화면 좌표로
     * ============================================================ */

    public void drawEffects(Canvas c, WallpaperConfig k) {
        /* 돌리기 중에는 헤드에 빛무리 — 앱의 자전 광택과 같은 결 */
        if (kind == ACT_SPIN) drawSpinGlow(c, k);
        if (incoming) drawIncoming(c);
        drawRings(c);
        drawFlash(c);
        drawStreaks(c);
        drawParticles(c);
        drawShuttles(c);
    }

    private void drawSpinGlow(Canvas c, WallpaperConfig k) {
        /* bm-v1.142.0 — 셰이더 없이 옅은 원 세 겹으로. (예전에는 회전 프레임마다
         *  RadialGradient 를 새로 만들어 GPU/CPU 에 부담을 줬습니다) */
        int col = (k == null || k.effectColor == 0) ? 0xFFE8F5C8 : k.effectColor;
        float pulse = (float) Math.abs(Math.sin(progress() * Math.PI));
        if (pulse <= 0.01f) return;
        float rad = Math.min(vw, vh) * (0.18f + 0.16f * pulse);
        glowP.reset();
        glowP.setAntiAlias(true);
        glowP.setStyle(Paint.Style.FILL);
        glowP.setShader(null);
        for (int i = 3; i >= 1; i--) {
            float rr = Math.max(1f, rad * i / 3f);
            glowP.setColor(WallpaperArt.withAlpha(col, (int) (110 * pulse / i)));
            c.drawCircle(headSx, headSy, rr, glowP);
        }
    }

    private void spawnImpact(WallpaperConfig k, float hx, float hy, float tx, float ty) {
        impacts++;
        int[] cols = k == null ? WallpaperConfig.defaults().impactColors() : k.impactColors();
        if (cols == null || cols.length < 4) cols = new int[]{0xFFFFFFFF, 0xFFC6F24E, 0xFFF2C14E, 0xFFEAFBFF};

        /* ① 헤드에서 사방으로 튀는 불티 */
        int n = 46;
        for (int i = 0; i < n; i++) {
            int slot = -1;
            for (int j = 0; j < MAX_P; j++) {
                if (pLife[j] <= 0f) { slot = j; break; }
            }
            if (slot < 0) break;
            double a = (Math.PI * 2.0) * i / n + (rnd.nextDouble() - 0.5) * 0.28;
            float speed = (420f + rnd.nextFloat() * 760f) * density;
            pX[slot] = hx;
            pY[slot] = hy;
            pVX[slot] = (float) Math.cos(a) * speed;
            pVY[slot] = (float) Math.sin(a) * speed - 140f * density;
            pGrav[slot] = 1350f * density;
            pMax[slot] = 0.55f + rnd.nextFloat() * 0.5f;
            pLife[slot] = pMax[slot];
            pSize[slot] = (2.2f + rnd.nextFloat() * 4.6f) * density;
            pCol[slot] = cols[i % cols.length];
        }

        /* ② 충격 링 — 헤드에 큰 링 두 장, 손가락 자리에 작은 물결 하나 */
        spawnRing(hx, hy, cols[1], Math.min(vw, vh) * 0.34f);
        spawnRing(hx, hy, cols[0], Math.min(vw, vh) * 0.20f);
        spawnRing(tx, ty, cols[2], Math.min(vw, vh) * 0.12f);

        /* ③-b 타격 플래시 + 스피드 스트릭 (v2.2) */
        flashAge = 0f;
        flashX = hx;
        flashY = hy;
        flashCol = cols[0];
        flashSize = Math.min(vw, vh) * 0.19f;

        float ox = -inSide * 0.42f;            /* 들어온 쪽의 반대 = 튕겨 나가는 쪽 */
        float oy = 0.92f;                      /* 화면 대각선 아래·바깥으로 */
        float olen = (float) Math.hypot(ox, oy);
        ox /= olen;
        oy /= olen;
        float baseAng = (float) Math.atan2(oy, ox);
        float big = Math.min(vw, vh) * 0.20f;
        for (int i = 0; i < 3; i++) {
            int slot = -1;
            for (int j = 0; j < MAX_STREAK; j++) {
                if (stAge[j] >= 1f) { slot = j; break; }
            }
            if (slot < 0) break;
            stX[slot] = hx;
            stY[slot] = hy;
            stAng[slot] = baseAng + (i - 1) * 0.17f;
            stLen[slot] = big * (i == 1 ? 1.0f : 0.72f);
            stAge[slot] = 0f;
            stCol[slot] = i == 1 ? 0xFFFFFFFF : cols[1];
        }

        /* ④ 셔틀콕 — v2.2: 고속 스매시 궤적으로 반대 대각선 아래로 휙 날아갑니다 */
        spawnSmashShuttle(k, hx, hy, ox, oy);
        incoming = false;
    }

    /* 스매시로 튕겨 나가는 셔틀콕 — 반대 대각선 아래·바깥으로 */
    private void spawnSmashShuttle(WallpaperConfig k, float x, float y, float dx, float dy) {
        int slot = sSlot % MAX_S;
        sSlot++;
        sX[slot] = x;
        sY[slot] = y;
        sVX[slot] = dx * (700f + rnd.nextFloat() * 150f) * density;
        sVY[slot] = dy * (700f + rnd.nextFloat() * 150f) * density;
        sRot[slot] = 0f;
        sAge[slot] = 0f;
        sCol[slot] = (k == null ? WallpaperConfig.defaults() : k).impactColors()[0];
        sSize[slot] = 1.06f;
        sDur[slot] = 0.92f;
        sSpin[slot] = 460f + rnd.nextFloat() * 260f;
    }

    private void spawnShuttle(WallpaperConfig k, float x, float y, float dir, boolean strong) {
        int slot = sSlot % MAX_S;
        sSlot++;
        sX[slot] = x;
        sY[slot] = y;
        /* bm-v1.128.0 — 조금 느리게·크게: 화면을 가로지르는 셔틀콕이 눈에 확 들어오게 */
        sVX[slot] = dir * (strong ? 520f : 330f) * density * (0.85f + rnd.nextFloat() * 0.35f);
        sVY[slot] = -(strong ? 720f : 460f) * density * (0.85f + rnd.nextFloat() * 0.3f);
        sRot[slot] = 0f;
        sAge[slot] = 0f;
        sCol[slot] = (k == null ? WallpaperConfig.defaults() : k).impactColors()[0];
        sSize[slot] = strong ? 1f : 0.86f;
        sDur[slot] = strong ? 0.95f : 1.15f;
        sSpin[slot] = 120f + rnd.nextFloat() * 140f;
    }

    private void spawnRing(float x, float y, int color, float maxR) {
        for (int i = 0; i < MAX_R; i++) {
            if (rAge[i] >= 1f || rAge[i] < 0f) {
                rX[i] = x;
                rY[i] = y;
                rAge[i] = 0f;
                rMaxR[i] = maxR;
                rCol[i] = color;
                return;
            }
        }
    }

    private void stepRings(float dt) {
        for (int i = 0; i < MAX_R; i++) {
            if (rAge[i] >= 1f) continue;
            rAge[i] += dt / 0.5f;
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
            p.setStrokeWidth(Math.max(0.6f, 8f * (1f - pr)) * density);
            p.setColor(WallpaperArt.withAlpha(rCol[i], (int) (185 * (1f - pr))));
            c.drawCircle(rX[i], rY[i], radius, p);
            p.setStrokeWidth(Math.max(0.4f, 3.4f * (1f - pr)) * density);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (140 * (1f - pr))));
            c.drawCircle(rX[i], rY[i], radius * 0.86f, p);
        }
    }

    private void stepParticles(float dt) {
        for (int i = 0; i < MAX_P; i++) {
            if (pLife[i] <= 0f) continue;
            pLife[i] -= dt;
            if (pLife[i] <= 0f) continue;
            float drag = 1f - 2.1f * dt;
            if (drag < 0.6f) drag = 0.6f;
            pVX[i] *= drag;
            pVY[i] = pVY[i] * drag + pGrav[i] * dt;
            pX[i] += pVX[i] * dt;
            pY[i] += pVY[i] * dt;
        }
    }

    private void drawParticles(Canvas c) {
        p.reset();
        p.setAntiAlias(true);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < MAX_P; i++) {
            if (pLife[i] <= 0f) continue;
            float ratio = pLife[i] / pMax[i];
            float radius = pSize[i] * (0.35f + 0.65f * ratio);
            p.setColor(WallpaperArt.withAlpha(pCol[i], (int) (70 * ratio)));
            c.drawCircle(pX[i], pY[i], radius * 2.6f, p);
            p.setColor(WallpaperArt.withAlpha(pCol[i], (int) (240 * ratio)));
            c.drawCircle(pX[i], pY[i], radius, p);
        }
    }

    private void stepShuttles(float dt) {
        for (int i = 0; i < MAX_S; i++) {
            if (sAge[i] >= 1f) continue;
            float d = sDur[i] > 0f ? sDur[i] : 1.15f;
            sAge[i] += dt / d;
            if (sAge[i] >= 1f) continue;
            sVY[i] += 780f * density * dt;
            sVX[i] *= (1f - 0.85f * dt);
            sX[i] += sVX[i] * dt;
            sY[i] += sVY[i] * dt;
            /* 사전 구운 셔틀콕은 코르크가 아래(+y) → 속도 방향으로 회전(atan2 - 90°) */
            sRot[i] = (float) Math.toDegrees(Math.atan2(sVY[i], sVX[i])) - 90f;
        }
    }

    private void stepStreaks(float dt) {
        if (flashAge < 1f) {
            flashAge += dt / 0.17f;
            if (flashAge > 1f) flashAge = 1f;
        }
        for (int i = 0; i < MAX_STREAK; i++) {
            if (stAge[i] < 1f) {
                stAge[i] += dt / 0.20f;
                if (stAge[i] > 1f) stAge[i] = 1f;
            }
        }
    }

    /* ============================================================
     * v2.2 — 리얼 셔틀콕 연출
     *  ① 사전 구운 256px 오프스크린 비트맵 (코르크 구면 그라데이션 + 붉은/검은 테이프 밴드 +
     *     14결 반투명 깃 원뿔 + 실 바인딩) → 매 프레임 new 없이 회전·알파만 바꿔 그립니다.
     *  ② 스매시 탭: 화면 옆/위에서 부드럽게 날아와 스윗스팟에 임팩트 → 플래시 + 스트릭 + 고속 이탈
     * ============================================================ */
    private void ensureShuttleBmp() {
        if (shuttleBmp != null && !shuttleBmp.isRecycled()) return;
        try {
            final int N = SHUTTLE_BMP_PX;
            Bitmap b = Bitmap.createBitmap(N, N, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            final float cx = N * 0.5f, cy = N * 0.5f, R = N * 0.39f;
            final float corkY = cy + R * 0.52f;
            final float neckY = cy + R * 0.27f;   /* 깃이 코르크 목에 맞닿도록 */
            final float topY = cy - R * 0.90f;
            final float skirtR = R * 0.78f;
            final float neckR = R * 0.20f;
            Paint q = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
            Path pp = new Path();

            /* ① 깃 원뿔(나팔) — 위가 넓고 목이 좁은 반투명 흰 깃 */
            pp.reset();
            pp.moveTo(cx - neckR, neckY);
            pp.quadTo(cx - skirtR * 0.56f, cy - R * 0.36f, cx - skirtR, topY + R * 0.06f);
            pp.quadTo(cx, topY - R * 0.20f, cx + skirtR, topY + R * 0.06f);
            pp.quadTo(cx + skirtR * 0.56f, cy - R * 0.36f, cx + neckR, neckY);
            pp.close();
            q.setStyle(Paint.Style.FILL);
            q.setShader(new LinearGradient(0f, neckY, 0f, topY,
                    new int[]{0xFFF4F9FA, 0xE8EEF3F4, 0xD6DFE9EC, 0xB8C9D6DC},
                    new float[]{0f, 0.38f, 0.74f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(pp, q);
            /* 원통 좌우 음영 — 왼쪽 위 빛, 오른쪽 그늘 */
            q.setShader(new LinearGradient(cx - skirtR, 0f, cx + skirtR, 0f,
                    new int[]{0x50FFFFFF, 0x20FFFFFF, 0x00000000, 0x28070E12, 0x6410181E},
                    new float[]{0f, 0.24f, 0.48f, 0.78f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(pp, q);
            q.setShader(null);

            /* ② 깃 14결 — 겹치는 깃살(교대 명암) + 결선 */
            final int NF = 14;
            for (int i = 0; i < NF; i++) {
                float u0 = (i / (float) NF) * 2f - 1f;
                float u1 = ((i + 1) / (float) NF) * 2f - 1f;
                float xa0 = cx + u0 * neckR * 0.94f, xa1 = cx + u1 * neckR * 0.94f;
                float xb0 = cx + u0 * skirtR * 0.98f, xb1 = cx + u1 * skirtR * 0.98f;
                float yb0 = topY + R * 0.06f + (1f - Math.abs(u0)) * (-R * 0.12f);
                float yb1 = topY + R * 0.06f + (1f - Math.abs(u1)) * (-R * 0.12f);
                pp.reset();
                pp.moveTo(xa0, neckY + 2f);
                pp.lineTo(xb0, yb0);
                pp.lineTo(xb1, yb1);
                pp.lineTo(xa1, neckY + 2f);
                pp.close();
                q.setColor((i & 1) == 0 ? 0x22FFFFFF : 0x2A0B151B);
                c.drawPath(pp, q);
                /* 깃 사이 그늘 홈 */
                q.setStyle(Paint.Style.STROKE);
                q.setStrokeWidth(1.4f);
                q.setColor(0x7A4E6068);
                c.drawLine(xa0, neckY + 2f, xb0, yb0, q);
                /* 깃살 하이라이트 */
                q.setStrokeWidth(0.8f);
                q.setColor(0x70FFFFFF);
                c.drawLine(xa0 - 1.2f, neckY + 2f, xb0 - 1.2f, yb0, q);
                q.setStyle(Paint.Style.FILL);
            }

            /* ③ 깃 끝 밴드 + 실 바인딩 2줄 (살짝 둥근 원통 곡선) */
            q.setStyle(Paint.Style.STROKE);
            q.setStrokeCap(Paint.Cap.ROUND);
            q.setStrokeWidth(2.4f);
            q.setColor(0xD0FFFFFF);
            pp.reset();
            pp.moveTo(cx - skirtR * 0.95f, topY + R * 0.09f);
            pp.quadTo(cx, topY - R * 0.14f, cx + skirtR * 0.95f, topY + R * 0.09f);
            c.drawPath(pp, q);
            q.setStrokeWidth(1.2f);
            q.setColor(0x66AEC2CA);
            pp.reset();
            pp.moveTo(cx - skirtR * 0.96f, topY + R * 0.145f);
            pp.quadTo(cx, topY - R * 0.085f, cx + skirtR * 0.96f, topY + R * 0.145f);
            c.drawPath(pp, q);
            for (int bnd = 0; bnd < 2; bnd++) {
                float yy = neckY - R * (0.16f + bnd * 0.22f);
                float ww = neckR + (skirtR - neckR) * (0.24f + bnd * 0.25f);
                q.setStrokeWidth(1.5f);
                q.setColor(0x92FFFFFF);
                pp.reset();
                pp.moveTo(cx - ww, yy + 2.5f);
                pp.quadTo(cx, yy + 6f, cx + ww, yy + 2.5f);
                c.drawPath(pp, q);
                q.setStrokeWidth(0.9f);
                q.setColor(0x55505F66);
                pp.reset();
                pp.moveTo(cx - ww, yy + 4.5f);
                pp.quadTo(cx, yy + 8f, cx + ww, yy + 4.5f);
                c.drawPath(pp, q);
            }
            q.setStrokeCap(Paint.Cap.BUTT);

            /* ④ 코르크 헤드 — 크림색 구면 그라데이션 */
            float cr = R * 0.27f;
            q.setStyle(Paint.Style.FILL);
            q.setShader(new RadialGradient(cx - cr * 0.32f, corkY - cr * 0.34f, cr * 1.46f,
                    new int[]{0xFFFFFFFF, 0xFFF4EDDC, 0xFFC9C0AA, 0xFF7A7567, 0xFF4E4C44},
                    new float[]{0f, 0.28f, 0.62f, 0.88f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(cx, corkY, cr, q);
            q.setShader(null);

            /* ⑤ 붉은 + 검은 테이프 밴드 — 코르크 윗부분을 원통처럼 감싸는 띠 */
            c.save();
            pp.reset();
            pp.addCircle(cx, corkY, cr, Path.Direction.CW);
            c.clipPath(pp);
            q.setColor(0xFFC8302E);
            c.drawRect(cx - cr, corkY - cr * 0.84f, cx + cr, corkY - cr * 0.50f, q);
            q.setColor(0xFF1B1E22);
            c.drawRect(cx - cr, corkY - cr * 0.50f, cx + cr, corkY - cr * 0.26f, q);
            /* 밴드 위 원통 음영 */
            q.setShader(new LinearGradient(cx - cr, 0f, cx + cr, 0f,
                    new int[]{0x44FFFFFF, 0x00FFFFFF, 0x00000000, 0x66000000},
                    new float[]{0f, 0.30f, 0.55f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(cx - cr, corkY - cr * 0.84f, cx + cr, corkY - cr * 0.26f, q);
            q.setShader(null);
            c.restore();
            /* 코르크 돔 하이라이트 + 아랫면 반사 */
            q.setColor(0xCCFFFFFF);
            c.drawCircle(cx - cr * 0.34f, corkY + cr * 0.24f, cr * 0.15f, q);
            q.setColor(0x66D8D0BC);
            c.drawCircle(cx + cr * 0.30f, corkY + cr * 0.38f, cr * 0.10f, q);

            shuttleSrc.set(0, 0, N, N);
            shuttleBmp = b;
        } catch (Throwable tr) {
            WpLog.e("motion", "셔틀콕 캐시 실패 — 직접 그리기로 계속", tr);
        }
    }

    private void drawShuttleSprite(Canvas c, float x, float y, float angDeg, float szPx, int alpha) {
        ensureShuttleBmp();
        if (shuttleBmp == null || shuttleBmp.isRecycled() || alpha <= 2) return;
        float rr = szPx * 0.5f;
        c.save();
        c.translate(x, y);
        c.rotate(angDeg);
        shuttleDst.set(-rr, -rr, rr, rr);
        shuttlePaint.setAlpha(alpha > 255 ? 255 : alpha);
        c.drawBitmap(shuttleBmp, shuttleSrc, shuttleDst, shuttlePaint);
        c.restore();
    }

    /* 스매시 전 — 화면 옆/위에서 스윗스팟으로 날아오는 셔틀콕 */
    private void drawIncoming(Canvas c) {
        if (!incoming || !inStarted) return;
        float sz = 36f * density;
        float fadeIn = Math.min(1f, 0.40f + inT * 1.4f);
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        /* 부드러운 잔상 2점 */
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (20 * fadeIn)));
        c.drawCircle(inH2X, inH2Y, sz * 0.20f, p);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (40 * fadeIn)));
        c.drawCircle(inH1X, inH1Y, sz * 0.27f, p);
        /* 뒤 빛무리 — 어두운 배경에서도 궤적이 보이게 */
        p.setColor(WallpaperArt.withAlpha(0xFFEAF4FF, (int) (22 * fadeIn)));
        c.drawCircle(inX, inY, sz * 0.72f, p);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (30 * fadeIn)));
        c.drawCircle(inX, inY, sz * 0.42f, p);
        /* 미세 회전 */
        float wob = (float) Math.sin(inT * 15f) * 7f;
        drawShuttleSprite(c, inX, inY, inAng + wob, sz, (int) (255f * fadeIn));
    }

    /* 타격 순간 — 짧은 플래시(충격 광원 + 렌즈 플레어) */
    private void drawFlash(Canvas c) {
        if (flashAge >= 1f) return;
        float a = 1f - flashAge;
        float rr = flashSize * (0.42f + 0.58f * easeOut(flashAge));
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (30 * a)));
        c.drawCircle(flashX, flashY, rr * 1.28f, p);
        p.setColor(WallpaperArt.withAlpha(flashCol, (int) (40 * a * a)));
        c.drawCircle(flashX, flashY, rr * 0.95f, p);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (96 * a * a)));
        c.drawCircle(flashX, flashY, rr * 0.62f, p);
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (190 * a * a * a)));
        c.drawCircle(flashX, flashY, rr * 0.32f, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(Math.max(0.6f, 3.4f * density * a));
        p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (150 * a)));
        c.drawLine(flashX - rr * 1.35f, flashY, flashX + rr * 1.35f, flashY, p);
        p.setStrokeWidth(Math.max(0.5f, 1.8f * density * a));
        p.setColor(WallpaperArt.withAlpha(flashCol, (int) (90 * a)));
        c.drawLine(flashX, flashY - rr * 0.8f, flashX, flashY + rr * 0.8f, p);
        p.setStrokeCap(Paint.Cap.BUTT);
    }

    /* 타격 순간 — 2~4개 짧은 스피드 스트릭(속도 잔상) */
    private void drawStreaks(Canvas c) {
        p.reset();
        p.setAntiAlias(true);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        for (int i = 0; i < MAX_STREAK; i++) {
            if (stAge[i] >= 1f) continue;
            float a = 1f - stAge[i];
            float e = easeOut(stAge[i]);
            float ca = (float) Math.cos(stAng[i]), sa = (float) Math.sin(stAng[i]);
            float r0 = stLen[i] * (0.15f + e * 0.70f);
            float r1 = r0 + stLen[i] * (0.42f - 0.20f * stAge[i]);
            float x0 = stX[i] + ca * r0, y0 = stY[i] + sa * r0;
            float x1 = stX[i] + ca * r1, y1 = stY[i] + sa * r1;
            p.setStrokeWidth(5.0f * density * a + 0.6f);
            p.setColor(WallpaperArt.withAlpha(stCol[i], (int) (40 * a)));
            c.drawLine(x0, y0, x1, y1, p);
            p.setStrokeWidth(1.9f * density * a + 0.4f);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (190 * a)));
            c.drawLine(x0, y0, x1, y1, p);
        }
        p.setStrokeCap(Paint.Cap.BUTT);
    }

    /* 셔틀콕 — v2.2: 사전 구운 입체 셔틀콕(코르크·테이프·깃 콘) + 궤적 잔상 + 미세 회전 */
    private void drawShuttles(Canvas c) {
        for (int i = 0; i < MAX_S; i++) {
            if (sAge[i] >= 1f) continue;
            float age = sAge[i];
            float fade = age < 0.72f ? 1f : (1f - age) / 0.28f;
            if (fade < 0f) fade = 0f;
            float sz = 40f * density * (sSize[i] <= 0f ? 1f : sSize[i]);
            int col = sCol[i];

            /* ⓪ 뒤에 은은한 빛 — 어두운 스튜디오에서도 셔틀콕이 또렷 */
            p.reset();
            p.setAntiAlias(true);
            p.setShader(null);
            p.setStyle(Paint.Style.FILL);
            p.setColor(WallpaperArt.withAlpha(0xFFEAF4FF, (int) (16 * fade)));
            c.drawCircle(sX[i], sY[i], sz * 0.80f, p);
            p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) (14 * fade)));
            c.drawCircle(sX[i], sY[i], sz * 0.46f, p);

            /* ① 고속 궤적 잔상 — 속도 반대 방향으로 가는 빛줄기 3겹 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            float sp = (float) Math.hypot(sVX[i], sVY[i]);
            if (sp > 1f) {
                float ux = sVX[i] / sp, uy = sVY[i] / sp;
                for (int k = 0; k < 3; k++) {
                    float off = sz * (0.45f + k * 0.34f);
                    float lx = sX[i] - ux * off, ly = sY[i] - uy * off;
                    float ex = lx - ux * sz * 0.42f, ey = ly - uy * sz * 0.42f;
                    p.setStrokeWidth(Math.max(0.5f, 1.3f * density));
                    p.setColor(WallpaperArt.withAlpha(col, (int) ((56 - k * 16) * fade)));
                    c.drawLine(lx, ly, ex, ey, p);
                    p.setStrokeWidth(Math.max(0.35f, 0.5f * density));
                    p.setColor(WallpaperArt.withAlpha(0xFFFFFFFF, (int) ((92 - k * 26) * fade)));
                    c.drawLine(lx, ly, ex, ey, p);
                }
            }
            p.setStyle(Paint.Style.FILL);
            p.setStrokeCap(Paint.Cap.BUTT);

            /* ② 셔틀콕 — 속도 방향(코르크)으로 자세, 살짝 미세 회전 */
            float wob = (float) Math.sin(age * 34f + i * 1.7f) * (sSpin[i] > 200f ? 9f : 5f);
            drawShuttleSprite(c, sX[i], sY[i], sRot[i] + wob, sz, (int) (255f * fade));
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
        for (int i = 0; i < MAX_S; i++) sAge[i] = 1f;
        for (int i = 0; i < MAX_STREAK; i++) stAge[i] = 1f;
        flashAge = 1f;
        incoming = false;
        inStarted = false;
        inT = 0f;
        kind = ACT_NONE;
        age = 0f;
        impactIn = -1f;
    }
}
