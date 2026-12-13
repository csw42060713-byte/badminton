"""bm-v1.179.0 라이브 검증 — 12/12 저녁 동호인 사용성 점검 3건 (390×844 · 320×568)

  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu \
    python3 test/verify-v1179.py

라이브 https://csw42060713-byte.github.io/badminton/?nocache=179 를 실제 Chromium 으로 열어
 · 배포 파일 버전(sw bm-v1.179.0 · app v1.179.0 · styles.css?v=20261213-2 · TWA 1.179.0/175 ·
   js/racketcustom.js 의 rkbar__go--slam·rkbar__go--play·rkhero__pv, js/views/log.js 의 중복 단추 제거)
 · ① 커스텀 라켓 '참' 탭 → 붙박이 카드에도 [💥 바닥 강타]·[🎮 3D 랠리] (실제 동작·게임 주소·240px 안)
 · ② 잠긴 참 미리보기 → 토스트 '위 [❤ N개로 열기]' · 파츠 요약 맨 앞 '(미리보기)' · 하트·해금 그대로
 · ③ 초보자 4주 루틴 → [오늘 일지 바로 쓰기] 한 곳뿐
 · 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
를 확인하고 downloads/live-1212-pm2*.png 로 남깁니다.
"""

import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=179'
ROOT_URL = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
PREFIX = 'live-1212-pm2'

errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


def fetch(path):
    req = urllib.request.Request(ROOT_URL + path + '?nocache=179', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
pushjs = fetch('js/push.js')
twa = json.loads(fetch('twa-manifest.json'))
rcjs = fetch('js/racketcustom.js')
r3js = fetch('js/racket3d.js')
logjs = fetch('js/views/log.js')
css = fetch('styles.css')

check('배포 sw.js bm-v1.179.0', "var VERSION = 'bm-v1.179.0'" in sw, '')
check('배포 app.js v1.179.0 · push v1.179.0',
      "version: 'v1.179.0'" in appjs and "version: 'v1.179.0'" in pushjs, '')
check('배포 styles.css?v=20261213-2', 'styles.css?v=20261213-2' in idx, '')
check('배포 TWA 1.179.0(175)',
      twa.get('appVersionName') == '1.179.0' and twa.get('appVersion') == '1.179.0' and twa.get('appVersionCode') == 175,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 racket3d.js REV 1.179.0', "var REV = '1.179.0'" in r3js, '')
check('배포 racketcustom.js 붙박이 두 칩', 'data-rk-slam="1"' in rcjs and 'data-rk-play3d="1"' in rcjs
      and 'rkbar__go--slam' in rcjs and 'rkbar__go--play' in rcjs, '')
check('배포 racketcustom.js 미리보기 안내 위 · 파츠 요약',
      '개로 열려면 위 [' in rcjs and '개로 열려면 아래 [' in rcjs and 'rkhero__pv' in rcjs
      and rcjs.count('개로 열려면 위 [') == 1, '')
check('배포 log.js 목록 끝 중복 단추 없음',
      'rtn__jump-btn--wide' not in logjs and '오늘 일지 바로 쓰기' in logjs
      and logjs.count('data-act="jump-log"') == 2, logjs.count('data-act="jump-log"'))
check('배포 styles.css 두 칩 모양 · 요약 강조',
      '.rkbar__go--slam' in css and '.rkbar__go--play' in css and '.rkhero__pv' in css, '')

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
    theme:{ theme:'th_def', avatar:'🦋', role:'club', hearts: 14,
      gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26, strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['frame:matte','string:lime','grip:black','body:power77'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], pain:['무릎'],
    games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  /* 초보자 4주 루틴 카드가 펼친 체크리스트로 나오게 */
  localStorage.setItem('bm_routine_pref_v1::demo_me', JSON.stringify(true));
  return { rows: rows.length };
}
"""

EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


PROBE_MAIN = r"""
() => {
  const q = s => document.querySelector(s);
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    css: (q('link[rel="stylesheet"]') || {}).href || ''
  };
}
"""

PROBE_ROUTINE = r"""
() => {
  const d = document.querySelector('details[data-rtn]');
  if (!d) return { found: false };
  if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
  const btns = Array.from(d.querySelectorAll('[data-act="jump-log"]')).map(b => {
    const r = b.getBoundingClientRect();
    return { t: Math.round(r.top), h: Math.round(r.height), text: b.innerText.replace(/\s+/g,' ').trim(),
             shown: !!(b.offsetWidth || b.offsetHeight) };
  });
  return { found: true, open: d.open, inside: btns,
           all: document.querySelectorAll('[data-act="jump-log"]').length,
           texts: Array.from(d.querySelectorAll('button')).map(b => b.innerText.replace(/\s+/g,' ').trim()).filter(t => t.indexOf('일지') >= 0),
           vw: innerWidth, docW: document.documentElement.scrollWidth };
}
"""

PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return {t:Math.round(b.top), b:Math.round(b.bottom), l:Math.round(b.left), rr:Math.round(b.right), h:Math.round(b.height)}; };
  const card = q('.rk3d');
  const cb = card ? card.getBoundingClientRect() : null;
  const bar = q('.rkbar');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    mini: card ? card.classList.contains('is-mini') : null,
    clipBottom: cb ? Math.round(cb.top + 240) : null,
    bar: r(bar),
    barFits: bar && cb ? Math.round(bar.getBoundingClientRect().bottom) <= Math.round(cb.top + 240) : null,
    barText: txt(bar),
    playVisible: (() => { const el = q('.rkplay'); return el ? !!(el.offsetWidth || el.offsetHeight) : false; })(),
    slamChip: r(q('.rkbar [data-rk-slam]')),
    playChip: r(q('.rkbar [data-rk-play3d]')),
    tryBar: txt(q('[data-rk-try]')),
    stageText: txt(q('.rkstage')),
    tryBtn: r(q('[data-rk-try-buy]')),
    heroR: txt(q('.rkhero__r')),
    toasts: Array.from(document.querySelectorAll('.toast__t, .toast')).map(txt).filter(Boolean).slice(0,3)
  };
}
"""


def open_racket(pg):
    pg.evaluate("() => { location.hash = '#/my'; }")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); }")
    pg.wait_for_timeout(1600)


