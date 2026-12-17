"""bm-v1.197.0 — 배드민턴 AI › 복귀 위치·로테이션(단식 중앙 복귀 / 복식 전후↔좌우) · 네트 헤어핀·그립 전환
                                                        (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js · app.js · js/push.js · js/racket3d.js REV · styles.css?v · twa-manifest
  B) 모바일 320×568 · 390×844 — 가로 넘침 0 · 겹침(overlap) 0
  C) 복식 시나리오(약점 헤어핀+풋워크 · 메모 '복귀가 늦어요' · 오늘 2경기)
     → 복귀·로테이션 카드(복식 전후·좌우) + 네트 그립 카드, 접힌 줄·펼친 드릴·근거
  D) 단식 프로필 시나리오 → 같은 날에도 '단식 중앙 복귀' 드릴·문장으로 갈린다
  E) 오늘 하체 통증(무릎) → 복귀·로테이션 카드는 서지 않고 '하체 드릴 쉼' 카드에 이름이 오른다
  F) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장 · 하트 시트(출석 줄)

  실행:
    LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu:/workspace/work/pwlibs2/lib/x86_64-linux-gnu \
      python3 test/verify-v1197.py local
    ... python3 test/verify-v1197.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import http.server
import json
import os
import socketserver
import sys
import threading
from functools import partial

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 8997
TAG = '197' if IS_LIVE else 'local197'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1217-197' if IS_LIVE else 'local-1217-197'
OUT = '/workspace/work/bm-check/downloads'
REPORT = os.path.join(OUT, 'verify-1217-197-%s.json' % ('live' if IS_LIVE else 'local'))
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    handler = partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
(profile) => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00', profile: profile }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

# seed(sample) — 오늘 일지·프로필을 넣고, 시나리오에 맞는 프로필 급수·종목을 함께 적습니다.
SEED = r"""
(sample) => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_1217', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline: sample.discipline, region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  rows.push(D.toRow({ id:'rec_today_1217', type:'기록', createdAt: stamp(-2, 19, 0), date: ymd(-2),
    userKey: meKey, nick:'조환비', cond:6, intensity:7, minutes:70, done:['풋워크','드라이브'],
    weakness: sample.weakness, games:[], pain: sample.pain, note:'' }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  /* 오늘 일지 초안 — 저장 전 상태 그대로 AI 카드가 서는지 봅니다 */
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline: sample.discipline, theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg, sel='main *'):
    return pg.evaluate("""(sel) => {
      const de = document.documentElement;
      const scrolls = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (/(auto|scroll)/.test(s.overflowX)) return true;
          p = p.parentElement;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll(sel))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !scrolls(el); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, clientW: de.clientWidth, innerW: window.innerWidth, over: over };
    }""", sel)


def overlap(pg, sel='button, a, input, summary'):
    """눌러야 하는 것끼리 실제로 겹쳐 있는지 (4px 넘게) — 겹침 0 이면 빈 목록"""
    return pg.evaluate("""(sel) => {
      const fixed = (el) => {
        let p = el;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' || s.position === 'sticky') return true;
          p = p.parentElement;
        }
        return false;
      };
      const hiddenFold = (el) => {
        const d = el.closest('details');
        if (d && !d.open && !el.closest('summary')) return true;
        let p = el;
        while (p && p !== document.body) {
          if (getComputedStyle(p).contentVisibility === 'hidden') return true;
          p = p.parentElement;
        }
        return !!el.closest('[hidden]');
      };
      const vis = (el) => {
        if (el.closest('#tabbar') || fixed(el) || hiddenFold(el)) return null;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return null;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return null;
        if (r.bottom < 0 || r.top > window.innerHeight * 3) return null;
        return r;
      };
      const els = Array.from(document.querySelectorAll(sel)).map(el => ({ el, r: vis(el) })).filter(x => x.r);
      const hits = [];
      for (let i = 0; i < els.length; i++) {
        for (let j = i + 1; j < els.length; j++) {
          const a = els[i].r, b = els[j].r;
          if (els[i].el.contains(els[j].el) || els[j].el.contains(els[i].el)) continue;
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 4 && h > 4) {
            const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-charge') ||
              el.getAttribute('data-tab') || el.textContent || '').trim().slice(0, 18);
            hits.push(t(els[i].el) + ' × ' + t(els[j].el));
          }
        }
      }
      return hits.slice(0, 6);
    }""", sel)


SAMPLES = {
    'doubles': {'discipline': '복식', 'weakness': ['헤어핀', '풋워크'], 'pain': [], 'note': '복귀가 늦어요'},
    'singles': {'discipline': '단식', 'weakness': ['헤어핀', '풋워크'], 'pain': [], 'note': '복귀가 늦어요'},
    'legpain': {'discipline': '복식', 'weakness': ['헤어핀', '풋워크'], 'pain': ['무릎'], 'note': ''},
}

