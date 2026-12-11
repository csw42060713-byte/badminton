#!/usr/bin/env python3
"""bm-v1.170.0 점검 — 포레스트 카본 프레임 · Day 22 진행 표시 · MY/openHeartSheet 320·390 회귀.

  390×844 · 320×568 두 화면에서
   · 버전 (sw bm-v1.170.0 / app v1.170.0 / TWA 1.170.0(166) / 포레스트 카본 코드)
   · MY 첫 화면: 하트 지갑(잔액·오늘 얻음·오늘 광고) · 🎮 3D 배드민턴 치기 입구 · 겹침/넘침 0
   · 커스텀 라켓: 프레임 탭 → 포레스트 카본 칩(잠금 ❤2) → 첫 탭 미리보기(하트 그대로) →
     [❤ 2개로 열기] 로 해금(잔액 -2) → 3D 쇼룸 적용 · 가로 넘침 0 · 칩 안 잘림
   · openHeartSheet: 출석 단추를 누르면 곧바로 disabled + '확인 중…' 이고, 1.2초 뒤 풀린다
     (실패·성공 어느 쪽이든 잠긴 채 남지 않음) · 쿨타임 줄 · 320 에서도 넘침 0
   · 콘솔 오류 0 · CSP 위반 0 · 페이지 예외 0

  실행(로컬): BASE=http://127.0.0.1:8899/index.html?nocache=1170 python3 test/verify-v1170.py
  실행(라이브): python3 test/verify-v1170.py
"""
import datetime
import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1170_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1170'
PREFIX = os.environ.get('V1170_PREFIX') or 'live-v170'

probe_my = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const txt = (el) => el ? (el.textContent || '').replace(/\\s+/g, ' ').trim() : '';
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom),
             w: Math.round(r.width), h: Math.round(r.height) }; };
  const spill = (root) => {
    if (!root) return [];
    const out = [];
    Array.from(root.querySelectorAll('*')).forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
        out.push((n.tagName || '') + '.' + (n.className || '') + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
      }
    });
    return out.slice(0, 6);
  };
  const heart = q('[data-region="heart"]');
  const game = q('[data-act="play3d"]');
  const chip = q('.hdr .heartchip');
  const stats = all('[data-region="heart"] .heartstats strong').map((n) => txt(n));
  return {
    vw: window.innerWidth, docW: document.documentElement.scrollWidth,
    appVersion: (window.BM && BM.app && BM.app.version) || '',
    tab: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.ui.tab) || '',
    heartBox: box(heart), heartSpill: spill(heart),
    stats: stats,
    balance: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.data.hearts.balance),
    gameBox: box(game), gameText: txt(game), gameVisible: !!game,
    gameInViewport: game ? (box(game).l >= -1 && box(game).r <= window.innerWidth + 1) : false,
    headChip: txt(chip),
    heartCardHead: txt(q('[data-region="heart"] .card__head')),
    play3dTop: game ? box(game).t : null,
    heartTop: heart ? box(heart).t : null
  };
}
"""

probe_racket = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const txt = (el) => el ? (el.textContent || '').replace(/\\s+/g, ' ').trim() : '';
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom),
             w: Math.round(r.width), h: Math.round(r.height) }; };
  const sheet = q('#sheet');
  const forest = q('[data-rk-part="frame:forest"]');
  const tryBox = q('[data-rk-try]');
  const buy = q('[data-rk-try-buy]');
  const chips = all('.rkparts [data-rk-part]');
  const out = [];
  chips.forEach((n) => { const r = n.getBoundingClientRect();
    if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) out.push((n.className || '') + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); });
  return {
    vw: window.innerWidth, docW: document.documentElement.scrollWidth,
    sheetOpen: !!sheet,
    forestFound: !!forest,
    forestText: txt(forest),
    forestClasses: forest ? forest.className : '',
    forestPv: forest ? txt(forest.querySelector('.rkpart__pv')) : '',
    forestPrice: forest ? txt(forest.querySelector('.rkpart__p')) : '',
    frameTabOn: !!q('.rk3d__tab.is-on[data-rk-slot="frame"]'),
    frameCount: all('[data-rk-group="frame"] .rkparts [data-rk-part]').length,
    tryText: txt(tryBox),
    tryVisible: !!tryBox,
    buyBox: box(buy),
    buyInViewport: buy ? (box(buy).l >= -1 && box(buy).r <= window.innerWidth + 1) : false,
    chipSpill: out.slice(0, 6),
    balance: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.data.hearts.balance),
    gearFrame: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.me.gear.custom)
      ? window.BM.app.ctx.store.state.me.gear.custom.frame : '',
    unlocked: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.me.gear.custom
      && window.BM.app.ctx.store.state.me.gear.custom.unlocked) || [],
    three: !!(window.BM && window.BM.racketcustom && BM.racketcustom._last3d && BM.racketcustom._last3d.ready)
  };
}
"""

