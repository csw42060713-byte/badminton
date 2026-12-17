"""bm-v1.196.0 — Day 28 Self-Review(내 코드 1차 점검) + 커스텀 파츠 100품목 + 일지 계산 분리 확인
                                                        (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js · app.js · js/push.js · js/racket3d.js REV · styles.css?v · twa-manifest
  B) 모바일 320×568 · 390×844 — 가로 넘침 0 · 겹침(overlap) 0
  C) 기존 핵심 버튼 동작 — 탭 이동 · 하트 시트(출석 · 광고 txId 중복 차단 · 30초 쿨타임 · 일일 5회 한도) ·
     일지 저장 · MY 지갑 · bm-v1.195.0 화면(코치 · 일지 공유 글 날짜 · 게스트 모집 급수 칩)
  D) 신규 프레임 '코발트 카본(cobalt_carbon)' 장착 화면 · 일지 계산 분리(js/log-logic.js)

  실행:
    LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu:/workspace/work/pwlibs2/lib/x86_64-linux-gnu \
      python3 test/verify-v1196.py local
    ... python3 test/verify-v1196.py live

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

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 8996
TAG = '196' if IS_LIVE else 'local196'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1217-196' if IS_LIVE else 'local-1217-196'
OUT = '/workspace/work/bm-check/downloads'
REPORT = os.path.join(OUT, 'verify-1217-196-%s.json' % ('live' if IS_LIVE else 'local'))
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

# 시드 — 코발트 카본을 이미 연 상태로 입고 있고, 하트 광고 2회를 오늘 이미 본 상태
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
  const ago = min => { const d = new Date(now.getTime() - min * 60000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' +
      p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); };
  const custom = { body:'power77', frame:'cobalt_carbon', string:'cobalt', grip:'cobalt_towel',
    stencil:'none', charm:'none', effect:'fire', initial:'',
    unlocked:['frame:cobalt_carbon','string:cobalt','grip:cobalt_towel','effect:fire'] };
  const rows = [];
  // 내 프로필 (+ 코발트 카본 장착)
  rows.push(D.toRow({ id:'pf_me_1217', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸', gear:{ custom: custom } } }));
  // 오늘 일지 (히어로 · 최근 일지 · 공유)
  rows.push(D.toRow({ id:'rec_today_1217', type:'기록', createdAt: stamp(0, 11, 0), date: ymd(0),
    userKey: meKey, nick:'조환비', cond:6, intensity:7, minutes:60, done:['풋워크','드라이브'],
    weakness:['헤어핀'], games:[{ a:21, b:15 }, { a:19, b:21 }], pain:['무릎'], note:'',
    team: JSON.stringify({ partner:'민호', rival:'지훈' }) }));
  // 지난 일지 둘 (지난 운동 그대로 · 파트너/라이벌 칩)
  rows.push(D.toRow({ id:'rec_1215_1217', type:'기록', createdAt: stamp(-2, 19, 0), date: ymd(-2),
    userKey: meKey, nick:'조환비', cond:5, intensity:8, minutes:90, done:['스매시','풋워크'],
    weakness:['백핸드'], games:[], pain:[], note:'',
    team: JSON.stringify({ partner:'민호', rival:'서준' }) }));
  rows.push(D.toRow({ id:'rec_1212_1217', type:'기록', createdAt: stamp(-5, 20, 0), date: ymd(-5),
    userKey: meKey, nick:'조환비', cond:7, intensity:6, minutes:70, done:['드라이브'],
    weakness:['헤어핀'], games:[], pain:[], note:'', team: '' }));
  // 오늘 광고 하트 2회 (2분 전 · 1분 전) — 오늘 2/5 · 쿨타임은 이미 지남
  rows.push(D.toRow({ id:'ad_1217_a', type:'광고하트', createdAt: ago(2), date: ymd(0),
    userKey: meKey, nick:'조환비', likes:1, target:'heart_reward', text: D.adTxNote('tx-seed-a') }));
  rows.push(D.toRow({ id:'ad_1217_b', type:'광고하트', createdAt: ago(1), date: ymd(0),
    userKey: meKey, nick:'조환비', likes:1, target:'heart_reward', text: D.adTxNote('tx-seed-b') }));
  // 승인된 코치 (코치 탭)
  rows.push(D.toRow({ id:'mentor_1217_a', type:'멘토신청', createdAt: stamp(-20, 10, 0), date: ymd(-20),
    nick:'네트앞여우', userKey:'u_coach_1217a', target:'admin', status:'승인',
    payload:{ type:'체육관 코치', affiliation:'나래울 배드민턴장', experience:'7년 · B조 리그 3회',
      awards:'시 대회 3위', intro:'스매시 폼과 어깨 부상 예방 위주로 봐드립니다.',
      proof:'협회 지도자 3급', status:'승인', submitted: stamp(-20, 10, 0), level:'B조', discipline:'복식' } }));
  // 옛 버전이 남긴 붙은 일지 공유 글 (날짜 띄어쓰기)
  rows.push(D.toRow({ id:'post_legacy_1217', type:'소셜', createdAt: stamp(-3, 20, 0), date: ymd(-3),
    nick:'코트지기', userKey:'u_other_1217', text:'12/3컨디션 6/10 · 아픈 곳 무릎',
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


def overlap(pg, sel='button, a, input, summary'):
    """눌러야 하는 것끼리 실제로 겹쳐 있는지 (4px 넘게) — 겹침 0 이면 빈 목록"""
    return pg.evaluate("""(sel) => {
      const fixed = (el) => {
        let p = el;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' || s.position === 'sticky') return true;
          p = p.parentElement;
        }
        return false;
      };
      const hiddenFold = (el) => {
        /* 접힌 <details> 안쪽은 레이아웃 상자가 남아 있어도 그려지지 않습니다(크롬 content-visibility) */
        const d = el.closest('details');
        if (d && !d.open && !el.closest('summary')) return true;
        let p = el;
        while (p && p !== document.body) {
          if (getComputedStyle(p).contentVisibility === 'hidden') return true;
          p = p.parentElement;
        }
        return !!el.closest('[hidden]');
      };
      const vis = (el) => {
        if (el.closest('#tabbar') || fixed(el) || hiddenFold(el)) return null;   /* 붙박이 탭바·접힌 접기는 겹침이 아님 */
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return null;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return null;
        if (r.bottom < 0 || r.top > window.innerHeight * 3) return null;
        return r;
      };
      const els = Array.from(document.querySelectorAll(sel)).map(el => ({ el, r: vis(el) })).filter(x => x.r);
      const hits = [];
      for (let i = 0; i < els.length; i++) {
        for (let j = i + 1; j < els.length; j++) {
          const a = els[i].r, b = els[j].r;
          if (els[i].el.contains(els[j].el) || els[j].el.contains(els[i].el)) continue;
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 4 && h > 4) {
            const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-charge') ||
              el.getAttribute('data-tab') || el.getAttribute('data-rk-part') || el.textContent || '').trim().slice(0, 18);
            hits.push(t(els[i].el) + ' × ' + t(els[j].el));
          }
        }
      }
      return hits.slice(0, 6);
    }""", sel)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        def boot(hash_start, reseed=False):
            if reseed:
                pg.evaluate(AUTH)
            pg.goto(BASE + '?nocache=' + TAG, wait_until='load')
            if not reseed:
                pg.evaluate(AUTH)
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(400)
            n = pg.evaluate(SEED)
            pg.evaluate("(h) => { location.hash = h; }", hash_start)
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(1400)
            return n

        def shot(name):
            pg.screenshot(path=OUT + '/' + PREFIX + '-' + name + ('' if w == 390 else '-320') + '.png')
            print('  shot ' + PREFIX + '-' + name + ('' if w == 390 else '-320') + '.png', flush=True)

        # ---------- ⓪ Day 28-A · 버전/캐시 키 ----------
        n = boot('#/my')
        check('%d 시드 행 %d개' % (w, n), n == 8, 'rows=%s' % n)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=196';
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
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            logicBefore: idx.indexOf('js/log-logic.js') >= 0 && idx.indexOf('js/log-logic.js') < idx.indexOf('js/views/log.js'),
            logicApi: typeof BM.logLogic === 'object' && typeof BM.logLogic.fillSummary === 'function',
            viewUsesLogic: !!(BM.views && BM.views.log && BM.views.log.fillSummary === BM.logLogic.fillSummary),
            swShell: sw.indexOf("'./js/log-logic.js'") >= 0
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.196.0' % w, ver.get('sw') == 'bm-v1.196.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.196.0' % w,
              ver.get('app') == 'v1.196.0' and ver.get('push') == 'v1.196.0' and ver.get('rev') == '1.196.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v=20261217-1 한 곳' % w,
              ver.get('styles') == ['styles.css?v=20261217-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.196.0(192)' % w,
              ver.get('twaName') == '1.196.0' and ver.get('twaCode') == 192,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ js/log-logic.js 가 views/log.js 앞 · 프리캐시 포함' % w,
              ver.get('logicBefore') and ver.get('swShell'), {'order': ver.get('logicBefore'), 'shell': ver.get('swShell')})
        check('%d ⓪ BM.logLogic 이 살아 있고 views/log 가 그 계산을 쓴다' % w,
              ver.get('logicApi') and ver.get('viewUsesLogic'),
              {'api': ver.get('logicApi'), 'view': ver.get('viewUsesLogic')})

        if IS_LIVE:
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.196.0 하나' % w,
                  swc.get('keys') == ['bm-v1.196.0'], swc)

        # ---------- MY · 하트 카드 (C) ----------
        my = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const card = document.querySelector('[data-region="heart"]');
          const live = BM.myLogic.heartLimits(st.data.hearts);
          return {
            balance: st.data.hearts.balance, adStat: live.adStat, checkedIn: live.checkedInToday,
            cardBalance: card ? (card.querySelector('.heartchip') || {}).textContent : null,
            adStatText: card ? ((card.querySelector('[data-ad-stat]') || {}).textContent || '') : '',
            adLeft: card ? ((card.querySelector('[data-ad-left-t]') || {}).textContent || '').replace(/\\s+/g, ' ') : '',
            racketCol: card ? null : (document.querySelector('[data-racket-col]') || {}).textContent,
            colAttr: (document.querySelector('[data-racket-col]') || {}).getAttribute ? document.querySelector('[data-racket-col]').getAttribute('data-racket-col') : '',
            colText: (document.querySelector('[data-racket-col]') || {}).textContent || '',
            ledger: document.querySelectorAll('[data-region="heart"] .ledger li').length,
            adBtnDisabled: (() => { const b = document.querySelector('[data-ad-btn]'); return b ? b.disabled : null; })(),
            colExpect: (() => {
              const c = BM.myLogic.racketCollection(BM.racketcustom.customOf(st.me), BM.racketcustom);
              return c.owned + '/' + c.total;
            })()
          };
        }""")
        check('%d MY 하트 카드: 잔액 %s · 오늘 광고 2/5' % (w, my['balance']),
              my['cardBalance'] == str(my['balance']) and my['adStatText'] == '2/5', my)
        check('%d MY 하트 카드: 오늘 남은 광고 줄 · 하트 내역' % w,
              '3/5' in my['adLeft'] and my['ledger'] >= 1, {'left': my['adLeft'], 'ledger': my['ledger']})
        check('%d MY 라켓 파츠 줄: N/100 (코발트 카본까지 100품목)' % w,
              (my['colAttr'] or '').endswith('/100') and my['colAttr'] == my['colExpect'],
              {'attr': my['colAttr'], 'expect': my['colExpect'], 'text': my['colText']})
        mo = overflow(pg)
        check('%d MY 화면 가로 넘침 0' % w, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)
        ov = overlap(pg)
        check('%d MY 화면 겹침 0' % w, ov == [], ov)
        shot('my')

        # ---------- 하트 시트 (C · openHeartSheet) ----------
        pg.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' })")
        pg.wait_for_timeout(600)
        sheet = pg.evaluate("""() => {
          const wrap = document.querySelector('#sheet');
          if (!wrap) return { open: false };
          const panel = wrap.querySelector('.sheet__panel');
          const pr = panel.getBoundingClientRect();
          return {
            open: true,
            title: (wrap.querySelector('.sheet__head h2') || {}).textContent || '',
            checkin: !!wrap.querySelector('[data-charge="checkin"]'),
            checkinDisabled: (wrap.querySelector('[data-charge="checkin"]') || {}).disabled,
            ad: !!wrap.querySelector('[data-charge="ad"]'),
            adSub: ((wrap.querySelector('[data-ad-sub]') || {}).textContent || '').replace(/\\s+/g, ' '),
            adLeft: ((wrap.querySelector('[data-ad-left-t]') || {}).textContent || '').replace(/\\s+/g, ' '),
            inside: pr.top >= -1 && pr.bottom <= window.innerHeight + 1,
            head: pr.height
          };
        }""")
        check('%d 하트 시트: 열리고 화면 안에 들어온다' % w,
              sheet.get('open') and sheet.get('inside') and sheet['checkin'] and sheet['ad'], sheet)
        check('%d 하트 시트: 출석 · 광고 줄과 오늘 남은 횟수' % w,
              '2/5' in (sheet.get('adLeft') or '') or '3' in (sheet.get('adSub') or ''), sheet)
        mo2 = overflow(pg, '#sheet .sheet__panel *')
        ov2 = overlap(pg, '#sheet button')
        check('%d 하트 시트: 넘침 0 · 겹침 0' % w,
              mo2['over'] == [] and ov2 == [], {'overflow': mo2, 'overlap': ov2})
        shot('heart')

        # 출석 체크 — 한 번만 적립 (두 번째는 막힘)
        before = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        pg.click('#sheet [data-charge="checkin"]')
        pg.wait_for_timeout(1200)
        after1 = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const wrap = document.querySelector('#sheet');
          return { balance: st.data.hearts.balance, checked: st.data.hearts.checkedInToday,
            row: wrap ? (wrap.querySelector('[data-charge="checkin"]') || {}).disabled : null,
            sub: wrap ? ((wrap.querySelector('[data-checkin-sub]') || {}).textContent || '') : '' };
        }""")
        check('%d 출석 체크: 하트 +%d · 오늘 완료' % (w, after1['balance'] - before),
              after1['balance'] == before + 1 and after1['checked'] and after1['row'] is True, after1)
        pg.evaluate("""() => { const b = document.querySelector('#sheet [data-charge="checkin"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(700)
        after2 = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        check('%d 출석 체크는 하루 1회 (두 번째 클릭 +0)' % w, after2 == after1['balance'], {'before': after1['balance'], 'after': after2})

        # 광고 적립 규칙 — txId 중복 차단 · 30초 쿨타임
        ad = pg.evaluate("""async () => {
          const A = BM.app.ctx.store.actions;
          const bal = () => BM.app.ctx.store.state.data.hearts.balance;
          const b0 = bal();
          const r1 = await A.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-e2e-196' });
          const b1 = bal();
          const r2 = await A.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-e2e-196' });
          const b2 = bal();
          await new Promise(r => setTimeout(r, 1400));   /* 같은 광고 잠금(1.2초)이 풀린 뒤에 다시 */
          const r3 = await A.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-e2e-196-b' });
          const b3 = bal();
          return { b0: b0, b1: b1, b2: b2, b3: b3,
            r1: r1 && { ok: r1.ok, gained: r1.gained, txId: r1.txId },
            r2: r2 && { ok: r2.ok, reason: r2.reason },
            r3: r3 && { ok: r3.ok, reason: r3.reason, retryAfter: r3.retryAfter } };
        }""")
        check('%d 광고 적립: 1회 +하트 (오늘 3/5)' % w,
              ad['r1'] and ad['r1']['ok'] and ad['b1'] > ad['b0'], ad)
        check('%d 광고 txId 중복 차단: 같은 거래 ID 두 번째는 +0 (duplicate)' % w,
              ad['r2'] and ad['r2']['ok'] is False and ad['r2']['reason'] == 'duplicate' and ad['b2'] == ad['b1'], ad)
        check('%d 광고 30초 쿨타임: 바로 다음 광고는 막힌다 (cooldown · 남은 초 > 0)' % w,
              ad['r3'] and ad['r3']['reason'] == 'cooldown' and (ad['r3'].get('retryAfter') or 0) > 0 and ad['b3'] == ad['b2'], ad)

        # MY 카드에도 쿨타임이 보이고 광고 단추가 잠깐 잠긴다
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)
        cool = pg.evaluate("""() => {
          BM.app.ctx.refresh();
          const b = document.querySelector('[data-ad-btn]');
          const card = document.querySelector('[data-region="heart"]');
          return { disabled: b ? b.disabled : null,
            sub: ((card && card.querySelector('[data-ad-sub]') || {}).textContent || '').replace(/\\s+/g, ' ') };
        }""")
        check('%d MY 하트 카드: 쿨타임 동안 광고 단추 잠김 · 남은 초 표시' % w,
              cool['disabled'] is True and '초' in (cool['sub'] or ''), cool)

        # ---------- 광고 일일 5회 한도 ----------
        pg.evaluate("""() => {
          const BM = window.BM, D = BM.domain;
          const sess = BM.auth.session(); const meKey = BM.auth.meKeyFor(sess);
          const rowsKey = BM.auth.rowsKeyFor(sess);
          const rows = JSON.parse(localStorage.getItem(rowsKey) || '[]');
          const now = new Date(); const p2 = n => String(n).padStart(2, '0');
          const stamp = () => now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' +
            p2(now.getHours()) + ':' + p2(now.getMinutes()) + ':' + p2(now.getSeconds());
          ['tx-limit-c','tx-limit-d'].forEach((tx, i) => {
            rows.push(D.toRow({ id: 'ad_limit_' + i, type: '광고하트', createdAt: stamp(), date: D.todayKey ? D.todayKey() : stamp().slice(0,10),
              userKey: meKey, nick: '조환비', likes: 1, target: 'heart_reward', text: D.adTxNote(tx) }));
          });
          localStorage.setItem(rowsKey, JSON.stringify(rows));
          return rows.length;
        }""")
        pg.reload(wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
        pg.wait_for_timeout(1200)
        lim = pg.evaluate("""async () => {
          const st = BM.app.ctx.store.state;
          const A = BM.app.ctx.store.actions;
          const card = document.querySelector('[data-region="heart"]');
          const r = await A.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-limit-new' });
          return { used: st.data.hearts.adUsedToday, stat: ((card.querySelector('[data-ad-stat]') || {}).textContent || ''),
            disabled: (() => { const b = document.querySelector('[data-ad-btn]'); return b ? b.disabled : null; })(),
            alt: ((card.querySelector('[data-alt-earn]') || {}).textContent || '').replace(/\\s+/g, ' '),
            reason: r && r.reason, ok: r && r.ok };
        }""")
        check('%d 광고 일일 5회 한도: 5/5 · 단추 잠김 · 대체 적립 안내' % w,
              lim['used'] == 5 and lim['stat'] == '5/5' and lim['disabled'] is True and lim['alt'] != '', lim)
        check('%d 광고 일일 5회 한도: 6번째 적립은 limit' % w,
              lim['ok'] is False and lim['reason'] == 'limit', lim)
        pg.evaluate("""() => {
          const c = document.querySelector('[data-region="heart"]');
          if (c) window.scrollTo(0, Math.max(0, c.getBoundingClientRect().top + window.scrollY - 70));
        }""")
        pg.wait_for_timeout(400)
        shot('heart-limit')

        # ---------- D · 코발트 카본 장착 화면 ----------
        pg.evaluate("() => { location.hash = '#/my'; }")
        pg.wait_for_timeout(700)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1600)
        rk = pg.evaluate("""() => {
          const wrap = document.querySelector('#sheet');
          if (!wrap) return { open: false };
          const chip = wrap.querySelector('[data-rk-part="frame:cobalt_carbon"]');
          const on = wrap.querySelector('[data-rk-part].is-on');
          const canvas = wrap.querySelector('canvas');
          const st = BM.app.ctx.store.state;
          return {
            open: true, title: (wrap.querySelector('.sheet__head h2') || {}).textContent || '',
            chip: !!chip,
            chipText: chip ? (chip.textContent || '').replace(/\\s+/g, ' ').trim() : '',
            chipOn: chip ? chip.getAttribute('aria-pressed') : null,
            onId: on ? on.getAttribute('data-rk-part') : null,
            canvas: !!canvas && canvas.width > 10,
            equipped: (BM.racketcustom.customOf(st.me) || {}).frame,
            color: BM.racketcustom.colorOf('frame', 'cobalt_carbon'),
            total: BM.myLogic.racketCollection(BM.racketcustom.customOf(st.me), BM.racketcustom).total
          };
        }""")
        check('%d 꾸미기 시트: 프레임 칸에 코발트 카본이 있고 지금 입고 있다' % w,
              rk.get('open') and rk.get('chip') and rk.get('chipOn') == 'true', rk)
        check('%d 꾸미기 시트: 코발트 카본 = #1e4fa3 · 에픽 3❤ · 전체 100품목' % w,
              rk.get('color') == '#1e4fa3' and rk.get('total') == 100 and '코발트 카본' in (rk.get('chipText') or ''), rk)
        check('%d 꾸미기 시트: 3D 쇼룸 캔버스가 살아 있다' % w, rk.get('canvas') is True, rk)
        mo3 = overflow(pg, '#sheet .sheet__panel *')
        ov3 = overlap(pg, '#sheet .rkpart, #sheet .rk3d__tab')
        check('%d 꾸미기 시트: 넘침 0 · 파츠 칸 겹침 0' % w, mo3['over'] == [] and ov3 == [], {'overflow': mo3, 'overlap': ov3})
        shot('racket-cobalt')
        # 프레임 파츠 칸까지 스크롤해 '코발트 카본 · 보유' 칸을 한 장 더
        pg.evaluate("""() => {
          const g = document.querySelector('#sheet [data-rk-part="frame:cobalt_carbon"]');
          if (g) g.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(600)
        chip2 = pg.evaluate("""() => {
          const c = document.querySelector('#sheet [data-rk-part="frame:cobalt_carbon"]');
          if (!c) return null;
          const r = c.getBoundingClientRect();
          return { top: Math.round(r.top), visible: r.top >= 0 && r.bottom <= window.innerHeight + 2,
            on: c.getAttribute('aria-pressed') };
        }""")
        check('%d 꾸미기 시트: 프레임 칸까지 스크롤하면 코발트 카본 칸이 화면에 보인다' % w,
              bool(chip2) and chip2['visible'] and chip2['on'] == 'true', chip2)
        shot('racket-frame')
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- 일지 · Day 27(계산 분리) 회귀 ----------
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(1500)
        lg = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const recs = st.data.records;
          const prev = BM.logLogic.lastFillSource(st);
          const html = document.getElementById('main').innerHTML;
          return {
            hero: !!document.querySelector('.card--hero'),
            sessions: (document.querySelector('.hero__stat strong') || {}).textContent || '',
            fillPreview: prev ? BM.logLogic.fillSummary(prev) : '',
            fillInHtml: prev ? html.indexOf(BM.logLogic.fillSummary(prev).split(' · ')[0]) >= 0 : false,
            saveBtn: !!document.querySelector('[data-act="save-log"]'),
            challenge: document.querySelectorAll('[data-region="challenge"]').length,
            summarySame: BM.views.log.fillSummary(recs[0]) === BM.logLogic.fillSummary(recs[0]),
            ai: document.querySelectorAll('.card--ai, [data-region="ai"]').length,
            errors: 0
          };
        }""")
        check('%d 일지: 히어로 요약 · 저장 버튼 · 주간 챌린지' % w,
              lg['hero'] and lg['saveBtn'] and lg['challenge'] >= 1, lg)
        check('%d 일지: 지난 운동 요약이 js/log-logic.js 값 그대로 화면에 있다' % w,
              lg['summarySame'] and (lg['fillPreview'] == '' or lg['fillInHtml']), lg)
        mo4 = overflow(pg)
        ov4 = overlap(pg)
        check('%d 일지 화면: 가로 넘침 0 · 겹침 0' % w, mo4['over'] == [] and mo4['scrollW'] <= mo4['innerW'] + 1 and ov4 == [],
              {'overflow': mo4, 'overlap': ov4})
        shot('log')

        # 일지 저장 (기존 핵심 버튼) — 오늘 일지가 하나 늘어난다
        saved = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const before = st.data.records.length;
          st.drafts.log.minutes = 45;
          st.drafts.log.intensity = 6;
          st.drafts.log.cond = 6;
          BM.app.ctx.refresh();
          return before;
        }""")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"save-log\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(1500)
        after = pg.evaluate("""() => ({
          n: BM.app.ctx.store.state.data.records.length,
          toast: (document.querySelector('.toast') || {}).textContent || ''
        })""")
        check('%d 일지 저장 단추: 오늘 일지 저장 (%d → %d)' % (w, saved, after['n']), after['n'] > saved, after)
        shot('log-saved')

        # ---------- bm-v1.195.0 회귀 ① 코치 ----------
        pg.evaluate("() => { location.hash = '#/coach'; }")
        pg.wait_for_timeout(1300)
        co = pg.evaluate("""() => {
          const root = document.querySelector('[data-view="coach"]') || document.getElementById('main');
          const note = root.querySelector('[data-coach-demo-note]');
          const cards = root.querySelectorAll('.coachcard');
          const logins = root.querySelectorAll('[data-coach-login]');
          return { note: !!note, noteCount: root.querySelectorAll('.coachnote').length,
            noteH: note ? Math.round(note.getBoundingClientRect().height) : 0,
            cards: cards.length, logins: logins.length,
            firstTop: cards[0] ? Math.round(cards[0].getBoundingClientRect().top) : -1 };
        }""")
        check('%d 코치 탭: 안내 한 줄 · 카드 첫 화면 · 로그인 단추' % w,
              co['note'] and co['noteCount'] == 1 and co['noteH'] <= 56 and co['cards'] >= 1
              and co['firstTop'] >= 0 and co['firstTop'] < 844 and co['logins'] == co['cards'], co)
        mo5 = overflow(pg)
        ov5 = overlap(pg)
        check('%d 코치 화면: 넘침 0 · 겹침 0' % w, mo5['over'] == [] and ov5 == [], {'overflow': mo5, 'overlap': ov5})
        shot('coach')
        pg.click('[data-coach-login]')
        pg.wait_for_timeout(900)
        gate = pg.evaluate("""() => ({ gate: document.body.classList.contains('is-gate'),
          start: !!document.querySelector('.view--start') })""")
        check('%d 코치 로그인 단추 → 로그인 화면' % w, gate['gate'] and gate['start'], gate)

        # ---------- bm-v1.195.0 회귀 ② 일지 공유 글 날짜 띄어쓰기 · ③ 게스트 모집 급수 ----------
        boot('#/community')
        pg.wait_for_timeout(700)
        legacy = pg.evaluate("""() => {
          const texts = Array.from(document.querySelectorAll('.post__text')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          return { spaced: texts.some(t => t === '12/3 컨디션 6/10 · 아픈 곳 무릎'),
            glued: texts.some(t => t.indexOf('12/3컨디션') >= 0) };
        }""")
        check('%d 커뮤니티: 옛 일지 공유 글도 날짜와 본문이 띄어 보인다' % w,
              legacy['spaced'] and not legacy['glued'], legacy)
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(250)
        pg.click('[data-topics] [data-topic="게스트 모집"]')
        pg.wait_for_timeout(700)
        guest = pg.evaluate("""() => {
          const host = document.querySelector('[data-vitelevel]');
          if (!host) return { ok: false };
          const chips = Array.from(host.querySelectorAll('.chip')).map(b => b.getAttribute('data-vitelevel-val'));
          return { ok: true, hasRange: ['초심~D조', 'D조~C조', 'C조~B조', 'B조~A조 이상'].every(v => chips.indexOf(v) >= 0),
            count: chips.length };
        }""")
        check('%d 커뮤니티: 게스트 모집 급수 범위 칩 4종' % w, guest.get('ok') and guest.get('hasRange'), guest)
        mo6 = overflow(pg)
        ov6 = overlap(pg)
        check('%d 커뮤니티 화면: 넘침 0 · 겹침 0' % w, mo6['over'] == [] and ov6 == [], {'overflow': mo6, 'overlap': ov6})
        shot('community')

        # ---------- 기존 핵심 버튼: 다섯 탭 이동 ----------
        tabs = pg.evaluate("""async () => {
          const out = [];
          for (const id of ['log', 'matching', 'community', 'coach', 'my']) {
            const b = document.querySelector('[data-tab="' + id + '"]');
            if (!b) { out.push(id + ':none'); continue; }
            b.click();
            await new Promise(r => setTimeout(r, 500));
            out.push(id + ':' + (BM.app.ctx.store.state.ui.tab === id ? 'ok' : 'x'));
          }
          return out;
        }""")
        check('%d 핵심 버튼: 다섯 탭 모두 이동' % w,
              all(t.endswith(':ok') for t in tabs), tabs)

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
    print('  FAIL:', c['name'], '|', c['detail'][:400], flush=True)
with open(REPORT, 'w') as f:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
