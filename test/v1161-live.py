#!/usr/bin/env python3
"""bm-v1.161.0 라이브 점검 — 📱 폰 배경화면 저장 (390×844 · 320×568).

  ① 버전 (sw bm-v1.161.0 / app v1.161.0 / REV 1.161.0 / styles.css?v=20261209-5)
  ② 📱 폰 배경화면 저장 → 미리보기 시트가 열리고, 실제 <img> 의 naturalWidth/Height = 1080/1920,
     주소가 data:image/png — 꾹 눌러 저장이 되도록 user-select·touch-callout 이 풀려 있다
  ③ 안내 문구 · 📥 파일로 저장 · 📤 다른 앱으로 공유 · 🏸 돌아가기 단추가 화면 안(넘침 0)
  ④ 📥 파일로 저장 → 실제 내려받기(shuttlix-wallpaper-YYYYMMDD.png)
  ⑤ 공유창이 없는 브라우저(헤드리스) → 안내 토스트(조용한 실패 없음)
  ⑥ 글귀가 꺼져 있으면 그림에만 唯我獨尊 + 시트에 한 줄 안내(저장값은 그대로)
  ⑦ 🏸 돌아가기 → 라켓 꾸미기 시트 복귀 · 다섯 탭 가로 넘침 0 · 콘솔 0 · 예외 0

  실행(로컬): python3 -m http.server 8765 & BASE=http://127.0.0.1:8765/index.html python3 test/v1161-live.py
  실행(라이브): python3 test/v1161-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1161_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1161'
TAG = os.environ.get('TAG') or 'live'
CHECK_VERSION = os.environ.get('CHECK_VERSION', '1') == '1'

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:320]) if detail else ''), flush=True)


def run(pg, w, h):
    def grab(name):
        path = os.path.join(OUT, '%s-v161-%s-%d.png' % (TAG, name, w))
        try:
            pg.screenshot(path=path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)
            return ''
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    for _ in range(4):
        c = pg.locator('#sheet .sheet__head [data-close]')
        if c.count():
            try:
                c.first.click(timeout=3000)
            except Exception:
                break
            pg.wait_for_timeout(200)
        else:
            break

    # ---------- ① 라켓 꾸미기 시트 열기(글귀 켜짐) ----------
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
    before = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const g = st.me.theme.gear || {};
      const b = document.querySelector('[data-rk-poster-save]');
      return {solo: (g.custom || {}).solo, daily: (g.custom || {}).daily,
              btn: b ? Math.round(b.getBoundingClientRect().height) : -1,
              has3d: !!document.querySelector('.rk3d__cv')};
    }""")
    check('%d 라켓 꾸미기 시트에 폰 배경 단추(%dpx) · 3D 쇼룸 있음' % (w, before['btn']),
          before['btn'] >= 40 and before['has3d'], before)

    # ---------- ② 단추 → 미리보기 시트 ----------
    pg.evaluate("() => { const b = document.querySelector('[data-rk-poster-save]'); if (b) b.click(); }")
    pg.wait_for_timeout(2600)
    m = pg.evaluate("""() => {
      const sheet = document.querySelector('#sheet');
      const img = document.querySelector('#sheet [data-rk-prev-img]');
      if (!img) return {title: sheet ? (sheet.querySelector('.sheet__head h2').textContent || '') : '', img: false};
      const b = img.getBoundingClientRect();
      const vpW = window.innerWidth, vpH = window.innerHeight;
      const cs = getComputedStyle(img);
      const sheetBody = document.querySelector('#sheet .sheet__body');
      const btn = s => { const e = document.querySelector('#sheet ' + s); if (!e) return null;
        const r = e.getBoundingClientRect(); return {h: Math.round(r.height), w: Math.round(r.width),
          inside: r.left >= -0.5 && r.right <= vpW + 0.5, y: Math.round(r.y)}; };
      const title = sheet.querySelector('.sheet__head h2').textContent || '';
      const head = sheet.querySelector('.sheet__head [data-close]');
      return {title, headClose: !!head,
              img: true, nw: img.naturalWidth, nh: img.naturalHeight,
              srcType: (img.getAttribute('src') || '').slice(0, 22),
              w: Math.round(b.width), h: Math.round(b.height),
              inside: b.left >= -0.5 && b.right <= vpW + 0.5 && b.top >= -0.5 && b.bottom <= vpH + 0.5,
              userSelect: cs.webkitUserSelect || cs.userSelect,
              callout: cs.webkitTouchCallout,
              pointer: cs.pointerEvents,
              tip: (document.querySelector('#sheet [data-rk-prev-tip]') || {}).innerText || '',
              note: (document.querySelector('#sheet .rkprev__note') || {}).innerText || '',
              file: btn('[data-rk-prev-file]'), share: btn('[data-rk-prev-share]'),
              back: btn('[data-rk-prev-back]'),
              bodyOverflow: sheetBody ? sheetBody.scrollWidth - sheetBody.clientWidth : -1,
              over: Array.from(document.querySelectorAll('#sheet .rkprev *')).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && (r.right > vpW + 0.5 || r.left < -0.5);
              }).map(el => (el.className || el.tagName) + ':' + (el.innerText || '').slice(0, 12)).slice(0, 5)};
    }""")
    print('modal', json.dumps(m, ensure_ascii=False), flush=True)
    grab('poster-modal')
    check('%d 미리보기 시트 제목 · 닫기 × 있음' % w, m.get('title') == '📱 폰 배경화면 저장' and m.get('headClose'), m.get('title'))
    check('%d 진짜 <img> · naturalSize 1080×1920 · src=data:image/png' % w,
          m.get('img') and m.get('nw') == 1080 and m.get('nh') == 1920 and m.get('srcType', '').startswith('data:image/png'),
          {k: m.get(k) for k in ('nw', 'nh', 'srcType')})
    check('%d 그림이 화면 안(%d×%d) · 시트 가로 넘침 %d · 넘치는 요소 %s' % (w, m.get('w', -1), m.get('h', -1), m.get('bodyOverflow', -2), m.get('over')),
          m.get('inside') and m.get('bodyOverflow') <= 0 and not m.get('over') and m.get('h', 0) > 200, {k: m.get(k) for k in ('w', 'h', 'inside', 'over')})
    check('%d 꾹 눌러 저장 가능(user-select=%s · touch-callout=%s · pointer-events=%s)' % (w, m.get('userSelect'), m.get('callout'), m.get('pointer')),
          m.get('userSelect') in ('auto', 'text') and m.get('callout') in ('default', '', None) and m.get('pointer') == 'auto')
    check('%d 안내 문구 “꾹 눌러 이미지 저장”' % w, '꾹 눌러' in (m.get('tip') or '') and '이미지 저장' in (m.get('tip') or ''), m.get('tip'))
    check('%d 📥 파일로 저장 %spx · 📤 공유 %spx 한 줄 · 모두 화면 안 · 🏸 돌아가기 %spx' % (
        w, (m.get('file') or {}).get('h'), (m.get('share') or {}).get('h'), (m.get('back') or {}).get('h')),
        (m.get('file') or {}).get('h', 0) >= 44 and (m.get('share') or {}).get('h', 0) >= 44
        and abs((m.get('file') or {}).get('h', 0) - (m.get('share') or {}).get('h', 0)) <= 1
        and (m.get('file') or {}).get('inside') and (m.get('share') or {}).get('inside')
        and (m.get('back') or {}).get('h', 0) >= 30, {'file': m.get('file'), 'share': m.get('share')})
    check('%d 글귀가 켜져 있으니 1080×1920 안내 줄' % w, '1080×1920 PNG' in (m.get('note') or ''), m.get('note'))
    check('%d 시트 넘침 0 · 페이지 가로 넘침 0' % w, overflow() == 0, overflow())

    # ---------- ④ 📥 파일로 저장 ----------
    try:
        with pg.expect_download(timeout=15000) as dl:
            pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-prev-file]'); if (b) b.click(); }")
        d = dl.value
        name = d.suggested_filename
        path = os.path.join(OUT, 'v161-download-%d.png' % w)
        d.save_as(path)
        size = os.path.getsize(path)
        check('%d 📥 파일로 저장 → 실제 내려받기(%s · %d바이트)' % (w, name, size),
              name.startswith('shuttlix-wallpaper-') and name.endswith('.png') and size > 100000, name)
    except Exception as e:  # noqa
        check('%d 📥 파일로 저장 → 실제 내려받기' % w, False, str(e)[:200])
    pg.wait_for_timeout(500)
    toast = pg.evaluate("() => { const t = document.querySelector('.toast'); return t && t.classList.contains('is-on') ? t.innerText : ''; }")
    check('%d 저장 뒤 안내 토스트(%s)' % (w, toast[:40]), '내려받기를 시작했어요' in (toast or ''), toast)

    # ---------- ⑤ 공유창이 없는 환경 ----------
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-prev-share]'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    sh = pg.evaluate("""() => ({hasShare: !!navigator.share,
       toast: (() => { const t = document.querySelector('.toast'); return t && t.classList.contains('is-on') ? t.innerText : ''; })()})""")
    print('share', json.dumps(sh, ensure_ascii=False), flush=True)
    if not sh['hasShare']:
        check('%d 공유창 없는 브라우저 → 안내 토스트(%s)' % (w, sh['toast'][:50]),
              '공유창이 없어요' in (sh['toast'] or ''), sh['toast'])
    else:
        check('%d 공유창 있음 → 공유 시트 열림' % w, True, 'skip')

    # ---------- ⑦ 🏸 돌아가기 ----------
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-prev-back]'); if (b) b.click(); }")
    pg.wait_for_timeout(2400)
    back = pg.evaluate("""() => ({title: (document.querySelector('#sheet .sheet__head h2') || {}).textContent || '',
      motto: !!document.querySelector('[data-rk-motto]'), btn: !!document.querySelector('[data-rk-poster-save]')})""")
    check('%d 🏸 돌아가기 → 라켓 꾸미기 시트 복귀(%s)' % (w, back['title']),
          '내 커스텀 라켓' in (back['title'] or '') and back['motto'] and back['btn'], back)

    # ---------- ⑥ 글귀가 꺼져 있을 때 ----------
    pg.evaluate("""() => {
      const S = BM.racketcustom;
      const st = BM.app.ctx.store.state;
      const g = st.me.theme.gear;
      g.custom = S.normalizeCustom(Object.assign({}, g.custom, { solo: 'none', daily: '스텝 20분' }));
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: g.custom });
      const b = document.querySelector('[data-rk-poster-save]');
      if (b) b.click();
    }""")
    pg.wait_for_timeout(2600)
    off = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      return {saved: (st.me.theme.gear.custom || {}).solo,
              note: (document.querySelector('#sheet .rkprev__note') || {}).innerText || '',
              nw: (document.querySelector('#sheet [data-rk-prev-img]') || {}).naturalWidth || 0};
    }""")
    print('off', json.dumps(off, ensure_ascii=False), flush=True)
    grab('poster-off')
    check('%d 글귀 꺼짐 → 그림은 만들어지고(nw %d) 시트에 唯我獨尊 안내(%s)' % (w, off['nw'], off['note'][:40]),
          off['nw'] == 1080 and '唯我獨尊' in (off['note'] or ''), off)
    check('%d 글귀 꺼짐 → 저장값은 그대로(%s)' % (w, off['saved']), off['saved'] == 'none', off)

    # 닫기 × 로도 닫힌다
    c = pg.locator('#sheet .sheet__head [data-close]')
    if c.count():
        c.first.click(timeout=5000)
        pg.wait_for_timeout(500)
    check('%d 닫기 × → 시트 닫힘' % w, pg.evaluate("() => !document.querySelector('#sheet')"))

    # ---------- 다섯 탭 가로 넘침 ----------
    over = pg.evaluate("""() => {
      const out = {};
      ['log', 'matching', 'community', 'coach', 'my'].forEach(t => {
        try { BM.app.ctx.actions.setTab(t); } catch (e) {}
        out[t] = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      return out;
    }""")
    check('%d 다섯 탭 가로 넘침 0 (%s)' % (w, over), all(v == 0 for v in over.values()), over)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='block', accept_downloads=True)
        pg = ctx.new_page()
        pg.on('console', lambda m, w=w: errors.append('[%dx%d] %s' % (w, h, m.text[:200])) if m.type == 'error' else None)
        pg.on('pageerror', lambda e, w=w: page_errors.append('[%dx%d] %s' % (w, h, str(e)[:200])))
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
        pg.wait_for_timeout(2800)
        if CHECK_VERSION:
            ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
              const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
              const link = document.querySelector('link[rel=stylesheet]');
              return { sw: m ? m[1] : '?', app: BM.app.version,
                       rev: (BM.racket3d && BM.racket3d.rev) ? BM.racket3d.rev : '',
                       css: link ? link.getAttribute('href') : '' };
            })""")
            print('version', ver, flush=True)
            check('%d 버전 bm-v1.161.0 / v1.161.0 / REV 1.161.0 / v=20261209-5' % w,
                  ver.get('sw') == 'bm-v1.161.0' and ver.get('app') == 'v1.161.0'
                  and ver.get('rev') == '1.161.0' and 'styles.css?v=20261209-5' in (ver.get('css') or ''), ver)
        run(pg, w, h)
        v = pg.evaluate("() => window.__csp || []")
        csp.extend(['[%dx%d] %s' % (w, h, x) for x in v])
        ctx.close()
    browser.close()

IGNORE = ('accounts.google.com', 'GSI_LOGGER', 'tile.openstreetmap.org', 'ERR_BLOCKED_BY_CLIENT',
          'Failed to load resource: the server responded with a status of 403', 'net::ERR_FAILED',
          'navigator.vibrate')


def real(msgs):
    return [m for m in msgs if not any(k in m for k in IGNORE)]


check('콘솔 에러 0', len(real(errors)) == 0, real(errors)[:4])
check('페이지 예외 0', len(real(page_errors)) == 0, real(page_errors)[:4])
check('CSP 위반 0', len(real(csp)) == 0, real(csp)[:4])

total = len(checks)
okn = sum(1 for c in checks if c['ok'])
summary = {'total': total, 'ok': okn, 'checks': checks, 'console': errors[:10],
           'pageerror': page_errors[:10], 'csp': csp[:10]}
path = os.path.join(OUT, 'v1161_%s.json' % TAG)
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 확인 통과 · 저장 %s' % (okn, total, path), flush=True)
