#!/usr/bin/env python3
"""bm-v1.151.0 점검 — 경기 사이 회복·보충 · 발목 균형 3단계

  · 로컬(기본): 저장소를 127.0.0.1 로 띄워 진짜 앱(index.html)을 local 모드로 엽니다.
  · 라이브: V1151_BASE=https://csw42060713-byte.github.io/badminton/?nocache=1151 로 같은 점검.
  · 390×844 · 320×568 두 폭에서 카드·접기·가로 넘침·콘솔 에러 0 확인.
  실행: LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/local-v1151.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('V1151_OUT') or '/workspace/downloads'
PORT = int(os.environ.get('V1151_PORT') or '8971')
BASE = os.environ.get('V1151_BASE') or ('http://127.0.0.1:%d/' % PORT)

checks, errs, csp = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


httpd = None
if not os.environ.get('V1151_BASE'):
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()

    def on_console(m):
        if m.type != 'error':
            return
        if 'Content Security Policy' in m.text:
            csp.append(m.text[:200])
        else:
            errs.append(m.text[:300])
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.add_init_script("""
      try {
        localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
        localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우'}));
        localStorage.setItem('bm_seen_v1', 'true');
      } catch (e) {}
    """)
    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(2800)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click(); pg.wait_for_timeout(150)
        else:
            break

    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version, rev: BM.racket3d && BM.racket3d.rev ? BM.racket3d.rev : '' };
    })""")
    print('version', ver, flush=True)
    check('버전 bm-v1.151.0 / v1.151.0 / REV 1.151.0',
          ver.get('sw') == 'bm-v1.151.0' and ver.get('app') == 'v1.151.0' and ver.get('rev') == '1.151.0', ver)

    # ---------------- ① 2경기 일지 저장 → '오늘 컨디션 케어' 안의 경기 사이 카드 ----------------
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.drafts.log = Object.assign({}, st.drafts.log, {
        cond: 6, intensity: 7, minutes: 100, done: ['스트록'],
        games: [{ a: 21, b: 17 }, { a: 19, b: 21 }], pain: [], weakness: ['드라이브'], note: ''
      });
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    pg.evaluate("""() => {
      const b = document.querySelector('[data-act="save-log"]');
      if (b) b.click();
    }""")
    pg.wait_for_timeout(1600)

    fold = pg.evaluate("""() => {
      const f = document.querySelector('#main [data-fold="state"]');
      if (!f) return null;
      const sum = f.querySelector('.fold__sum');
      const bt = f.querySelector('[data-between]');
      return {
        summary: sum ? (sum.textContent || '').replace(/\\s+/g, ' ').trim() : '',
        hasBetween: !!bt,
        level: bt ? bt.getAttribute('data-between') : '',
        title: bt ? (bt.querySelector('.planbox__t') || {}).textContent || '' : '',
        text: bt ? (bt.textContent || '').replace(/\\s+/g, ' ').trim() : '',
        folds: document.querySelectorAll('#main [data-fold="state"]').length
      };
    }""")
    print('between fold', json.dumps(fold, ensure_ascii=False)[:500], flush=True)
    check('저장 뒤 오늘 컨디션 케어 접기에 경기 사이 카드', bool(fold) and fold['hasBetween'] and fold['level'] == 'multi', fold)
    check('접기 요약에 경기 사이', bool(fold) and '경기 사이' in fold['summary'], (fold or {}).get('summary'))
    check('카드 제목 · 단계 문구', bool(fold) and '경기 사이 회복·보충' in fold['title']
          and '다리 올리고 10분' in fold['text'] and '바나나' in fold['text'], (fold or {}).get('text', '')[:160])

    if fold and fold['hasBetween']:
        pg.evaluate("""() => { const f = document.querySelector('#main [data-fold="state"]'); if (f) f.open = true; }""")
        pg.wait_for_timeout(350)
        pg.locator('#main [data-fold="state"]').first.scroll_into_view_if_needed()
        pg.wait_for_timeout(250)
        pg.screenshot(path=os.path.join(OUT, 'live-v151-between.png'))
        check('390 카드 캡처', True, 'downloads/live-v151-between.png')

    ov = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check('390 가로 넘침 0', ov <= 1, ov)

    # ---------------- ② 발목 통증 → 관절 보호 접기 안의 균형 카드 ----------------
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const draft = { date: BM.util.ymd(), cond: 6, intensity: 5, minutes: 60, done: [], games: [],
        pain: ['발목'], weakness: [], note: '오늘 발목을 접질렸어요' };
      st.analysis = BM.ai.analyze({ draft: draft, records: (st.data && st.data.records) || [],
        level: (st.me && st.me.level) || 'C조', discipline: '복식', nick: '승우' });
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    ak = pg.evaluate("""() => {
      const f = document.querySelector('#main [data-fold="guard"]');
      if (!f) return null;
      const a = f.querySelector('[data-ankle]');
      return {
        hasGuard: true,
        hasAnkle: !!a,
        level: a ? a.getAttribute('data-ankle') : '',
        text: a ? (a.textContent || '').replace(/\\s+/g, ' ').trim() : '',
        summary: (f.querySelector('.fold__sum') || {}).textContent || ''
      };
    }""")
    print('ankle block', json.dumps(ak, ensure_ascii=False)[:500], flush=True)
    check('관절 보호 접기 안에 발목 균형 카드(통증)', bool(ak) and ak['hasAnkle'] and ak['level'] == 'pain', ak)
    check('발목 카드 문구 · 4단계', bool(ak) and '발목 다시 접질리지 않게' in ak['text']
          and '한 발 서기 30초' in ak['text'] and '밴드로 발목 바깥으로' in ak['text'], (ak or {}).get('text', '')[:160])
    check('관절 보호 요약에 발목 균형', bool(ak) and '발목 균형' in ak['summary'], (ak or {}).get('summary'))

    if ak and ak['hasAnkle']:
        pg.evaluate("""() => { const f = document.querySelector('#main [data-fold="guard"]'); if (f) f.open = true; }""")
        pg.wait_for_timeout(350)
        pg.locator('#main [data-ankle]').first.scroll_into_view_if_needed()
        pg.wait_for_timeout(250)
        pg.screenshot(path=os.path.join(OUT, 'live-v151-ankle.png'))
        check('390 발목 카드 캡처', True, 'downloads/live-v151-ankle.png')

    # ---------------- ③ 320×568 ----------------
    pg.set_viewport_size({'width': 320, 'height': 568})
    pg.wait_for_timeout(600)
    ov320 = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check('320 가로 넘침 0', ov320 <= 1, ov320)
    pg.evaluate("""() => { const f = document.querySelector('#main [data-fold="guard"]'); if (f) f.open = true; }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, 'live-v151-ankle-320.png'))
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const draft = { date: BM.util.ymd(), cond: 6, intensity: 8, minutes: 160, done: ['스트록'],
        games: [{a:21,b:15},{a:21,b:18},{a:17,b:21}], pain: [], weakness: ['스매시'], note: '' };
      st.analysis = BM.ai.analyze({ draft: draft, records: (st.data && st.data.records) || [],
        level: (st.me && st.me.level) || 'C조', discipline: '복식', nick: '승우' });
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(600)
    pg.evaluate("""() => { const f = document.querySelector('#main [data-fold="state"]'); if (f) f.open = true; }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, 'live-v151-between-320.png'))
    bt320 = pg.evaluate("""() => { const b = document.querySelector('#main [data-between]'); return b ? b.getAttribute('data-between') : ''; }""")
    check('320에서 3경기 = 긴 대회 날 카드', bt320 == 'long', bt320)

    # 다섯 탭 가로 넘침
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.click("#tabbar [data-tab='%s']" % tab)
        pg.wait_for_timeout(360)
        o = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        check('320 탭 %s 넘침 0' % tab, o <= 1, o)
    pg.click("#tabbar [data-tab='log']")

    check('콘솔 에러 0', len(errs) == 0, errs[:3])
    check('CSP 위반 0', len(csp) == 0, csp[:3])
    print('\n%d/%d OK' % (sum(1 for c in checks if c['ok']), len(checks)), flush=True)
    with open(os.path.join(OUT, 'v1151_report.json'), 'w') as f:
        json.dump({'base': BASE, 'version': ver, 'checks': checks, 'console': errs, 'csp': csp}, f, ensure_ascii=False, indent=1)
    b.close()

if httpd:
    httpd.shutdown()
