"""bm-v1.200.0 — 배드민턴 AI › 드라이브·백핸드 전환 · 백핸드 엘보·어깨 보호 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js · app.js · js/push.js · js/racket3d.js REV · styles.css?v · twa-manifest(196)
  B) 모바일 320×568 · 390×844 — 가로 넘침 0 · 겹침(overlap) 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 드라이브 시나리오(복식 · 약점 드라이브 · 메모 '그립 전환' · 완료훈련 드라이브)
     → 드라이브·백핸드 전환 카드, 접힌 줄·펼친 코치 포인트·드릴·근거(16%·70%·0.3초)
  D) 팔꿈치 통증 시나리오(약점 백핸드 · 아픈 부위 팔꿈치)
     → 백핸드 엘보·어깨 보호 카드(제한·대체·리버스 손목컬·전완 스트레칭) + 드라이브 카드 가드(속도 60%)
  E) 급수 분기(초심 단식 · 약점 드라이브) → 엄지 그립 전환·6구×2세트 / 평소 날(단식 · 키워드 없음) → 두 카드 없음
  F) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장 · 하트 시트

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1200.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1200.py live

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
PORT = 9001
TAG = '200' if IS_LIVE else 'local200'
BASE = ('https://csw42060713-byte.github.io/badminton/' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)
PREFIX = 'live-1218-200' if IS_LIVE else 'local-1218-200'
OUT = '/workspace/work/bm-check/downloads'
REPORT = os.path.join(OUT, 'verify-1218-200-%s.json' % ('live' if IS_LIVE else 'local'))
os.makedirs(OUT, exist_ok=True)

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), partial(Quiet, directory=ROOT))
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
  rows.push(D.toRow({ id:'pf_1218', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level: sample.level, discipline: sample.discipline, region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  rows.push(D.toRow({ id:'rec_today_1218', type:'기록', createdAt: stamp(-2, 19, 0), date: ymd(-2),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[],
    weakness: [], games:[], pain: [], note:'' }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level: sample.level, discipline: sample.discipline, theme:{ theme:'th_def' } } }));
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
    'drive': {'discipline': '복식', 'level': 'C조', 'weakness': ['드라이브'], 'pain': [],
              'done': ['드라이브'], 'note': '그립 전환 연습', 'cond': 6, 'intensity': 7},
    'elbow': {'discipline': '단식', 'level': 'C조', 'weakness': ['백핸드'], 'pain': ['팔꿈치'],
              'done': [], 'note': '백핸드 하이클리어가 짧아', 'cond': 5, 'intensity': 6},
    'low': {'discipline': '단식', 'level': '초심', 'weakness': ['드라이브'], 'pain': [],
            'done': [], 'note': '', 'cond': 6, 'intensity': 6},
    'plain': {'discipline': '단식', 'level': 'C조', 'weakness': ['서브'], 'pain': [],
              'done': ['코어'], 'note': '가벼운 스트록 위주', 'cond': 6, 'intensity': 5},
}

DRAFT = r"""
(sample) => {
  const st = BM.app.ctx.store.state;
  const d = st.drafts.log;
  d.cond = sample.cond; d.intensity = sample.intensity; d.minutes = 60;
  d.done = sample.done.slice();
  d.weakness = sample.weakness.slice();
  d.pain = sample.pain.slice();
  d.note = sample.note;
  d.games = [];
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
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        def boot(sample_name):
            sample = SAMPLES[sample_name]
            profile = {'nick': '조환비', 'level': sample['level'], 'discipline': sample['discipline'],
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
              const cardOf = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                const sum = el.querySelector('summary');
                const body = el.querySelector('.fold__body');
                return {
                  attr: sel,
                  level: el.getAttribute(sel.slice(1, -1)) || '',
                  guarded: !!el.querySelector('[data-drive-backhand-guard], [data-backhand-elbow-guard]') ||
                    el.hasAttribute('data-drive-backhand-guard') || el.hasAttribute('data-backhand-elbow-guard'),
                  title: (el.querySelector('.planbox__t') || {}).textContent || '',
                  advice: ((el.querySelector('[data-drive-backhand-advice], [data-backhand-elbow-advice]') || {}).textContent || '')
                    .replace(/\\s+/g, ' ').trim(),
                  sum: sum ? (sum.textContent || '').replace(/\\s+/g, ' ').trim() : '',
                  body: body ? (body.textContent || '').replace(/\\s+/g, ' ').trim() : '',
                  folds: el.querySelectorAll('details').length
                };
              };
              const html = document.getElementById('main').innerHTML;
              const at = html.indexOf('data-fold="ai-detail"');
              const detail = at >= 0 ? html.slice(at, at + 1600) : '';
              const m = detail.match(/<small>([\\s\\S]*?)<\\/small>/);
              const summary = m ? m[1].replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim() : '';
              return {
                drive: cardOf('[data-drive-backhand]'),
                elbow: cardOf('[data-backhand-elbow]'),
                netgrip: cardOf('[data-net-grip]'),
                rotation: cardOf('[data-rotation]'),
                summary: summary,
                insightLabels: Array.from(document.querySelectorAll('.insight__l')).map(x => x.textContent.trim())
              };
            }""")

        # ---------- A · 버전/캐시 키 ----------
        boot('drive')
        ver = pg.evaluate(r"""async () => {
          const q = '?x=200';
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
        check('%d ⓪ sw.js VERSION = bm-v1.200.0' % w, ver.get('sw') == 'bm-v1.200.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.200.0' % w,
              ver.get('app') == 'v1.200.0' and ver.get('push') == 'v1.200.0' and ver.get('rev') == '1.200.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261218-2' % w,
              ver.get('styles') == ['styles.css?v=20261218-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.200.0(196)' % w,
              ver.get('twaName') == '1.200.0' and ver.get('twaCode') == 196,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})

        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.200.0 하나' % w,
                  swc.get('keys') == ['bm-v1.200.0'], swc)

        # ---------- C · 드라이브 시나리오 ----------
        st = cards_state()
        dr = st['drive']
        check('%d 드라이브: 카드가 접힌 채로 서고 백핸드 엘보 카드는 없다' % w,
              bool(dr) and dr['folds'] == 1 and st['elbow'] is None,
              {'drive': bool(dr), 'folds': dr['folds'] if dr else None, 'elbow': st['elbow']})
        check('%d 드라이브: 카드 이름이 "드라이브 · 백핸드 전환"' % w,
              bool(dr) and '드라이브 · 백핸드 전환' in dr['title'], dr['title'] if dr else None)
        check('%d 드라이브: 한 줄 처방에 어깨→팔꿈치→손목 · 8구×3세트(C조)' % w,
              bool(dr) and '어깨 → 팔꿈치 → 손목' in dr['advice'] and '8구 × 3세트' in dr['advice'],
              dr['advice'] if dr else None)
        check('%d 드라이브: 접힌 줄에 분절 순서·회내→회외·드릴 수' % w,
              bool(dr) and '그립 · 분절 순서 · 회내→회외' in dr['sum'] and '드릴 2개' in dr['sum'],
              dr['sum'] if dr else None)
        check('%d 드라이브: 펼친 본문에 회내·회외·0.3초·16%%·70%%·참고 논문' % w,
              bool(dr) and all(x in dr['body'] for x in ('회내', '회외', '0.3', '16%', '70%', '참고 논문')),
              (dr['body'][:300] if dr else None))
        check('%d 드라이브: 카드 이름이 "자세히 보기" 제목에 적힌다' % w,
              '드라이브·백핸드' in st['summary'], st['summary'])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d 드라이브 화면: 가로 넘침 0 · 겹침 0' % w,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
              {'overflow': mo, 'overlap': ov})
        shot('log')
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"], [data-fold="drive-backhand"]')
            .forEach(d => { d.open = true; });
          const el = document.querySelector('[data-drive-backhand]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(600)
        op = pg.evaluate("""() => {
          const el = document.querySelector('[data-drive-backhand]');
          const det = document.querySelector('[data-fold="drive-backhand"]');
          return { open: !!(det && det.open), visible: !!el && el.getBoundingClientRect().height > 0,
            bullets: el ? el.querySelectorAll('.bullets li').length : 0 };
        }""")
        check('%d 드라이브: 펼치면 접기가 열리고 코치 포인트·드릴이 보인다' % w,
              op['open'] and op['visible'] and op['bullets'] >= 5, op)
        mo2 = overflow(pg, '[data-drive-backhand] *')
        ov2 = overlap(pg, '[data-drive-backhand] summary')
        check('%d 드라이브 펼친 카드: 넘침 0 · 겹침 0' % w, mo2['over'] == [] and ov2 == [],
              {'overflow': mo2, 'overlap': ov2})
        shot('drive-open')

        # ---------- D · 팔꿈치 통증 시나리오 ----------
        boot('elbow')
        s2 = cards_state()
        el, dr2 = s2['elbow'], s2['drive']
        check('%d 엘보: 백핸드 엘보 카드가 pain 단계로 접혀 선다' % w,
              bool(el) and el['level'] == 'pain' and el['folds'] == 1, el)
        check('%d 엘보: 카드 이름이 "백핸드 엘보 · 어깨 보호"' % w,
              bool(el) and '백핸드 엘보 · 어깨 보호' in el['title'], el['title'] if el else None)
        check('%d 엘보: 한 줄 처방에 라운드 더 헤드·리버스 손목컬' % w,
              bool(el) and '라운드 더 헤드' in el['advice'] and '리버스 손목컬' in el['advice'],
              el['advice'] if el else None)
        check('%d 엘보: 펼친 본문에 하이클리어·스매시 제한·전완 스트레칭·참고 논문' % w,
              bool(el) and all(x in el['body'] for x in ('백핸드 하이클리어', '스매시', '라운드 더 헤드', '리버스 손목컬', '전완 스트레칭', '참고 논문')),
              (el['body'][:300] if el else None))
        check('%d 엘보: 같은 날 드라이브 카드는 가드(팔꿈치 통증 → 속도 60%%)' % w,
              bool(dr2) and dr2['guarded'] and '60%' in dr2['advice'],
              {'guarded': dr2['guarded'] if dr2 else None, 'advice': dr2['advice'] if dr2 else None})
        check('%d 엘보: 두 카드 이름이 "자세히 보기" 제목에 적힌다' % w,
              '백핸드 엘보' in s2['summary'] and '드라이브·백핸드' in s2['summary'], s2['summary'])
        mo3 = overflow(pg)
        ov3 = overlap(pg)
        check('%d 엘보 화면: 가로 넘침 0 · 겹침 0' % w,
              mo3['over'] == [] and mo3['scrollW'] <= mo3['innerW'] + 1 and ov3 == [],
              {'overflow': mo3, 'overlap': ov3})
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"], [data-fold="backhand-elbow"]')
            .forEach(d => { d.open = true; });
          const el = document.querySelector('[data-backhand-elbow]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(600)
        op2 = pg.evaluate("""() => {
          const el = document.querySelector('[data-backhand-elbow]');
          const det = document.querySelector('[data-fold="backhand-elbow"]');
          return { open: !!(det && det.open), visible: !!el && el.getBoundingClientRect().height > 0,
            bullets: el ? el.querySelectorAll('.bullets li').length : 0 };
        }""")
        check('%d 엘보: 펼치면 접기가 열리고 제한·루틴이 보인다' % w,
              op2['open'] and op2['visible'] and op2['bullets'] >= 6, op2)
        mo4 = overflow(pg, '[data-backhand-elbow] *')
        ov4 = overlap(pg, '[data-backhand-elbow] summary')
        check('%d 엘보 펼친 카드: 넘침 0 · 겹침 0' % w, mo4['over'] == [] and ov4 == [],
              {'overflow': mo4, 'overlap': ov4})
        shot('elbow-open')

        # ---------- E · 급수 분기 · 평소 날 ----------
        boot('low')
        s3 = cards_state()
        dr3 = s3['drive']
        check('%d 초심: 드라이브 카드가 초심·D조 안내(엄지 그립 전환·6구×2세트)' % w,
              bool(dr3) and '초심·D조' in dr3['advice'] and '엄지 그립 전환' in dr3['body'] and '6구 × 2세트' in dr3['body'],
              {'advice': dr3['advice'] if dr3 else None, 'body': (dr3['body'][:160] if dr3 else None)})
        mo5 = overflow(pg)
        ov5 = overlap(pg)
        check('%d 초심 화면: 가로 넘침 0 · 겹침 0' % w,
              mo5['over'] == [] and mo5['scrollW'] <= mo5['innerW'] + 1 and ov5 == [],
              {'overflow': mo5, 'overlap': ov5})
        boot('plain')
        s4 = cards_state()
        check('%d 평소 날: 드라이브·백핸드·엘보 카드가 서지 않는다' % w,
              s4['drive'] is None and s4['elbow'] is None,
              {'drive': s4['drive'], 'elbow': s4['elbow']})
        mo6 = overflow(pg)
        ov6 = overlap(pg)
        check('%d 평소 날 화면: 가로 넘침 0 · 겹침 0' % w,
              mo6['over'] == [] and mo6['scrollW'] <= mo6['innerW'] + 1 and ov6 == [],
              {'overflow': mo6, 'overlap': ov6})

        # ---------- F · 진단 · CSP · 기존 핵심 버튼 ----------
        insight = pg.evaluate("""() => {
          const run = (d, lv, dis) => BM.ai.analyze({ draft: Object.assign({
            cond: 6, intensity: 5, minutes: 40, done: [], pain: [], weakness: [], note: '', games: []
          }, d), records: [], level: lv, discipline: dis, nick: '조환비' });
          const a = run({ pain: ['팔꿈치'], weakness: ['서브'] }, 'C조', '단식');
          const b = run({ weakness: ['드라이브'], note: '그립 전환' }, 'C조', '복식');
          return { a: a.insights.map(i => i.label), b: b.insights.map(i => i.label),
            len: Math.max(a.insights.length, b.insights.length),
            aOn: a.backhandElbow.on, bOn: b.driveBackhand.on };
        }""")
        check('%d 진단: 통증 날 백핸드 엘보 줄, 드라이브 날 드라이브·백핸드 줄(여섯 줄 이하)' % w,
              insight.get('len', 9) <= 6 and insight.get('aOn') and insight.get('bOn')
              and any('백핸드 엘보' in x for x in insight.get('a', []))
              and any('드라이브 · 백핸드' in x for x in insight.get('b', [])), insight)

        csp = pg.evaluate("() => window.__csp || []")
        check('%d CSP 위반 0' % w, len(csp) == 0, csp[:5])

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
