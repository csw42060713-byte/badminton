import os, json
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1160m'
OUT = '/workspace/downloads'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        pg = ctx.new_page()
        pg.add_init_script("""
          try {
            localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
            localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우'}));
            localStorage.setItem('bm_seen_v1', 'true');
          } catch (e) {}
        """)
        pg.goto(BASE, wait_until='load')
        pg.wait_for_timeout(2800)
        pg.evaluate("""() => {
          const S = BM.racketcustom;
          const st = BM.app.ctx.store.state;
          const c = S.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black',
            stencil: 'none', charm: 'none', effect: 'none', solo: 'yado', daily: '스매시 100개\\n스텝 20분' });
          st.me.theme = st.me.theme || {};
          st.me.theme.gear = Object.assign({}, st.me.theme.gear || {}, { custom: c });
          st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
          S.openSheet(BM.app.ctx);
        }""")
        pg.wait_for_timeout(2600)
        el = pg.query_selector('[data-rk-motto]')
        if el:
            el.scroll_into_view_if_needed()
            pg.wait_for_timeout(700)
            el.screenshot(path=os.path.join(OUT, 'live-v160-motto-%d.png' % w))
        info = pg.evaluate("""() => {
          const card = document.querySelector('[data-rk-motto]');
          const lum = c => { const m = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }); return 0.2126*m[0]+0.7152*m[1]+0.0722*m[2]; };
          const pick = sel => { const e = card.querySelector(sel); return e ? getComputedStyle(e).color : ''; };
          const ratio = (fg, bgc) => { const a = lum(fg), b2 = lum(bgc); const hi = Math.max(a,b2), lo = Math.min(a,b2); return Math.round(((hi+0.05)/(lo+0.05))*10)/10; };
          const bgc = 'rgb(16, 23, 19)';
          return {title: pick('.rkmotto__top b'), titleRatio: ratio(pick('.rkmotto__top b'), bgc),
                  hintRatio: ratio(pick('.rkmotto__hint'), bgc), meanRatio: ratio(pick('.rkmotto__mean'), bgc),
                  offRatio: ratio(pick('.rkmotto__chip--off'), bgc)};
        }""")
        print(w, json.dumps(info, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