probe_heart = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const txt = (el) => el ? (el.textContent || '').replace(/\\s+/g, ' ').trim() : '';
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom),
             w: Math.round(r.width), h: Math.round(r.height) }; };
  const sheet = q('#sheet');
  const rows = all('#sheet .charge__row');
  const out = [];
  all('#sheet *').forEach((n) => { const r = n.getBoundingClientRect();
    if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) out.push((n.tagName || '') + '.' + (n.className || '') + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); });
  const overlap = [];
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i].getBoundingClientRect();
    if (a.right > window.innerWidth + 1) overlap.push('row' + i + ' ' + Math.round(a.left) + '~' + Math.round(a.right));
  }
  const cin = q('#sheet [data-charge="checkin"]');
  const ad = q('#sheet [data-ad-row]');
  return {
    vw: window.innerWidth, docW: document.documentElement.scrollWidth,
    sheetOpen: !!sheet,
    title: txt(q('#sheet .sheet__title') || q('#sheet h2')),
    rows: rows.length,
    checkinText: txt(cin),
    checkinSub: cin ? txt(cin.querySelector('[data-checkin-sub]')) : '',
    checkinDisabled: cin ? !!cin.disabled : null,
    checkinBusy: cin ? cin.classList.contains('is-busy') : null,
    adText: txt(ad),
    adSub: ad ? txt(ad.querySelector('[data-ad-sub]')) : '',
    meter: txt(q('#sheet [data-ad-left-t]')),
    hint: txt(q('#sheet [data-hint]')),
    rowBoxes: rows.map(box),
    overlap: overlap,
    spill: out.slice(0, 6)
  };
}
"""


def is_local():
    return ('127.0.0.1' in BASE) or ('localhost' in BASE)


def real_console(errs):
    """로컬(http://127.0.0.1)에서만 나는 구글 로그인 버튼(origin 403)은 배포 환경과 무관해 뺍니다."""
    if not is_local():
        return list(errs)
    return [e for e in errs if 'GSI_LOGGER' not in e and 'status of 403' not in e]


def close_sheets(pg):
    """열린 시트를 닫습니다 — 배경(backdrop)은 패널에 가려 클릭이 막히므로 닫기 단추를 씁니다."""
    for _ in range(4):
        btn = pg.locator('#sheet .sheet__panel .iconbtn[data-close]')
        if btn.count():
            try:
                btn.first.click(timeout=3000)
            except Exception:
                pg.keyboard.press('Escape')
            pg.wait_for_timeout(400)
        else:
            break


SET_TAB = """(tab) => { BM.app.ctx.store.actions.setTab(tab); BM.app.repaint(); }"""

OPEN_HEART = """(ms) => {
  const ctx = BM.app.ctx;
  const orig = ctx.actions.checkIn;
  ctx.actions.checkIn = function () {
    return new Promise(function (res) {
      setTimeout(function () { Promise.resolve(orig()).then(res, res); }, ms || 1200);
    });
  };
  BM.ads.openHeartSheet(ctx, { need: 6 });
  return true;
}"""


def main():
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    res = {'base': BASE, 'version': {}, 'viewports': {}, 'console_errors': [], 'csp_errors': [],
           'page_errors': [], 'shots': [], 'checks': []}

    def check(name, ok, detail=''):
        res['checks'].append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
        print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)

    # ---------- ① 배포 파일 ----------
    root = BASE.split('?')[0]
    sw = urllib.request.urlopen(root + '?cb=' + stamp if False else root + 'sw.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['sw'] = [l for l in sw.splitlines() if l.startswith('var VERSION')][0]
    rc = urllib.request.urlopen(root + 'js/racketcustom.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['forest'] = "id: 'forest', name: '포레스트 카본'" in rc
    ads = urllib.request.urlopen(root + 'js/ads.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['pressRow'] = 'function pressRow(btn, label, subSel)' in ads
    twaj = json.loads(urllib.request.urlopen(root + 'twa-manifest.json?cb=' + stamp, timeout=40).read().decode('utf-8'))
    res['version']['twa'] = [twaj.get('appVersionName'), twaj.get('appVersionCode')]
    print('version:', res['version'])
    check('배포: sw bm-v1.170.0', 'bm-v1.170.0' in res['version']['sw'], res['version']['sw'])
    check('배포: racketcustom 에 포레스트 카본(forest)', res['version']['forest'])
    check('배포: ads.js 에 pressRow 잠금 도우미', res['version']['pressRow'])
    check('배포: TWA 1.170.0(166)', res['version']['twa'] == ['1.170.0', 166], res['version']['twa'])

    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        for vw, vh in ((390, 844), (320, 568)):
            pg = b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=1,
                            is_mobile=True, has_touch=True)
            pg.set_default_timeout(25000)
            errs, csp, page_errs, bad = [], [], [], []
            pg.on('console', lambda m, e=errs, c=csp: (e.append(m.text) if m.type == 'error' else None,
                                                      c.append(m.text) if 'Content Security Policy' in m.text else None))
            pg.on('response', lambda r, bd=bad: (bd.append((r.status, r.url[:160])) if r.status >= 400 else None))
            pg.on('pageerror', lambda e, pe=page_errs: pe.append(str(e)))
            pg.goto(BASE + '&vw=%d' % vw, wait_until='networkidle')
            pg.wait_for_timeout(1400)
            guest = pg.locator('.start__guest')
            if guest.count():
                guest.first.click()
                pg.wait_for_timeout(2200)
            close_sheets(pg)
            key = str(vw)
            res['viewports'][key] = {}

            # ---------- ② MY 첫 화면 ----------
            pg.evaluate(SET_TAB, 'my')
            pg.wait_for_timeout(900)
            my = pg.evaluate(probe_my)
            my['console_errors'] = errs[:]; my['csp_errors'] = csp[:]; my['page_errors'] = page_errs[:]
            my['bad_responses'] = bad[:]
            if bad: print('  .. HTTP >=400:', bad[:6], flush=True)
            cache_keys = pg.evaluate("async () => { try { return await caches.keys(); } catch (e) { return []; } }")
            my['cacheKeys'] = cache_keys
            res['viewports'][key]['my'] = my
            print('%dx%d MY heart %s balance=%s game=%s docW=%d' % (
                vw, vh, my['stats'], my['balance'], my['gameVisible'], my['docW']), flush=True)
            check('%d 버전 일치 (app v1.170.0 · 서비스워커 캐시)' % vw,
                  my['appVersion'] == 'v1.170.0' and any('1.170.0' in k for k in cache_keys),
                  '%s / %s' % (my['appVersion'], cache_keys[:3]))
            check('%d MY 하트 지갑 (잔액·오늘 얻음·오늘 광고 3칸)' % vw, len(my['stats']) == 3, my['stats'])
            check('%d MY 하트 잔액이 숫자로 보인다' % vw, str(my['balance']) in (my['headChip'] or ''), my['headChip'])
            check('%d MY 🎮 3D 배드민턴 치기 입구가 보인다' % vw,
                  my['gameVisible'] and '3D 배드민턴 치기' in my['gameText'], my['gameText'])
            check('%d MY 게임 입구가 화면 안에 있다(가로 넘침 0)' % vw, my['gameInViewport'], my['gameBox'])
            check('%d MY 가로 넘침 0' % vw, my['docW'] <= vw, 'docW=%d' % my['docW'])
            check('%d MY 카드 안 삐져나온 요소 0' % vw, not my['heartSpill'], my['heartSpill'])
            shot = os.path.join(OUT, '%s-my-%d.png' % (PREFIX, vw))
            pg.screenshot(path=shot)
            res['shots'].append(shot)
            # 스크롤해 게임 입구를 가운데로 — 하단 탭 바에 가려 눌리지 않는지(Day 10)
            hit = pg.evaluate("""() => {
              const g = document.querySelector('[data-act="play3d"]');
              if (!g) return { ok: false, why: 'no game entry' };
              g.scrollIntoView({ block: 'center' });
              const r = g.getBoundingClientRect();
              const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
              return { ok: !!(el && el.closest('[data-act="play3d"]')), top: Math.round(r.top),
                       bot: Math.round(r.bottom), hit: el ? (el.className || el.tagName) : '' };
            }""")
            res['viewports'][key]['gameHit'] = hit
            check('%d 게임 입구가 가려지지 않고 눌린다(스크롤 뒤)' % vw, hit.get('ok') is True, hit)
            heart_hit = pg.evaluate("""() => {
              const a = document.querySelector('[data-region="heart"] [data-act="checkin"]');
              if (!a) return { ok: false, why: 'no checkin' };
              a.scrollIntoView({ block: 'center' });
              const r = a.getBoundingClientRect();
              const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
              return { ok: !!(el && el.closest('[data-act="checkin"]')), hit: el ? (el.className || el.tagName) : '' };
            }""")
            res['viewports'][key]['heartHit'] = heart_hit
            check('%d MY 출석 단추도 가려지지 않는다(스크롤 뒤)' % vw, heart_hit.get('ok') is True, heart_hit)
            pg.evaluate("() => document.scrollingElement.scrollTop = 0")

            # ---------- ③ openHeartSheet ----------
            pg.evaluate(OPEN_HEART, 1200)
            pg.wait_for_timeout(450)
            h0 = pg.evaluate(probe_heart)
            res['viewports'][key]['heart0'] = h0
            check('%d 충전 시트가 열린다(출석·광고 두 줄)' % vw, h0['sheetOpen'] and h0['rows'] == 2,
                  '%s rows=%s' % (h0['title'], h0['rows']))
            check('%d 충전 시트 가로 넘침 0 · 줄 잘림 0' % vw,
                  h0['docW'] <= vw and not h0['spill'] and not h0['overlap'],
                  (h0['docW'], h0['spill'], h0['overlap']))
            check('%d 쿨타임·남은 횟수 줄이 보인다' % vw,
                  ('남' in h0['meter']) or ('초' in h0['meter']) or ('바로' in h0['meter']), h0['meter'])
            # 출석 누름 → 곧바로 확인 중… + disabled
            pg.locator('#sheet [data-charge="checkin"]').first.click()
            pg.wait_for_timeout(120)
            busy = pg.evaluate(probe_heart)
            res['viewports'][key]['heartBusy'] = busy
            check('%d 출석을 누르면 곧바로 disabled + 확인 중…' % vw,
                  busy['checkinDisabled'] is True and busy['checkinBusy'] is True
                  and ('확인 중' in busy['checkinText']),
                  '%s / disabled=%s busy=%s' % (busy['checkinText'], busy['checkinDisabled'], busy['checkinBusy']))
            shot = os.path.join(OUT, '%s-heart-%d.png' % (PREFIX, vw))
            pg.screenshot(path=shot)
            res['shots'].append(shot)
            # 1.2초 뒤 결과 — 잠긴 채 남지 않는다(성공하면 시트가 새로 열리고 출석 줄은 '오늘 완료')
            pg.wait_for_timeout(2200)
            after = pg.evaluate(probe_heart)
            res['viewports'][key]['heartAfter'] = after
            check('%d 출석 결과 뒤 단추가 잠긴 채 남지 않는다' % vw,
                  after['checkinDisabled'] is False or ('오늘 완료' in after['checkinText']),
                  '%s / disabled=%s' % (after['checkinText'], after['checkinDisabled']))
            check('%d 충전 시트 콘솔 오류 0 · CSP 0 · 예외 0' % vw,
                  not real_console(errs) and not csp and not page_errs,
                  (real_console(errs)[:2], csp[:2], page_errs[:2]))

            close_sheets(pg)

            # ---------- ④ 커스텀 라켓 · 포레스트 카본 ----------
            rg = pg.locator('[data-act="racket-sheet"]')
            if rg.count():
                rg.first.click()
            else:
                pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
            pg.wait_for_timeout(2600)
            tab = pg.locator('.rk3d__tab[data-rk-slot="frame"]')
            if tab.count():
                tab.first.click()
                pg.wait_for_timeout(700)
            r0 = pg.evaluate(probe_racket)
            res['viewports'][key]['racket0'] = r0
            check('%d 커스텀 라켓 시트 · 프레임 탭 · 프레임 16칸' % vw,
                  r0['sheetOpen'] and r0['frameTabOn'] and r0['frameCount'] == 16,
                  'sheet=%s tab=%s count=%s' % (r0['sheetOpen'], r0['frameTabOn'], r0['frameCount']))
            check('%d 포레스트 카본 칸이 있다(잠금 · ❤2)' % vw,
                  r0['forestFound'] and 'is-lock' in r0['forestClasses'] and '포레스트 카본' in r0['forestText'],
                  r0['forestText'])
            check('%d 포레스트 칸이 화면 안에 있다(잘림 0)' % vw, not r0['chipSpill'], r0['chipSpill'])
            bal0 = r0['balance']
            # 첫 탭 = 미리보기 (하트 그대로)
            pg.locator('[data-rk-part="frame:forest"]').first.click()
            pg.wait_for_timeout(700)
            pg.locator('[data-rk-try]').first.scroll_into_view_if_needed()
            pg.wait_for_timeout(300)
            r1 = pg.evaluate(probe_racket)
            res['viewports'][key]['racketPreview'] = r1
            check('%d 첫 탭은 미리보기(포레스트 · 하트는 그대로)' % vw,
                  r1['tryVisible'] and '포레스트' in r1['tryText'] and r1['balance'] == bal0,
                  '%s / %s→%s' % (r1['tryText'][:120], bal0, r1['balance']))
            buy_visible = r1['buyBox'] and r1['buyBox']['t'] >= 0 and r1['buyBox']['b'] <= vh + 1 \
                and r1['buyInViewport']
            check('%d [❤ 2개로 열기] 단추가 화면 안에 보인다' % vw,
                  buy_visible and '2' in (r1['tryText'] or ''), r1['buyBox'])
            # 해금 — 잔액 -2, 프레임 착용
            pg.locator('[data-rk-try-buy]').first.click()
            pg.wait_for_timeout(1800)
            r2 = pg.evaluate(probe_racket)
            look = pg.evaluate("() => { const l = BM.racket3d.lookOf(BM.app.ctx); return l && l.frame; }")
            r2['look'] = look
            res['viewports'][key]['racketBought'] = r2
            check('%d 해금하면 하트가 2개 줄고 프레임이 포레스트로' % vw,
                  r2['balance'] == bal0 - 2 and r2['gearFrame'] == 'forest'
                  and 'frame:forest' in r2['unlocked'],
                  'bal %s→%s frame=%s' % (bal0, r2['balance'], r2['gearFrame']))
            check('%d 3D가 받는 프레임이 숲빛 무광(forest · #1e4d3b · matte)' % vw,
                  bool(look) and look.get('id') == 'forest' and look.get('color') == '#1e4d3b'
                  and look.get('finish') == 'matte',
                  look)
            check('%d 해금 뒤 프레임 칸이 보유로 바뀐다' % vw, 'is-lock' not in r2['forestClasses'],
                  r2['forestClasses'])
            check('%d 해금 뒤 가로 넘침 0' % vw, r2['docW'] <= vw, 'docW=%d' % r2['docW'])
            # 3D 쇼룸을 포레스트로 보이게 하고 캡처 (스테이지 + 화면)
            pg.evaluate("""() => {
              const el = document.querySelector('.rk3d');
              if (el) el.scrollIntoView({ block: 'start' });
              document.scrollingElement.scrollTop -= 10;
            }""")
            pg.wait_for_timeout(1200)
            shot3d = os.path.join(OUT, '%s-3d-forest-%d.png' % (PREFIX, vw))
            pg.locator('.rk3d').screenshot(path=shot3d)
            res['shots'].append(shot3d)
            shot = os.path.join(OUT, '%s-forest-%d.png' % (PREFIX, vw))
            pg.screenshot(path=shot)
            res['shots'].append(shot)
            # 전체화면 3D — 숲빛 무광 프레임이 크게 보이는 증거
            full = pg.locator('[data-rk-full]')
            if full.count():
                full.first.click()
                pg.wait_for_timeout(1400)
                shotf = os.path.join(OUT, '%s-3d-full-%d.png' % (PREFIX, vw))
                pg.screenshot(path=shotf)
                res['shots'].append(shotf)
                pg.locator('[data-rk-full]').first.click()
                pg.wait_for_timeout(800)
            check('%d 3D 쇼룸이 살아 있다' % vw, r2['three'] is True, r2['three'])
            check('%d 라켓 시트 콘솔 오류 0 · CSP 0 · 예외 0' % vw,
                  not real_console(errs) and not csp and not page_errs,
                  (real_console(errs)[:2], csp[:2], page_errs[:2]))

            res['console_errors'] += errs
            res['csp_errors'] += csp
            res['page_errors'] += page_errs
            pg.close()
        b.close()

    passed = sum(1 for c in res['checks'] if c['ok'])
    total = len(res['checks'])
    print('checks: %d/%d' % (passed, total))
    res['passed'] = passed
    res['total'] = total
    out = os.path.join(OUT, 'v1170_verify.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('json:', out)
    print('shots:', res['shots'])


if __name__ == '__main__':
    main()
