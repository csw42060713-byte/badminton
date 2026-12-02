#!/usr/bin/env python3
"""bm-v1.129.0 — 12-02 12:00 사용성 점검 3건 로컬 실터치 검증 + 캡처 (390×844)

  · ① 체육관 지도: '운동 중'을 켜면 헤더 배지도 '운동 중'(파란 불 is-work) · 내 상태 줄 겹침 없음
     · 운동 가능 시간대는 한 번에 하나(매일 ↔ 평일 19–22시)
  · ② 1:1 매칭: 목록 카드·프로필 모달·구경 시트의 라켓 표기가 같은 말 · 모달 사양 세 줄
     · '궁합 85 · 같은 급수 …' 구분자
  · ③ 1:1 매칭 14일 안내 + '오래전' 배지 · 체육관 목록 내 집(예시 망원동) 가까운 순 정렬 안내
  · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0 · 가로 넘침 0

  실행: python3 test/check-v1129-local.py
        BM_URL=https://csw42060713-byte.github.io/badminton/?nocache=1 python3 test/check-v1129-local.py   # 라이브
"""
import os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'preview-1202-1200-')
PORT = int(os.environ.get('BM_PORT', '8941'))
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
  localStorage.removeItem('bm_home_base_v1');
  localStorage.removeItem('bm_my_avail_v1');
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
  /* 실제로 꾸민 라켓 — 셀레스티얼 크라운 조합 */
  const RACKET = {
    body: 'power77', frame: 'celestia', string: 'starlight', grip: 'royalaurora',
    stencil: 'starcrown', charm: 'comet', effect: 'celestial',
    unlocked: ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'stencil:starcrown', 'charm:comet', 'effect:celestial'],
    found: []
  };
  const rows = [];
  rows.push(BM.domain.toRow({ id: 'pf_me', type: '매칭프로필', createdAt: at(48), nick: '나래',
    userKey: me, payload: prof('나래', 'C조', '복식') }));
  rows.push(BM.domain.toRow({ id: 'pr_me', type: '프로필', createdAt: at(48), nick: '나래',
    level: 'C조', discipline: '복식', bio: '', userKey: me, theme: { theme: 'th_def', avatar: '🦋' } }));

  /* ① 꾸민 라켓 */
  rows.push(BM.domain.toRow({ id: 'pf_custom', type: '매칭프로필', createdAt: at(30), nick: '라켓장인',
    userKey: 'u_p_custom', payload: Object.assign(prof('라켓장인', 'C조', '복식'), { bio: '라켓 자랑합니다.' }) }));
  rows.push(BM.domain.toRow({ id: 'pr_custom', type: '프로필', createdAt: at(30), nick: '라켓장인',
    level: 'C조', discipline: '복식', bio: '라켓 자랑합니다.', userKey: 'u_p_custom',
    theme: { theme: 'th_def', avatar: '🐧', gear: { custom: RACKET } } }));

  /* ② 아무것도 꾸미지 않은 기본 라켓 */
  rows.push(BM.domain.toRow({ id: 'pf_plain', type: '매칭프로필', createdAt: at(20), nick: '기본라켓',
    userKey: 'u_p_plain', payload: Object.assign(prof('기본라켓', 'C조', '복식'), { bio: '기본 라켓으로 칩니다.' }) }));
  rows.push(BM.domain.toRow({ id: 'pr_plain', type: '프로필', createdAt: at(20), nick: '기본라켓',
    level: 'C조', discipline: '복식', bio: '기본 라켓으로 칩니다.', userKey: 'u_p_plain',
    theme: { theme: 'th_def', avatar: '🦊' } }));

  /* ③ 20일 넘게 조용하지만 친구라 목록에 남는 사람 */
  rows.push(BM.domain.toRow({ id: 'pf_quiet', type: '매칭프로필', createdAt: at(24 * 40), nick: '오래된친구',
    userKey: 'u_p_quiet', payload: Object.assign(prof('오래된친구', 'C조', '복식'), { bio: '한동안 쉬었어요.', experience: '5년 이상' }) }));
  rows.push(BM.domain.toRow({ id: 'pr_quiet', type: '프로필', createdAt: at(24 * 40), nick: '오래된친구',
    level: 'C조', discipline: '복식', bio: '한동안 쉬었어요.', userKey: 'u_p_quiet',
    theme: { theme: 'th_def', avatar: '🦉' } }));
  rows.push(BM.domain.toRow({ id: 'fr_quiet', type: '친구수락', createdAt: at(24 * 45),
    userKey: me, target: 'u_p_quiet', nick: '오래된친구' }));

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
                if 'tile.openstreetmap.org' in r.url:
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
                pg.evaluate(SEED_SESSION, {'email': 'haneul@example.com', 'name': '하늘'})
                pg.reload(wait_until='networkidle')
                wait_app()
                seed = pg.evaluate(SEED_ROWS)
                pg.reload(wait_until='networkidle')
            else:
                if pg.locator('.start__guest').count():
                    pg.click('.start__guest')
                    pg.wait_for_timeout(1000)
                pg.evaluate(SEED_SESSION, {'email': 'haneul@example.com', 'name': '하늘'})
                pg.reload(wait_until='networkidle')
                wait_app()
                seed = pg.evaluate(SEED_ROWS)
                pg.reload(wait_until='networkidle')
            wait_app()
            check('앱이 뜨고 시드 9행이 준비됨', seed.get('count') == 9, json.dumps(seed, ensure_ascii=False))

            # ---------- 0. 배포본 버전 ----------
            ver = pg.evaluate("""async () => {
              const link = document.querySelector('link[rel="stylesheet"]');
              let sw = '';
              try { sw = await (await fetch('sw.js', { cache: 'no-store' })).text(); } catch (e) { sw = ''; }
              return { app: (BM.app || {}).version, css: link ? link.getAttribute('href') : '',
                       sw: sw.indexOf("var VERSION = 'bm-v1.129.0'") >= 0 };
            }""")
            check('앱·스타일·서비스워커가 bm-v1.129.0', ver['app'] == 'v1.129.0'
                  and '20261202-5' in ver['css'] and ver['sw'] is True, json.dumps(ver, ensure_ascii=False))

            # ---------- ① 체육관 지도 · 헤더 배지 · 시간대 하나 ----------
            pg.evaluate("() => { const b = document.querySelector('[data-tab=\"matching\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1200)
            pg.evaluate("() => { const b = document.querySelector('[data-act=\"open-gym-map\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1800)

            before = pg.evaluate("""() => {
              const pill = document.getElementById('matchPill');
              const chips = Array.from(document.querySelectorAll('[data-mystat-range]'));
              return {
                pill: pill ? pill.innerText.replace(/\\s+/g, ' ').trim() : '',
                pillClass: pill ? pill.className : '',
                pressed: chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.getAttribute('data-mystat-range')),
                line: (document.querySelector('[data-mystat-line]') || {}).innerText || '',
                sort: (document.querySelector('[data-gymlist-sort]') || {}).innerText || ''
              };
            }""")
            check('지도 기본 상태: 헤더 배지 매칭 ON · 시간대 칩은 매일 19–22시 하나만 눌림',
                  '매칭 ON' in before['pill'] and before['pressed'] == ['day-19-22'],
                  json.dumps(before, ensure_ascii=False))

            # '운동 중' 스위치 켜기
            pg.evaluate("() => { const b = document.querySelector('[data-mystat-work]'); if (b) b.click(); }")
            pg.wait_for_timeout(900)
            on = pg.evaluate("""() => {
              const pill = document.getElementById('matchPill');
              return {
                pill: pill ? pill.innerText.replace(/\\s+/g, ' ').trim() : '',
                pillClass: pill ? pill.className : '',
                color: pill ? getComputedStyle(pill).color : '',
                line: (document.querySelector('[data-mystat-line]') || {}).innerText || ''
              };
            }""")
            check("'운동 중'을 켜면 헤더 배지가 '운동 중'(파란 불 is-work)으로 따라온다",
                  '운동 중' in on['pill'] and 'is-work' in on['pillClass'] and 'is-on' in on['pillClass'],
                  json.dumps(on, ensure_ascii=False))
            check('파란 불 색(rgb(59, 130, 246))로 바뀐다', '59, 130, 246' in on['color'],
                  json.dumps(on['color'], ensure_ascii=False))
            check("내 상태 줄은 '운동 중 · 매일 19–22시' — '지금 운동 가능'이 겹치지 않는다",
                  on['line'].strip().startswith('운동 중') and '지금 운동 가능' not in on['line']
                  and '매일 19–22시' in on['line'], json.dumps(on['line'], ensure_ascii=False))
            shot('gym-map')

            # 같은 시각의 '평일 19–22시'로 바꾸면 매일은 풀린다
            pg.evaluate("() => { const c = document.querySelector('[data-mystat-range=\"weekday-19-22\"]'); if (c) c.click(); }")
            pg.wait_for_timeout(900)
            wk = pg.evaluate("""() => {
              const chips = Array.from(document.querySelectorAll('[data-mystat-range]'));
              return {
                pressed: chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.getAttribute('data-mystat-range')),
                line: (document.querySelector('[data-mystat-line]') || {}).innerText || ''
              };
            }""")
            check('평일 19–22시로 바꾸면 눌린 칩은 하나(평일)뿐 — 매일은 풀린다',
                  wk['pressed'] == ['weekday-19-22'] and '평일 19–22시' in wk['line'],
                  json.dumps(wk, ensure_ascii=False))

            # ---------- ③ 체육관 목록 가까운 순 ----------
            gyms = pg.evaluate("""() => {
              const cards = Array.from(document.querySelectorAll('[data-gym-card]')).map((c) => c.getAttribute('data-gym-card'));
              let want = [];
              try {
                const h = BM.nearby.home(BM.gyms.__scope || '');
                want = BM.gyms.nearby(BM.gyms.all(), h).map((v) => v.id);
              } catch (e) { want = []; }
              return { count: cards.length, first: cards.slice(0, 3), cards: cards, want: want,
                       sort: (document.querySelector('[data-gymlist-sort]') || {}).innerText || '' };
            }""")
            check('목록 위에 정렬 안내 — 예시 내 집(망원동)에서 가까운 순',
                  '예시 내 집(망원동)에서 가까운 순' in gyms['sort'] and '곳' in gyms['sort'],
                  json.dumps(gyms['sort'], ensure_ascii=False))
            check('전국 체육관 120곳이 거리순으로 늘어선다',
                  gyms['count'] >= 100 and (not gyms['want'] or gyms['cards'][:20] == gyms['want'][:20]),
                  json.dumps({'count': gyms['count'], 'first': gyms['first'], 'want0': (gyms['want'] or [])[:3]}, ensure_ascii=False))
            firstdist = pg.evaluate("""() => {
              const card = document.querySelector('[data-gym-card]');
              const chip = card ? card.querySelector('.gymcard__dist') : null;
              return chip ? chip.innerText.replace(/\\s+/g, ' ').trim() : '';
            }""")
            check('첫 카드에 가까운 거리 칩이 붙는다', 'km' in firstdist, json.dumps(firstdist, ensure_ascii=False))

            # 지도 닫고 헤더 배지 유지 확인
            pg.evaluate("() => { const b = document.querySelector('[data-gym-close]'); if (b) b.click(); }")
            pg.wait_for_timeout(1200)
            after_close = pg.evaluate("""() => {
              const pill = document.getElementById('matchPill');
              return { pill: pill ? pill.innerText.replace(/\\s+/g, ' ').trim() : '',
                       pillClass: pill ? pill.className : '' };
            }""")
            check('지도를 닫아도 헤더 배지는 운동 중 그대로', '운동 중' in after_close['pill']
                  and 'is-work' in after_close['pillClass'], json.dumps(after_close, ensure_ascii=False))

            # 다시 지도로 → 시간대 원복(매일) · 운동 중 끄고 지금 운동 가능만 켜서 배지도 되돌아오는지
            pg.evaluate("() => { const b = document.querySelector('[data-act=\"open-gym-map\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1500)
            pg.evaluate("() => { const c = document.querySelector('[data-mystat-range=\"day-19-22\"]'); if (c) c.click(); }")
            pg.wait_for_timeout(700)
            pg.evaluate("() => { const b = document.querySelector('[data-mystat-work]'); if (b) b.click(); }")
            pg.wait_for_timeout(900)
            off = pg.evaluate("""() => {
              const pill = document.getElementById('matchPill');
              const chips = Array.from(document.querySelectorAll('[data-mystat-range]'));
              return { pill: pill ? pill.innerText.replace(/\\s+/g, ' ').trim() : '',
                       pillClass: pill ? pill.className : '',
                       pressed: chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.getAttribute('data-mystat-range')) };
            }""")
            check("'운동 중'을 끄면 헤더는 다시 '매칭 ON', is-work 도 빠진다",
                  '매칭 ON' in off['pill'] and 'is-work' not in off['pillClass']
                  and off['pressed'] == ['day-19-22'], json.dumps(off, ensure_ascii=False))
            pg.evaluate("() => { const b = document.querySelector('[data-gym-close]'); if (b) b.click(); }")
            pg.wait_for_timeout(1000)

            # ---------- ② 1:1 매칭 — 라켓 표기 · 14일 안내 ----------
            pg.evaluate("() => { const b = document.querySelector('[data-match-tab=\"find\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(1400)

            cards = pg.evaluate("""() => {
              const text = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : '';
              const out = {};
              document.querySelectorAll('.pcard').forEach((c) => {
                const mini = c.querySelector('.pcard__rk .rkperson');
                out[c.getAttribute('data-player')] = {
                  name: text(c.querySelector('.pcard__name')),
                  title: mini ? mini.getAttribute('title') : '',
                  pills: Array.from(c.querySelectorAll('.pcard__name .pill')).map((p) => text(p) + '|' + p.className)
                };
              });
              const quiet = document.querySelector('.resultbar__quiet');
              return { cards: out, quiet: text(quiet) };
            }""")
            custom_card = cards['cards'].get('u_p_custom', {})
            plain_card = cards['cards'].get('u_p_plain', {})
            quiet_card = cards['cards'].get('u_p_quiet', {})
            check('카드: 꾸민 라켓은 같은 사양 한 줄 (커스텀 라켓 · 셀레스티얼 오팔 …)',
                  '커스텀 라켓 · 셀레스티얼 오팔' in custom_card.get('title', ''),
                  json.dumps(custom_card, ensure_ascii=False))
            check('카드: 기본 라켓은 "아직 기본 라켓이에요" — 매트 블랙을 사양처럼 적지 않는다',
                  plain_card.get('title') == '아직 기본 라켓이에요', json.dumps(plain_card, ensure_ascii=False))
            check("14일 안내에 '친구·대화 중인 분은 오래전이어도 함께 보여요'가 함께 적힌다",
                  '최근 14일 안에 활동한 분들만' in cards['quiet']
                  and '친구·대화 중인 분은 오래전이어도 함께 보여요' in cards['quiet'],
                  json.dumps(cards['quiet'], ensure_ascii=False))
            check("오래된 친구 카드에만 '오래전' 배지", any('오래전' in p for p in quiet_card.get('pills', []))
                  and not any('오래전' in p for p in plain_card.get('pills', [])),
                  json.dumps({'quiet': quiet_card.get('pills'), 'plain': plain_card.get('pills')}, ensure_ascii=False))
            shot('matching-list')

            # 프로필 모달 — 꾸민 라켓
            pg.evaluate("""() => {
              const c = document.querySelector('.pcard[data-player="u_p_custom"]');
              const b = c ? (c.querySelector('[data-open-profile]') || c) : null;
              if (b) b.click();
            }""")
            pg.wait_for_timeout(1200)
            modal = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const tx = sh ? sh.querySelector('.pp__rackettx') : null;
              const span = tx ? tx.querySelector('span') : null;
              const why = sh ? sh.querySelector('.pp__why') : null;
              const cs = span ? getComputedStyle(span) : null;
              return {
                open: !!sh,
                head: tx ? (tx.querySelector('b') || {}).innerText : '',
                spec: span ? span.innerText.replace(/\\s+/g, ' ').trim() : '',
                clamp: cs ? (cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp')) : '',
                why: why ? why.innerText.replace(/\\s+/g, ' ').trim() : '',
                whyText: why ? why.textContent : '',
                match: sh ? (sh.querySelector('.pp__match') || {}).innerText || '' : ''
              };
            }""")
            check('모달: 제목 "커스텀 라켓" + 카드와 같은 사양', modal['open'] and modal['head'] == '커스텀 라켓'
                  and '셀레스티얼 오팔 · 스타라이트 프리즘' in modal['spec'],
                  json.dumps(modal, ensure_ascii=False))
            check('모달: 사양은 한 줄 말줄임이 아니라 세 줄까지', modal['clamp'] == '3',
                  json.dumps(modal['clamp'], ensure_ascii=False))
            check("궁합 줄: '85 · 같은 급수 …' 처럼 점수와 이유 사이에 구분자",
                  '·' in modal['why'] and not modal['why'].startswith('같은')
                  and '궁합' in modal['match'], json.dumps(modal['why'], ensure_ascii=False))
            shot('player-profile')

            pg.evaluate("""() => {
              const y = document.querySelector('#sheet.is-on [data-sheet-close], #sheet.is-on .sheet__close, #sheet.is-on [data-close]');
              if (y) y.click();
            }""")
            pg.wait_for_timeout(800)

            # 프로필 모달 — 기본 라켓
            pg.evaluate("""() => {
              const c = document.querySelector('.pcard[data-player="u_p_plain"]');
              const b = c ? (c.querySelector('[data-open-profile]') || c) : null;
              if (b) b.click();
            }""")
            pg.wait_for_timeout(1200)
            plain_modal = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const tx = sh ? sh.querySelector('.pp__rackettx') : null;
              const span = tx ? tx.querySelector('span') : null;
              return { open: !!sh, head: tx ? (tx.querySelector('b') || {}).innerText : '',
                       spec: span ? span.innerText.replace(/\\s+/g, ' ').trim() : '',
                       body: sh ? sh.innerText.replace(/\\s+/g, ' ').trim() : '' };
            }""")
            check('모달(기본 라켓): 제목 "라켓" + "아직 기본 라켓이에요" — 매트 블랙 없음',
                  plain_modal['open'] and plain_modal['head'] == '라켓'
                  and plain_modal['spec'] == '아직 기본 라켓이에요' and '매트 블랙' not in plain_modal['body'],
                  json.dumps({k: plain_modal[k] for k in ('head', 'spec')}, ensure_ascii=False))

            # ---------- 가로 넘침 ----------
            over = pg.evaluate("""() => ({
              sheet: (() => { const s = document.querySelector('#sheet.is-on .sheet__body'); return s ? s.scrollWidth - s.clientWidth : 0; })(),
              page: document.documentElement.scrollWidth - window.innerWidth
            })""")
            check('모달·페이지 가로 넘침 없음', over['sheet'] <= 1 and over['page'] <= 1,
                  json.dumps(over, ensure_ascii=False))

            check('콘솔 오류 0건', len(st['console']) == 0, json.dumps(st['console'][:3], ensure_ascii=False))
            check('페이지 오류 0건', len(st['pageerror']) == 0, json.dumps(st['pageerror'][:3], ensure_ascii=False))
            check('4xx/5xx 응답 0건', len(st['http']) == 0, json.dumps(st['http'][:3], ensure_ascii=False))

            final = os.environ.get('BM_FINAL_SHOT', '').strip()
            if final:
                pg.screenshot(path=final)
                shots.append(final)

            ctx.close()
            br.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    passed = sum(1 for _, ok, _ in log if ok)
    print(json.dumps({'passed': passed, 'total': len(log), 'shots': shots,
                      'console': st['console'], 'pageerror': st['pageerror'], 'http': st['http']},
                     ensure_ascii=False))
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + ('' if ok else '  → ' + str(detail)[:300]))
    print('\n%d/%d 통과' % (passed, len(log)))
    raise SystemExit(0 if passed == len(log) else 1)


if __name__ == '__main__':
    main()
