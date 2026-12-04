/*
 * ShuttlixWallpaperService — 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면)
 *
 *  어두운 스튜디오 위에 내가 고른 커스텀 라켓이 천천히 떠 있고,
 *  바탕화면을 톡 치면 그 자리에서 스매시 또는 라켓 돌리기가 나갑니다.
 *
 *  · 색은 WallpaperStore(SharedPreferences)에서 읽습니다 — 웹앱의 '📱 폰 바탕화면으로
 *    설정하기' 가 넘긴 값이 그대로 반영되고, 떠 있는 동안 값이 바뀌면 다시 읽습니다.
 *  · 프레임은 모션 중 16ms(60fps) · 가만히 있을 때 50ms(20fps) 간격으로 그리고,
 *    배경(그라데이션·조명·바닥)은 화면 크기가 바뀔 때 한 번만 비트맵에 굽습니다.
 *  · 그림은 WallpaperArt, 동작(스매시·돌리기·임팩트·셔틀콕)은 WallpaperMotion —
 *    설정창 미리보기와 **같은 파일**을 쓰므로 두 화면의 모습과 동작이 1:1로 같습니다.
 *
 *  ── 여기까지 배경 ─────────────────────────────────────────────
 *
 *  bm-v1.117.0 — 실기기 제보 3건 수정 (터치 두 길 · tapAction · 색 다시 읽기)
 *  bm-v1.127.0 — 참·왕관·날개·오라를 WallpaperArt 한 곳에서
 *  bm-v1.128.0 — "바탕화면에서도 안 되고, 오라·임팩트·셔틀·돌아가는 것도 안 된다"
 *   · 프레임 루프가 예외로 멈추지 않게 try/catch/finally
 *   · 터치 세 길(DOWN·UP·onCommand) + 180ms 중복 방지
 *  bm-v1.140.0 (APK v8) — 앱 임팩트·파츠 1:1 동기화(효과별 임팩트 · 오라 강화)
 *  bm-v1.141.0 (APK v9) — 발열·터치 먹통 대응: 대기 20fps · 셰이더 캐시 · 잔상 1장
 *  bm-v1.142.0 (APK v10) — OS 미리보기 첫 프레임 시도(표면 콜백에서 바로 draw)
 *
 *  bm-v1.143.0 (APK v11) — 승우 님 녹화 영상: 삼성 One UI 배경화면 선택창에서 점 4개(로딩)만
 *  돌고, 설정하면 홈 화면이 완전 검정. 앱 진입·앱 안 미리보기는 정상.
 *  **원인은 v9에서 넣은 HandlerThread(전용 렌더 스레드)였습니다.**
 *    · v7(정상) = 메인 Looper + lockHardwareCanvas
 *    · v9(깨짐) = 전용 HandlerThread + v7과 **같은** lockHardwareCanvas
 *    · v10(그대로 깨짐) = HandlerThread + lockCanvas   ← 캔버스를 바꿔도 스레드가 그대로면 소용없음
 *    → v7→v9에서 바뀐 변수는 "그리는 스레드" 하나뿐입니다. WallpaperService 의 표면은
 *      엔진 콜백이 도는 메인 스레드가 만들고 그 스레드에서 lock/unlock 하는 것이 표준 경로이며,
 *      다른 스레드에서 lockCanvas/unlockCanvasAndPost 를 돌리면 삼성 One UI 에서 첫 프레임이
 *      게시되지 않습니다(미리보기 로딩 점 · 홈 검정). 그래서 **그리기를 메인 스레드로 되돌립니다.**
 *      (v9 의 경량화 — 대기 20fps · 모션 60fps · 최소 8ms 휴식 · 셰이더 캐시 · 잔상 1장 — 는 그대로 유지)
 *  ① **절대 죽지 않는 방어막** — onCreateEngine/onCreate/onDestroy/onVisibilityChanged/onSurface* /
 *     onTouchEvent/onCommand/onSharedPreferenceChanged/onOffsetsChanged 와 ticker·draw 전체를
 *     try/catch(Throwable) 로 감쌌습니다. 어떤 예외가 나도 서비스 프로세스와 프레임 루프는 살아 있습니다.
 *  ② **첫 프레임 보장** — 표면이 만들어지면(onSurfaceCreated·changed·redrawNeeded) visible 과 무관하게
 *     그 자리에서 한 장을 그려 unlockCanvasAndPost 까지 끝냅니다. 실패하면 60ms·200ms·600ms·1.5s·3s 에
 *     다시 시도합니다. 게시 전에 **바탕색(#04060A)을 먼저** 칠하므로, 장면이 죽어도 검은 채로 남지 않습니다.
 *  ③ **캔버스 폴백** — lockHardwareCanvas(v7 실기기 검증 경로)로 시작하고, 던지거나 null 이면 그대로
 *     lockCanvas 로 내려갑니다. 하드웨어 프레임이 45ms 넘게 세 번 걸리면 소프트웨어로 바꿔 CPU/GPU 를 아낍니다.
 *  ④ **간이 라켓 폴백** — WallpaperArt/WallpaperMotion 이 어떤 이유로 죽어도(WallpaperConfig 깨진 값 등)
 *     어두운 스튜디오 배경 위에 간단한 라켓 실루엣을 그려 "아무것도 안 보이는 화면"이 되지 않게 합니다.
 *  ⑤ **터치·설정 변경은 메인 스레드에서 바로** — 그리는 스레드와 같은 스레드라 락 없이 안전합니다.
 *  ⑥ **로그** — adb logcat -s ShuttlixWallpaper 로 '첫 프레임 게시 1080x2340 (미리보기)' 를 확인합니다.
 */
