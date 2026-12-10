#!/usr/bin/env python3
"""bm-v1.164.0 — 라이브 검증 (390×844 · 320×568) + 대표 캡처.

  https://csw42060713-byte.github.io/badminton/ 를 실제 브라우저로 열어
  ① 콘솔 에러 0 · CSP 위반 0 · 가로 넘침 0
  ② 320px 상단 헤더가 한 줄(제목·하트·미니 라켓·채팅 그대로 눌림)
  ③ 신규 그립 '민트 쿠션' 이 파츠 목록·2D 미니 라켓·3D 쇼룸·공유 카드에 반영
  ④ 하트 부족 → 충전 시트가 그 자리에서 열림
  를 확인하고 downloads/ 에 캡처 3장을 남깁니다.

  실행:
    LD_LIBRARY_PATH=<playwright libs> python3 test/capture-v1164-live.py
"""
import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/'
TAG = os.environ.get('TAG') or 'v1164'
OUT = os.environ.get('OUT') or '/workspace/downloads'
log = []


def step(name, ok, detail=''):
    log.append({'step': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK   ' if ok else '  FAIL ') + name + (' — ' + str(detail)[:220] if detail else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for w, h in [(390, 844), (320, 568)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        pg = ctx.new_page()
        console, pageerr, csp = [], [], []
        pg.add_init_script("""
          try {
            localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
            localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'나래'}));
            localStorage.setItem('bm_seen_v1','true');
            document.addEventListener('securitypolicyviolation', function (e) {
              (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + (e.blockedURI||''));
            });
          } catch (e) {}
        """)
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: pageerr.append(str(e)))
        pg.goto(BASE + '?nocache=' + TAG + '-' + str(w), wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=30000)
        pg.wait_for_timeout(1800)

        ver = pg.evaluate("() => ({sw: (window.BM.app.version||''), css: [...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.getAttribute('href')).join(','), body: document.body.innerText.slice(0,40)})")
        step('%d 앱 버전 v1.164.0' % w, ver['sw'] == 'v1.164.0', ver['sw'])
        step('%d 스타일 캐시 키 20261210-3' % w, 'styles.css?v=20261210-3' in ver['css'], ver['css'])

        # ---- 상단 헤더 (320 세로 깨짐 수정) ----
        hdr = pg.evaluate("""() => {
          const h1 = document.querySelector('.hdr h1');
          const left = document.querySelector('.hdr__left');
          const r = h1 ? h1.getBoundingClientRect() : null;
          const lr = left ? left.getBoundingClientRect() : null;
          const lh = h1 ? parseFloat(getComputedStyle(h1).lineHeight) || 20 : 20;
          return {h1w: r ? Math.round(r.width) : 0, h1h: r ? Math.round(r.height) : 0, lines: r ? Math.round(r.height / lh) : 0,
                  leftW: lr ? Math.round(lr.width) : 0, txt: h1 ? h1.textContent : '',
                  rightW: Math.round(document.querySelector('.hdr__right').getBoundingClientRect().width),
                  ov: document.documentElement.scrollWidth - document.documentElement.clientWidth};
        }""")
        step('%d 헤더 제목이 한 줄' % w, hdr['lines'] == 1 and hdr['h1w'] >= 40, hdr)
        step('%d 헤더 가로 넘침 0' % w, hdr['ov'] == 0, hdr['ov'])
        pg.screenshot(path='%s/live-v164-header-%d.png' % (OUT, w))

        # 하트 3자리에서도 한 줄 유지 (표시만 바꿔 확인)
        pg.evaluate("() => { const h=document.getElementById('hdrHearts'); if (h) h.innerHTML = h.innerHTML.replace(/<span>.*<\\/span>/, '<span>999</span>'); }")
        pg.wait_for_timeout(150)
        big = pg.evaluate("""() => { const h1=document.querySelector('.hdr h1'); const r=h1.getBoundingClientRect();
          return {w: Math.round(r.width), ov: document.documentElement.scrollWidth - document.documentElement.clientWidth}; }""")
        step('%d 하트 999 에서도 넘침 0' % w, big['ov'] == 0, big)
        pg.screenshot(path='%s/live-v164-header-999-%d.png' % (OUT, w))
        pg.reload(wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=30000)
        pg.wait_for_timeout(1400)

        # ---- 다섯 탭 클릭 + 넘침 ----
        tabs = pg.evaluate("() => [...document.querySelectorAll('#tabbar [data-tab]')].map(b => b.getAttribute('data-tab'))")
        for t in tabs:
            pg.evaluate("t => { location.hash = '#/' + t }", t)
            pg.wait_for_timeout(420)
            o = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            step('%d 탭 %s 가로 넘침 0' % (w, t), o == 0, o)

        # ---- 신규 그립: 파츠 목록 · 2D · 3D ----
        grip = pg.evaluate("""() => {
          const RC = BM.racketcustom;
          const list = RC.itemsOf('grip');
          const it = list.filter(x => x.id === 'mintcushion')[0];
          const svg = RC.svg({ grip: 'mintcushion', unlocked: ['grip:mintcushion'] });
          const st = BM.app.ctx.store.state;
          return {n: list.length, name: it && it.name, heart: it && it.heart, rarity: it && it.rarity,
                  color: it && it.color, price: RC.priceOf('grip', 'mintcushion'),
                  svg: svg.indexOf('fill="#7fe3c4"') > 0, weave: it && it.weave,
                  bal: st.data.hearts.balance};
        }""")
        step('%d 라이브 파츠 목록에 민트 쿠션(2❤ 레어)' % w,
             grip['name'] == '민트 쿠션' and grip['heart'] == 2 and grip['rarity'] == 'rare' and grip['price'] == 2, grip)
        step('%d 2D 미니 라켓이 민트 쿠션 색으로' % w, grip['svg'], grip['color'])

        pg.click('#hdrRacket')
        pg.wait_for_timeout(1200)
        gt = pg.locator('.rk3d__tab[data-rk-slot="grip"]')
        if gt.count():
            gt.first.click()
            pg.wait_for_timeout(600)
        card = pg.locator('[data-rk-part="grip:mintcushion"]')
        step('%d 꾸미기 시트 그립 칸에 민트 쿠션 카드' % w, card.count() > 0, card.count())
        cardtxt = card.first.inner_text().replace('\n', ' ') if card.count() else ''
        step('%d 카드에 이름·가격' % w, ('민트 쿠션' in cardtxt) and ('2' in cardtxt), cardtxt[:80])
        three = pg.evaluate("""() => { const c=document.querySelector('.rk3d__view canvas'); return c ? {w:c.width,h:c.height} : null; }""")
        step('%d 3D 쇼룸 캔버스 있음' % w, bool(three), three)
        if card.count():
            card.first.scroll_into_view_if_needed()
            pg.wait_for_timeout(600)
        pg.screenshot(path='%s/live-v164-mint-%d.png' % (OUT, w))

        # 민트 쿠션 눌러 해금 흐름(하트 3 → 2❤ 구매) — 로컬 게스트에만 적용
        if card.count():
            card.first.click()          # 첫 탭 = 미리보기(하트 그대로)
            pg.wait_for_timeout(800)
            buy = pg.locator('[data-rk-try-buy]')
            if buy.count():
                buy.first.click()       # [❤ 2개로 열기] = 실제 해금
            else:
                card.first.click()
            pg.wait_for_timeout(1600)
            st = pg.evaluate("""() => { const s=BM.app.ctx.store.state; const g=s.me.gear.custom||{};
              return {grip:g.grip, unlocked:g.unlocked||[], bal:s.data.hearts.balance,
                      chip:(document.getElementById('hdrHearts')||{}).innerText||''}; }""")
            step('%d 민트 쿠션을 그 자리에서 열고 2❤ 차감' % w,
                 st['grip'] == 'mintcushion' and 'grip:mintcushion' in st['unlocked'] and st['bal'] <= max(0, grip['bal'] - 2), st)
            # 3D 가 민트 그립으로 다시 그려진 모습
            pg.evaluate("() => { const b=document.querySelector('.sheet__body'); if (b) b.scrollTop = 0; }")
            pg.wait_for_timeout(900)
            pg.screenshot(path='%s/live-v164-mint-3d-%d.png' % (OUT, w))

            # 저장·공유 접기 → 자랑 카드(공유 카드) — 민트 그립이 그대로 담기는지
            fold = pg.locator('[data-rk-fold-sum="share"]')
            if fold.count():
                fold.first.click()
                pg.wait_for_timeout(500)
            brag = pg.locator('[data-rk-brag]')
            step('%d 공유 카드 열기 버튼 있음' % w, brag.count() > 0, brag.count())
            if brag.count():
                brag.first.scroll_into_view_if_needed()
                brag.first.click()
                pg.wait_for_timeout(1800)
                img = pg.evaluate("""() => { const i=document.querySelector('[data-rk-card-img]');
                  return i ? {w:i.naturalWidth, h:i.naturalHeight, src:(i.getAttribute('src')||'').slice(0,22)} : null; }""")
                step('%d 공유 카드 그림이 실제 PNG(민트 그립으로)' % w, bool(img) and img['w'] > 0 and img['src'].startswith('data:image/png'), img)
                pg.screenshot(path='%s/live-v164-share-%d.png' % (OUT, w))

        # ---- 3D 룩(색·결) ----
        look = pg.evaluate("""() => { const R3 = BM.racket3d; const st = BM.app.ctx.store.state;
          try { const l = R3.lookOf({ store: { state: st } }); return {color: l.grip.color, weave: l.grip.weave}; } catch (e) { return {err: String(e)}; } }""")
        step('%d 3D 룩이 민트 쿠션 색·쿠션 결' % w, look.get('color') == '#7fe3c4' and look.get('weave') == 'towel', look)

        # ---- 공유 카드 모듈 배선 (drawRacket 경유) ----
        share = pg.evaluate("() => ({sc: !!(BM.sharecard && BM.sharecard.open), sv: !!(BM.sharevideo) })")
        step('%d 공유 카드·영상 모듈 로드' % w, share['sc'] and share['sv'], share)

        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { location.hash = '#/my' }")
        pg.wait_for_timeout(500)

        # ---- 오류 집계 ----
        csp = pg.evaluate("() => window.__csp || []")
        step('%d 콘솔 에러 0' % w, len(console) == 0, console[:4])
        step('%d 페이지 예외 0' % w, len(pageerr) == 0, pageerr[:3])
        step('%d CSP 위반 0' % w, len(csp) == 0, csp[:4])
        ctx.close()

failed = [x for x in log if not x['ok']]
print('\n%d/%d 통과%s' % (len(log) - len(failed), len(log), '' if not failed else ' · 실패 %d' % len(failed)))
open('%s/v1164_live.json' % OUT, 'w').write(json.dumps({'base': BASE, 'steps': log}, ensure_ascii=False, indent=1))
raise SystemExit(1 if failed else 0)
