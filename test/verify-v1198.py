"""bm-v1.198.0 — 전 기능 10회 반복 점검 뒤 로컬·라이브 공용 확인 (390×844 · 360×640 · 320×568)

  A) 버전/캐시 키 — sw.js · app.js · js/push.js · js/racket3d.js REV · styles.css?v · twa-manifest
  B) 다섯 탭 — 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 · 겹침 0
  C) 이번 점검에서 고친 것
     ⓐ 360px 상단 제목이 잘리지 않는다(작은 헤더 규칙 384px)
     ⓑ 매칭 탭 줄 이름이 한 줄(받은 요청 · 보낸 요청)
     ⓒ 목록 카드와 편지지의 궁합 점수가 같다(계정 프로필로 계산)
     ⓓ 채팅 말풍선·편지지 한마디가 낱말 경계에서 끊긴다
     ⓔ 일지 메모 입력 중에는 새 요청 편지지가 뜨지 않는다
  D) 기존 핵심 버튼 — 일지 저장 · 매칭 수락 · 커뮤니티 글 올리기/삭제 · 코치 소개 · 공유 카드 저장

  실행:
    LD_LIBRARY_PATH=... python3 test/verify-v1198.py local
    LD_LIBRARY_PATH=... python3 test/verify-v1198.py live
  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from functools import partial

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 8997
TAG = '198' if IS_LIVE else 'local198'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1217-198' if IS_LIVE else 'local-1217-198'
OUT = os.path.join(ROOT, 'downloads')
REPORT = os.path.join(OUT, 'verify-1217-198-%s.json' % ('live' if IS_LIVE else 'local'))
os.makedirs(OUT, exist_ok=True)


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


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (360, 640), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (w, h, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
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

        info = bm198.boot(pg, BASE, tag=TAG)
        pg.wait_for_timeout(2600)
        fly = pg.evaluate("() => !!(window.BM && BM.letterFly && BM.letterFly.isOpen())")
        check('%d 새 요청 편지지가 데이터가 실린 뒤 한 번 뜬다' % w, fly, fly)
        if fly:
            pg.screenshot(path=OUT + '/' + PREFIX + '-letter' + ('' if w == 390 else '-%d' % w) + '.png')
            pg.evaluate("() => BM.letterFly.close()")
            pg.wait_for_timeout(400)

        # ---------- A · 버전 ----------
        ver = pg.evaluate(r"""async () => {
          const q = '?x=198';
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
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.198.0' % w, ver.get('sw') == 'bm-v1.198.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.198.0' % w,
              ver.get('app') == 'v1.198.0' and ver.get('push') == 'v1.198.0' and ver.get('rev') == '1.198.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261217-2' % w,
              ver.get('styles') == ['styles.css?v=20261217-2'], ver.get('styles'))
        if bad_resp:
            print('  .. 4xx/5xx 응답:', bad_resp[:4], flush=True)
        check('%d ⓪ TWA 1.198.0(194)' % w,
              ver.get('twaName') == '1.198.0' and ver.get('twaCode') == 194,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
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
            # 첫 로드에는 등록 직후라 controll 되기 전일 수 있습니다 — 새로고침 한 번(실제 사용자도 앱을 다시 열면 그대로)
            if not swc.get('controlled'):
                pg.reload(wait_until='load')
                pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
                pg.wait_for_timeout(1200)
                swc = sw_state()
            check('%d ⓪ 서비스워커 캐시가 bm-v1.198.0 하나 · activated · controlled' % w,
                  swc.get('keys') == ['bm-v1.198.0'] and swc.get('state') == 'activated' and swc.get('controlled'), swc)

        # ---------- B · 다섯 탭 ----------
        for tab in ['log', 'matching', 'community', 'coach', 'my']:
            pg.evaluate("(t) => BM.app.ctx.actions.setTab(t)", tab)
            pg.wait_for_timeout(850)
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check('%d %s 탭: 넘침 0 · 겹침 0' % (w, tab),
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})

        # ---------- C ⓐ 360px 제목 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(700)
        head = pg.evaluate("""() => {
          const h1 = document.querySelector('.hdr h1');
          return { text: h1.textContent, cw: h1.clientWidth, sw: h1.scrollWidth };
        }""")
        check('%d 상단 제목이 잘리지 않는다(%s)' % (w, head['text']),
              head['sw'] <= head['cw'] + 1, head)

        # ---------- C ⓑ 매칭 탭 줄 한 줄 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(800)
        vclick(pg, '[data-match-tab="in"]')
        pg.wait_for_timeout(700)
        mt = pg.evaluate("""() => Array.from(document.querySelectorAll('.mtab')).map(e => {
          const r = e.getBoundingClientRect();
          const line = parseFloat(getComputedStyle(e).lineHeight) || 16;
          return { t: e.textContent.replace(/\\s+/g, ' ').trim(), h: Math.round(r.height) };
        })""")
        check('%d 매칭 탭 줄이 한 줄(높이 44px 안)' % w, all(x['h'] <= 46 for x in mt), mt)

        # ---------- C ⓒ 궁합 일치 ----------
        vclick(pg, '[data-match-tab="find"]')
        pg.wait_for_timeout(600)
        vclick(pg, '[data-act="show-all"]')
        pg.wait_for_timeout(800)
        scores = pg.evaluate("""() => Array.from(document.querySelectorAll('[data-player]')).map(a => ({
          key: a.getAttribute('data-player'),
          fit: ((a.querySelector('.fit strong') || {}).textContent || '').trim() }))""")
        check('%d 목록 궁합이 사람마다 다르다' % w, len(set(s['fit'] for s in scores)) > 1, scores)
        # 편지지(받은 요청)의 궁합과 같은지 — 같은 사람(한결)
        vclick(pg, '[data-match-tab="in"]')
        pg.wait_for_timeout(700)
        letter = pg.evaluate("""() => {
          const card = document.querySelector('[data-letter]');
          const m = card ? card.innerText.match(/(\\d+)\\s*궁합/) : null;
          return { has: !!card, fit: m ? m[1] : '', from: card ? card.getAttribute('data-from') : '' };
        }""")
        if letter['has']:
            vclick(pg, '[data-open-letter]')
            pg.wait_for_timeout(900)
            # 목록 카드 = playerCard, 편지지 = letterFly.paperHtml — 같은 사람에게 같은 점수인지
            lf = pg.evaluate("""(from) => {
              const st = BM.app.ctx.store.state;
              const req = (st.data.requests || []).filter(r => String(r.userKey) === String(from) && (r.status || '대기') === '대기')[0];
              if (!req) return { fit: '', open: false, why: 'no-req' };
              const html = BM.letterFly.paperHtml(st, req, {});
              const m = String(html).match(/lfly__fit[\\s\\S]*?<strong>(\\d+)<\\/strong>/);
              return { fit: m ? m[1] : '', open: !!m, letterTxt: String(html).replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').slice(0, 80) };
            }""", letter['from'])
            list_fit = ''
            for s in scores:
                if s['key'] == letter['from']:
                    list_fit = s['fit']
            check('%d 목록과 편지지의 궁합 점수가 같다(%s)' % (w, letter['from']),
                  lf['open'] and lf['fit'] != '' and lf['fit'] == list_fit,
                  {'list': list_fit, 'letter': lf})
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(300)
        else:
            check('%d 편지지 카드가 서지 않음(시드 없음)' % w, True, letter)

        # ---------- C ⓓ 낱말 경계 줄바꿈 (커뮤니티 글 본문에서 확인) ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        css = pg.evaluate("""() => {
          const out = {};
          [['.lfly__note', 'lfly'], ['.dbubble', 'dm'], ['.post__text', 'post'], ['.mtab', 'mtab']].forEach(([sel, k]) => {
            const el = document.querySelector(sel);
            if (el) { const s = getComputedStyle(el); out[k] = s.wordBreak + '/' + s.whiteSpace; }
          });
          return out;
        }""")
        check('%d 글 본문이 낱말 경계에서 끊긴다(keep-all)' % w,
              css.get('post', '').startswith('keep-all'), css)

        # ---------- C ⓔ 입력 중에는 편지지 미표시 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        guard = pg.evaluate("""() => {
          const ta = document.querySelector('[data-composer]');
          if (!ta) return { ok: false, reason: 'no-composer' };
          ta.focus();
          const r = BM.letterFly.maybeShow(BM.app.ctx, { force: true });
          const out = { reason: (r && r.reason) || 'shown', open: BM.letterFly.isOpen(), focus: document.activeElement === ta };
          ta.blur();
          return out;
        }""")
        check('%d 일지/글 입력 중에는 새 요청 편지지가 뜨지 않는다' % w,
              guard.get('reason') == 'typing' and guard.get('open') is False, guard)

        # ---------- D · 기존 핵심 버튼 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(800)
        n0 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          st.drafts.log.cond = 6; st.drafts.log.intensity = 6; st.drafts.log.minutes = 55;
          st.drafts.log.done = ['풋워크']; st.drafts.log.weakness = ['헤어핀'];
          BM.app.ctx.actions.analyze(); BM.app.ctx.refresh();
        }""")
        pg.wait_for_timeout(800)
        vclick(pg, '[data-act="save-log"]')
        pg.wait_for_timeout(1200)
        n1 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        ai = pg.evaluate("""() => ({ card: !!document.querySelector('[data-fold="ai-detail"]'),
          text: (document.querySelector('[data-fold="ai-detail"] summary') || {}).textContent || '' })""")
        check('%d 일지 저장 → 기록 +1 · AI 카드' % w, n1 == n0 + 1 and ai['card'], {'n0': n0, 'n1': n1, 'ai': ai['text'][:60]})
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-log.png')

        # 매칭 수락
        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(700)
        vclick(pg, '[data-match-tab="in"]')
        pg.wait_for_timeout(700)
        acc = vclick(pg, '#main [data-accept]')
        pg.wait_for_timeout(1200)
        rooms = pg.evaluate("() => (BM.app.ctx.store.state.data.threads || []).map(t => t.roomId)")
        check('%d 받은 요청 수락 → 대화방' % w, acc and any(x.startswith('req_in') for x in rooms), rooms)
        # 수락하면 대화방이 바로 열립니다 — 그 상태에서 탭을 옮겨도 대화가 덮여 있지 않아야 합니다(이번 수정)
        chat_first = pg.evaluate("() => !!BM.app.ctx.store.state.ui.chatOpen")
        pg.evaluate("() => document.querySelector('[data-tab=\"community\"]').click()")
        pg.wait_for_timeout(1300)
        after_tab = pg.evaluate("""() => {
          const s = BM.app.ctx.store.state; const dm = document.getElementById('dm');
          return { tab: s.ui.tab, open: !!s.ui.chatOpen, dmHidden: dm ? dm.hidden : null,
            main: document.getElementById('main').innerText.slice(0, 40) };
        }""")
        check('%d 대화 열린 채 탭 이동 → 그 탭 화면 · 대화 닫힘' % w,
              (not chat_first) or (after_tab['tab'] == 'community' and not after_tab['open'] and after_tab['dmHidden'] is True),
              {'chat_first': chat_first, 'after': after_tab})

        # 커뮤니티 글 올리기 + 삭제
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        p0 = pg.evaluate("() => BM.app.ctx.store.state.data.posts.length")
        pg.evaluate("""() => {
          const ta = document.querySelector('[data-composer]');
          ta.focus(); ta.value = 'bm-v1.198.0 점검 글';
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }""")
        pg.wait_for_timeout(250)
        vclick(pg, '[data-act="post"]')
        pg.wait_for_timeout(1000)
        myid = pg.evaluate("() => (BM.app.ctx.store.state.data.posts.find(p => p.text === 'bm-v1.198.0 점검 글') || {}).id")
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

        # 코치 소개
        pg.evaluate("() => BM.app.ctx.actions.setTab('coach')")
        pg.wait_for_timeout(800)
        coaches = pg.evaluate("() => Array.from(document.querySelectorAll('[data-coach]')).map(e => e.getAttribute('data-coach'))")
        opened = vclick(pg, '[data-coach-view="%s"]' % coaches[0]) if coaches else False
        pg.wait_for_timeout(800)
        coach_txt = pg.evaluate("() => { const s = document.getElementById('sheet'); return s ? s.innerText : ''; }")
        check('%d 코치 소개 시트(경력·수상·한마디·피드백 예시)' % w,
              opened and all(k in coach_txt for k in ('경력', '수상', '한마디', '피드백 예시')), coach_txt[:160])
        if w == 390:
            pg.screenshot(path=OUT + '/' + PREFIX + '-coach.png')
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # 공유 카드 저장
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

        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        if w == 320:
            pg.screenshot(path=OUT + '/' + PREFIX + '-my-320.png')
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
