"""12-11 저녁 미리보기 검증 — 390×844 · 320×568 로컬 확인 + 대표 캡처

  LD_LIBRARY_PATH=/workspace/.tmp/lib:/workspace/.tmp/nsslib python3 test/verify-1211-1800.py
"""
import http.server, socketserver, threading, os, json
from functools import partial
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9052
BASE = 'http://127.0.0.1:%d/index.html' % PORT
OUT = '/workspace/downloads'

handler = partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
handler.log_message = lambda *a, **k: None
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m||0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club',
      gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
             strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'frame_carbon', string:'string_bg80', grip:'grip_white', stencil:'', charm:'', effect:'', unlocked:['body:power77','body:aero','frame:frame_carbon','string:string_bg80','grip:grip_white'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], pain:['무릎'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  rows.push(D.toRow({ id:'rec_y2', type:'기록', createdAt:stamp(-3,20,30), date:ymd(-3), nick:'조환비', userKey:'demo_me',
    cond:6, intensity:5, minutes:60, done:['드라이브'], weakness:[], games:[{a:18,b:21}], result:'패' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

errors = []
EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        row = 'console.error: ' + m.text + (' @ ' + loc if loc else '')
        if not any(x in loc or x in m.text for x in EXT):
            errors.append(row)


checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:300]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:220]) if detail else ''), flush=True)


PROBE_FILL = r"""
() => {
  const q = s => document.querySelector(s);
  const bar = q('[data-quickfill]');
  const btn = bar ? bar.querySelectorAll('.quickfill__btn') : [];
  const alt = bar ? bar.querySelector('.quickfill__alt') : null;
  const r = bar ? bar.getBoundingClientRect() : null;
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),h:Math.round(b.height)}; };
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    btnCount: btn.length,
    bigText: btn.length ? btn[0].innerText.replace(/\s+/g,' ').trim() : '',
    altText: alt ? alt.innerText.replace(/\s+/g,' ').trim() : '',
    altBox: box(alt), barBox: box(bar),
    hasPair: !!(bar && bar.closest('.quickfill--pair')),
    savedNote: (q('[data-log-saved]') ? q('[data-log-saved]').innerText.replace(/\s+/g,' ').trim() : ''),
    spill: (bar ? Array.from(bar.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : 0)
  };
}
"""

