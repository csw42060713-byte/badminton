/*
 * WallpaperSettingsActivity — 앱 안에서 바로 여는 폰 바탕화면 설정 (bm-v1.121.0)
 *
 *  왜 있나: 웹앱(브라우저·TWA)에서 shuttlix:// 딥링크가 막히는 기기가 있습니다.
 *  그때 사용자는 "내 라켓으로 되지도 않고 홈으로 바뀌지도 않는다"고 느낍니다.
 *  앱 아이콘을 길게 눌러 '바탕화면 설정'을 열면 브라우저를 거치지 않고 여기서 다 됩니다.
 *
 *  bm-v1.121.0 — 승우 님 실기기 제보(내 라켓으로 안 됨 · 홈으로 안 바뀜) 반영
 *   ① 색을 '보기만' 하던 것을 '고르기'로: 바디 · 프레임 · 거트 · 그립 · 스텐실 · 효과를
 *      웹앱과 같은 16진수 색 칩으로 직접 고르고 바로 저장합니다(WallpaperStore.saveConfig).
 *   ② 위쪽에 지금 라켓을 직접 그려 보여 줍니다 — 고른 색이 어떻게 보이는지 즉시 확인.
 *   ③ '홈 화면 · 잠금 화면 적용하기'는 startActivityForResult 로 엽니다.
 *      (FLAG_ACTIVITY_NEW_TASK + 곧바로 finish 하면 삼성 One UI 에서 창이 씹힙니다)
 *   ④ '셔틀릭스 앱 열기' 버튼 — 설정을 마치고 바로 앱으로 돌아갑니다.
 *
 *  · 화면은 자바로만 그립니다(레이아웃 xml 없이) — 빌드가 단순해지고 깨질 곳이 없습니다.
 *  · 저장은 commit() 동기 저장이라, 이 화면에서 고른 색이 배경화면에 1초 안에 반영됩니다.
 *
 *  bm-v1.125.0 — 승우 님 실기기 제보 "설정창이 안 들어가져" 반영
 *   ① 아이콘 길게 → '바탕화면 설정' 단축어가 열리도록 shortcuts.xml/매니페스트 정리(MAIN·명시적 컴포넌트,
 *      shuttlix://settings 필터, singleTop + onNewIntent 새로 고침).
 *   ② 폰 설정의 라이브 배경화면 미리보기 '설정' 버튼이 이 화면을 열도록 shuttlix_wallpaper.xml 에
 *      android:settingsActivity 등록.
 *   ③ 창이 뜨자마자 닫히지 않도록 방어: 깨진 저장값 → 기본값, 화면 생성 예외 → 되살림 화면,
 *      null 참조 가드, 미리보기 계산의 무한대·NaN 가드, 엣지투엣지 인셋 여백.
 *   ④ OS 선택창을 못 열면 조용히 끝나지 않고 '폰 설정에서 고르는 길'을 토스트로 안내합니다.
 */
package io.github.csw42060713_byte.badminton;

