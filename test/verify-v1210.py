# -*- coding: utf-8 -*-
"""bm-v1.210.0 — 배드민턴 AI 스매시 수비 · 블로킹 & 리프트 · 고관절 · 내전근 런지 보호 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.210.0 · app.js/js/push.js v1.210.0 · js/racket3d.js REV 1.210.0
     · styles.css?v=20261221-3 · twa-manifest 1.210.0(205)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 스매시 수비 약점(수비 칩 · 복식 · C조) — '스매시 수비 · 블로킹 & 리프트' 카드가 기본 접힘으로 서고,
     펼치면 C~B조 · 복식 드릴, 백핸드 그립·짧은 블로킹·긴 리프트·10구 중 8구 리턴·10개 × 3세트·115.16ms·281.16ms.
     제목 동작·드릴 수 = 실제 카드 수
  D) 고관절 통증 메모('사타구니가 뻐근해요') — '고관절 · 내전근 런지 보호' 카드가 기본 접힘으로 서고,
     펼치면 통증 — 등척성 스쿼즈 위주·깊은 전위·대각 런지·사이드 셔틀 과신전 제한·등척성 스쿼즈 4단계
  E) 고관절 급성 메모('사타구니에서 뚝 소리가 났어요') — guarded 카드: 즉시 중단·냉찜질·압박·거상·정형외과 진료
  F) SAMPLES — 스매시 수비 급수 3분기 × 단식/복식 · 가드(제자리 가벼운 블로킹 60%) · base 카드,
     고관절 prevent/detail/pain/acute 4분기, DOI·PMID
  G) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  H) 캡처(390) — live-1221-210-defense-open · live-1221-210-hip-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1210.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1210.py live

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
PREFIX = 'live-1221-210' if IS_LIVE else 'local-1221-210'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=210' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=210' % PORT)
REPORT = os.path.join(OUT, 'verify-1221-210-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1221', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1221_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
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
  const s0 = AI.smashDefenseGuide(mk({ weakness: ['헤어핀'], note: '가벼운 스트록' }), { level: 'C조', discipline: '복식' });
  out.smashBase = { on: s0.on, level: s0.level, mode: s0.mode, minutes: s0.minutes, drills: s0.drills.length, guarded: s0.guarded };
  const s1 = AI.smashDefenseGuide(mk({ weakness: ['수비'] }), { level: 'C조', discipline: '복식' });
  out.smashDoublesMid = { on: s1.on, level: s1.level, mode: s1.mode, tier: s1.tier, minutes: s1.minutes,
    sets: s1.drills[0].sets, drills: s1.drills.length, guarded: s1.guarded, label: s1.label,
    line: s1.line, reason: s1.reason, cue: s1.cue.join(' ') };
  const s2 = AI.smashDefenseGuide(mk({ weakness: ['리시브'] }), { level: '초심', discipline: '단식' });
  out.smashSinglesLow = { level: s2.level, mode: s2.mode, tier: s2.tier, minutes: s2.minutes, sets: s2.drills[0].sets };
  const s3 = AI.smashDefenseGuide(mk({ weakness: ['스매시'] }), { level: '선수부', discipline: '복식' });
  out.smashHigh = { tier: s3.tier, sets: s3.drills[0].sets, line: s3.line, reason: s3.reason, cue: s3.cue.join(' ') };
  const s4 = AI.smashDefenseGuide(mk({ weakness: ['수비'], cond: 4, pain: ['손목'] }), { level: 'C조', discipline: '복식' });
  out.smashGuard = { guarded: s4.guarded, drills: s4.drills.length, minutes: s4.minutes, sets: s4.drills[0].sets,
    name: s4.drills[0].name, guardLine: s4.guardLine, line: s4.line };
  const h1 = AI.hipGroinAdductorGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), 'C조');
  out.hipPrevent = { on: h1.on, level: h1.level, steps: h1.steps.length, guarded: h1.guarded, minutes: h1.minutes,
    label: h1.label, names: h1.steps.map(s => s.name) };
  const h2 = AI.hipGroinAdductorGuide(mk({ note: '고관절·내전근 루틴 알려줘' }), 'C조');
  out.hipDetail = { level: h2.level, guarded: h2.guarded, steps: h2.steps.length, first: h2.steps[0].name };
  const h3 = AI.hipGroinAdductorGuide(mk({ note: '사타구니가 뻐근해요' }), 'C조');
  out.hipPain = { level: h3.level, guarded: h3.guarded, minutes: h3.minutes, steps: h3.steps.length,
    brief: h3.brief, guardLine: h3.guardLine, texts: h3.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const h4 = AI.hipGroinAdductorGuide(mk({ note: '사타구니에서 뚝 소리가 났어요' }), 'C조');
  out.hipAcute = { on: h4.on, level: h4.level, guarded: h4.guarded, minutes: h4.minutes, steps: h4.steps.length,
    brief: h4.brief, advice: h4.advice, texts: h4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  out.sources = { smash: AI.SMASH_DEFENSE.source, hip: AI.HIP_GROIN_ADDUCTOR.source };
  out.stats = { smash: AI.SMASH_DEFENSE_STATS, hip: AI.HIP_GROIN_ADDUCTOR_STATS };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const sd = document.querySelector('[data-smash-defense]');
      const hg = document.querySelector('[data-hip-groin]');
      const sdFold = document.querySelector('[data-fold="smash-defense"]');
      const hgFold = document.querySelector('[data-fold="hip-groin"]');
      const summary = (() => { const el = document.querySelector('[data-fold="ai-detail"] summary'); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (el) => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        smash: an.smashDefense ? { on: an.smashDefense.on, level: an.smashDefense.level,
          mode: an.smashDefense.mode, tier: an.smashDefense.tier, guarded: an.smashDefense.guarded,
          minutes: an.smashDefense.minutes, drills: an.smashDefense.drills ? an.smashDefense.drills.length : 0 } : null,
        hip: an.hipGroinAdductor ? { on: an.hipGroinAdductor.on, level: an.hipGroinAdductor.level,
          guarded: an.hipGroinAdductor.guarded, minutes: an.hipGroinAdductor.minutes,
          steps: an.hipGroinAdductor.steps ? an.hipGroinAdductor.steps.length : 0 } : null,
        order: order,
        sdAttr: sd ? sd.getAttribute('data-smash-defense') : null,
        sdMode: sd ? sd.getAttribute('data-smash-defense-mode') : null,
        sdGuard: sd ? sd.getAttribute('data-smash-defense-guard') : null,
        sdFold: sdFold ? { open: sdFold.open, summary: txt(sdFold.querySelector(':scope > summary')),
          text: txt(sdFold) } : null,
        hgAttr: hg ? hg.getAttribute('data-hip-groin') : null,
        hgGuard: hg ? hg.getAttribute('data-hip-groin-guard') : null,
        hgFold: hgFold ? { open: hgFold.open, summary: txt(hgFold.querySelector(':scope > summary')),
          text: txt(hgFold) } : null,
        sdCardText: txt(sd), hgCardText: txt(hg),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin]').length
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
          const q = '?x=210';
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
        check('%d ⓪ sw.js VERSION = bm-v1.210.0' % W, ver.get('sw') == 'bm-v1.210.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.210.0' % W,
              ver.get('app') == 'v1.210.0' and ver.get('push') == 'v1.210.0' and ver.get('rev') == '1.210.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261221-3' % W,
              ver.get('styles') == ['styles.css?v=20261221-3'], ver.get('styles'))
        check('%d ⓪ TWA 1.210.0(205)' % W,
              ver.get('twaName') == '1.210.0' and ver.get('twaCode') == 205,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.210.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.210.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        s0 = sm['smashBase']
        check('%d 스매시 수비 기본: base · 복식 · 8분 · 드릴 2 · 비가드' % W,
              s0['on'] and s0['level'] == 'base' and s0['mode'] == 'doubles' and s0['minutes'] == 8
              and s0['drills'] == 2 and s0['guarded'] is False, s0)
        s1 = sm['smashDoublesMid']
        check('%d 스매시 수비 복식 C조: weak · doubles · mid · 8분 · 10개 × 3세트' % W,
              s1['on'] and s1['level'] == 'weak' and s1['mode'] == 'doubles' and s1['tier'] == 'mid'
              and s1['minutes'] == 8 and s1['sets'] == '10개 × 3세트' and s1['guarded'] is False, s1)
        check('%d 스매시 수비 복식 C조 본문: 백핸드 그립·짧은 블로킹·긴 리프트·10구 중 8구 리턴·115.16ms·281.16ms' % W,
              all(t in (s1['line'] + ' ' + s1['reason'] + ' ' + s1['cue']) for t in ('백핸드 그립', '짧은 블로킹', '긴 리프트', '10구 중 8구 리턴', '115.16ms', '281.16ms')),
              s1['line'][:160])
        s2 = sm['smashSinglesLow']
        check('%d 스매시 수비 단식 초심: singles · low · 10분 · 10개 × 2세트' % W,
              s2['level'] == 'weak' and s2['mode'] == 'singles' and s2['tier'] == 'low'
              and s2['minutes'] == 10 and s2['sets'] == '10개 × 2세트', s2)
        s3 = sm['smashHigh']
        check('%d 스매시 수비 선수부: high · 12구 × 3세트 · 40ms 조기 큐·직선/대각' % W,
              s3['tier'] == 'high' and s3['sets'] == '12구 × 3세트'
              and all(t in (s3['line'] + ' ' + s3['reason'] + ' ' + s3['cue']) for t in ('40ms', '라켓면', '몸통', '직선/대각')), s3)
        s4 = sm['smashGuard']
        check('%d 스매시 수비 컨디션 4 + 손목 통증: guarded · 드릴 1 · 5분 · 8개 × 1세트 · 60%%' % W,
              s4['guarded'] is True and s4['drills'] == 1 and s4['minutes'] == 5 and s4['sets'] == '8개 × 1세트'
              and '60%' in s4['name'] and '제자리' in s4['name'] and '손목' in s4['guardLine']
              and '깊은 런지 수비' in s4['guardLine'] and '10개 × 3세트' not in s4['line'], s4)
        h1 = sm['hipPrevent']
        check('%d 고관절·내전근 일반 상태: prevent · 4단계 · 8분 · 주 2~3회' % W,
              h1['on'] and h1['level'] == 'prevent' and h1['steps'] == 4 and h1['guarded'] is False
              and h1['minutes'] == 8 and '주 2~3회' in h1['label'] and '8분' in h1['label'], h1)
        check('%d 고관절 예방 루틴: 볼·쿠션 스쿼즈 · 사이드 플랭크 · 코펜하겐 · 스텝인 런지' % W,
              all(any(t in nm for nm in h1['names']) for t in ('볼·쿠션 등척성 스쿼즈', '사이드 플랭크', '코펜하겐', '스텝인 런지')),
              h1['names'])
        h2 = sm['hipDetail']
        check('%d 고관절 키워드: detail · 4단계 · 10초 × 12회 × 2세트' % W,
              h2['level'] == 'detail' and h2['guarded'] is False and h2['steps'] == 4
              and '10초 × 12회 × 2세트' in h2['first'], h2)
        h3 = sm['hipPain']
        check('%d 고관절 통증: pain · guarded · 6분 · 깊은 전위·대각 런지·사이드 셔틀 과신전 제한' % W,
              h3['level'] == 'pain' and h3['guarded'] is True and h3['minutes'] == 6 and h3['steps'] == 4
              and '고관절·내전근 통증' in h3['brief']
              and all(t in (h3['guardLine'] + ' ' + h3['texts']) for t in ('깊은 전위', '대각 런지', '사이드 셔틀', '과신전', '등척성 스쿼즈')), h3)
        h4 = sm['hipAcute']
        check('%d 고관절 급성: acute · guarded · 4단계 · 즉시 중단·냉찜질·압박·거상·정형외과' % W,
              h4['on'] and h4['level'] == 'acute' and h4['guarded'] is True and h4['minutes'] == 0
              and h4['steps'] == 4 and '고관절 급성' in h4['brief']
              and all(t in (h4['texts'] + ' ' + h4['advice']) for t in ('즉시 중단', '냉찜질', '압박', '거상', '정형외과')), h4)
        src = sm['sources']
        check('%d 출처: 스매시 수비 DOI 2 + PMID 25549780 · 고관절 DOI 2 + PMID 39532315·28497284 + PMC7872466' % W,
              all(d in src['smash'] for d in ('10.51979/kssls.2014.08.57.913', '10.18488/journal.90/2014.1.3/90.3.49.56'))
              and '25549780' in src['smash']
              and all(d in src['hip'] for d in ('10.1136/bjsports-2024-108836', '10.29333/ejgm/15917'))
              and all(x in src['hip'] for x in ('39532315', '28497284', 'PMC7872466')),
              {'smash': src['smash'][:120], 'hip': src['hip'][:120]})
        st = sm['stats']
        check('%d 통계값: 0.11초·2배·9.03/5.2°·115.16/174.29/281.16ms · SMD -0.50/-0.68 · 13코호트' % W,
              st['smash']['timeSavedSec'] == 0.11 and st['smash']['elbowVelRatio'] == 2
              and st['smash']['trunkSkilledDeg'] == 9.03 and st['smash']['trunkNoviceDeg'] == 5.2
              and st['smash']['normalMs'] == 115.16 and st['smash']['armDeceiveMs'] == 174.29
              and st['smash']['compoundDeceiveMs'] == 281.16 and st['smash']['smashesAnalyzed'] == 230
              and st['hip']['smdPain'] == -0.50 and st['hip']['smdInjury'] == -0.68 and st['hip']['cohorts'] == 13, st)

        # ---------- C · 스매시 수비 약점 (UI 칩 → 카드) ----------
        print('  === %d C · 스매시 수비 약점 · 복식 C조 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="수비"]')
        pg.wait_for_timeout(500)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 스매시 수비 카드 켜짐: weak · doubles · mid · 비가드 · 드릴 2' % W,
              cs['smash'] and cs['smash']['on'] and cs['smash']['level'] == 'weak'
              and cs['smash']['mode'] == 'doubles' and cs['smash']['tier'] == 'mid'
              and cs['smash']['guarded'] is False and cs['smash']['drills'] == 2, cs['smash'])
        check('%d C 스매시 수비 카드 속성: data-smash-defense=weak · mode=doubles · 기본 접힘' % W,
              cs['sdAttr'] == 'weak' and cs['sdMode'] == 'doubles'
              and cs['sdFold'] and cs['sdFold']['open'] is False,
              {'attr': cs['sdAttr'], 'mode': cs['sdMode'], 'fold': cs['sdFold'] and cs['sdFold']['open']})
        check('%d C 스매시 수비 접기 요약: C~B조 · 복식 · 드릴 2개' % W,
              cs['sdFold'] and all(t in cs['sdFold']['summary'] for t in ('C~B조', '복식', '드릴 2개')),
              cs['sdFold'] and cs['sdFold']['summary'])
        check('%d C 고관절·내전근 카드(prevent)는 기본 접힘으로 함께 선다' % W,
              cs['hip'] and cs['hip']['level'] == 'prevent' and cs['hgFold'] and cs['hgFold']['open'] is False,
              {'hip': cs['hip'], 'fold': cs['hgFold'] and cs['hgFold']['open']})
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="smash-defense"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        dtxt = cs['sdFold']['text'] if cs['sdFold'] else ''
        check('%d C 스매시 수비 펼침: 백핸드 그립·짧은 블로킹·긴 리프트·10구 중 8구 리턴·플랫 드라이브' % W,
              all(t in dtxt for t in ('백핸드 그립', '짧은 블로킹', '긴 리프트', '10구 중 8구 리턴', '플랫 드라이브')),
              dtxt[:260])
        check('%d C 스매시 수비 근거: 0.11초·2배·9.03° vs 5.2°·115.16ms·174.29ms·281.16ms·참고 논문' % W,
              all(t in dtxt for t in ('0.11초', '2배', '9.03° vs 5.2°', '115.16ms', '174.29ms', '281.16ms', '230개', '참고 논문')),
              dtxt[-320:])
        check('%d C 스매시 수비 드릴: 10개 × 3세트 · 고관절 카드도 기본 접힘 유지' % W,
              '10개 × 3세트' in dtxt and cs['hgFold'] and cs['hgFold']['open'] is False, dtxt[-200:])
        check('%d C 제목 동작·드릴 수 = 실제 카드 수 (%d)' % (W, cs['cards']),
              ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d C 카드 순서: 무릎 슬개건 뒤에 smash-defense, 그 뒤 hip-groin' % W,
              cs['order'].index('smash-defense') > cs['order'].index('knee-patellar')
              and cs['order'].index('hip-groin') > cs['order'].index('smash-defense'), cs['order'])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-smash-defense]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('defense-open')

        # ---------- D · 고관절 통증 메모 → pain 가드 카드 ----------
        print('  === %d D · 고관절 통증 메모 · pain 카드 ===' % W, flush=True)
        boot(pg)
        seedN2 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '사타구니가 뻐근해요')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 메모 입력이 초안에 들어갔다' % W, '사타구니' in gotNote, gotNote)
        check('%d D 고관절 카드 켜짐: pain · guarded · 6분 · 4단계' % W,
              cs['hip'] and cs['hip']['on'] and cs['hip']['level'] == 'pain'
              and cs['hip']['guarded'] is True and cs['hip']['minutes'] == 6
              and cs['hip']['steps'] == 4, cs['hip'])
        check('%d D 고관절 카드 속성: data-hip-groin=pain · guard=on · 기본 접힘' % W,
              cs['hgAttr'] == 'pain' and cs['hgGuard'] == 'on'
              and cs['hgFold'] and cs['hgFold']['open'] is False,
              {'attr': cs['hgAttr'], 'guard': cs['hgGuard'], 'fold': cs['hgFold'] and cs['hgFold']['open']})
        check('%d D 고관절 접기 요약: 통증 — 등척성 스쿼즈 위주 · 깊은 전위·대각 런지·사이드 셔틀 제한 · 단계 4개' % W,
              cs['hgFold'] and all(t in cs['hgFold']['summary'] for t in ('통증 — 등척성 스쿼즈 위주', '깊은 전위', '단계 4개')),
              cs['hgFold'] and cs['hgFold']['summary'])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="hip-groin"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        htxt = cs['hgFold']['text'] if cs['hgFold'] else ''
        check('%d D 고관절 펼침: 깊은 전위·대각 런지·사이드 셔틀 과신전·등척성 스쿼즈·10초 × 8회' % W,
              all(t in htxt for t in ('깊은 전위', '대각 런지', '사이드 셔틀', '과신전', '등척성 스쿼즈', '10초 × 8회', '참고 논문')),
              htxt[:260])
        check('%d D 고관절 근거: SMD=-0.50·SMD=-0.68·13개 전향적 코호트·스텝인 런지' % W,
              all(t in htxt for t in ('SMD=-0.50', 'SMD=-0.68', '13개 전향적 코호트', '스텝인 런지')),
              htxt[-320:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-hip-groin]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('hip-open')

        # ---------- E · 고관절 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 고관절 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '사타구니에서 뚝 소리가 났어요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 고관절 카드: acute · guarded · 0분 · 4단계' % W,
              cs['hip'] and cs['hip']['on'] and cs['hip']['level'] == 'acute'
              and cs['hip']['guarded'] is True and cs['hip']['minutes'] == 0
              and cs['hip']['steps'] == 4, cs['hip'])
        check('%d E 급성 속성: data-hip-groin=acute · guard=on' % W,
              cs['hgAttr'] == 'acute' and cs['hgGuard'] == 'on',
              {'attr': cs['hgAttr'], 'guard': cs['hgGuard']})
        check('%d E 급성 본문: 급성 사타구니 보호 · 즉시 중단 · 냉찜질 · 압박 · 거상 · 정형외과 진료' % W,
              all(t in cs['hgCardText'] for t in ('급성 사타구니 보호', '즉시 중단', '냉찜질', '압박', '거상', '정형외과 진료')),
              cs['hgCardText'][:280])
        check('%d E 스매시 수비 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['smash'] and cs['smash']['level'] == 'base'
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
