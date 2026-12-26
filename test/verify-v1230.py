# -*- coding: utf-8 -*-
"""bm-v1.230.0 — 배드민턴 AI 신규 2종: 허리·요추 과부하 보호·코어 안정화 & 회전 지구력 ·
상대 시선·타구음 예측 & 반응 속도 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.230.0 · app.js/js/push.js v1.230.0 · js/racket3d.js REV 1.230.0
     · styles.css?v=20261226-1 유지(CSS 변경 없음) · twa-manifest 1.230.0(227)
     · live: 서비스워커 캐시 bm-v1.230.0 하나 · activated · controlled
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 메모 '허리 코어 루틴 알려줘 · 반응이 늦어요'(C조) — '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'(detail)과
     '상대 시선·타구음 예측 & 반응 속도'(note)가 복식 로테이션 뒤에 기본 접힘으로 서고,
     펼치면 3단계(급성 완화 → 코어 안정화·회전 균형 → 코트 복귀)·주 3회 40분(6주)·좌우 측면 플랭크·굴곡-회전 지구력 비대칭·
     불규칙(랜덤) 피딩 30→50→70%·플레이 암+라켓각 고정 주시(100~200ms)·타구음 0.3초·오클루전·랜덤 피딩. 제목 동작·드릴 수 = 실제 카드 수
  D) 허리 통증 칩 + 메모 '허리가 아파요 · 반응이 늦어요' — 허리·코어 pain(guarded, 12분 · 급성 완화) ·
     시선·타구음 guarded(제자리 시선 고정·타구음 듣기 60%, 6분)
  E) 메모 '허리가 아프고 다리가 저려요' — 허리·코어 acute(guarded, 0분): 오늘 훈련 중단·병원 진료
  F) SAMPLES — 허리·코어 prevent/detail/load/pain/acute/가드/급수 3단계,
     시선·타구음 base/weak/note/plan × 급수 3 × 가드, DOI·PMID·stats
  G) Day 34 명암 대비 — 라이트(th_def)·다크(th_night) × 새 두 카드 펼침 본문 4.5:1 이상
  H) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  I) 캡처(390 · 320) — live-1226-230-lumbar-open · live-1226-230-gaze-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1230.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1230.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import io
import json
import os
import socketserver
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9043
OUT = os.path.join(ROOT, 'downloads')
PREFIX = 'live-1226-230' if IS_LIVE else 'local-1226-230'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=230' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=230' % PORT)
REPORT = os.path.join(OUT, 'verify-1226-230-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""

HIDE_TEXT_CSS = ("* { color: transparent !important; text-shadow: none !important; "
                 "-webkit-text-fill-color: transparent !important; }\n"
                 "*::before, *::after { color: transparent !important; }\n")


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
  rows.push(D.toRow({ id:'pf_p1226c', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'단식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1226c_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['드라이브'] });
  add(-10, { weakness:['드라이브'] });
  add(-17, { weakness:['풋워크'] });
  add(-24, {}); add(-31, {}); add(-38, {});
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'단식', theme:{ theme: 'th_def' } } }));
  return rows.length;
}
"""