DRAFT = r"""
(sample) => {
  const st = BM.app.ctx.store.state;
  const d = st.drafts.log;
  d.cond = 6; d.intensity = 7; d.minutes = 60;
  d.done = ['풋워크', '드라이브'];
  d.weakness = sample.weakness.slice();
  d.pain = sample.pain.slice();
  d.note = sample.note;
  d.games = [{ a: 21, b: 15 }, { a: 19, b: 21 }];
  BM.app.ctx.store.actions.analyze();
  BM.app.ctx.refresh();
  return true;
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        def boot(sample_name):
            sample = SAMPLES[sample_name]
            profile = {'nick': '조환비', 'level': 'C조', 'discipline': sample['discipline'],
                       'region': '경기', 'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00'}
            pg.goto(BASE + '?nocache=' + TAG, wait_until='load')
            pg.evaluate(AUTH, profile)
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(400)
            n = pg.evaluate(SEED, sample)
            pg.evaluate("() => { location.hash = '#/log'; }")
            pg.reload(wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
            pg.wait_for_timeout(1200)
            pg.evaluate(DRAFT, sample)
            pg.wait_for_timeout(900)
            return n

        def shot(name):
            pg.screenshot(path=OUT + '/' + PREFIX + '-' + name + ('' if w == 390 else '-320') + '.png')
            print('  shot ' + PREFIX + '-' + name + ('' if w == 390 else '-320') + '.png', flush=True)

        def cards_state():
            return pg.evaluate("""() => {
              const html = document.getElementById('main').innerHTML;
              const cardOf = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                const sum = el.querySelector('summary');
                const body = el.querySelector('.fold__body');
                return {
                  attr: sel,
                  title: (el.querySelector('.planbox__t') || {}).textContent || '',
                  advice: ((el.querySelector('[data-rotation-advice], [data-net-grip-advice]') || {}).textContent || '')
                    .replace(/\\\\s+/g, ' ').trim(),
                  sum: sum ? (sum.textContent || '').replace(/\\\\s+/g, ' ').trim() : '',
                  body: body ? (body.textContent || '').replace(/\\\\s+/g, ' ').trim() : '',
                  folds: el.querySelectorAll('details').length
                };
              };
              const at = html.indexOf('data-fold="ai-detail"');
              const detail = at >= 0 ? html.slice(at, at + 900) : '';
              const m = detail.match(/<small>([\\s\\S]*?)<\\/small>/);
              const summary = m ? m[1].replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim() : '';
              return {
                rotation: cardOf('[data-rotation]'),
                netgrip: cardOf('[data-net-grip]'),
                pauseText: ((document.querySelector('[data-pause="leg"]') || {}).textContent || '')
                  .replace(/\\\\s+/g, ' ').trim(),
                summary: summary,
                insightLabels: Array.from(document.querySelectorAll('.insight__l')).map(x => x.textContent.trim()),
                t: document.querySelector('[data-rotation]') ? 1 : 0
              };
            }""")

        # ---------- A · 버전/캐시 키 ----------
        boot('doubles')
        ver = pg.evaluate(r"""async () => {
          const q = '?x=197';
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
        check('%d ⓪ sw.js VERSION = bm-v1.197.0' % w, ver.get('sw') == 'bm-v1.197.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.197.0' % w,
              ver.get('app') == 'v1.197.0' and ver.get('push') == 'v1.197.0' and ver.get('rev') == '1.197.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261217-1' % w,
              ver.get('styles') == ['styles.css?v=20261217-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.197.0(193)' % w,
              ver.get('twaName') == '1.197.0' and ver.get('twaCode') == 193,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})

        if IS_LIVE:
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.197.0 하나' % w,
                  swc.get('keys') == ['bm-v1.197.0'], swc)

        # ---------- C · 복식 시나리오 ----------
        st = cards_state()
        rot, net = st['rotation'], st['netgrip']
        check('%d 복식: 복귀·로테이션 카드가 접힌 채로 선다' % w, bool(rot) and rot['folds'] == 1, rot)
        check('%d 복식: 카드 이름이 "복귀 위치 · 로테이션 · 복식 전후·좌우 전환"' % w,
              bool(rot) and '복귀 위치 · 로테이션' in rot['title'] and '복식 전후·좌우 전환' in rot['title'],
              rot['title'] if rot else None)
        check('%d 복식: 한 줄 처방이 "들어올리면 좌우 · 내려 치면 전후"' % w,
              bool(rot) and '들어올리면 좌우' in rot['advice'], rot['advice'] if rot else None)
        check('%d 복식: 접힌 줄에 전환 순서와 드릴 수' % w,
              bool(rot) and '들어올리면 좌우 · 내려 치면 전후' in rot['sum'] and '드릴 3개' in rot['sum'],
              rot['sum'] if rot else None)
        check('%d 복식: 펼친 본문에 좌우·전후·직선·구역 이름' % w,
              bool(rot) and all(x in rot['body'] for x in ('좌우', '전후', '직선', '네트 구역', '수비 구역')),
              (rot['body'][:240] if rot else None))
        check('%d 네트 그립: 카드·한 줄 처방(그립 40%%)' % w,
              bool(net) and '네트 헤어핀' in net['title'] and '40%' in net['advice'],
              {'title': net['title'] if net else None, 'advice': net['advice'] if net else None})
        check('%d 네트 그립: 펼친 본문에 0.06초·1.5m·엄지 그립' % w,
              bool(net) and all(x in net['body'] for x in ('0.06', '1.5m', '엄지')),
              (net['body'][:240] if net else None))
        check('%d 두 카드 이름이 "자세히 보기" 제목에 함께 적힌다' % w,
              '복귀·로테이션' in st['summary'] and '네트 그립' in st['summary'], st['summary'])
        insight = pg.evaluate("""() => {
          const run = (d) => BM.ai.analyze({ draft: Object.assign({
            cond: 6, intensity: 5, minutes: 40, done: [], pain: [], weakness: [], note: '', games: []
          }, d), records: [], level: 'C조', discipline: '복식', nick: '조환비' });
          const a = run({ weakness: ['헤어핀'] });
          const b = run({ note: '로테이션이 안 맞아' });
          return { a: a.insights.map(i => i.label), b: b.insights.map(i => i.label),
            len: Math.max(a.insights.length, b.insights.length) };
        }""")
        check('%d 진단: 헤어핀 날엔 네트 그립 줄, 메모 날엔 복귀·로테이션 줄(여섯 줄 이하)' % w,
              insight.get('len', 9) <= 6
              and any('네트 헤어핀' in x for x in insight.get('a', []))
              and any('복귀 위치' in x for x in insight.get('b', [])), insight)
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d 일지 화면: 가로 넘침 0 · 겹침 0' % w,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
              {'overflow': mo, 'overlap': ov})
        shot('log')
        # 카드 줄로 스크롤해 '자세히 보기' 안 두 카드의 한 줄 처방을 한 장 더 남깁니다
        pg.evaluate("""() => {
          const sum = document.querySelector('[data-fold="ai-detail"] > summary');
          if (sum) sum.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -78);
        }""")
        pg.wait_for_timeout(500)
        shot('ai-cards')

        # 카드 두 장이 접힌 채로 보이는 모습 (한 줄 처방 + 접힌 줄)
        pg.evaluate("""() => {
          const outer = document.querySelector('[data-fold="ai-detail"]');
          if (outer) outer.open = true;
          const el = document.querySelector('[data-rotation]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(600)
        closed = pg.evaluate("""() => {
          const rot = document.querySelector('[data-rotation]');
          const net = document.querySelector('[data-net-grip]');
          const r = rot ? rot.getBoundingClientRect() : null;
          const n = net ? net.getBoundingClientRect() : null;
          return { rotInside: !!r && r.top >= -4 && r.top < window.innerHeight,
            netInside: !!n && n.top >= -4 && n.top < window.innerHeight,
            rotFoldsOpen: rot ? rot.querySelectorAll('details[open]').length : -1,
            netFoldsOpen: net ? net.querySelectorAll('details[open]').length : -1 };
        }""")
        check('%d 두 카드가 접힌 채 한 화면에 들어온다' % w,
              closed['rotInside'] and closed['rotFoldsOpen'] == 0 and closed['netFoldsOpen'] == 0, closed)
        shot('cards-closed')

        # 펼친 모습 — 두 접기를 모두 열고 카드 위치로 스크롤
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="rotation"], [data-fold="net-grip"], [data-fold="ai-detail"]')
            .forEach(d => { d.open = true; });
          const el = document.querySelector('[data-rotation]');
          if (el) el.scrollIntoView({ block: 'start' });
        }""")
        pg.wait_for_timeout(500)
        opened = pg.evaluate("""() => {
          const rot = document.querySelector('[data-rotation]');
          const net = document.querySelector('[data-net-grip]');
          const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0; };
          return { rotOpen: !!document.querySelector('[data-fold="rotation"][open]'),
            netOpen: !!document.querySelector('[data-fold="net-grip"][open]'),
            rotVisible: vis(rot), netVisible: vis(net),
            bullets: (rot ? rot.querySelectorAll('.bullets li').length : 0) };
        }""")
        check('%d 펼침: 두 접기가 열리고 드릴·포인트가 보인다' % w,
              opened['rotOpen'] and opened['netOpen'] and opened['rotVisible']
              and opened['netVisible'] and opened['bullets'] >= 3, opened)
        mo2 = overflow(pg, '[data-rotation] *, [data-net-grip] *')
        ov2 = overlap(pg, '[data-rotation] summary, [data-net-grip] summary')
        check('%d 펼친 카드: 넘침 0 · 겹침 0' % w, mo2['over'] == [] and ov2 == [], {'overflow': mo2, 'overlap': ov2})
        shot('rotation-open')

        # ---------- D · 단식 프로필 ----------
        boot('singles')
        s2 = cards_state()
        rot2 = s2['rotation']
        check('%d 단식: 같은 날에도 "단식 중앙 복귀" 카드로 갈린다' % w,
              bool(rot2) and '단식 중앙 복귀' in rot2['title'], rot2['title'] if rot2 else None)
        check('%d 단식: 한 줄 처방이 "타구 뒤 중앙 복귀"' % w,
              bool(rot2) and '타구 뒤 중앙 복귀' in rot2['advice'], rot2['advice'] if rot2 else None)
        check('%d 단식: 펼친 본문에 센터 복귀 드릴과 1m 근거' % w,
              bool(rot2) and '센터 복귀' in rot2['body'] and '1m' in rot2['body'], (rot2['body'][:240] if rot2 else None))
        mo3 = overflow(pg)
        ov3 = overlap(pg)
        check('%d 단식 화면: 넘침 0 · 겹침 0' % w,
              mo3['over'] == [] and mo3['scrollW'] <= mo3['innerW'] + 1 and ov3 == [],
              {'overflow': mo3, 'overlap': ov3})
        pg.evaluate("""() => {
          const outer = document.querySelector('[data-fold="ai-detail"]');
          if (outer) outer.open = true;
          const inner = document.querySelector('[data-fold="rotation"]');
          if (inner) inner.open = true;
          const el = document.querySelector('[data-rotation]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(600)
        shot('singles')

        # ---------- E · 오늘 하체 통증 ----------
        boot('legpain')
        s3 = cards_state()
        check('%d 무릎 통증: 복귀·로테이션 카드는 서지 않는다' % w, s3['rotation'] is None, s3['rotation'])
        check('%d 무릎 통증: "하체 드릴을 쉬어요" 카드에 복귀·로테이션이 오른다' % w,
              '하체 드릴을 쉬어요' in s3['pauseText'] and '복귀 위치 · 로테이션' in s3['pauseText'],
              s3['pauseText'][:240])
        check('%d 무릎 통증: 네트 그립 카드는 그대로 선다(상체 기술)' % w, s3['netgrip'] is not None,
              s3['netgrip']['title'] if s3['netgrip'] else None)
        mo4 = overflow(pg)
        ov4 = overlap(pg)
        check('%d 무릎 통증 화면: 넘침 0 · 겹침 0' % w,
              mo4['over'] == [] and mo4['scrollW'] <= mo4['innerW'] + 1 and ov4 == [],
              {'overflow': mo4, 'overlap': ov4})
        pg.evaluate("""() => {
          const outer = document.querySelector('[data-fold="ai-detail"]');
          if (outer) outer.open = true;
          const el = document.querySelector('[data-pause="leg"]');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(500)
        shot('legpain')

        # ---------- F · 기존 핵심 버튼 ----------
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
        saved = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const before = st.data.records.length;
          st.drafts.log.minutes = 45;
          st.drafts.log.intensity = 6;
          st.drafts.log.cond = 6;
          BM.app.ctx.refresh();
          return before;
        }""")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\\\"save-log\\\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(1500)
        after = pg.evaluate("() => ({ n: BM.app.ctx.store.state.data.records.length })")
        check('%d 핵심 버튼: 일지 저장 (%d → %d)' % (w, saved, after['n']), after['n'] > saved, after)

        pg.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' })")
        pg.wait_for_timeout(700)
        sheet = pg.evaluate("""() => {
          const wrap = document.querySelector('#sheet');
          if (!wrap) return { open: false };
          return { open: true, checkin: !!wrap.querySelector('[data-charge="checkin"]'),
            panel: !!wrap.querySelector('.sheet__panel') };
        }""")
        check('%d 핵심 버튼: 하트 시트가 열리고 출석 줄이 있다' % w,
              sheet.get('open') and sheet.get('checkin'), sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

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
with open(REPORT, 'w') as f:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
