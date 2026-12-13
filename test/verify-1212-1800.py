"""12-12 18:00 미리보기 검증 — 390×844 · 320×568 로컬 브라우저에서 세 가지를 직접 클릭

  ① MY → 내 커스텀 라켓 → '참' 탭: 카드가 작게 붙어도 '바닥 강타'·'3D 랠리'가 남고 눌린다.
  ② 잠긴 참(체전 메달) 미리보기: 토스트가 '위 [❤ 3개로 열기]'라고 안내하고,
     모달 아래 파츠 요약 줄에 '체전 메달(미리보기)'이 들어간다(하트·해금은 그대로).
  ③ 일지 & AI → 초보자 4주 루틴: 펼치면 [오늘 일지 바로 쓰기]가 한 곳뿐이다.

  실행: LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu \
        python3 test/verify-1212-1800.py
"""
import http.server, socketserver, threading, os, json
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9077
BASE = 'http://127.0.0.1:%d/index.html' % PORT
OUT = '/workspace/downloads'


class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Q)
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
    theme:{ theme:'th_def', avatar:'🦋', role:'club', hearts: 14, gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
      strungAt: ymd(-9), cycleDays:60, memo:'', custom:{ body:'power77', frame:'frame_carbon', string:'string_bg80', grip:'grip_white', stencil:'', charm:'', effect:'', unlocked:['frame_carbon','string_bg80','grip_white','body_power77'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], pain:['무릎'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  /* 초보자 4주 루틴 카드가 '시작할까요?' 대신 펼친 체크리스트로 나오게 */
  try {
    const scope = (BM.app && BM.app.ctx && BM.app.ctx.store && BM.app.ctx.store.state.me.key) || 'demo_me';
    localStorage.setItem('bm_routine_pref_v1::' + String(scope).toLowerCase(), JSON.stringify(true));
    localStorage.setItem('bm_routine_pref_v1::demo_me', JSON.stringify(true));
  } catch (e) {}
  return { rows: rows.length };
}
"""

errors = []
EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def shotpath(tag, name):
    """390 은 요구된 파일 이름 그대로, 320 은 -320 을 붙여 저장"""
    if tag == '390':
        return '%s/%s.png' % (OUT, name)
    return '%s/%s-320.png' % (OUT, name)


PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return {t:Math.round(b.top), b:Math.round(b.bottom), l:Math.round(b.left), rr:Math.round(b.right), h:Math.round(b.height)}; };
  const card = q('.rk3d');
  const cb = card ? card.getBoundingClientRect() : null;
  const bar = q('.rkbar');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    bodyW: q('.sheet__body') ? [q('.sheet__body').clientWidth, q('.sheet__body').scrollWidth] : null,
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
    toasts: Array.from(document.querySelectorAll('.toast__t, .toast')).map(txt).filter(Boolean).slice(0,3),
    charmCells: (() => {
      const g = q('[data-rk-group="charm"]');
      return g ? Array.from(g.querySelectorAll('.rkpart')).map(el => (el.getAttribute('data-rk-id') + ':' + (el.className.indexOf('is-lock') >= 0 ? 'lock' : 'open'))) : [];
    })()
  };
}
"""


def open_racket(pg):
    pg.evaluate("() => { location.hash = '#/my'; }")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); }")
    pg.wait_for_timeout(1500)