SAMPLES = r"""
() => {
  const AI = BM.ai;
  const mk = (o) => Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5, minutes: 60,
    pain: [], todayPains: [] }, o || {});
  const out = {};
  const l0 = AI.lumbarCoreGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), 'C조');
  out.luPrevent = { on: l0.on, level: l0.level, tier: l0.tier, minutes: l0.minutes, steps: l0.steps.length,
    guarded: l0.guarded, label: l0.label, title: l0.title, names: l0.steps.map(s => s.name),
    hows: l0.steps.map(s => s.how).join(' '), cue: l0.cue.join(' '), line: l0.line };
  const l1 = AI.lumbarCoreGuide(mk({ note: '허리 코어 루틴 알려줘' }), 'C조');
  out.luDetail = { on: l1.on, level: l1.level, tier: l1.tier, minutes: l1.minutes, steps: l1.steps.length,
    guarded: l1.guarded, label: l1.label, advice: l1.advice, brief: l1.brief, why: l1.why,
    names: l1.steps.map(s => s.name) };
  const l2 = AI.lumbarCoreGuide(mk({ note: '허리가 아파요' }), 'C조');
  out.luPain = { level: l2.level, guarded: l2.guarded, minutes: l2.minutes, steps: l2.steps.length,
    label: l2.label, brief: l2.brief, guardLine: l2.guardLine, texts: l2.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const l3 = AI.lumbarCoreGuide(mk({ note: '허리가 아프고 다리가 저려요' }), 'C조');
  out.luAcute = { on: l3.on, level: l3.level, guarded: l3.guarded, minutes: l3.minutes, steps: l3.steps.length,
    label: l3.label, brief: l3.brief, advice: l3.advice, texts: l3.steps.map(s => s.name + ' ' + s.how).join(' '),
    guardLine: l3.guardLine };
  const l4 = AI.lumbarCoreGuide(mk({ cond: 4 }), 'C조');
  out.luGuard = { level: l4.level, guarded: l4.guarded, minutes: l4.minutes, steps: l4.steps.length,
    label: l4.label, guardLine: l4.guardLine, first: l4.steps[0].name,
    texts: l4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const l5 = AI.lumbarCoreGuide(mk({}), '선수부');
  out.luHigh = { tier: l5.tier, tierLabel: l5.tierLabel, minutes: l5.minutes, names: l5.steps.map(s => s.name), cue: l5.cue.join(' ') };
  const l6 = AI.lumbarCoreGuide(mk({}), '초심');
  out.luLow = { tier: l6.tier, tierLabel: l6.tierLabel, minutes: l6.minutes, names: l6.steps.map(s => s.name) };
  const l7 = AI.lumbarCoreGuide(mk({ done: ['스매시'], intensity: 9, minutes: 60 }), 'C조');
  out.luLoad = { level: l7.level, guarded: l7.guarded, minutes: l7.minutes, label: l7.label, brief: l7.brief,
    why: l7.why.join(' '), reason: l7.reason, advice: l7.advice };
  const l8 = AI.lumbarCoreGuide(mk({ note: '회전할 때 한쪽만 안 돼요' }), 'C조');
  out.luImbalance = { level: l8.level, why: l8.why.join(' '), reason: l8.reason };

  const g0 = AI.gazeAnticipationGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조', discipline: '단식' });
  out.gaBase = { on: g0.on, level: g0.level, tier: g0.tier, minutes: g0.minutes, drills: g0.drills.length,
    guarded: g0.guarded, label: g0.label, title: g0.title, reason: g0.reason, sets: g0.drills[0].sets,
    names: g0.drills.map(d => d.name), hows: g0.drills.map(d => d.name + ' ' + d.how).join(' '), cue: g0.cue.join(' ') };
  const g1 = AI.gazeAnticipationGuide(mk({ note: '반응이 늦어요' }), { level: 'C조', discipline: '단식' });
  out.gaNote = { on: g1.on, level: g1.level, tier: g1.tier, minutes: g1.minutes, drills: g1.drills.length,
    guarded: g1.guarded, label: g1.label, brief: g1.brief, why: g1.why, reason: g1.reason, sets: g1.drills[0].sets,
    advice: g1.advice };
  const g2 = AI.gazeAnticipationGuide(mk({ weakness: ['리시브'] }), { level: '초심', discipline: '단식' });
  out.gaLow = { level: g2.level, tier: g2.tier, tierLabel: g2.tierLabel, minutes: g2.minutes, sets: g2.drills[0].sets,
    names: g2.drills.map(d => d.name), hows: g2.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const g3 = AI.gazeAnticipationGuide(mk({ weakness: ['타이밍'] }), { level: '선수부', discipline: '단식' });
  out.gaHigh = { level: g3.level, tier: g3.tier, tierLabel: g3.tierLabel, minutes: g3.minutes, sets: g3.drills[0].sets,
    names: g3.drills.map(d => d.name), hows: g3.drills.map(d => d.name + ' ' + d.how).join(' '), cue: g3.cue.join(' ') };
  const g4 = AI.gazeAnticipationGuide(mk({ weakness: ['리시브'], cond: 4, pain: ['무릎'] }), { level: 'C조', discipline: '단식' });
  out.gaGuard = { level: g4.level, guarded: g4.guarded, drills: g4.drills.length, minutes: g4.minutes,
    sets: g4.drills[0].sets, name: g4.drills[0].name, guardLine: g4.guardLine, line: g4.line, advice: g4.advice };
  const g5 = AI.gazeAnticipationGuide(mk({ plan: '타구음 예측 훈련' }), { level: 'C조', discipline: '단식' });
  out.gaPlan = { level: g5.level, why: g5.why.join(' ') };

  out.sources = { lu: AI.LUMBAR_CORE_LOAD.source, ga: AI.GAZE_ANTICIPATION.source,
    luShort: AI.LUMBAR_CORE_LOAD.sourceShort, gaShort: AI.GAZE_ANTICIPATION.sourceShort };
  out.stats = { lu: AI.LUMBAR_CORE_LOAD_STATS, ga: AI.GAZE_ANTICIPATION_STATS };
  return out;
}
"""

