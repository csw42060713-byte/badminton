#!/usr/bin/env python3
"""bm-v1.119.0 — 라이브(https://csw42060713-byte.github.io/badminton/) 390×844 확인.

  python3 test/live-v1119.py

  · 화면에 실제로 올라간 sw.js / 앱 버전이 bm-v1.119.0 인지
  · 새 파츠(네온 투톤·골드 셔틀 참)가 라켓 시트에 있고 3D 가 그려지는지
  · 콘솔 오류 · CSP 위반 · 가로 넘침 · 44px 미만 터치
"""
import json, os
from playwright.sync_api import sync_playwright

URL = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'

with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    errs, pageerrs, csp = [], [], []
    pg.on('console', lambda m: errs.append(m.text[:160]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)[:160]))
    pg.on('response', lambda r: csp.append((r.status, r.url[:100])) if r.status in (400, 401, 403, 404, 500) else None)

    pg.goto(URL, wait_until='networkidle')
    pg.wait_for_timeout(1200)
    if pg.locator('.start__guest').count():
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
    for _ in range(4):
        if pg.locator('#sheet.is-on').count():
            try:
                pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1800)
            except Exception:
                pg.keyboard.press('Escape')
        pg.wait_for_timeout(260)

    sw = pg.evaluate("async () => (await fetch('sw.js', {cache:'no-store'})).text()")
    ver_live = ('bm-v1.119.0' in sw)
    appver = pg.evaluate("() => (BM.app && BM.app.version) || ''")
    parts = pg.evaluate("() => ({ grip: !!BM.racketcustom.itemOf('grip','neon2tone'), charm: !!BM.racketcustom.itemOf('charm','goldshuttle') })")

    # 새 파츠를 끼고 3D 켠다
    pg.evaluate("""() => {
      const s = BM.app.ctx.store;
      s.actions.setGear({ custom: { body:'smash', frame:'gold', string:'gold', grip:'neon2tone', stencil:'star',
        charm:'goldshuttle', effect:'goldbolt', initial:'', found: [],
        unlocked:['body:smash','frame:gold','string:gold','grip:neon2tone','stencil:star','charm:goldshuttle','effect:goldbolt'] } });
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(500)
    pg.click('#hdrRacket')
    pg.wait_for_timeout(2400)
    has3d = pg.evaluate("() => { const c = document.querySelector('#sheet.is-on .rk3d__cv'); return !!(c && c.width > 100); }")
    grip_chip = pg.locator('#sheet.is-on .rkpart', has_text='네온 투톤').count()
    charm_chip = pg.locator('#sheet.is-on .rkpart', has_text='골드 셔틀 참').count()
    pg.screenshot(path=os.path.join(OUT, 'v1119_live_racket.png'))

    over = pg.evaluate("""() => {
      const d = document.documentElement;
      return { docW: d.clientWidth, scrollW: d.scrollWidth };
    }""")
    small = pg.evaluate("""() => {
      const out = [];
      document.querySelectorAll('#sheet.is-on button, #sheet.is-on [role=tab]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return;
        if (r.height < 43.5) out.push({ lbl: (el.textContent || '').trim().slice(0, 20), h: Math.round(r.height) });
      });
      return out;
    }""")
    pg.screenshot(path=os.path.join(OUT, 'v1119_live_sheet.png'))
    ctx.close()
    br.close()

print('라이브 sw 버전 bm-v1.119.0:', ver_live)
print('앱 버전:', appver)
print('새 파츠 로드:', json.dumps(parts, ensure_ascii=False))
print('3D 캔버스:', has3d, '· 그립 칸', grip_chip, '· 참 칸', charm_chip)
print('가로:', json.dumps(over), '· 44px 미만(시트):', json.dumps(small[:6], ensure_ascii=False), len(small))
print('콘솔 오류', len(errs), '· 페이지 오류', len(pageerrs), '· 4xx/5xx', len(csp))
for e in errs[:6]:
    print('  console:', e)
for c in csp[:6]:
    print('  http', c)
