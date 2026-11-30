#!/usr/bin/env python3
"""bm-v1.112.0 — 📸 일지 공유 카드에 내 3D 라켓 · 💧✂️ 상태 연출 · 🪙 매트 실버 · 💛 광고 유도 (390×844)

  ① 일지 공유 카드 시트 — '내 3D 라켓 함께 담기' 토글 켜짐(카드에 라켓 미니 카드) / 꺼짐(예전 카드)
  ② 저장 직후 스트립 — 스트립의 🏸 토글을 눌러 켜고 끄기
  ③ 3D 쇼룸 상태 배지 — 💧 줄 느슨(회복 안내) / ✂️ 거트 끊김(경고 띠 + 회복 버튼)
  ④ 하트 부족 파츠 칸 — '♥ N개 부족 · 광고 M번' + 오늘 K/5회 남음
  ⑤ 매트 실버(무광 알루미늄) 파츠 카드
  ⑥ 콘솔 에러 0 · 페이지 에러 0 · CSP 위반 0 · 가로 넘침 0

실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/capture-v1112.py
      TS_LIVE=1 ... 라이브(깃허브 페이지)
결과: /workspace/downloads/v112_*.png · v1112_report.json
"""
import base64
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8823
LIVE = os.environ.get('TS_LIVE', '') == '1'
BASE = ('https://csw42060713-byte.github.io/badminton/index.html?c=%d' % os.getpid() if LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  ✓ ' if ok else '  ✗ ') + name + ((' · ' + str(detail)) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


httpd = None
if not LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    if not LIVE:
        ctx.route('**/*', lambda r: r.abort()
                  if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
                  else r.continue_())
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type == 'error':
            errors.append(m.text)
        if 'Content Security Policy' in (m.text or ''):
            csp.append(m.text)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(path, clip=None):
        args = {'format': 'png', 'captureBeyondViewport': False}
        if clip:
            args['clip'] = {'x': clip['x'], 'y': clip['y'], 'width': clip['width'],
                            'height': clip['height'], 'scale': 2}
        r = cdp.send('Page.captureScreenshot', args)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as fh:
            fh.write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)

    def box(sel):
        return pg.evaluate("(s) => { const e = document.querySelector(s); if (!e) return null; "
                           "const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }", sel)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    def toast_text():
        return pg.evaluate("() => (document.querySelector('.toast') || {}).textContent || ''")

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.removeItem('bm_share_prefs_v1');
    }""")
    if LIVE and pg.locator('.start__guest').count():
        pg.tap('.start__guest')
        pg.wait_for_timeout(1500)
    if not LIVE:
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # 관리자 + 골드 세트(세트 발동) + 각인 + 오늘 일지 1건
    setup = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.admin = true; st.me.email = 'csw42060713@gmail.com'; st.me.nick = '승우';
      const c = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold',
        stencil: 'star', charm: 'medal', effect: 'goldbolt', initial: 'SW',
        unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:goldbolt']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
      const ymd = BM.util.ymd();
      const r = BM.app.ctx.store.actions.saveLog({ date: ymd, minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크', '스트록'], weakness: ['스매시'], partner: '민호', games: [{a:21,b:17},{a:19,b:21},{a:21,b:15}] });
      return { ok: !!(r && r.ok), rec: (st.data.records || []).length, set: (BM.racketcustom.activeSet(c) || {}).set };
    }""")
    print('setup', setup, flush=True)
    pg.wait_for_timeout(700)

    late_ok = pg.evaluate("""() => {
      const lib = BM.sharecard;
      return { v: (BM.app && BM.app.version) || '', swActive: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
               racketOn: lib.racketOn() };
    }""")
    print('lib', late_ok, flush=True)
    check('v1.112 라이브러리 로드', late_ok['v'] == 'v1.112.0', late_ok)

    # ============================================================
    # ① 공유 카드 시트 — 내 3D 라켓 함께 담기
    # ============================================================
    pg.evaluate("() => { const st = BM.app.ctx.store.state; st.ui.tab = 'log'; }")
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(600)
    strip = box('[data-act="toggle-racket"]')
    print('strip', strip, flush=True)
    check('저장 직후 스트립에 🏸 내 3D 라켓 함께 담기 버튼이 있다', bool(strip), strip)
    if strip:
        grab(os.path.join(OUT, 'v112_01_strip.png'), {**strip, 'y': max(0, strip['y'] - 150), 'height': strip['height'] + 200})
        pg.tap('[data-act="toggle-racket"]')
        pg.wait_for_timeout(400)
        state = pg.evaluate("() => ({ on: BM.sharecard.racketOn(), pressed: document.querySelector('[data-act=\\\"toggle-racket\\\"]').getAttribute('aria-pressed'), label: document.querySelector('[data-act=\\\"toggle-racket\\\"] b').textContent, toast: (document.querySelector('.toast')||{}).textContent || '' })")
        print('strip toggle off', state, flush=True)
        check('스트립 토글을 누르면 꺼지고(aria-pressed·문구·안내)', state['on'] is False and state['pressed'] == 'false' and state['label'] == '꺼짐', state)
        grab(os.path.join(OUT, 'v112_02_strip_off.png'), {**strip, 'y': max(0, strip['y'] - 150), 'height': strip['height'] + 200})
        pg.tap('[data-act="toggle-racket"]')
        pg.wait_for_timeout(400)
        check('한 번 더 누르면 다시 켜진다', pg.evaluate("() => BM.sharecard.racketOn()") is True)

    pg.tap('[data-act="share-card"][data-sc-design="smash"]')
    pg.wait_for_timeout(1200)
    sheet = pg.evaluate("""() => {
      const chip = document.querySelector('[data-sc-rackettoggle]');
      const cv = document.querySelector('.sc__canvas');
      return { chip: !!chip, label: chip ? chip.textContent.trim() : '', pressed: chip ? chip.getAttribute('aria-pressed') : '',
               cw: cv ? cv.width : 0, ch: cv ? cv.height : 0 };
    }""")
    print('sheet', sheet, flush=True)
    check('공유 시트 토글 이름이 내 3D 라켓 함께 담기', sheet['chip'] and '내 3D 라켓 함께 담기' in sheet['label'] and sheet['pressed'] == 'true', sheet)

    # 매거진 디자인으로 바꿔 카드에 라켓이 들어오는지 (스매시 → 매거진)
    pg.evaluate("() => { const b = document.querySelector('[data-sc-design=\"magazine\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(900)
    on_shot = pg.evaluate("() => { const cv = document.querySelector('.sc__canvas'); return cv ? cv.toDataURL('image/png').length : 0; }")
    preview = box('.sc__preview')
    if preview:
        grab(os.path.join(OUT, 'v112_03_card_racket_on.png'), preview)
    pg.evaluate("() => { const chip = document.querySelector('[data-sc-rackettoggle]'); if (chip) chip.click(); }")
    pg.wait_for_timeout(900)
    off_shot = pg.evaluate("() => { const cv = document.querySelector('.sc__canvas'); return cv ? cv.toDataURL('image/png').length : 0; }")
    off_label = pg.evaluate("() => document.querySelector('[data-sc-rackettoggle]').textContent.trim()")
    if preview:
        grab(os.path.join(OUT, 'v112_04_card_racket_off.png'), preview)
    print('canvas', on_shot, off_shot, off_label, flush=True)
    check('토글을 끄면 카드 그림이 바뀐다(켬 ≠ 끔)', on_shot and off_shot and on_shot != off_shot, [on_shot, off_shot])
    check('토글 문구가 꺼짐으로 바뀐다', '꺼짐' in (off_label or ''), off_label)
    pierce = pg.evaluate("""() => {
      const pts = [[12, 300], [40, 320], [200, 700], [200, 300]];
      const out = [];
      for (const [x, y] of pts) {
        const el = document.elementFromPoint(x, y);
        out.push(el ? (el.className || el.tagName) : null);
      }
      return out;
    }""")
    print('hit', pierce, flush=True)
    # 다시 켜 두고 닫기(다음 점검에 영향 없게)
    pg.evaluate("() => { const chip = document.querySelector('[data-sc-rackettoggle]'); if (chip && chip.getAttribute('aria-pressed') === 'false') chip.click(); }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(500)

    # ============================================================
    # ③ 3D 쇼룸 상태 배지 — worn / broken
    # ============================================================
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(500)
    # 4일 전 일지만 남겨 'worn' 만들기
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.data.records.forEach(r => { r.date = BM.util.ymd(new Date(Date.now() - 4*86400000)); });
      st.ui.lastSavedLog = null;
    }""")
    pg.tap('[data-act="racket-sheet"]')
    pg.wait_for_timeout(1800)
    worn = pg.evaluate("""() => {
      const el = document.querySelector('[data-rk-state]');
      const tip = document.querySelector('[data-rk-state-tip]');
      return { state: el ? el.getAttribute('data-rk-state') : '', tip: tip ? tip.textContent.trim() : '',
               recover: (document.querySelector('[data-rk-recover]') || {}).textContent || '' };
    }""")
    print('worn', worn, flush=True)
    check('worn 이면 💧 줄 느슨 · 오늘 일지 쓰면 회복 안내가 보인다',
          worn['state'] == 'worn' and '오늘 일지 쓰면 회복' in worn['tip'], worn)
    st = box('[data-rk-state]')
    if st:
        grab(os.path.join(OUT, 'v112_05_state_worn.png'), {**st, 'height': st['height'] + 10})
    # broken (교체 주기 만료)
    pg.evaluate("""() => {
      const old = BM.util.ymd(new Date(Date.now() - 45*86400000));
      BM.app.ctx.store.actions.setGear({ strungAt: old, cycleDays: 30, racket: '아스트록스', string: 'BG80', tension: 26 });
    }""")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { const s = BM.racketcustom; s.openSheet(BM.app.ctx, 'frame'); }")
    pg.wait_for_timeout(1600)
    broken = pg.evaluate("""() => {
      const el = document.querySelector('[data-rk-state]');
      const tip = document.querySelector('[data-rk-state-tip]');
      const go = document.querySelector('[data-rk-recover]');
      return { state: el ? el.getAttribute('data-rk-state') : '', cls: el ? el.className : '',
               tip: tip ? tip.textContent.trim() : '', recover: go ? go.textContent.trim() : '' };
    }""")
    print('broken', broken, flush=True)
    check('broken 이면 ✂️ 경고 띠 + 교체 버튼이 또렷하다',
          broken['state'] == 'broken' and 'is-urgent' in (broken['cls'] or '') and '거트 끊김' in (broken['tip'] or ''), broken)
    st = box('[data-rk-state]')
    if st:
        grab(os.path.join(OUT, 'v112_06_state_broken.png'), {**st, 'height': st['height'] + 10})

    # ============================================================
    # ④ 하트 부족 파츠 칸 · ⑤ 매트 실버
    # ============================================================
    shortage = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.admin = false; delete st.me.email;   // 일반 유저로 (부족 문구 확인 — 관리자는 전체 해금)
      const bal = BM.racketcustom.heartNow(st);
      const need = BM.racketcustom.priceOf('frame', 'celestia');   // 7❤ — 보유보다 비싼 대표 파츠
      const html = BM.racketcustom.sheetBody(st);
      const short = need - bal;
      return { silver: !!BM.racketcustom.itemOf('frame', 'silver'), bal: bal, need: need, short: short,
               shortText: html.indexOf('♥ ' + short + '개 부족') >= 0,
               ads: html.indexOf('광고 ' + short + '번') >= 0,
               left: html.indexOf('회 남음') >= 0 };
    }""")
    print('shortage', shortage, flush=True)
    check('매트 실버 파츠가 있다', shortage['silver'])
    check('하트 부족 칸에 ♥ N개 부족 · 광고 M번 · 오늘 K/5회 남음이 함께 보인다',
          shortage['shortText'] and shortage['ads'] and shortage['left'], shortage)
    pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx, 'frame'); }")
    pg.wait_for_timeout(1400)
    pg.evaluate("() => { const g = document.querySelector('.rkpick'); if (g && g.scrollIntoView) g.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(500)
    grab(os.path.join(OUT, 'v112_07_parts_shortage.png'))
    tap = pg.evaluate("""() => {
      const b = document.querySelector('[data-rk-part="frame:celestia"]');
      if (!b) return { found: false };
      b.click();
      return { found: true };
    }""")
    pg.wait_for_timeout(1200)
    sheet_open = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const text = s ? (s.innerText || '') : '';
      const warn = s ? (s.querySelector('[data-ad-short]') || {}).textContent || '' : '';
      const hint = s ? (s.querySelector('[data-hint]') || {}).textContent || '' : '';
      return { open: !!s && !s.hidden, warn: warn.trim(), hint: hint.trim(),
               hasShort: text.indexOf('개 부족') >= 0, hasAdTimes: text.indexOf('광고 4번') >= 0,
               hasLeft: text.indexOf('회 남음') >= 0,
               josa: text.indexOf('셀레스티얼 오팔을') >= 0,
               text: text.replace(/\\s+/g, ' ').slice(0, 160) };
    }""")
    print('charge sheet', tap, sheet_open, flush=True)
    check('부족한 파츠를 누르면 광고 충전 시트가 열리고 같은 계산(부족 N개 · 광고 M번 · 오늘 K/5회)을 보여 준다',
          sheet_open['open'] and sheet_open['hasShort'] and sheet_open['hasAdTimes'] and sheet_open['hasLeft']
          and sheet_open['josa'], sheet_open)
    grab(os.path.join(OUT, 'v112_08_charge_sheet.png'))
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ⑥ 마무리 점검
    # ============================================================
    of = overflow()
    print('overflow', of, flush=True)
    check('가로 넘침 0px', of == 0, of)
    real_errors = [e for e in errors if 'Failed to load resource' not in e]
    check('콘솔 에러 0건(외부 요청 차단 제외)', len(real_errors) == 0, real_errors[:3])
    check('페이지 에러 0건', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0건', len(csp) == 0, csp[:3])

    b.close()

report = {'version': 'bm-v1.112.0', 'live': LIVE, 'checks': checks,
          'errors': errors, 'page_errors': page_errors, 'csp': csp,
          'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}
with open(os.path.join(OUT, 'v1112_report.json'), 'w') as fh:
    json.dump(report, fh, ensure_ascii=False, indent=2)
print('\n%d/%d 통과' % (report['passed'], report['total']), flush=True)
