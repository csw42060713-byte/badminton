# -*- coding: utf-8 -*-
"""bm-v1.205.0 — 배드민턴 AI 드롭·클리어 위장 · 무릎 슬개건 착지 부하 관리 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.205.0 · app.js/js/push.js v1.205.0 · js/racket3d.js REV 1.205.0
     · styles.css?v=20261220-2 · twa-manifest 1.205.0(201)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 드롭 약점(복식 · C조) — '드롭 · 클리어 위장' 카드가 접혀 서고, 펼치면 패스트드롭·어택클리어·
     전위 압박·85.6° vs 87.7°·C~B조·복식 드릴 2개. 제목 동작·드릴 수 = 실제 카드 수
  D) 무릎 키워드(메모 '무릎 슬개건이 뻐근해요' · 컨디션 8) — '무릎 슬개건 · 착지 부하 관리' 카드가
     접혀 서고, 펼치면 등척성 월싯 45초 × 5세트·25도 디클라인·슬개건 스트랩·32 vs 21 MPa·상세 4단계
  E) 급성 무릎(오늘 통증 '무릎' + 메모 '무릎이 붓고 잠겨요') — guarded 카드: 점프 스매시·깊은 런지
     즉시 중단·냉찜질·거상·정형외과 진료
  F) SAMPLES — 드롭 급수/종목 분기(복식 C조 8분 10개×3세트 / 단식 초심 10분 10개×2세트 / 손목 통증 가드),
     무릎 prevent 4단계 / keyword 비시즌 4단계·시즌 중 3단계 / acute 4단계, DOI 7편
  G) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  H) 캡처(390) — dropclear-open · knee-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1205.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1205.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 9015
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1220-205' if IS_LIVE else 'local-1220-205'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=205' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=205' % PORT)
REPORT = os.path.join(OUT, 'verify-1220-205-%s.json' % MODE)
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
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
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
() => {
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
  rows.push(D.toRow({ id:'pf_p1220', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1220_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['드라이브'] });
  add(-10, { weakness:['드라이브'] });
  add(-17, { weakness:['풋워크'] });
  add(-24, {});
  add(-31, {});
  add(-38, {});
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'복식', theme:{ theme: 'th_def' } } }));
  return rows.length;
}
"""

