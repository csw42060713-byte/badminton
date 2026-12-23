/*
 * SettingsActivity — 셔틀릭스 라켓 배경화면 설정 화면 (v2 2026-12-15)
 *
 *  이 화면 하나로 다 됩니다.
 *   ① 미리보기 — 바탕화면과 **같은 RacketScene**(거트 수명 포함). 톡 치면 스매시/돌리기.
 *   ② 홈 화면에 적용 — OS 라이브 배경화면 선택창(우리 배경화면 미리 선택).
 *      라이브가 안 되는 폰을 위해 '정지 사진으로 적용'도 함께.
 *   ③ 거트 수명 — 30일 · 7일 · 1일 · 1시간 · 10분 · 30초(테스트). 시간이 지나면 줄이 실제로 끊어집니다.
 *      '지금 끊어진 모습 보기'로 기다리지 않고 바로 확인할 수 있습니다.
 *   ④ 라켓 코드 — 셔틀릭스 앱에서 복사한 코드를 붙여넣으면 그 라켓이 그대로 적용됩니다.
 *   ⑤ 기록 — 엔진이 겪은 일(시작·표면·게시 수·예외). 화면이 검어도 여기 남습니다.
 *
 *  안드로이드 기본 위젯만 씁니다 — 라이브러리(AndroidX) 없이 도는 것이 이 앱의 목표입니다.
 */
