#!/usr/bin/env python3
"""bm-v1.154.0 점검 — 390×844 · 320×568 · 깃털 아크(2D/3D/공유) · 하트 시트 · 오류 0

  ① 버전 (sw bm-v1.154.0 / app v1.154.0 / REV 1.154.0 / styles.css?v=20261208-1)
  ② 파츠 — 스텐실 9종 · 깃털 아크 2❤ 레어(화이트·라임) · 전체 92품목
  ③ 내 커스텀 라켓 — 스텐실 탭에서 '깃털 아크' 칩이 화면 안에 서고, 눌러 입으면
     미니 라켓 SVG 에 아크 3겹 + 라임 깃꼬리, 3D 쇼룸에도 그려진다
  ④ 공유 카드 — 아크가 카드 안 라켓에 그려진다(라임 픽셀 확인)
  ⑤ 하트 충전 시트 — 출석·광고 줄이 그대로 서고 오류 0
  ⑥ 다섯 탭 가로 넘침 0 · 콘솔 에러 0 · CSP 위반 0 · 페이지 예외 0 (390·320)

  실행(라이브):
    LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu \
    python3 test/v1154-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1154_OUT') or '/workspace/downloads'
BASE = os.environ.get('V1154_BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1154'

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


def lime_pixels(png, box=None):
    """PNG 안의 라임(#c6f24e 계열) 픽셀 수 — 깃꼬리가 실제로 그려졌는지."""
    try:
        from PIL import Image
    except Exception:
        return -1
    try:
        im = Image.open(png).convert('RGB')
        if box:
            im = im.crop(box)
        n = 0
        for r, g, b in im.getdata():
            if g > 150 and r > 110 and r < 230 and b < 150 and g - b > 60:
                n += 1
        return n
    except Exception as e:  # noqa
        print('  lime scan fail', e, flush=True)
        return -1


def run(pg, w, h, tag):
    def grab(name, clip=None):
        path = os.path.join(OUT, 'live-v154-%s-%d.png' % (name, w))
        try:
            pg.screenshot(path=path, clip=clip) if clip else pg.screenshot(path=path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)
            return ''
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    # ---------- ① 버전 ----------
    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      const link = document.querySelector('link[rel=stylesheet]');
      return { sw: m ? m[1] : '?', app: BM.app.version,
               rev: (BM.racket3d && BM.racket3d.rev) ? BM.racket3d.rev : '',
               css: link ? link.getAttribute('href') : '' };
    })""")
    print('version', ver, flush=True)
    check('%d 버전 bm-v1.154.0 / v1.154.0 / REV 1.154.0 / v=20261208-1' % w,
          ver.get('sw') == 'bm-v1.154.0' and ver.get('app') == 'v1.154.0'
          and ver.get('rev') == '1.154.0' and 'styles.css?v=20261208-1' in (ver.get('css') or ''), ver)

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(180)
        else:
            break

    # ---------- ② 파츠 ----------
    parts = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const it = R.itemOf('stencil', 'feather');
      let total = 0; Object.keys(R.PARTS).forEach(k => total += R.PARTS[k].items.length);
      total += Object.keys(R.BODIES).length;
      return { count: R.itemsOf('stencil').length, total: total,
               it: it ? { name: it.name, heart: R.priceOf('stencil', it.id), rarity: it.rarity,
                          color: it.color, color2: it.color2 } : null };
    }""")
    print('parts', parts, flush=True)
    check('%d 파츠: 스텐실 9종 · 깃털 아크 2❤ 레어(화이트·라임) · 전체 92품목' % w,
          parts['count'] == 9 and parts['total'] == 92 and parts['it']
          and parts['it']['name'] == '깃털 아크' and parts['it']['heart'] == 2
          and parts['it']['rarity'] == 'rare' and parts['it']['color'] == '#f3f7ef'
          and parts['it']['color2'] == '#c6f24e', parts)

    # ---------- ③ 내 커스텀 라켓 ----------
    pg.evaluate("""() => {
      const R = BM.racketcustom;
      const c = R.normalizeCustom({ body:'power77', frame:'matte', string:'white', grip:'black',
        stencil:'feather', charm:'none', effect:'none',
        unlocked:['stencil:feather','string:white'] });
      const st = BM.app.ctx.store.state;
      try { BM.app.ctx.store.actions.setGear({ custom: c }); } catch (e) {}
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
      st.me.gears = [st.me.gear].concat((st.me.gears || []).slice(1));
      R.openSheet(BM.app.ctx);
    }""")
    pg.wait_for_timeout(1800)
    tabbed = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const tab = s && s.querySelector('[data-rk-slot="stencil"]');
      if (tab) tab.click();
      return !!tab;
    }""")
    pg.wait_for_timeout(500)
    pg.evaluate("""() => {
      const chip = document.querySelector('#sheet [data-rk-part][data-rk-id="feather"]');
      if (chip) chip.scrollIntoView({block:'center'});
    }""")
    pg.wait_for_timeout(500)
    chip = pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part][data-rk-id="feather"]');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { text: (c.innerText || '').replace(/\\s+/g,' ').trim(), pressed: c.getAttribute('aria-pressed'),
               y: Math.round(r.y), bottom: Math.round(r.bottom), vh: innerHeight };
    }""")
    print('chip', chip, flush=True)
    check('%d 스텐실 탭에 깃털 아크 칩이 화면 안에 선다' % w,
          tabbed and bool(chip) and '깃털 아크' in (chip or {}).get('text', '')
          and chip['y'] > 0 and chip['bottom'] <= chip['vh'], chip)
    card = grab('feather-chip')

    pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part][data-rk-id="feather"]');
      if (c) c.click();
    }""")
    pg.wait_for_timeout(1200)
    worn = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const c = BM.racketcustom.customOf(st.me);
      const svg = BM.racketcustom.svg(c);
      const arcs = (svg.match(/<path d="M[\\d.]+ [\\d.]+Q/g) || []).length;
      const lime = (svg.match(/stroke="#c6f24e"/g) || []).length;
      const on = document.querySelector('#sheet [data-rk-part][data-rk-id="feather"]');
      return { stencil: c.stencil, arcs: arcs, lime: lime,
               pressed: on ? on.getAttribute('aria-pressed') : '' };
    }""")
    print('worn', worn, flush=True)
    check('%d 깃털 아크를 눌러 입으면 미니 라켓에 아크 3겹 + 라임 깃꼬리' % w,
          worn['stencil'] == 'feather' and worn['arcs'] >= 3 and worn['lime'] >= 6
          and worn['pressed'] == 'true', worn)
    grab('feather-sheet')

    # 3D 쇼룸 — 캔버스가 실제로 그려지는지(픽셀 분산) + 라임 픽스처
    d3 = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const cv = s && s.querySelector('canvas');
      if (!cv) return null;
      const r = cv.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
               kind: BM.racketcustom._last3d ? 'mounted' : 'none' };
    }""")
    print('3d', d3, flush=True)
    check('%d 3D 쇼룸 캔버스가 서 있다' % w, bool(d3) and d3['w'] > 40 and d3['h'] > 40, d3)
    if d3:
        shot3d = grab('3d-feather')
        if shot3d:
            n = lime_pixels(shot3d)
            check('%d 3D 쇼룸에 라임 깃꼬리 픽셀이 보인다' % w, n > 0, n)

    # ---------- ④ 공유 카드 ----------
    pg.evaluate("""() => {
      if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet();
      const st = BM.app.ctx.store.state;
      const U = BM.util;
      st.drafts.log.date = U.ymd();
      st.drafts.log.minutes = 70; st.drafts.log.cond = 7;
      st.drafts.log.done = ['스매시','풋워크']; st.drafts.log.games = [{a:21,b:18},{a:19,b:21},{a:21,b:15}];
      try { BM.app.ctx.store.actions.saveLog({}); } catch (e) {}
    }""")
    pg.wait_for_timeout(700)
    pg.evaluate("() => { BM.sharecard.open(BM.app.ctx); }")
    pg.wait_for_timeout(2200)
    cardinfo = pg.evaluate("""() => {
      const cv = document.querySelector('#sheet .sc__canvas');
      if (!cv) return null;
      const r = cv.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
               tag: cv.tagName };
    }""")
    print('share card', cardinfo, flush=True)
    check('%d 공유 카드 캔버스가 선다' % w, bool(cardinfo) and cardinfo['w'] > 100, cardinfo)
    if cardinfo:
        shot = grab('share')
        if shot:
            n = lime_pixels(shot)
            check('%d 공유 카드에 라임 깃꼬리가 그려진다' % w, n > 0, n)

    # ---------- ⑤ 하트 시트 ----------
    pg.evaluate("""() => {
      if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet();
      BM.ads.openHeartSheet(BM.app.ctx, { need: 2, title: '하트 충전' });
    }""")
    pg.wait_for_timeout(900)
    heart = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      if (!s) return null;
      const rows = [].map.call(s.querySelectorAll('.charge__row .charge__t'), e => (e.innerText||'').trim());
      const alt = s.querySelector('[data-alt-earn]');
      const adRow = s.querySelector('[data-ad-row]');
      return { rows: rows, alt: !!alt, adDisabled: adRow ? adRow.disabled : null,
               sheet: (s.innerText||'').replace(/\\s+/g,' ').slice(0, 120) };
    }""")
    print('heart', heart, flush=True)
    check('%d 하트 시트에 출석·광고 줄이 서고 오류 없이 열린다' % w,
          bool(heart) and '출석 체크' in heart['rows'] and '광고 보고 받기' in heart['rows'], heart)
    grab('heart')
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(300)

    # ---------- ⑥ 다섯 탭 가로 넘침 ----------
    worst = {}
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.evaluate("(t) => { BM.app.ctx.store.state.ui.tab = t; BM.app.repaint(); }", tab)
        pg.wait_for_timeout(500)
        worst[tab] = overflow()
    print('overflow', worst, flush=True)
    check('%d 다섯 탭 가로 넘침 0' % w, all(v == 0 for v in worst.values()), worst)
    grab('my-tab')


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('[%dx%d] %s' % (w, h, m.text)) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: page_errors.append('[%dx%d] %s' % (w, h, str(e))))
        pg.add_init_script("""
          window.__csp = [];
          document.addEventListener('securitypolicyviolation', function (e) {
            window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
          });
          try {
            localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
            localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우'}));
            localStorage.setItem('bm_seen_v1', 'true');
          } catch (e) {}
        """)
        pg.goto(BASE, wait_until='load')
        pg.wait_for_timeout(2600)
        run(pg, w, h, 'live')
        v = pg.evaluate("() => window.__csp || []")
        csp.extend(['[%dx%d] %s' % (w, h, x) for x in v])
        ctx.close()
    browser.close()

check('콘솔 에러 0', len(errors) == 0, errors[:4])
check('페이지 예외 0', len(page_errors) == 0, page_errors[:4])
check('CSP 위반 0', len(csp) == 0, csp[:4])

total = len(checks)
okn = sum(1 for c in checks if c['ok'])
summary = {'total': total, 'ok': okn, 'checks': checks,
           'console': errors[:10], 'pageerror': page_errors[:10], 'csp': csp[:10]}
path = os.path.join(OUT, 'v1154_live.json')
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과 · 저장 %s' % (okn, total, path), flush=True)
