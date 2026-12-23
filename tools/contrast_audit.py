# -*- coding: utf-8 -*-
"""Day 34 명암 대비 점검 — 라이트(th_def)·다크(th_night) × 390×844·320×568
고정 어두운/이미지 영역(.rk3d · .sc__stage/.sc__preview · .lfly · 하트 시트 · 영상함)의
실제 계산된 전경색과 (글자만 투명하게 해서 찍은) 배경 픽셀의 WCAG 대비를 측정합니다.

  usage: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 tools/contrast_audit.py [out.json]
"""
import functools
import http.server
import io
import json
import os
import socketserver
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/bm-check'
PORT = 9031
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/work/bm-check/tools/contrast-audit.json'
BASE = 'http://127.0.0.1:%d/index.html?nocache=contrast' % PORT
ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
(profile) => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00', profile: profile }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

SEED = r"""
() => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id: 'pf_me', type: '프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick: '조환비', userKey: meKey, level: 'C조', discipline: '복식', region: '경기',
    club: '나래울', theme: { theme: window.__THEME || 'th_def', avatar: '🦋' } }));
  rows.push(D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: stamp(-30, 9, 0), userKey: meKey, nick: '조환비',
    payload: { level: 'C조', discipline: '복식', region: '경기', club: '나래울', availability: '주말',
      experience: '1~2년', style: '공격형', gender: '비공개', avatar: '🦋' } }));
  rows.push(D.toRow({ id: 'req_in_1', type: '매칭신청', createdAt: stamp(-1, 18, 30), date: ymd(-1),
    nick: '콕집사', userKey: 'u_probe_a', target: meKey, status: '대기',
    payload: { note: '토요일 오전 10시 나래울 배드민턴장에서 같이 치실 분 찾아요! 초보도 편하게 오세요 😊', heartCost: 2, payOn: 'accept' } }));
  rows.push(D.toRow({ id: 'lg_1', type: '운동일지', createdAt: stamp(-1, 20, 0), date: ymd(-1),
    nick: '조환비', userKey: meKey, status: '완료',
    payload: { minutes: 60, cond: 4, intensity: 3, memo: '푸시·드라이브 위주로 랠리 연습', done: ['드라이브'], weak: '백핸드 클리어' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: window.__THEME || 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey };
}
"""

# 글자색을 투명하게 만들고(SVG 아이콘·배경은 그대로) 요소별 계산 스타일을 모읍니다.
COLLECT_JS = r"""
(roots) => {
  const out = [];
  const els = new Set();
  roots.forEach(sel => {
    document.querySelectorAll(sel).forEach(r => {
      els.add(r);
      r.querySelectorAll('*').forEach(e => els.add(e));
    });
  });
  const isVisible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
    let p = el;
    while (p && p !== document.body) {
      const s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      p = p.parentElement;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (r.bottom < 0 || r.top > window.innerHeight) return false;
    if (r.right < 0 || r.left > window.innerWidth) return false;
    const hx = r.left + r.width / 2, hy = r.top + Math.min(r.height / 2, 40);
    const hit = document.elementFromPoint(hx, hy);
    if (!hit) return false;
    if (!(hit === el || el.contains(hit) || hit.contains(el))) return false;
    return true;
  };
  /* pointer-events:none 인 덮개(붙박이 3D 미리보기 등)도 실제로 가리는지 보도록 잠시 켜서 hit-test */
  const peStyle = document.createElement('style');
  peStyle.id = '__pe_probe';
  peStyle.textContent = '* { pointer-events: auto !important; }';
  document.head.appendChild(peStyle);
  els.forEach(el => {
    if (el.closest('svg')) return;
    let txt = '';
    el.childNodes.forEach(n => { if (n.nodeType === 3) txt += n.textContent; });
    txt = txt.replace(/\s+/g, ' ').trim();
    if (!txt) return;
    if (!isVisible(el)) return;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const cls = (el.className && typeof el.className === 'string') ? el.className : '';
    let effOp = 1, op = el;
    while (op && op !== document.body) { effOp *= parseFloat(getComputedStyle(op).opacity); op = op.parentElement; }
    out.push({
      effOpacity: effOp,
      tag: el.tagName.toLowerCase(), cls: cls, id: el.id || '',
      text: txt.slice(0, 40),
      color: cs.color, fontSize: parseFloat(cs.fontSize), fontWeight: parseInt(cs.fontWeight, 10) || 400,
      opacity: parseFloat(cs.opacity),
      cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + Math.min(r.height / 2, 40)),
      x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      parentCls: el.parentElement ? ((el.parentElement.className && typeof el.parentElement.className === 'string') ? el.parentElement.className : '') : ''
    });
  });
  const ps = document.getElementById('__pe_probe'); if (ps) ps.remove();
  return out;
}
"""

HIDE_TEXT_CSS = "* { color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; }\n" \
                "*::before, *::after { color: transparent !important; }\n"