package io.github.csw42060713_byte.badminton;

import android.app.WallpaperManager;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.util.Log;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.Random;

public class ShuttlixWallpaperService extends WallpaperService {

    /** 실기기 로그(adb logcat -s ShuttlixWallpaper)로 첫 프레임이 나갔는지 확인할 수 있게 남깁니다. */
    static final String TAG = "ShuttlixWallpaper";

    /* 프레임 간격 — 실기기 제보 "핸드폰 터치도 잘안되" · "뜨거워졌어" 반영:
     *  · 가만히 있을 때 **50ms(20fps)** — 라켓은 천천히 떠 있고 오라만 숨 쉬므로 20fps 로 충분합니다.
     *  · 모션 중에도 한 프레임이 오래 걸리면 **최소 8ms** 는 반드시 쉬게 — CPU 를 100% 태우지 않습니다. */
    private static final long FRAME_MOTION_MS = 16L;
    private static final long FRAME_IDLE_MS = 50L;
    private static final long FRAME_MIN_MS = 8L;
    /* 한 프레임이 이보다 오래 걸리면(저사양·소프트웨어 캔버스) 걸린 시간만큼 더 쉽니다(점유 50% 이하) */
    private static final long FRAME_SLOW_MS = 22L;
    /* 하드웨어 캔버스 프레임이 이보다 느리게 세 번 나오면 소프트웨어 캔버스로 바꿉니다 */
    private static final long FRAME_SWAP_HW_MS = 45L;
    /* 가만히 있어도 움직이는 간격 — 1.8초 뒤 한 번, 그 뒤 15초마다 한 번씩. */
    private static final long IDLE_FIRST_MS = 1800L;
    private static final long IDLE_EVERY_MS = 15000L;
    /* 손가락이 닿은 뒤 이 시간 안에는 스스로 움직이지 않습니다 */
    private static final long IDLE_QUIET_MS = 4000L;
    /* 첫 프레임 재시도 간격 — 표면이 늦게 준비되는 기기(삼성 미리보기)를 넘기기 위한 사다리 */
    private static final long[] PRIME_DELAYS = {0L, 60L, 200L, 600L, 1500L, 3000L};

    @Override
    public Engine onCreateEngine() {
        try {
            return new RacketEngine();
        } catch (Throwable e) {
            /* 생성자에서 던질 일이 없도록 만들었지만, 마지막 방어막 */
            Log.e(TAG, "바탕화면 엔진을 만들지 못했습니다", e);
            throw new RuntimeException(e);
        }
    }

    /* ============================================================ */