PROBE_AI = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const det = q('[data-fold="ai-detail"]');
  if (det) det.open = true;
  const labels = Array.from(document.querySelectorAll('.insight__l')).map(n => n.innerText.trim());
  const details = Array.from(document.querySelectorAll('.insight__d')).map(n => n.innerText.trim());
  const pause = q('[data-pause="leg"]');
  const stop = '조금이라도 아픈 느낌이 들면 바로 코트를 멈추고';
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    metric: txt(q('.ai-metrics')),
    foldSum: det ? txt(det.querySelector('.fold__sum')) : '',
    labels: labels,
    stopRows: details.filter(d => d.indexOf(stop) >= 0).length,
    landing: document.querySelectorAll('[data-landing]').length,
    pushoff: document.querySelectorAll('[data-pushoff]').length,
    serveReturn: document.querySelectorAll('[data-serve-return]').length,
    pauseCount: document.querySelectorAll('[data-pause="leg"]').length,
    pauseText: txt(pause),
    hasSets: /8개 × 2세트|10개 × 3세트/.test(document.body.innerText),
    hasN: /N\/kg/.test(document.body.innerText),
    riskStops: Array.from(document.querySelectorAll('.care__col li')).filter(n => n.innerText.indexOf(stop) >= 0).length,
    riskText: Array.from(document.querySelectorAll('.care__col li')).map(n => n.innerText.replace(/\s+/g,' ').trim()).slice(0, 4),
    spill: (det ? Array.from(det.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : 0),
    foldCount: document.querySelectorAll('details.fold').length
  };
}
"""

PROBE_RK = r"""
() => {
  const q = s => document.querySelector(s);
  const card = q('.rk3d');
  const strip = q('.rkbar');
  const vis = el => { if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), display: cs.display, pe: cs.pointerEvents }; };
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    mini: card ? card.classList.contains('is-mini') : null,
    tryBar: (q('[data-rk-try]') ? q('[data-rk-try]').innerText.replace(/\s+/g,' ').trim() : ''),
    strip: vis(strip),
    bodyChips: document.querySelectorAll('[data-rk-mini-body]').length,
    motionChips: document.querySelectorAll('[data-rk-mini-motion]').length,
    smash: !!q('.rkbar [data-rk-smash]'),
    onBody: (q('.rkbar .rkbar__b.is-on') ? q('.rkbar .rkbar__b.is-on').getAttribute('data-rk-mini-body') : ''),
    customBody: (BM.racketcustom.customOf(BM.app.ctx.store.state.me).body),
    tryOn: (BM.racketcustom._tryOn ? BM.racketcustom._tryOn() : null),
    frame: (BM.racketcustom.customOf(BM.app.ctx.store.state.me).frame),
    stripSpill: (strip ? Array.from(strip.querySelectorAll('*')).filter(n => { const b = n.getBoundingClientRect(); return b.right > innerWidth + 1; }).length : 0),
    stripScroll: (strip ? { sw: Math.round(strip.scrollWidth), cw: Math.round(strip.clientWidth) } : null),
    barBox: (strip ? (() => { const b = strip.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom)}; })() : null)
  };
}
"""


def close_sheets(page):
    for _ in range(4):
        c = page.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            page.wait_for_timeout(280)
        else:
            break


def goto_log(page):
    page.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.ui.tab = 'log';
      BM.app.ctx.repaint && BM.app.ctx.repaint();
    }""")
    page.wait_for_timeout(500)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    for vw, vh in ((390, 844), (320, 568)):
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if vw == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag')) else rt.continue_())
        page = ctx.new_page()
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto(BASE, wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(400)
        page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(2600)
        check('%d 앱 버전' % vw, page.evaluate("() => BM.app.version") == 'v1.173.0', page.evaluate("() => BM.app.version"))

        # ---------- ① 일지 저장 직후 채우기 ----------
        goto_log(page)
        page.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const d = st.drafts.log;
          d.date = BM.util.ymd(); d.cond = 6; d.intensity = 7; d.minutes = 80;
          d.done = ['스트록','풋워크']; d.weakness = ['풋워크']; d.pain = []; d.note = '';
          BM.app.ctx.store.actions.setDraft({});
        }""")
        page.wait_for_timeout(300)
        page.evaluate("""() => { const b = document.querySelector('[data-act="save-log"]'); if (b) b.click(); }""")
        page.wait_for_timeout(1800)
        close_sheets(page)
        goto_log(page)
        fill = page.evaluate(PROBE_FILL)
        check('%d 채우기: 큰 단추 1개' % vw, fill['btnCount'] == 1, fill['btnCount'])
        check('%d 채우기: 방금 저장한 기록이 큰 단추' % vw, '방금 저장한 오늘 기록 그대로 채우기' in fill['bigText'], fill['bigText'][:80])
        check('%d 채우기: 지난 운동은 작은 줄(날짜·시간)' % vw,
              '지난 운동 그대로 채우기 · 12/10 · 75분' in fill['altText'] and (fill['altBox'] or {}).get('h', 0) >= 30,
              fill['altText'] + ' h=' + str((fill['altBox'] or {}).get('h')))
        check('%d 채우기: 큰 단추 두 개 클래스 없음' % vw, not fill['hasPair'])
        check('%d 채우기: 가로 넘침 0' % vw, fill['docW'] <= vw and not fill['spill'], 'docW=%d' % fill['docW'])
        if vw == 390:
            page.evaluate("""() => { const el = document.querySelector('[data-quickfill]');
              if (el) el.scrollIntoView({block:'center'}); window.scrollBy(0, -40); }""")
            page.wait_for_timeout(400)
            page.screenshot(path=os.path.join(OUT, 'preview-1211-1800-fill.png'))
        # 큰 단추 = 방금 저장한 오늘 값, 작은 줄 = 지난 운동 값
        page.evaluate("""() => { const b = document.querySelector('[data-quickfill] .quickfill__btn'); if (b) b.click(); }""")
        page.wait_for_timeout(700)
        bigFill = page.evaluate("() => BM.app.ctx.store.state.drafts.log.minutes")
        check('%d 채우기: 큰 단추는 오늘(80분) 값' % vw, str(bigFill) == '80', bigFill)
        goto_log(page)
        # 큰 단추를 누르면 방금 저장한 기록이 초안에 남아 아래 카드가 '지난 운동' 한 줄로 돌아간다.
        #  그래서 작은 줄은 방금 저장 상태를 다시 세운 뒤 누른다.
        page.evaluate("""() => {
          const ctx = BM.app.ctx, st = ctx.store.state;
          const today = BM.util.ymd();
          st.ui.lastSavedLog = (st.data.records || []).filter(r => String(r.date) === today)[0] || null;
          st.ui.tab = 'my'; if (ctx.repaint) ctx.repaint();
        }""")
        page.wait_for_timeout(400)
        page.evaluate("""() => { const st = BM.app.ctx.store.state; st.ui.tab = 'log'; if (BM.app.ctx.repaint) BM.app.ctx.repaint(); }""")
        page.wait_for_timeout(500)
        page.evaluate("""() => { const b = document.querySelector('.quickfill__alt [data-act=\"quick-fill\"]'); if (b) b.click(); }""")
        page.wait_for_timeout(700)
        altFill = page.evaluate("() => BM.app.ctx.store.state.drafts.log.minutes")
        check('%d 채우기: 작은 줄은 지난 운동(75분) 값' % vw, str(altFill) == '75', altFill)

        # ---------- ② 아킬레스건 통증 → 자세히 보기 ----------
        goto_log(page)
        page.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const d = st.drafts.log;
          d.date = BM.util.ymd(); d.cond = 6; d.intensity = 8; d.minutes = 80;
          d.done = ['스매시','풋워크']; d.pain = ['아킬레스건']; d.note = '';
          BM.app.ctx.store.actions.setDraft({ pain:['아킬레스건'], done:['스매시','풋워크'], weakness:['풋워크','리시브'], intensity:8, minutes:80 });
        }""")
        page.wait_for_timeout(700)
        page.evaluate("""() => { const b = document.querySelector('[data-act="save-log"]'); if (b) b.click(); }""")
        page.wait_for_timeout(1900)
        close_sheets(page)
        goto_log(page)
        ai = page.evaluate(PROBE_AI)
        check('%d AI: 착지·스플릿·리시브 드릴 카드 0장' % vw,
              ai['landing'] == 0 and ai['pushoff'] == 0 and ai['serveReturn'] == 0,
              '%d/%d/%d' % (ai['landing'], ai['pushoff'], ai['serveReturn']))
        check('%d AI: 하체 드릴 쉼 1장' % vw, ai['pauseCount'] == 1 and '오늘은 하체 드릴을 쉬어요' in ai['pauseText'], ai['pauseText'][:120])
        check('%d AI: 충돌하던 하체 드릴 세트 수 0' % vw, not ai['hasSets'])
        check('%d AI: 중단 기준 문장은 한 줄' % vw, ai['stopRows'] == 1, ai['stopRows'])
        check('%d AI: 진단 여섯 줄 안 · 착지 카드 줄 없음' % vw,
              len(ai['labels']) <= 6 and not any('점프 착지' in x for x in ai['labels']), ai['labels'])
        check('%d AI: 점검 목록에도 중단 기준 문장은 한 번' % vw, ai['riskStops'] == 1, ai['riskText'])
        check('%d AI: 자세히 보기 요약에 쉼 표시' % vw, '하체 드릴 쉼' in ai['foldSum'], ai['foldSum'])
        check('%d AI: N/kg 없음 · 가로 넘침 0' % vw, (not ai['hasN']) and ai['docW'] <= vw and not ai['spill'], 'docW=%d spill=%s' % (ai['docW'], ai['spill']))
        page.evaluate("""() => {
          const det = document.querySelector('[data-fold="ai-detail"]');
          if (det) { det.open = true; }
          const sum = document.querySelector('[data-fold="ai-detail"] .fold__sum');
          if (sum) sum.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -72);
        }""")
        page.wait_for_timeout(500)
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'preview-1211-1800-detail.png'))
        page.evaluate("""() => {
          const el = document.querySelector('[data-pause="leg"]') || document.querySelector('[data-landing]');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        page.wait_for_timeout(400)
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, '.probe-1211-1800-detail-pause.png'))

        # ---------- ③ 포레스트 카본 미리보기 ----------
        page.evaluate("""() => { BM.app.ctx.store.state.data.hearts.balance = 3; BM.racketcustom.openSheet(BM.app.ctx); }""")
        page.wait_for_timeout(1600)
        big = page.evaluate("""() => {
          const s = document.querySelector('.rkbar');
          const card = document.querySelector('.rk3d');
          return { strip: s ? getComputedStyle(s).display : null, mini: card ? card.classList.contains('is-mini') : null,
                   docW: document.documentElement.scrollWidth };
        }""")
        check('%d 라켓: 큰 카드에서는 두 줄 조작이 숨김' % vw, big['mini'] is False and big['strip'] == 'none', big)
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, '.probe-1211-1800-racket-top.png'))
        page.evaluate("""() => { const t = document.querySelector('[data-rk-slot="frame"]'); if (t) t.click(); }""")
        page.wait_for_timeout(500)
        page.evaluate("""() => { const el = document.querySelector('[data-rk-part][data-rk-id="forest"]'); if (el) el.scrollIntoView({block:'center'}); }""")
        page.wait_for_timeout(600)
        page.evaluate("""() => { const el = document.querySelector('[data-rk-part][data-rk-id="forest"]'); if (el) el.click(); }""")
        page.wait_for_timeout(900)
        rk = page.evaluate(PROBE_RK)
        check('%d 라켓: 미리보기 중 · 작은 카드' % vw, '포레스트 카본' in rk['tryBar'] and rk['mini'] is True, rk['tryBar'][:60])
        check('%d 라켓: 작은 카드에 바디 4 · 모션 5 · 스매시' % vw,
              rk['bodyChips'] == 4 and rk['motionChips'] == 5 and rk['smash'], '%d/%d/%s' % (rk['bodyChips'], rk['motionChips'], rk['smash']))
        check('%d 라켓: 한 줄 조작이 보임(잘리지 않음) · 누를 수 있음' % vw,
              (rk['strip'] or {}).get('display') == 'flex' and (rk['strip'] or {}).get('pe') == 'auto' and (rk['strip'] or {}).get('h', 0) >= 40,
              rk['strip'])
        check('%d 라켓: 가로 넘침 0 (문서 폭=화면 폭) · 줄은 안에서 스크롤' % vw,
              rk['docW'] <= vw and (rk['stripScroll'] or {}).get('sw', 0) >= (rk['stripScroll'] or {}).get('cw', 0),
              'docW=%d strip=%s' % (rk['docW'], rk['stripScroll']))
        if vw == 390:
            page.evaluate("""() => { const el = document.querySelector('.rkbar'); if (el) el.scrollIntoView({block:'center'}); }""")
            page.wait_for_timeout(500)
            page.screenshot(path=os.path.join(OUT, 'preview-1211-1800-preview.png'))
        else:
            page.screenshot(path=os.path.join(OUT, '.probe-1211-1800-preview-320.png'))
        # 바디를 바꿔도 미리보기(포레스트)가 유지되는지
        page.evaluate("""() => { const b = document.querySelector('.rkbar [data-rk-mini-body="aero"]'); if (b) b.click(); }""")
        page.wait_for_timeout(900)
        rk2 = page.evaluate(PROBE_RK)
        eff = page.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const c = BM.racketcustom.tryOnCustom(BM.racketcustom.customOf(st.me));
          return { frame: c.frame, body: c.body, tryOn: BM.racketcustom._tryOn() };
        }""")
        check('%d 라켓: 바디를 바꿔도 미리보기 유지(3D에 포레스트)' % vw,
              eff['frame'] == 'forest' and eff['body'] == 'aero' and eff['tryOn'] is not None,
              'eff=%s savedBody=%s' % (eff, rk2['customBody']))
        # 스매시 · 모션 버튼이 실제로 눌리는지(연출 재생 호출)
        hit = page.evaluate("""() => {
          let smashed = 0, motioned = 0;
          const api = BM.racketcustom._last3d;
          if (api) { const s = api.smash; api.smash = function () { smashed++; return s && s.apply(api, arguments); };
            const m = api.motion; if (m) api.motion = function (id) { motioned++; return m.apply(api, arguments); }; }
          const sb = document.querySelector('.rkbar [data-rk-smash]');
          if (sb) sb.click();
          const mo = document.querySelector('.rkbar [data-rk-mini-motion="twist"]');
          if (mo) mo.click();
          return { smashed, motioned };
        }""")
        page.wait_for_timeout(700)
        check('%d 라켓: 한 줄에서 스매시·모션 실행' % vw, hit['smashed'] >= 1 and hit['motioned'] >= 1, hit)
        page.close()
        ctx.close()
    b.close()

httpd.shutdown()
print('errors', len(errors), errors[:5])
passed = sum(1 for c in checks if c['ok'])
print('checks: %d/%d' % (passed, len(checks)))
with open(os.path.join(OUT, 'verify-1211-1800.json'), 'w', encoding='utf-8') as f:
    json.dump({'checks': checks, 'errors': errors, 'passed': passed, 'total': len(checks)}, f, ensure_ascii=False, indent=1)
