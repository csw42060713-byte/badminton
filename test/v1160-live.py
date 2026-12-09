#!/usr/bin/env python3
"""bm-v1.160.0 라이브 점검 — 390×844 · 320×568.

  ① 버전 (sw bm-v1.160.0 / app v1.160.0 / REV 1.160.0 / styles.css?v=20261209-4 / TWA 154)
  ② 글쓰기 분류 — 기본은 '분류 · 자유 ▾' 한 줄(칩 7개는 접힘 · aria-expanded=false),
     누르면 7칩이 펼쳐지고(카드 안, 넘침 0) 하나를 고르면 다시 접히며 그 이름이 한 줄에
  ③ 게스트 모집·체육관 후기 — 고르면 그 입력칸이 열리고 카드 밖으로 넘치는 요소 0
  ④ 목록 거르기 — 8칩이 한 줄(두 줄로 접히지 않음) · 고른 칩이 화면 안 · 끝에서만 흐림
  ⑤ 실제로 올리기 — 말머리 '일지'로 올린 글이 그 말머리로 서고, 분류는 자유로 접힘
  ⑥ 다섯 탭 가로 넘침 0 · 콘솔 에러 0 · CSP 위반 0 · 페이지 예외 0

  실행(라이브): LD_LIBRARY_PATH=... python3 test/v1160-live.py
  실행(로컬):   python3 -m http.server 8765 & BASE=http://127.0.0.1:8765/index.html python3 test/v1160-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1160_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1160'
TAG = os.environ.get('TAG') or 'live'
CHECK_VERSION = os.environ.get('CHECK_VERSION', '1') == '1'

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def run(pg, w, h):
    def grab(name):
        path = os.path.join(OUT, '%s-v160-%s-%d.png' % (TAG, name, w))
        try:
            pg.screenshot(path=path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)
            return ''
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(150)
        else:
            break

    pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
    pg.wait_for_timeout(1200)

    # ---------- ② 접힌 기본 상태 ----------
    m0 = pg.evaluate("""() => {
      const h = e => e ? Math.round(e.getBoundingClientRect().height) : -1;
      const bar = document.querySelector('[data-topicfilterbar]');
      const pick = document.querySelector('[data-topics]');
      const card = document.querySelector('.card--composer');
      return {card: h(card), bar: h(bar), barSW: bar.scrollWidth, barCW: bar.clientWidth,
              pickH: h(pick), pickShown: !!(pick && pick.getClientRects().length),
              open: document.querySelector('[data-topicpick]').getAttribute('data-open'),
              aria: document.querySelector('[data-topicpick-toggle]').getAttribute('aria-expanded'),
              toggle: (document.querySelector('[data-topicpick-toggle]') || {}).innerText.replace(/\\s+/g, ' ').trim(),
              chips: pick ? pick.querySelectorAll('.chip').length : 0,
              hintShown: !!document.querySelector('[data-topichint]').getClientRects().length,
              edge: bar.getAttribute('data-edge')};
    }""")
    print('closed', json.dumps(m0, ensure_ascii=False), flush=True)
    check('%d 접힌 기본: 글쓰기 카드 %dpx · 분류 한 줄(%s) · 칩 7개 접힘 · 안내 숨김' % (w, m0['card'], m0['toggle']),
          m0['card'] < 210 and m0['toggle'].startswith('분류') and m0['toggle'].endswith('자유')
          and m0['open'] == 'false' and m0['aria'] == 'false' and not m0['pickShown']
          and not m0['hintShown'] and m0['chips'] == 7, m0)
    check('%d 거르기 바: 두 줄로 접히지 않은 한 줄(높이 %d) · 8칩이 %d→%d 로 밀림' % (w, m0['bar'], m0['barCW'], m0['barSW']),
          m0['bar'] < 56 and m0['barSW'] > m0['barCW'], m0)
    check('%d 거르기 바: 오른쪽에 더 있음(data-edge=%s)' % (w, m0['edge']), m0['edge'] == 'start', m0)
    grab('community')

    # ---------- ② 펼침 ----------
    pg.evaluate("() => document.querySelector('[data-topicpick-toggle]').click()")
    pg.wait_for_timeout(450)
    m1 = pg.evaluate("""() => {
      const h = e => e ? Math.round(e.getBoundingClientRect().height) : -1;
      const host = document.querySelector('[data-topics]');
      const card = document.querySelector('.card--composer').getBoundingClientRect();
      const chips = Array.from(host.querySelectorAll('.chip')).map(c => {
        const b = c.getBoundingClientRect();
        return {t: c.textContent.trim(), h: Math.round(b.height),
                inside: b.left >= card.left - 0.5 && b.right <= card.right + 0.5, y: Math.round(b.y)};
      });
      const outside = Array.from(document.querySelectorAll('.card--composer *')).filter(el => {
        const b = el.getBoundingClientRect();
        return b.width > 0 && (b.right > card.right + 0.5 || b.left < card.left - 0.5);
      }).map(el => (el.className || el.tagName) + ':' + (el.innerText || '').slice(0, 14));
      return {open: document.querySelector('[data-topicpick]').getAttribute('data-open'),
              aria: document.querySelector('[data-topicpick-toggle]').getAttribute('aria-expanded'),
              chips: chips, card: h(document.querySelector('.card--composer')),
              shown: !!host.getClientRects().length,
              hintShown: !!document.querySelector('[data-topichint]').getClientRects().length,
              rows: Array.from(new Set(chips.map(c => c.y))).length,
              outside: outside.slice(0, 6)};
    }""")
    print('open', json.dumps(m1, ensure_ascii=False), flush=True)
    check('%d 펼침: 7칩이 %d줄로 · 모두 카드 안 · 넘침 0 · aria-expanded=true' % (w, m1['rows']),
          m1['open'] == 'true' and m1['aria'] == 'true' and m1['shown'] and len(m1['chips']) == 7
          and all(c['inside'] for c in m1['chips']) and not m1['outside']
          and all(c['h'] >= 40 for c in m1['chips']), m1)
    check('%d 펼침: 말머리 안내 한 줄도 함께 선다' % w, m1['hintShown'], m1)
    grab('open')

    # ---------- ③ 게스트 모집 ----------
    pg.evaluate("() => { const c = document.querySelector('[data-topic=\"게스트 모집\"]'); if (c) c.click(); }")
    pg.wait_for_timeout(700)
    m2 = pg.evaluate("""() => {
      const h = e => e ? Math.round(e.getBoundingClientRect().height) : -1;
      const card = document.querySelector('.card--composer').getBoundingClientRect();
      const vf = document.querySelector('[data-viteform]');
      const gf = document.querySelector('[data-gymform]');
      const outside = Array.from(document.querySelectorAll('.card--composer *')).filter(el => {
        const b = el.getBoundingClientRect();
        return b.width > 0 && (b.right > card.right + 0.5 || b.left < card.left - 0.5);
      }).map(el => (el.className || el.tagName) + ':' + (el.innerText || '').slice(0, 14));
      return {open: document.querySelector('[data-topicpick]').getAttribute('data-open'),
              now: document.querySelector('[data-topicpick-now]').textContent,
              set: document.querySelector('[data-topicpick-toggle]').className.indexOf('is-set') >= 0,
              vite: vf ? {hidden: vf.hidden, h: h(vf)} : null,
              gym: gf ? gf.hidden : null, outside: outside.slice(0, 6)};
    }""")
    print('guest', json.dumps(m2, ensure_ascii=False), flush=True)
    check('%d 게스트 모집: 고르면 다시 접히고 한 줄에 이름 · 모집 칸 열림 · 넘침 0' % w,
          m2['open'] == 'false' and m2['now'] == '게스트 모집' and m2['set']
          and m2['vite'] and not m2['vite']['hidden'] and m2['vite']['h'] > 100
          and m2['gym'] is True and not m2['outside'], m2)
    grab('guest')

    # ---------- ③ 체육관 후기 ----------
    pg.evaluate("() => document.querySelector('[data-topicpick-toggle]').click()")
    pg.wait_for_timeout(400)
    pg.evaluate("() => { const c = document.querySelector('[data-topic=\"체육관 후기\"]'); if (c) c.click(); }")
    pg.wait_for_timeout(700)
    m3 = pg.evaluate("""() => {
      const h = e => e ? Math.round(e.getBoundingClientRect().height) : -1;
      const card = document.querySelector('.card--composer').getBoundingClientRect();
      const vf = document.querySelector('[data-viteform]');
      const gf = document.querySelector('[data-gymform]');
      const outside = Array.from(document.querySelectorAll('.card--composer *')).filter(el => {
        const b = el.getBoundingClientRect();
        return b.width > 0 && (b.right > card.right + 0.5 || b.left < card.left - 0.5);
      }).map(el => (el.className || el.tagName) + ':' + (el.innerText || '').slice(0, 14));
      return {now: document.querySelector('[data-topicpick-now]').textContent,
              vite: vf ? vf.hidden : null,
              gym: gf ? {hidden: gf.hidden, h: h(gf)} : null, outside: outside.slice(0, 6)};
    }""")
    print('gym', json.dumps(m3, ensure_ascii=False), flush=True)
    check('%d 체육관 후기: 이름표 · 후기 칸 열림 · 모집 칸 닫힘 · 넘침 0' % w,
          m3['now'].endswith('체육관 후기') and m3['gym'] and not m3['gym']['hidden']
          and m3['gym']['h'] > 100 and m3['vite'] is True and not m3['outside'], m3)
    grab('gym')

    # 자유로 되돌리기
    pg.evaluate("() => document.querySelector('[data-topicpick-toggle]').click()")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { const c = document.querySelector('[data-topic=\"자유\"]'); if (c) c.click(); }")
    pg.wait_for_timeout(500)

    # ---------- ④ 거르기 ----------
    worst = []
    for tag in ['일지', '전체', '게스트 모집']:
        pg.evaluate("""(tag) => {
          const bar = document.querySelector('[data-topicfilterbar]');
          const chip = Array.from(bar.querySelectorAll('.chip')).find(c => c.getAttribute('data-topicfilter') === tag);
          if (chip) chip.click();
        }""", tag)
        pg.wait_for_timeout(700)
        m = pg.evaluate("""() => {
          const bar = document.querySelector('[data-topicfilterbar]');
          const chip = Array.from(bar.querySelectorAll('.chip')).find(c => c.classList.contains('is-on'));
          const hr = bar.getBoundingClientRect(), cr = chip ? chip.getBoundingClientRect() : null;
          return {tag: bar.getAttribute('data-tag'), edge: bar.getAttribute('data-edge'),
                  left: Math.round(bar.scrollLeft), max: bar.scrollWidth - bar.clientWidth,
                  on: chip ? chip.getAttribute('data-topicfilter') : null,
                  inside: cr ? (cr.left >= hr.left - 1.5 && cr.right <= hr.right + 1.5) : false,
                  height: Math.round(hr.height)};
        }""")
        print('filter', tag, json.dumps(m, ensure_ascii=False), flush=True)
        worst.append(m)
        check('%d 거르기 ‘%s’: 고른 칩이 화면 안(한 줄 높이 %d)' % (w, tag, m['height']),
              m['tag'] == tag and m['on'] == tag and m['inside'] and m['height'] < 56, m)
        if tag == '일지':
            grab('filter')

    check('%d 거르기: 끝까지 보면 흐림이 사라진다' % w, worst[0]['edge'] == 'end', worst[0])

    # ---------- ⑤ 실제로 올리기 ----------
    pg.evaluate("""() => {
      const bar = document.querySelector('[data-topicfilterbar]');
      const chip = Array.from(bar.querySelectorAll('.chip')).find(c => c.getAttribute('data-topicfilter') === '전체');
      if (chip) chip.click();
      document.querySelector('[data-topicpick-toggle]').click();
    }""")
    pg.wait_for_timeout(400)
    pg.evaluate("() => { const c = document.querySelector('[data-topic=\"일지\"]'); if (c) c.click(); }")
    pg.wait_for_timeout(400)
    before = pg.evaluate("() => document.querySelectorAll('[data-post]').length")
    pg.evaluate("""() => {
      const ta = document.querySelector('[data-composer]');
      ta.focus();
      ta.value = 'v1.160 선택창 단순화 확인 글';
      ta.dispatchEvent(new Event('input', {bubbles: true}));
    }""")
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.querySelector('[data-act=\"post\"]').click()")
    pg.wait_for_timeout(1600)
    m5 = pg.evaluate("""() => {
      const posts = Array.from(document.querySelectorAll('[data-post]'));
      const first = posts[0];
      return {count: posts.length,
              topic: first ? (first.querySelector('.post__topic') || {}).textContent : '',
              text: first ? (first.innerText || '').slice(0, 40) : '',
              open: document.querySelector('[data-topicpick]').getAttribute('data-open'),
              now: document.querySelector('[data-topicpick-now]').textContent};
    }""")
    print('post', json.dumps(m5, ensure_ascii=False), flush=True)
    check('%d 올리기: 고른 말머리(일지)로 글 1건 + 분류는 자유로 접힘' % w,
          m5['count'] == before + 1 and '일지' in (m5['topic'] or '')
          and 'v1.160' in (m5['text'] or '') and m5['open'] == 'false' and m5['now'] == '자유', m5)
    grab('posted')

    # ---------- ⑥ 다섯 탭 가로 넘침 ----------
    worst_tab = {}
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.evaluate("(t) => BM.app.ctx.actions.setTab(t)", tab)
        pg.wait_for_timeout(500)
        worst_tab[tab] = overflow()
    print('overflow', worst_tab, flush=True)
    check('%d 다섯 탭 가로 넘침 0' % w, all(v == 0 for v in worst_tab.values()), worst_tab)
    pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
    pg.wait_for_timeout(500)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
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
            check('%d 버전 bm-v1.160.0 / v1.160.0 / REV 1.160.0 / v=20261209-4' % w,
                  ver.get('sw') == 'bm-v1.160.0' and ver.get('app') == 'v1.160.0'
                  and ver.get('rev') == '1.160.0' and 'styles.css?v=20261209-4' in (ver.get('css') or ''), ver)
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
path = os.path.join(OUT, 'v1160_%s.json' % TAG)
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 확인 통과 · 저장 %s' % (okn, total, path), flush=True)
