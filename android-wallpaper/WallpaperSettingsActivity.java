/*
 * WallpaperSettingsActivity — 앱 안에서 바로 여는 폰 바탕화면 설정 (bm-v1.117.0)
 *
 *  왜 있나: 웹앱 화면(브라우저)에서 딥링크가 막히는 런처·브라우저가 있어도,
 *  앱 아이콘을 길게 눌러 '바탕화면 설정'을 열면 잠금/홈 화면 다시 고르기와
 *  터치 동작(스매시 · 라켓 돌리기 · 번갈아)을 언제나 바꿀 수 있습니다.
 *
 *  · 화면은 자바로만 그립니다(레이아웃 xml 없이) — 빌드가 단순해지고 깨질 곳이 없습니다.
 *  · 지금 저장된 색(프레임 · 거트 · 그립)을 동그라미로 보여 줘서 '색이 들어왔는지' 바로 알 수 있습니다.
 *  · 웹앱이 마지막으로 보낸 라켓 설정을 그대로 쓰고, 터치 동작만 여기서 바꿉니다.
 */
package io.github.csw42060713_byte.badminton;

import android.app.Activity;
import android.app.WallpaperInfo;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public class WallpaperSettingsActivity extends Activity {

    private static final int BG = 0xFF0B1114;
    private static final int CARD = 0xFF141B20;
    private static final int LINE = 0xFF243038;
    private static final int TEXT = 0xFFEAF2F6;
    private static final int MUTED = 0xFF93A3AD;
    private static final int ACCENT = 0xFFC6F24E;

    private WallpaperConfig cfg;
    private LinearLayout chips;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        cfg = WallpaperStore.config(this);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(20);
        box.setPadding(pad, dp(26), pad, dp(30));
        scroll.addView(box, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        TextView title = text("폰 바탕화면", 22, TEXT, true);
        box.addView(title);

        TextView sub = text(isRunning() ? "지금 셔틀릭스 바탕화면이 떠 있어요" : "셔틀릭스 바탕화면을 켜서 라켓을 띄워 보세요", 13, MUTED, false);
        LinearLayout.LayoutParams subLp = lp(-1, -2, 6);
        box.addView(sub, subLp);

        /* ---- 지금 라켓 ---- */
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(round(CARD, 16, LINE));
        card.setPadding(dp(16), dp(14), dp(16), dp(14));
        box.addView(card, lp(-1, -2, 18));

        card.addView(text(cfg.name, 16, TEXT, true));
        card.addView(text("터치 동작과 잠금·홈 화면을 여기서 바꿔요", 12, MUTED, false));

        LinearLayout swatches = new LinearLayout(this);
        swatches.setOrientation(LinearLayout.HORIZONTAL);
        swatches.setPadding(0, dp(12), 0, 0);
        card.addView(swatches);
        dot(swatches, cfg.frameColor, "프레임");
        dot(swatches, cfg.stringColor, "스트링");
        dot(swatches, cfg.gripColor, "그립");

        /* ---- 터치 동작 ---- */
        box.addView(text("바탕화면을 터치하면", 13, MUTED, true), lp(-1, -2, 22));

        chips = new LinearLayout(this);
        chips.setOrientation(LinearLayout.HORIZONTAL);
        box.addView(chips, lp(-1, -2, 10));
        renderChips();

        /* ---- 잠금 / 홈 화면 다시 고르기 ---- */
        Button pick = new Button(this);
        pick.setText("홈 화면 · 잠금 화면 다시 고르기");
        pick.setAllCaps(false);
        pick.setTextSize(15);
        pick.setTextColor(0xFF08130A);
        pick.setBackground(round(ACCENT, 14, 0));
        pick.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openChooser();
            }
        });
        box.addView(pick, lp(-1, dp(50), 22));

        box.addView(text("폰이 직접 띄우는 창에서 '홈 화면' 또는 '홈 화면 및 잠금 화면'을 고르면 돼요. "
                + "색은 앱의 커스텀 라켓에서 '📱 폰 바탕화면으로 설정하기'를 누를 때마다 여기로 들어옵니다.",
                12, MUTED, false), lp(-1, -2, 10));

        setContentView(scroll);
    }

    /* ---- 터치 동작 칩 3개 ---- */
    private void renderChips() {
        chips.removeAllViews();
        String[][] items = {
                {WallpaperConfig.TAP_SMASH, "⚡ 스매시"},
                {WallpaperConfig.TAP_SPIN, "🌀 라켓 돌리기"},
                {WallpaperConfig.TAP_BOTH, "🎲 번갈아"}
        };
        for (int i = 0; i < items.length; i++) {
            final String id = items[i][0];
            boolean on = id.equals(cfg.tapAction);
            TextView chip = text(items[i][1], 13, on ? 0xFF08130A : TEXT, true);
            chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(6), dp(11), dp(6), dp(11));
            chip.setBackground(round(on ? ACCENT : CARD, 12, on ? 0 : LINE));
            chip.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    cfg.tapAction = id;
                    WallpaperStore.saveTap(WallpaperSettingsActivity.this, id);
                    renderChips();
                    Toast.makeText(WallpaperSettingsActivity.this, tapLabel(id) + "으로 바꿨어요", Toast.LENGTH_SHORT).show();
                }
            });
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            if (i > 0) p.leftMargin = dp(8);
            chips.addView(chip, p);
        }
    }

    private static String tapLabel(String id) {
        if (WallpaperConfig.TAP_SPIN.equals(id)) return "라켓 돌리기";
        if (WallpaperConfig.TAP_BOTH.equals(id)) return "번갈아";
        return "스매시";
    }

    private boolean isRunning() {
        try {
            WallpaperManager wm = WallpaperManager.getInstance(this);
            WallpaperInfo info = wm.getWallpaperInfo();
            if (info == null) return false;
            ComponentName cn = new ComponentName(this, ShuttlixWallpaperService.class);
            return getPackageName().equals(info.getPackageName()) && cn.getClassName().equals(info.getServiceName());
        } catch (RuntimeException e) {
            return false;
        }
    }

    private void openChooser() {
        ComponentName service = new ComponentName(this, ShuttlixWallpaperService.class);
        Intent change = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        change.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, service);
        try {
            startActivity(change);
            return;
        } catch (RuntimeException ignored) {
        }
        try {
            startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));
        } catch (RuntimeException ignored) {
            Toast.makeText(this, "폰 설정 > 배경화면 > 라이브 배경화면에서 골라 주세요", Toast.LENGTH_LONG).show();
        }
    }

    /* ---- 작은 도구들 ---- */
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

    /* 색 동그라미 + 이름 — 웹앱이 보낸 색이 실제로 들어왔는지 눈으로 확인 */
    private void dot(LinearLayout host, int color, String label) {
        LinearLayout cell = new LinearLayout(this);
        cell.setOrientation(LinearLayout.HORIZONTAL);
        cell.setGravity(Gravity.CENTER_VERTICAL);
        View v = new View(this);
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.OVAL);
        d.setColor(color == 0 ? 0xFF3A464E : color);
        d.setStroke(dp(1), LINE);
        v.setBackground(d);
        cell.addView(v, new LinearLayout.LayoutParams(dp(16), dp(16)));
        TextView t = text(label, 11.5f, MUTED, false);
        t.setPadding(dp(6), 0, 0, 0);
        cell.addView(t);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        host.addView(cell, p);
    }
}
