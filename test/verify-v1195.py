"""bm-v1.195.0 — 12/16 점심 동호인 사용성 점검 3건 반영 확인 (로컬 · 라이브 공용).

 ① 코치 탭 — 상단 안내 줄이기 & 체험 모드 로그인 바로가기
 ② 커뮤니티 → 일지 공유 글 날짜·본문 띄어쓰기
 ③ 커뮤니티 → 게스트 모집 급수 범위 선택

390×844 · 320×568 각각: 버전(sw·app·push·3D REV·styles·TWA) · 콘솔 오류 0 · 가로 넘침 0 · 캡처
  downloads/local-1216-195-*.png · downloads/live-1216-195-*.png

실행:
  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 verify-1216-195.py local
  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 verify-1216-195.py live
"""
import http.server
import json
import os
import socketserver
import sys
import threading
from functools import partial

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/badminton-deploy-195'
PORT = 8985
TAG = '195' if IS_LIVE else 'local195'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1216-195' if IS_LIVE else 'local-1216-195'
OUT = '/workspace/downloads'
REPORT = '/workspace/%s-1216-195-report.json' % ('live' if IS_LIVE else 'local')
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    handler = partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

SEED = r"""
() => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸' } }));
  // 승인된 코치 두 명 (코치 탭 카드)
  rows.push(D.toRow({ id:'mentor_1216_a', type:'멘토신청', createdAt: stamp(-20, 10, 0), date: ymd(-20),
    nick:'네트앞여우', userKey:'u_coach_1216a', target:'admin', status:'승인',
    payload:{ type:'체육관 코치', affiliation:'나래울 배드민턴장', experience:'7년 · B조 리그 3회',
      awards:'시 대회 3위', intro:'스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
      proof:'협회 지도자 3급', status:'승인', submitted: stamp(-20, 10, 0), level:'B조', discipline:'복식' } }));
  rows.push(D.toRow({ id:'mentor_1216_b', type:'멘토신청', createdAt: stamp(-15, 10, 0), date: ymd(-15),
    nick:'코트선생', userKey:'u_coach_1216b', target:'admin', status:'승인',
    payload:{ type:'개인 멘토', affiliation:'', experience:'5년', awards:'클럽 리그 우승',
      intro:'풋워크와 드라이브를 같이 봐요.', status:'승인', submitted: stamp(-15, 10, 0), level:'C조', discipline:'복식' } }));
  // 오늘 일지 — 컨디션·아픈 곳만 (시간·완료 훈련 없음) → 공유 글 띄어쓰기 확인
  rows.push(D.toRow({ id:'rec_today_1216', type:'기록', createdAt: stamp(0, 11, 0), date: ymd(0),
    userKey: meKey, nick:'조환비', cond:6, intensity:null, minutes:null, done:[], weakness:[],
    games:[], pain:['무릎'], note:'' }));
  // 옛 버전이 남긴 붙은 일지 공유 글
  rows.push(D.toRow({ id:'post_legacy_1216', type:'소셜', createdAt: stamp(-3, 20, 0), date: ymd(-3),
    nick:'코트지기', userKey:'u_other_1216', text:'12/3컨디션 6/10 · 아픈 곳 무릎',
    plan:{ topic:'일지' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return rows.length;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg, sel='main *'):
    return pg.evaluate("""(sel) => {
      const de = document.documentElement;
      const scrolls = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (/(auto|scroll)/.test(s.overflowX)) return true;
          p = p.parentElement;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll(sel))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !scrolls(el); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, clientW: de.clientWidth, innerW: window.innerWidth, over: over };
    }""", sel)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='block', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        def boot(hash_start):
            pg.goto(BASE + '?nocache=' + TAG, wait_until='load')
            pg.evaluate(AUTH)
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(500)
            n = pg.evaluate(SEED)
            pg.evaluate("(h) => { location.hash = h; }", hash_start)
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(1500)
            return n

        # ---------- ① 코치 탭 (체험 모드) ----------
        n = boot('#/coach')
        check('%d 행 자료 %d개' % (w, n), n == 5, 'rows=%s' % n)

        # ---------- ⓪ 버전·캐시 키 ----------
        ver = pg.evaluate(r"""async () => {
          const sw = await (await fetch('sw.js?x=195')).text();
          const idx = await (await fetch('index.html?x=195')).text();
          const push = await (await fetch('js/push.js?x=195')).text();
          const r3 = await (await fetch('js/racket3d.js?x=195')).text();
          const twa = await (await fetch('twa-manifest.json?x=195')).json();
          const keys = idx.match(/styles\.css\?v=[0-9-]+/g) || [];
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: keys,
            twaName: twa.appVersionName, twaVer: twa.appVersion, twaCode: twa.appVersionCode
          };
        }""")
        print('  ver: ' + json.dumps(ver, ensure_ascii=False), flush=True)
        check('%d ⓪ sw.js VERSION = bm-v1.195.0' % w, ver.get('sw') == 'bm-v1.195.0', ver.get('sw'))
        check('%d ⓪ 앱 버전 = v1.195.0' % w, ver.get('app') == 'v1.195.0', ver.get('app'))
        check('%d ⓪ push · 3D REV = 1.195.0' % w,
              ver.get('push') == 'v1.195.0' and ver.get('rev') == '1.195.0', {'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v=20261216-6' % w, ver.get('styles') == ['styles.css?v=20261216-6'], ver.get('styles'))
        check('%d ⓪ TWA 1.195.0 (code 191)' % w,
              ver.get('twaName') == '1.195.0' and ver.get('twaVer') == '1.195.0' and ver.get('twaCode') == 191,
              {'name': ver.get('twaName'), 'ver': ver.get('twaVer'), 'code': ver.get('twaCode')})
        pg.wait_for_timeout(600)
        co = pg.evaluate("""() => {
          const root = document.querySelector('[data-view="coach"]') || document.getElementById('main');
          const note = root.querySelector('[data-coach-demo-note]');
          const cards = Array.from(root.querySelectorAll('.coachcard'));
          const first = cards[0] ? cards[0].getBoundingClientRect() : null;
          const logins = Array.from(root.querySelectorAll('[data-coach-login]'));
          return {
            hasNote: !!note, noteText: note ? (note.innerText || '').replace(/\\s+/g, ' ') : '',
            noteH: note ? Math.round(note.getBoundingClientRect().height) : 0,
            hasFlow: !!root.querySelector('.coachflow'), hasIntro: !!root.querySelector('.coachintro'),
            noteCount: root.querySelectorAll('.coachnote').length,
            cards: cards.length,
            firstTop: first ? Math.round(first.top) : -1,
            firstVisible: !!first && first.top >= 0 && first.top < window.innerHeight,
            loginCount: logins.length,
            loginButtons: logins.every(b => b.tagName === 'BUTTON'),
            loginText: logins.length ? (logins[0].innerText || '').replace(/\\s+/g, ' ') : '',
            locked: root.querySelectorAll('.coachlock').length,
            scrollY: Math.round(window.scrollY)
          };
        }""")
        check('%d 코치 상단: 체험 안내 한 줄만 (흐름줄·겹친 소개 없음)' % w,
              co['hasNote'] and co['noteCount'] == 1 and not co['hasFlow'] and not co['hasIntro'] and co['noteH'] <= 56, co)
        check('%d 코치 카드가 첫 화면에 바로 보인다' % w,
              co['cards'] >= 1 and co['firstVisible'], co)
        check('%d 잠긴 단추 아래 로그인 안내는 누를 수 있는 버튼' % w,
              co['loginCount'] == co['cards'] and co['loginButtons'] and 'MY › 계정에서 로그인하면 열려요' in co['loginText']
              and co['locked'] >= 1, co)
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(250)
        name = PREFIX + '-coach.png' if w == 390 else PREFIX + '-coach-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo = overflow(pg)
        check('%d 코치 화면 가로 넘침 0' % w, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        # 로그인 바로가기 클릭 → 로그인 화면(시작 게이트)
        pg.click('[data-coach-login]')
        pg.wait_for_timeout(900)
        gate = pg.evaluate("""() => {
          const main = document.getElementById('main');
          return { gate: document.body.classList.contains('is-gate'),
            start: !!document.querySelector('.view--start'),
            google: (main ? main.innerText : '').indexOf('Google로 계속하기') >= 0,
            hash: location.hash };
        }""")
        check('%d 로그인 단추를 누르면 로그인 화면으로 바로 간다' % w,
              gate['gate'] and gate['start'] and gate['google'], gate)

        # ---------- ② 커뮤니티 → 일지 공유 글 띄어쓰기 ----------
        boot('#/community')
        pg.wait_for_timeout(600)
        legacy = pg.evaluate("""() => {
          const texts = Array.from(document.querySelectorAll('.post__text')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          return { texts: texts, legacySpaced: texts.some(t => t === '12/3 컨디션 6/10 · 아픈 곳 무릎'),
            glued: texts.some(t => t.indexOf('12/3컨디션') >= 0) };
        }""")
        check('%d 옛 일지 공유 글: 날짜와 본문 사이가 띄어 보인다' % w,
              legacy['legacySpaced'] and not legacy['glued'], legacy)
        # 분류 → 일지 → 최근 일지 불러오기
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(200)
        pg.click('[data-topics] [data-topic="일지"]')
        pg.wait_for_timeout(500)
        filled = pg.evaluate("""() => {
          const btn = document.querySelector('[data-act="fill-recent-log"]');
          if (btn) btn.click();
          return !!btn;
        }""")
        pg.wait_for_timeout(500)
        val = pg.evaluate("() => { const ta = document.querySelector('[data-composer]'); return ta ? ta.value : ''; }")
        expect = pg.evaluate("""() => {
          const BM = window.BM; const rec = BM.app.ctx.store.state.data.records[0];
          return BM.util.shortDay(rec.date) + ' 컨디션 6/10 · 아픈 곳 무릎';
        }""")
        check('%d 최근 일지 불러오기 → 날짜 뒤 한 칸 띄어 쓴 요약' % w, filled and val == expect, {'val': val, 'expect': expect})
        pg.click('[data-act="post"]')
        pg.wait_for_timeout(900)
        feed = pg.evaluate("""() => {
          const texts = Array.from(document.querySelectorAll('.post__text')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          return { texts: texts,
            spaced: texts.filter(t => /^\\d{1,2}\\/\\d{1,2} 컨디션 6\\/10 · 아픈 곳 무릎$/.test(t)).length,
            glued: texts.some(t => /\\d\\/\\d컨디션/.test(t)) };
        }""")
        check('%d 올린 공유 글도 날짜와 본문이 띄어 보인다 (붙은 글 0)' % w,
              feed['spaced'] >= 2 and not feed['glued'], feed)
        pg.evaluate("""() => {
          const region = document.querySelector('[data-region="posts"]');
          if (region) window.scrollTo(0, Math.max(0, region.getBoundingClientRect().top + window.scrollY - 78));
        }""")
        pg.wait_for_timeout(350)
        name = PREFIX + '-logshare.png' if w == 390 else PREFIX + '-logshare-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo2 = overflow(pg)
        check('%d 일지 공유 화면 가로 넘침 0' % w, mo2['over'] == [] and mo2['scrollW'] <= mo2['innerW'] + 1, mo2)

        # ---------- ③ 게스트 모집 급수 범위 ----------
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(200)
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(200)
        pg.click('[data-topics] [data-topic="게스트 모집"]')
        pg.wait_for_timeout(600)
        guest_ui = pg.evaluate("""() => {
          const host = document.querySelector('[data-vitelevel]');
          if (!host) return { ok:false };
          const chips = Array.from(host.querySelectorAll('.chip')).map(b => ({
            v: b.getAttribute('data-vitelevel-val'), t: (b.innerText || '').trim(),
            on: b.classList.contains('is-on'), cls: b.className }));
          return { ok:true, chips: chips,
            hasRange: ['초심~D조', 'D조~C조', 'C조~B조', 'B조~A조 이상'].every(v => chips.some(c => c.v === v)),
            hasLab: !!host.querySelector('.vitelevel__lab'),
            formShown: !document.querySelector('[data-viteform]').hidden };
        }""")
        check('%d 게스트 모집 폼에 범위 칩(초심~D조 · D조~C조 · C조~B조 · B조~A조 이상)이 보인다' % w,
              guest_ui.get('ok') and guest_ui.get('hasRange') and guest_ui.get('hasLab') and guest_ui.get('formShown'), guest_ui)
        pg.click('[data-vitelevel-val="D조~C조"]')
        pg.wait_for_timeout(300)
        picked = pg.evaluate("""() => {
          const b = document.querySelector('[data-vitelevel-val="D조~C조"]');
          return { on: b ? b.getAttribute('aria-pressed') : '',
            level: BM.app.ctx.store.state.ui.composerMeet.level };
        }""")
        check('%d 범위 칩을 누르면 그 범위가 골라진다' % w,
              picked['on'] == 'true' and picked['level'] == 'D조~C조', picked)
        pg.fill('[data-vitefield="place"]', '나래울 배드민턴장')
        pg.fill('[data-vitefield="cap"]', '4')
        pg.wait_for_timeout(250)
        pg.evaluate("""() => {
          const card = document.querySelector('.card--composer');
          if (card) window.scrollTo(0, Math.max(0, card.getBoundingClientRect().top + window.scrollY - 64));
        }""")
        pg.wait_for_timeout(300)
        name = PREFIX + '-guest.png' if w == 390 else PREFIX + '-guest-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo3 = overflow(pg)
        check('%d 게스트 모집 폼 가로 넘침 0' % w, mo3['over'] == [] and mo3['scrollW'] <= mo3['innerW'] + 1, mo3)
        pg.click('[data-act="post"]')
        pg.wait_for_timeout(900)
        posted = pg.evaluate("""() => {
          const rows = Array.from(document.querySelectorAll('.vite__row--level')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          const cards = Array.from(document.querySelectorAll('.vite')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          return { rows: rows, hit: rows.some(t => t.indexOf('D조~C조') >= 0),
            cardHit: cards.some(t => t.indexOf('모집 급수') >= 0 && t.indexOf('D조~C조') >= 0) };
        }""")
        check('%d 올린 게시물 모집 카드에 급수 범위가 표시된다' % w, posted['hit'] and posted['cardHit'], posted)
        pg.evaluate("""() => {
          const hit = Array.from(document.querySelectorAll('.vite')).find(x => (x.innerText || '').indexOf('D조~C조') >= 0);
          if (hit) window.scrollTo(0, Math.max(0, hit.getBoundingClientRect().top + window.scrollY - 80));
        }""")
        pg.wait_for_timeout(300)
        name = PREFIX + '-guest-post.png' if w == 390 else PREFIX + '-guest-post-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo4 = overflow(pg)
        check('%d 게시물 화면 가로 넘침 0' % w, mo4['over'] == [] and mo4['scrollW'] <= mo4['innerW'] + 1, mo4)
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
fails = [c for c in checks if not c['ok']]
for c in fails:
    print('  FAIL:', c['name'], '|', c['detail'][:400], flush=True)
with open(REPORT, 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
