#!/usr/bin/env python3
"""bm-v1.113.0 — 라이브(깃허브 페이지) 점검: 버전 · 공유 카드 · 사용성 · 콘솔/CSP/넘침

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/live-v1113.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads'
BASE = 'https://csw42060713-byte.github.io/badminton/index.html?c=%d' % os.getpid()

errors, page_errors, csp = [], [], []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  ✓ ' if ok else '  ✗ ') + name + ((' · ' + str(detail)) if detail else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: (errors.append(m.text) if m.type == 'error' else None,
                               csp.append(m.text) if 'Content Security Policy' in (m.text or '') else None))
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.removeItem('bm_share_prefs_v1');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2200)
    for _ in range(5):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            pg.evaluate("() => BM.ui.closeSheet()")
            pg.wait_for_timeout(250)
        else:
            break

    info = pg.evaluate("() => ({v: (BM.app && BM.app.version) || '', sw: (BM.sharecard && BM.sharecard.DESIGNS.length) || 0, css: (document.querySelector('link[rel=stylesheet]')||{}).href || ''})")
    check('라이브 버전 v1.113.0', info['v'] == 'v1.113.0', info)
    check('스타일 캐시 키 20261130-3', '20261130-3' in info['css'], info['css'])

    setup = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.nick = '승우'; st.me.club = '매원고'; st.me.level = 'B조';
      const c = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold',
        stencil: 'star', charm: 'medal', effect: 'goldbolt', initial: 'SW',
        unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:goldbolt']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크','스트록'], weakness: ['스매시'], partner: '민호',
        note: '백핸드 클리어가 조금씩 잡힌다', games: [{a:21,b:17},{a:19,b:21},{a:21,b:15}] });
      BM.app.ctx.store.actions.saveLog({});
      return { recs: (st.data.records || []).length };
    }""")
    check('라이브 저장 흐름', setup['recs'] >= 1, setup)
    pg.wait_for_timeout(800)

    strip = pg.evaluate("""() => { const b=document.querySelector('#saveShare'); if(!b||b.hidden) return null;
      const r=b.getBoundingClientRect(); const s=document.querySelector('.submit-wrap.savebar'); const sr=s?s.getBoundingClientRect():null;
      return { overlap: !!(sr && r.bottom > sr.top + 1), gap: sr ? Math.round(sr.top - r.bottom) : null }; }""")
    check('공유 바가 저장 버튼을 덮지 않는다', strip and not strip['overlap'], strip)

    pg.evaluate("() => { document.querySelectorAll('.saveshare').forEach(e => e.hidden = true); }")
    pg.evaluate("() => { BM.app.ctx.store.state.ui.tab='log'; }")
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(600)
    pg.tap('[data-act="share-card"][data-share-entry="log-hero"]')
    pg.wait_for_timeout(1300)
    pg.set_input_files('[data-sc-photo]', os.path.join('/workspace/work/bm-check', 'assets/share-bg/sunset-shuttle.jpg'))
    pg.wait_for_timeout(1200)

    sizes = {}
    for d in ['magazine', 'receipt', 'film', 'sticker', 'smash']:
        pg.evaluate("""(d) => { const q=(s)=>document.querySelector(s);
          if (d==='smash') { const s=q('[data-sc-smash]'); if(s && s.getAttribute('aria-pressed')!=='true') s.click(); }
          else { const b=q('[data-sc-design="'+d+'"]'); if(b) b.click(); const s=q('[data-sc-smash]'); if(s && s.getAttribute('aria-pressed')==='true') s.click(); } }""", d)
        pg.wait_for_timeout(600)
        data = pg.evaluate("() => { const cv=document.querySelector('.sc__canvas'); return cv ? cv.toDataURL('image/png') : ''; }")
        sizes[d] = len(data)
    check('카드 5종 모두 라이브에서 그려진다', all(v > 20000 for v in sizes.values()), sizes)
    pg.evaluate("""() => { const b=document.querySelector('[data-sc-design="magazine"]'); if(b) b.click();
      const s=document.querySelector('[data-sc-smash]'); if(s && s.getAttribute('aria-pressed')==='true') s.click(); }""")
    pg.wait_for_timeout(700)
    pg.screenshot(path=os.path.join(OUT, 'v113_live_sheet.png'))
    cvbox = pg.evaluate("() => { const e=document.querySelector('.sc__preview'); const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }")
    pg.screenshot(path=os.path.join(OUT, 'v113_live_card.png'), clip=cvbox)
    pg.evaluate("() => BM.ui.closeSheet()")
    pg.wait_for_timeout(400)

    # 탭 전환 · 넘침
    over = {}
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(600)
        over[tab] = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check('가로 넘침 0 (탭 5개)', all(v == 0 for v in over.values()), over)

    real_err = [e for e in errors if 'ERR_FAILED' not in e]
    check('콘솔 오류 0', len(real_err) == 0, real_err[:3])
    check('페이지 오류 0', len(page_errors) == 0, page_errors[:2])
    check('CSP 위반 0', len(csp) == 0, csp[:2])
    b.close()

print('---', flush=True)
print(json.dumps({'ok': all(c['ok'] for c in checks), 'checks': checks}, ensure_ascii=False), flush=True)