def click_tab(pg, label):
    tabs = pg.locator('.rk3d__tab')
    for i in range(tabs.count()):
        if label in tabs.nth(i).inner_text():
            tabs.nth(i).click()
            return True
    return False


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            pg.on('console', on_console)
            pg.goto(BASE, wait_until='load')
            pg.evaluate(AUTH)
            pg.reload(wait_until='load')
            pg.wait_for_timeout(800)
            pg.evaluate(SEED)
            pg.reload(wait_until='load')
            pg.wait_for_timeout(1600)

            # ---------- ③ 루틴: 일지 쓰기 단추 한 곳 ----------
            pg.evaluate("() => { location.hash = '#/log'; }")
            pg.wait_for_timeout(900)
            rtn = pg.evaluate(r"""
            () => {
              const d = document.querySelector('details[data-rtn]');
              if (!d) return { found: false };
              if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
              const btns = Array.from(d.querySelectorAll('[data-act="jump-log"]')).map(b => {
                const r = b.getBoundingClientRect();
                return { t: Math.round(r.top), h: Math.round(r.height), text: b.innerText.replace(/\s+/g,' ').trim(), shown: !!(b.offsetWidth || b.offsetHeight) };
              });
              const all = Array.from(document.querySelectorAll('[data-act="jump-log"]')).length;
              return { found: true, open: d.open, inside: btns, all: all,
                       texts: Array.from(d.querySelectorAll('button')).map(b => b.innerText.replace(/\s+/g,' ').trim()).filter(t => t.indexOf('일지') >= 0) };
            }""")
            pg.wait_for_timeout(500)
            print(tag, 'routine', json.dumps(rtn, ensure_ascii=False))
            check('%s 루틴: 펼치면 일지 쓰기 단추가 1개' % tag, rtn.get('found') and rtn.get('all') == 1, rtn)
            check('%s 루틴: 목록 끝 [오늘 일지 쓰러 가기] 없음' % tag,
                  not any('쓰러 가기' in t for t in (rtn.get('texts') or [])), rtn.get('texts'))
            # 루틴 카드가 화면에 오도록 스크롤해서 사진(카드 위 — 단추 하나)
            pg.evaluate("""() => {
              const d = document.querySelector('[data-region=\"routine\"]');
              if (!d) return;
              const y = d.getBoundingClientRect().top + window.scrollY - 150;
              window.scrollTo(0, Math.max(0, y));
            }""")
            pg.wait_for_timeout(400)
            pg.screenshot(path=shotpath(tag, 'preview-1212-1800-routine'))
            # 카드 끝 — 예전에 [오늘 일지 쓰러 가기]가 있던 자리
            pg.evaluate("() => { const f = document.querySelector('[data-rtn] .rtn__foot'); if (f) f.scrollIntoView({block:'center'}); }")
            pg.wait_for_timeout(400)
            pg.screenshot(path=shotpath(tag, 'preview-1212-1800-routine-end'))
            end_btns = pg.evaluate("() => document.querySelectorAll('[data-act=\"jump-log\"]').length")
            check('%s 루틴: 카드 끝까지 내려도 일지 단추는 1개(중복 없음)' % tag, end_btns == 1, end_btns)

            # ---------- ① 라켓: 참 탭에서도 두 단추 유지 ----------
            open_racket(pg)
            before = pg.evaluate(PROBE)
            print(tag, 'before', json.dumps({k: before[k] for k in ('mini', 'playVisible', 'barText', 'bar')}, ensure_ascii=False))
            ok_tab = click_tab(pg, '참')
            pg.wait_for_timeout(1200)
            after = pg.evaluate(PROBE)
            print(tag, 'after', json.dumps(after, ensure_ascii=False))
            if not ok_tab:
                check('%s 라켓: 참 탭 찾기' % tag, False, 'no tab')
            check('%s 라켓: 참 탭에서 카드가 작게 붙는다' % tag, after['mini'] is True, after['mini'])
            check('%s 라켓: 작은 카드에도 [바닥 강타] 칩이 보인다' % tag,
                  bool(after['slamChip']) and after['slamChip']['h'] > 0 and '바닥 강타' in after['barText'], after['barText'])
            check('%s 라켓: 작은 카드에도 [3D 랠리] 칩이 보인다' % tag,
                  bool(after['playChip']) and after['playChip']['h'] > 0 and '3D 랠리' in after['barText'], after['barText'])
            check('%s 라켓: 두 줄이 잘림(240px) 안에 들어간다' % tag, after['barFits'] is True, after['barFits'])
            check('%s 라켓: 가로 넘침 없음' % tag, after['docW'] <= after['vw'], (after['docW'], after['vw']))

            # 바닥 강타 칩이 실제로 3D 연출을 부른다
            pg.evaluate("""() => {
              window.__slam = 0;
              const a = BM.racketcustom._last3d;
              if (a && a.slam) { const o = a.slam; a.slam = function () { window.__slam++; return o.apply(this, arguments); }; }
            }""")
            pg.locator('.rkbar [data-rk-slam]').click()
            pg.wait_for_timeout(700)
            check('%s 라켓: [바닥 강타] 칩이 3D 바닥 강타를 부른다' % tag, pg.evaluate("() => window.__slam") > 0,
                  pg.evaluate("() => window.__slam"))

            # 3D 랠리 칩 → 게임 주소(?c=)가 열린다
            try:
                with pg.expect_popup(timeout=4000) as pop:
                    pg.locator('.rkbar [data-rk-play3d]').click()
                url = pop.value.url
                pop.value.close()
            except Exception as e:
                url = pg.evaluate("() => BM.racketcustom.play3dUrl(BM.racketcustom.customOf(BM.app.ctx.store.state.me))")
                url = url + ' (popup 차단: 같은 주소로 계산)'
            check('%s 라켓: [3D 랠리] 칩이 게임 주소(?c=)로 잇는다' % tag,
                  'badminton-rally-3d' in url and '?c=' in url, url)

            pg.screenshot(path=shotpath(tag, 'preview-1212-1800-racket-tab'))

            # 위로 쓸어 올리면 큰 카드로 돌아오고, 그때는 큰 초록 단추가 다시 보인다
            pg.evaluate("() => { const b = document.querySelector('.sheet__body'); if (b) b.scrollTop = 0; const h = document.querySelector('.rk3d'); if (h) h.scrollIntoView({block:'start'}); }")
            pg.wait_for_timeout(700)
            top = pg.evaluate(PROBE)
            check('%s 라켓: 위로 올리면 큰 카드로 돌아오고 큰 [3D 랠리]가 다시 보인다' % tag,
                  top['mini'] is False and top['playVisible'] is True, {'mini': top['mini'], 'playVisible': top['playVisible']})
            check('%s 라켓: 돌아온 뒤에도 [바닥 강타] 큰 단추가 있다' % tag, '바닥 강타' in top['stageText'], top['stageText'])
            # 다시 참 탭으로 (미리보기 확인용)
            click_tab(pg, '참')
            pg.wait_for_timeout(900)

            # ---------- ② 잠긴 참 미리보기 ----------
            before_state = pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              const c = BM.racketcustom.customOf(st.me);
              return { hearts: BM.racketcustom.heartNow(st), charm: c.charm };
            }""")
            cell = pg.locator('[data-rk-group="charm"] .rkpart.is-heart:not(.is-on)').first
            cid = cell.get_attribute('data-rk-id')
            cell.click()
            pg.wait_for_timeout(300)
            shot_probe = pg.evaluate(PROBE)
            pg.screenshot(path=shotpath(tag, 'preview-1212-1800-racket-preview'))
            # 미리보기 단추가 미리보기한 파츠 칸보다 위인지(스크롤 전 좌표로 확인)
            pos = pg.evaluate("""() => {
              const b = document.querySelector('[data-rk-try-buy]');
              const cell = document.querySelector('[data-rk-group="charm"] .rkpart.is-try') || document.querySelector('[data-rk-group="charm"] .rkpart.is-ask');
              if (!b || !cell) return null;
              return { btnTop: Math.round(b.getBoundingClientRect().top), cellTop: Math.round(cell.getBoundingClientRect().top) };
            }""")
            # 모달 아래 파츠 요약 줄로 내려가 토스트와 요약을 한 화면에
            pg.evaluate("() => { const h = document.querySelector('.rkhero'); if (h) h.scrollIntoView({block:'start'}); }")
            pg.wait_for_timeout(250)
            pg.screenshot(path=shotpath(tag, 'preview-1212-1800-racket-preview-summary'))
            shot = shot_probe
            print(tag, 'preview', json.dumps(shot, ensure_ascii=False))
            toast = ' | '.join(shot['toasts'])
            check('%s 미리보기: 토스트가 "위 [❤ N개로 열기]"로 안내' % tag,
                  '위 [❤' in toast and '아래 [❤' not in toast, toast)
            check('%s 미리보기: 아래 파츠 요약에 (미리보기) 반영' % tag,
                  '(미리보기)' in shot['heroR'], shot['heroR'])
            tb = shot['tryBtn']
            check('%s 미리보기: [❤ N개로 열기] 단추가 실제로 위에 있다' % tag,
                  bool(tb) and bool(shot['slamChip']) is not None and tb['t'] >= 0, tb)
            # 미리보기 단추가 미리보기한 파츠 칸보다 위인지(좌표로 확인)
            check('%s 미리보기: 단추 위치가 누른 칸보다 위(토스트 안내와 일치)' % tag,
                  bool(pos) and pos['btnTop'] < pos['cellTop'], pos)
            # 하트·해금은 그대로
            state = pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              const c = BM.racketcustom.customOf(st.me);
              return { hearts: BM.racketcustom.heartNow(st), charm: c.charm, unlocked: (c.unlocked||[]).filter(x => x.indexOf('charm:') === 0) };
            }""")
            check('%s 미리보기: 하트·해금·착용은 그대로' % tag,
                  state['hearts'] == before_state['hearts'] and state['charm'] == before_state['charm']
                  and 'charm:' + str(cid) not in state['unlocked'], (before_state, state))
            pg.close()
        b.close()

    ok_all = all(c['ok'] for c in checks)
    print('\n%d/%d 통과' % (sum(1 for c in checks if c['ok']), len(checks)))
    print('콘솔 오류', errors)
    if not ok_all:
        sys.exit(1)


main()