def parse_color(s):
    s = s.strip()
    if s.startswith('color('):
        inner = s[s.index('(') + 1:s.index(')')].replace('/', ' ').split()
        nums = [float(x) for x in inner[1:]]  # skip srgb
        r, g, b = [int(round(x * 255)) for x in nums[:3]]
        a = nums[3] if len(nums) > 3 else 1.0
        return (r, g, b, a)
    if s.startswith('rgba'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        r, g, b = [float(x) for x in nums[:3]]
        a = float(nums[3]) if len(nums) > 3 else 1.0
        return (int(r), int(g), int(b), a)
    if s.startswith('rgb'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        return (int(float(nums[0])), int(float(nums[1])), int(float(nums[2])), 1.0)
    return (0, 0, 0, 1.0)


def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb):
    r, g, b = rgb
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def contrast(fg, bg):
    l1, l2 = lum(fg), lum(bg)
    if l1 < l2:
        l1, l2 = l2, l1
    return (l1 + 0.05) / (l2 + 0.05)


def blend(fg, bg):
    r, g, b, a = fg
    return (int(round(r * a + bg[0] * (1 - a))), int(round(g * a + bg[1] * (1 - a))), int(round(b * a + bg[2] * (1 - a))))


def rgb_str(c):
    return '#%02x%02x%02x' % (c[0], c[1], c[2])


def audit(pg, roots, label, results, shot_path=None):
    items = pg.evaluate(COLLECT_JS, roots)
    style = pg.add_style_tag(content=HIDE_TEXT_CSS)
    pg.wait_for_timeout(120)
    png = pg.screenshot()
    pg.evaluate("(el) => el.remove()", style)
    img = Image.open(io.BytesIO(png)).convert('RGB')
    W, H = img.size
    scale = W / pg.viewport_size['width']
    if shot_path:
        with open(shot_path, 'wb') as f:
            f.write(png)
    rows = []
    for it in items:
        fg = parse_color(it['color'])
        pts = [(it['x'] + it['w'] * f, it['y'] + it['h'] / 2) for f in (0.28, 0.5, 0.72)]
        cols = []
        for (px, py) in pts:
            sx = max(0, min(W - 1, int(px * scale)))
            sy = max(0, min(H - 1, int(py * scale)))
            cols.append(img.getpixel((sx, sy)))
        cols.sort(key=lambda c: lum(c))
        bg = cols[1]
        a = fg[3] * it.get('effOpacity', 1)
        fg_eff = blend((fg[0], fg[1], fg[2], a), bg) if a < 1 else (fg[0], fg[1], fg[2])
        ratio = contrast(fg_eff, bg)
        large = it['fontSize'] >= 24 or (it['fontSize'] >= 18.66 and it['fontWeight'] >= 700)
        need = 3.0 if large else 4.5
        rows.append({
            'label': label, 'text': it['text'], 'tag': it['tag'], 'cls': it['cls'], 'id': it['id'],
            'parent': it['parentCls'], 'color': it['color'], 'fg': rgb_str(fg_eff), 'bg': rgb_str(bg),
            'ratio': round(ratio, 2), 'need': need, 'ok': ratio >= need,
            'fontSize': it['fontSize'], 'fontWeight': it['fontWeight']
        })
    results.extend(rows)
    return rows


def scroll_audit(pg, roots, scroll_sel, label, results, shot_path=None):
    """스크롤 컨테이너(document=window)를 내려가며 보이는 글자를 모두 잽니다."""
    first = True
    tops = pg.evaluate("""(sel) => {
      const c = sel === 'window' ? null : document.querySelector(sel);
      const H = sel === 'window' ? window.innerHeight : c.clientHeight;
      const max = sel === 'window' ? (document.documentElement.scrollHeight - window.innerHeight)
                                    : (c.scrollHeight - c.clientHeight);
      const out = [];
      for (let y = 0; y <= Math.max(0, max); y += Math.max(120, H - 150)) out.push(y);
      if (out[out.length - 1] < max) out.push(max);
      return out;
    }""", scroll_sel)
    for i, y in enumerate(tops):
        pg.evaluate("""([sel, y]) => {
          if (sel === 'window') window.scrollTo(0, y);
          else { const c = document.querySelector(sel); if (c) c.scrollTop = y; }
        }""", [scroll_sel, y])
        pg.wait_for_timeout(180)
        audit(pg, roots, label + ('' if i == 0 else '#%d' % i), results,
              shot_path if (first and shot_path) else None)
        first = False
    return tops


def boot(pg, theme):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식', 'region': '경기',
               'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00', 'theme': {'theme': theme}}
    pg.goto(BASE, wait_until='load')
    pg.evaluate("(t) => { window.__THEME = t; }", theme)
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(350)
    pg.evaluate("(t) => { window.__THEME = t; }", theme)
    pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(300)


