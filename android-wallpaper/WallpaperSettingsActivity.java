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
import android.view.View;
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
                ViewGroup.LayoutParams.MATCH_PARENT, dp(196)));

        racketName = text(cfg.name, 15.5f, TEXT, true);
        racketName.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(racketName, lp(-1, -2, 10));

        TextView spec = text("터치하면 " + tapLabel(cfg.tapAction) + " · 색을 고르면 바로 저장돼요",
                12, MUTED, false);
        spec.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(spec, lp(-1, -2, 3));

        savedLine = text(savedText(), 11, MUTED, false);
        savedLine.setGravity(Gravity.CENTER_HORIZONTAL);
        card.addView(savedLine, lp(-1, -2, 6));

        /* ---- 터치 동작 ---- */
        box.addView(sectionTitle("바탕화면을 터치하면", "움직임만 바꿔요"), lp(-1, -2, 22));
        tapRow = new LinearLayout(this);
        tapRow.setOrientation(LinearLayout.HORIZONTAL);
        box.addView(tapRow, lp(-1, -2, 10));
        renderTapChips();

        /* ---- 색 고르기 (브라우저 딥링크가 막혀도 여기서 끝) ---- */
        box.addView(sectionTitle("내 라켓 색", "웹앱 커스텀 라켓과 같은 색이에요"), lp(-1, -2, 24));
        addSlotRow(box, "body", "라켓 바디");
        addSlotRow(box, "frame", "프레임");
        addSlotRow(box, "string", "거트(스트링)");
        addSlotRow(box, "grip", "그립");
        addSlotRow(box, "stencil", "스텐실");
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
        if (tapRow != null) renderTapChips();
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
     * 지금 라켓 미리보기 — 배경화면과 같은 비율(mm)로 직접 그립니다
     * ============================================================ */
    private static class RacketPreview extends View {

        private WallpaperConfig k = WallpaperConfig.defaults();
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path head = new Path();
        private final RectF tmp = new RectF();

        RacketPreview(android.content.Context ctx) {
            super(ctx);
        }

        void setConfig(WallpaperConfig c) {
            /* 규격이 0 이하인 깨진 설정이 와도 나눗셈이 무한대가 되지 않게 기본 라켓으로 */
            k = (c == null || !(c.rx > 0f) || !(c.ry > 0f)) ? WallpaperConfig.defaults() : c;
            invalidate();
        }

        @Override
        protected void onDraw(Canvas c) {
            int W = getWidth(), H = getHeight();
            if (W <= 0 || H <= 0) return;

            float total = k.totalLength();
            if (!(total > 0f)) total = 1f;
            float s = Math.min((H - 26f) / total, (W * 0.52f) / Math.max(1f, k.rx * 2f));
            /* 계산이 무한대·NaN 이면 그리지 않고 넘깁니다(창이 죽는 것보다 낫습니다) */
            if (!(s > 0f) || Float.isInfinite(s) || Float.isNaN(s)) return;
            float cx = W * 0.5f;
            float top = (H - total * s) * 0.5f;
            float rx = k.rx * s, ry = k.ry * s;
            float hoop = Math.max(2.2f, k.hoop * s);
            float shaftR = Math.max(1.6f, k.shaftR * s);
            float gripR = Math.max(3f, k.gripR * s);

            /* 뒤 glow — 배경화면의 스튜디오 조명 느낌 */
            p.setStyle(Paint.Style.FILL);
            p.setShader(new RadialGradient(cx, top + ry, ry * 2.1f,
                    new int[]{withAlpha(k.effectColor, 42), 0x00000000},
                    new float[]{0f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(cx, top + ry, ry * 2.1f, p);
            p.setShader(null);

            head.reset();
            head.addOval(new RectF(cx - rx, top, cx + rx, top + ry * 2f), Path.Direction.CW);

            /* 거트 — 헤드 안쪽에만 */
            c.save();
            c.clipPath(head);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(0.9f);
            p.setColor(withAlpha(k.stringColor, 190));
            int nx = 13, ny = 16;
            for (int i = 1; i < nx; i++) {
                float x = cx - rx + (rx * 2f) * i / nx;
                c.drawLine(x, top - 4f, x, top + ry * 2f + 4f, p);
            }
            for (int i = 1; i < ny; i++) {
                float y = top + (ry * 2f) * i / ny;
                c.drawLine(cx - rx - 4f, y, cx + rx + 4f, y, p);
            }
            c.restore();

            /* 샤프트 · 콘 */
            p.setStyle(Paint.Style.FILL);
            p.setShader(new LinearGradient(cx - shaftR * 2f, 0f, cx + shaftR * 2f, 0f,
                    new int[]{darken(k.frameColor, 0.35f), lighten(k.frameColor, 0.45f),
                            darken(k.frameColor, 0.42f)},
                    new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
            float throat = top + ry * 2f - hoop * 0.4f;
            float shaftEnd = throat + k.shaftLen * s;
            Path shaft = new Path();
            shaft.moveTo(cx - shaftR, throat);
            shaft.lineTo(cx + shaftR, throat);
            shaft.lineTo(cx + shaftR * 1.15f, shaftEnd - gripR * 0.7f);
            shaft.lineTo(cx - shaftR * 1.15f, shaftEnd - gripR * 0.7f);
            shaft.close();
            c.drawPath(shaft, p);
            p.setShader(null);

            /* 그립 */
            float gripTop = shaftEnd - gripR * 0.55f;
            float gripLen = k.gripLen * s;
            p.setShader(new LinearGradient(cx - gripR, 0f, cx + gripR, 0f,
                    new int[]{lighten(k.gripColor, 0.28f), k.gripColor, darken(k.gripColor, 0.42f)},
                    new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
            tmp.set(cx - gripR, gripTop, cx + gripR, gripTop + gripLen);
            c.drawRoundRect(tmp, gripR * 0.55f, gripR * 0.55f, p);
            p.setShader(null);

            /* 그립 감김 — 투톤이면 둘째 색으로 사선 줄 */
            boolean two = k.gripColor2 != 0;
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.1f);
            p.setColor(withAlpha(two ? k.gripColor2 : darken(k.gripColor, 0.45f), two ? 210 : 120));
            int bands = 16;
            for (int i = 1; i < bands; i++) {
                float y = gripTop + gripLen * i / bands;
                c.drawLine(cx - gripR, y, cx + gripR, y, p);
            }

            /* 그립 끝 캡 */
            p.setStyle(Paint.Style.FILL);
            p.setColor(darken(k.gripColor, 0.55f));
            tmp.set(cx - gripR, gripTop + gripLen - gripR * 0.7f, cx + gripR, gripTop + gripLen);
            c.drawRoundRect(tmp, gripR * 0.5f, gripR * 0.5f, p);

            /* 프레임 — 헤드를 따라 도는 금속 그라데이션 */
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(hoop);
            p.setShader(new LinearGradient(cx - rx, top, cx + rx * 0.85f, top + ry * 2f,
                    new int[]{lighten(k.frameColor, 0.55f), k.frameColor, darken(k.frameColor, 0.45f)},
                    new float[]{0f, 0.4f, 1f}, Shader.TileMode.CLAMP));
            c.drawPath(head, p);
            p.setShader(null);

            /* 안쪽 얇은 선 — 실제 라켓의 그로멧 라인 */
            p.setStrokeWidth(1f);
            p.setColor(withAlpha(darken(k.frameColor, 0.6f), 160));
            head.reset();
            head.addOval(new RectF(cx - rx + hoop * 0.62f, top + hoop * 0.62f,
                    cx + rx - hoop * 0.62f, top + ry * 2f - hoop * 0.62f), Path.Direction.CW);
            c.drawPath(head, p);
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
