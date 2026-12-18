"""bm-v1.199.0 — 09:00 정기 코드 수정 뒤 로컬·라이브 공용 확인 (390×844 · 320×568)

  A) 버전/캐시 키 — sw.js · app.js · js/push.js · js/racket3d.js REV · styles.css?v · twa-manifest(195)
  B) 다섯 탭 — 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0 · 가로 넘침 0 · 겹침 0
  C) 이번 수정 — 하트 충전 시트(Day 29 데이터 배열)
     ⓐ 적립 줄(출석·광고)이 데이터 배열에서 그려지고, 남은 횟수·쿨타임 한 줄이 선다
     ⓑ 하트를 쓰는 곳 3줄(매칭 2❤ · 선물 1❤ · 라켓 1~7❤)이 서고 320px 에서도 잘리지 않는다
     ⓒ 쿨타임 초가 1초마다 줄어든다
     ⓓ 줄을 누르면 결제 없이 그 자리(매칭 탭 · 라켓 꾸미기)로 간다 — 하트 잔액 그대로
  D) 기존 핵심 버튼 — 일지 저장 · 매칭 수락 · 대화 열린 채 탭 이동 · 커뮤니티 글/삭제 · 코치 소개 · 공유 카드 PNG

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1199.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1199.py live
  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import http.server
import json
import os
import socketserver
import sys
import threading
from functools import partial

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 8999
TAG = '199' if IS_LIVE else 'local199'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1218-199' if IS_LIVE else 'local-1218-199'
OUT = os.path.join(ROOT, 'downloads')
REPORT = os.path.join(OUT, 'verify-1218-199-%s.json' % ('live' if IS_LIVE else 'local'))
os.makedirs(OUT, exist_ok=True)

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if not ok else ''), flush=True)


def vclick(pg, sel):
    return bool(pg.evaluate("""(sel) => {
      const el = Array.from(document.querySelectorAll(sel))
        .find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; });
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }""", sel))


SHEET_STATE = r"""() => {
  const sheet = document.getElementById('sheet');
  if (!sheet) return { open: false };
  const panel = sheet.querySelector('.sheet__panel');
  const chance = sheet.querySelector('[data-chance-t]');
  const list = sheet.querySelector('[data-spend-list]');
  const rows = Array.from(sheet.querySelectorAll('[data-spend]')).map(b => {
    const r = b.getBoundingClientRect();
    const t = b.querySelector('.spendrow__t');
    const d = b.querySelector('.spendrow__d');
    return {
      k: b.getAttribute('data-spend'), go: b.getAttribute('data-go'),
      t: (t || {}).textContent || '', d: (d || {}).textContent || '',
      h: Math.round(r.height), w: Math.round(r.width),
      clip: t ? (t.scrollWidth > t.clientWidth + 1) : false,
      dclip: d ? (d.scrollWidth > d.clientWidth + 1) : false
    };
  });
  const earn = Array.from(sheet.querySelectorAll('[data-earn]')).map(b => b.getAttribute('data-earn'));
  return {
    open: true,
    chance: chance ? chance.textContent.trim() : '',
    chanceVisible: !!(chance && chance.getBoundingClientRect().height > 0),
    listVisible: !!(list && list.getBoundingClientRect().height > 0),
    rows: rows, earn: earn,
    scrollW: panel ? panel.scrollWidth : 0,
    clientW: panel ? panel.clientWidth : 0,
    bodyOver: document.documentElement.scrollWidth > window.innerWidth + 1
  };
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (w, h, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))
        bad_resp = []

        def on_resp(r):
            try:
                if r.status >= 400:
                    bad_resp.append('%d %s' % (r.status, r.url[:120]))
            except Exception:
                pass
        pg.on('response', on_resp)

        bm198.boot(pg, BASE, tag=TAG)
        pg.wait_for_timeout(2200)
        fly = pg.evaluate("() => !!(window.BM && BM.letterFly && BM.letterFly.isOpen())")
        if fly:
            pg.evaluate("() => BM.letterFly.close()")
            pg.wait_for_timeout(300)

        # ---------- A · 버전 ----------
        ver = pg.evaluate(r"""async () => {
          const q = '?x=199';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: [...new Set(idx.match(/styles\.css\?v=[0-9-]+/g) || [])],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            cobalt: (r3.indexOf('cobalt_crest') > 0)
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.199.0' % w, ver.get('sw') == 'bm-v1.199.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.199.0' % w,
              ver.get('app') == 'v1.199.0' and ver.get('push') == 'v1.199.0' and ver.get('rev') == '1.199.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261218-1' % w,
              ver.get('styles') == ['styles.css?v=20261218-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.199.0(195)' % w,
              ver.get('twaName') == '1.199.0' and ver.get('twaCode') == 195,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ 3D 쇼룸 코드에 cobalt_crest 가 실려 있다' % w, ver.get('cobalt'), ver.get('cobalt'))
        if bad_resp:
            print('  .. 4xx/5xx 응답:', bad_resp[:4], flush=True)
        if IS_LIVE:
            def sw_state():
                return pg.evaluate("""async () => {
                  if (!navigator.serviceWorker) return { na: true };
                  const reg = await navigator.serviceWorker.getRegistration();
                  const keys = await caches.keys();
                  return { keys: keys, active: !!(reg && reg.active),
                    state: reg && reg.active ? reg.active.state : '', controlled: !!navigator.serviceWorker.controller };
                }""")
            swc = sw_state()
            if not swc.get('controlled'):
                pg.reload(wait_until='load')
                pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
                pg.wait_for_timeout(1200)
                swc = sw_state()
            check('%d ⓪ 서비스워커 캐시가 bm-v1.199.0 하나 · activated · controlled' % w,
                  swc.get('keys') == ['bm-v1.199.0'] and swc.get('state') == 'activated' and swc.get('controlled'), swc)

        # ---------- B · 다섯 탭 ----------
        for tab in ['log', 'matching', 'community', 'coach', 'my']:
            pg.evaluate("(t) => BM.app.ctx.actions.setTab(t)", tab)
            pg.wait_for_timeout(800)
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check('%d %s 탭: 넘침 0 · 겹침 0' % (w, tab),
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})

        # ---------- C · 하트 충전 시트 (이번 수정) ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(700)
        hearts0 = pg.evaluate("() => (BM.app.ctx.store.state.data.hearts || {}).balance")
        pg.evaluate("() => { BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' }); }")
        pg.wait_for_timeout(700)
        st = pg.evaluate(SHEET_STATE)
        check('%d ⓐ 하트 시트가 적립 2줄(출석·광고)과 함께 선다' % w,
              st.get('open') and st.get('earn') == ['checkin', 'ad'], st.get('earn'))
        check('%d ⓐ 남은 무료 적립 횟수·쿨타임 한 줄이 보인다' % w,
              st.get('chanceVisible') and '오늘 남은 무료 적립' in (st.get('chance') or ''), st.get('chance'))
        rows = st.get('rows') or []
        check('%d ⓑ 하트를 쓰는 곳 3줄이 선다' % w, len(rows) == 3, [r['k'] for r in rows])
        cost = {r['k']: r['t'] for r in rows}
        check('%d ⓑ 값이 규칙과 같다(매칭 2❤ · 선물 1❤ · 라켓 1~7❤)' % w,
              '2❤' in cost.get('match', '') and '1❤' in cost.get('gift', '') and '1~7❤' in cost.get('racket', ''),
              cost)
        check('%d ⓑ 320px 에서도 줄이 잘리지 않고 44px 이상' % w,
              all((not r['clip']) and (not r['dclip']) and r['h'] >= 44 for r in rows),
              [{'k': r['k'], 'h': r['h'], 'clip': r['clip'], 'dclip': r['dclip']} for r in rows])
        check('%d ⓑ 시트 안 가로 넘침 0' % w,
              st.get('scrollW', 0) <= st.get('clientW', 0) + 1 and st.get('bodyOver') is False,
              {'scrollW': st.get('scrollW'), 'clientW': st.get('clientW')})
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-heart.png')
        else:
            pg.screenshot(path=OUT + '/' + PREFIX + '-heart-320.png')

        # ⓒ 쿨타임 1초 카운트다운
        pg.evaluate("""() => {
          BM.ui.closeSheet();
          const st = BM.app.ctx.store.state;
          st.data.hearts.adUsedToday = Math.max(0, (st.data.hearts.adUsedToday || 0) + 0);
          st.data.hearts.nextAdAt = Date.now() + 8000;
          st.data.hearts.nextAdInSec = 8;
        }""")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' }); }")
        pg.wait_for_timeout(600)
        t0 = pg.evaluate("() => (document.querySelector('#sheet [data-chance-t]') || {}).textContent || ''")
        pg.wait_for_timeout(2200)
        t1 = pg.evaluate("() => (document.querySelector('#sheet [data-chance-t]') || {}).textContent || ''")
        import re as _re
        n0 = int((_re.search(r'(\d+)초', t0) or [0, -1])[1]) if _re.search(r'(\d+)초', t0) else -1
        n1 = int((_re.search(r'(\d+)초', t1) or [0, -1])[1]) if _re.search(r'(\d+)초', t1) else -1
        check('%d ⓒ 쿨타임 초가 1초마다 줄어든다' % w,
              n0 > 0 and 0 < n1 < n0, {'t0': t0, 't1': t1})
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-heart-cool.png')

        # ⓓ 바로가기 — 라켓(꾸미기 시트로), 매칭(탭으로), 하트는 그대로
        opened = vclick(pg, '#sheet [data-spend="racket"]')
        pg.wait_for_timeout(1400)
        racket = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          return { open: !!s, text: s ? s.innerText.slice(0, 120) : '',
            heart: (BM.app.ctx.store.state.data.hearts || {}).balance };
        }""")
        check('%d ⓓ 라켓 줄 → 라켓 꾸미기 시트 · 하트 그대로' % w,
              opened and racket['open'] and ('내 커스텀 라켓' in racket['text'])
              and racket['heart'] == hearts0, racket)
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-racket.png')
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' }); }")
        pg.wait_for_timeout(700)
        vclick(pg, '#sheet [data-spend="match"]')
        pg.wait_for_timeout(1600)
        went = pg.evaluate("""() => ({
          tab: BM.app.ctx.store.state.ui.tab,
          sheet: !!document.getElementById('sheet'),
          heart: (BM.app.ctx.store.state.data.hearts || {}).balance,
          text: document.getElementById('main').innerText.slice(0, 40)
        })""")
        check('%d ⓓ 매칭 줄 → 매칭 탭 · 시트 닫힘 · 하트 그대로' % w,
              went['tab'] == 'matching' and not went['sheet'] and went['heart'] == hearts0, went)

        # MY 하트 카드 한 줄도 같은 숫자
        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(800)
        spendline = pg.evaluate("() => (document.querySelector('.card--heart .spendline') || {}).textContent || ''")
        check('%d ⓓ MY 하트 카드 안내도 같은 값(테마 무료 포함)' % w,
              '30초' in spendline and '2❤' in spendline and '테마는 모두 무료예요' in spendline, spendline[:100])
        if w == 320:
            pg.screenshot(path=OUT + '/' + PREFIX + '-my-320.png')

        # ---------- D · 기존 핵심 버튼 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(800)
        n0r = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          st.drafts.log.cond = 6; st.drafts.log.intensity = 6; st.drafts.log.minutes = 55;
          st.drafts.log.done = ['풋워크']; st.drafts.log.weakness = ['헤어핀'];
          BM.app.ctx.actions.analyze(); BM.app.ctx.refresh();
        }""")
        pg.wait_for_timeout(700)
        vclick(pg, '[data-act="save-log"]')
        pg.wait_for_timeout(1200)
        n1r = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        aic = pg.evaluate("() => !!document.querySelector('[data-fold=\"ai-detail\"]')")
        check('%d 일지 저장 → 기록 +1 · AI 카드' % w, n1r == n0r + 1 and aic, {'n0': n0r, 'n1': n1r, 'ai': aic})
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-log.png')

        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(700)
        vclick(pg, '[data-match-tab="in"]')
        pg.wait_for_timeout(700)
        acc = vclick(pg, '#main [data-accept]')
        pg.wait_for_timeout(1200)
        rooms = pg.evaluate("() => (BM.app.ctx.store.state.data.threads || []).map(t => t.roomId)")
        check('%d 받은 요청 수락 → 대화방' % w, acc and any(x.startswith('req_in') for x in rooms), rooms)
        chat_first = pg.evaluate("() => !!BM.app.ctx.store.state.ui.chatOpen")
        pg.evaluate("() => document.querySelector('[data-tab=\"community\"]').click()")
        pg.wait_for_timeout(1300)
        after_tab = pg.evaluate("""() => {
          const s = BM.app.ctx.store.state; const dm = document.getElementById('dm');
          return { tab: s.ui.tab, open: !!s.ui.chatOpen, dmHidden: dm ? dm.hidden : null };
        }""")
        check('%d 대화 열린 채 탭 이동 → 그 탭 화면 · 대화 닫힘' % w,
              (not chat_first) or (after_tab['tab'] == 'community' and not after_tab['open'] and after_tab['dmHidden'] is True),
              {'chat_first': chat_first, 'after': after_tab})

        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        p0 = pg.evaluate("() => BM.app.ctx.store.state.data.posts.length")
        pg.evaluate("""() => {
          const ta = document.querySelector('[data-composer]');
          ta.focus(); ta.value = 'bm-v1.199.0 점검 글';
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }""")
        pg.wait_for_timeout(250)
        vclick(pg, '[data-act="post"]')
        pg.wait_for_timeout(1000)
        myid = pg.evaluate("() => (BM.app.ctx.store.state.data.posts.find(p => p.text === 'bm-v1.199.0 점검 글') || {}).id")
        check('%d 커뮤니티 글 올리기' % w, bool(myid))
        if myid:
            vclick(pg, '[data-post-del="%s"]' % myid)
            pg.wait_for_timeout(500)
            vclick(pg, '[data-act="post-del-yes"]')
            pg.wait_for_timeout(1000)
            p1 = pg.evaluate("() => BM.app.ctx.store.state.data.posts.length")
            check('%d 커뮤니티 내 글 삭제' % w, p1 == p0, {'p0': p0, 'p1': p1})
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-community.png')

        pg.evaluate("() => BM.app.ctx.actions.setTab('coach')")
        pg.wait_for_timeout(800)
        coaches = pg.evaluate("() => Array.from(document.querySelectorAll('[data-coach]')).map(e => e.getAttribute('data-coach'))")
        opened_c = vclick(pg, '[data-coach-view="%s"]' % coaches[0]) if coaches else False
        pg.wait_for_timeout(800)
        coach_txt = pg.evaluate("() => { const s = document.getElementById('sheet'); return s ? s.innerText : ''; }")
        check('%d 코치 소개 시트(경력·수상·한마디·피드백 예시)' % w,
              opened_c and all(k in coach_txt for k in ('경력', '수상', '한마디', '피드백 예시')), coach_txt[:160])
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-coach.png')
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(800)
        vclick(pg, '#main [data-act="share-card"]')
        pg.wait_for_timeout(1600)
        dl = None
        try:
            with pg.expect_download(timeout=9000) as dlinfo:
                vclick(pg, '#sheet [data-sc-save]')
            dl = dlinfo.value
        except Exception:
            dl = None
        check('%d 인스타 공유 카드 PNG 저장' % w, bool(dl), dl.suggested_filename if dl else 'no download')
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-sharecard.png')
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- CSP ----------
        csp = pg.evaluate("() => window.__csp || []")
        check('%d CSP 위반 0' % w, len(csp) == 0, csp[:5])
        ctx.close()
    browser.close()

if httpd is not None:
    httpd.shutdown()

print('\n콘솔 오류 %d · 페이지 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:8]:
    print('  console:', e, flush=True)
for e in page_errors[:8]:
    print('  pageerror:', e, flush=True)

okN = sum(1 for c in checks if c['ok'])
print('\n%d/%d 통과' % (okN, len(checks)), flush=True)
for c in [c for c in checks if not c['ok']]:
    print('  FAIL:', c['name'], '|', c['detail'][:300], flush=True)
with open(REPORT, 'w') as f:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
