#!/usr/bin/env python3
"""bm-v1.118.0 라이브 점검 — 390×844 · 콘솔/CSP/가로 넘침 0 · 터치 44px · 캡처.

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu \
      python3 test/v118-live.py
"""
import os
from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads'
BASE = 'https://csw42060713-byte.github.io/badminton/index.html?live=v118-%d' % os.getpid()

SMALL_JS = r"""() => {
  const out = [];
  const sel = '#main button, #main [role=button], #main a, #main input:not([type=hidden]), #main select, #main textarea, ' +
              '#tabbar button, .hdr button, #sheet.is-on button, #sheet.is-on [role=tab], #sheet.is-on input, #sbfull button, ' +
              '.bgp__panel button, .dm button';
  document.querySelectorAll(sel).forEach((el) => {
    if (el.closest('.nsm7Bb-HzV7m-LgbsSe')) return;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    if (r.height + ex < 43.5 || r.width + ex < 43.5) {
      out.push({ cls: (el.className || '').toString().slice(0, 30), w: Math.round(r.width + ex), h: Math.round(r.height + ex) });
    }
  });
  return out;
}"""

def dismiss(pg):
    for _ in range(5):
        if pg.locator('#sheet.is-on').count():
            pg.locator('#sheet .sheet__head [data-close]').first.click()
            pg.wait_for_timeout(350)
        else:
            pg.wait_for_timeout(300)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); pg.set_default_timeout(20000)
    errors, csp = [], []
    pg.on('console', lambda m: (errors.append(m.text) if m.type == 'error' and 'GSI_LOGGER' not in m.text and 'Failed to load resource' not in m.text else None,
                                csp.append(m.text) if 'Content Security Policy' in m.text else None))
    pg.on('pageerror', lambda e: errors.append('PAGEERR ' + str(e)))
    pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(1500)
    print('app version:', pg.evaluate("() => (window.BM && BM.app && BM.app.version) || 'none'"))
    print('sw version :', pg.evaluate("() => navigator.serviceWorker && navigator.serviceWorker.controller ? 'controlled' : 'not controlled'"))
    pg.screenshot(path=OUT + '/v116_live_start.png')
    if pg.locator('.start__guest').count():
        pg.click('.start__guest'); pg.wait_for_timeout(1800)
    dismiss(pg)
    pg.screenshot(path=OUT + '/v116_live_log.png')
    print('log small:', pg.evaluate(SMALL_JS))
    print('log overflow:', pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"))

    # 일지 저장 → 44px · 공유 카드
    pg.locator('.condband').nth(3).click(); pg.wait_for_timeout(200)
    save = pg.locator('[data-act="save-log"]').first
    pg.evaluate("el => el.scrollIntoView({block:'center'})", save.element_handle()); pg.wait_for_timeout(200)
    save.click(); pg.wait_for_timeout(1800)
    pg.screenshot(path=OUT + '/v116_live_saved.png')
    print('after save small:', pg.evaluate(SMALL_JS))

    # 커뮤니티 — 두 줄 칩
    pg.click('[data-tab="community"]'); pg.wait_for_timeout(1000)
    pg.screenshot(path=OUT + '/v116_live_community.png')
    print('comm small:', pg.evaluate(SMALL_JS))
    print('topic rows:', pg.evaluate("""() => {
      const bar = document.querySelector('[data-topicfilterbar]');
      const pick = document.querySelector('[data-topics]');
      const f = (e) => e ? {wrap: getComputedStyle(e).flexWrap, sw: e.scrollWidth, cw: e.clientWidth, h: Math.round(e.getBoundingClientRect().height)} : null;
      return {bar: f(bar), pick: f(pick)};
    }"""))

    # 매칭
    pg.click('[data-tab="matching"]'); pg.wait_for_timeout(1000)
    pg.screenshot(path=OUT + '/v116_live_matching.png')
    print('match small:', pg.evaluate(SMALL_JS))

    # 3D 라켓 시트
    pg.click('#hdrRacket'); pg.wait_for_timeout(2200)
    pg.screenshot(path=OUT + '/v116_live_racket.png')
    print('racket small:', pg.evaluate(SMALL_JS))
    print('racket tabs:', pg.locator('#sheet.is-on .rk3d__tab').count())
    pg.locator('#sheet .sheet__head [data-close]').first.click(); pg.wait_for_timeout(600)

    # MY
    pg.click('[data-tab="my"]'); pg.wait_for_timeout(900)
    pg.screenshot(path=OUT + '/v116_live_my.png')
    print('my small:', pg.evaluate(SMALL_JS))
    print('overflow:', pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"))
    # 체육관 지도 — 카드 버튼·별·권역 칩 44px
    pg.click('[data-tab="matching"]'); pg.wait_for_timeout(600)
    pg.locator('[data-act="open-gym-map"]').first.click(); pg.wait_for_timeout(2500)
    small = pg.evaluate(SMALL_JS.replace("'#main button", "'#gympage button, #main button"))
    print('gym small:', [x for x in small if x['h'] < 44 or x['w'] < 44][:5])
    print('gym rows:', pg.evaluate("() => { const e=document.querySelector('#gympage .gymregions'); return e ? [getComputedStyle(e).flexWrap, e.scrollWidth, e.clientWidth] : null; }"))
    pg.screenshot(path=OUT + '/v116_live_gym.png')
    print('console errors:', errors[:5])
    print('csp:', csp[:3])
    b.close()
