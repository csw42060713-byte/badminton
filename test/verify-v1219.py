# -*- coding: utf-8 -*-
"""bm-v1.219.0 — 배드민턴 AI 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 ·
네트 헤어핀 · 리프트 전환 & 전위 압박 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.219.0 · app.js/js/push.js v1.219.0 · js/racket3d.js REV 1.219.0
     · styles.css?v=20261223-2 · twa-manifest 1.219.0(214)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 약점 '헤어핀' + 메모 '팔꿈치 외측 루틴 알려줘'(복식 C조) — '팔꿈치 외측 보호 · 테니스 엘보 &
     전완 신장성 강화'(detail)와 '네트 헤어핀 · 리프트 전환 & 전위 압박'(weak)이
     서브 리시브 뒤에 기본 접힘으로 서고, 펼치면 신장성 손목 신전 15회 × 3세트 + 3초 내리기·
     그립 두께 점검·밴드·완료한 37명, 리프트 33.5%·타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7%·
     헤어핀/크로스 6.7%·네트 킬 4.6%·8,205·3,137·59.3%·17.2%·9.7%·22%·26%·10~14%·7~11%.
     제목 동작·드릴 수 = 실제 카드 수
  D) 메모 '팔꿈치가 뻐근하고 무릎이 아파요' — 팔꿈치 외측 pain(guarded, 6분)·네트 플레이 guarded
     (제자리 얕은 리프트 60%, 5분)
  E) 메모 '팔꿈치 바깥이 욱신거려요' — 팔꿈치 외측 acute(guarded, 0분): 오늘 훈련 중단·정형외과 진료
  F) SAMPLES — 팔꿈치 외측 prevent/detail/pain/acute/가드/급수 3분기, 네트 플레이 base/weak/note/plan ×
     급수 3 × 단식/복식 × 가드, DOI·PMID·PMC·stats
  G) Day 34 명암 대비 — 라이트(th_def)·다크(th_night) × 새 두 카드 펼침 본문 4.5:1 이상
  H) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  I) 캡처(390 · 320) — live-1223-219-elbow-open · live-1223-219-netplay-open (카드 펼침)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1219.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1219.py live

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
ROOT = '/workspace/work/bm-check'
PORT = 9019
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1223-219' if IS_LIVE else 'local-1223-219'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=219' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=219' % PORT)
REPORT = os.path.join(OUT, 'verify-1223-219-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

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
  rows.push(D.toRow({ id:'pf_p1223', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1223_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['드라이브'] });
  add(-10, { weakness:['드라이브'] });
  add(-17, { weakness:['풋워크'] });
  add(-24, {}); add(-31, {}); add(-38, {});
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
  const e0 = AI.elbowLateralGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), 'C조');
  out.elPrevent = { on: e0.on, level: e0.level, tier: e0.tier, minutes: e0.minutes, steps: e0.steps.length,
    guarded: e0.guarded, label: e0.label, title: e0.title, names: e0.steps.map(s => s.name),
    cue: e0.cue.join(' '), line: e0.line, sourceShort: e0.sourceShort };
  const e1 = AI.elbowLateralGuide(mk({ note: '팔꿈치 외측 루틴 알려줘' }), 'C조');
  out.elDetail = { on: e1.on, level: e1.level, tier: e1.tier, minutes: e1.minutes, steps: e1.steps.length,
    guarded: e1.guarded, label: e1.label, first: e1.steps[0].name, advice: e1.advice, why: e1.why };
  const e2 = AI.elbowLateralGuide(mk({ note: '팔꿈치가 뻐근해요' }), 'C조');
  out.elPain = { level: e2.level, guarded: e2.guarded, minutes: e2.minutes, steps: e2.steps.length,
    label: e2.label, brief: e2.brief, guardLine: e2.guardLine, texts: e2.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const e3 = AI.elbowLateralGuide(mk({ note: '팔꿈치 바깥이 욱신거려요' }), 'C조');
  out.elAcute = { on: e3.on, level: e3.level, guarded: e3.guarded, minutes: e3.minutes, steps: e3.steps.length,
    label: e3.label, brief: e3.brief, advice: e3.advice, texts: e3.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const e4 = AI.elbowLateralGuide(mk({ cond: 4 }), 'C조');
  out.elGuard = { level: e4.level, guarded: e4.guarded, minutes: e4.minutes, steps: e4.steps.length,
    label: e4.label, guardLine: e4.guardLine, first: e4.steps[0].name,
    texts: e4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const e5 = AI.elbowLateralGuide(mk({}), '선수부');
  out.elHigh = { tier: e5.tier, tierLabel: e5.tierLabel, minutes: e5.minutes, names: e5.steps.map(s => s.name),
    cue: e5.cue.join(' ') };
  const e6 = AI.elbowLateralGuide(mk({}), '초심');
  out.elLow = { tier: e6.tier, tierLabel: e6.tierLabel, minutes: e6.minutes, names: e6.steps.map(s => s.name) };

  const n0 = AI.netPlayTransitionGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조', discipline: '복식' });
  out.npBase = { on: n0.on, level: n0.level, mode: n0.mode, tier: n0.tier, minutes: n0.minutes,
    drills: n0.drills.length, guarded: n0.guarded, label: n0.label, reason: n0.reason };
  const n1 = AI.netPlayTransitionGuide(mk({ weakness: ['헤어핀'] }), { level: 'C조', discipline: '복식' });
  out.npWeakDoublesMid = { on: n1.on, level: n1.level, mode: n1.mode, tier: n1.tier, minutes: n1.minutes,
    sets: n1.drills[0].sets, drills: n1.drills.length, guarded: n1.guarded, label: n1.label,
    line: n1.line, reason: n1.reason, cue: n1.cue.join(' '), how: n1.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const n2 = AI.netPlayTransitionGuide(mk({ weakness: ['리프트'] }), { level: '초심', discipline: '단식' });
  out.npLowSingles = { level: n2.level, mode: n2.mode, tier: n2.tier, minutes: n2.minutes, sets: n2.drills[0].sets,
    line: n2.line, how: n2.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const n3 = AI.netPlayTransitionGuide(mk({ weakness: ['전위'] }), { level: '선수부', discipline: '복식' });
  out.npHigh = { tier: n3.tier, sets: n3.drills[0].sets, line: n3.line, reason: n3.reason, cue: n3.cue.join(' '),
    how: n3.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const n4 = AI.netPlayTransitionGuide(mk({ weakness: ['리프트'], cond: 4, pain: ['무릎'] }), { level: 'C조', discipline: '복식' });
  out.npGuard = { guarded: n4.guarded, drills: n4.drills.length, minutes: n4.minutes, sets: n4.drills[0].sets,
    name: n4.drills[0].name, guardLine: n4.guardLine, line: n4.line, advice: n4.advice };
  const n5 = AI.netPlayTransitionGuide(mk({ plan: '네트 전환 드릴 10분' }), { level: 'C조', discipline: '단식' });
  out.npPlan = { level: n5.level, why: n5.why.join(' '), mode: n5.mode };
  const n6 = AI.netPlayTransitionGuide(mk({ note: '네트에서 자꾸 뜬다' }), { level: 'B조', discipline: '단식' });
  out.npNote = { level: n6.level, why: n6.why.join(' '), tier: n6.tier, mode: n6.mode };

  out.sources = { el: AI.ELBOW_LATERAL_LOAD.source, np: AI.NET_PLAY_TRANSITION.source,
    elShort: AI.ELBOW_LATERAL_LOAD.sourceShort, npShort: AI.NET_PLAY_TRANSITION.sourceShort };
  out.stats = { el: AI.ELBOW_LATERAL_LOAD_STATS, np: AI.NET_PLAY_TRANSITION_STATS };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const el = document.querySelector('[data-elbow-lateral]');
      const np = document.querySelector('[data-net-play-transition]');
      const elFold = document.querySelector('[data-fold="elbow-lateral"]');
      const npFold = document.querySelector('[data-fold="net-play-transition"]');
      const summary = (() => { const s = document.querySelector('[data-fold="ai-detail"] summary'); return s ? s.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (x) => x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        el: an.elbowLateral ? { on: an.elbowLateral.on, level: an.elbowLateral.level,
          tier: an.elbowLateral.tier, guarded: an.elbowLateral.guarded, minutes: an.elbowLateral.minutes,
          steps: an.elbowLateral.steps ? an.elbowLateral.steps.length : 0 } : null,
        np: an.netPlayTransition ? { on: an.netPlayTransition.on, level: an.netPlayTransition.level,
          tier: an.netPlayTransition.tier, mode: an.netPlayTransition.mode, guarded: an.netPlayTransition.guarded,
          minutes: an.netPlayTransition.minutes, drills: an.netPlayTransition.drills ? an.netPlayTransition.drills.length : 0 } : null,
        order: order,
        elAttr: el ? el.getAttribute('data-elbow-lateral') : null,
        elTier: el ? el.getAttribute('data-elbow-lateral-tier') : null,
        elGuard: el ? el.getAttribute('data-elbow-lateral-guard') : null,
        elFold: elFold ? { open: elFold.open, summary: txt(elFold.querySelector(':scope > summary')), text: txt(elFold) } : null,
        npAttr: np ? np.getAttribute('data-net-play-transition') : null,
        npMode: np ? np.getAttribute('data-net-play-transition-mode') : null,
        npTier: np ? np.getAttribute('data-net-play-transition-tier') : null,
        npGuard: np ? np.getAttribute('data-net-play-transition-guard') : null,
        npFold: npFold ? { open: npFold.open, summary: txt(npFold.querySelector(':scope > summary')), text: txt(npFold) } : null,
        elCardText: txt(el), npCardText: txt(np),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin], [data-region="analysis"] .planbox[data-hamstring], [data-region="analysis"] .planbox[data-serve-return-press], [data-region="analysis"] .planbox[data-elbow-lateral], [data-region="analysis"] .planbox[data-net-play-transition]').length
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
          const q = '?x=219';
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
        check('%d ⓪ sw.js VERSION = bm-v1.219.0' % W, ver.get('sw') == 'bm-v1.219.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.219.0' % W,
              ver.get('app') == 'v1.219.0' and ver.get('push') == 'v1.219.0' and ver.get('rev') == '1.219.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261223-2' % W,
              ver.get('styles') == ['styles.css?v=20261223-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.219.0(214)' % W,
              ver.get('twaName') == '1.219.0' and ver.get('twaCode') == 214,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.219.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.219.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        e0 = sm['elPrevent']
        check('%d 팔꿈치 외측 기본: prevent · C~B조 · 8분 · 단계 4 · 비가드 · 6주 코스' % W,
              e0['on'] and e0['level'] == 'prevent' and e0['tier'] == 'mid' and e0['minutes'] == 8
              and e0['steps'] == 4 and e0['guarded'] is False and '6주 코스' in e0['label']
              and e0['title'] == '팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화', e0)
        check('%d 팔꿈치 외측 예방 루틴: 신장성 15회 × 3세트·전완 스트레칭·그립 두께·밴드' % W,
              all(any(t in nm for nm in e0['names']) for t in ('신장성 손목 신전 15회 × 3세트 (0.5~1kg)', '전완 손목 굴곡·신전 스트레칭 30초 × 좌우 2세트', '그립 두께 점검', '전완 스트랩·테니스 엘보 밴드 점검')),
              e0['names'])
        check('%d 팔꿈치 외측 핵심 큐: 3초 내리기·6주 매일·그립 두께·밴드 2~3cm·정형외과' % W,
              all(t in e0['cue'] for t in ('3초에 걸쳐 천천히 내리기', '6주 동안 매일', '그립 두께', '2~3cm', '정형외과')),
              e0['cue'][:220])
        e1 = sm['elDetail']
        check('%d 팔꿈치 외측 키워드: detail · 10분 · 4단계 · 상세 1단계 3초 내리기' % W,
              e1['on'] and e1['level'] == 'detail' and e1['guarded'] is False and e1['steps'] == 4
              and e1['minutes'] == 10 and '3초 내리기' in e1['first'] and '상세' in e1['label'], e1)
        e2 = sm['elPain']
        check('%d 팔꿈치 외측 통증: pain · guarded · 6분 · 강한 스매시·백핸드·드라이브 제외·가벼운 신장성·3/10' % W,
              e2['level'] == 'pain' and e2['guarded'] is True and e2['minutes'] == 6 and e2['steps'] == 4
              and '통증' in e2['brief'] and '가벼운 신장성' in e2['brief']
              and all(t in (e2['guardLine'] + ' ' + e2['texts']) for t in ('강한 스매시', '백핸드 강타', '풀파워 드라이브', '가벼운 신장성 손목 신전', '전완 손목 굴곡·신전 스트레칭', '3/10')), e2)
        e3 = sm['elAcute']
        check('%d 팔꿈치 외측 급성: acute · guarded · 0분 · 4단계 · 훈련 중단·정형외과·물건 들기·악력' % W,
              e3['on'] and e3['level'] == 'acute' and e3['guarded'] is True and e3['minutes'] == 0
              and e3['steps'] == 4 and '팔꿈치 외측 급성' in e3['brief']
              and all(t in (e3['texts'] + ' ' + e3['advice']) for t in ('중단', '정형외과', '물건 들기', '악력')), e3)
        e4 = sm['elGuard']
        check('%d 팔꿈치 외측 컨디션 4 가드: guarded · 6분 · 4단계 · 가벼운 신장성 60%%' % W,
              e4['level'] == 'prevent' and e4['guarded'] is True and e4['minutes'] == 6 and e4['steps'] == 4
              and '컨디션 4' in e4['guardLine'] and '강한 스매시' in e4['guardLine'] and '60%' in e4['guardLine']
              and '가벼운 신장성 손목 신전 15회 × 2세트' in e4['texts'] and '15회 × 3세트' not in e4['texts'], e4)
        e5 = sm['elHigh']
        check('%d 팔꿈치 외측 선수부: high · 8분 · 1~1.5kg · 리버스 손목컬' % W,
              e5['tier'] == 'high' and e5['tierLabel'] == 'A조~자강·선수부' and e5['minutes'] == 8
              and any('1~1.5kg' in nm for nm in e5['names']) and '리버스 손목컬' in e5['cue'], e5)
        e6 = sm['elLow']
        check('%d 팔꿈치 외측 초심: low · 8분 · 0.5L 물병 15회 × 2세트' % W,
              e6['tier'] == 'low' and e6['tierLabel'] == '초심~D조' and e6['minutes'] == 8
              and any('신장성 손목 신전 15회 × 2세트 (0.5L 물병)' in nm for nm in e6['names']), e6)

        n0 = sm['npBase']
        check('%d 네트 플레이 기본: base · 복식 · 8분 · 드릴 2 · 비가드' % W,
              n0['on'] and n0['level'] == 'base' and n0['mode'] == 'doubles' and n0['minutes'] == 8
              and n0['drills'] == 2 and n0['guarded'] is False
              and '기본 네트 플레이 가이드' in n0['reason'], n0)
        n1 = sm['npWeakDoublesMid']
        check('%d 네트 플레이 복식 C조: weak · doubles · mid · 8분 · 10개 × 3세트' % W,
              n1['on'] and n1['level'] == 'weak' and n1['mode'] == 'doubles' and n1['tier'] == 'mid'
              and n1['minutes'] == 8 and n1['sets'] == '10개 × 3세트' and n1['guarded'] is False, n1)
        check('%d 네트 플레이 복식 C조 본문: 3분류·33.5%%·20.0%%·16.1%%·14.7%%·8,205·3,137·59.3%%·17.2%%·9.7%%·4구 후위 공격' % W,
              all(t in (n1['line'] + ' ' + n1['reason'] + ' ' + n1['cue'] + ' ' + n1['how'])
                  for t in ('3분류', '능동', '수동', '전환', '33.5%', '20.0%', '16.1%', '14.7%', '8,205', '3,137', '59.3%', '17.2%', '9.7%', '4구 후위 공격')),
              n1['line'][:200])
        n2 = sm['npLowSingles']
        check('%d 네트 플레이 단식 초심: singles · low · 9분 · 8개 × 2세트 · 네트 위 10cm' % W,
              n2['level'] == 'weak' and n2['mode'] == 'singles' and n2['tier'] == 'low'
              and n2['minutes'] == 9 and n2['sets'] == '8개 × 2세트'
              and all(t in (n2['line'] + ' ' + n2['how']) for t in ('네트 위 10cm', '얕은 리프트', '헤어핀')), n2)
        n3 = sm['npHigh']
        check('%d 네트 플레이 선수부: high · 12구 × 3세트 · 6.7%%·4.6%%·22%%·26%%·15%%·10~14%%·7~11%%·303경기' % W,
              n3['tier'] == 'high' and n3['sets'] == '12구 × 3세트'
              and all(t in (n3['reason'] + ' ' + n3['line'] + ' ' + n3['cue'] + ' ' + n3['how'])
                      for t in ('6.7%', '4.6%', '22%', '26%', '15%', '10~14%', '7~11%', '303경기')), n3)
        n4 = sm['npGuard']
        check('%d 네트 플레이 컨디션 4 + 무릎 통증: guarded · 드릴 1 · 5분 · 8개 × 1세트 · 60%%' % W,
              n4['guarded'] is True and n4['drills'] == 1 and n4['minutes'] == 5 and n4['sets'] == '8개 × 1세트'
              and '60%' in n4['name'] and '제자리' in n4['name'] and '무릎' in n4['guardLine']
              and '깊고 무리한 전위 런지' in n4['guardLine'] and '강한 네트 킬' in n4['guardLine']
              and '10개 × 3세트' not in n4['line'], n4)
        n5 = sm['npPlan']
        check('%d 네트 플레이 훈련계획: plan · 단식 · why 훈련계획' % W,
              n5['level'] == 'plan' and n5['mode'] == 'singles' and '훈련계획' in n5['why'], n5)
        n6 = sm['npNote']
        check('%d 네트 플레이 메모: note · B조 mid · 단식 · why 메모' % W,
              n6['level'] == 'note' and n6['tier'] == 'mid' and n6['mode'] == 'singles'
              and '메모' in n6['why'], n6)
        src = sm['sources']
        check('%d 출처: 팔꿈치 DOI 3 + PMID 21496112·23881334·24646202 · 네트 DOI 3 + PMID 39541378·40148361 + PMC 2' % W,
              all(d in src['el'] for d in ('10.1111/j.1600-0838.2011.01317.x', '10.1177/0269215513491974', '10.1111/sms.12204'))
              and all(x in src['el'] for x in ('21496112', '23881334', '24646202'))
              and all(d in src['np'] for d in ('10.62852/css/2026/223', '10.1371/journal.pone.0312801', '10.1038/s41598-025-87610-7'))
              and all(x in src['np'] for x in ('39541378', '40148361', 'PMC11563442', 'PMC11950166')),
              {'el': src['el'][:160], 'np': src['np'][:160]})
        st = sm['stats']
        check('%d 통계값: 42/37/88·p 0.025/0.001/0.035·12/8/334 · 36경기·8,205/3,137·33.5/20.0/16.1/14.7/6.7/4.6·59.3/17.2/9.7·22/26/15·303/153/150' % W,
              st['el']['rctN'] == 42 and st['el']['completedN'] == 37 and st['el']['completedPct'] == 88
              and st['el']['gripP'] == 0.025 and st['el']['extensorP'] == 0.001 and st['el']['casesP'] == 0.035
              and st['el']['reviewStudies'] == 12 and st['el']['reviewRcts'] == 8 and st['el']['reviewN'] == 334
              and st['el']['weeks'] == 6 and st['el']['eccentricReps'] == 15
              and st['np']['matches'] == 36 and st['np']['forecourtShots'] == 8205 and st['np']['midcourtShots'] == 3137
              and st['np']['liftPct'] == 33.5 and st['np']['tightDropPct'] == 20.0 and st['np']['brushDropPct'] == 16.1
              and st['np']['pushPct'] == 14.7 and st['np']['hairpinCrossPct'] == 6.7 and st['np']['netKillPct'] == 4.6
              and st['np']['midBlockPct'] == 59.3 and st['np']['midDrivePct'] == 17.2 and st['np']['midLiftPct'] == 9.7
              and st['np']['lastLiftPct'] == 22 and st['np']['penultLiftPct'] == 26 and st['np']['lastDropPct'] == 15
              and st['np']['netBlockMinPct'] == 10 and st['np']['netBlockMaxPct'] == 14
              and st['np']['netShotMinPct'] == 7 and st['np']['netShotMaxPct'] == 11
              and st['np']['mlMatches'] == 303 and st['np']['mlMenMatches'] == 153 and st['np']['mlWomenMatches'] == 150, st)

        # ---------- C · 팔꿈치 외측 detail + 네트 플레이 weak (헤어핀 칩 · 복식 C조) ----------
        print('  === %d C · 팔꿈치 외측 detail + 네트 플레이 weak ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="헤어핀"]')
        pg.wait_for_timeout(400)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '팔꿈치 외측 루틴 알려줘')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 메모 입력이 초안에 들어갔다' % W, '팔꿈치' in gotNote, gotNote)
        check('%d C 팔꿈치 외측 카드 켜짐: detail · mid · 10분 · 4단계 · 비가드' % W,
              cs['el'] and cs['el']['on'] and cs['el']['level'] == 'detail'
              and cs['el']['tier'] == 'mid' and cs['el']['minutes'] == 10
              and cs['el']['steps'] == 4 and cs['el']['guarded'] is False, cs['el'])
        check('%d C 네트 플레이 카드 켜짐: weak · doubles · mid · 8분 · 드릴 2 · 비가드' % W,
              cs['np'] and cs['np']['on'] and cs['np']['level'] == 'weak'
              and cs['np']['mode'] == 'doubles' and cs['np']['tier'] == 'mid'
              and cs['np']['minutes'] == 8 and cs['np']['drills'] == 2 and cs['np']['guarded'] is False, cs['np'])
        check('%d C 두 카드 속성: data-elbow-lateral=detail · tier=mid · data-net-play-transition=weak · mode=doubles · 기본 접힘' % W,
              cs['elAttr'] == 'detail' and cs['elTier'] == 'mid'
              and cs['npAttr'] == 'weak' and cs['npMode'] == 'doubles' and cs['npTier'] == 'mid'
              and cs['elFold'] and cs['elFold']['open'] is False
              and cs['npFold'] and cs['npFold']['open'] is False,
              {'el': cs['elAttr'], 'np': cs['npAttr'], 'elFold': cs['elFold'] and cs['elFold']['open'], 'npFold': cs['npFold'] and cs['npFold']['open']})
        check('%d C 팔꿈치 외측 접기 요약: 상세 안내 · 6주 코스 · C~B조 · 단계 4개' % W,
              cs['elFold'] and all(t in cs['elFold']['summary'] for t in ('상세 안내', '6주 코스', 'C~B조', '단계 4개')),
              cs['elFold'] and cs['elFold']['summary'])
        check('%d C 네트 플레이 접기 요약: 전위 압박 & 리프트 전환 · C~B조 · 복식 · 드릴 2개' % W,
              cs['npFold'] and all(t in cs['npFold']['summary'] for t in ('전위 압박 & 리프트 전환', 'C~B조', '복식', '드릴 2개')),
              cs['npFold'] and cs['npFold']['summary'])
        # 오늘 고른 약점이 제목인 카드(헤어핀 → net-play-transition)는 12-20 규칙으로 앞으로 올라갑니다.
        # 기본 목록 순서에서는 서브 리시브 → 팔꿈치 외측 → 네트 플레이 (E 시나리오에서 확인).
        check('%d C 카드 순서: elbow-lateral 은 서브 리시브 뒤 · 네트 플레이는 오늘 약점(헤어핀) 카드로 앞에 선다' % W,
              cs['order'].index('elbow-lateral') > cs['order'].index('serve-return-press')
              and cs['order'].index('net-play-transition') < cs['order'].index('landing'), cs['order'])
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
          const f = document.querySelector('[data-fold="elbow-lateral"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        etxt = cs['elFold']['text'] if cs['elFold'] else ''
        check('%d C 팔꿈치 외측 펼침: 3초 내리기·전완 스트레칭·그립 두께·밴드' % W,
              all(t in etxt for t in ('신장성 손목 신전 15회 × 3세트 + 3초 내리기', '전완 손목 굴곡·신전 스트레칭', '그립 두께 점검', '전완 스트랩·테니스 엘보 밴드 점검')),
              etxt[:260])
        check('%d C 팔꿈치 외측 근거: 42명·완료한 37명·무통 악력·12편·334명·그립 두께·참고 논문' % W,
              all(t in etxt for t in ('42명', '완료한 37명', '무통 악력', '손목 신전근력', '12편', '334명', '그립 두께', '참고 논문', 'Söderberg 2011', 'Cullinane 2013', 'Rossi 2014')),
              etxt[-360:])
        check('%d C 네트 플레이 카드도 기본 접힘 유지' % W,
              cs['npFold'] and cs['npFold']['open'] is False, cs['npFold'] and cs['npFold']['open'])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-elbow-lateral]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('elbow-open')

        sel_el = ['[data-elbow-lateral] .planbox__t', '[data-elbow-lateral] .planbox__v',
                  '[data-elbow-lateral] .bullets li', '[data-elbow-lateral] .planbox__src',
                  '[data-elbow-lateral] .fold__sum span']
        sel_np = ['[data-net-play-transition] .planbox__t', '[data-net-play-transition] .planbox__v',
                  '[data-net-play-transition] .bullets li', '[data-net-play-transition] .planbox__src',
                  '[data-net-play-transition] .fold__sum span']

        def open_folds():
            pg.evaluate("""() => {
              document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
              ['elbow-lateral', 'net-play-transition'].forEach(k => {
                const f = document.querySelector('[data-fold="' + k + '"]'); if (f) f.open = true;
              });
            }""")
            pg.wait_for_timeout(400)

        def measure_scrolled(sel):
            pg.evaluate("(s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
            pg.wait_for_timeout(300)
            return measure(pg, [sel])

        # Day 34 대비 — 라이트 테마(elbow 카드 펼침 상태)
        rows_l = [('elbow', r) for r in measure_scrolled(sel_el[0])]
        for sel in sel_el[1:]:
            rows_l += [('elbow', r) for r in measure_scrolled(sel)]

        open_folds()
        cs = card_state(pg)
        ntxt = cs['npFold']['text'] if cs['npFold'] else ''
        check('%d C 네트 플레이 펼침: 능동·수동·전환·타이트 드롭·브러시 드롭·푸시·4구 후위 공격' % W,
              all(t in ntxt for t in ('3분류', '능동', '수동', '전환', '타이트 드롭', '브러시 드롭', '푸시', '4구 후위 공격', '10개 × 3세트')),
              ntxt[:280])
        check('%d C 네트 플레이 근거: 33.5%%·20.0%%·16.1%%·14.7%%·6.7%%·4.6%%·59.3%%·17.2%%·9.7%%·8,205·3,137·303경기·참고 논문' % W,
              all(t in ntxt for t in ('33.5%', '20.0%', '16.1%', '14.7%', '6.7%', '4.6%', '59.3%', '17.2%', '9.7%', '8,205', '3,137', '303경기', '참고 논문', 'Williams 2026', 'Yuan 2024', 'Sheng 2025')),
              ntxt[-360:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 네트 플레이 펼침 후 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 네트 플레이 펼침 후 CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-net-play-transition]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('netplay-open')
        for sel in sel_np:
            rows_l += [('netplay', r) for r in measure_scrolled(sel)]
        for lab, r in rows_l:
            check('%d C 명암 대비(라이트) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})

        # Day 34 대비 — 다크 테마 (테마를 바꾸면 접기가 다시 닫히므로 펼침을 다시 연다)
        set_theme(pg, 'th_night')
        open_folds()
        rows_d = []
        for sel in sel_el:
            rows_d += [('elbow', r) for r in measure_scrolled(sel)]
        for sel in sel_np:
            rows_d += [('netplay', r) for r in measure_scrolled(sel)]
        for lab, r in rows_d:
            check('%d C 명암 대비(다크) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})
        set_theme(pg, 'th_def')
        check('%d C 새 카드 대비 항목 수 10개 × 2테마' % W, len(rows_l) >= 10 and len(rows_d) >= 10,
              {'light': len(rows_l), 'dark': len(rows_d)})

        # ---------- D · 팔꿈치 통증 + 무릎 통증 메모 → pain 가드 + 네트 플레이 guarded ----------
        print('  === %d D · 팔꿈치 외측 pain + 네트 플레이 가드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '팔꿈치가 뻐근하고 무릎이 아파요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 팔꿈치 외측 카드 켜짐: pain · guarded · 6분 · 4단계' % W,
              cs['el'] and cs['el']['on'] and cs['el']['level'] == 'pain'
              and cs['el']['guarded'] is True and cs['el']['minutes'] == 6
              and cs['el']['steps'] == 4, cs['el'])
        check('%d D 팔꿈치 외측 속성: data-elbow-lateral=pain · guard=on · 기본 접힘' % W,
              cs['elAttr'] == 'pain' and cs['elGuard'] == 'on'
              and cs['elFold'] and cs['elFold']['open'] is False,
              {'attr': cs['elAttr'], 'guard': cs['elGuard'], 'fold': cs['elFold'] and cs['elFold']['open']})
        check('%d D 팔꿈치 외측 접기 요약: 통증 — 가벼운 신장성·스트레칭 · 강한 스매시·드라이브 제외 · 단계 4개' % W,
              cs['elFold'] and all(t in cs['elFold']['summary'] for t in ('통증 — 가벼운 신장성·스트레칭', '강한 스매시·드라이브 제외', '단계 4개')),
              cs['elFold'] and cs['elFold']['summary'])
        check('%d D 네트 플레이 카드: base · guarded(무릎 통증) · 5분 · 드릴 1 · 제자리 얕은 리프트 60%%' % W,
              cs['np'] and cs['np']['level'] == 'base' and cs['np']['guarded'] is True
              and cs['np']['minutes'] == 5 and cs['np']['drills'] == 1
              and cs['npGuard'] == 'on', cs['np'])
        check('%d D 네트 플레이 가드 요약·드릴: 제자리 얕은 리프트 · 강도 60%% · 무릎 통증' % W,
              cs['npFold'] and '가드 — 제자리 얕은 리프트' in cs['npFold']['summary']
              and all(t in cs['npCardText'] for t in ('제자리 얕은 리프트만', '강도 60%', '무릎 통증', '깊고 무리한 전위 런지', '강한 네트 킬')),
              cs['npCardText'][:260])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="elbow-lateral"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        etxt = cs['elFold']['text'] if cs['elFold'] else ''
        check('%d D 팔꿈치 외측 펼침: 강한 스매시·백핸드 강타·풀파워 드라이브·가벼운 신장성·3/10' % W,
              all(t in etxt for t in ('강한 스매시', '백핸드 강타', '풀파워 드라이브', '가벼운 신장성 손목 신전', '전완 손목 굴곡·신전 스트레칭', '3/10', '참고 논문')),
              etxt[:260])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])

        # ---------- E · 팔꿈치 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 팔꿈치 외측 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '팔꿈치 바깥이 욱신거려요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 팔꿈치 카드: acute · guarded · 0분 · 4단계' % W,
              cs['el'] and cs['el']['on'] and cs['el']['level'] == 'acute'
              and cs['el']['guarded'] is True and cs['el']['minutes'] == 0
              and cs['el']['steps'] == 4, cs['el'])
        check('%d E 급성 속성: data-elbow-lateral=acute · guard=on' % W,
              cs['elAttr'] == 'acute' and cs['elGuard'] == 'on',
              {'attr': cs['elAttr'], 'guard': cs['elGuard']})
        check('%d E 급성 본문: 급성 외측 팔꿈치 보호 · 오늘 훈련 중단 · 정형외과 진료 · 물건 들기 · 악력' % W,
              all(t in cs['elCardText'] for t in ('급성 외측 팔꿈치 보호', '오늘 훈련 중단', '정형외과 진료', '물건 들기', '악력')),
              cs['elCardText'][:280])
        check('%d E 네트 플레이 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['np'] and cs['np']['level'] == 'base'
              and ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d E 기본 카드 순서: 서브 리시브 뒤에 elbow-lateral, 그 뒤 net-play-transition' % W,
              cs['order'].index('elbow-lateral') > cs['order'].index('serve-return-press')
              and cs['order'].index('net-play-transition') > cs['order'].index('elbow-lateral'), cs['order'])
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