def main():
    results = []
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for theme in ('th_def', 'th_night'):
            for (W, H) in [(390, 844), (320, 568)]:
                tag = '%s-%d' % ('light' if theme == 'th_def' else 'dark', W)
                ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                          is_mobile=True, has_touch=True, locale='ko-KR',
                                          service_workers='allow', user_agent=ANDROID_UA)
                ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
                    'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
                    'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
                ctx.add_init_script(CSP_HOOK)
                pg = ctx.new_page()
                pg.on('console', lambda m: errors.append('%s %s' % (tag, m.text)) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
                pg.on('pageerror', lambda e: errors.append('%s %s' % (tag, e)))
                boot(pg, theme)

                # 1) 편지지 (자동으로 뜬다)
                try:
                    pg.wait_for_selector('#letterfly', timeout=6000)
                    pg.wait_for_timeout(1150)
                    audit(pg, ['.lfly'], tag + ' letterfly', results)
                except Exception as e:
                    errors.append('%s letterfly %s' % (tag, e))
                pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
                pg.wait_for_timeout(300)

                # 2) 라켓 꾸미기 시트 (3D 스튜디오)
                pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
                pg.wait_for_timeout(1700)
                scroll_audit(pg, ['.sheet__panel'], '.sheet__body', tag + ' racketsheet', results,
                             os.path.join('/workspace/work/bm-check/tools', 'contrast-%s-racket.png' % tag))
                # 파츠 탭을 하나씩 열어 .rk3d 안(탭·모드·부품 칸)도 잽니다
                for slot in ('frame', 'string', 'grip', 'stencil', 'charm', 'effect'):
                    ok_tab = pg.evaluate("""(slot) => {
                      const t = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]')).find(x => x.getAttribute('data-rk-slot') === slot);
                      if (t) t.click();
                      return !!t;
                    }""", slot)
                    if not ok_tab:
                        continue
                    pg.wait_for_timeout(350)
                    scroll_audit(pg, ['.rkpick', '.rk3d'], '.sheet__body', tag + ' rk-' + slot, results)
                # 3D 전체화면
                try:
                    pg.click('.rk3d__full', timeout=1500)
                    pg.wait_for_timeout(500)
                    audit(pg, ['.rk3d'], tag + ' racketfull', results)
                    pg.click('.rk3d__full', timeout=1500)
                    pg.wait_for_timeout(300)
                except Exception as e:
                    errors.append('%s rkfull %s' % (tag, e))
                pg.evaluate("() => BM.ui.closeSheet()")
                pg.wait_for_timeout(300)

                # 3) 공유 카드 시트
                pg.evaluate("() => BM.sharecard.open(BM.app.ctx, { mode: 'today' })")
                pg.wait_for_timeout(1500)
                scroll_audit(pg, ['.sheet__panel'], '.sheet__body', tag + ' sharecard', results,
                             os.path.join('/workspace/work/bm-check/tools', 'contrast-%s-share.png' % tag))
                pg.evaluate("() => BM.ui.closeSheet()")
                pg.wait_for_timeout(300)

                # 4) 하트 시트
                pg.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, {})")
                pg.wait_for_timeout(700)
                scroll_audit(pg, ['.sheet__panel'], '.sheet__body', tag + ' heartsheet', results,
                             os.path.join('/workspace/work/bm-check/tools', 'contrast-%s-heart.png' % tag))
                pg.evaluate("() => BM.ui.closeSheet()")
                pg.wait_for_timeout(300)

                # 5) 영상함 (.vidbox) — 일지 탭에 있으면
                pg.evaluate("() => { location.hash = '#/log'; }")
                pg.wait_for_timeout(500)
                has_vid = pg.evaluate("!!document.querySelector('.vidbox')")
                if has_vid:
                    pg.evaluate("() => { const e = document.querySelector('.vidbox'); if (e) e.scrollIntoView(); }")
                    pg.wait_for_timeout(200)
                    audit(pg, ['.vidbox'], tag + ' vidbox', results)
                ctx.close()
        browser.close()
    httpd.shutdown()

    fails = [r for r in results if not r['ok']]
    print('총 %d개 글자 요소 · 미달 %d' % (len(results), len(fails)))
    seen = set()
    for r in sorted(fails, key=lambda x: (x['label'], x['ratio'])):
        key = (r['label'].split(' ')[0], r['cls'], r['text'], r['ratio'])
        if key in seen:
            continue
        seen.add(key)
        print('  FAIL %-18s %-26s %-22s %5.2f < %.1f  fg=%s bg=%s  "%s"' % (
            r['label'], (r['cls'] or r['tag'])[:26], r['id'] or r['parent'][:22], r['ratio'], r['need'],
            r['fg'], r['bg'], r['text'][:24]))
    if errors:
        print('errors:', errors[:10])
    with open(OUT, 'w') as f:
        json.dump({'results': results, 'errors': errors}, f, ensure_ascii=False, indent=1)
    print('saved', OUT)


if __name__ == '__main__':
    main()