    private class RacketEngine extends Engine
            implements SharedPreferences.OnSharedPreferenceChangeListener {

        /* bm-v1.143.0(APK v11) — **모든 그림은 메인 스레드에서** 그립니다.
         *  v9·v10 은 전용 HandlerThread 에서 그렸는데, 그 순간부터 미리보기 로딩 점 + 홈 검정이
         *  시작됐습니다(v9 만 바꾼 변수가 스레드였습니다). WallpaperService 의 표면은 엔진 콜백이
         *  도는 메인 스레드가 만들고 그 스레드에서 lock/unlock 하는 것이 표준 경로입니다.
         *  메인 스레드 부담은 v9 의 경량화(대기 20fps · 최소 8ms 휴식 · 느린 프레임은 그만큼 쉼)로
         *  묶어 두고, 모든 진입점을 try/catch(Throwable) 로 감싸 앱 UI 까지 막히지 않게 했습니다. */
        private final Handler main = new Handler(Looper.getMainLooper());

        private final Random rnd = new Random();

        private boolean visible = false;
        private boolean destroyed = false;
        private boolean tickerQueued = false;
        private boolean framePosted = false;
        private boolean loggedFirstFrame = false;

        private int w = 0, h = 0;
        private float density = 2f;

        /* 캔버스 선택 — v7 실기기에서 검증된 하드웨어 경로로 시작하고, 문제가 보이면 소프트웨어로 */
        private boolean useHardware = true;
        private int hwSlowFrames = 0;
        private int sceneFailures = 0;
        private int frameFailures = 0;
        private int postFailures = 0;
        /* 진단용 — JVM 테스트가 "프레임이 실제로 게시됐는지"를 셉니다 */
        private int framesPosted = 0;

        private Bitmap bg = null;
        private Bitmap glow = null;

        /* v7 이래 쓰던 필드 이름·생성 방식 그대로 — 엔진이 만들어질 때 한 번 준비합니다.
         *  (그림을 만드는 코드는 모두 try/catch 로 감싸, 그 뒤 어떤 예외도 서비스를 죽이지 않습니다) */
        private WallpaperConfig cfg = WallpaperConfig.defaults();
        private WallpaperArt art = new WallpaperArt(null);
        private final WallpaperMotion motion = new WallpaperMotion();

        private long startedAt = 0L;
        private long lastFrameAt = 0L;
        private float t = 0f;
        private float xOffset = 0.5f;

        /* ---- 설정 다시 읽기 — 색이 안 바뀌는 문제의 안전장치 ---- */
        private long loadedUpdatedAt = -1L;
        private long frames = 0;

        /* ---- 터치 ---- */
        private static final long TAP_DEDUP_MS = 180L;   /* 두 길(DOWN·UP / onCommand) 중복 방지 */
        private long lastTapAt = -10000L;
        private long nextIdleAt = 0L;
        private int idleCount = 0;
        private int activeCount = 0;

        private final Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint motePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint fallbackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final PorterDuffColorFilter shadowFilter =
                new PorterDuffColorFilter(0xFF000000, PorterDuff.Mode.SRC_IN);

        private final RectF rect = new RectF();

        /* ---- 떠다니는 먼지 ---- */
        private static final int MOTES = 26;
        private final float[] mX = new float[MOTES];
        private final float[] mY = new float[MOTES];
        private final float[] mV = new float[MOTES];
        private final float[] mS = new float[MOTES];
        private final float[] mP = new float[MOTES];

        /* 잔상용 — **라켓만** 다시 그립니다(오라·효과까지 겹치면 잔상이 뭉개집니다). */
        private final WallpaperMotion.Painter racketPainter = new WallpaperMotion.Painter() {
            @Override
            public void paint(Canvas c) {
                WallpaperArt a = art;
                if (a != null) a.drawRacket(c, t);
            }
        };

        /* ---- 진단용 접근자 (JVM 테스트·로그) ---- */
        int framesPosted() {
            return framesPosted;
        }

        boolean hardwareCanvas() {
            return useHardware;
        }

        /* ============================================================
         * 프레임 루프 — 메인 스레드
         * ============================================================ */
        private final Runnable ticker = new Runnable() {
            @Override
            public void run() {
                tickerQueued = false;
                long delay = FRAME_IDLE_MS;
                try {
                    if (!visible || destroyed) return;
                    long frameStart = SystemClock.uptimeMillis();
                    boolean posted = draw();
                    boolean busy = posted && motion.busy();
                    long frameMs = SystemClock.uptimeMillis() - frameStart;
                    long target = busy ? FRAME_MOTION_MS : FRAME_IDLE_MS;
                    delay = target - frameMs;
                    /* 프레임이 무거운 기기에서 CPU 를 계속 태우지 않게 — 걸린 시간만큼은 쉽니다 */
                    if (frameMs > FRAME_SLOW_MS && delay < frameMs) delay = frameMs;
                } catch (Throwable e) {
                    if (frameFailures++ < 3) Log.w(TAG, "프레임 루프 예외", e);
                } finally {
                    /* 어떤 예외가 나도 다음 프레임은 예약합니다(화면이 얼어붙지 않게) */
                    try {
                        if (visible && !destroyed) {
                            if (delay < FRAME_MIN_MS) delay = FRAME_MIN_MS;
                            tickerQueued = true;
                            if (!main.postDelayed(this, delay)) tickerQueued = false;
                        }
                    } catch (Throwable ignored) {
                        tickerQueued = false;
                    }
                }
            }
        };

        /** 프레임 루프를 한 번만 예약합니다. */
        private void ensureTicker() {
            try {
                if (destroyed || !visible || tickerQueued) return;
                tickerQueued = true;
                if (!main.post(ticker)) tickerQueued = false;
            } catch (Throwable ignored) {
                tickerQueued = false;
            }
        }

        /** 터치·보이기 시작 등에서 대기 프레임을 곧바로 깨웁니다. */
        private void kickTicker() {
            try {
                main.removeCallbacks(ticker);
                tickerQueued = false;
                ensureTicker();
            } catch (Throwable ignored) {
            }
        }

        /* ============================================================
         * 첫 프레임 — OS 미리보기의 로딩 점을 끝내는 한 장
         *  삼성 One UI 의 배경화면 선택창은 첫 프레임이 들어올 때까지 점 4개를 돌립니다.
         *  onVisibilityChanged(true) 는 미리보기에서 늦게 오거나 아예 오지 않으므로,
         *  표면이 준비된 시점에 visible 과 무관하게 한 장을 그립니다.
         * ============================================================ */
        private void requestFirstFrame() {
            try {
                prime(0);
            } catch (Throwable e) {
                Log.w(TAG, "첫 프레임 요청 실패", e);
            }
        }

        private void prime(final int step) {
            if (destroyed) return;
            boolean posted = false;
            try {
                posted = draw();
            } catch (Throwable e) {
                if (step == 0) Log.w(TAG, "첫 프레임 그리기 실패", e);
            }
            if (posted) {
                if (visible) ensureTicker();
                return;
            }
            /* 게시 실패 — 표면이 아직 준비되지 않았을 수 있으니 사다리를 한 칸 내려갑니다 */
            try {
                if (step + 1 < PRIME_DELAYS.length && !destroyed) {
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            prime(step + 1);
                        }
                    }, PRIME_DELAYS[step + 1]);
                } else if (visible) {
                    /* 홈 화면인데 아직 못 그렸다면 루프가 계속 시도합니다 */
                    ensureTicker();
                }
            } catch (Throwable ignored) {
            }
        }

        /* ============================================================
         * 생명주기 — 전부 try/catch(Throwable). 여기서 던지면 서비스가 죽습니다.
         * ============================================================ */
        @Override
        public void onCreate(SurfaceHolder holder) {
            try {
                super.onCreate(holder);
            } catch (Throwable ignored) {
            }
            try {
                /* 터치를 받겠다고 **지금** 알려야 런처가 이벤트를 보냅니다 */
                setTouchEventsEnabled(true);
                setOffsetNotificationsEnabled(true);
            } catch (Throwable ignored) {
            }
            try {
                density = getResources().getDisplayMetrics().density;
                if (!(density > 0f)) density = 2f;
            } catch (Throwable ignored) {
                density = 2f;
            }
            try {
                startedAt = SystemClock.uptimeMillis();
                nextIdleAt = startedAt + IDLE_FIRST_MS;
                reloadConfig();
                initMotes();
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .registerOnSharedPreferenceChangeListener(this);
            } catch (Throwable e) {
                Log.w(TAG, "onCreate 준비 실패", e);
            }
        }

        @Override
        public void onDestroy() {
            try {
                visible = false;
                destroyed = true;
                tickerQueued = false;
                main.removeCallbacksAndMessages(null);
            } catch (Throwable ignored) {
            }
            try {
                WallpaperStore.prefs(ShuttlixWallpaperService.this)
                        .unregisterOnSharedPreferenceChangeListener(this);
            } catch (Throwable ignored) {
            }
            try {
                recycle();
            } catch (Throwable ignored) {
            }
            try {
                super.onDestroy();
            } catch (Throwable ignored) {
            }
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            try {
                visible = v;
                if (v) {
                    /* 보일 때마다 터치 수신을 다시 켭니다(런처·OS 버전에 따라 초기화되는 경우 대비) */
                    try {
                        setTouchEventsEnabled(true);
                    } catch (Throwable ignored) {
                    }
                    reloadConfig();
                    lastFrameAt = 0L;
                    nextIdleAt = SystemClock.uptimeMillis() + IDLE_FIRST_MS;
                    /* 보이기 시작하면 먼저 한 장을 바로 그리고 루프를 겁니다 */
                    requestFirstFrame();
                    kickTicker();
                } else {
                    try {
                        main.removeCallbacks(ticker);
                        tickerQueued = false;
                    } catch (Throwable ignored) {
                    }
                }
            } catch (Throwable e) {
                Log.w(TAG, "onVisibilityChanged 예외", e);
            }
        }

        @Override
        public void onSurfaceCreated(SurfaceHolder holder) {
            try {
                super.onSurfaceCreated(holder);
            } catch (Throwable ignored) {
            }
            requestFirstFrame();
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            try {
                super.onSurfaceChanged(holder, format, width, height);
            } catch (Throwable ignored) {
            }
            try {
                if (width > 0 && height > 0) {
                    w = width;
                    h = height;
                }
                lastFrameAt = 0L;
                /* 크기가 정해진 지금이 미리보기 첫 프레임을 그릴 수 있는 첫 시점입니다 */
                requestFirstFrame();
                if (visible) kickTicker();
            } catch (Throwable e) {
                Log.w(TAG, "onSurfaceChanged 예외", e);
            }
        }

        @Override
        public void onSurfaceRedrawNeeded(SurfaceHolder holder) {
            try {
                super.onSurfaceRedrawNeeded(holder);
            } catch (Throwable ignored) {
            }
            requestFirstFrame();
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            try {
                visible = false;
                main.removeCallbacks(ticker);
                tickerQueued = false;
                recycle();
            } catch (Throwable ignored) {
            }
            try {
                super.onSurfaceDestroyed(holder);
            } catch (Throwable ignored) {
            }
        }

        @Override
        public void onOffsetsChanged(float offsetX, float offsetY, float stepX, float stepY,
                                     int pixelsX, int pixelsY) {
            try {
                super.onOffsetsChanged(offsetX, offsetY, stepX, stepY, pixelsX, pixelsY);
            } catch (Throwable ignored) {
            }
            if (Float.isNaN(offsetX) || Float.isInfinite(offsetX)) return;
            xOffset = offsetX;
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
            try {
                if (!WallpaperStore.KEY_CONFIG.equals(key)) return;
                reloadConfig();
                if (visible) kickTicker();
            } catch (Throwable e) {
                /* 깨진 값이 와도 지금 그림 그대로 계속 */
                Log.w(TAG, "설정 다시 읽기 실패", e);
            }
        }

        /* ---- 설정 ---- */
        /** 저장된 설정을 다시 읽습니다 — 메인 스레드에서만 부릅니다. */
        private void reloadConfig() {
            WallpaperConfig next = WallpaperStore.config(ShuttlixWallpaperService.this);
            loadedUpdatedAt = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
            cfg = next;
            if (art != null) art.setConfig(next);
        }

        /* ============================================================
         * 터치 — 두 길(직접 터치 / 런처 onCommand). 같은 스레드라 락이 필요 없습니다.
         * ============================================================ */
        @Override
        public void onTouchEvent(MotionEvent event) {
            try {
                if (event != null) {
                    int a = event.getActionMasked();
                    if (a == MotionEvent.ACTION_DOWN || a == MotionEvent.ACTION_POINTER_DOWN
                            || a == MotionEvent.ACTION_UP) {
                        onTap(event.getX(), event.getY(), false);
                    }
                }
            } catch (Throwable e) {
                Log.w(TAG, "터치 처리 실패", e);
            }
            try {
                super.onTouchEvent(event);
            } catch (Throwable ignored) {
            }
        }

        @Override
        public Bundle onCommand(String action, int x, int y, int z, Bundle extras,
                                boolean resultRequested) {
            try {
                String act = action == null ? "" : action;
                String low = act.toLowerCase(java.util.Locale.US);
                if (WallpaperManager.COMMAND_TAP.equals(act) || low.endsWith(".tap")
                        || low.endsWith("_tap")) {
                    onTap(x, y, false);
                } else if (WallpaperManager.COMMAND_SECONDARY_TAP.equals(act)
                        || low.indexOf("secondary") >= 0 || low.indexOf("longpress") >= 0
                        || low.indexOf("long_press") >= 0) {
                    /* 길게 누르기 — 고른 동작의 반대(스매시 ↔ 돌리기)를 한 번 보여 줍니다 */
                    onTap(x, y, true);
                } else if (WallpaperManager.COMMAND_DROP.equals(act)) {
                    onTap(x, y, false);
                }
            } catch (Throwable e) {
                Log.w(TAG, "onCommand 실패", e);
            }
            try {
                return super.onCommand(action, x, y, z, extras, resultRequested);
            } catch (Throwable ignored) {
                return null;
            }
        }

        /** 한 번의 터치 — 같은 터치가 두 길로 겹쳐 와도 한 번만 반응합니다. */
        private void onTap(float x, float y, boolean secondary) {
            try {
                long now = SystemClock.uptimeMillis();
                if (now - lastTapAt < TAP_DEDUP_MS) return;
                lastTapAt = now;
                activeCount++;

                /* 런처가 좌표 없이(0,0) 보내거나 화면 밖 좌표를 보내면 라켓 자리에서 냅니다 */
                if (x <= 0f || y <= 0f || (w > 0 && x > w) || (h > 0 && y > h)) {
                    x = w * 0.5f;
                    y = h * 0.42f;
                }

                String pick = cfg.tapAction;
                int kind;
                if (WallpaperConfig.TAP_SPIN.equals(pick)) {
                    kind = WallpaperMotion.ACT_SPIN;
                } else if (WallpaperConfig.TAP_BOTH.equals(pick)) {
                    kind = (activeCount % 2 == 0) ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH;
                } else {
                    kind = WallpaperMotion.ACT_SMASH;
                }
                if (secondary) kind = (kind == WallpaperMotion.ACT_SPIN)
                        ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;

                motion.setViewport(w, h, density);
                motion.start(kind, cfg, x, y);
                /* 손가락이 닿았으니 한동안은 스스로 움직이지 않습니다 */
                nextIdleAt = now + IDLE_EVERY_MS;
                /* 대기 프레임(최대 50ms)을 기다리지 않고 그 자리에서 한 프레임 — 손끝 반응 */
                kickTicker();
            } catch (Throwable e) {
                Log.w(TAG, "터치 동작 실패", e);
            }
        }

        /* ============================================================
         * 비트맵 정리
         * ============================================================ */
        private void recycle() {
            try {
                if (bg != null) {
                    bg.recycle();
                    bg = null;
                }
            } catch (Throwable ignored) {
            }
            try {
                if (glow != null) {
                    glow.recycle();
                    glow = null;
                }
            } catch (Throwable ignored) {
            }
        }

        /* ============================================================
         * 배경(스튜디오) — 화면 크기가 바뀔 때 한 번만 굽습니다
         * ============================================================ */
        private void ensureBackground() {
            if (w <= 0 || h <= 0) return;
            if (bg != null && !bg.isRecycled() && bg.getWidth() == w && bg.getHeight() == h) return;
            buildBackground();
        }

        private void buildBackground() {
            if (w <= 0 || h <= 0) return;
            try {
                if (bg != null) bg.recycle();
                bg = null;
                Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(b);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

                p.setShader(new LinearGradient(0f, 0f, 0f, h,
                        new int[]{0xFF070A0E, 0xFF101A20, 0xFF0A1216, 0xFF04070A},
                        new float[]{0f, 0.38f, 0.72f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h, p);

                p.setShader(new RadialGradient(w * 0.5f, h * 0.16f, Math.max(1f, w * 0.98f),
                        new int[]{0x3A2E5060, 0x10203040, 0x00000000},
                        new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h * 0.7f, p);

                float poolY = h * 0.79f;
                p.setShader(new RadialGradient(w * 0.5f, poolY, Math.max(1f, w * 0.72f),
                        new int[]{0x3A86B8D8, 0x143A5A6E, 0x00000000},
                        new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, h * 0.5f, w, h, p);

                p.setShader(null);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(1.2f * density);
                p.setColor(0x2A9FD4EA);
                rect.set(w * 0.5f - w * 0.42f, poolY - h * 0.09f, w * 0.5f + w * 0.42f, poolY + h * 0.09f);
                c.drawOval(rect, p);
                p.setStrokeWidth(1f * density);
                p.setColor(0x18CFE6F2);
                rect.set(w * 0.5f - w * 0.30f, poolY - h * 0.055f, w * 0.5f + w * 0.30f, poolY + h * 0.055f);
                c.drawOval(rect, p);

                p.setColor(0x0FFFFFFF);
                p.setStrokeWidth(1f);
                float vy = h * 0.30f;
                for (int i = -4; i <= 4; i++) {
                    float bx = w * 0.5f + i * w * 0.24f;
                    c.drawLine(w * 0.5f, vy, bx, h, p);
                }
                p.setColor(0x14FFFFFF);
                for (int i = 0; i < 4; i++) {
                    float yy = h * 0.62f + i * h * 0.11f;
                    c.drawLine(0f, yy, w, yy, p);
                }

                p.setStyle(Paint.Style.FILL);
                p.setShader(new RadialGradient(w * 0.5f, h * 0.46f, Math.max(1f, Math.max(w, h) * 0.78f),
                        new int[]{0x00000000, 0x22000000, 0x88000000},
                        new float[]{0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
                c.drawRect(0f, 0f, w, h, p);
                p.setShader(null);
                bg = b;
            } catch (Throwable e) {
                /* 배경을 못 구워도 검은 바탕 위에 라켓은 계속 그립니다 */
                Log.w(TAG, "배경을 굽지 못했습니다", e);
            }
        }

        private void ensureGlow() {
            if (glow != null) return;
            try {
                int n = 96;
                Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(b);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setShader(new RadialGradient(n / 2f, n / 2f, n / 2f,
                        new int[]{0xFFFFFFFF, 0xB0FFFFFF, 0x30FFFFFF, 0x00FFFFFF},
                        new float[]{0f, 0.32f, 0.65f, 1f}, Shader.TileMode.CLAMP));
                c.drawCircle(n / 2f, n / 2f, n / 2f, p);
                glow = b;
            } catch (Throwable ignored) {
            }
        }

        /* ============================================================
         * 한 프레임 — 메인 스레드 전용.
         *  돌려주는 값: 캔버스를 잡아 unlockCanvasAndPost 까지 끝냈는지
         * ============================================================ */
        private boolean draw() {
            if (destroyed) return false;
            SurfaceHolder holder;
            try {
                holder = getSurfaceHolder();
            } catch (Throwable e) {
                return false;
            }
            if (holder == null) return false;

            long now = SystemClock.uptimeMillis();
            float dt = lastFrameAt == 0L ? 0.016f : (now - lastFrameAt) / 1000f;
            if (dt > 0.05f) dt = 0.05f;
            if (dt <= 0f) dt = 0.016f;
            lastFrameAt = now;
            if (startedAt == 0L) startedAt = now;
            t = (now - startedAt) / 1000f;

            /* 1~3초에 한 번 저장값이 바뀌었는지 확인 — 어느 경로로 저장됐든 결국 반영됩니다 */
            frames++;
            if (frames % 60 == 0) {
                try {
                    long ts = WallpaperStore.updatedAt(ShuttlixWallpaperService.this);
                    if (ts != loadedUpdatedAt) reloadConfig();
                } catch (Throwable ignored) {
                }
            }

            Canvas c = lock(holder);
            if (c == null) return false;

            long frameStart = SystemClock.uptimeMillis();
            framePosted = false;
            try {
                /* onSurfaceChanged 를 못 받은 기기(삼성 미리보기) 대비 — 캔버스 크기로 보정 */
                try {
                    int cw = c.getWidth(), ch = c.getHeight();
                    if ((w <= 0 || h <= 0) && cw > 0 && ch > 0) {
                        w = cw;
                        h = ch;
                        Log.d(TAG, "표면 크기를 캔버스에서 보정 " + w + "x" + h);
                    }
                } catch (Throwable ignored) {
                }

                /* 1) 바탕색 — 어떤 경우에도 여기까지는 반드시 칠합니다(검은 채로 남지 않게) */
                c.drawColor(0xFF04060A);

                if (w > 0 && h > 0) {
                    /* 2) 어두운 스튜디오 배경 */
                    ensureBackground();
                    paintBackground(c);

                    /* 3) 라켓·오라·동작 — 여기가 죽어도 배경 위에 간이 라켓을 그립니다 */
                    try {
                        paintScene(c, dt, now);
                    } catch (Throwable e) {
                        if (sceneFailures++ < 3) Log.w(TAG, "장면 그리기 실패 — 간이 라켓으로 대체", e);
                        try {
                            drawFallbackRacket(c);
                        } catch (Throwable ignored) {
                        }
                    }
                }
            } catch (Throwable e) {
                if (frameFailures++ < 3) Log.w(TAG, "프레임 그리기 실패", e);
            } finally {
                try {
                    holder.unlockCanvasAndPost(c);
                    framePosted = true;
                    framesPosted++;
                } catch (Throwable e) {
                    if (postFailures++ < 3) Log.w(TAG, "캔버스 게시 실패", e);
                }
            }
            if (framePosted && !loggedFirstFrame) {
                loggedFirstFrame = true;
                Log.d(TAG, "첫 프레임 게시 " + w + "x" + h + (visible ? " (표시 중)" : " (미리보기)"));
            }
            /* 하드웨어 캔버스가 유난히 느리면 소프트웨어로 바꿔 CPU·GPU 부담을 낮춥니다 */
            try {
                if (useHardware) {
                    long ms = SystemClock.uptimeMillis() - frameStart;
                    if (ms > FRAME_SWAP_HW_MS) {
                        if (++hwSlowFrames >= 3) {
                            useHardware = false;
                            Log.d(TAG, "하드웨어 캔버스가 느려 lockCanvas 로 전환합니다 (" + ms + "ms)");
                        }
                    } else if (hwSlowFrames > 0) {
                        hwSlowFrames--;
                    }
                }
            } catch (Throwable ignored) {
            }
            return framePosted;
        }

        /** 캔버스 잡기 — v7 실기기에서 검증된 하드웨어 경로 우선, 실패하면 소프트웨어. */
        private Canvas lock(SurfaceHolder holder) {
            if (useHardware) {
                try {
                    Canvas c = holder.lockHardwareCanvas();
                    if (c != null) return c;
                    /* null 이면 이번 프레임만 소프트웨어로 */
                } catch (Throwable e) {
                    useHardware = false;
                    Log.w(TAG, "lockHardwareCanvas 실패 → lockCanvas 로 전환", e);
                }
            }
            try {
                return holder.lockCanvas();
            } catch (Throwable e) {
                if (postFailures++ < 3) Log.w(TAG, "lockCanvas 실패", e);
                return null;
            }
        }

        /** 배경(어두운 스튜디오)은 어떤 경우에도 먼저 칠해 둡니다 — 장면이 죽어도 검은 화면이 아닙니다. */
        private void paintBackground(Canvas c) {
            try {
                c.drawColor(0xFF04060A);
                Bitmap b = bg;
                if (b != null && !b.isRecycled()) c.drawBitmap(b, 0f, 0f, null);
            } catch (Throwable ignored) {
            }
        }

        /* ============================================================
         * 장면 — 라켓 · 오라 · 동작 · 이펙트
         * ============================================================ */
        private void paintScene(Canvas c, float dt, long now) {
            if (art == null) {
                /* 화가가 없으면(생성 실패·정리됨) 간이 라켓이라도 그립니다 */
                drawFallbackRacket(c);
                return;
            }

            drawMotes(c, dt);

            float padTop = WallpaperArt.topPad(cfg);
            float padBot = WallpaperArt.bottomPad(cfg);
            float padShift = (padTop - padBot) / 2f;
            float span = cfg.totalLength() + padTop + padBot;
            float scale = h * 0.62f / span;
            float wide = w * 0.86f / (2f * Math.max(1f, art.halfWidth()));
            if (scale > wide) scale = wide;
            if (!(scale > 0f) || Float.isInfinite(scale) || Float.isNaN(scale)) {
                drawFallbackRacket(c);
                return;
            }

            float cx = w * 0.5f + (xOffset - 0.5f) * w * 0.07f;
            float cy = h * 0.46f;
            float bob = (float) Math.sin(t * 0.85f) * 7f * density;
            float tilt = (float) Math.sin(t * 0.48f + 0.6f) * 2.4f;

            drawContactShadow(c, cx, cy, scale);

            /* 가만히 있어도 움직이기 — 런처가 터치를 넘기지 않는 기기에서도 동작을 볼 수 있게.
             *  손가락이 닿은 뒤 4초 동안은 스스로 움직이지 않습니다. */
            if (visible && cfg.autoShow && !motion.active() && now >= nextIdleAt
                    && now - lastTapAt > IDLE_QUIET_MS) {
                /* 처음엔 스매시(임팩트가 가장 잘 보임), 그 뒤 스매시↔돌리기를 번갈아 */
                int kind = (idleCount % 2 == 0) ? WallpaperMotion.ACT_SMASH : WallpaperMotion.ACT_SPIN;
                idleCount++;
                motion.setViewport(w, h, density);
                motion.start(kind, cfg, w * 0.5f, h * 0.42f);
                nextIdleAt = now + IDLE_EVERY_MS;
            }

            /* 동작 진행 + 이번 프레임 헤드 정타 지점(임팩트·셔틀콕이 여기서 나갑니다) */
            motion.setViewport(w, h, density);
            motion.update(dt, cfg, padShift, cx, cy + bob, scale);

            /* 정타·착지 순간의 화면 흔들림(카메라 셰이크) */
            float shakeX = motion.shakeX();
            float shakeY = motion.shakeY();

            c.save();
            try {
                c.translate(cx, cy + bob);
                c.rotate(tilt);
                c.translate(shakeX / scale, shakeY / scale);   /* 화면 px → mm(배율 보정) */
                c.scale(scale, scale);
                /* 라켓 전체의 가운데가 원점 — 서비스와 미리보기가 같은 좌표를 씁니다 */
                c.translate(0f, -(cfg.shaftLen + cfg.gripLen) / 2f + padShift);

                motion.drawTrail(c, cfg, padShift, racketPainter);   /* 스윙 호 · 잔상 */
                motion.pushRacket(c, cfg, padShift);                 /* 스매시 그립축 · 돌리기 */
                art.setFace(motion.faceCos());                       /* 자전 앞뒤에 따른 밝기 */
                art.drawBehind(c, t);
                art.drawRacket(c, t);
                art.drawFront(c, t);
                art.setFace(1f);
                motion.popRacket(c);
            } finally {
                c.restore();
            }

            /* 임팩트 링 · 파티클 · 셔틀콕 — 화면 좌표 */
            c.save();
            try {
                c.translate(shakeX, shakeY);
                motion.drawEffects(c, cfg);
            } finally {
                c.restore();
            }
        }

        /* ---------- 바닥 그림자 ---------- */
        private void drawContactShadow(Canvas c, float cx, float cy, float scale) {
            try {
                ensureGlow();
                Bitmap g = glow;
                if (g == null || g.isRecycled()) return;
                float bottom = cy + (cfg.totalLength() / 2f + 14f) * scale;
                float rw = cfg.rx * scale * 1.15f;
                if (!(rw > 0f)) return;
                rect.set(cx - rw, bottom - rw * 0.26f, cx + rw, bottom + rw * 0.26f);
                shadowPaint.setColorFilter(shadowFilter);
                shadowPaint.setAlpha(120);
                c.drawBitmap(g, null, rect, shadowPaint);
            } catch (Throwable ignored) {
            }
        }

        /* ---------- 떠다니는 먼지 ---------- */
        private void initMotes() {
            for (int i = 0; i < MOTES; i++) {
                mX[i] = rnd.nextFloat();
                mY[i] = rnd.nextFloat();
                mV[i] = 0.006f + rnd.nextFloat() * 0.02f;
                mS[i] = 0.7f + rnd.nextFloat() * 1.8f;
                mP[i] = rnd.nextFloat() * 6.28f;
            }
        }

        private void drawMotes(Canvas c, float dt) {
            motePaint.setStyle(Paint.Style.FILL);
            for (int i = 0; i < MOTES; i++) {
                mY[i] -= mV[i] * dt;
                if (mY[i] < -0.02f) {
                    mY[i] = 1.02f;
                    mX[i] = rnd.nextFloat();
                }
                float x = mX[i] * w + (float) Math.sin(t * 0.4f + mP[i]) * 14f * density;
                float y = mY[i] * h;
                int alpha = (int) (26 + 46 * Math.abs(Math.sin(t * 0.7f + mP[i])));
                motePaint.setColor(WallpaperArt.withAlpha(0xFFCFE6F2, alpha));
                c.drawCircle(x, y, mS[i] * density, motePaint);
            }
        }

        /* ============================================================
         * 간이 라켓 — WallpaperArt/Motion 이 죽어도 "아무것도 안 보이는 화면"은 없게.
         *  셰이더·비트맵 없이 drawRect/drawOval/drawLine 만 씁니다(실패할 여지가 가장 적음).
         * ============================================================ */
        private void drawFallbackRacket(Canvas c) {
            try {
                float cx = w * 0.5f;
                float total = h * 0.55f;
                float headH = total * 0.46f;
                float shaft = total * 0.37f;
                float grip = total * 0.17f;
                float headW = headH * 0.72f;
                float top = h * 0.46f - total * 0.5f;
                float headBottom = top + headH;
                float shaftEnd = headBottom + shaft;
                float gripEnd = shaftEnd + grip;
                float lw = Math.max(1f, 1.6f * density);

                fallbackPaint.setAlpha(255);
                fallbackPaint.setStyle(Paint.Style.STROKE);
                fallbackPaint.setStrokeWidth(lw * 2.2f);
                fallbackPaint.setColor(0xFF2A3138);
                /* 샤프트 */
                c.drawLine(cx, headBottom - headH * 0.05f, cx, shaftEnd, fallbackPaint);
                /* 그립 */
                fallbackPaint.setStrokeWidth(lw * 6.5f);
                fallbackPaint.setColor(0xFF1D2124);
                c.drawLine(cx, shaftEnd, cx, gripEnd, fallbackPaint);
                /* 헤드 테두리 */
                fallbackPaint.setStrokeWidth(lw * 2.4f);
                fallbackPaint.setColor(0xFF23272B);
                rect.set(cx - headW / 2f, top, cx + headW / 2f, headBottom);
                c.drawOval(rect, fallbackPaint);
                /* 스트링 */
                fallbackPaint.setStrokeWidth(Math.max(0.6f, lw * 0.6f));
                fallbackPaint.setColor(0xFFC6F24E);
                for (int i = 1; i <= 4; i++) {
                    float y = top + headH * i / 5f;
                    c.drawLine(cx - headW * 0.40f, y, cx + headW * 0.40f, y, fallbackPaint);
                }
                for (int i = 1; i <= 3; i++) {
                    float x = cx - headW / 2f + headW * i / 4f;
                    c.drawLine(x, top + headH * 0.10f, x, headBottom - headH * 0.10f, fallbackPaint);
                }
                /* 바닥 그림자 */
                fallbackPaint.setStyle(Paint.Style.FILL);
                fallbackPaint.setAlpha(90);
                fallbackPaint.setColor(0xFF000000);
                float bottom = gripEnd + h * 0.02f;
                rect.set(cx - headW * 0.55f, bottom - h * 0.008f, cx + headW * 0.55f, bottom + h * 0.008f);
                c.drawOval(rect, fallbackPaint);
                fallbackPaint.setAlpha(255);
            } catch (Throwable ignored) {
                /* 여기까지 실패하면 바탕색만 남습니다 — 그래도 서비스는 살아 있습니다 */
            }
        }
    }
}