package com.shuttlix.wallpaper;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public class SettingsActivity extends Activity {

    public static final String EXTRA_APPLY = "apply";
    public static final String EXTRA_CHOOSE = "choose";

    private static final int BG = 0xFF0B1218;
    private static final int CARD = 0xFF131E26;
    private static final int LINE = 0xFF22323C;
    private static final int TXT = 0xFFEAF2F6;
    private static final int SUB = 0xFF9FB3BD;
    private static final int ACCENT = 0xFF2EC4A6;
    private static final int WARN = 0xFFFF7A5E;

    private static final long[] PRESETS = {
            StringLife.DAY * 30L, StringLife.DAY * 7L, StringLife.DAY, StringLife.HOUR,
            StringLife.MINUTE * 10L, StringLife.SECOND * 30L
    };
    private static final String[] PRESET_NAMES = {"30일", "7일", "1일", "1시간", "10분", "30초"};

    private RacketScene scene;
    private StringLife life;
    private RacketPreview preview;

    private TextView statusLine;
    private ProgressBar bar;
    private TextView lifeLabel;
    private TextView logView;
    private EditText codeInput;
    private LinearLayout presetRow;
    private Button autoBtn;
    private Button hwBtn;

    private final Handler ticker = new Handler(Looper.getMainLooper());
    private final Runnable refresh = new Runnable() {
        @Override public void run() {
            try {
                refreshStatus();
            } catch (Throwable t) {
                WpLog.e("settings", "상태 갱신 실패", t);
            }
            ticker.postDelayed(this, 1000L);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WpLog.attach(getFilesDir());
        try {
            getWindow().setStatusBarColor(0xFF0B1218);
            getWindow().setNavigationBarColor(0xFF0B1218);
        } catch (Throwable ignored) { }

        life = Store.life(this, System.currentTimeMillis());
        scene = new RacketScene(Store.config(this));

        try {
            setContentView(buildUi());
        } catch (Throwable t) {
            WpLog.e("settings", "화면 구성 실패 — 최소 화면으로", t);
            setContentView(fallbackUi(t));
        }

        /* 셔틀릭스 앱에서 '홈 화면으로 설정'을 눌러 들어온 경우 바로 선택창을 엽니다 */
        try {
            Intent in = getIntent();
            if (in != null && in.getBooleanExtra(EXTRA_APPLY, false)) {
                applyLive(in.getBooleanExtra(EXTRA_CHOOSE, false));
            }
            /* 통합 앱 딥링크: shuttlix://wallpaper?c=<라켓 JSON>&tap=…&choose=1 */
            handleDeepLink(in);
        } catch (Throwable t) {
            WpLog.e("settings", "자동 적용 실패", t);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        try {
            if (intent != null) {
                setIntent(intent);
                if (intent.getBooleanExtra(EXTRA_APPLY, false)) {
                    applyLive(intent.getBooleanExtra(EXTRA_CHOOSE, false));
                }
                handleDeepLink(intent);
            }
        } catch (Throwable t) {
            WpLog.e("settings", "새 딥링크 처리 실패", t);
        }
    }

    /* shuttlix://wallpaper · shuttlix://settings · shuttlixwp://settings 로 들어온 라켓·터치 설정을 그대로 반영 */
    private void handleDeepLink(Intent in) {
        if (in == null) return;
        try {
            Uri data = in.getData();
            String json = in.getStringExtra("c");
            String tap = in.getStringExtra("tap");
            boolean choose = in.getBooleanExtra("choose", false);
            if (data != null) {
                if (json == null) json = data.getQueryParameter("c");
                if (tap == null) tap = data.getQueryParameter("tap");
                if ("1".equals(data.getQueryParameter("choose"))) choose = true;
            }
            boolean any = false;
            if (json != null && json.length() > 0) {
                WallpaperConfig c = WallpaperConfig.parse(json);
                Store.saveCfgJson(this, json);
                scene.setConfig(c);
                if (preview != null) { preview.setScene(scene); preview.setLife(life); }
                WpLog.step("settings", "딥링크 라켓 적용 — " + c.name + " (" + json.length() + "자)");
                any = true;
            }
            if (tap != null && tap.length() > 0) {
                Store.setTap(this, tap);
                recreateRow(presetRow);
                any = true;
            }
            if (choose) applyLive(true);
            if (any) refreshStatus();
        } catch (Throwable t) {
            WpLog.e("settings", "딥링크 처리 실패", t);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        try {
            life = Store.life(this, System.currentTimeMillis());
            scene.setConfig(Store.config(this));
            if (preview != null) preview.setLife(life);
            refreshStatus();
            refreshLog();
        } catch (Throwable t) {
            WpLog.e("settings", "이어 열기 실패", t);
        }
        ticker.removeCallbacks(refresh);
        ticker.post(refresh);
    }

    @Override
    protected void onPause() {
        ticker.removeCallbacks(refresh);
        super.onPause();
    }

    /* ============================================================
     * 화면 만들기
     * ============================================================ */

    private View buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        scroll.setFillViewport(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(18), dp(22), dp(18), dp(34));
        scroll.addView(root, matchWrap());

        /* 제목 */
        root.addView(text("셔틀릭스 라켓 배경화면", 20, TXT, true));
        TextView sub = text("앱에서 꾸민 라켓이 그대로 떠 있고, 정한 시간이 지나면 거트가 실제로 끊어져요.",
                12.5f, SUB, false);
        sub.setPadding(0, dp(6), 0, dp(14));
        root.addView(sub);

        /* 미리보기 */
        preview = new RacketPreview(this, scene, life);
        LinearLayout.LayoutParams plp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(330));
        preview.setLayoutParams(plp);
        preview.setBackground(round(0xFF060A0D, 18, LINE));
        root.addView(preview);
        TextView tip = text("미리보기를 톡 치면 바탕화면과 똑같이 움직여요", 11.5f, SUB, false);
        tip.setPadding(0, dp(8), 0, dp(16));
        root.addView(tip);

        /* 상태 카드 */
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(round(CARD, 16, LINE));
        card.setPadding(dp(16), dp(14), dp(16), dp(16));
        root.addView(card, cardParams());

        statusLine = text("거트 상태", 14, TXT, true);
        card.addView(statusLine);

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(1000);
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(8));
        blp.topMargin = dp(10);
        bar.setLayoutParams(blp);
        card.addView(bar);

        lifeLabel = text("", 11.5f, SUB, false);
        lifeLabel.setPadding(0, dp(8), 0, 0);
        card.addView(lifeLabel);

        /* 적용 버튼 */
        LinearLayout applyRow = new LinearLayout(this);
        applyRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams arp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        arp.topMargin = dp(14);
        root.addView(applyRow, arp);

        Button apply = button("홈 화면에 적용", ACCENT, 0xFF04211B, true);
        apply.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { applyLive(true); }
        });
        applyRow.addView(apply, weightWrap(1f, 0));

        Button still = button("정지 사진", CARD, TXT, false);
        still.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                StillWallpaper.apply(SettingsActivity.this, scene, life);
                refreshLog();
            }
        });
        applyRow.addView(still, weightWrap(1f, 10));

        TextView applyHint = text("라이브가 안 되는 폰은 '정지 사진'을 눌러 주세요 (움직이지 않는 사진)",
                11f, SUB, false);
        applyHint.setPadding(0, dp(8), 0, dp(4));
        root.addView(applyHint);

        /* 거트 수명 */
        root.addView(sectionTitle("거트 수명 (줄이 끊어지기까지)"));
        presetRow = new LinearLayout(this);
        presetRow.setOrientation(LinearLayout.HORIZONTAL);
        root.addView(presetRow, cardParams());
        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams r2p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        r2p.topMargin = dp(10);
        root.addView(row2, r2p);

        Button breakNow = button("지금 끊어진 모습 보기", CARD, WARN, false);
        breakNow.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                long now = System.currentTimeMillis();
                life.setAt = now - life.lifeMs - 1000L;     /* 방금 끝난 상태로 */
                Store.saveLife(SettingsActivity.this, life);
                if (preview != null) preview.setLife(life);
                /* 누를 때마다 미리보기와 바탕화면 엔진 양쪽에서 끊김 임팩트가 즉시 터집니다.
                 *  (바탕화면 엔진은 setAt 변경을 감지해 triggerStringBreak() 호출) */
                if (scene != null) scene.triggerStringBreak();
                if (preview != null) preview.invalidate();
                refreshStatus();
                toast("끊어지는 순간 — 미리보기와 바탕화면에 그대로 떠요");
            }
        });
        row2.addView(breakNow, weightWrap(1f, 0));

        Button renew = button("새 거트로 교체", CARD, ACCENT, false);
        renew.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                life.renew(System.currentTimeMillis());
                Store.saveLife(SettingsActivity.this, life);
                if (preview != null) preview.setLife(life);
                if (scene != null) scene.cancelStringBreak();
                refreshStatus();
                toast("새 거트를 맸어요 — 오늘부터 다시 셉니다");
            }
        });
        row2.addView(renew, weightWrap(1f, 10));

        /* 터치 동작 */
        root.addView(sectionTitle("바탕화면을 톡 치면"));
        LinearLayout taps = new LinearLayout(this);
        taps.setOrientation(LinearLayout.HORIZONTAL);
        String cur = Store.tap(this);
        String[][] options = {
                {WallpaperConfig.TAP_SMASH, "⚡ 스매시"},
                {WallpaperConfig.TAP_SPIN, "🌀 돌리기"},
                {WallpaperConfig.TAP_BOTH, "🎲 번갈아"}
        };
        for (int i = 0; i < options.length; i++) {
            final String id = options[i][0];
            Button b = button(options[i][1], cur.equals(id) ? ACCENT : CARD,
                    cur.equals(id) ? 0xFF04211B : TXT, false);
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    Store.setTap(SettingsActivity.this, id);
                    toast("터치 동작을 바꿨어요");
                    recreateRow(presetRow);   /* 칩 표시만 새로 */
                }
            });
            taps.addView(b, weightWrap(1f, i == 0 ? 0 : 8));
        }
        root.addView(taps, cardParams());

        /* 가만히 있어도 움직이기 — vc216 기본 꺼짐 (화면을 톡 누를 때만 동작) */
        autoBtn = button(Store.auto(this) ? "가만히 있어도 움직이기 · 켜짐" : "가만히 있어도 움직이기 · 꺼짐",
                CARD, Store.auto(this) ? ACCENT : TXT, false);
        autoBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                boolean on = !Store.auto(SettingsActivity.this);
                Store.setAuto(SettingsActivity.this, on);
                autoBtn.setText(on ? "가만히 있어도 움직이기 · 켜짐" : "가만히 있어도 움직이기 · 꺼짐");
                autoBtn.setTextColor(on ? ACCENT : TXT);
            }
        });
        LinearLayout.LayoutParams abp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        abp.topMargin = dp(10);
        root.addView(autoBtn, abp);

        TextView autoHint = text("기본은 꺼짐 — 화면을 톡 누를 때만 스매시·돌리기가 나와요. 켜면 18초마다·화면을 켤 때도 저절로 움직여요.",
                11f, SUB, false);
        autoHint.setPadding(0, dp(8), 0, 0);
        root.addView(autoHint);

        /* 그리기 방식 — 자동(하드웨어 캔버스) / 호환(소프트웨어 캔버스) */
        hwBtn = button(Store.hwCanvas(this) ? "그리기 방식: 자동(부드러움)" : "그리기 방식: 호환(소프트웨어)",
                CARD, Store.hwCanvas(this) ? ACCENT : WARN, false);
        hwBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                boolean on = !Store.hwCanvas(SettingsActivity.this);
                Store.setHwCanvas(SettingsActivity.this, on);
                hwBtn.setText(on ? "그리기 방식: 자동(부드러움)" : "그리기 방식: 호환(소프트웨어)");
                hwBtn.setTextColor(on ? ACCENT : WARN);
                toast(on ? "자동(하드웨어) 그리기로 바꿨어요" : "호환(소프트웨어) 그리기로 바꿨어요 — 화면이 검게 나오면 이 모드를 쓰세요");
            }
        });
        LinearLayout.LayoutParams hbp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hbp.topMargin = dp(10);
        root.addView(hwBtn, hbp);

        TextView hwHint = text("기본은 자동(부드러움) — 기기가 안 되면 스스로 호환 모드로 바뀌어요. 화면이 검게 나오거나 이상하면 여기서 '호환'을 눌러 주세요.",
                11f, SUB, false);
        hwHint.setPadding(0, dp(8), 0, 0);
        root.addView(hwHint);

        /* 라켓 코드 */
        root.addView(sectionTitle("셔틀릭스 앱에서 꾸민 라켓 가져오기"));
        TextView codeHint = text("앱의 라켓 시트 → 「폰 바탕화면」에서 「라켓 코드 복사」를 누르고, 여기서 붙여넣으세요.",
                11.5f, SUB, false);
        root.addView(codeHint);

        codeInput = new EditText(this);
        codeInput.setHint("라켓 코드를 붙여넣기");
        codeInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        codeInput.setTextColor(TXT);
        codeInput.setHintTextColor(0xFF5E7480);
        codeInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        codeInput.setMinLines(2);
        codeInput.setMaxLines(4);
        codeInput.setBackground(round(0xFF0F181E, 12, LINE));
        codeInput.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        clp.topMargin = dp(10);
        root.addView(codeInput, clp);

        LinearLayout codeRow = new LinearLayout(this);
        codeRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams crp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        crp.topMargin = dp(10);
        root.addView(codeRow, crp);

        Button paste = button("붙여넣기", CARD, TXT, false);
        paste.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                String s = clipText();
                if (s == null || s.length() == 0) {
                    toast("복사된 코드가 없어요 — 앱에서 「라켓 코드 복사」를 먼저 눌러 주세요");
                    return;
                }
                codeInput.setText(s);
                toast("붙여넣었어요 — 「적용」을 눌러 주세요");
            }
        });
        codeRow.addView(paste, weightWrap(1f, 0));

        Button useCode = button("적용", ACCENT, 0xFF04211B, true);
        useCode.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                String s = codeInput.getText() == null ? "" : codeInput.getText().toString().trim();
                if (s.length() < 4) {
                    toast("코드가 비어 있어요");
                    return;
                }
                WallpaperConfig c = WallpaperConfig.parse(s);
                Store.saveCfgJson(SettingsActivity.this, s);
                scene.setConfig(c);
                if (preview != null) { preview.setScene(scene); preview.setLife(life); }
                WpLog.step("settings", "붙여넣은 라켓 적용 — " + c.name + " (" + s.length() + "자)");
                toast("라켓을 바꿨어요 — 바탕화면에도 몇 초 안에 그대로 떠요");
            }
        });
        codeRow.addView(useCode, weightWrap(1f, 10));

        /* 기록 */
        root.addView(sectionTitle("기록 (화면이 검게 나오면 이걸 보내 주세요)"));
        logView = new TextView(this);
        logView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f);
        logView.setTextColor(0xFF9FB3BD);
        logView.setTypeface(Typeface.MONOSPACE);
        logView.setBackground(round(0xFF0F181E, 12, LINE));
        logView.setPadding(dp(12), dp(10), dp(12), dp(10));
        root.addView(logView);

        LinearLayout logRow = new LinearLayout(this);
        logRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams lrp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lrp.topMargin = dp(10);
        root.addView(logRow, lrp);

        Button copyLog = button("기록 복사", CARD, TXT, false);
        copyLog.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                copyText("셔틀릭스 배경화면 기록 " + ShuttlixWallpaperService.BUILD + "\n" + WpLog.read());
                toast("기록을 복사했어요 — 채팅에 붙여넣어 주세요");
            }
        });
        logRow.addView(copyLog, weightWrap(1f, 0));

        Button clearLog = button("기록 지우기", CARD, SUB, false);
        clearLog.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                WpLog.clear();
                refreshLog();
            }
        });
        logRow.addView(clearLog, weightWrap(1f, 10));

        TextView foot = text("만든 사람 셔틀릭스 · 라이브 배경화면 " + ShuttlixWallpaperService.BUILD,
                10.5f, 0xFF5E7480, false);
        foot.setPadding(0, dp(18), 0, 0);
        root.addView(foot);

        rebuildPresets();
        refreshStatus();
        refreshLog();
        return scroll;
    }

    /* 화면 구성이 실패해도 열리게 하는 최소 화면 */
    private View fallbackUi(Throwable t) {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.setPadding(dp(20), dp(30), dp(20), dp(20));
        root.addView(text("셔틀릭스 배경화면 설정", 18, TXT, true));
        root.addView(text("화면을 만드는 중 문제가 있었어요. 아래 기록을 복사해 보내 주세요.",
                12, WARN, false));
        TextView log = new TextView(this);
        log.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f);
        log.setTextColor(SUB);
        log.setTypeface(Typeface.MONOSPACE);
        log.setText(WpLog.read() + (t == null ? "" : "\n" + t.getClass().getSimpleName()));
        root.addView(log);
        Button apply = button("홈 화면에 적용", ACCENT, 0xFF04211B, true);
        apply.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { applyLive(true); }
        });
        root.addView(apply, cardParams());
        return root;
    }

    /* ---------- 작은 도구들 ---------- */

    private void rebuildPresets() {
        if (presetRow == null) return;
        presetRow.removeAllViews();
        for (int i = 0; i < PRESETS.length; i++) {
            final long ms = PRESETS[i];
            boolean on = life != null && Math.abs(life.lifeMs - ms) < 1000L;
            Button b = button(PRESET_NAMES[i], on ? ACCENT : CARD, on ? 0xFF04211B : TXT, false);
            b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    long now = System.currentTimeMillis();
                    life.setLifeFromNow(now, ms);
                    Store.saveLife(SettingsActivity.this, life);
                    if (preview != null) preview.setLife(life);
                    rebuildPresets();
                    refreshStatus();
                    toast("거트 수명을 " + StringLife.human(ms) + "로 정했어요 — 그 시간이 지나면 줄이 끊어져요");
                }
            });
            presetRow.addView(b, weightWrap(1f, i == 0 ? 0 : 5));
        }
    }

    private void recreateRow(LinearLayout unused) {
        try {
            setContentView(buildUi());
        } catch (Throwable t) {
            WpLog.e("settings", "다시 그리기 실패", t);
        }
    }

    private void refreshStatus() {
        long now = System.currentTimeMillis();
        if (life == null) life = Store.life(this, now);
        boolean broken = life.broken(now);
        int pct = (int) Math.min(1000, life.progress(now) * 1000f);
        if (statusLine != null) {
            statusLine.setText(broken ? "거트 끊김 · 교체가 필요해요" : "거트 " + life.label(now));
            statusLine.setTextColor(broken ? WARN : TXT);
        }
        if (bar != null) {
            bar.setProgress(pct);
            /* 진행 막대 색 — 끊어지면 붉게 */
            try {
                bar.setProgressTintList(android.content.res.ColorStateList.valueOf(broken ? WARN : ACCENT));
            } catch (Throwable ignored) { }
        }
        if (lifeLabel != null) {
            String left = broken ? "수명이 다 됐어요 — 「새 거트로 교체」를 눌러 주세요"
                    : "남은 " + StringLife.human(life.remainingMs(now)) + " · 수명 " + life.lifeLabel();
            lifeLabel.setText(left);
            lifeLabel.setTextColor(broken ? WARN : SUB);
        }
        if (preview != null) preview.invalidate();
    }

    private void refreshLog() {
        if (logView == null) return;
        try {
            String all = WpLog.read();
            String[] lines = all.split("\n");
            int from = Math.max(0, lines.length - 9);
            StringBuilder b = new StringBuilder();
            for (int i = from; i < lines.length; i++) b.append(lines[i]).append('\n');
            logView.setText(b.length() == 0 ? "(기록 없음)" : b.toString().trim());
        } catch (Throwable t) {
            logView.setText("(기록을 읽지 못했어요)");
        }
    }

    private void applyLive(boolean choose) {
        try {
            Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
            i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    new ComponentName(this, ShuttlixWallpaperService.class));
            startActivity(i);
            WpLog.step("settings", "라이브 배경화면 선택창 열기");
            return;
        } catch (Throwable t) {
            WpLog.e("settings", "CHANGE_LIVE_WALLPAPER 실패", t);
        }
        try {
            startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));
            WpLog.step("settings", "라이브 배경화면 목록 열기");
            return;
        } catch (Throwable t) {
            WpLog.e("settings", "LIVE_WALLPAPER_CHOOSER 실패", t);
        }
        toast("배경화면 선택창을 열지 못했어요 — 폰 설정 → 배경화면 → 라이브 배경화면에서 「셔틀릭스 라켓」을 골라 주세요");
    }

    /* ---------- 뷰 만들기 도구 ---------- */

    private int dp(float v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }

    private TextView text(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, size);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        return t;
    }

    private TextView sectionTitle(String s) {
        TextView t = text(s, 13.5f, TXT, true);
        t.setPadding(0, dp(22), 0, dp(10));
        return t;
    }

    private Button button(String label, int bg, int fg, boolean bold) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
        b.setTextColor(fg);
        if (bold) b.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        b.setBackground(round(bg, 12, bg == CARD ? LINE : bg));
        b.setPadding(dp(10), dp(10), dp(10), dp(10));
        b.setMinHeight(0);
        b.setMinimumHeight(dp(40));
        b.setStateListAnimator(null);
        return b;
    }

    private GradientDrawable round(int fill, int radiusDp, int stroke) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fill);
        d.setCornerRadius(dp(radiusDp));
        if (stroke != fill) d.setStroke(dp(1), stroke);
        return d;
    }

    private LinearLayout.LayoutParams matchWrap() {
        return new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }

    private LinearLayout.LayoutParams cardParams() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(4);
        return p;
    }

    private LinearLayout.LayoutParams weightWrap(float weight, int marginLeftDp) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, weight);
        p.leftMargin = dp(marginLeftDp);
        return p;
    }

    private void toast(String s) {
        Toast.makeText(this, s, Toast.LENGTH_SHORT).show();
    }

    private void copyText(String s) {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("셔틀릭스 배경화면", s));
        } catch (Throwable t) {
            WpLog.e("settings", "복사 실패", t);
        }
    }

    private String clipText() {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip() || cm.getPrimaryClip() == null) return null;
            ClipData.Item it = cm.getPrimaryClip().getItemAt(0);
            if (it == null) return null;
            CharSequence cs = it.coerceToText(this);
            return cs == null ? null : cs.toString();
        } catch (Throwable t) {
            WpLog.e("settings", "붙여넣기 실패", t);
            return null;
        }
    }
}
