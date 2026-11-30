#!/usr/bin/env python3
"""bm-v1.113.0 — 10라운드 실제 사용 점검 (390×844)

  A. 일지 입력 → 저장 (10회)
  B. 인스타 공유 카드: 디자인 5종 · 비율 2종 · 라켓 토글 · 사진 바꾸기 · 저장 (10회)
  C. 매칭 탭 상태 전환 · 선수 카드 열기 (10회)
  D. DM 열기 → 대화 → 메시지 보내기 (10회)
  E. 코치 탭: 피드백 요청 열기/닫기 (10회)
  F. 내 라켓: 파츠 고르기 · 스매시 · 회전 · 전체화면 (10회)

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/ux-v1113-rounds.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8847
BASE = 'http://127.0.0.1:%d/index.html' % PORT
ROUNDS = int(os.environ.get('ROUNDS', '10'))
FLOW = os.environ.get('FLOW', 'ABCDEF')


def want(f):
    return f in FLOW

issues = []
errors, page_errors = [], []


def note(flow, rnd, what, detail=''):
    issues.append({'flow': flow, 'round': rnd, 'what': what, 'detail': str(detail)[:300]})
    print('  ✗ [%s #%d] %s %s' % (flow, rnd, what, str(detail)[:160]), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block',
                        accept_downloads=True)
    ctx.route('**/*', lambda r: r.abort()
              if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
              else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def shot(name):
        pg.screenshot(path=os.path.join(OUT, 'v113_r_' + name + '.png'))

    def reset_ui():
        for _ in range(4):
            on = pg.evaluate("() => { const s=document.querySelector('#sheet'); return !!(s && (s.classList.contains('is-on') || !s.hidden)); }")
            if not on:
                break
            pg.evaluate("() => BM.ui.closeSheet()")
            pg.wait_for_timeout(220)
        pg.evaluate("() => { if (BM.app.ctx.store.actions.closeChats) BM.app.ctx.store.actions.closeChats(); const d=document.querySelector('#dm'); if (d) { d.hidden = true; } }")
        pg.wait_for_timeout(180)

    def toast():
        return pg.evaluate("() => (document.querySelector('.toast')||{}).textContent || ''")

    def close_sheets():
        for _ in range(4):
            on = pg.evaluate("() => { const s=document.querySelector('#sheet'); return !!(s && (s.classList.contains('is-on') || !s.hidden)); }")
            if not on:
                break
            pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
            pg.wait_for_timeout(260)

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.removeItem('bm_share_prefs_v1');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1500)
    fixtures = open(os.path.join(ROOT, 'test', 'fixtures.js'), encoding='utf-8').read()
    pg.evaluate(fixtures)
    pg.evaluate("""() => {
      const session = BM.auth.session();
      const me = BM.auth.meKeyFor(session);
      const rowsKey = BM.auth.rowsKeyFor(session);
      const col = BM.domain.COL;
      const rows = BM.fixtures.demo().map((r) => {
        const copy = r.slice();
        ['사용자ID', '대상', '팀'].forEach((name) => {
          const i = col[name];
          if (i != null && copy[i] === 'demo_me') copy[i] = me;
        });
        return copy;
      });
      localStorage.setItem(rowsKey, JSON.stringify(rows));
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    close_sheets()
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.nick = '승우'; st.me.club = '매원고'; st.me.level = 'B조';
      const c = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold',
        stencil: 'star', charm: 'medal', effect: 'goldbolt', initial: 'SW',
        unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:goldbolt']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
    }""")
    pg.wait_for_timeout(500)

    # ============================================================
    # A. 일지 저장 10회
    # ============================================================
    print('A. 일지 저장 ×%d' % ROUNDS, flush=True)
    if not want('A'):
        pass
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(600)
    for i in (range(1, ROUNDS + 1) if want('A') else []):
        before = pg.evaluate("() => (BM.app.ctx.store.state.data.records||[]).length")
        mins = 40 + (i * 5) % 60
        pg.fill('[data-field="minutes"]', str(mins))
        pg.wait_for_timeout(120)
        pg.evaluate("""(n) => {
          const st = BM.app.ctx.store.state;
          st.drafts.log.intensity = n;
          BM.app.ctx.store.actions.setDraft({ intensity: n });
        }""", 5 + (i % 5))
        chip = pg.locator('[data-chipgroup="done"] [data-chip]').nth(i % 3)
        if chip.count():
            chip.click()
            pg.wait_for_timeout(90)
        pg.tap('[data-act="save-log"]')
        pg.wait_for_timeout(800)
        after = pg.evaluate("() => (BM.app.ctx.store.state.data.records||[]).length")
        t = toast()
        if after <= before:
            note('A', i, '저장해도 기록이 늘지 않음', 'before=%s after=%s toast=%s' % (before, after, t))
        if '저장' not in t and '분석' not in t:
            note('A', i, '저장 토스트 없음', t)
        strip = pg.evaluate("() => { const b=document.querySelector('#saveShare'); if(!b||b.hidden) return null; const r=b.getBoundingClientRect(); const s=document.querySelector('.submit-wrap.savebar'); const sr=s?s.getBoundingClientRect():null; return {strip:[r.top,r.bottom], save: sr?[sr.top,sr.bottom]:null, overlap: !!(sr && r.bottom > sr.top && r.top < sr.bottom)}; }")
        if not strip:
            note('A', i, '저장 직후 공유 스트립이 없다')
        elif strip['overlap']:
            note('A', i, '공유 스트립이 저장 버튼을 덮는다', strip)
        # 스트립 닫기 (다음 라운드 위해)
        pg.evaluate("() => { const x=document.querySelector('#saveShare [data-act=\\'dismiss-share\\']'); if(x) x.click(); }")
        pg.wait_for_timeout(200)

    # ============================================================
    # B. 공유 카드 10회
    # ============================================================
    print('B. 공유 카드 ×%d' % ROUNDS, flush=True)
    designs = ['magazine', 'receipt', 'film', 'sticker', 'smash']
    for i in (range(1, ROUNDS + 1) if want('B') else []):
        reset_ui()
        pg.evaluate("() => { BM.app.ctx.store.state.ui.tab='log'; }")
        pg.tap('[data-tab="log"]')
        pg.wait_for_timeout(350)
        pg.tap('[data-act="share-card"][data-share-entry="log-hero"]')
        pg.wait_for_timeout(900)
        if not pg.locator('.sc__canvas').count():
            note('B', i, '공유 시트가 열리지 않음')
            continue
        pg.set_input_files('[data-sc-photo]', os.path.join(ROOT, 'assets/share-bg/night-court.jpg'))
        pg.wait_for_timeout(900)
        seen = {}
        for d in designs:
            pg.evaluate("""(d) => {
              const q=(s)=>document.querySelector(s);
              if (d==='smash') { const s=q('[data-sc-smash]'); if(s && s.getAttribute('aria-pressed')!=='true') s.click(); }
              else { const b=q('[data-sc-design="'+d+'"]'); if(b) b.click(); const s=q('[data-sc-smash]'); if(s && s.getAttribute('aria-pressed')==='true') s.click(); }
            }""", d)
            pg.wait_for_timeout(420)
            data = pg.evaluate("() => { const cv=document.querySelector('.sc__canvas'); return cv ? cv.toDataURL('image/png') : ''; }")
            seen[d] = len(data)
            if not data or len(data) < 2000:
                note('B', i, '%s 카드가 비어 있음' % d, len(data))
            if data in [v for k, v in seen.items() if k != d]:
                note('B', i, '%s 카드가 다른 디자인과 똑같다' % d)
        # 비율 · 라켓 토글
        for r in ('story', 'feed'):
            pg.evaluate("(r) => { const b=document.querySelector('[data-sc-ratio=\\\"'+r+'\\\"]'); if(b) b.click(); }", r)
            pg.wait_for_timeout(380)
            h = pg.evaluate("() => { const cv=document.querySelector('.sc__canvas'); return cv?cv.height:0; }")
            if (r == 'story' and h != 1920) or (r == 'feed' and h != 1350):
                note('B', i, '비율 전환 실패(%s)' % r, h)
        st1 = pg.evaluate("() => document.querySelector('[data-sc-rackettoggle]').getAttribute('aria-pressed')")
        pg.evaluate("() => document.querySelector('[data-sc-rackettoggle]').click()")
        pg.wait_for_timeout(400)
        st2 = pg.evaluate("() => document.querySelector('[data-sc-rackettoggle]').getAttribute('aria-pressed')")
        if st1 == st2:
            note('B', i, '라켓 토글이 바뀌지 않음', st1)
        pg.evaluate("() => document.querySelector('[data-sc-rackettoggle]').click()")
        pg.wait_for_timeout(300)
        # 저장(다운로드)
        try:
            with pg.expect_download(timeout=6000) as dl:
                pg.tap('[data-sc-save]')
            name = dl.value.suggested_filename
            if not name.endswith('.png'):
                note('B', i, '저장 파일 이름 이상', name)
        except Exception as e:
            note('B', i, 'PNG 저장 실패', str(e)[:120])
        pg.wait_for_timeout(300)
        close_sheets()

    # ============================================================
    # C. 매칭 10회
    # ============================================================
    print('C. 매칭 ×%d' % ROUNDS, flush=True)
    pg.evaluate("() => { BM.app.ctx.store.state.ui.tab='matching'; }")
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(700)
    tabs = pg.evaluate("() => Array.from(document.querySelectorAll('.mtabs [data-act], .mtabs button')).map(b=>b.getAttribute('data-act')||b.textContent.trim())")
    for i in (range(1, ROUNDS + 1) if want('C') else []):
        reset_ui()
        pg.evaluate("() => window.scrollTo(0,0)")
        pg.tap('[data-tab="matching"]')
        pg.wait_for_timeout(250)
        # 상태 탭 4개를 한 바퀴
        btns = pg.locator('.mtabs button')
        n = btns.count()
        if not n:
            note('C', i, '매칭 상태 탭이 없음')
        for k in range(n):
            try:
                btns.nth(k).click()
                pg.wait_for_timeout(220)
            except Exception as e:
                note('C', i, '상태 탭 클릭 실패 #%d' % k, str(e)[:100])
        # 찾기 탭으로 돌아온 뒤 첫 선수 카드 열기/닫기
        if n:
            try:
                pg.locator('.mtabs button').first.click()
                pg.wait_for_timeout(300)
            except Exception:
                pass
        card = pg.locator('.pcard[data-open-profile]').first
        if card.count():
            try:
                card.click()
                pg.wait_for_timeout(500)
                if pg.locator('#sheet').count() and not pg.locator('#sheet').first.is_hidden():
                    close_sheets()
                else:
                    note('C', i, '선수 카드가 열리지 않음')
            except Exception as e:
                note('C', i, '선수 카드 오류', str(e)[:100])
        else:
            note('C', i, '선수 카드가 없음')

    # ============================================================
    # D. DM 10회
    # ============================================================
    print('D. DM ×%d' % ROUNDS, flush=True)
    for i in (range(1, ROUNDS + 1) if want('D') else []):
        reset_ui()
        pg.evaluate("() => window.scrollTo(0,0)")
        pg.tap('[data-tab="log"]')
        pg.wait_for_timeout(300)
        chat = pg.locator('.hdr__chat')
        if not chat.count():
            note('D', i, '헤더 채팅 버튼 없음')
            break
        chat.first.click()
        pg.wait_for_timeout(700)
        open_ok = pg.evaluate("() => { const d=document.querySelector('#dm'); return d && !d.hidden; }")
        if not open_ok:
            note('D', i, 'DM 패널이 열리지 않음')
            continue
        # 첫 대화 열기
        conv = pg.locator('#dm .letter__open, #dm .dmrow, #dm [data-dm-open]').first
        if conv.count():
            conv.click()
            pg.wait_for_timeout(500)
            opened = pg.evaluate("() => { const s=document.querySelector('#sheet'); return !!(s && s.classList.contains('is-on') && s.querySelector('.sheet__body')); }")
            room = pg.evaluate("() => !!document.querySelector('#dm textarea, #dm [data-dm-input]')")
            if not opened and not room:
                note('D', i, '편지지/대화가 열리지 않음')
            if room:
                inp = pg.locator('#dm textarea, #dm [data-dm-input]').first
                inp.fill('라운드 %d 자동 점검' % i)
                send = pg.locator('#dm button[type="submit"], #dm .btn--send').last
                if send.count():
                    before_n = pg.evaluate("() => document.querySelectorAll('#dm .dm__msg, #dm [class*=msg]').length")
                    send.click()
                    pg.wait_for_timeout(450)
                    after_n = pg.evaluate("() => document.querySelectorAll('#dm .dm__msg, #dm [class*=msg]').length")
                    if after_n <= before_n:
                        note('D', i, '메시지가 보내지지 않음', '%s→%s' % (before_n, after_n))
                else:
                    note('D', i, '보내기 버튼 없음')
        else:
            note('D', i, '대화 목록이 없음')
        # 닫기 — 방 안에서는 헤더 X 가 목록으로 돌아가므로 앱 상태로 확실히 닫습니다
        pg.evaluate("() => { if (BM.app.ctx.store.actions.closeChats) BM.app.ctx.store.actions.closeChats(); }")
        pg.wait_for_timeout(320)
        still = pg.evaluate("() => { const d=document.querySelector('#dm'); return d && !d.hidden; }")
        if still:
            note('D', i, 'DM 닫기가 안 됨')
        reset_ui()

    # ============================================================
    # E. 코치 10회
    # ============================================================
    print('E. 코치 ×%d' % ROUNDS, flush=True)
    pg.evaluate("() => { BM.app.ctx.store.state.ui.tab='coach'; }")
    pg.tap('[data-tab="coach"]')
    pg.wait_for_timeout(600)
    for i in (range(1, ROUNDS + 1) if want('E') else []):
        reset_ui()
        pg.evaluate("() => window.scrollTo(0,0)")
        pg.tap('[data-tab="coach"]')
        pg.wait_for_timeout(250)
        req = pg.locator('[data-coach-ask]').first
        if not req.count():
            note('E', i, '피드백 요청 버튼 없음')
            break
        req.click()
        pg.wait_for_timeout(500)
        dm = pg.evaluate("() => { const d=document.querySelector('#dm'); const inp=document.querySelector('#dm textarea, #dm [data-dm-input]'); return !!(d && !d.hidden && inp); }")
        if not dm:
            note('E', i, '피드백 요청 후 1:1 대화가 열리지 않음')
        # 코치 피드백 요청은 DM(1:1)으로 이어집니다 — 다음 라운드를 위해 둘 다 닫습니다
        close_sheets()
        reset_ui()

    # ============================================================
    # F. 내 라켓 10회
    # ============================================================
    print('F. 내 라켓 ×%d' % ROUNDS, flush=True)
    pg.evaluate("() => { BM.app.ctx.store.state.ui.tab='my'; }")
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(700)
    for i in (range(1, ROUNDS + 1) if want('F') else []):
        reset_ui()
        btn = pg.locator('[data-act="racket-sheet"]')
        if not btn.count():
            note('F', i, '라켓 시트 입구 없음')
            break
        btn.first.click()
        pg.wait_for_timeout(900)
        canvas = pg.locator('.rk3d__cv').first
        if not canvas.count():
            note('F', i, '3D 캔버스가 없음')
            close_sheets()
            continue
        # 파츠 탭 전환 + 첫 칸 선택
        tabbtns = pg.locator('.rk3d__tab')
        if tabbtns.count():
            tabbtns.nth(i % tabbtns.count()).click()
            pg.wait_for_timeout(350)
        part = pg.locator('.rkpick button, .rkpart').first
        if part.count():
            try:
                part.click()
                pg.wait_for_timeout(300)
            except Exception as e:
                note('F', i, '파츠 선택 실패', str(e)[:100])
        # 회전 드래그
        box = canvas.bounding_box()
        if box:
            pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
            pg.mouse.down()
            pg.mouse.move(box['x'] + box['width'] / 2 + 80, box['y'] + box['height'] / 2 + 10, steps=6)
            pg.mouse.up()
            pg.wait_for_timeout(250)
        # 전체화면 토글
        fb = pg.locator('[data-rk-full]').first
        if fb.count():
            fb.click()
            pg.wait_for_timeout(500)
            is_full = pg.evaluate("() => { const e=document.querySelector('.rk3d'); return e && e.classList.contains('is-full'); }")
            if not is_full:
                note('F', i, '전체화면이 켜지지 않음')
            fb.click()
            pg.wait_for_timeout(400)
        # 스매시(스테이지 탭)
        sb = pg.locator('[data-rk-smash], .rkstage__go').first
        if sb.count():
            sb.click()
            pg.wait_for_timeout(700)
        close_sheets()

    print('---', flush=True)
    print('issues', len(issues), flush=True)
    for it in issues:
        print(json.dumps(it, ensure_ascii=False), flush=True)
    print('console errors', len(errors), errors[:6], flush=True)
    print('page errors', len(page_errors), page_errors[:4], flush=True)
    b.close()

httpd.shutdown()
print('done', flush=True)
