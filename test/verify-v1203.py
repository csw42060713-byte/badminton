# -*- coding: utf-8 -*-
"""bm-v1.203.0 — 배드민턴 AI 서브·3구 주도권 · 발목 염좌 예방·균형 훈련 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.203.0 · app.js/js/push.js v1.203.0 · js/racket3d.js REV 1.203.0
     · styles.css?v=20261219-3 · twa-manifest 1.203.0(199)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 서브 약점(복식 · C조) — '서브 · 3구 주도권' 카드가 접혀 서고, 펼치면 SI/SC·전위 3구 압박·
     88%·6~10초·C~B조·복식 드릴 2개. 제목 동작·드릴 수 = 실제 카드 수
  D) 발목 키워드(메모 '발목 착지 스텝') — '발목 염좌 예방 · 균형 훈련' 카드가 접혀 서고, 펼치면
     한 발 서기 30초~밴드 4단계·주 3회 5~10분
  E) 급성 발목 통증(오늘 통증 '발목') — guarded 카드: 즉시 중단·냉찜질·거상·정형외과 진료
  F) SAMPLES — 서브 급수/종목 분기(복식 C조 7분 10개×3세트 / 단식 초심 9분 8개×2세트 / 선수부 손목 통증 가드),
     발목 키워드 4단계 / 급성 4단계 / 컨디션 4 이하 2단계 5분, DOI 7편
  G) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  H) 캡처(390) — serve3rd-open · ankle-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1203.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1203.py live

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
PORT = 9013
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1219-203' if IS_LIVE else 'local-1219-203'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=203' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=203' % PORT)
REPORT = os.path.join(OUT, 'verify-1219-203-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1219', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1219_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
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
    level:'C조', discipline:'복식', theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

SAMPLES = r"""
() => {
  const AI = BM.ai;
  const mk = (o) => Object.assign({ weakness: [], note: '', done: [], cond: 6, intensity: 6,
    pain: [], todayPains: [] }, o || {});
  const out = {};
  const s1 = AI.serveThirdShotGuide(mk({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
  out.serveDoublesMid = { on: s1.on, mode: s1.mode, tier: s1.tier, minutes: s1.minutes,
    sets: s1.drills[0].sets, guarded: s1.guarded, label: s1.label };
  const s2 = AI.serveThirdShotGuide(mk({ weakness: ['서브'] }), { level: '초심', discipline: '단식' });
  out.serveSinglesLow = { on: s2.on, mode: s2.mode, tier: s2.tier, minutes: s2.minutes,
    sets: s2.drills[0].sets, label: s2.label };
  const s3 = AI.serveThirdShotGuide(mk({ weakness: ['서브'], cond: 4, pain: ['손목'] }),
    { level: '선수부', discipline: '복식' });
  out.serveGuard = { guarded: s3.guarded, drills: s3.drills.length, sets: s3.drills[0].sets,
    name: s3.drills[0].name, guardLine: s3.guardLine };
  const a1 = AI.ankleBalanceGuide(mk({ note: '발목 착지 불안' }), { level: 'C조' });
  out.ankleKeyword = { on: a1.on, level: a1.level, steps: a1.steps.length, guarded: a1.guarded,
    label: a1.label };
  const a2 = AI.ankleBalanceGuide(mk({ pain: ['발목'], todayPains: ['발목'] }), { level: 'C조' });
  out.ankleAcute = { on: a2.on, level: a2.level, guarded: a2.guarded, steps: a2.steps.length,
    brief: a2.brief, advice: a2.advice };
  const a3 = AI.ankleBalanceGuide(mk({ cond: 4 }), { level: 'C조' });
  out.ankleLowcond = { on: a3.on, level: a3.level, steps: a3.steps.length, advice: a3.advice };
  out.sources = { serve: AI.SERVE_THIRD_SHOT.source, ankle: AI.ANKLE_BALANCE.source };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const sv = document.querySelector('[data-serve-third-shot]');
      const ak = document.querySelector('[data-ankle-balance]');
      const svFold = document.querySelector('[data-fold="serve-third-shot"]');
      const akFold = document.querySelector('[data-fold="ankle-balance"]');
      const summary = (() => { const el = document.querySelector('[data-fold="ai-detail"] summary'); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (el) => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        serve: an.serveThirdShot ? { on: an.serveThirdShot.on, level: an.serveThirdShot.level,
          mode: an.serveThirdShot.mode, tier: an.serveThirdShot.tier, guarded: an.serveThirdShot.guarded,
          minutes: an.serveThirdShot.minutes, steps: an.serveThirdShot.drills ? an.serveThirdShot.drills.length : 0 } : null,
        ankle: an.ankleBalance ? { on: an.ankleBalance.on, level: an.ankleBalance.level,
          guarded: an.ankleBalance.guarded, steps: an.ankleBalance.steps ? an.ankleBalance.steps.length : 0 } : null,
        order: order,
        serveAttr: sv ? sv.getAttribute('data-serve-third-shot') : null,
        serveMode: sv ? sv.getAttribute('data-serve-third-shot-mode') : null,
        serveGuard: sv ? sv.getAttribute('data-serve-third-shot-guard') : null,
        serveFold: svFold ? { open: svFold.open, summary: txt(svFold.querySelector(':scope > summary')),
          text: txt(svFold) } : null,
        ankleAttr: ak ? ak.getAttribute('data-ankle-balance') : null,
        ankleGuard: ak ? ak.getAttribute('data-ankle-balance-guard') : null,
        ankleFold: akFold ? { open: akFold.open, summary: txt(akFold.querySelector(':scope > summary')),
          text: txt(akFold) } : null,
        serveCardText: txt(sv), ankleCardText: txt(ak),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance]').length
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
          const q = '?x=203';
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
        check('%d ⓪ sw.js VERSION = bm-v1.203.0' % W, ver.get('sw') == 'bm-v1.203.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.203.0' % W,
              ver.get('app') == 'v1.203.0' and ver.get('push') == 'v1.203.0' and ver.get('rev') == '1.203.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261219-3' % W,
              ver.get('styles') == ['styles.css?v=20261219-3'], ver.get('styles'))
        check('%d ⓪ TWA 1.203.0(199)' % W,
              ver.get('twaName') == '1.203.0' and ver.get('twaCode') == 199,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.203.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.203.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        s1 = sm['serveDoublesMid']
        check('%d 서브 복식 C조: doubles · mid · 7분 · 10개 × 3세트' % W,
              s1['on'] and s1['mode'] == 'doubles' and s1['tier'] == 'mid' and s1['minutes'] == 7
              and s1['sets'] == '10개 × 3세트' and s1['guarded'] is False, s1)
        s2 = sm['serveSinglesLow']
        check('%d 서브 단식 초심: singles · low · 9분 · 10개 × 2세트' % W,
              s2['on'] and s2['mode'] == 'singles' and s2['tier'] == 'low' and s2['minutes'] == 9
              and s2['sets'] == '10개 × 2세트', s2)
        s3 = sm['serveGuard']
        check('%d 서브 선수부 + 손목 통증: guarded · 드릴 1개 · 10개 × 2세트 · 60%%' % W,
              s3['guarded'] is True and s3['drills'] == 1 and s3['sets'] == '10개 × 2세트'
              and '60%' in s3['name'] and '손목' in s3['guardLine'], s3)
        a1 = sm['ankleKeyword']
        check('%d 발목 키워드: keyword · 4단계 · 주 3회 · 5~10분' % W,
              a1['on'] and a1['level'] == 'keyword' and a1['steps'] == 4 and a1['guarded'] is False
              and '주 3회' in a1['label'] and '5~10분' in a1['label'], a1)
        a2 = sm['ankleAcute']
        check('%d 발목 급성: acute · guarded · 4단계 · 점프·외발 균형 중단·정형외과' % W,
              a2['on'] and a2['level'] == 'acute' and a2['guarded'] is True and a2['steps'] == 4
              and '점프·외발 균형' in a2['brief'] and '정형외과' in a2['advice'], a2)
        a3 = sm['ankleLowcond']
        check('%d 발목 컨디션 4 이하: lowcond · 2단계 · 5분' % W,
              a3['on'] and a3['level'] == 'lowcond' and a3['steps'] == 2 and '5분' in a3['advice'], a3)
        src = sm['sources']
        check('%d 출처 DOI: 서브 3편 · 발목 4편' % W,
              all(d in src['serve'] for d in ('10.29011/2576-9596.100192', '10.32725/sk.2020.032',
                                               '10.1080/24748668.2015.11868846'))
              and all(d in src['ankle'] for d in ('10.18857/jkpt.2016.28.4.243', '10.1177/0269215518788683',
                                                   '10.4085/1062-6050-52.11.16', '10.15294/ajpesh.v1i1.46300')),
              {'serve': src['serve'][:120], 'ankle': src['ankle'][:120]})

        # ---------- C · 서브 약점 (UI 칩 → 카드) ----------
        print('  === %d C · 서브 약점 · 복식 C조 ===' % W, flush=True)
        seedN = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="서브"]')
        pg.wait_for_timeout(500)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 서브 카드 켜짐: weak · doubles · mid · 비가드 · 드릴 2' % W,
              cs['serve'] and cs['serve']['on'] and cs['serve']['level'] == 'weak'
              and cs['serve']['mode'] == 'doubles' and cs['serve']['tier'] == 'mid'
              and cs['serve']['guarded'] is False and cs['serve']['steps'] == 2, cs['serve'])
        check('%d C 서브 카드 속성: data-serve-third-shot=weak · mode=doubles · 기본 접힘' % W,
              cs['serveAttr'] == 'weak' and cs['serveMode'] == 'doubles'
              and cs['serveFold'] and cs['serveFold']['open'] is False,
              {'attr': cs['serveAttr'], 'mode': cs['serveMode'], 'fold': cs['serveFold'] and cs['serveFold']['open']})
        check('%d C 서브 접기 요약: C~B조 · 복식 · 드릴 2개' % W,
              cs['serveFold'] and all(t in cs['serveFold']['summary'] for t in ('C~B조', '복식', '드릴 2개')),
              cs['serveFold'] and cs['serveFold']['summary'])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="serve-third-shot"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        stxt = cs['serveFold']['text'] if cs['serveFold'] else ''
        check('%d C 서브 펼침: T라인(SI)·중앙(SC)·전위 3구 압박·88%%·6~10초' % W,
              all(t in stxt for t in ('T라인(SI)', '중앙(SC)', '전위 3구 압박', '88%', '6~10초')),
              stxt[:240])
        check('%d C 서브 드릴: 10개 × 3세트 · 후위 전환 · 참고 논문' % W,
              '10개 × 3세트' in stxt and '후위 전환' in stxt and '참고 논문' in stxt, stxt[-240:])
        check('%d C 제목 동작·드릴 수 = 실제 카드 수 (%d)' % (W, cs['cards']),
              ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d C 카드 순서: 백핸드 엘보 뒤에 serve-third-shot' % W,
              ('backhand-elbow' not in cs['order']) or
              (cs['order'].index('serve-third-shot') > cs['order'].index('backhand-elbow')), cs['order'])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-serve-third-shot]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('serve3rd-open')

        # ---------- D · 발목 키워드 (메모 입력 → 카드) ----------
        print('  === %d D · 발목 키워드 메모 · 균형 카드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '발목 착지 스텝이 불안해요')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 메모 입력이 초안에 들어갔다' % W, '발목 착지' in gotNote, gotNote)
        check('%d D 발목 카드 켜짐: keyword · 비가드 · 4단계' % W,
              cs['ankle'] and cs['ankle']['on'] and cs['ankle']['level'] == 'keyword'
              and cs['ankle']['guarded'] is False and cs['ankle']['steps'] == 4, cs['ankle'])
        check('%d D 발목 카드 속성: data-ankle-balance=keyword · 기본 접힘' % W,
              cs['ankleAttr'] == 'keyword' and cs['ankleFold'] and cs['ankleFold']['open'] is False,
              {'attr': cs['ankleAttr'], 'fold': cs['ankleFold'] and cs['ankleFold']['open']})
        check('%d D 발목 접기 요약: 균형 루틴 · 주 3회 · 5~10분 · 단계 4개' % W,
              cs['ankleFold'] and all(t in cs['ankleFold']['summary'] for t in ('균형 루틴', '주 3회', '5~10분', '단계 4개')),
              cs['ankleFold'] and cs['ankleFold']['summary'])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="ankle-balance"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        atxt = cs['ankleFold']['text'] if cs['ankleFold'] else ''
        check('%d D 발목 펼침: 한 발 서기 30초 · 눈 감고 · 앞·옆·뒤 · 밴드 · 참고 논문' % W,
              all(t in atxt for t in ('한 발 서기 30초', '눈 감고', '앞·옆·뒤', '밴드로 발목 바깥으로', '참고 논문')),
              atxt[:240])
        check('%d D 발목 근거 문구: 38%% · 36%% · 43%%' % W,
              all(t in atxt for t in ('38%', '36%', '43%')), atxt[-300:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const el = document.querySelector('[data-ankle-balance]');
          if (el) el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('ankle-open')

        # ---------- E · 급성 발목 통증 (UI 통증 칩) ----------
        print('  === %d E · 오늘 통증 발목 → 급성 가드 ===' % W, flush=True)
        boot(pg)
        seedN2 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="pain"] [data-chip="발목"]')
        pg.wait_for_timeout(500)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 카드: acute · guarded · 4단계' % W,
              cs['ankle'] and cs['ankle']['on'] and cs['ankle']['level'] == 'acute'
              and cs['ankle']['guarded'] is True and cs['ankle']['steps'] == 4, cs['ankle'])
        check('%d E 급성 속성: data-ankle-balance=acute · guard=on' % W,
              cs['ankleAttr'] == 'acute' and cs['ankleGuard'] == 'on',
              {'attr': cs['ankleAttr'], 'guard': cs['ankleGuard']})
        check('%d E 급성 본문: 급성 발목 보호 · 즉시 중단 · 냉찜질 · 거상 · 정형외과 진료' % W,
              all(t in cs['ankleCardText'] for t in ('급성 발목 보호', '즉시 중단', '냉찜질', '거상', '정형외과 진료')),
              cs['ankleCardText'][:260])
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