import android.app.Activity;
import android.app.WallpaperInfo;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class WallpaperSettingsActivity extends Activity {

    private static final int BG = 0xFF0B1114;
    private static final int CARD = 0xFF141B20;
    private static final int LINE = 0xFF243038;
    private static final int TEXT = 0xFFEAF2F6;
    private static final int MUTED = 0xFF93A3AD;
    private static final int ACCENT = 0xFFC6F24E;
    private static final int ON_ACCENT = 0xFF08130A;

    /* OS 배경화면 선택창 요청 코드 — 결과를 기다렸다가 돌아옵니다 */
    private static final int REQ_CHOOSER = 101;

    private WallpaperConfig cfg;
    private RacketPreview preview;
    private TextView racketName;
    private TextView statusLine;
    private TextView savedLine;
    private TextView specLine;
    private TextView autoChip;
    private LinearLayout tapRow;
    private final List<Chip> chips = new ArrayList<Chip>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        /* bm-v1.125.0 — '설정창이 안 들어가져' 제보 대비 안전장치:
         *  · 저장값이 깨져 있어도 기본 라켓으로 되살립니다.
         *  · 화면을 그리다 예외가 나도 창이 그냥 닫히지 않고 '되살림 화면'을 보여 줍니다. */
        try {
            getWindow().setBackgroundDrawableResource(android.R.color.background_dark);
        } catch (RuntimeException ignored) { /* 테마에 따라 없을 수 있습니다 */ }
        cfg = loadConfig();
        try {
            setContentView(buildUi());
        } catch (RuntimeException e) {
            try {
                setContentView(fallbackUi());
            } catch (RuntimeException ignored) {
                finish();
            }
        }
    }

    /* 저장값이 깨져 있어도 앱이 하얗게 멈추지 않게 */
    private WallpaperConfig loadConfig() {
        try {
            WallpaperConfig c = WallpaperStore.config(this);
            if (c != null) return c;
        } catch (RuntimeException ignored) { /* 깨진 저장값 → 기본값 */ }
        WallpaperConfig d = WallpaperConfig.defaults();
        return d == null ? new WallpaperConfig() : d;
    }

    private View buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        scroll.setFillViewport(true);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(18);
        box.setPadding(pad, dp(24), pad, dp(34));
        scroll.addView(box, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        box.addView(text("폰 바탕화면", 22, TEXT, true));
        statusLine = text("", 12.5f, MUTED, false);
        box.addView(statusLine, lp(-1, -2, 6));

        /* ---- 지금 라켓 미리보기 카드 ---- */
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(round(CARD, 18, LINE));
        card.setPadding(dp(14), dp(12), dp(14), dp(14));
        box.addView(card, lp(-1, -2, 16));

        preview = new RacketPreview(this);
        preview.setConfig(cfg);
        card.addView(preview, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(232)));

        racketName = text(cfg.name, 15.5f, TEXT, true);
        racketName.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(racketName, lp(-1, -2, 10));

        /* bm-v1.128.0 — 미리보기에서도 터치하면 바탕화면과 똑같이 스매시·돌리기가 나갑니다 */
        specLine = text("터치해 보세요 · " + tapLabel(cfg.tapAction) + "가 그대로 나가요",
                12, MUTED, false);
        specLine.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(specLine, lp(-1, -2, 3));

        savedLine = text(savedText(), 11, MUTED, false);
        savedLine.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(savedLine, lp(-1, -2, 6));

        /* 손가락으로도 되지만, 눌러서 바로 확인하는 버튼도 둡니다(스크롤에 씹히지 않게) */
        LinearLayout playRow = new LinearLayout(this);
        playRow.setOrientation(LinearLayout.HORIZONTAL);
        card.addView(playRow, lp(-1, -2, 8));
        playRow.addView(playChip("⚡ 스매시 보기", WallpaperMotion.ACT_SMASH), weight(1f, 0));
        playRow.addView(playChip("🌀 돌리기 보기", WallpaperMotion.ACT_SPIN), weight(1f, 8));

        /* ---- 터치 동작 ---- */
        box.addView(sectionTitle("바탕화면을 터치하면", "움직임만 바꿔요"), lp(-1, -2, 22));
        tapRow = new LinearLayout(this);
        tapRow.setOrientation(LinearLayout.HORIZONTAL);
        box.addView(tapRow, lp(-1, -2, 10));
        renderTapChips();

        /* bm-v1.128.0 — 런처가 터치를 넘기지 않는 기기에서도 동작을 볼 수 있게 */
        autoChip = text("", 12.5f, TEXT, false);
        autoChip.setGravity(Gravity.CENTER);
        autoChip.setPadding(dp(10), dp(11), dp(10), dp(11));
        autoChip.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (cfg == null) cfg = loadConfig();
                cfg.autoShow = !cfg.autoShow;
                WallpaperStore.saveConfig(WallpaperSettingsActivity.this, cfg);
                renderAutoChip();
                Toast.makeText(WallpaperSettingsActivity.this,
                        cfg.autoShow ? "가만히 있어도 18초마다 한 번씩 움직여요"
                                : "터치할 때만 움직여요", Toast.LENGTH_SHORT).show();
            }
        });
        box.addView(autoChip, lp(-1, -2, 8));
        renderAutoChip();

        /* ---- 색 고르기 (브라우저 딥링크가 막혀도 여기서 끝) ---- */
        box.addView(sectionTitle("내 라켓 색", "웹앱 커스텀 라켓과 같은 색이에요"), lp(-1, -2, 24));
        addSlotRow(box, "body", "라켓 바디");
        addSlotRow(box, "frame", "프레임");
        addSlotRow(box, "string", "거트(스트링)");
        addSlotRow(box, "grip", "그립");
        addSlotRow(box, "stencil", "스텐실");
        addSlotRow(box, "charm", "라켓 참");
        addSlotRow(box, "effect", "터치 효과");
        refreshChips();

        /* ---- 적용 버튼 ---- */
        Button pick = new Button(this);
        pick.setText("홈 화면 · 잠금 화면 적용하기");
        pick.setAllCaps(false);
        pick.setTextSize(15.5f);
        pick.setTextColor(ON_ACCENT);
        pick.setBackground(round(ACCENT, 15, 0));
        pick.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openChooser();
            }
        });
        box.addView(pick, lp(-1, dp(52), 24));

        BoxButton open = new BoxButton("셔틀릭스 앱 열기");
        open.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openApp();
            }
        });
        box.addView(open.view, lp(-1, dp(50), 10));

        box.addView(text("폰이 직접 띄우는 창에서 '홈 화면' 또는 '홈 화면 및 잠금 화면'을 고르면 돼요. "
                + "이미 셔틀릭스 바탕화면이 떠 있다면 여기서 색만 바꿔도 1초 안에 그대로 바뀝니다. "
                + "홈 화면에 있는 셔틀릭스 아이콘을 길게 누르면 이 화면이 바로 열려요.",
                12, MUTED, false), lp(-1, -2, 12));

        applyInsets(scroll, box);
        return scroll;
    }

    /* 화면을 그리다 문제가 생겨도 사용자를 막다른 길에 두지 않는 최소 화면 */
    private View fallbackUi() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackgroundColor(BG);
        int pad = dp(20);
        box.setPadding(pad, dp(52), pad, dp(40));
        box.addView(text("바탕화면 설정", 21, TEXT, true));
        box.addView(text("화면을 준비하다 문제가 생겼어요. 아래 버튼으로는 그대로 적용할 수 있어요.",
                13, MUTED, false), lp(-1, -2, 8));

        Button pick = new Button(this);
        pick.setText("홈 화면 · 잠금 화면 적용하기");
        pick.setAllCaps(false);
        pick.setTextSize(15.5f);
        pick.setTextColor(ON_ACCENT);
        pick.setBackground(round(ACCENT, 15, 0));
        pick.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openChooser();
            }
        });
        box.addView(pick, lp(-1, dp(52), 24));

        BoxButton open = new BoxButton("셔틀릭스 앱 열기");
        open.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openApp();
            }
        });
        box.addView(open.view, lp(-1, dp(50), 10));
        return box;
    }

    /* Android 15+ 엣지투엣지 — 상태바·내비게이션 바 아래로 제목과 버튼이 가리지 않게 */
    private void applyInsets(final View root, final LinearLayout box) {
        try {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    try {
                        int pad = dp(18);
                        box.setPadding(pad, dp(24) + insets.getSystemWindowInsetTop(),
                                pad, dp(34) + insets.getSystemWindowInsetBottom());
                    } catch (RuntimeException ignored) { /* 인셋을 못 읽으면 기본 여백 */ }
                    return insets;
                }
            });
            root.requestApplyInsets();
        } catch (RuntimeException ignored) { /* 구형 기기 — 기본 여백 그대로 */ }
    }

    /* 앱이 이미 떠 있을 때(아이콘 길게 → 바탕화면 설정, shuttlix://settings) 다시 불리면
     *  새 인스턴스를 쌓지 않고 이 화면을 맨 위로 올린 뒤 값만 새로 읽습니다. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        refreshFromStore();
    }

    private void refreshFromStore() {
        cfg = loadConfig();
        if (preview != null) preview.setConfig(cfg);
        if (racketName != null) racketName.setText(cfg.name);
        if (savedLine != null) savedLine.setText(savedText());
        if (statusLine != null) statusLine.setText(statusText());
        if (specLine != null) specLine.setText("터치해 보세요 · " + tapLabel(cfg.tapAction) + "가 그대로 나가요");
        if (tapRow != null) renderTapChips();
        renderAutoChip();
        refreshChips();
    }

    @Override
    protected void onResume() {
        super.onResume();
        /* 다른 곳(웹앱 딥링크·앱 안 설정)에서 색이 바뀌었을 수 있으니 다시 읽습니다 */
        try {
            refreshFromStore();
        } catch (RuntimeException ignored) { /* 화면이 일부만 만들어졌어도 창은 유지 */ }
    }

    /* ============================================================
     * 색 고르기
     * ============================================================ */

    private static class Chip {
        String slot;
        String id;
        View dot;
        TextView label;
    }

    private void addSlotRow(LinearLayout parent, final String slot, String title) {
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.BOTTOM);
        head.addView(text(title, 13.5f, TEXT, true));
        TextView now = text(WallpaperConfig.nameOf(slot, slotOf(slot)), 11.5f, MUTED, false);
        now.setPadding(dp(8), 0, 0, dp(1));
        head.addView(now);
        parent.addView(head, lp(-1, -2, 14));

        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setClipToPadding(false);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setPadding(0, dp(8), dp(6), 0);
        hs.addView(row, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        parent.addView(hs, lp(-1, -2, 0));

        String[][] list = WallpaperConfig.presetsOf(slot);
        for (int i = 0; i < list.length; i++) {
            final String id = list[i][0];
            String name = list[i][1];
            int col = WallpaperConfig.paletteOf(slot, id);

            LinearLayout cell = new LinearLayout(this);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setGravity(Gravity.CENTER_HORIZONTAL);
            cell.setPadding(dp(3), dp(4), dp(3), dp(4));

            View dot = new View(this);
            dot.setBackground(dotDrawable(col, false));
            cell.addView(dot, new LinearLayout.LayoutParams(dp(32), dp(32)));

            TextView label = text(name, 10, MUTED, false);
            label.setGravity(Gravity.CENTER_HORIZONTAL);
            label.setMaxLines(2);
            label.setLineSpacing(0f, 0.95f);
            LinearLayout.LayoutParams llp = new LinearLayout.LayoutParams(dp(62), -2);
            llp.topMargin = dp(4);
            cell.addView(label, llp);

            Chip chip = new Chip();
            chip.slot = slot;
            chip.id = id;
            chip.dot = dot;
            chip.label = label;
            chips.add(chip);

            cell.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    applySlot(slot, id);
                }
            });
            row.addView(cell, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        }

        /* 줄 맨 앞 제목 옆의 '지금 값' 은 칩을 고를 때 갱신합니다 */
        cellTitleRefs.add(new TitleRef(slot, now));
    }

    private static class TitleRef {
        String slot;
        TextView view;

        TitleRef(String slot, TextView view) {
            this.slot = slot;
            this.view = view;
        }
    }

    private final List<TitleRef> cellTitleRefs = new ArrayList<TitleRef>();

    private String slotOf(String slot) {
        if ("body".equals(slot)) return cfg.body;
        if ("frame".equals(slot)) return cfg.frame;
        if ("string".equals(slot)) return cfg.string;
        if ("grip".equals(slot)) return cfg.grip;
        if ("stencil".equals(slot)) return cfg.stencil;
        if ("charm".equals(slot)) return cfg.charm;
        if ("effect".equals(slot)) return cfg.effect;
        return "";
    }

    private void applySlot(String slot, String id) {
        if (cfg == null) cfg = loadConfig();
        if ("body".equals(slot)) {
            cfg.body = id;
            cfg.applyBody();                       /* 헤드 비율이 바디에 맞게 바뀝니다 */
            cfg.name = WallpaperConfig.nameOf("body", id);
        } else if ("frame".equals(slot)) {
            cfg.frame = id;
            cfg.frameColor = WallpaperConfig.paletteOf("frame", id);
        } else if ("string".equals(slot)) {
            cfg.string = id;
            cfg.stringColor = WallpaperConfig.paletteOf("string", id);
        } else if ("grip".equals(slot)) {
            cfg.grip = id;
            cfg.gripColor = WallpaperConfig.paletteOf("grip", id);
            cfg.gripColor2 = WallpaperConfig.secondColorOf("grip", id);
        } else if ("stencil".equals(slot)) {
            cfg.stencil = id;
            cfg.stencilColor = "none".equals(id) ? 0 : WallpaperConfig.paletteOf("stencil", id);
        } else if ("charm".equals(slot)) {
            cfg.charm = id;
            cfg.charmColor = "none".equals(id) ? 0 : WallpaperConfig.paletteOf("charm", id);
        } else if ("effect".equals(slot)) {
            cfg.effect = id;
            if (!"none".equals(id)) cfg.effectColor = WallpaperConfig.paletteOf("effect", id);
        }
        /* 동기 저장(commit) — 배경화면이 1초 안에 새 값을 읽어 다시 그립니다 */
        WallpaperStore.saveConfig(this, cfg);
        refreshUi(slot, id);
    }

    private void refreshUi(String slot, String id) {
        if (preview != null) preview.setConfig(cfg);
        if (racketName != null) racketName.setText(cfg.name);
        if (savedLine != null) savedLine.setText(savedText());
        if (statusLine != null) statusLine.setText(statusText());
        if (specLine != null) specLine.setText("터치해 보세요 · " + tapLabel(cfg.tapAction) + "가 그대로 나가요");
        renderAutoChip();
        refreshChips();
        Toast.makeText(this, WallpaperConfig.nameOf(slot, id) + " · 바탕화면에 바로 반영돼요",
                Toast.LENGTH_SHORT).show();
    }

    private void refreshChips() {
        if (cfg == null) return;
        for (int i = 0; i < chips.size(); i++) {
            Chip c = chips.get(i);
            if (c == null || c.dot == null || c.label == null) continue;
            boolean on = c.id != null && c.id.equals(slotOf(c.slot));
            c.dot.setBackground(dotDrawable(WallpaperConfig.paletteOf(c.slot, c.id), on));
            c.label.setTextColor(on ? TEXT : MUTED);
            c.label.setTypeface(null, on ? android.graphics.Typeface.BOLD : android.graphics.Typeface.NORMAL);
        }
        for (int i = 0; i < cellTitleRefs.size(); i++) {
            TitleRef t = cellTitleRefs.get(i);
            if (t == null || t.view == null) continue;
            t.view.setText(WallpaperConfig.nameOf(t.slot, slotOf(t.slot)));
        }
    }

    /* 색 동그라미 — 고른 것은 라임 테두리 + 살짝 크게 */
    private GradientDrawable dotDrawable(int color, boolean selected) {
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.OVAL);
        d.setColor(color == 0 ? 0xFF1B2228 : color);
        d.setStroke(dp(selected ? 2.2f : 1f), selected ? ACCENT : LINE);
        return d;
    }

    /* ============================================================
     * 터치 동작 칩 3개
     * ============================================================ */

    private void renderTapChips() {
        if (tapRow == null) return;
        if (cfg == null) cfg = loadConfig();
        tapRow.removeAllViews();
        String[][] items = {
                {WallpaperConfig.TAP_SMASH, "⚡ 스매시"},
                {WallpaperConfig.TAP_SPIN, "🌀 라켓 돌리기"},
                {WallpaperConfig.TAP_BOTH, "🎲 번갈아"}
        };
        for (int i = 0; i < items.length; i++) {
            final String id = items[i][0];
            boolean on = id.equals(cfg.tapAction);
            TextView chip = text(items[i][1], 13, on ? ON_ACCENT : TEXT, true);
            chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(6), dp(12), dp(6), dp(12));
            chip.setBackground(round(on ? ACCENT : CARD, 12, on ? 0 : LINE));
            chip.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    cfg.tapAction = id;
                    WallpaperStore.saveTap(WallpaperSettingsActivity.this, id);
                    renderTapChips();
                    if (specLine != null) specLine.setText("터치해 보세요 · " + tapLabel(id) + "가 그대로 나가요");
                    if (preview != null) preview.play(
                            WallpaperConfig.TAP_SPIN.equals(id) ? WallpaperMotion.ACT_SPIN
                                    : WallpaperMotion.ACT_SMASH,
                            preview.getWidth() * 0.5f, preview.getHeight() * 0.42f);
                    Toast.makeText(WallpaperSettingsActivity.this,
                            tapLabel(id) + "으로 바꿨어요", Toast.LENGTH_SHORT).show();
                }
            });
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                    0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            if (i > 0) p.leftMargin = dp(8);
            tapRow.addView(chip, p);
        }
    }

    /* 미리보기에서 바로 한 번 재생하는 칩 — 터치가 스크롤에 씹히는 기기에서도 확실합니다 */
    private TextView playChip(String label, final int kind) {
        TextView chip = text(label, 12.5f, TEXT, true);
        chip.setGravity(Gravity.CENTER);
        chip.setPadding(dp(8), dp(11), dp(8), dp(11));
        chip.setBackground(round(CARD, 12, LINE));
        chip.setClickable(true);
        chip.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (preview == null) return;
                float x = preview.getWidth() * 0.5f;
                float y = preview.getHeight() * 0.42f;
                preview.play(kind, x, y);
            }
        });
        return chip;
    }

    private LinearLayout.LayoutParams weight(float w, int leftMargin) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -2, w);
        if (leftMargin > 0) p.leftMargin = dp(leftMargin);
        return p;
    }

    private void renderAutoChip() {
        if (autoChip == null) return;
        if (cfg == null) cfg = loadConfig();
        boolean on = cfg.autoShow;
        autoChip.setText(on
                ? "가만히 있어도 움직이기 · 켜짐 (18초에 한 번)"
                : "가만히 있어도 움직이기 · 꺼짐 (터치할 때만)");
        autoChip.setTextColor(on ? TEXT : MUTED);
        autoChip.setBackground(round(on ? CARD : BG, 12, on ? ACCENT : LINE));
    }

    private static String tapLabel(String id) {
        if (WallpaperConfig.TAP_SPIN.equals(id)) return "라켓 돌리기";
        if (WallpaperConfig.TAP_BOTH.equals(id)) return "번갈아";
        return "스매시";
    }

    /* ============================================================
     * 상태 · OS 창 열기
     * ============================================================ */

    private boolean isRunning() {
        try {
            WallpaperManager wm = WallpaperManager.getInstance(this);
            WallpaperInfo info = wm.getWallpaperInfo();
            if (info == null) return false;
            ComponentName cn = new ComponentName(this, ShuttlixWallpaperService.class);
            return getPackageName().equals(info.getPackageName())
                    && cn.getClassName().equals(info.getServiceName());
        } catch (RuntimeException e) {
            return false;
        }
    }

    private String statusText() {
        return isRunning()
                ? "지금 셔틀릭스 바탕화면이 떠 있어요 · 색을 고르면 1초 안에 따라 바뀝니다"
                : "아래에서 색을 고른 뒤 '홈 화면 · 잠금 화면 적용하기'를 눌러 주세요";
    }

    private String savedText() {
        long ts = WallpaperStore.updatedAt(this);
        if (ts <= 0L) return "아직 저장된 색이 없어요 · 기본 라켓으로 보여요";
        return "마지막 저장 " + new SimpleDateFormat("M월 d일 HH:mm", Locale.KOREA).format(new Date(ts));
    }

    /* 홈 화면 / 홈 화면 및 잠금 화면 — 안드로이드 기본 창을 '확실히' 띄웁니다
     *  · startActivityForResult 로 열어야 삼성 One UI 에서 창이 씹히지 않습니다.
     *  bm-v1.125.0 — resolveActivity 로 먼저 거르지 않습니다. Android 11+ 에서 <queries> 가 없으면
     *   resolveActivity 는 null 이지만 인텐트는 실제로 열립니다. 그래서 직접 열어 보고,
     *   실패하면 CHANGE_LIVE_WALLPAPER → LIVE_WALLPAPER_CHOOSER → SET_WALLPAPER 순으로 물러납니다. */
    private boolean openChooser() {
        if (cfg == null) cfg = loadConfig();
        WallpaperStore.saveConfig(this, cfg);          /* 누르기 전 고른 색을 먼저 확정 */

        ComponentName service = new ComponentName(this, ShuttlixWallpaperService.class);
        Intent change = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        change.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, service);
        if (launchChooser(change)) return true;

        Intent chooser = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
        if (launchChooser(chooser)) {
            Toast.makeText(this, "목록에서 '셔틀릭스'를 골라 주세요", Toast.LENGTH_LONG).show();
            return true;
        }

        Intent legacy = new Intent(Intent.ACTION_SET_WALLPAPER);
        if (launchChooser(legacy)) {
            Toast.makeText(this, "'라이브 배경화면'에서 '셔틀릭스'를 골라 주세요", Toast.LENGTH_LONG).show();
            return true;
        }

        Toast.makeText(this, "폰 설정 > 배경화면 > 라이브 배경화면에서 '셔틀릭스'를 골라 주세요",
                Toast.LENGTH_LONG).show();
        return false;
    }

    /* 결과를 기다리는 방식 → 막히면 NEW_TASK 로 한 번 더 */
    private boolean launchChooser(Intent intent) {
        if (intent == null) return false;
        try {
            startActivityForResult(intent, REQ_CHOOSER);
            return true;
        } catch (RuntimeException ignored) { /* 아래 두 번째 길 */ }
        try {
            Intent again = new Intent(intent);
            again.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(again);
            return true;
        } catch (RuntimeException ignored) { /* 다음 길 */ }
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CHOOSER) {
            /* 창에서 홈/잠금을 골랐든 취소했든 화면 상태만 새로 고칩니다 (null 안전) */
            try {
                refreshFromStore();
            } catch (RuntimeException ignored) { /* 화면이 일부만 남아도 창은 유지 */ }
        }
    }

    private void openApp() {
        try {
            Intent i = new Intent(this, LauncherActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(i);
            finish();
        } catch (RuntimeException e) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW,
                        android.net.Uri.parse(getString(R.string.launchUrl)));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                finish();
            } catch (RuntimeException e2) {
                Toast.makeText(this, "앱을 여는 길을 찾지 못했어요", Toast.LENGTH_SHORT).show();
            }
        }
    }

    /* ============================================================
     * 작은 도구들
     * ============================================================ */

    private int dp(float v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }

    private TextView text(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        return t;
    }

    private LinearLayout.LayoutParams lp(int w, int h, int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h);
        p.topMargin = dp(top);
        return p;
    }

    private GradientDrawable round(int fill, float radius, int stroke) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fill);
        d.setCornerRadius(dp(radius));
        if (stroke != 0) d.setStroke(dp(1), stroke);
        return d;
    }

    private LinearLayout sectionTitle(String title, String note) {
        LinearLayout t = new LinearLayout(this);
        t.setOrientation(LinearLayout.VERTICAL);
        t.addView(text(title, 15, TEXT, true));
        t.addView(text(note, 11.5f, MUTED, false), lp(-1, -2, 2));
        return t;
    }

    /* 어두운 바탕의 테두리 버튼 — 기본 Button 은 밝은 회색 배경이라 직접 그립니다 */
    private class BoxButton {
        final TextView view;

        BoxButton(String label) {
            view = text(label, 14.5f, TEXT, true);
            view.setGravity(Gravity.CENTER);
            view.setBackground(round(CARD, 15, LINE));
            view.setClickable(true);
        }

        void setOnClickListener(View.OnClickListener l) {
            view.setOnClickListener(l);
        }
    }

    /* ============================================================
     * 지금 라켓 미리보기 — 바탕화면과 **같은 화가**(WallpaperArt)로 그립니다 (bm-v1.127.0)
     *  · 예전에는 이 미리보기가 따로 그려서 바탕화면과 모습이 달랐습니다(왕관·날개·오라·참 없음).
     *  · 이제 프레임 광택 · 스텐실 · 참 · 투톤/천공 그립 · 효과(왕관·날개·마법진)까지
     *    바탕화면과 100% 같은 코드로 그립니다. 천천히 움직여서 살아 있는 느낌도 같습니다.
     * ============================================================ */
    private static class RacketPreview extends View {

        private WallpaperConfig k = WallpaperConfig.defaults();
        private WallpaperArt art = new WallpaperArt(k);
        /* bm-v1.128.0 — 바탕화면과 **같은 동작 엔진**을 씁니다(스매시·자전·임팩트·셔틀콕) */
        private final WallpaperMotion motion = new WallpaperMotion();
        private final WallpaperMotion.Painter painter = new WallpaperMotion.Painter() {
            @Override
            public void paint(Canvas c) {
                art.drawScene(c, nowT);
            }
        };
        private final Paint bgp = new Paint(Paint.ANTI_ALIAS_FLAG);
        private long born = 0L;
        private long lastAt = 0L;
        private float nowT = 0f;
        private float density = 2f;

        private final int touchSlop;
        private float downX = 0f, downY = 0f;
        private boolean tapPossible = false;
        private int taps = 0;

        RacketPreview(android.content.Context ctx) {
            super(ctx);
            density = ctx.getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 2f;
            ViewConfiguration vc = ViewConfiguration.get(ctx);
            touchSlop = vc == null ? 12 : vc.getScaledTouchSlop();
            setClickable(true);
        }

        void setConfig(WallpaperConfig c) {
            /* 규격이 0 이하인 깨진 설정이 와도 나눗셈이 무한대가 되지 않게 기본 라켓으로 */
            k = (c == null || !(c.rx > 0f) || !(c.ry > 0f)) ? WallpaperConfig.defaults() : c;
            art.setConfig(k);
            invalidate();
        }

        /* 바탕화면과 같은 규칙 — 고른 동작(smash·spin·both)과 길게 누르기 */
        void play(int want, float x, float y) {
            int kind = want;
            if (kind != WallpaperMotion.ACT_SPIN) kind = WallpaperMotion.ACT_SMASH;
            motion.setViewport(getWidth(), getHeight(), density);
            motion.start(kind, k, x, y);
            invalidate();
        }

        /* 터치 — 스크롤에 씹히지 않게 잡아 두고, 짧게 눌렀을 때만 동작을 냅니다 */
        @Override
        public boolean onTouchEvent(MotionEvent e) {
            if (e == null) return false;
            int a = e.getActionMasked();
            float x = e.getX(), y = e.getY();
            if (a == MotionEvent.ACTION_DOWN) {
                downX = x;
                downY = y;
                tapPossible = true;
                /* 이 카드 위에서 시작한 손가락은 ScrollView 가 가로채지 못하게 */
                try {
                    if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(true);
                } catch (RuntimeException ignored) { }
                return true;
            }
            if (a == MotionEvent.ACTION_MOVE) {
                if (Math.abs(x - downX) > touchSlop || Math.abs(y - downY) > touchSlop) tapPossible = false;
                try {
                    if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(tapPossible);
                } catch (RuntimeException ignored) { }
                return true;
            }
            if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_POINTER_UP) {
                try {
                    if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(false);
                } catch (RuntimeException ignored) { }
                if (tapPossible) {
                    tapPossible = false;
                    taps++;
                    String pick = k.tapAction;
                    int kind;
                    if (WallpaperConfig.TAP_SPIN.equals(pick)) kind = WallpaperMotion.ACT_SPIN;
                    else if (WallpaperConfig.TAP_BOTH.equals(pick)) {
                        kind = (taps % 2 == 0) ? WallpaperMotion.ACT_SPIN : WallpaperMotion.ACT_SMASH;
                    } else kind = WallpaperMotion.ACT_SMASH;
                    motion.setViewport(getWidth(), getHeight(), density);
                    motion.start(kind, k, x, y);
                    invalidate();
                    try { performClick(); } catch (RuntimeException ignored) { }
                }
                return true;
            }
            if (a == MotionEvent.ACTION_CANCEL) {
                tapPossible = false;
                try {
                    if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(false);
                } catch (RuntimeException ignored) { }
                return true;
            }
            return true;
        }

        @Override
        protected void onDraw(Canvas c) {
            int W = getWidth(), H = getHeight();
            if (W <= 0 || H <= 0) return;
            long now = android.os.SystemClock.uptimeMillis();
            if (born == 0L) {
                born = now;
                lastAt = now;
            }
            float dt = (now - lastAt) / 1000f;
            if (dt <= 0f) dt = 0.016f;
            if (dt > 0.05f) dt = 0.05f;
            lastAt = now;
            nowT = (now - born) / 1000f;
            float t = nowT;

            /* 카드 배경 — 바탕화면과 같은 어두운 스튜디오 */
            bgp.reset();
            bgp.setAntiAlias(true);
            bgp.setShader(new RadialGradient(W * 0.5f, H * 0.42f, Math.max(W, H) * 0.72f,
                    new int[]{0xFF17232A, 0xFF0C1318, 0xFF070B0E},
                    new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
            c.drawRect(0f, 0f, W, H, bgp);
            bgp.setShader(null);

            /* bm-v1.159.0 — 바탕화면과 같은 세로 사자성어 배경(미리보기에도 그대로) */
            try { art.drawPoster(c, W, H, density); } catch (RuntimeException ignored) { }

            float top = WallpaperArt.topPad(k), bot = WallpaperArt.bottomPad(k);
            float padShift = (top - bot) / 2f;
            float span = k.totalLength() + top + bot;
            if (!(span > 0f)) return;
            float halfW = art.halfWidth();
            float s = Math.min((H - 24f) / span, (W * 0.94f) / Math.max(1f, halfW * 2f));
            if (!(s > 0f) || Float.isInfinite(s) || Float.isNaN(s)) return;

            float cx = W * 0.5f;
            float cy = H * 0.5f;

            /* 바탕화면과 같은 순서 — 동작 진행 → 헤드 좌표 → 잔상 → 자세 → 그림 → 효과 */
            motion.setViewport(W, H, density);
            motion.update(dt, k, padShift, cx, cy, s);

            c.save();
            try {
                c.translate(cx, cy);
                c.scale(s, s);
                c.translate(0f, -(k.shaftLen + k.gripLen) / 2f + padShift);
                motion.drawTrail(c, k, padShift, painter);
                motion.pushRacket(c, k, padShift);
                art.drawScene(c, t);
                motion.popRacket(c);
            } catch (RuntimeException ignored) {
                /* 미리보기 한 프레임이 실패해도 설정 화면은 그대로 써야 합니다 */
            } finally {
                c.restore();
            }
            motion.drawEffects(c, k);

            /* 동작 중에는 60fps, 가만히 있을 때는 15fps */
            if (isShown()) postInvalidateDelayed(motion.active() ? 16 : 66);
        }
    }

    private static int withAlpha(int color, int a) {
        return (color & 0x00FFFFFF) | ((a & 0xFF) << 24);
    }

    private static int lighten(int color, float t) {
        return mix(color, 0xFFFFFFFF, t);
    }

    private static int darken(int color, float t) {
        return mix(color, 0xFF000000, t);
    }

    private static int mix(int a, int b, float t) {
        if (t < 0f) t = 0f;
        if (t > 1f) t = 1f;
        int ar = (a >> 16) & 0xFF, ag = (a >> 8) & 0xFF, ab = a & 0xFF;
        int br = (b >> 16) & 0xFF, bg = (b >> 8) & 0xFF, bb = b & 0xFF;
        int r = (int) (ar + (br - ar) * t);
        int g = (int) (ag + (bg - ag) * t);
        int bl = (int) (ab + (bb - ab) * t);
        return (0xFF << 24) | (r << 16) | (g << 8) | bl;
    }
}