def click_tab(pg, label):
    tabs = pg.locator('.rk3d__tab')
    for i in range(tabs.count()):
        if label in tabs.nth(i).inner_text():
            tabs.nth(i).click()
            return True
    return False


with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    result = {'checks': checks, 'errors': errors, 'viewports': {}}
    for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag',
            'accounts.google.com')) else rt.continue_())
        pg = ctx.new_page()
        pg.on('console', on_console)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto(BASE, wait_until='load')
        pg.evaluate(AUTH)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(700)
        pg.evaluate(SEED)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(2400)
        key = '%dx%d' % (w, h)
        result['viewports'][key] = {}

        m = pg.evaluate(PROBE_MAIN)
        result['viewports'][key]['main'] = m
        check('%s 앱 버전 v1.179.0' % tag, m['ver'] == 'v1.179.0', m['ver'])
        check('%s 스타일 캐시 v=20261213-2' % tag, 'styles.css?v=20261213-2' in (m['css'] or ''), m['css'])
        check('%s 첫 화면 가로 넘침 0' % tag, m['docW'] <= w, 'docW=%d' % m['docW'])

        # ---------- ③ 루틴: 일지 쓰기 단추 한 곳 ----------
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(1000)
        rtn = pg.evaluate(PROBE_ROUTINE)
        result['viewports'][key]['routine'] = rtn
        check('%s 루틴: 펼치면 일지 쓰기 단추가 1개' % tag,
              rtn.get('found') and rtn.get('all') == 1, rtn)
        check('%s 루틴: 목록 끝 [오늘 일지 쓰러 가기] 없음' % tag,
              not any('쓰러 가기' in t for t in (rtn.get('texts') or [])), rtn.get('texts'))
        pg.evaluate("""() => {
          const d = document.querySelector('[data-region="routine"]');
          if (d) window.scrollTo(0, Math.max(0, d.getBoundingClientRect().top + window.scrollY - 150));
        }""")
        pg.wait_for_timeout(450)
        shot = os.path.join(OUT, '%s-routine-%d.png' % (PREFIX, w))
        pg.screenshot(path=shot)
        result['viewports'][key]['routineShot'] = shot
        pg.evaluate("() => { const f = document.querySelector('[data-rtn] .rtn__foot'); if (f) f.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(450)
        shot = os.path.join(OUT, '%s-routine-end-%d.png' % (PREFIX, w))
        pg.screenshot(path=shot)
        result['viewports'][key]['routineEndShot'] = shot
        end_btns = pg.evaluate("() => document.querySelectorAll('[data-act=\"jump-log\"]').length")
        check('%s 루틴: 카드 끝까지 내려도 일지 단추는 1개' % tag, end_btns == 1, end_btns)

        # ---------- ① 라켓: 참 탭에서도 두 단추 유지 ----------
        open_racket(pg)
        before = pg.evaluate(PROBE)
        result['viewports'][key]['before'] = before
        ok_tab = click_tab(pg, '참')
        pg.wait_for_timeout(1300)
        after = pg.evaluate(PROBE)
        result['viewports'][key]['after'] = after
        check('%s 라켓: 참 탭 찾기' % tag, ok_tab, ok_tab)
        check('%s 라켓: 참 탭에서 카드가 작게 붙는다' % tag, after['mini'] is True, after['mini'])
        check('%s 라켓: 작은 카드에도 [바닥 강타] 칩' % tag,
              bool(after['slamChip']) and after['slamChip']['h'] > 0 and '바닥 강타' in after['barText'], after['barText'])
        check('%s 라켓: 작은 카드에도 [3D 랠리] 칩' % tag,
              bool(after['playChip']) and after['playChip']['h'] > 0 and '3D 랠리' in after['barText'], after['barText'])
        check('%s 라켓: 두 줄이 잘림(240px) 안에' % tag, after['barFits'] is True, after['barFits'])
        check('%s 라켓: 가로 넘침 0' % tag, after['docW'] <= w, (after['docW'], w))
        shot = os.path.join(OUT, ('%s.png' % PREFIX) if w == 390 else ('%s-%d.png' % (PREFIX, w)))
        pg.screenshot(path=shot)
        result['viewports'][key]['racketShot'] = shot

        # 바닥 강타 칩 → 3D 강타
        pg.evaluate("""() => {
          window.__slam = 0;
          const a = BM.racketcustom._last3d;
          if (a && a.slam) { const o = a.slam; a.slam = function () { window.__slam++; return o.apply(this, arguments); }; }
        }""")
        pg.locator('.rkbar [data-rk-slam]').click()
        pg.wait_for_timeout(700)
        check('%s 라켓: [바닥 강타] 칩이 3D 바닥 강타를 부른다' % tag, pg.evaluate("() => window.__slam") > 0,
              pg.evaluate("() => window.__slam"))

        # 3D 랠리 칩 → 게임 주소(?c=)
        try:
            with pg.expect_popup(timeout=4000) as pop:
                pg.locator('.rkbar [data-rk-play3d]').click()
            url = pop.value.url
            pop.value.close()
        except Exception:
            url = pg.evaluate("() => BM.racketcustom.play3dUrl(BM.racketcustom.customOf(BM.app.ctx.store.state.me))")
            url = url + ' (popup 차단: 같은 주소로 계산)'
        check('%s 라켓: [3D 랠리] 칩이 게임 주소(?c=)로 잇는다' % tag,
              'badminton-rally-3d' in url and '?c=' in url, url)

        # 위로 올리면 큰 카드 복귀
        pg.evaluate("""() => { const b = document.querySelector('.sheet__body'); if (b) b.scrollTop = 0;
          const h = document.querySelector('.rk3d'); if (h) h.scrollIntoView({block:'start'}); }""")
        pg.wait_for_timeout(800)
        top = pg.evaluate(PROBE)
        check('%s 라켓: 위로 올리면 큰 카드 · 큰 [3D 랠리] 다시 보인다' % tag,
              top['mini'] is False and top['playVisible'] is True, {'mini': top['mini'], 'playVisible': top['playVisible']})
        check('%s 라켓: 돌아온 뒤 큰 [바닥 강타] 단추' % tag, '바닥 강타' in top['stageText'], top['stageText'])

        # ---------- ② 잠긴 참 미리보기 ----------
        click_tab(pg, '참')
        pg.wait_for_timeout(1000)
        before_state = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const c = BM.racketcustom.customOf(st.me);
          return { hearts: BM.racketcustom.heartNow(st), charm: c.charm };
        }""")
        cell = pg.locator('[data-rk-group="charm"] .rkpart.is-heart:not(.is-on)').first
        cid = cell.get_attribute('data-rk-id')
        cell.click()
        pg.wait_for_timeout(400)
        shot_probe = pg.evaluate(PROBE)
        result['viewports'][key]['preview'] = shot_probe
        pos = pg.evaluate("""() => {
          const b = document.querySelector('[data-rk-try-buy]');
          const cell = document.querySelector('[data-rk-group="charm"] .rkpart.is-try') || document.querySelector('[data-rk-group="charm"] .rkpart.is-ask');
          if (!b || !cell) return null;
          return { btnTop: Math.round(b.getBoundingClientRect().top), cellTop: Math.round(cell.getBoundingClientRect().top) };
        }""")
        shot = os.path.join(OUT, '%s-preview-%d.png' % (PREFIX, w))
        pg.screenshot(path=shot)
        result['viewports'][key]['previewShot'] = shot
        pg.evaluate("() => { const h = document.querySelector('.rkhero'); if (h) h.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(300)
        shot = os.path.join(OUT, '%s-preview-summary-%d.png' % (PREFIX, w))
        pg.screenshot(path=shot)
        result['viewports'][key]['previewSummaryShot'] = shot
        toast = ' | '.join(shot_probe['toasts'])
        check('%s 미리보기: 토스트가 "위 [❤ N개로 열기]"' % tag,
              '위 [❤' in toast and '아래 [❤' not in toast, toast)
        check('%s 미리보기: 파츠 요약에 (미리보기) · 줄 맨 앞' % tag,
              '(미리보기)' in shot_probe['heroR'] and shot_probe['heroR'].index('(미리보기)') < 40, shot_probe['heroR'])
        check('%s 미리보기: [❤ N개로 열기] 단추가 누른 칸보다 위' % tag,
              bool(pos) and pos['btnTop'] < pos['cellTop'], pos)
        state = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const c = BM.racketcustom.customOf(st.me);
          return { hearts: BM.racketcustom.heartNow(st), charm: c.charm,
                   unlocked: (c.unlocked||[]).filter(x => x.indexOf('charm:') === 0) };
        }""")
        check('%s 미리보기: 하트·해금·착용 그대로' % tag,
              state['hearts'] == before_state['hearts'] and state['charm'] == before_state['charm']
              and 'charm:' + str(cid) not in state['unlocked'] and state['unlocked'] == [], (before_state, state))
        ctx.close()

    b.close()

fails = [c for c in checks if not c['ok']]
result['summary'] = {'total': len(checks), 'failed': len(fails), 'consoleErrors': len(errors)}
with open(os.path.join(OUT, 'verify-1212-v1179-live.json'), 'w', encoding='utf8') as f:
    json.dump(result, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과 · 콘솔 오류 %d' % (len(checks) - len(fails), len(checks), len(errors)))
for e in errors[:8]:
    print(' ·', e)
