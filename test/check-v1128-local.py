#!/usr/bin/env python3
"""bm-v1.128.0 — 12-02 06:00 사용성 점검 2건 로컬 실터치 검증 + 캡처 (390×844)

  · ① 1:1 매칭 → 보낸 요청: 상태 배지(대기 중 · 수락됨 · 거절됨) · 상태 한 줄 ·
     머리글 상태별 건수(대기 N · 수락 M · 거절 K) · 대기 요청에만 '요청 취소' ·
     취소 확인 창 → 누르면 목록·건수 즉시 갱신
  · ② 상단 1:1 채팅 서랍: 겹쳐 뜨던 편지지 카드 없음 · '1:1 매칭 → 받은 요청에서 보기 (N건)'
     한 줄 바로가기 · 누르면 서랍이 닫히고 매칭 화면 '받은 요청'으로 이동
  · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0 · 가로 넘침 0

  실행: python3 test/check-v1128-local.py
        BM_URL=https://csw42060713-byte.github.io/badminton/?nocache=1 python3 test/check-v1128-local.py   # 라이브
"""
import os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'preview-1202-')
PORT = int(os.environ.get('BM_PORT', '8931'))
REMOTE = os.environ.get('BM_URL', '').strip()
URL = REMOTE or ('http://127.0.0.1:%d/index.html' % PORT)
LIVE = bool(REMOTE)

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-12-02 18:00:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const at = (h) => {
    const d = new Date(Date.now() - h * 3600 * 1000);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  };
  const prof = (nick, level, disc) => ({ region: '경기', level: level, discipline: disc,
    club: '나래울', availability: '주말', experience: '2~5년', bio: '', gender: '비공개', style: '공격형' });
  const people = {
    u_p_accept: ['네트앞여우', 'B조', '복식'],
    u_p_wait:   ['콕집사', 'C조', '복식'],
    u_p_no:     ['발놀림장인', 'C조', '단식'],
    u_p_cancel: ['셔틀지기', 'D조', '복식'],
    u_p_in:     ['코트나그네', 'C조', '혼합복식']
  };
  const rows = [];
  rows.push(BM.domain.toRow({ id: 'pf_me', type: '매칭프로필', createdAt: at(48), nick: '나래',
    userKey: me, payload: prof('나래', 'C조', '복식') }));
  rows.push(BM.domain.toRow({ id: 'me_row', type: '프로필', createdAt: at(48), nick: '나래',
    level: 'C조', discipline: '복식', bio: '', userKey: me, theme: { theme: 'th_def', avatar: '🦋' } }));
  Object.keys(people).forEach((k, i) => {
    rows.push(BM.domain.toRow({ id: 'pf_' + k, type: '매칭프로필', createdAt: at(40 - i), nick: people[k][0],
      userKey: k, payload: prof(people[k][0], people[k][1], people[k][2]) }));
    rows.push(BM.domain.toRow({ id: 'pr_' + k, type: '프로필', createdAt: at(40 - i), nick: people[k][0],
      level: people[k][1], discipline: people[k][2], bio: '', userKey: k,
      theme: { theme: 'th_def', avatar: '🏸' } }));
  });
  /* 보낸 요청 — 수락 · 대기 · 거절 · 취소 */
  rows.push(BM.domain.toRow({ id: 'rq_accept', type: '매칭신청', createdAt: at(30), date: at(30).slice(0, 10),
    nick: '나래', userKey: me, target: 'u_p_accept', status: '수락',
    payload: { note: '어제 같이 쳤어요', heartCost: 2, payOn: 'accept', status: '수락', charged: 2 } }));
  rows.push(BM.domain.toRow({ id: 'rq_wait', type: '매칭신청', createdAt: at(6), date: at(6).slice(0, 10),
    nick: '나래', userKey: me, target: 'u_p_wait', status: '대기',
    payload: { note: '토요일 저녁 어때요?', heartCost: 2, payOn: 'accept', status: '대기' } }));
  rows.push(BM.domain.toRow({ id: 'rq_no', type: '매칭신청', createdAt: at(20), date: at(20).slice(0, 10),
    nick: '나래', userKey: me, target: 'u_p_no', status: '거절',
    payload: { note: '한 판 쳐요', heartCost: 2, payOn: 'accept', status: '거절' } }));
  rows.push(BM.domain.toRow({ id: 'rq_cancel', type: '매칭신청', createdAt: at(28), date: at(28).slice(0, 10),
    nick: '나래', userKey: me, target: 'u_p_cancel', status: '취소',
    payload: { note: '취소한 요청', heartCost: 2, payOn: 'accept', status: '취소' } }));
  /* 받은 요청 — 채팅 서랍 한 줄 바로가기의 대상 */
  rows.push(BM.domain.toRow({ id: 'rq_in', type: '매칭신청', createdAt: at(2), date: at(2).slice(0, 10),
    nick: '코트나그네', userKey: 'u_p_in', target: me, status: '대기',
    payload: { note: '같이 쳐요', heartCost: 2, payOn: 'accept', status: '대기' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me: me, count: rows.length };
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Server(socketserver.TCPServer):
    allow_reuse_address = True


def serve():
    httpd = Server(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = None if LIVE else serve()
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                 is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul',
                                 service_workers='block', color_scheme='light')
            pg = ctx.new_page()

            def on_console(m):
                if m.type != 'error':
                    return
                try:
                    loc = (m.location or {}).get('url', '')
                except Exception:
                    loc = ''
                if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                    return
                st['console'].append((m.text[:200], loc[:90]))

            pg.on('console', on_console)
            pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))

            def on_response(r):
                if r.status < 400:
                    return
                if 'accounts.google.com' in r.url or 'gstatic.com' in r.url:
                    return
                st['http'].append((r.status, r.url[:110]))

            pg.on('response', on_response)

            def shot(name):
                path = os.path.join(OUT, PREFIX + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def wait_app():
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(2000)
                pg.evaluate("""() => {
                  document.querySelectorAll('#letterfly [data-lfly-close], #letterfly .lfly__later, .lfly__later')
                    .forEach((b) => { try { b.click(); } catch (e) {} });
                  const el = document.getElementById('letterfly');
                  if (el && el.parentNode) el.parentNode.removeChild(el);
                  const g = document.getElementById('toast'); if (g) g.classList.remove('is-on');
                }""")
                pg.wait_for_timeout(250)

            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_timeout(800)
            if LIVE:
                pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
                pg.reload(wait_until='networkidle')
                wait_app()
                seed = pg.evaluate(SEED_ROWS)
                pg.reload(wait_until='networkidle')
            else:
                if pg.locator('.start__guest').count():
                    pg.click('.start__guest')
                    pg.wait_for_timeout(1000)
                pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
                pg.reload(wait_until='networkidle')
                wait_app()
                seed = pg.evaluate(SEED_ROWS)
                pg.reload(wait_until='networkidle')
            wait_app()
            check('앱이 뜨고 요청 5건(수락·대기·거절·취소·받은)이 준비됨',
                  seed.get('count') == 17, json.dumps(seed, ensure_ascii=False))

            # ---------- 0. 배포본 버전 ----------
            ver = pg.evaluate("""async () => {
              const link = document.querySelector('link[rel="stylesheet"]');
              let sw = '';
              try { sw = await (await fetch('sw.js', { cache: 'no-store' })).text(); } catch (e) { sw = ''; }
              return { app: (BM.app || {}).version, css: link ? link.getAttribute('href') : '',
                       sw: sw.indexOf("var VERSION = 'bm-v1.128.0'") >= 0 };
            }""")
            check('앱·스타일·서비스워커가 bm-v1.128.0', ver['app'] == 'v1.128.0'
                  and '20261202-4' in ver['css'] and ver['sw'] is True, json.dumps(ver, ensure_ascii=False))

            # ---------- 1. 1:1 매칭 → 보낸 요청 ----------
            # 들어올 때 날아오는 편지지가 늦게 떠서 탭을 가리는 경우가 있어 한 번 더 걷어냅니다
            pg.wait_for_timeout(900)
            pg.evaluate("""() => {
              document.querySelectorAll('#letterfly [data-lfly-close], #letterfly .lfly__later, .lfly__later')
                .forEach((b) => { try { b.click(); } catch (e) {} });
              const el = document.getElementById('letterfly');
              if (el && el.parentNode) el.parentNode.removeChild(el);
            }""")
            pg.evaluate("() => { const b = document.querySelector('[data-tab=\"matching\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1200)
            pg.evaluate("() => { const b = document.querySelector('[data-match-tab=\"out\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1200)

            sent = pg.evaluate("""() => {
              const body = document.querySelector('[data-region="reqbody"]');
              const head = body ? body.querySelector('.card__head') : null;
              const lis = body ? Array.from(body.querySelectorAll('li.rq')) : [];
              const text = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : '';
              return {
                head: text(head),
                rows: lis.map((li) => ({
                  name: text(li.querySelector('.rq__name')),
                  pill: text(li.querySelector('.rq__act .pill')),
                  pillClass: (li.querySelector('.rq__act .pill') || {}).className || '',
                  meta: text(li.querySelector('.rq__meta')),
                  btn: text(li.querySelector('.rq__act button')),
                  cancel: !!li.querySelector('[data-cancel-match]'),
                  chat: !!li.querySelector('[data-open-chat]')
                }))
              };
            }""")
            by = {r['name']: r for r in sent['rows']}
            accept_row = next((r for r in sent['rows'] if '네트앞여우' in r['name']), {})
            wait_row = next((r for r in sent['rows'] if '콕집사' in r['name']), {})
            no_row = next((r for r in sent['rows'] if '발놀림장인' in r['name']), {})
            check('보낸 요청 머리글이 상태별 건수 (대기 1 · 수락 1 · 거절 1)',
                  '대기 1' in sent['head'] and '수락 1' in sent['head'] and '거절 1' in sent['head'],
                  json.dumps(sent['head'], ensure_ascii=False))
            check('수락된 요청: 수락됨 배지 + 대화가 열려 있어요 + 채팅하기',
                  '수락됨' in accept_row.get('pill', '') and 'pill--ok' in accept_row.get('pillClass', '')
                  and '대화가 열려 있어요' in accept_row.get('meta', '') and '채팅하기' in accept_row.get('btn', ''),
                  json.dumps(accept_row, ensure_ascii=False))
            check('대기 요청: 대기 중 배지 + 상대의 답을 기다려요 + 요청 취소',
                  '대기 중' in wait_row.get('pill', '') and 'pill--wait' in wait_row.get('pillClass', '')
                  and '상대의 답을 기다려요' in wait_row.get('meta', '') and wait_row.get('cancel') is True,
                  json.dumps(wait_row, ensure_ascii=False))
            check('거절된 요청: 거절됨 배지 + 상대가 거절했어요 · 취소 버튼 없음',
                  '거절됨' in no_row.get('pill', '') and '상대가 거절했어요' in no_row.get('meta', '')
                  and no_row.get('cancel') is False,
                  json.dumps(no_row, ensure_ascii=False))
            check('취소한 요청은 보낸 목록에 없음', '셔틀지기' not in by, json.dumps(list(by.keys()), ensure_ascii=False))
            shot('sent-requests')

            # ---------- 취소 확인 창 → 목록·건수 즉시 갱신 ----------
            pg.evaluate("""() => {
              const b = document.querySelector('[data-region="reqbody"] [data-cancel-match="rq_wait"]');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(700)
            confirm = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              return sh ? sh.innerText.replace(/\\s+/g, ' ').trim() : '';
            }""")
            check('요청 취소를 누르면 확인 창이 뜬다',
                  '보낸 요청을 취소할까요?' in confirm and '콕집사' in confirm,
                  json.dumps(confirm[:160], ensure_ascii=False))
            shot('cancel-confirm')
            pg.evaluate("""() => {
              const y = document.querySelector('#sheet.is-on [data-act="yes"]');
              if (y) y.click();
            }""")
            pg.wait_for_timeout(1300)
            after = pg.evaluate("""() => {
              const body = document.querySelector('[data-region="reqbody"]');
              const head = body ? body.querySelector('.card__head') : null;
              const tabs = document.querySelector('.mtabs');
              return {
                head: head ? head.innerText.replace(/\\s+/g, ' ').trim() : '',
                hasWait: !!body.querySelector('[data-cancel-match="rq_wait"]'),
                names: Array.from(body.querySelectorAll('li.rq .rq__name')).map((n) => n.innerText.trim()),
                tab: tabs ? tabs.innerText.replace(/\\s+/g, ' ').trim() : '',
                toast: (document.getElementById('toast') || {}).innerText || ''
              };
            }""")
            check('취소하면 대기 요청이 목록에서 빠지고 머리글이 수락 1 · 거절 1로 바뀐다',
                  after['hasWait'] is False and '대기' not in after['head']
                  and '수락 1' in after['head'] and '거절 1' in after['head'],
                  json.dumps(after, ensure_ascii=False))
            check('취소 직후 안내(toast)가 뜬다', '보낸 요청을 취소했어요' in after['toast'],
                  json.dumps(after['toast'], ensure_ascii=False))

            # ---------- 2. 상단 1:1 채팅 서랍 ----------
            pg.evaluate("() => { const b = document.getElementById('hdrChat'); if (b) b.click(); }")
            pg.wait_for_timeout(1400)
            drawer = pg.evaluate("""() => {
              const el = document.querySelector('.dm');
              const scroll = document.querySelector('[data-dm-scroll]');
              const link = document.querySelector('[data-goto-match-in]');
              const text = (n) => n ? n.innerText.replace(/\\s+/g, ' ').trim() : '';
              return {
                open: (() => { const dm = document.getElementById('dm'); return !!dm && !dm.hidden; })(),
                link: text(link),
                letters: document.querySelectorAll('.dmletters, .letter--compact').length,
                accept: document.querySelectorAll('[data-accept]').length,
                decline: document.querySelectorAll('[data-decline]').length,
                hasTitle: text(scroll).indexOf('받은 매칭 요청') >= 0,
                overflow: el ? el.scrollWidth - el.clientWidth : -1
              };
            }""")
            check('채팅 서랍이 열린다', drawer['open'] is True, json.dumps(drawer, ensure_ascii=False))
            check('서랍에 받은 매칭 요청 한 줄 바로가기 (1:1 매칭 → 받은 요청에서 보기 (1건))',
                  '받은 요청에서 보기 (1건)' in drawer['link'], json.dumps(drawer['link'], ensure_ascii=False))
            check('서랍에 편지지 카드·바로 수락/거절이 겹쳐 뜨지 않는다',
                  drawer['letters'] == 0 and drawer['accept'] == 0 and drawer['decline'] == 0,
                  json.dumps(drawer, ensure_ascii=False))
            check('서랍 가로 넘침 없음', drawer['overflow'] <= 1, str(drawer['overflow']))
            shot('chat-drawer')

            pg.evaluate("() => { const b = document.querySelector('[data-goto-match-in]'); if (b) b.click(); }")
            pg.wait_for_timeout(1500)
            moved = pg.evaluate("""() => {
              const el = document.querySelector('.dm');
              const tabs = document.querySelector('.mtabs');
              const sel = document.querySelector('.mtabs [aria-selected="true"]');
              const body = document.querySelector('[data-region="reqbody"]');
              return {
                drawerOpen: (() => { const dm = document.getElementById('dm'); return !!dm && !dm.hidden; })(),
                tabText: tabs ? tabs.innerText.replace(/\\s+/g, ' ').trim() : '',
                selected: sel ? sel.innerText.replace(/\\s+/g, ' ').trim() : '',
                bodyTitle: body ? (body.querySelector('h2') || {}).innerText : '',
                inRow: body ? body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 120) : ''
              };
            }""")
            check('바로가기를 누르면 서랍이 닫힌다', moved['drawerOpen'] is False,
                  json.dumps(moved, ensure_ascii=False))
            check('매칭 화면 · 받은 요청 탭으로 이동한다',
                  '받은 요청' in moved['selected'] and moved['bodyTitle'] == '받은 요청'
                  and ('코트나그네' in moved['inRow'] or '편지' in moved['inRow']),
                  json.dumps(moved, ensure_ascii=False))
            shot('match-received')

            # ---------- 가로 넘침 ----------
            over = pg.evaluate("""() => ({
              page: document.documentElement.scrollWidth - window.innerWidth,
              view: (() => { const v = document.querySelector('.view'); return v ? v.scrollWidth - v.clientWidth : 0; })(),
              tab: (() => {
                const t = document.querySelector('.mtabs');
                if (!t) return 0;
                const r = t.getBoundingClientRect();
                /* 위 탭 줄은 양옆으로 16px씩 흘려 그리는 가로 스크롤 띠입니다(앱 공통) */
                return Math.round(r.left) === 0 ? 0 : 1;
              })()
            })""")
            check('페이지 가로 넘침 없음', over['page'] <= 1, json.dumps(over, ensure_ascii=False))

            final = os.environ.get('BM_FINAL_SHOT', '').strip()
            if final:
                pg.screenshot(path=final)
                shots.append(final)

            ctx.close()
            br.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  · ' + str(detail)) if (detail and not ok) else ''))
        if not ok:
            bad += 1
    print()
    print('콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    ok_all = bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
    print('\n%s — 확인 %d/%d · 390×844' % ('✅ 통과' if ok_all else '❌ 실패', len(log) - bad, len(log)))
    return 0 if ok_all else 1


if __name__ == '__main__':
    raise SystemExit(main())