COLLECT_JS = r"""
(sels) => {
  const out = [];
  sels.forEach(sel => {
    const els = document.querySelectorAll(sel);
    let el = null, r = null;
    for (let i = 0; i < els.length; i++) {
      const e = els[i]; const rr = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (rr.width < 1 || rr.height < 1) continue;
      if (rr.top < 0 || rr.bottom > window.innerHeight || rr.left < 0 || rr.right > window.innerWidth) continue;
      el = e; r = rr; break;
    }
    if (!el) { out.push({ sel: sel, missing: true, n: els.length }); return; }
    const cs = getComputedStyle(el);
    let op = 1, p = el;
    while (p && p !== document.body) { op *= parseFloat(getComputedStyle(p).opacity); p = p.parentElement; }
    out.push({ sel: sel, color: cs.color, opacity: op,
      x: r.x, y: r.y, w: r.width, h: r.height,
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) });
  });
  return out;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail != '' else ''), flush=True)


def parse_color(s):
    s = s.strip()
    if s.startswith('color('):
        inner = s[s.index('(') + 1:s.index(')')].replace('/', ' ').split()
        nums = [float(x) for x in inner[1:]]
        r, g, b = [int(round(x * 255)) for x in nums[:3]]
        a = nums[3] if len(nums) > 3 else 1.0
        return (r, g, b, a)
    if s.startswith('rgba'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        return (int(float(nums[0])), int(float(nums[1])), int(float(nums[2])), float(nums[3]) if len(nums) > 3 else 1.0)
    if s.startswith('rgb'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        return (int(float(nums[0])), int(float(nums[1])), int(float(nums[2])), 1.0)
    return (0, 0, 0, 1.0)


def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb):
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])


def ratio_of(fg, bg):
    l1, l2 = lum(fg), lum(bg)
    if l1 < l2:
        l1, l2 = l2, l1
    return (l1 + 0.05) / (l2 + 0.05)


def measure(pg, sels):
    items = pg.evaluate(COLLECT_JS, sels)
    vis = [i for i in items if 'color' in i]
    if not vis:
        return []
    st = pg.add_style_tag(content=HIDE_TEXT_CSS)
    pg.wait_for_timeout(110)
    png = pg.screenshot()
    pg.evaluate("(el) => el.remove()", st)
    img = Image.open(io.BytesIO(png)).convert('RGB')
    W, H = img.size
    scale = W / pg.viewport_size['width']
    out = []
    for it in vis:
        fg = parse_color(it['color'])
        cols = []
        for fx in (0.3, 0.5, 0.7):
            sx = max(0, min(W - 1, int((it['x'] + it['w'] * fx) * scale)))
            sy = max(0, min(H - 1, int((it['y'] + it['h'] / 2) * scale)))
            cols.append(img.getpixel((sx, sy)))
        cols.sort(key=lum)
        bg = cols[1]
        a = fg[3] * it.get('opacity', 1.0)
        fg_eff = (int(round(fg[0] * a + bg[0] * (1 - a))), int(round(fg[1] * a + bg[1] * (1 - a))),
                  int(round(fg[2] * a + bg[2] * (1 - a)))) if a < 1 else (fg[0], fg[1], fg[2])
        out.append({'sel': it['sel'], 'text': it['text'], 'fg': fg_eff, 'bg': bg,
                    'ratio': round(ratio_of(fg_eff, bg), 2)})
    return out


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
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '단식',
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


def set_theme(pg, theme):
    pg.evaluate("""(t) => {
      try { const st = BM.app.ctx.store.state; if (st.me) { st.me.theme = st.me.theme || {}; st.me.theme.theme = t; }
        document.documentElement.setAttribute('data-theme', t); BM.app.repaint(); } catch (e) {}
    }""", theme)
    pg.wait_for_timeout(350)


def card_state(pg):
    return pg.evaluate(r"""() => {
      const st = BM.app.ctx.store.state;
      const an = st.analysis || {};
      const ai = document.querySelector('[data-region="analysis"]');
      const html = ai ? ai.innerHTML : '';
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const lc = document.querySelector('[data-lumbar-core]');
      const ga = document.querySelector('[data-gaze-anticipation]');
      const lcFold = document.querySelector('[data-fold="lumbar-core"]');
      const gaFold = document.querySelector('[data-fold="gaze-anticipation"]');
      const summary = (() => { const s = document.querySelector('[data-fold="ai-detail"] summary'); return s ? s.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (x) => x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        lu: an.lumbarCore ? { on: an.lumbarCore.on, level: an.lumbarCore.level,
          tier: an.lumbarCore.tier, guarded: an.lumbarCore.guarded, minutes: an.lumbarCore.minutes,
          steps: an.lumbarCore.steps ? an.lumbarCore.steps.length : 0 } : null,
        ga: an.gazeAnticipation ? { on: an.gazeAnticipation.on, level: an.gazeAnticipation.level,
          tier: an.gazeAnticipation.tier, guarded: an.gazeAnticipation.guarded,
          minutes: an.gazeAnticipation.minutes, drills: an.gazeAnticipation.drills ? an.gazeAnticipation.drills.length : 0 } : null,
        order: order,
        lcAttr: lc ? lc.getAttribute('data-lumbar-core') : null,
        lcTier: lc ? lc.getAttribute('data-lumbar-core-tier') : null,
        lcGuard: lc ? lc.getAttribute('data-lumbar-core-guard') : null,
        lcFold: lcFold ? { open: lcFold.open, summary: txt(lcFold.querySelector(':scope > summary')), text: txt(lcFold) } : null,
        gaAttr: ga ? ga.getAttribute('data-gaze-anticipation') : null,
        gaTier: ga ? ga.getAttribute('data-gaze-anticipation-tier') : null,
        gaGuard: ga ? ga.getAttribute('data-gaze-anticipation-guard') : null,
        gaFold: gaFold ? { open: gaFold.open, summary: txt(gaFold.querySelector(':scope > summary')), text: txt(gaFold) } : null,
        lcCardText: txt(lc), gaCardText: txt(ga),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin], [data-region="analysis"] .planbox[data-hamstring], [data-region="analysis"] .planbox[data-serve-return-press], [data-region="analysis"] .planbox[data-elbow-lateral], [data-region="analysis"] .planbox[data-net-play-transition], [data-region="analysis"] .planbox[data-wrist-tfcc], [data-region="analysis"] .planbox[data-drop-shot-disguise], [data-region="analysis"] .planbox[data-plantar-fascia], [data-region="analysis"] .planbox[data-doubles-rotation], [data-region="analysis"] .planbox[data-lumbar-core], [data-region="analysis"] .planbox[data-gaze-anticipation]').length
      };
    }""")


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (W, H, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow', user_agent=ANDROID_UA)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::ERR' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=230';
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
        check('%d ⓪ sw.js VERSION = bm-v1.230.0' % W, ver.get('sw') == 'bm-v1.230.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.230.0' % W,
              ver.get('app') == 'v1.230.0' and ver.get('push') == 'v1.230.0' and ver.get('rev') == '1.230.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261226-1(CSS 변경 없음)' % W,
              ver.get('styles') == ['styles.css?v=20261226-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.230.0(227)' % W,
              ver.get('twaName') == '1.230.0' and ver.get('twaCode') == 227,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            swc = {}
            for _ in range(8):
                pg.wait_for_timeout(1500)
                swc = pg.evaluate("""async () => {
                  if (!navigator.serviceWorker) return { na: true };
                  const reg = await navigator.serviceWorker.getRegistration();
                  const keys = await caches.keys();
                  return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
                }""")
                if swc.get('keys') == ['bm-v1.230.0'] and swc.get('controlled'):
                    break
            check('%d ⓪ 서비스워커 캐시가 bm-v1.230.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.230.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        l0 = sm['luPrevent']
        check('%d 허리·코어 기본: prevent · C~B조 · 40분 · 3단계 · 비가드' % W,
              l0['on'] and l0['level'] == 'prevent' and l0['tier'] == 'mid' and l0['minutes'] == 40
              and l0['steps'] == 3 and l0['guarded'] is False
              and l0['title'] == '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'
              and l0['label'] == '3단계 코어 안정화 · 주 3회 40분(6주)', l0)
        check('%d 허리·코어 3단계 이름: 급성 완화 → 코어 안정화·회전 균형 → 코트 복귀' % W,
              all(t in ' '.join(l0['names']) for t in ('1단계 급성 완화', '2단계 코어 안정화·회전 균형', '3단계 코트 복귀')), l0['names'])
        check('%d 허리·코어 핵심: 주 3회 40분·6주 · 좌우 측면 플랭크·굴곡-회전 지구력 · 비대칭 20%% · 랜덤 피딩 30→50→70%%' % W,
              all(t in (' '.join(l0['names']) + ' ' + l0['hows'] + ' ' + l0['cue']) for t in ('주 3회 40분 코어 안정화 + 스트레칭을 6주 병행', '좌·우 측면 플랭크와 좌·우 굴곡-회전 지구력',
                  '20% 넘게 차이 나면 그쪽을 1세트 더', '일반 코어만 반복하지 말고', '불규칙(랜덤) 피딩', '30% → 50% → 70%',
                  '예측 가능한 멀티피드만으로는 경기 때 허리 하중을 대비할 수 없습니다')), l0['hows'][:240])
        check('%d 허리·코어 빨간불: 다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화 → 즉시 중단·병원(정형외과·재활의학과)' % W,
              all(t in (l0['hows'] + ' ' + l0['cue']) for t in ('다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화', '정형외과·재활의학과', '빨간불')), l0['hows'][-240:])
        l1 = sm['luDetail']
        check('%d 허리·코어 키워드: detail · 40분 · 3단계 · 비가드 · 3단계 상세' % W,
              l1['on'] and l1['level'] == 'detail' and l1['guarded'] is False and l1['steps'] == 3
              and l1['minutes'] == 40 and '3단계 상세' in l1['label'] and '허리·코어 상세' in l1['brief']
              and '메모' in ''.join(l1['why']), l1)
        l2 = sm['luPain']
        check('%d 허리·코어 통증: pain · guarded · 12분 · 스매시·점프 스매시·과신전 제외 · 급성 완화 · 3/10' % W,
              l2['level'] == 'pain' and l2['guarded'] is True and l2['minutes'] == 12 and l2['steps'] == 4
              and '허리·코어 통증' in l2['brief'] and '약 12분' in l2['brief']
              and all(t in (l2['guardLine'] + ' ' + l2['texts']) for t in ('스매시', '점프 스매시', '과신전', '급성 완화', '무릎 대고', '3/10', '병원 진료')), l2)
        l3 = sm['luAcute']
        check('%d 허리·코어 급성: acute · guarded · 0분 · 4단계 · 훈련 중단·병원' % W,
              l3['on'] and l3['level'] == 'acute' and l3['guarded'] is True and l3['minutes'] == 0
              and l3['steps'] == 4 and '허리·코어 급성' in l3['brief']
              and all(t in (l3['texts'] + ' ' + l3['advice']) for t in ('중단', '병원', '정형외과·재활의학과', '다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화')), l3)
        l4 = sm['luGuard']
        check('%d 허리·코어 컨디션 4 가드: guarded · 12분 · 4단계 · 강도 60%% · 스매시·과신전 제외' % W,
              l4['level'] == 'prevent' and l4['guarded'] is True and l4['minutes'] == 12 and l4['steps'] == 4
              and '컨디션 4' in l4['guardLine'] and '스매시·과신전' in l4['guardLine'] and '60%' in l4['guardLine']
              and '강도 60%' in l4['texts'], l4)
        l5 = sm['luHigh']
        check('%d 허리·코어 선수부: high · 40분 · 측면 플랭크 45초 × 좌우 3세트 · 굴곡-회전 15회 × 좌우 3세트' % W,
              l5['tier'] == 'high' and l5['tierLabel'] == 'A조~자강·선수부' and l5['minutes'] == 40
              and any('측면 플랭크 45초 × 좌우 3세트' in nm for nm in l5['names'])
              and any('굴곡-회전 15회 × 좌우 3세트' in nm for nm in l5['names'])
              and '마지막 세트에서 약한 쪽이 먼저 무너지는지' in l5['cue'], l5)
        l6 = sm['luLow']
        check('%d 허리·코어 초심: low · 40분 · 측면 플랭크 15초 × 좌우 2세트 · 굴곡-회전 8회 × 좌우 1세트' % W,
              l6['tier'] == 'low' and l6['tierLabel'] == '초심~D조' and l6['minutes'] == 40
              and any('측면 플랭크 15초 × 좌우 2세트' in nm for nm in l6['names'])
              and any('굴곡-회전 8회 × 좌우 1세트' in nm for nm in l6['names']), l6)
        l7 = sm['luLoad']
        check('%d 허리·코어 부하: 스매시 강도 9 → load · 40분 · 부하 주의 · 2단계 코어 안정화' % W,
              l7['level'] == 'load' and l7['guarded'] is False and l7['minutes'] == 40
              and '부하 주의' in l7['label'] and '허리·코어 부하 주의' in l7['brief']
              and '강도 9' in l7['why'] and '2단계 코어 안정화' in l7['advice'], l7)
        l8 = sm['luImbalance']
        check('%d 허리·코어 편측 회전 불균형 신호: load · 회전이 한쪽으로 치우치는 신호' % W,
              l8['level'] == 'load' and '한쪽' in l8['why'] and '회전이 한쪽으로 치우치는 신호' in l8['reason'], l8)

        g0 = sm['gaBase']
        check('%d 시선·타구음 기본: base · C조~B조 · 12분 · 드릴 3 · 비가드' % W,
              g0['on'] and g0['level'] == 'base' and g0['tier'] == 'mid' and g0['minutes'] == 12
              and g0['drills'] == 3 and g0['guarded'] is False
              and g0['title'] == '상대 시선·타구음 예측 & 반응 속도'
              and '기본 예측 가이드' in g0['reason'] and g0['sets'] == '12구 × 3세트', g0)
        check('%d 시선·타구음 핵심: 플레이 암(어깨·팔꿈치·손목)+라켓각 · 임팩트 100~200ms 전 단서 · 타구음 0.3초 · 보조 단서' % W,
              all(t in (g0['hows'] + ' ' + g0['cue']) for t in ('어깨·팔꿈치·손목과 라켓각', '임팩트 100~200ms 전 단서',
                  '약 0.3초 느리지만', '방향·코스 판별 정확도를 높이는 보조 단서', '불규칙(랜덤) 피딩', '40ms → 100ms → 200ms')), g0['cue'][:240])
        g1 = sm['gaNote']
        check('%d 시선·타구음 메모: note · 12분 · 드릴 3 · 비가드 · 12구 × 3세트' % W,
              g1['on'] and g1['level'] == 'note' and g1['tier'] == 'mid' and g1['minutes'] == 12
              and g1['drills'] == 3 and g1['guarded'] is False and g1['sets'] == '12구 × 3세트'
              and '시선·타구음 예측' in g1['brief'] and '메모' in ''.join(g1['why']), g1)
        g2 = sm['gaLow']
        check('%d 시선·타구음 초심: weak · low · 10분 · 10구 × 2세트 · 40ms 오클루전' % W,
              g2['level'] == 'weak' and g2['tier'] == 'low' and g2['tierLabel'] == '초심~D조'
              and g2['minutes'] == 10 and g2['sets'] == '10구 × 2세트'
              and '40ms' in g2['hows'] and '타구음 듣기' in g2['hows'], g2)
        g3 = sm['gaHigh']
        check('%d 시선·타구음 선수부: weak · high · 15분 · 15구 × 3세트 · 200ms · 랜덤 50→70%% · 인게임/서브 구분' % W,
              g3['level'] == 'weak' and g3['tier'] == 'high' and g3['tierLabel'] == 'A조~자강·선수부'
              and g3['minutes'] == 15 and g3['sets'] == '15구 × 3세트'
              and all(t in g3['hows'] for t in ('200ms', '50% → 70%', '인게임 스트로크와 서브', '방향은 물론 길이')), g3['hows'][:240])
        g4 = sm['gaGuard']
        check('%d 시선·타구음 컨디션 4 + 무릎 통증: guarded · 드릴 1 · 6분 · 8구 × 1세트 · 60%%' % W,
              g4['guarded'] is True and g4['drills'] == 1 and g4['minutes'] == 6 and g4['sets'] == '8구 × 1세트'
              and '강도 60%' in g4['name'] and '제자리 시선 고정·타구음 듣기' in g4['name'] and '무릎' in g4['guardLine']
              and '큰 스텝과 랜덤 피딩을 줄이고' in g4['guardLine'] and '제자리에서 어깨·손목·라켓각 고정 주시' in g4['line'], g4)
        g5 = sm['gaPlan']
        check('%d 시선·타구음 훈련계획: plan · why 훈련계획' % W,
              g5['level'] == 'plan' and '훈련계획' in g5['why'], g5)
        src = sm['sources']
        check('%d 출처: 허리·코어 DOI 3 + SciELO PCH35GrCYHVnLZzmzMbgrZq' % W,
              all(d in src['lu'] for d in ('10.9790/6737-1205010612', '10.30827/ijrss.33234',
                  '10.1080/15438627.2025.2596737', '10.1590/1517-8692202329012022_0255'))
              and 'PCH35GrCYHVnLZzmzMbgrZq' in src['lu'], src['lu'][:200])
        check('%d 출처: 시선·타구음 DOI 4 + PMID 25222127' % W,
              all(d in src['ga'] for d in ('10.1016/j.humov.2014.07.002', '10.3390/bs16071203',
                  '10.1177/17479541211046910', '10.1123/jsp.9.4.326')) and '25222127' in src['ga'], src['ga'][:200])
        st = sm['stats']
        check('%d 통계값: 허리·코어 40분·주 3회·6주·12분·3/10·60%%·20%%·8·90·30/50/70·128·60·19·11·DOI 4·SciELO 1 · 시선 10/12/15분·6분·100~200ms·0.3초·40~200ms·16·66·58·55·DOI 4·PMID 1' % W,
              st['lu']['minutes'] == 40 and st['lu']['perWeek'] == 3 and st['lu']['rehabWeeks'] == 6
              and st['lu']['painMinutes'] == 12 and st['lu']['lightMinutes'] == 12 and st['lu']['painSafeMax'] == 3
              and st['lu']['condGuardMax'] == 4 and st['lu']['guardSpeedPct'] == 60 and st['lu']['asymPct'] == 20
              and st['lu']['hardIntensity'] == 8 and st['lu']['longMinutes'] == 90
              and st['lu']['randomFeedPct'] == [30, 50, 70] and st['lu']['nLbp'] == 128 and st['lu']['rctN'] == 60
              and st['lu']['nImu'] == 19 and st['lu']['reviewN'] == 11 and st['lu']['doiCount'] == 4 and st['lu']['scieloCount'] == 1
              and st['lu']['steps'] == 3 and st['lu']['tiers'] == 3
              and st['ga']['minutesLow'] == 10 and st['ga']['minutesMid'] == 12 and st['ga']['minutesHigh'] == 15
              and st['ga']['guardMinutes'] == 6 and st['ga']['cueLeadMsMin'] == 100 and st['ga']['cueLeadMsMax'] == 200
              and st['ga']['auditoryLagSec'] == 0.3 and st['ga']['occlusionMs'] == 40 and st['ga']['occlusionMsMax'] == 200
              and st['ga']['randomFeedPct'] == [30, 50, 70] and st['ga']['condGuardMax'] == 4 and st['ga']['guardSpeedPct'] == 60
              and st['ga']['alderN'] == 16 and st['ga']['lanN'] == 66 and st['ga']['robertsonN'] == 58
              and st['ga']['abernethyN'] == 55 and st['ga']['doiCount'] == 4 and st['ga']['pmidCount'] == 1, st)
        check('%d 화면 문구 안전: p값·DOI·PMID·HDDM·드리프트 없음' % W,
              all(t not in (l0['line'] + l0['cue'] + l2['guardLine'] + l3['advice'] + g0['hows'] + g0['cue'] + g3['cue'])
                  for t in ('p<', 'p <', 'DOI', 'PMID', 'HDDM', '드리프트')), 'ok')

        # ---------- C · 허리·코어 detail + 시선·타구음 note (C조 단식) ----------
        print('  === %d C · 허리·코어 detail + 시선·타구음 note ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '허리 코어 루틴 알려줘 · 반응이 늦어요')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 메모 입력이 초안에 들어갔다' % W, '허리 코어' in gotNote, gotNote)
        check('%d C 허리·코어 카드 켜짐: detail · mid · 40분 · 3단계 · 비가드' % W,
              cs['lu'] and cs['lu']['on'] and cs['lu']['level'] == 'detail'
              and cs['lu']['tier'] == 'mid' and cs['lu']['minutes'] == 40
              and cs['lu']['steps'] == 3 and cs['lu']['guarded'] is False, cs['lu'])
        check('%d C 시선·타구음 카드 켜짐: note · mid · 12분 · 드릴 3 · 비가드' % W,
              cs['ga'] and cs['ga']['on'] and cs['ga']['level'] == 'note'
              and cs['ga']['tier'] == 'mid' and cs['ga']['minutes'] == 12
              and cs['ga']['drills'] == 3 and cs['ga']['guarded'] is False, cs['ga'])
        check('%d C 두 카드 속성: data-lumbar-core=detail · tier=mid · data-gaze-anticipation=note · 기본 접힘' % W,
              cs['lcAttr'] == 'detail' and cs['lcTier'] == 'mid'
              and cs['gaAttr'] == 'note' and cs['gaTier'] == 'mid'
              and cs['lcFold'] and cs['lcFold']['open'] is False
              and cs['gaFold'] and cs['gaFold']['open'] is False,
              {'lc': cs['lcAttr'], 'ga': cs['gaAttr'], 'lcFold': cs['lcFold'] and cs['lcFold']['open'], 'gaFold': cs['gaFold'] and cs['gaFold']['open']})
        check('%d C 허리·코어 접기 요약: 3단계 상세 안내 · 급성 완화 → 코어 안정화·회전 균형 → 코트 복귀 · 주 3회 40분(6주) · C~B조 · 단계 3개' % W,
              cs['lcFold'] and all(t in cs['lcFold']['summary'] for t in ('3단계 상세 안내', '주 3회 40분(6주)', 'C~B조', '단계 3개'))
              and '급성 완화' in cs['lcFold']['summary'], cs['lcFold'] and cs['lcFold']['summary'])
        check('%d C 시선·타구음 접기 요약: 플레이 암 고정 주시 + 타구음 병행 · C조~B조 · 드릴 3개' % W,
              cs['gaFold'] and all(t in cs['gaFold']['summary'] for t in ('플레이 암 고정 주시 + 타구음 병행', 'C조~B조', '드릴 3개')), cs['gaFold'] and cs['gaFold']['summary'])
        check('%d C 최신 카드 순서: doubles-rotation → lumbar-core → gaze-anticipation' % W,
              cs['order'].index('doubles-rotation') >= 0
              and cs['order'].index('lumbar-core') > cs['order'].index('doubles-rotation')
              and cs['order'].index('gaze-anticipation') > cs['order'].index('lumbar-core'),
              cs['order'][-6:])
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
          const f = document.querySelector('[data-fold="lumbar-core"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        lctxt = cs['lcFold']['text'] if cs['lcFold'] else ''
        check('%d C 허리·코어 펼침: 1~3단계·측면 플랭크 30초 × 좌우 3세트·굴곡-회전 12회 × 좌우 2세트·주 3회 40분(6주)·불규칙(랜덤) 피딩 30%% → 50%% → 70%%' % W,
              all(t in lctxt for t in ('1단계 급성 완화', '2단계 코어 안정화·회전 균형', '3단계 코트 복귀', '측면 플랭크 30초 × 좌우 3세트',
                  '굴곡-회전 12회 × 좌우 2세트', '주 3회 40분 코어 안정화 + 스트레칭을 6주 병행', '불규칙(랜덤) 피딩', '30% → 50% → 70%',
                  '좌·우 측면 플랭크와 좌·우 굴곡-회전 지구력', '20% 넘게 차이')), lctxt[:260])
        check('%d C 허리·코어 근거: Satra & Bhurke 2025·Smith 2023·Shaharudin 2025·Feng & Wang 2023·참고 논문' % W,
              all(t in lctxt for t in ('참고 논문', 'Satra & Bhurke 2025', 'Smith 2023', 'Shaharudin 2025', 'Feng & Wang 2023',
                  '128명', '19명', '60명', '불규칙 피딩')), lctxt[-360:])
        check('%d C 허리·코어 빨간불 화면: 다리 저림·방사통·수면 중 통증·앞으로 숙일 때·정형외과·재활의학과' % W,
              all(t in lctxt for t in ('다리 저림', '방사통', '수면 중 통증', '앞으로 숙일 때', '정형외과·재활의학과')), lctxt[-260:])
        check('%d C 시선·타구음 카드도 기본 접힘 유지' % W,
              cs['gaFold'] and cs['gaFold']['open'] is False, cs['gaFold'] and cs['gaFold']['open'])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-lumbar-core]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('lumbar-open')

        sel_lc = ['[data-lumbar-core] .planbox__t', '[data-lumbar-core] .planbox__v',
                  '[data-lumbar-core] .bullets li', '[data-lumbar-core] .planbox__src',
                  '[data-lumbar-core] .fold__sum span']
        sel_ga = ['[data-gaze-anticipation] .planbox__t', '[data-gaze-anticipation] .planbox__v',
                  '[data-gaze-anticipation] .bullets li', '[data-gaze-anticipation] .planbox__src',
                  '[data-gaze-anticipation] .fold__sum span']

        def open_folds():
            pg.evaluate("""() => {
              document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
              ['lumbar-core', 'gaze-anticipation'].forEach(k => {
                const f = document.querySelector('[data-fold="' + k + '"]'); if (f) f.open = true;
              });
            }""")
            pg.wait_for_timeout(400)

        def measure_scrolled(sel):
            pg.evaluate("(s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
            pg.wait_for_timeout(300)
            return measure(pg, [sel])

        # Day 34 대비 — 라이트 테마(허리·코어 카드 펼침 상태)
        rows_l = [('lc', r) for r in measure_scrolled(sel_lc[0])]
        for sel in sel_lc[1:]:
            rows_l += [('lc', r) for r in measure_scrolled(sel)]

        open_folds()
        cs = card_state(pg)
        gatxt = cs['gaFold']['text'] if cs['gaFold'] else ''
        check('%d C 시선·타구음 펼침: 플레이 암(어깨·팔꿈치·손목)·라켓각·임팩트 100~200ms·타구음 0.3초·오클루전·랜덤 피딩' % W,
              all(t in gatxt for t in ('플레이 암 고정 주시', '어깨·팔꿈치·손목과 라켓각', '임팩트 100~200ms 전 단서',
                  '타구음 병행', '약 0.3초 느리지만', '방향·코스 판별 정확도를 높이는 보조 단서', '오클루전 100ms + 랜덤 피딩 30%')), gatxt[:280])
        check('%d C 시선·타구음 근거: Alder 2014·Lan 2026·Robertson 2021·Abernethy & Russell 1987·참고 논문' % W,
              all(t in gatxt for t in ('참고 논문', 'Alder 2014', 'Lan 2026', 'Robertson 2021', 'Abernethy & Russell 1987',
                  '라켓과 손목', '플레이 암', '170~85ms', '약 0.3초', '58명')), gatxt[-360:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 시선·타구음 펼침 후 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 시선·타구음 펼침 후 CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-gaze-anticipation]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('gaze-open')
        for sel in sel_ga:
            rows_l += [('ga', r) for r in measure_scrolled(sel)]
        for lab, r in rows_l:
            check('%d C 명암 대비(라이트) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})

        # Day 34 대비 — 다크 테마 (테마를 바꾸면 접기가 다시 닫히므로 펼침을 다시 연다)
        set_theme(pg, 'th_night')
        open_folds()
        rows_d = []
        for sel in sel_lc:
            rows_d += [('lc', r) for r in measure_scrolled(sel)]
        for sel in sel_ga:
            rows_d += [('ga', r) for r in measure_scrolled(sel)]
        for lab, r in rows_d:
            check('%d C 명암 대비(다크) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})
        set_theme(pg, 'th_def')
        check('%d C 새 카드 대비 항목 수 10개 × 2테마' % W, len(rows_l) >= 10 and len(rows_d) >= 10,
              {'light': len(rows_l), 'dark': len(rows_d)})

        # ---------- D · 허리 통증 칩 + 메모 '허리가 아파요 · 반응이 늦어요' → 두 카드 가드 ----------
        print('  === %d D · 허리·코어 pain + 시선·타구음 가드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="pain"] [data-chip="허리"]')
        pg.wait_for_timeout(300)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '허리가 아파요 · 반응이 늦어요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 허리·코어 카드 켜짐: pain · guarded · 12분 · 4단계' % W,
              cs['lu'] and cs['lu']['on'] and cs['lu']['level'] == 'pain'
              and cs['lu']['guarded'] is True and cs['lu']['minutes'] == 12
              and cs['lu']['steps'] == 4, cs['lu'])
        check('%d D 허리·코어 속성: data-lumbar-core=pain · guard=on · 기본 접힘' % W,
              cs['lcAttr'] == 'pain' and cs['lcGuard'] == 'on'
              and cs['lcFold'] and cs['lcFold']['open'] is False,
              {'attr': cs['lcAttr'], 'guard': cs['lcGuard'], 'fold': cs['lcFold'] and cs['lcFold']['open']})
        check('%d D 허리·코어 접기 요약: 통증 — 급성 완화·가벼운 코어 안정화 · 스매시·점프 스매시·과신전 제외 · 단계 4개' % W,
              cs['lcFold'] and all(t in cs['lcFold']['summary'] for t in ('통증 — 급성 완화·가벼운 코어 안정화', '스매시·점프 스매시·과신전 제외', '단계 4개')),
              cs['lcFold'] and cs['lcFold']['summary'])
        check('%d D 시선·타구음 카드: note · guarded(허리 통증) · 6분 · 드릴 1 · 제자리 시선 고정·타구음 60%%' % W,
              cs['ga'] and cs['ga']['level'] == 'note' and cs['ga']['guarded'] is True
              and cs['ga']['minutes'] == 6 and cs['ga']['drills'] == 1
              and cs['gaGuard'] == 'on', cs['ga'])
        check('%d D 시선·타구음 가드 요약·드릴: 가드 — 제자리 시선 고정·타구음 60%% · 허리 통증 · 큰 스텝·랜덤 피딩' % W,
              cs['gaFold'] and '가드 — 제자리 시선 고정·타구음 60%' in cs['gaFold']['summary']
              and all(t in cs['gaCardText'] for t in ('제자리 시선 고정·타구음 듣기', '강도 60%', '허리 통증', '큰 스텝과 랜덤 피딩을 줄이고')),
              cs['gaCardText'][:260])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="lumbar-core"]'); if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        lctxt = cs['lcFold']['text'] if cs['lcFold'] else ''
        check('%d D 허리·코어 펼침: 스매시·점프 스매시·과신전·급성 완화·무릎 대고·3/10·병원·참고 논문' % W,
              all(t in lctxt for t in ('스매시', '점프 스매시', '과신전', '급성 완화', '무릎 대고', '3/10', '병원', '참고 논문')), lctxt[:260])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])

        # ---------- E · 허리 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 허리 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '허리가 아프고 다리가 저려요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 허리·코어 카드: acute · guarded · 0분 · 4단계' % W,
              cs['lu'] and cs['lu']['on'] and cs['lu']['level'] == 'acute'
              and cs['lu']['guarded'] is True and cs['lu']['minutes'] == 0
              and cs['lu']['steps'] == 4, cs['lu'])
        check('%d E 급성 속성: data-lumbar-core=acute · guard=on' % W,
              cs['lcAttr'] == 'acute' and cs['lcGuard'] == 'on',
              {'attr': cs['lcAttr'], 'guard': cs['lcGuard']})
        check('%d E 급성 본문: 급성 허리 보호 · 오늘 훈련 중단 · 병원 진료 · 정형외과·재활의학과 · 다리 저림·방사통' % W,
              all(t in cs['lcCardText'] for t in ('급성 허리 보호', '오늘 훈련 중단', '병원 진료', '정형외과·재활의학과', '다리 저림·방사통')),
              cs['lcCardText'][:280])
        check('%d E 시선·타구음 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['ga'] and cs['ga']['level'] == 'base'
              and ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d E 기본 카드 순서: 복식 로테이션 뒤에 lumbar-core, 그 뒤 gaze-anticipation' % W,
              cs['order'].index('lumbar-core') > cs['order'].index('doubles-rotation')
              and cs['order'].index('gaze-anticipation') > cs['order'].index('lumbar-core'), cs['order'][-6:])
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

        # ---------- H · 다섯 탭 ----------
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
