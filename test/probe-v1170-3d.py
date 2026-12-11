from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8899/?nocache=1170'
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
    pg.evaluate("()=>BM.app.ctx.store.actions.setTab('my')"); pg.wait_for_timeout(600)
    pg.evaluate("()=>document.querySelector('[data-act=\"racket-sheet\"]').click()"); pg.wait_for_timeout(3200)
    print('sheet', pg.evaluate("()=>document.querySelector('#sheet') ? document.querySelector('#sheet').className : 'none'"))
    pg.evaluate("()=>document.querySelector('.rk3d__tab[data-rk-slot=\"frame\"]').click()"); pg.wait_for_timeout(700)
    pg.evaluate("()=>document.querySelector('[data-rk-part=\"frame:forest\"]').click()"); pg.wait_for_timeout(900)
    pg.evaluate("()=>document.querySelector('[data-rk-try-buy]').click()"); pg.wait_for_timeout(2200)
    print(pg.evaluate("()=>{const l=BM.racket3d.lookOf(BM.app.ctx); return {frame:l.frame, gear:BM.app.ctx.store.state.me.gear.custom.frame, bal:BM.app.ctx.store.state.data.hearts.balance};}"))
    pg.evaluate("()=>{const e=document.querySelector('.rk3d'); e.scrollIntoView({block:'start'});}")
    pg.wait_for_timeout(1400)
    pg.locator('.rk3d').screenshot(path='/workspace/downloads/local-v170-3d-forest-390.png')
    pg.screenshot(path='/workspace/downloads/local-v170-3d-full-390.png')
    b.close()