SAMPLES = r"""
() => {
  const AI = BM.ai;
  const mk = (o) => Object.assign({ weakness: [], note: '', done: [], cond: 7, intensity: 5,
    pain: [], todayPains: [] }, o || {});
  const out = {};
  const d1 = AI.dropClearDisguiseGuide(mk({ weakness: ['드롭'] }), { level: 'C조', discipline: '복식' });
  out.dropDoublesMid = { on: d1.on, mode: d1.mode, tier: d1.tier, minutes: d1.minutes,
    sets: d1.drills[0].sets, guarded: d1.guarded, label: d1.label };
  const d2 = AI.dropClearDisguiseGuide(mk({ weakness: ['드롭'] }), { level: '초심', discipline: '단식' });
  out.dropSinglesLow = { on: d2.on, mode: d2.mode, tier: d2.tier, minutes: d2.minutes,
    sets: d2.drills[0].sets, label: d2.label };
  const d3 = AI.dropClearDisguiseGuide(mk({ weakness: ['드롭'], cond: 4, pain: ['손목'] }),
    { level: '선수부', discipline: '복식' });
  out.dropGuard = { guarded: d3.guarded, drills: d3.drills.length, sets: d3.drills[0].sets,
    name: d3.drills[0].name, guardLine: d3.guardLine };
  const k1 = AI.kneePatellarGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조' });
  out.kneePrevent = { on: k1.on, level: k1.level, steps: k1.steps.length, guarded: k1.guarded,
    label: k1.label };
  const k2 = AI.kneePatellarGuide(mk({ note: '무릎 슬개건이 뻐근해요' }), { level: 'C조' });
  out.kneeKeyword = { on: k2.on, level: k2.level, steps: k2.steps.length, inSeason: k2.inSeason,
    first: k2.steps[0].name };
  const k3 = AI.kneePatellarGuide(mk({ note: '무릎 슬개건이 뻐근해요', cond: 6, intensity: 7 }), { level: 'C조' });
  out.kneeSeason = { level: k3.level, steps: k3.steps.length, inSeason: k3.inSeason,
    names: k3.steps.map(s => s.name) };
  const k4 = AI.kneePatellarGuide(mk({ pain: ['무릎'], todayPains: ['무릎'], note: '무릎이 붓고 잠겨요' }), { level: 'C조' });
  out.kneeAcute = { on: k4.on, level: k4.level, guarded: k4.guarded, steps: k4.steps.length,
    brief: k4.brief, advice: k4.advice };
  out.sources = { drop: AI.DROP_CLEAR_DISGUISE.source, knee: AI.KNEE_PATELLAR.source };
  return out;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:800]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const over = Array.from(document.querySelectorAll('main *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


def overlap(pg, sel='button, a, input, summary'):
    return pg.evaluate("""(sel) => {
      const hiddenFold = (el) => {
        let p = el;
        while (p && p !== document.body) {
          if (p.tagName === 'DETAILS' && !p.open) {
            const s = p.querySelector(':scope > summary');
            if (!s || !s.contains(el)) return true;
          }
          p = p.parentElement;
        }
        p = el;
        while (p && p !== document.body) {
          if (getComputedStyle(p).contentVisibility === 'hidden') return true;
          p = p.parentElement;
        }
        return !!el.closest('[hidden]');
      };
      const vis = (el) => {
        if (el.closest('#tabbar') || hiddenFold(el)) return null;
        let p = el;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' || s.position === 'sticky') return null;
          p = p.parentElement;
        }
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
            const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-chip') ||
              el.getAttribute('data-tab') || el.textContent || '').trim().slice(0, 18);
            hits.push(t(els[i].el) + ' × ' + t(els[j].el));
          }
        }
      }
      return hits.slice(0, 6);
    }""", sel)


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식',
               'region': '경기', 'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00'}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(400)
    n = pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(1200)
    return n


def card_state(pg):
    return pg.evaluate(r"""() => {
      const st = BM.app.ctx.store.state;
      const an = st.analysis || {};
      const ai = document.querySelector('[data-region="analysis"]');
      const html = ai ? ai.innerHTML : '';
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const dc = document.querySelector('[data-drop-clear]');
      const kp = document.querySelector('[data-knee-patellar]');
      const dcFold = document.querySelector('[data-fold="drop-clear"]');
      const kpFold = document.querySelector('[data-fold="knee-patellar"]');
      const summary = (() => { const el = document.querySelector('[data-fold="ai-detail"] summary'); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (el) => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        dropClear: an.dropClearDisguise ? { on: an.dropClearDisguise.on, level: an.dropClearDisguise.level,
          mode: an.dropClearDisguise.mode, tier: an.dropClearDisguise.tier, guarded: an.dropClearDisguise.guarded,
          minutes: an.dropClearDisguise.minutes, drills: an.dropClearDisguise.drills ? an.dropClearDisguise.drills.length : 0 } : null,
        knee: an.kneePatellar ? { on: an.kneePatellar.on, level: an.kneePatellar.level,
          guarded: an.kneePatellar.guarded, steps: an.kneePatellar.steps ? an.kneePatellar.steps.length : 0,
          inSeason: !!an.kneePatellar.inSeason } : null,
        order: order,
        dcAttr: dc ? dc.getAttribute('data-drop-clear') : null,
        dcMode: dc ? dc.getAttribute('data-drop-clear-mode') : null,
        dcGuard: dc ? dc.getAttribute('data-drop-clear-guard') : null,
        dcFold: dcFold ? { open: dcFold.open, summary: txt(dcFold.querySelector(':scope > summary')),
          text: txt(dcFold) } : null,
        kpAttr: kp ? kp.getAttribute('data-knee-patellar') : null,
        kpGuard: kp ? kp.getAttribute('data-knee-patellar-guard') : null,
        kpFold: kpFold ? { open: kpFold.open, summary: txt(kpFold.querySelector(':scope > summary')),
          text: txt(kpFold) } : null,
        dcCardText: txt(dc), kpCardText: txt(kp),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar]').length
      };
    }""")


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (W, H, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=205';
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
        check('%d ⓪ sw.js VERSION = bm-v1.205.0' % W, ver.get('sw') == 'bm-v1.205.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.205.0' % W,
              ver.get('app') == 'v1.205.0' and ver.get('push') == 'v1.205.0' and ver.get('rev') == '1.205.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261220-2' % W,
              ver.get('styles') == ['styles.css?v=20261220-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.205.0(201)' % W,
              ver.get('twaName') == '1.205.0' and ver.get('twaCode') == 201,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.205.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.205.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        d1 = sm['dropDoublesMid']
        check('%d 드롭 복식 C조: doubles · mid · 8분 · 10개 × 3세트' % W,
              d1['on'] and d1['mode'] == 'doubles' and d1['tier'] == 'mid' and d1['minutes'] == 8
              and d1['sets'] == '10개 × 3세트' and d1['guarded'] is False, d1)
        d2 = sm['dropSinglesLow']
        check('%d 드롭 단식 초심: singles · low · 10분 · 10개 × 2세트' % W,
              d2['on'] and d2['mode'] == 'singles' and d2['tier'] == 'low' and d2['minutes'] == 10
              and d2['sets'] == '10개 × 2세트', d2)
        d3 = sm['dropGuard']
        check('%d 드롭 선수부 + 손목 통증: guarded · 드릴 1개 · 10개 × 2세트 · 60%%' % W,
              d3['guarded'] is True and d3['drills'] == 1 and d3['sets'] == '10개 × 2세트'
              and '60%' in d3['name'] and '손목' in d3['guardLine'], d3)
        k1 = sm['kneePrevent']
        check('%d 무릎 일반 상태: prevent · 4단계 · 주 2~3회 · 8분' % W,
              k1['on'] and k1['level'] == 'prevent' and k1['steps'] == 4 and k1['guarded'] is False
              and '주 2~3회' in k1['label'] and '8분' in k1['label'], k1)
        k2 = sm['kneeKeyword']
        check('%d 무릎 키워드(비시즌): keyword · 4단계 · 등척성 월싯 45초 × 5세트' % W,
              k2['on'] and k2['level'] == 'keyword' and k2['steps'] == 4 and k2['inSeason'] is False
              and '등척성 월싯 45초 × 5세트' in k2['first'], k2)
        k3 = sm['kneeSeason']
        check('%d 무릎 키워드(시즌 중): 3단계 · 디클라인 스쿼트 제외' % W,
              k3['level'] == 'keyword' and k3['steps'] == 3 and k3['inSeason'] is True
              and not any('디클라인' in nm for nm in k3['names']), k3)
        k4 = sm['kneeAcute']
        check('%d 무릎 급성: acute · guarded · 4단계 · 점프 스매시·깊은 런지 중단·정형외과' % W,
              k4['on'] and k4['level'] == 'acute' and k4['guarded'] is True and k4['steps'] == 4
              and '무릎 급성' in k4['brief'] and '정형외과' in k4['advice'], k4)
        src = sm['sources']
        check('%d 출처 DOI: 드롭·클리어 3편 · 무릎 4편' % W,
              all(d in src['drop'] for d in ('10.1177/0301006619837874', '10.5103/kjsb.2003.13.3.217',
                                              '10.5103/kjsb.2005.15.1.221'))
              and all(d in src['knee'] for d in ('10.1111/sms.12023', '10.1002/pri.1721',
                                                  '10.1016/j.ptsp.2022.03.002', '10.1007/s00402-023-04998-5')),
              {'drop': src['drop'][:120], 'knee': src['knee'][:120]})

        # ---------- C · 드롭 약점 (UI 칩 → 카드) ----------
        print('  === %d C · 드롭 약점 · 복식 C조 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="드롭"]')
        pg.wait_for_timeout(500)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 드롭 카드 켜짐: weak · doubles · mid · 비가드 · 드릴 2' % W,
              cs['dropClear'] and cs['dropClear']['on'] and cs['dropClear']['level'] == 'weak'
              and cs['dropClear']['mode'] == 'doubles' and cs['dropClear']['tier'] == 'mid'
              and cs['dropClear']['guarded'] is False and cs['dropClear']['drills'] == 2, cs['dropClear'])
        check('%d C 드롭 카드 속성: data-drop-clear=weak · mode=doubles · 기본 접힘' % W,
              cs['dcAttr'] == 'weak' and cs['dcMode'] == 'doubles'
              and cs['dcFold'] and cs['dcFold']['open'] is False,
              {'attr': cs['dcAttr'], 'mode': cs['dcMode'], 'fold': cs['dcFold'] and cs['dcFold']['open']})
        check('%d C 드롭 접기 요약: C~B조 · 복식 · 드릴 2개' % W,
              cs['dcFold'] and all(t in cs['dcFold']['summary'] for t in ('C~B조', '복식', '드릴 2개')),
              cs['dcFold'] and cs['dcFold']['summary'])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="drop-clear"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        dtxt = cs['dcFold']['text'] if cs['dcFold'] else ''
        check('%d C 드롭 펼침: 패스트드롭·어택클리어·전위·85.6° vs 87.7°' % W,
              all(t in dtxt for t in ('패스트드롭', '어택클리어', '전위', '85.6° vs 87.7°', '80.7° vs 85.0°')),
              dtxt[:240])
        check('%d C 드롭 드릴: 10개 × 3세트 · 참고 논문 · 무릎 예방 카드도 기본 접힘' % W,
              '10개 × 3세트' in dtxt and '참고 논문' in dtxt
              and cs['kpFold'] and cs['kpFold']['open'] is False, dtxt[-240:])
        check('%d C 제목 동작·드릴 수 = 실제 카드 수 (%d)' % (W, cs['cards']),
              ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d C 카드 순서: 발목 균형 뒤에 drop-clear, 그 뒤 knee-patellar' % W,
              (('ankle-balance' not in cs['order']) or (cs['order'].index('drop-clear') > cs['order'].index('ankle-balance')))
              and cs['order'].index('knee-patellar') > cs['order'].index('drop-clear'), cs['order'])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-drop-clear]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('dropclear-open')

        # ---------- D · 무릎 키워드 (메모 입력 → 카드) ----------
        print('  === %d D · 무릎 키워드 메모 · 상세 카드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="go"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '무릎 슬개건이 뻐근해요')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 메모 입력이 초안에 들어갔다' % W, '슬개건' in gotNote, gotNote)
        check('%d D 무릎 카드 켜짐: keyword · 비시즌 상세 · 4단계' % W,
              cs['knee'] and cs['knee']['on'] and cs['knee']['level'] == 'keyword'
              and cs['knee']['guarded'] is False and cs['knee']['inSeason'] is False
              and cs['knee']['steps'] == 4, cs['knee'])
        check('%d D 무릎 카드 속성: data-knee-patellar=keyword · 기본 접힘' % W,
              cs['kpAttr'] == 'keyword' and cs['kpFold'] and cs['kpFold']['open'] is False,
              {'attr': cs['kpAttr'], 'fold': cs['kpFold'] and cs['kpFold']['open']})
        check('%d D 무릎 접기 요약: 상세 안내 · 주 2~3회 · 8분 · 단계 4개' % W,
              cs['kpFold'] and all(t in cs['kpFold']['summary'] for t in ('상세 안내', '주 2~3회', '8분', '단계 4개')),
              cs['kpFold'] and cs['kpFold']['summary'])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="knee-patellar"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        ktxt = cs['kpFold']['text'] if cs['kpFold'] else ''
        check('%d D 무릎 펼침: 등척성 월싯 45초 × 5세트 · 25도 디클라인 · 슬개건 스트랩' % W,
              all(t in ktxt for t in ('등척성 월싯 45초 × 5세트', '25도 디클라인 원레그 스쿼트', '슬개건 스트랩', '참고 논문')),
              ktxt[:240])
        check('%d D 무릎 근거 문구: 32 vs 21 MPa · 등척성 · 편심성' % W,
              all(t in ktxt for t in ('32 vs 21 MPa', '등척성', '편심성')), ktxt[-300:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-knee-patellar]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('knee-open')

        # ---------- E · 급성 무릎 통증 (UI 통증 칩 + 메모) ----------
        print('  === %d E · 오늘 통증 무릎 + 붓기·잠김 → 급성 가드 ===' % W, flush=True)
        boot(pg)
        seedN2 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="pain"] [data-chip="무릎"]')
        pg.wait_for_timeout(350)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '무릎이 붓고 잠겨요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 카드: acute · guarded · 4단계' % W,
              cs['knee'] and cs['knee']['on'] and cs['knee']['level'] == 'acute'
              and cs['knee']['guarded'] is True and cs['knee']['steps'] == 4, cs['knee'])
        check('%d E 급성 속성: data-knee-patellar=acute · guard=on' % W,
              cs['kpAttr'] == 'acute' and cs['kpGuard'] == 'on',
              {'attr': cs['kpAttr'], 'guard': cs['kpGuard']})
        check('%d E 급성 본문: 급성 무릎 보호 · 즉시 중단 · 냉찜질 · 거상 · 정형외과 진료' % W,
              all(t in cs['kpCardText'] for t in ('급성 무릎 보호', '즉시 중단', '냉찜질', '거상', '정형외과 진료')),
              cs['kpCardText'][:260])
        check('%d E 급성 제목 동작·드릴 수 = 실제 카드 수 (%d)' % (W, cs['cards']),
              ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d E 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d E CSP 위반 0' % W, len(csp) == 0, csp[:5])

        pg.click('[data-act="save-log"]')
        pg.wait_for_timeout(1500)
        saved = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const last = st.ui && st.ui.lastSavedLog ? st.ui.lastSavedLog.id : null;
          return { id: last, records: st.data.records.length };
        }""")
        check('%d E 핵심 버튼: 일지 저장 (%d → %d)' % (W, seedN2, saved['records']),
              saved['records'] == seedN2 + 1 and saved['id'], saved)
        if saved['id']:
            deleted = pg.evaluate("""(id) => {
              const r = BM.app.ctx.store.actions.deleteLog(id);
              return { ok: !!(r && r.ok), records: BM.app.ctx.store.state.data.records.length };
            }""", saved['id'])
            check('%d E 테스트용 저장 일지 삭제 → 기록 수 복구 (%d)' % (W, seedN2),
                  deleted and deleted['ok'] and deleted['records'] == seedN2, deleted)

        # ---------- G · 다섯 탭 ----------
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
        check('%d 핵심 버튼: 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs), tabs)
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
