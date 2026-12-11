from playwright.sync_api import sync_playwright
BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=1170'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(1500)
    g = pg.locator('.start__guest')
    if g.count():
        g.first.click(); pg.wait_for_timeout(2200)
    for _ in range(4):
        btn = pg.locator('#sheet .sheet__panel .iconbtn[data-close]')
        if btn.count():
            btn.first.click(); pg.wait_for_timeout(400)
        else:
            break
    pg.evaluate("()=>BM.sharecard.open(BM.app.ctx, {mode:'comp'})")
    pg.wait_for_timeout(1800)
    st = pg.evaluate("""() => {
      const b = document.querySelector('[data-sc-save]');
      return b ? { found: true, disabled: !!b.disabled, text: (b.textContent||'').trim() } : { found: false };
    }""")
    print('before', st)
    # toBlob 을 1.2초 늦춰 '저장 중…' 잠금이 실제로 그려지는지 확인
    pg.evaluate("""() => {
      const orig = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, type) {
        const self = this;
        setTimeout(function () { orig.call(self, cb, type); }, 1200);
      };
    }""")
    pg.locator('[data-sc-save]').first.scroll_into_view_if_needed()
    pg.locator('[data-sc-save]').first.click()
    pg.wait_for_timeout(120)
    mid = pg.evaluate("""() => {
      const b = document.querySelector('[data-sc-save]');
      return b ? { disabled: !!b.disabled, busy: b.dataset.busy, aria: b.getAttribute('aria-busy'),
                   text: (b.textContent||'').trim() } : null;
    }""")
    print('mid', mid)
    pg.wait_for_timeout(4000)
    after = pg.evaluate("""() => {
      const b = document.querySelector('[data-sc-save]');
      return b ? { disabled: !!b.disabled, busy: b.dataset.busy, aria: b.getAttribute('aria-busy'),
                   text: (b.textContent||'').trim() } : null;
    }""")
    print('after', after)
    pg.screenshot(path='/workspace/downloads/live-v170-share-restore.png')
    b.close()
