#!/usr/bin/env python3
"""bm-v1.158.0 라이브 점검 — 390×844 · 320×568.

  ① 버전 (sw bm-v1.158.0 / app v1.158.0 / REV 1.158.0 / styles.css?v=20261209-2 / TWA 152)
  ② 파츠 — 거트 15종 · 네온 오렌지 2❤ 레어(#ff7a1a · finish neon) · 전체 93품목
  ③ 내 커스텀 라켓 — 스트링 탭에 '네온 오렌지' 칩이 화면 안에 서고, 눌러 입으면
     미니 라켓 SVG 가 #ff7a1a 로 줄을 그리고 3D 쇼룸에도 형광 오렌지 픽셀이 보인다
  ④ 공유 카드 — 카드 안 라켓 줄이 오렌지(#ff7a1a 계열) 픽셀로 그려진다
  ⑤ 하트 충전 시트 — 보통·5/5 소진·쿨타임·하트 충분 네 상태에서 가로 넘침 0,
     줄 이름·+N 잘림 0, '광고 준비 중…' 잠금이 결과 뒤 풀린다
  ⑥ 매칭 수락 직후 — 받은 요청 1건이 사라지면 상단 채팅 배지·하단 매칭 배지가
     새로고침 없이 1씩 줄고, 헤더 하트·MY 하트 카드 숫자가 서로 같다 (신청/취소도)
  ⑦ 다섯 탭 가로 넘침 0 · 콘솔 에러 0 · CSP 위반 0 · 페이지 예외 0 (390·320)

  실행(로컬):  sh tools/serve-run.sh test/v1158-live.py
  실행(라이브): LD_LIBRARY_PATH=... python3 test/v1158-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1158_OUT') or '/workspace/downloads'
BASE = os.environ.get('V1158_BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1158'

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def orange_pixels(png, box=None, min_r=200, max_g=170):
    """PNG 안의 형광 오렌지(#ff7a1a 계열) 픽셀 수."""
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
            if r >= min_r and g <= max_g and b < 90 and r - b > 120:
                n += 1
        return n
    except Exception as e:  # noqa
        print('  orange scan fail', e, flush=True)
        return -1


def run(pg, w, h, tag):
    def grab(name, clip=None):
        path = os.path.join(OUT, 'live-v158-%s-%d.png' % (name, w))
        try:
            if clip:
                pg.screenshot(path=path, clip=clip)
            else:
                pg.screenshot(path=path)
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
    check('%d 버전 bm-v1.158.0 / v1.158.0 / REV 1.158.0 / v=20261209-2' % w,
          ver.get('sw') == 'bm-v1.158.0' and ver.get('app') == 'v1.158.0'
          and ver.get('rev') == '1.158.0' and 'styles.css?v=20261209-2' in (ver.get('css') or ''), ver)

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(150)
        else:
            break

    # ---------- ② 파츠 ----------
    parts = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const it = R.itemOf('string', 'orange');
      let total = 0; Object.keys(R.PARTS).forEach(k => total += R.PARTS[k].items.length);
      total += Object.keys(R.BODIES).length;
      return { count: R.itemsOf('string').length, total: total,
               it: it ? { name: it.name, heart: R.priceOf('string', it.id), rarity: it.rarity,
                          color: it.color, finish: it.finish } : null };
    }""")
    print('parts', parts, flush=True)
    check('%d 파츠: 거트 15종 · 네온 오렌지 2❤ 레어(#ff7a1a · neon) · 전체 93품목' % w,
          parts['count'] == 15 and parts['total'] == 93 and parts['it']
          and parts['it']['name'] == '네온 오렌지' and parts['it']['heart'] == 2
          and parts['it']['rarity'] == 'rare' and parts['it']['color'] == '#ff7a1a'
          and parts['it']['finish'] == 'neon', parts)

    # ---------- ③ 커스텀 라켓 ----------
    pg.evaluate("""() => {
      const R = BM.racketcustom;
      const c = R.normalizeCustom({ body:'power77', frame:'matte', string:'lime', grip:'black',
        stencil:'none', charm:'none', effect:'none', unlocked:['string:orange','string:lime'] });
      const st = BM.app.ctx.store.state;
      try { BM.app.ctx.store.actions.setGear({ custom: c }); } catch (e) {}
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
      st.me.gears = [st.me.gear].concat((st.me.gears || []).slice(1));
      R.openSheet(BM.app.ctx);
    }""")
    pg.wait_for_timeout(1800)
    tabbed = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const tab = s && s.querySelector('[data-rk-slot="string"]');
      if (tab) tab.click();
      return !!tab;
    }""")
    pg.wait_for_timeout(600)
    pg.evaluate("""() => {
      const chip = document.querySelector('#sheet [data-rk-part][data-rk-id="orange"]');
      if (chip) chip.scrollIntoView({block:'center'});
    }""")
    pg.wait_for_timeout(500)
    chip = pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part][data-rk-id="orange"]');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { text: (c.innerText || '').replace(/\\s+/g,' ').trim(), pressed: c.getAttribute('aria-pressed'),
               y: Math.round(r.y), bottom: Math.round(r.bottom), vh: innerHeight };
    }""")
    print('chip', chip, flush=True)
    check('%d 스트링 탭에 네온 오렌지 칩이 화면 안에 선다' % w,
          tabbed and bool(chip) and '네온 오렌지' in (chip or {}).get('text', '')
          and chip['y'] > 0 and chip['bottom'] <= chip['vh'], chip)
    grab('orange-chip')

    # 첫 탭 = 미리보기(하트 차감 없음) → 두 번째 탭에 실제로 입는다
    pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part][data-rk-id="orange"]');
      if (c) c.click();
    }""")
    pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part][data-rk-id="orange"]');
      if (c) c.click();
    }""")
    pg.wait_for_timeout(1200)
    worn = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const c = BM.racketcustom.customOf(st.me);
      const svg = BM.racketcustom.svg(c);
      const on = document.querySelector('#sheet [data-rk-part][data-rk-id="orange"]');
      return { string: c.string, lines: (svg.match(/stroke="#ff7a1a"/g) || []).length,
               pressed: on ? on.getAttribute('aria-pressed') : '',
               hdr: (document.querySelector('#hdrHearts') || {}).innerText,
               balance: st.data.hearts.balance };
    }""")
    print('worn', worn, flush=True)
    check('%d 네온 오렌지를 입으면 미니 라켓 줄이 #ff7a1a 12줄' % w,
          worn['string'] == 'orange' and worn['lines'] == 12, worn)
    check('%d 입은 뒤 헤더 하트는 그대로(미리보기·해금 규칙 유지)' % w,
          str(worn['balance']) == (worn['hdr'] or '').strip(), worn)
    grab('orange-sheet')

    d3 = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const cv = s && s.querySelector('canvas');
      if (!cv) return null;
      const r = cv.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    }""")
    print('3d', d3, flush=True)
    check('%d 3D 쇼룸 캔버스가 서 있다' % w, bool(d3) and d3['w'] > 40 and d3['h'] > 40, d3)
    if d3:
        shot3d = grab('3d-orange')
        if shot3d:
            n = orange_pixels(shot3d)
            check('%d 3D 쇼룸에 형광 오렌지 줄 픽셀이 보인다' % w, n > 0, n)

    # ---------- ④ 공유 카드 ----------
    pg.evaluate("""() => {
      if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet();
      const st = BM.app.ctx.store.state;
      const U = BM.util;
      st.drafts.log.date = U.ymd();
      st.drafts.log.minutes = 70; st.drafts.log.cond = 7;
      st.drafts.log.done = ['스매시'];
      st.drafts.log.games = [{a:21,b:18}];
      try { BM.app.ctx.store.actions.saveLog({}); } catch (e) {}
    }""")
    pg.wait_for_timeout(700)
    pg.evaluate("() => { BM.sharecard.open(BM.app.ctx); }")
    pg.wait_for_timeout(2400)
    card = pg.evaluate("""() => {
      const cv = document.querySelector('#sheet .sc__canvas');
      if (!cv) return null;
      const r = cv.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), tag: cv.tagName };
    }""")
    print('share card', card, flush=True)
    check('%d 공유 카드 캔버스가 선다' % w, bool(card) and card['w'] > 90, card)
    if card:
        shotc = grab('share-orange')
        if shotc:
            n = orange_pixels(shotc)
            check('%d 공유 카드 라켓 줄이 오렌지 픽셀로 그려진다' % w, n > 0, n)
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(300)

    # ---------- ⑤ 하트 충전 시트 ----------
    for name, st in [
        ('normal', "{balance:0, adLimit:5, adUsedToday:0, adReward:1, adCooldownSec:0, nextAdInSec:0, canCheckIn:true, checkedInToday:false, checkinReward:1, dailyBoostLeft:1}"),
        ('exhaust', "{balance:0, adLimit:5, adUsedToday:5, adReward:1, adCooldownSec:0, nextAdInSec:0, canCheckIn:false, checkedInToday:true, checkinReward:1, dailyBoostLeft:0}"),
        ('cooldown', "{balance:1, adLimit:5, adUsedToday:2, adReward:1, adCooldownSec:30, nextAdInSec:27, canCheckIn:false, checkedInToday:true, checkinReward:1, dailyBoostLeft:1}"),
        ('enough', "{balance:6, adLimit:5, adUsedToday:1, adReward:1, adCooldownSec:0, nextAdInSec:0, canCheckIn:false, checkedInToday:true, checkinReward:1, dailyBoostLeft:0}"),
    ]:
        pg.evaluate("""(arg) => {
          if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet();
          const store = BM.app.ctx.store;
          store.state.data.hearts = Object.assign({}, store.state.data.hearts, eval('(' + arg + ')'));
          BM.ads.openHeartSheet(BM.app.ctx, { need: 2, title: '하트 충전', continueLabel: '이어서 하기',
            onContinue: function () {} });
        }""", st)
        pg.wait_for_timeout(450)
        m = pg.evaluate("""() => {
          const panel = document.querySelector('#sheet .sheet__panel');
          const pr = panel.getBoundingClientRect();
          const rows = Array.from(document.querySelectorAll('#sheet .charge__row')).map(r => {
            const b = r.getBoundingClientRect(); const d = r.querySelector('.charge__d');
            return { t: (r.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40),
                     h: Math.round(b.height), right: Math.round(b.right),
                     clip: d ? d.scrollWidth - d.clientWidth : 0,
                     tnClip: (() => { const t = r.querySelector('.charge__t'); const n = r.querySelector('.charge__n');
                       return (t ? t.scrollWidth - t.clientWidth : 0) + (n ? n.scrollWidth - n.clientWidth : 0); })() };
          });
          const outside = Array.from(document.querySelectorAll('#sheet .sheet__body *')).filter(el => {
            const b = el.getBoundingClientRect();
            return b.width > 0 && b.right > pr.right + 0.5;
          }).map(el => (el.className || el.tagName) + ':' + (el.innerText || '').slice(0, 20));
          const btn = document.querySelector('#sheet [data-charge="continue"]');
          const br = btn ? btn.getBoundingClientRect() : null;
          return { rows: rows, outside: outside.slice(0, 5),
                   clipSum: rows.reduce((a, r) => a + r.clip + r.tnClip, 0),
                   alt: !!document.querySelector('#sheet [data-alt-earn]'),
                   adFill: !!document.querySelector('#sheet [data-ad-fill]'),
                   cont: btn ? { h: Math.round(br.height), bottom: Math.round(br.bottom), vh: innerHeight } : null,
                   hint: (document.querySelector('#sheet [data-hint]') || {}).textContent || '' };
        }""")
        print('sheet', name, json.dumps(m, ensure_ascii=False), flush=True)
        okk = (m['clipSum'] == 0 and not m['outside']
               and all(r['h'] >= 44 for r in m['rows']))
        check('%d 하트 시트(%s): 가로 넘침 0 · 글자 잘림 0 · 줄 44px 이상' % (w, name), okk, m)
        if name == 'exhaust':
            check('%d 하트 시트(5/5 소진): 대체 적립 안내가 그 자리에' % w, m['alt'], m)
        if name == 'enough':
            check('%d 하트 시트(충분): [이어서 하기] 가 화면 안에(44px 이상)' % w,
                  bool(m['cont']) and m['cont']['h'] >= 44 and m['cont']['bottom'] <= m['cont']['vh'], m['cont'])
        grab('heart-%s' % name)

    # 잠금: 광고 줄을 눌러 '광고 준비 중…' 이 뜨고 결과 뒤 풀리는지 (프리뷰 모드)
    pg.evaluate("""() => {
      if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet();
      const store = BM.app.ctx.store;
      store.state.data.hearts = Object.assign({}, store.state.data.hearts,
        {balance:0, adLimit:5, adUsedToday:0, adReward:1, adCooldownSec:0, nextAdInSec:0,
         canCheckIn:true, checkedInToday:false, checkinReward:1, dailyBoostLeft:1});
      BM.ads.openHeartSheet(BM.app.ctx, { need: 2, title: '하트 충전' });
    }""")
    pg.wait_for_timeout(450)
    busy = pg.evaluate("""() => {
      const b = document.querySelector('#sheet [data-ad-fill]') || document.querySelector('#sheet [data-charge="ad"]');
      if (!b) return null;
      const before = (b.innerText || '').replace(/\\s+/g, ' ').trim();
      b.click(); b.click();   // 연타
      const now = (b.innerText || '').replace(/\\s+/g, ' ').trim();
      return { before: before, now: now, busy: b.classList.contains('is-busy'), aria: b.getAttribute('aria-busy') };
    }""")
    print('busy', busy, flush=True)
    check('%d 광고 줄을 연타해도 한 번만 잠기고 진행 문구가 보인다' % w,
          bool(busy) and busy['busy'] and '광고 준비 중' in busy['now'], busy)
    grab('heart-busy')
    pg.wait_for_timeout(2600)
    after = pg.evaluate("""() => {
      const b = document.querySelector('#sheet [data-ad-fill]') || document.querySelector('#sheet [data-charge="ad"]');
      /* 결과가 오면 시트가 다시 그려질 수 있습니다(그때는 예전 단추가 사라짐) */
      const anyBusy = !!document.querySelector('#sheet .is-busy');
      if (!b) return { gone: true, anyBusy: anyBusy, sheet: !!document.querySelector('#sheet') };
      return { gone: false, text: (b.innerText || '').replace(/\\s+/g, ' ').trim(),
               busy: b.classList.contains('is-busy'), aria: b.getAttribute('aria-busy'),
               disabled: !!b.disabled, anyBusy: anyBusy };
    }""")
    print('busy after', after, flush=True)
    check('%d 광고 결과가 온 뒤 잠금이 풀리고 원래 문구로 돌아온다' % w,
          bool(after) and not after.get('anyBusy')
          and (after.get('gone') or (not after.get('busy') and '광고 준비 중' not in after.get('text', ''))), after)
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(300)

    # ---------- ⑥ 매칭 수락/취소 직후 배지·하트 ----------
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const me = st.me.key;
      const U = BM.util, D = BM.domain;
      const rows = JSON.parse(localStorage.getItem('bm_rows_v1') || '[]');
      const d3 = U.ymd(U.addDays(new Date(), -3)), d9 = U.ymd(U.addDays(new Date(), -9));
      rows.push(D.toRow({ id:'v158h1', type:'광고하트', createdAt:d3+' 07:00:00', date:d3, nick:'받은사람', userKey:'demo_v158', likes:1 }));
      rows.push(D.toRow({ id:'v158h2', type:'광고하트', createdAt:d9+' 07:00:00', date:d9, nick:'받은사람', userKey:'demo_v158', likes:1 }));
      rows.push(D.toRow({ id:'v158req', type:'매칭신청', createdAt:d3+' 21:00:00', date:d3, nick:'받은사람',
        userKey:'demo_v158', target:me, status:'대기',
        payload:{ note:'토요일 오전 어때요?', heartCost:2, payOn:'accept' } }));
      localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
    }""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(2600)
    pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
    pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const t = document.querySelector('[data-match-tab=\"in\"]');
      if (t) t.click();
    }""")
    pg.wait_for_timeout(900)

    SNAP = """() => {
      const st = BM.app.ctx.store.state;
      const me = st.me && st.me.key;
      const nav = document.querySelector('#tabbar [data-tab="matching"] .nav__badge');
      const chat = document.getElementById('hdrChatBadge');
      const c = BM.domain.chromeCounts(st);
      return { hearts: st.data.hearts.balance,
               hdr: (document.querySelector('#hdrHearts') || {}).innerText || '',
               nav: nav ? { t: nav.textContent, hidden: !!nav.hidden } : null,
               chat: chat ? { t: chat.textContent, hidden: !!chat.hidden } : null,
               counts: c,
               anyAccept: !!document.querySelector('[data-accept]'),
               anyCancel: !!document.querySelector('[data-cancel-match]') };
    }"""
    before = pg.evaluate(SNAP)
    print('match before', json.dumps(before, ensure_ascii=False), flush=True)
    check('%d 매칭: 수락 전 받은 대기 %d → 두 배지에 함께' % (w, before['counts']['pending']),
          before['counts']['pending'] >= 1 and before['counts']['nav'] == before['counts']['pending'] + before['counts']['unread'],
          before)
    grab('match-before')

    clicked = pg.evaluate("""() => {
      const b = document.querySelector('[data-accept]');
      if (!b) return null;
      b.click();
      return true;
    }""")
    pg.wait_for_timeout(1400)
    after = pg.evaluate(SNAP)
    print('match afterAccept', json.dumps(after, ensure_ascii=False), flush=True)
    check('%d 매칭 수락 직후 — 받은 대기 -1, 두 배지 -1(새로고침 없이), 하트 그대로' % w,
          clicked and after['counts']['pending'] == before['counts']['pending'] - 1
          and after['counts']['nav'] == before['counts']['nav'] - 1
          and after['counts']['chat'] == before['counts']['chat'] - 1
          and after['hearts'] == before['hearts'], after)
    check('%d 매칭 수락 직후 — 헤더 하트 글자 = 상태 잔액' % w,
          str(after['hearts']) == (after['hdr'] or '').strip(), after)
    grab('match-after-accept')

    # 채팅 닫고 신청 → 취소
    pg.evaluate("""() => {
      if (BM.app.ctx.store.state.ui.chatOpen) {
        try { BM.app.ctx.actions.closeChats(); } catch (e) {}
        try { BM.app.ctx.actions.closeChat(); } catch (e) {}
      }
      BM.app.ctx.actions.setTab('matching');
    }""")
    pg.wait_for_timeout(800)
    sent = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const st = BM.app.ctx.store.state;
      const target = (st.data.people || []).map(p => p.userKey).filter(k => k && k !== st.me.key)[0];
      return { target: target || '' };
    }""")
    req = pg.evaluate("""(target) => {
      const st = BM.app.ctx.store.state;
      const r = BM.app.ctx.store.actions.requestMatch(target || 'demo_v158b', '한 게임 해요');
      return { ok: r && r.ok, reason: r && r.reason, id: r && r.roomId,
               hdr: (document.querySelector('#hdrHearts') || {}).innerText,
               balance: st.data.hearts.balance };
    }""", sent.get('target'))
    pg.wait_for_timeout(700)
    print('request', json.dumps(req, ensure_ascii=False), flush=True)
    check('%d 매칭 신청 직후 — 하트 그대로(수락 때 차감)' % w,
          req.get('ok') and req.get('hdr', '').strip() == str(req.get('balance')), req)
    if req.get('id'):
        pg.evaluate("""(id) => { BM.app.ctx.store.actions.cancelMatch(id); }""", req['id'])
        pg.wait_for_timeout(700)
        canc = pg.evaluate("""(id) => {
          const st = BM.app.ctx.store.state;
          const r = (st.data.requests || []).filter(x => x.id === id)[0];
          return { status: r && r.status, hdr: (document.querySelector('#hdrHearts') || {}).innerText,
                   balance: st.data.hearts.balance };
        }""", req['id'])
        print('cancel', json.dumps(canc, ensure_ascii=False), flush=True)
        check('%d 매칭 취소 직후 — 상태 취소 · 하트 그대로' % w,
              canc.get('status') == '취소' and canc.get('hdr', '').strip() == str(canc.get('balance')), canc)
        grab('match-after-cancel')

    # MY 하트 카드 숫자 = 헤더
    pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
    pg.wait_for_timeout(1000)
    my = pg.evaluate("""() => {
      const card = document.querySelector('.card--heart');
      const hdr = (document.querySelector('#hdrHearts') || {}).innerText || '';
      const st = BM.app.ctx.store.state;
      const m = card ? (card.innerText || '').match(/하트\\s*(\\d+)/) : null;
      return { cardNum: m ? m[1] : null, hdr: hdr.trim(), balance: st.data.hearts.balance };
    }""")
    print('my', json.dumps(my, ensure_ascii=False), flush=True)
    check('%d MY 하트 카드 숫자 = 헤더 = 상태 잔액' % w,
          my['cardNum'] is not None and my['hdr'] == str(my['balance']) and my['cardNum'] == str(my['balance']), my)
    grab('my-heart')

    # ---------- ⑦ 다섯 탭 가로 넘침 ----------
    worst = {}
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.evaluate("(t) => BM.app.ctx.actions.setTab(t)", tab)
        pg.wait_for_timeout(600)
        worst[tab] = overflow()
    print('overflow', worst, flush=True)
    check('%d 다섯 탭 가로 넘침 0' % w, all(v == 0 for v in worst.values()), worst)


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
        pg.wait_for_timeout(2600)
        run(pg, w, h, 'live')
        v = pg.evaluate("() => window.__csp || []")
        csp.extend(['[%dx%d] %s' % (w, h, x) for x in v])
        ctx.close()
    browser.close()

# 구글 로그인·지도 타일처럼 이 환경에서 막히는 외부 요청은 제외합니다(앱 코드 오류 아님)
IGNORE = ('accounts.google.com', 'GSI_LOGGER', 'tile.openstreetmap.org', 'ERR_BLOCKED_BY_CLIENT',
          'Failed to load resource: the server responded with a status of 403', 'net::ERR_FAILED',
          # 해드리스에서 손가락 제스처 없이 진동을 부르면 크롬이 남기는 안내(앱 오류 아님)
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
path = os.path.join(OUT, 'v1158_live.json')
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 확인 통과 · 저장 %s' % (okn, total, path), flush=True)
