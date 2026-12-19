#!/usr/bin/env python3
"""bm-v1.201.0 — 하트 상태 한곳 관리(Day 30) · 코발트 윙(102품목) 점검 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.201.0 · app/push v1.201.0 · 3D REV 1.201.0 · styles.css?v=20261219-1 · TWA 1.201.0(197)
  B) 모바일 320×568 · 390×844 — 가로 넘침 0 · 겹침 0 · 콘솔 0 · 예외 0 · CSP 0
  C) 하트 한곳 관리 — BM.ads.heartSummary 값 9종(잔액·매칭 비용·남은 광고·출석 가능·남은 무료 횟수/하트·
     지금 광고 가능·쿨타임) + canAfford/shortOf, 그리고 같은 값이 매칭 카드 · MY 하트 카드 · 충전 시트에 그대로
  D) 코발트 윙 — 참 11번째 · #1e4fa3/#e8f3ff · 2❤ · 2D 미니 라켓·캔버스·꾸미기 시트 칩 · 102품목 SQL
  E) 기존 핵심 버튼 — 다섯 탭 · 일지 저장 · 하트 시트(출석 줄)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1201.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1201.py live
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
PORT = 9011
TAG = '201' if IS_LIVE else 'local201'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1219-201' if IS_LIVE else 'local-1219-201'
OUT = '/workspace/work/bm-check/downloads'
REPORT = os.path.join(OUT, 'verify-1219-201-%s.json' % ('live' if IS_LIVE else 'local'))
os.makedirs(OUT, exist_ok=True)

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""

httpd = None
if not IS_LIVE:
    httpd = bm198.serve(PORT)

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:700]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


SUMMARY_JS = r"""
() => {
  const A = BM.ads;
  const now = Date.now();
  const h = { balance: 5, checkinReward: 1, canCheckIn: true, checkedInToday: false,
    adReward: 1, adLimit: 5, adUsedToday: 2, adCooldownSec: 30, nextAdAt: now + 8000,
    matchCost: 2, giftCost: 1 };
  const s = A.heartSummary(h, now);
  const full = { balance: s.balance, matchCost: s.matchCost, giftCost: s.giftCost,
    adRemaining: s.adRemaining, canCheckIn: s.canCheckIn, freeChancesLeft: s.freeChancesLeft,
    freeHeartsLeft: s.freeHeartsLeft, canWatchAd: s.canWatchAd, cooldownLeft: s.cooldownLeft,
    afford2: s.canAfford(2), afford3: s.canAfford(3), afford9: s.canAfford(9),
    short9: s.shortOf(9), short2: s.shortOf(2) };
  /* store 를 넣어도 같은 값(화면이 쓰는 길) */
  const live = A.heartSummary(BM.app.ctx.store.state);
  const raw = (BM.app.ctx.store.state.data.hearts || {}).balance || 0;
  const done = A.heartSummary({ balance: 0, canCheckIn: false, checkedInToday: true,
    adLimit: 5, adUsedToday: 5, adReward: 1, checkinReward: 1 });
  return { full: full, liveBalance: live.balance, rawBalance: raw,
    liveAffordMatch: live.canAfford(live.matchCost), done: { canWatchAd: done.canWatchAd,
      freeChancesLeft: done.freeChancesLeft, freeHeartsLeft: done.freeHeartsLeft,
      canCheckIn: done.canCheckIn, short9: done.shortOf(9) },
    hasFn: typeof A.summary === 'function' && typeof A.heartSummary === 'function' };
}
"""

CHARM_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('charm');
  const it = RC.itemOf('charm', 'cobalt_wing');
  const svg = RC.svg({ charm: 'cobalt_wing', unlocked: ['charm:cobalt_wing'] });
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  /* 캔버스(공유 카드·영상이 쓰는 drawRacket)에 코발트가 실제로 칠해지는지 */
  let cobaltPx = 0, featherPx = 0;
  try {
    const cv = document.createElement('canvas');
    cv.width = 300; cv.height = 360;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 150, 180, 320, { charm: 'cobalt_wing', unlocked: ['charm:cobalt_wing'] }, {});
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], bb = d[i + 2];
      if (Math.abs(r - 30) < 26 && Math.abs(gg - 79) < 26 && Math.abs(bb - 163) < 26 && d[i + 3] > 120) cobaltPx++;
      if (Math.abs(r - 232) < 14 && Math.abs(gg - 243) < 14 && Math.abs(bb - 255) < 14 && d[i + 3] > 160) featherPx++;
    }
  } catch (e) { /* 그리기 실패는 0 으로 남깁니다 */ }
  return {
    count: list.length, last: list[list.length - 1].id, order: list.map(x => x.id),
    it: it ? { name: it.name, color: it.color, color2: it.color2, heart: it.heart, rarity: it.rarity } : null,
    price: RC.priceOf('charm', 'cobalt_wing'),
    svgHasTag: svg.indexOf('#1e4fa3') >= 0, svgHasFeather: svg.indexOf('#e8f3ff') >= 0,
    parts: parts, total: parts + Object.keys(RC.BODIES).length,
    cobaltPx: cobaltPx, featherPx: featherPx
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        def shot(name, clip=None):
            args = {'format': 'png', 'captureBeyondViewport': False}
            if clip:
                args['clip'] = clip
            path = OUT + '/' + PREFIX + '-' + name + ('' if w == 390 else '-320') + '.png'
            pg.screenshot(path=path, clip=clip)
            print('  shot ' + os.path.basename(path), flush=True)

        def boot():
            bm198.boot(pg, BASE, tag=TAG)
            pg.wait_for_timeout(1500)

        boot()

        # ---------- A · 버전 ----------
        ver = pg.evaluate(r"""async () => {
          const q = '?x=201';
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
        check('%d ⓪ sw.js VERSION = bm-v1.201.0' % w, ver.get('sw') == 'bm-v1.201.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.201.0' % w,
              ver.get('app') == 'v1.201.0' and ver.get('push') == 'v1.201.0' and ver.get('rev') == '1.201.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261219-1' % w,
              ver.get('styles') == ['styles.css?v=20261219-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.201.0(197)' % w,
              ver.get('twaName') == '1.201.0' and ver.get('twaCode') == 197,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.201.0 하나' % w,
                  swc.get('keys') == ['bm-v1.201.0'], swc)

        # ---------- C · 하트 한곳 관리 ----------
        sumj = pg.evaluate(SUMMARY_JS)
        f = sumj['full']
        check('%d 하트: summary 함수가 heartSummary · summary 두 이름으로 있다' % w, sumj.get('hasFn'), sumj.get('hasFn'))
        check('%d 하트: 잔액 · 매칭 비용 · 선물 비용(5 · 2 · 1)' % w,
              f['balance'] == 5 and f['matchCost'] == 2 and f['giftCost'] == 1,
              {'balance': f['balance'], 'match': f['matchCost'], 'gift': f['giftCost']})
        check('%d 하트: 남은 광고 3 · 남은 무료 횟수 4 · 남은 무료 하트 4 · 출석 가능' % w,
              f['adRemaining'] == 3 and f['freeChancesLeft'] == 4 and f['freeHeartsLeft'] == 4
              and f['canCheckIn'] is True,
              {'ad': f['adRemaining'], 'chances': f['freeChancesLeft'], 'hearts': f['freeHeartsLeft'],
               'checkin': f['canCheckIn']})
        check('%d 하트: 쿨타임 8초면 canWatchAd false · cooldownLeft 8' % w,
              f['canWatchAd'] is False and f['cooldownLeft'] == 8,
              {'canWatchAd': f['canWatchAd'], 'cooldownLeft': f['cooldownLeft']})
        check('%d 하트: canAfford/shortOf (2 가능 · 3 가능 · 9 불가 · 9는 4개 부족 · 2는 0개 부족)' % w,
              f['afford2'] is True and f['afford3'] is True and f['afford9'] is False
              and f['short9'] == 4 and f['short2'] == 0,
              {'a2': f['afford2'], 'a3': f['afford3'], 'a9': f['afford9'], 's9': f['short9'], 's2': f['short2']})
        check('%d 하트: store 를 넣으면 화면 잔액과 같은 값' % w,
              sumj['liveBalance'] == sumj['rawBalance'],
              {'summary': sumj['liveBalance'], 'store': sumj['rawBalance']})
        d = sumj['done']
        check('%d 하트: 다 쓴 날(광고 5/5 · 출석 완료) canWatchAd false · 남은 0 · 9는 9개 부족' % w,
              d['canWatchAd'] is False and d['freeChancesLeft'] == 0 and d['freeHeartsLeft'] == 0
              and d['canCheckIn'] is False and d['short9'] == 9, d)

        # 화면이 같은 숫자를 읽는지 — 매칭 카드 · MY 하트 카드 · 충전 시트
        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(900)
        cards = pg.evaluate("""() => {
          const text = (sel) => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : ''; };
          const s = BM.ads.heartSummary(BM.app.ctx.store.state);
          return { mycard: text('.mycard__hearts'), pcard: text('.pcard__cost'), balance: s.balance,
            matchCost: s.matchCost };
        }""")
        check('%d 화면: 매칭 내 카드 · 카드 하트 안내가 summary 잔액과 같다' % w,
              ('하트 ' + str(cards['balance'])) in cards['mycard']
              and ('보유 ' + str(cards['balance']) + '개') in cards['pcard']
              and (str(cards['matchCost']) + '개 차감') in cards['pcard'],
              cards)
        mo = pg.evaluate(bm198.OVERFLOW)
        ov = pg.evaluate(bm198.OVERLAP)
        check('%d 매칭 화면: 가로 넘침 0 · 겹침 0' % w,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
              {'overflow': mo, 'overlap': ov})

        # 새 매칭 요청 편지지가 위를 덮으면 하트 카드가 보이지 않습니다 — 캐프처 전에 닫습니다
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} const c = document.querySelectorAll('#sheet [data-close]'); c.forEach(x => x.click()); }")
        pg.wait_for_timeout(400)
        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(1000)
        myj = pg.evaluate("""() => {
          const s = BM.ads.heartSummary(BM.app.ctx.store.state);
          const chip = document.querySelector('.heartchip');
          const stat = document.querySelector('[data-ad-stat]');
          const left = document.querySelector('[data-ad-left-t]');
          const free = document.querySelector('[data-free]');
          return { balance: s.balance, adRemaining: s.adRemaining, adLimit: s.adLimit,
            chip: chip ? chip.textContent.trim() : '', stat: stat ? stat.textContent.trim() : '',
            left: left ? left.textContent.trim() : '', free: free ? free.textContent.trim() : '',
            canWatchAd: s.canWatchAd, ad: !!(document.querySelector('[data-ad-btn]') || {}).disabled };
        }""")
        check('%d 화면: MY 하트 카드 숫자 = summary 잔액 · 오늘 광고 N/5' % w,
              myj['chip'] == str(myj['balance']) and myj['stat'] == ('%d/%d' % (myj['adLimit'] - myj['adRemaining'], myj['adLimit']))
              and ('%d/%d' % (myj['adRemaining'], myj['adLimit'])) in myj['left'],
              myj)
        shot('heart')
        # 하트 카드 자체도 한 장 — 화면을 카드 앞으로 훅 내립니다
        pg.evaluate("() => { const e = document.querySelector('[data-region=\"heart\"]'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -60); }")
        pg.wait_for_timeout(600)
        shot('heart-card')

        pg.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' })")
        pg.wait_for_timeout(800)
        sheet = pg.evaluate("""() => {
          const wrap = document.querySelector('#sheet');
          if (!wrap) return { open: false };
          const s = BM.ads.heartSummary(BM.app.ctx.store.state);
          const t = (sel) => { const e = wrap.querySelector(sel); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : ''; };
          return { open: true, balance: s.balance, matchCost: s.matchCost,
            intro: t('.sheet__text'), chance: t('[data-chance-t]'), checkin: !!wrap.querySelector('[data-charge="checkin"]'),
            spend: wrap.querySelectorAll('[data-spend]').length,
            spendText: t('[data-spend-list]') };
        }""")
        check('%d 화면: 하트 시트 안내·남은 적립 줄이 summary 값과 같다' % w,
              sheet.get('open') and ('지금 ' + str(sheet.get('balance')) + '개') in str(sheet.get('intro'))
              and ('남은 무료 적립' in str(sheet.get('chance')))
              and sheet.get('spend') == 3
              and (str(sheet.get('matchCost')) + '❤') in str(sheet.get('spendText')),
              sheet)
        shot('heart-sheet')
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(500)

        # ---------- D · 코발트 윙 ----------
        ch = pg.evaluate(CHARM_JS)
        check('%d 참: 11종 · 코발트 윙이 맨 뒤' % w,
              ch['count'] == 11 and ch['last'] == 'cobalt_wing'
              and ch['order'][-2] == 'wing_tag', ch['order'])
        check('%d 참: 코발트 윙 = #1e4fa3 / #e8f3ff / 2❤ 레어' % w,
              ch['it'] and ch['it']['color'] == '#1e4fa3' and ch['it']['color2'] == '#e8f3ff'
              and ch['it']['heart'] == 2 and ch['it']['rarity'] == 'rare'
              and ch['price'] == 2, ch['it'])
        check('%d 참: 2D 미니 라켓 SVG 가 태그·깃 두 색을 함께 그린다' % w,
              ch['svgHasTag'] and ch['svgHasFeather'], ch)
        check('%d 참: 캔버스(공유 카드)에도 코발트 태그·아이스 실버 깃 픽셀' % w,
              ch['cobaltPx'] > 20 and ch['featherPx'] > 10,
              {'cobaltPx': ch['cobaltPx'], 'featherPx': ch['featherPx']})
        check('%d 품목: 파츠 98 + 바디 4 = 102' % w, ch['parts'] == 98 and ch['total'] == 102,
              {'parts': ch['parts'], 'total': ch['total']})

        # 꾸미기 시트 — 참 탭에 코발트 윙 칩이 서고, 눌러 입을 수 있다
        pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
        pg.wait_for_timeout(2600)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
        chip = pg.evaluate("""() => {
          const tabs = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]'));
          const tab = tabs.find(t => t.getAttribute('data-rk-slot') === 'charm');
          if (tab) tab.click();
          return { tabs: tabs.length, clicked: !!tab };
        }""")
        pg.wait_for_timeout(800)
        panel = pg.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('#sheet [data-rk-part]'));
          const el = chips.find(c => c.getAttribute('data-rk-id') === 'cobalt_wing');
          if (!el) return { found: false, chips: chips.length };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, chips: chips.length, text: el.textContent.replace(/\\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
        }""")
        check('%d 꾸미기: 참 탭에 코발트 윙 칸이 화면 안에 선다' % w,
              panel.get('found') and panel.get('inView') and '코발트 윙' in panel.get('text'),
              panel)
        equipped = pg.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('#sheet [data-rk-part]'));
          const el = chips.find(c => c.getAttribute('data-rk-id') === 'cobalt_wing');
          if (el) el.scrollIntoView({ block: 'center' });
          if (el) el.click();
          return !!el;
        }""")
        pg.wait_for_timeout(700)
        # 첫 탭은 미리보기(하트 그대로) → 미리보기 줄의 [❤ 2개로 열기]를 눌러 실제로 입습니다
        buy = pg.evaluate("""() => {
          const b = document.querySelector('#sheet [data-rk-try-buy]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
          return !!b;
        }""")
        pg.wait_for_timeout(1400)
        wear = pg.evaluate("""() => {
          const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
          return { charm: c.charm, unlocked: c.unlocked.indexOf('charm:cobalt_wing') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d 꾸미기: 코발트 윙을 미리보기한 뒤 [❤ 2개로 열기]로 실제로 입는다' % w,
              equipped and buy and wear['charm'] == 'cobalt_wing' and wear['unlocked'] is True,
              {'wear': wear, 'buy': buy})
        # 토스트가 사라진 뒤 칩이 보이는 자리에서 한 장 더
        pg.wait_for_timeout(2600)
        pg.evaluate("""() => {
          const el = Array.from(document.querySelectorAll('#sheet [data-rk-part]'))
            .find(c => c.getAttribute('data-rk-id') === 'cobalt_wing');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(700)
        shot('racket-cobalt-wing-chip')
        shot('racket-cobalt-wing')
        bb = pg.evaluate("() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }")
        if bb:
            shot('racket-cobalt-wing-3d', {'x': bb['x'], 'y': bb['y'], 'width': bb['width'], 'height': bb['height'], 'scale': 1})
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(500)

        mo2 = pg.evaluate(bm198.OVERFLOW)
        ov2 = pg.evaluate(bm198.OVERLAP)
        check('%d MY 화면: 가로 넘침 0 · 겹침 0' % w,
              mo2['over'] == [] and mo2['scrollW'] <= mo2['innerW'] + 1 and ov2 == [],
              {'overflow': mo2, 'overlap': ov2})

        # ---------- E · CSP · 기존 핵심 버튼 ----------
        csp = pg.evaluate("() => window.__csp || []")
        check('%d CSP 위반 0' % w, len(csp) == 0, csp[:5])

        tabs = pg.evaluate("""async () => {
          const out = [];
          for (const id of ['log', 'matching', 'community', 'coach', 'my']) {
            const b = document.querySelector('[data-tab="' + id + '"]');
            if (!b) { out.push(id + ':none'); continue; }
            b.click();
            await new Promise(r => setTimeout(r, 450));
            out.push(id + ':' + (BM.app.ctx.store.state.ui.tab === id ? 'ok' : 'x'));
          }
          return out;
        }""")
        check('%d 핵심 버튼: 다섯 탭 모두 이동' % w, all(t.endswith(':ok') for t in tabs), tabs)

        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(800)
        before = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const n = st.data.records.length;
          st.drafts.log.minutes = 45; st.drafts.log.intensity = 6; st.drafts.log.cond = 6;
          BM.app.ctx.refresh();
          return n;
        }""")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\\'save-log\\']'); if (b) b.click(); }")
        pg.wait_for_timeout(1500)
        after = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        check('%d 핵심 버튼: 일지 저장 (%d → %d)' % (w, before, after), after > before, {'before': before, 'after': after})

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
with open(REPORT, 'w') as fh:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              fh, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
