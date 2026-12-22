# -*- coding: utf-8 -*-
"""bm-v1.215.0 — 배드민턴 AI 햄스트링 보호 · 노르딕 편심 · 서브 리시브 · 4구 압박 & 전환점 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.215.0 · app.js/js/push.js v1.215.0 · js/racket3d.js REV 1.215.0
     · styles.css?v=20261222-3 · twa-manifest 1.215.0(210)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 약점 리시브 + 메모 '햄스트링 루틴 알려줘'(복식 C조) — '햄스트링 보호 · 노르딕 편심'(detail)과
     '서브 리시브 · 4구 압박 & 전환점'(weak)이 고관절·내전근 뒤에 기본 접힘으로 서고,
     펼치면 노르딕 5회 × 3세트·엉덩이 브리지·T-test r = -0.806·41~92%,
     높은 타점 직선 리시브·두 발 폭발적 출발·4구 후위 공격·4~5%·51.2%·46.3%·63.2%·10개 × 3세트.
     제목 동작·드릴 수 = 실제 카드 수
  D) 메모 '햄스트링이 뻐근하고 무릎이 아파요' — 햄스트링 pain(guarded, 6분)·서브 리시브 guarded(제자리 네트 리시브 60%, 5분)
  E) 메모 '햄스트링에서 뚝 소리가 났어요' — 햄스트링 acute(guarded, 0분): 즉시 중단·냉찜질·압박·거상·정형외과 진료
  F) SAMPLES — 햄스트링 prevent/detail/pain/acute/가드/급수 3분기, 서브 리시브 base/weak/note/plan × 급수 3 × 단식/복식 × 가드, DOI·PMID
  G) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  H) 캡처(390) — live-1222-215-hamstring-open · live-1222-215-serve-return-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1215.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1215.py live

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
PORT = 9016
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1222-215' if IS_LIVE else 'local-1222-215'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=215' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=215' % PORT)
REPORT = os.path.join(OUT, 'verify-1222-215-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1222', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1222_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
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
  const mk = (o) => Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5,
    pain: [], todayPains: [] }, o || {});
  const out = {};
  const h0 = AI.hamstringNordicGuide(mk({ weakness: ['헤어핀'], note: '가벼운 스트록' }), 'C조');
  out.hamPrevent = { on: h0.on, level: h0.level, tier: h0.tier, minutes: h0.minutes, steps: h0.steps.length,
    guarded: h0.guarded, label: h0.label, names: h0.steps.map(s => s.name), cue: h0.cue.join(' '),
    line: h0.line, sourceShort: h0.sourceShort };
  const h1 = AI.hamstringNordicGuide(mk({ note: '햄스트링 루틴 알려줘' }), 'C조');
  out.hamDetail = { on: h1.on, level: h1.level, tier: h1.tier, minutes: h1.minutes, steps: h1.steps.length,
    guarded: h1.guarded, label: h1.label, first: h1.steps[0].name, advice: h1.advice, why: h1.why };
  const h2 = AI.hamstringNordicGuide(mk({ note: '햄스트링이 뻐근해요' }), 'C조');
  out.hamPain = { level: h2.level, guarded: h2.guarded, minutes: h2.minutes, steps: h2.steps.length,
    label: h2.label, brief: h2.brief, guardLine: h2.guardLine, texts: h2.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const h3 = AI.hamstringNordicGuide(mk({ note: '햄스트링에서 뚝 소리가 났어요' }), 'C조');
  out.hamAcute = { on: h3.on, level: h3.level, guarded: h3.guarded, minutes: h3.minutes, steps: h3.steps.length,
    label: h3.label, brief: h3.brief, advice: h3.advice, texts: h3.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const h4 = AI.hamstringNordicGuide(mk({ cond: 4 }), 'C조');
  out.hamGuard = { level: h4.level, guarded: h4.guarded, minutes: h4.minutes, steps: h4.steps.length,
    label: h4.label, guardLine: h4.guardLine, first: h4.steps[0].name,
    texts: h4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const h5 = AI.hamstringNordicGuide(mk({}), '선수부');
  out.hamHigh = { tier: h5.tier, tierLabel: h5.tierLabel, minutes: h5.minutes, names: h5.steps.map(s => s.name),
    cue: h5.cue.join(' ') };
  const h6 = AI.hamstringNordicGuide(mk({}), '초심');
  out.hamLow = { tier: h6.tier, tierLabel: h6.tierLabel, minutes: h6.minutes, names: h6.steps.map(s => s.name) };

  const s0 = AI.serveReturnPressGuide(mk({ weakness: ['헤어핀'], note: '가벼운 스트록' }), { level: 'C조', discipline: '복식' });
  out.srBase = { on: s0.on, level: s0.level, mode: s0.mode, tier: s0.tier, minutes: s0.minutes,
    drills: s0.drills.length, guarded: s0.guarded, label: s0.label, reason: s0.reason };
  const s1 = AI.serveReturnPressGuide(mk({ weakness: ['리시브'] }), { level: 'C조', discipline: '복식' });
  out.srWeakDoublesMid = { on: s1.on, level: s1.level, mode: s1.mode, tier: s1.tier, minutes: s1.minutes,
    sets: s1.drills[0].sets, drills: s1.drills.length, guarded: s1.guarded, label: s1.label,
    line: s1.line, reason: s1.reason, cue: s1.cue.join(' '), how: s1.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const s2 = AI.serveReturnPressGuide(mk({ weakness: ['4구'] }), { level: '초심', discipline: '단식' });
  out.srLowSingles = { level: s2.level, mode: s2.mode, tier: s2.tier, minutes: s2.minutes, sets: s2.drills[0].sets,
    line: s2.line, how: s2.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const s3 = AI.serveReturnPressGuide(mk({ weakness: ['전환'] }), { level: '선수부', discipline: '복식' });
  out.srHigh = { tier: s3.tier, sets: s3.drills[0].sets, line: s3.line, reason: s3.reason, cue: s3.cue.join(' ') };
  const s4 = AI.serveReturnPressGuide(mk({ weakness: ['리시브'], cond: 4, pain: ['무릎'] }), { level: 'C조', discipline: '복식' });
  out.srGuard = { guarded: s4.guarded, drills: s4.drills.length, minutes: s4.minutes, sets: s4.drills[0].sets,
    name: s4.drills[0].name, guardLine: s4.guardLine, line: s4.line, advice: s4.advice };
  const s5 = AI.serveReturnPressGuide(mk({ plan: '4구 압박 드릴 10분' }), { level: 'C조', discipline: '단식' });
  out.srPlan = { level: s5.level, why: s5.why.join(' '), mode: s5.mode };
  const s6 = AI.serveReturnPressGuide(mk({ note: '짧은 서브 리시브가 로브로 뜬다' }), { level: 'B조', discipline: '단식' });
  out.srNote = { level: s6.level, why: s6.why.join(' '), tier: s6.tier, mode: s6.mode };

  out.sources = { ham: AI.HAMSTRING_NORDIC.source, sr: AI.SERVE_RETURN_PRESS.source,
    hamShort: AI.HAMSTRING_NORDIC.sourceShort, srShort: AI.SERVE_RETURN_PRESS.sourceShort };
  out.stats = { ham: AI.HAMSTRING_NORDIC_STATS, sr: AI.SERVE_RETURN_PRESS_STATS };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const hm = document.querySelector('[data-hamstring]');
      const sr = document.querySelector('[data-serve-return-press]');
      const hmFold = document.querySelector('[data-fold="hamstring-nordic"]');
      const srFold = document.querySelector('[data-fold="serve-return-press"]');
      const summary = (() => { const el = document.querySelector('[data-fold="ai-detail"] summary'); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (el) => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        ham: an.hamstringNordic ? { on: an.hamstringNordic.on, level: an.hamstringNordic.level,
          tier: an.hamstringNordic.tier, guarded: an.hamstringNordic.guarded, minutes: an.hamstringNordic.minutes,
          steps: an.hamstringNordic.steps ? an.hamstringNordic.steps.length : 0 } : null,
        sr: an.serveReturnPress ? { on: an.serveReturnPress.on, level: an.serveReturnPress.level,
          tier: an.serveReturnPress.tier, mode: an.serveReturnPress.mode, guarded: an.serveReturnPress.guarded,
          minutes: an.serveReturnPress.minutes, drills: an.serveReturnPress.drills ? an.serveReturnPress.drills.length : 0 } : null,
        order: order,
        hmAttr: hm ? hm.getAttribute('data-hamstring') : null,
        hmTier: hm ? hm.getAttribute('data-hamstring-tier') : null,
        hmGuard: hm ? hm.getAttribute('data-hamstring-guard') : null,
        hmFold: hmFold ? { open: hmFold.open, summary: txt(hmFold.querySelector(':scope > summary')), text: txt(hmFold) } : null,
        srAttr: sr ? sr.getAttribute('data-serve-return-press') : null,
        srMode: sr ? sr.getAttribute('data-serve-return-press-mode') : null,
        srTier: sr ? sr.getAttribute('data-serve-return-press-tier') : null,
        srGuard: sr ? sr.getAttribute('data-serve-return-press-guard') : null,
        srFold: srFold ? { open: srFold.open, summary: txt(srFold.querySelector(':scope > summary')), text: txt(srFold) } : null,
        hmCardText: txt(hm), srCardText: txt(sr),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin], [data-region="analysis"] .planbox[data-hamstring], [data-region="analysis"] .planbox[data-serve-return-press]').length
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
          const q = '?x=215';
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
        check('%d ⓪ sw.js VERSION = bm-v1.215.0' % W, ver.get('sw') == 'bm-v1.215.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.215.0' % W,
              ver.get('app') == 'v1.215.0' and ver.get('push') == 'v1.215.0' and ver.get('rev') == '1.215.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261222-3' % W,
              ver.get('styles') == ['styles.css?v=20261222-3'], ver.get('styles'))
        check('%d ⓪ TWA 1.215.0(210)' % W,
              ver.get('twaName') == '1.215.0' and ver.get('twaCode') == 210,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.215.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.215.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        h0 = sm['hamPrevent']
        check('%d 햄스트링 기본: prevent · C~B조 · 10분 · 단계 4 · 비가드 · 주 2회 10~12분' % W,
              h0['on'] and h0['level'] == 'prevent' and h0['tier'] == 'mid' and h0['minutes'] == 10
              and h0['steps'] == 4 and h0['guarded'] is False and '주 2회' in h0['label']
              and '10~12분' in h0['label'], h0)
        check('%d 햄스트링 예방 루틴: 노르딕 5회 × 2세트 · 엉덩이 브리지 · 스트레칭 · 10m 스프린트' % W,
              all(any(t in nm for nm in h0['names']) for t in ('노르딕 햄스트링 편심 5회 × 2세트', '엉덩이 브리지 아이소메트릭', '햄스트링 스트레칭', '10m 가속 스프린트')),
              h0['names'])
        check('%d 햄스트링 핵심 큐: 어깨~무릎 일직선 · 허리 과신전·엉덩이 굽힘 최소화 · 천천히 · 10초 휴식' % W,
              all(t in h0['cue'] for t in ('어깨~무릎을 일직선', '허리 과신전', '엉덩이 굽힘', '천천히 내려가고', '10초 휴식')),
              h0['cue'][:220])
        h1 = sm['hamDetail']
        check('%d 햄스트링 키워드: detail · 4단계 · 상세 1단계 5회 × 3세트' % W,
              h1['on'] and h1['level'] == 'detail' and h1['guarded'] is False and h1['steps'] == 4
              and '5회 × 3세트' in h1['first'] and '상세' in h1['label'], h1)
        h2 = sm['hamPain']
        check('%d 햄스트링 통증: pain · guarded · 6분 · 고강도 스프린트·풀 노르딕 제외 · 브리지·스트레칭 · 3/10' % W,
              h2['level'] == 'pain' and h2['guarded'] is True and h2['minutes'] == 6 and h2['steps'] == 4
              and '햄스트링 통증' in h2['brief']
              and all(t in (h2['guardLine'] + ' ' + h2['texts']) for t in ('고강도 스프린트', '풀 노르딕', '브리지 아이소메트릭', '스트레칭', '3/10')), h2)
        h3 = sm['hamAcute']
        check('%d 햄스트링 급성: acute · guarded · 0분 · 4단계 · 즉시 중단·냉찜질·압박·거상·정형외과' % W,
              h3['on'] and h3['level'] == 'acute' and h3['guarded'] is True and h3['minutes'] == 0
              and h3['steps'] == 4 and '햄스트링 급성' in h3['brief']
              and all(t in (h3['texts'] + ' ' + h3['advice']) for t in ('즉시 중단', '냉찜질', '압박', '거상', '정형외과')), h3)
        h4 = sm['hamGuard']
        check('%d 햄스트링 컨디션 4 가드: guarded · 6분 · 4단계 · 가벼운 브리지·스트레칭' % W,
              h4['level'] == 'prevent' and h4['guarded'] is True and h4['minutes'] == 6 and h4['steps'] == 4
              and '컨디션 4' in h4['guardLine'] and '고강도 스프린트' in h4['guardLine'] and '풀 노르딕' in h4['guardLine']
              and '브리지 아이소메트릭' in h4['texts'] and '노르딕 햄스트링 편심 5회' not in h4['texts'], h4)
        h5 = sm['hamHigh']
        check('%d 햄스트링 선수부: high · 12분 · 5~6회 × 3세트 · T-test 민첩성' % W,
              h5['tier'] == 'high' and h5['tierLabel'] == 'A조~자강·선수부' and h5['minutes'] == 12
              and any('5~6회 × 3세트' in nm for nm in h5['names'])
              and any('T-test 민첩성' in nm for nm in h5['names'])
              and 'T-test 민첩성' in h5['cue'], h5)
        h6 = sm['hamLow']
        check('%d 햄스트링 초심: low · 10분 · 3회 × 2세트' % W,
              h6['tier'] == 'low' and h6['tierLabel'] == '초심~D조' and h6['minutes'] == 10
              and any('3회 × 2세트' in nm for nm in h6['names']), h6)

        s0 = sm['srBase']
        check('%d 서브 리시브 기본: base · 복식 · 8분 · 드릴 2 · 비가드' % W,
              s0['on'] and s0['level'] == 'base' and s0['mode'] == 'doubles' and s0['minutes'] == 8
              and s0['drills'] == 2 and s0['guarded'] is False
              and '기본 서브 리시브 가이드' in s0['reason'], s0)
        s1 = sm['srWeakDoublesMid']
        check('%d 서브 리시브 복식 C조: weak · doubles · mid · 8분 · 10개 × 3세트' % W,
              s1['on'] and s1['level'] == 'weak' and s1['mode'] == 'doubles' and s1['tier'] == 'mid'
              and s1['minutes'] == 8 and s1['sets'] == '10개 × 3세트' and s1['guarded'] is False, s1)
        check('%d 서브 리시브 복식 C조 본문: 높은 타점·두 발 폭발적 출발·플랫 드라이브·4구 후위 공격·4~5%%·51.2%%·46.3%%·63.2%%' % W,
              all(t in (s1['line'] + ' ' + s1['reason'] + ' ' + s1['cue'] + ' ' + s1['how'])
                  for t in ('높은 타점', '두 발로 폭발적으로 출발', '플랫 드라이브', '4구 후위 공격', '4~5%', '51.2%', '46.3%', '63.2%')),
              s1['line'][:200])
        s2 = sm['srLowSingles']
        check('%d 서브 리시브 단식 초심: singles · low · 9분 · 8개 × 2세트 · 네트 위 10cm' % W,
              s2['level'] == 'weak' and s2['mode'] == 'singles' and s2['tier'] == 'low'
              and s2['minutes'] == 9 and s2['sets'] == '8개 × 2세트'
              and all(t in (s2['line'] + ' ' + s2['how']) for t in ('네트 앞 샷', '푸시', '네트 위 10cm')), s2)
        s3 = sm['srHigh']
        check('%d 서브 리시브 선수부: high · 12구 × 3세트 · 직선·대각·전환점' % W,
              s3['tier'] == 'high' and s3['sets'] == '12구 × 3세트'
              and all(t in (s3['line'] + ' ' + s3['reason'] + ' ' + s3['cue']) for t in ('두 발 폭발적 출발', '직선·대각', '전환점')), s3)
        s4 = sm['srGuard']
        check('%d 서브 리시브 컨디션 4 + 무릎 통증: guarded · 드릴 1 · 5분 · 8개 × 1세트 · 60%%' % W,
              s4['guarded'] is True and s4['drills'] == 1 and s4['minutes'] == 5 and s4['sets'] == '8개 × 1세트'
              and '60%' in s4['name'] and '제자리' in s4['name'] and '무릎' in s4['guardLine']
              and '폭발적 전위 점프' in s4['guardLine'] and '강한 드라이브' in s4['guardLine']
              and '10개 × 3세트' not in s4['line'], s4)
        s5 = sm['srPlan']
        check('%d 서브 리시브 훈련계획: plan · 단식 · why 훈련계획' % W,
              s5['level'] == 'plan' and s5['mode'] == 'singles' and '훈련계획' in s5['why'], s5)
        s6 = sm['srNote']
        check('%d 서브 리시브 메모: note · B조 mid · 단식 · why 메모' % W,
              s6['level'] == 'note' and s6['tier'] == 'mid' and s6['mode'] == 'singles'
              and '메모' in s6['why'], s6)
        src = sm['sources']
        check('%d 출처: 햄스트링 DOI 3 + PMID 39897988·42217216 + PMC11781153 · 서브 리시브 DOI 3 + PMID 38477311' % W,
              all(d in src['ham'] for d in ('10.18633/biotecnia.v27.2554', '10.1136/bmjsem-2024-002127', '10.1080/15438627.2026.2680707'))
              and all(x in src['ham'] for x in ('39897988', '42217216', 'PMC11781153'))
              and all(d in src['sr'] for d in ('10.1080/24748668.2013.11868694', '10.34256/ijpefs2014', '10.1080/02640414.2024.2323327'))
              and '38477311' in src['sr'],
              {'ham': src['ham'][:160], 'sr': src['sr'][:160]})
        st = sm['stats']
        check('%d 통계값: r -0.806/-0.778·17명·19편·41~92/11~64/25~74 · 51.2/46.3/63.2·45.5/30.1/56.4/40.0·30경기' % W,
              st['ham']['agilityR'] == -0.806 and st['ham']['agilityP'] == 0.001
              and st['ham']['sprint10mR'] == -0.778 and st['ham']['sprint10mP'] == 0.001
              and st['ham']['athletes'] == 17 and st['ham']['reviews'] == 19
              and st['ham']['lowerLimbInjuryMinPct'] == 41 and st['ham']['lowerLimbInjuryMaxPct'] == 92
              and st['ham']['strainMinPct'] == 11 and st['ham']['strainMaxPct'] == 64
              and st['ham']['overuseMinPct'] == 25 and st['ham']['overuseMaxPct'] == 74
              and st['sr']['netShotMenPct'] == 51.2 and st['sr']['lobMenPct'] == 46.3 and st['sr']['driveMenPct'] == 63.2
              and st['sr']['smashPointPct'] == 45.5 and st['sr']['netPositiveTransitionPct'] == 30.1
              and st['sr']['midcourtErrorPct'] == 56.4 and st['sr']['backcourtNegativePct'] == 40.0
              and st['sr']['matches'] == 30, st)

        # ---------- C · 햄스트링 detail + 서브 리시브 weak (리시브 칩 · 복식 C조) ----------
        print('  === %d C · 햄스트링 detail + 서브 리시브 weak ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="리시브"]')
        pg.wait_for_timeout(400)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '햄스트링 루틴 알려줘')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 메모 입력이 초안에 들어갔다' % W, '햄스트링' in gotNote, gotNote)
        check('%d C 햄스트링 카드 켜짐: detail · mid · 10분 · 4단계 · 비가드' % W,
              cs['ham'] and cs['ham']['on'] and cs['ham']['level'] == 'detail'
              and cs['ham']['tier'] == 'mid' and cs['ham']['minutes'] == 10
              and cs['ham']['steps'] == 4 and cs['ham']['guarded'] is False, cs['ham'])
        check('%d C 서브 리시브 카드 켜짐: weak · doubles · mid · 8분 · 드릴 2 · 비가드' % W,
              cs['sr'] and cs['sr']['on'] and cs['sr']['level'] == 'weak'
              and cs['sr']['mode'] == 'doubles' and cs['sr']['tier'] == 'mid'
              and cs['sr']['minutes'] == 8 and cs['sr']['drills'] == 2 and cs['sr']['guarded'] is False, cs['sr'])
        check('%d C 두 카드 속성: data-hamstring=detail · tier=mid · data-serve-return-press=weak · mode=doubles · 기본 접힘' % W,
              cs['hmAttr'] == 'detail' and cs['hmTier'] == 'mid'
              and cs['srAttr'] == 'weak' and cs['srMode'] == 'doubles' and cs['srTier'] == 'mid'
              and cs['hmFold'] and cs['hmFold']['open'] is False
              and cs['srFold'] and cs['srFold']['open'] is False,
              {'hm': cs['hmAttr'], 'sr': cs['srAttr'], 'hmFold': cs['hmFold'] and cs['hmFold']['open'], 'srFold': cs['srFold'] and cs['srFold']['open']})
        check('%d C 햄스트링 접기 요약: 상세 안내 · 주 2회 · 10~12분 상세 · C~B조 · 단계 4개' % W,
              cs['hmFold'] and all(t in cs['hmFold']['summary'] for t in ('상세 안내', '주 2회 · 10~12분 상세', 'C~B조', '단계 4개')),
              cs['hmFold'] and cs['hmFold']['summary'])
        check('%d C 서브 리시브 접기 요약: 4구 압박 & 전환점 · C~B조 · 복식 · 드릴 2개' % W,
              cs['srFold'] and all(t in cs['srFold']['summary'] for t in ('4구 압박 & 전환점', 'C~B조', '복식', '드릴 2개')),
              cs['srFold'] and cs['srFold']['summary'])
        check('%d C 카드 순서: 고관절·내전근 뒤에 hamstring, 그 뒤 serve-return-press' % W,
              cs['order'].index('hamstring') > cs['order'].index('hip-groin')
              and cs['order'].index('serve-return-press') > cs['order'].index('hamstring'), cs['order'])
        check('%d C 제목 동작·드릴 수 = 실제 카드 수 (%d)' % (W, cs['cards']),
              ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C CSP 위반 0' % W, len(csp) == 0, csp[:5])

        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="hamstring-nordic"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        htxt = cs['hmFold']['text'] if cs['hmFold'] else ''
        check('%d C 햄스트링 펼침: 노르딕 5회 × 3세트·엉덩이 브리지·10m 스프린트·스트레칭' % W,
              all(t in htxt for t in ('노르딕 햄스트링 편심 5회 × 3세트', '엉덩이 브리지 아이소메트릭', '10m 가속 스프린트 4~6회', '햄스트링 스트레칭')),
              htxt[:260])
        check('%d C 햄스트링 근거: r = -0.806·r = -0.778·남 11명·여 6명·41~92%%·11~64%%·25~74%%·19편·참고 논문' % W,
              all(t in htxt for t in ('T-test r = -0.806', '10m 스프린트(r = -0.778)', '남 11명·여 6명', '41~92%', '11~64%', '25~74%', '19편', '참고 논문', 'Karakaş 2025', 'Stepper 2025', 'Xiao 2026')),
              htxt[-360:])
        check('%d C 서브 리시브 카드도 기본 접힘 유지' % W,
              cs['srFold'] and cs['srFold']['open'] is False, cs['srFold'] and cs['srFold']['open'])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-hamstring]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('hamstring-open')

        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="serve-return-press"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        stxt = cs['srFold']['text'] if cs['srFold'] else ''
        check('%d C 서브 리시브 펼침: 높은 타점 직선 리시브·두 발 폭발적 출발·플랫 드라이브·4구 후위 공격' % W,
              all(t in stxt for t in ('높은 타점 직선 리시브', '두 발로 폭발적으로 출발', '플랫 드라이브', '4구 후위 공격', '10개 × 3세트')),
              stxt[:280])
        check('%d C 서브 리시브 근거: 4~5%%·51.2%%·46.3%%·63.2%%·30경기·남 1,241·여 1,251·참고 논문' % W,
              all(t in stxt for t in ('4~5%', '51.2%', '46.3%', '63.2%', '30경기', '남 1,241·여 1,251', '참고 논문', 'Gawin 2013', 'Carboch & Smoček 2020', 'Hammes & Link 2024')),
              stxt[-360:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 서브 리시브 펼침 후 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 서브 리시브 펼침 후 CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-serve-return-press]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('serve-return-open')

        # ---------- D · 햄스트링 통증 + 무릎 통증 메모 → pain 가드 + 서브 리시브 guarded ----------
        print('  === %d D · 햄스트링 pain + 서브 리시브 가드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '햄스트링이 뻐근하고 무릎이 아파요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 햄스트링 카드 켜짐: pain · guarded · 6분 · 4단계' % W,
              cs['ham'] and cs['ham']['on'] and cs['ham']['level'] == 'pain'
              and cs['ham']['guarded'] is True and cs['ham']['minutes'] == 6
              and cs['ham']['steps'] == 4, cs['ham'])
        check('%d D 햄스트링 속성: data-hamstring=pain · guard=on · 기본 접힘' % W,
              cs['hmAttr'] == 'pain' and cs['hmGuard'] == 'on'
              and cs['hmFold'] and cs['hmFold']['open'] is False,
              {'attr': cs['hmAttr'], 'guard': cs['hmGuard'], 'fold': cs['hmFold'] and cs['hmFold']['open']})
        check('%d D 햄스트링 접기 요약: 통증 — 브리지·스트레칭 위주 · 고강도 스프린트·풀 노르딕 제외 · 단계 4개' % W,
              cs['hmFold'] and all(t in cs['hmFold']['summary'] for t in ('통증 — 브리지·스트레칭 위주', '고강도 스프린트·풀 노르딕 제외', '단계 4개')),
              cs['hmFold'] and cs['hmFold']['summary'])
        check('%d D 서브 리시브 카드: base · guarded(무릎 통증) · 5분 · 드릴 1 · 제자리 네트 리시브 60%%' % W,
              cs['sr'] and cs['sr']['level'] == 'base' and cs['sr']['guarded'] is True
              and cs['sr']['minutes'] == 5 and cs['sr']['drills'] == 1
              and cs['srGuard'] == 'on', cs['sr'])
        check('%d D 서브 리시브 가드 요약·드릴: 제자리 네트 리시브 · 강도 60%% · 무릎 통증' % W,
              cs['srFold'] and '가드 — 제자리 네트 리시브' in cs['srFold']['summary']
              and all(t in cs['srCardText'] for t in ('제자리 안정된 네트 리시브', '강도 60%', '무릎 통증', '폭발적 전위 점프', '강한 드라이브')),
              cs['srCardText'][:260])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="hamstring-nordic"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        htxt = cs['hmFold']['text'] if cs['hmFold'] else ''
        check('%d D 햄스트링 펼침: 고강도 스프린트·풀 노르딕 제외·브리지 아이소메트릭·스트레칭·3/10' % W,
              all(t in htxt for t in ('고강도 스프린트', '풀 노르딕', '브리지 아이소메트릭', '스트레칭', '3/10', '참고 논문')),
              htxt[:260])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])

        # ---------- E · 햄스트링 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 햄스트링 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '햄스트링에서 뚝 소리가 났어요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 햄스트링 카드: acute · guarded · 0분 · 4단계' % W,
              cs['ham'] and cs['ham']['on'] and cs['ham']['level'] == 'acute'
              and cs['ham']['guarded'] is True and cs['ham']['minutes'] == 0
              and cs['ham']['steps'] == 4, cs['ham'])
        check('%d E 급성 속성: data-hamstring=acute · guard=on' % W,
              cs['hmAttr'] == 'acute' and cs['hmGuard'] == 'on',
              {'attr': cs['hmAttr'], 'guard': cs['hmGuard']})
        check('%d E 급성 본문: 급성 햄스트링 보호 · 즉시 중단 · 냉찜질 · 압박 · 거상 · 정형외과 진료' % W,
              all(t in cs['hmCardText'] for t in ('급성 햄스트링 보호', '즉시 중단', '냉찜질', '압박', '거상', '정형외과 진료')),
              cs['hmCardText'][:280])
        check('%d E 서브 리시브 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['sr'] and cs['sr']['level'] == 'base'
              and ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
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
        check('%d E 핵심 버튼: 일지 저장 (%d → %d)' % (W, seedN3, saved['records']),
              saved['records'] == seedN3 + 1 and saved['id'], saved)
        if saved['id']:
            deleted = pg.evaluate("""(id) => {
              const r = BM.app.ctx.store.actions.deleteLog(id);
              return { ok: !!(r && r.ok), records: BM.app.ctx.store.state.data.records.length };
            }""", saved['id'])
            check('%d E 테스트용 저장 일지 삭제 → 기록 수 복구 (%d)' % (W, seedN3),
                  deleted and deleted['ok'] and deleted['records'] == seedN3, deleted)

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
