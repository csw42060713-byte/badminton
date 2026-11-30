#!/usr/bin/env python3
"""bm-v1.115.0 라이브 캡처 2 — 어깨 '오늘 할 것' 두 동작(뒤쪽 풀기 · 어깨 브레이크)이 한 화면에
실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v115-live2.py
"""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V115_BASE') or 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'

errors, page_errors = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(3000)
    pg.evaluate("""() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 16:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 16:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true'); }""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(3200)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break
    pg.evaluate("""() => {
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), cond: 5, intensity: 8, minutes: 100,
        done: ['스트록', '풋워크'], weakness: ['스매시'], pain: ['어깨'], note: '어깨 브레이크 캡처' });
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(1300)
    pos = pg.evaluate("""() => {
      const x = document.querySelector('.sharebar__x'); if (x) x.click();
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      if (!fold) return null;
      fold.open = true;
      const items = Array.from(fold.querySelectorAll('li'));
      const target = items.find(li => li.textContent.indexOf('밴드 어깨 브레이크') >= 0) ||
                     items.find(li => li.textContent.indexOf('어깨 브레이크를') >= 0) || items[0];
      if (target) { const y = target.getBoundingClientRect().top + window.scrollY - 300; window.scrollTo(0, Math.max(0, y)); }
      return { items: items.map(li => li.textContent.slice(0, 40)) };
    }""")
    print('items', pos, flush=True)
    pg.wait_for_timeout(700)
    pg.screenshot(path=os.path.join(OUT, 'v115_live_shoulder_drills.png'))
    print('overflow', pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:4], flush=True)
    print('page_errors', page_errors[:2], flush=True)
    b.close()
