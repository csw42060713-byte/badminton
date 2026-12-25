# -*- coding: utf-8 -*-
"""bm-v1.228.0 — 배드민턴 AI 신규 2종: 발바닥·족저근막 보호 · 발 아치 & 내재근 강화 ·
복식 로테이션 · 공수 전환 & 전·후위 포지셔닝 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.228.0 · app.js/js/push.js v1.228.0 · js/racket3d.js REV 1.228.0
     · styles.css?v=20261224-3 · twa-manifest 1.228.0(225)
     · live: 서비스워커 캐시 bm-v1.228.0 하나 · activated · controlled
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 메모 '발바닥 아치가 무너져요 · 복식 로테이션'(복식 C조) — '발바닥·족저근막 보호 · 발 아치 & 내재근 강화'(detail)와
     '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝'(note)이 드롭샷 위장 뒤에 기본 접힘으로 서고,
     펼치면 단족근(Short Foot)·발가락 들기 카프레이즈·마사지볼·2주 이상 아침 첫발 통증·보행 파행·심한 부종·
     전위(네트)·후위(공격)·직선 이동 경로·54~90°·0~18°·숏 서브·기습 롱 서브. 제목 동작·드릴 수 = 실제 카드 수
  D) 무릎 통증 칩 + 메모 '발바닥이 아파요 · 복식 로테이션' — 족저근막 pain(guarded, 8분) ·
     복식 로테이션 guarded(제자리 대형 확인 60%, 복식 6분)
  E) 메모 '발바닥이 붓고 욱신거려요' — 족저근막 acute(guarded, 0분): 오늘 훈련 중단·냉찜질·정형외과 진료
  F) SAMPLES — 족저근막 prevent/detail/pain/acute/가드/급수 3분기/레드 플래그,
     복식 로테이션 base/note/weak/plan × 급수 3 × 단식/복식 × 가드, DOI·PMID·stats
  G) Day 34 명암 대비 — 라이트(th_def)·다크(th_night) × 새 두 카드 펼침 본문 4.5:1 이상
  H) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  I) 캡처(390 · 320) — live-1225-228-plantar-open · live-1225-228-doubles-open (카드 펼침)

  실행:
    python3 test/verify-v1228.py local
    python3 test/verify-v1228.py live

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
PORT = 9040
OUT = os.path.join(ROOT, 'downloads')
PREFIX = 'live-1225-228' if IS_LIVE else 'local-1225-228'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=228' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=228' % PORT)
REPORT = os.path.join(OUT, 'verify-1225-228-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1225b', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1225b_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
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
  const p0 = AI.plantarFasciaGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), 'C조');
  out.pfPrevent = { on: p0.on, level: p0.level, tier: p0.tier, minutes: p0.minutes, steps: p0.steps.length,
    guarded: p0.guarded, label: p0.label, title: p0.title, names: p0.steps.map(s => s.name),
    hows: p0.steps.map(s => s.how).join(' '), cue: p0.cue.join(' '), line: p0.line, sourceShort: p0.sourceShort };
  const p1 = AI.plantarFasciaGuide(mk({ note: '발바닥 아치가 무너져요' }), 'C조');
  out.pfDetail = { on: p1.on, level: p1.level, tier: p1.tier, minutes: p1.minutes, steps: p1.steps.length,
    guarded: p1.guarded, label: p1.label, second: p1.steps[1].name, advice: p1.advice, why: p1.why };
  const p2 = AI.plantarFasciaGuide(mk({ note: '발바닥이 아파요' }), 'C조');
  out.pfPain = { level: p2.level, guarded: p2.guarded, minutes: p2.minutes, steps: p2.steps.length,
    label: p2.label, brief: p2.brief, guardLine: p2.guardLine, texts: p2.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const p3 = AI.plantarFasciaGuide(mk({ note: '발바닥이 붓고 욱신거려요' }), 'C조');
  out.pfAcute = { on: p3.on, level: p3.level, guarded: p3.guarded, minutes: p3.minutes, steps: p3.steps.length,
    label: p3.label, brief: p3.brief, advice: p3.advice, texts: p3.steps.map(s => s.name + ' ' + s.how).join(' '),
    guardLine: p3.guardLine };
  const p4 = AI.plantarFasciaGuide(mk({ cond: 4 }), 'C조');
  out.pfGuard = { level: p4.level, guarded: p4.guarded, minutes: p4.minutes, steps: p4.steps.length,
    label: p4.label, guardLine: p4.guardLine, first: p4.steps[0].name,
    texts: p4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const p5 = AI.plantarFasciaGuide(mk({}), '선수부');
  out.pfHigh = { tier: p5.tier, tierLabel: p5.tierLabel, minutes: p5.minutes, names: p5.steps.map(s => s.name),
    cue: p5.cue.join(' ') };
  const p6 = AI.plantarFasciaGuide(mk({}), '초심');
  out.pfLow = { tier: p6.tier, tierLabel: p6.tierLabel, minutes: p6.minutes, names: p6.steps.map(s => s.name) };
  const p7 = AI.plantarFasciaGuide(mk({ note: '2주째 아침 첫발이 아파요' }), 'C조');
  out.pfRed = { level: p7.level, guarded: p7.guarded, why: p7.why.join(' '), guardLine: p7.guardLine, note: p7.note };

  const d0 = AI.doublesRotationGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조', discipline: '복식' });
  out.drBase = { on: d0.on, level: d0.level, mode: d0.mode, tier: d0.tier, minutes: d0.minutes,
    drills: d0.drills.length, guarded: d0.guarded, label: d0.label, reason: d0.reason };
  const d1 = AI.doublesRotationGuide(mk({ note: '복식 로테이션 전환이 늦어요' }), { level: 'C조', discipline: '복식' });
  out.drNoteDoublesMid = { on: d1.on, level: d1.level, mode: d1.mode, tier: d1.tier, minutes: d1.minutes,
    sets: d1.drills[0].sets, drills: d1.drills.length, guarded: d1.guarded, label: d1.label,
    line: d1.line, reason: d1.reason, cue: d1.cue.join(' '), how: d1.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d2 = AI.doublesRotationGuide(mk({ note: '사이드바이사이드가 안 돼요' }), { level: '초심', discipline: '단식' });
  out.drLowSingles = { level: d2.level, mode: d2.mode, tier: d2.tier, minutes: d2.minutes, sets: d2.drills[0].sets,
    line: d2.line, reason: d2.reason, how: d2.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d3 = AI.doublesRotationGuide(mk({ weakness: ['공수 전환'] }), { level: '선수부', discipline: '복식' });
  out.drHighDoubles = { level: d3.level, tier: d3.tier, tierLabel: d3.tierLabel, sets: d3.drills[0].sets,
    line: d3.line, reason: d3.reason, cue: d3.cue.join(' '), how: d3.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d4 = AI.doublesRotationGuide(mk({ weakness: ['복식 로테이션'], cond: 4, pain: ['무릎'] }), { level: 'C조', discipline: '복식' });
  out.drGuard = { guarded: d4.guarded, drills: d4.drills.length, minutes: d4.minutes, sets: d4.drills[0].sets,
    name: d4.drills[0].name, guardLine: d4.guardLine, line: d4.line, advice: d4.advice };
  const d5 = AI.doublesRotationGuide(mk({ plan: '복식 전후진 드릴' }), { level: 'C조', discipline: '단식' });
  out.drPlan = { level: d5.level, why: d5.why.join(' '), mode: d5.mode };

  out.sources = { pf: AI.PLANTAR_FASCIA_LOAD.source, dr: AI.DOUBLES_ROTATION_SHIFT.source,
    pfShort: AI.PLANTAR_FASCIA_LOAD.sourceShort, drShort: AI.DOUBLES_ROTATION_SHIFT.sourceShort };
  out.stats = { pf: AI.PLANTAR_FASCIA_LOAD_STATS, dr: AI.DOUBLES_ROTATION_SHIFT_STATS };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const pf = document.querySelector('[data-plantar-fascia]');
      const dr = document.querySelector('[data-doubles-rotation]');
      const pfFold = document.querySelector('[data-fold="plantar-fascia"]');
      const drFold = document.querySelector('[data-fold="doubles-rotation"]');
      const summary = (() => { const s = document.querySelector('[data-fold="ai-detail"] summary'); return s ? s.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (x) => x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        pf: an.plantarFascia ? { on: an.plantarFascia.on, level: an.plantarFascia.level,
          tier: an.plantarFascia.tier, guarded: an.plantarFascia.guarded, minutes: an.plantarFascia.minutes,
          steps: an.plantarFascia.steps ? an.plantarFascia.steps.length : 0 } : null,
        dr: an.doublesRotation ? { on: an.doublesRotation.on, level: an.doublesRotation.level,
          tier: an.doublesRotation.tier, mode: an.doublesRotation.mode, guarded: an.doublesRotation.guarded,
          minutes: an.doublesRotation.minutes, drills: an.doublesRotation.drills ? an.doublesRotation.drills.length : 0 } : null,
        order: order,
        pfAttr: pf ? pf.getAttribute('data-plantar-fascia') : null,
        pfTier: pf ? pf.getAttribute('data-plantar-fascia-tier') : null,
        pfGuard: pf ? pf.getAttribute('data-plantar-fascia-guard') : null,
        pfFold: pfFold ? { open: pfFold.open, summary: txt(pfFold.querySelector(':scope > summary')), text: txt(pfFold) } : null,
        drAttr: dr ? dr.getAttribute('data-doubles-rotation') : null,
        drMode: dr ? dr.getAttribute('data-doubles-rotation-mode') : null,
        drTier: dr ? dr.getAttribute('data-doubles-rotation-tier') : null,
        drGuard: dr ? dr.getAttribute('data-doubles-rotation-guard') : null,
        drFold: drFold ? { open: drFold.open, summary: txt(drFold.querySelector(':scope > summary')), text: txt(drFold) } : null,
        pfCardText: txt(pf), drCardText: txt(dr),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin], [data-region="analysis"] .planbox[data-hamstring], [data-region="analysis"] .planbox[data-serve-return-press], [data-region="analysis"] .planbox[data-elbow-lateral], [data-region="analysis"] .planbox[data-net-play-transition], [data-region="analysis"] .planbox[data-wrist-tfcc], [data-region="analysis"] .planbox[data-drop-shot-disguise], [data-region="analysis"] .planbox[data-plantar-fascia], [data-region="analysis"] .planbox[data-doubles-rotation]').length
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
          const q = '?x=228';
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
        check('%d ⓪ sw.js VERSION = bm-v1.228.0' % W, ver.get('sw') == 'bm-v1.228.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.228.0' % W,
              ver.get('app') == 'v1.228.0' and ver.get('push') == 'v1.228.0' and ver.get('rev') == '1.228.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261224-3' % W,
              ver.get('styles') == ['styles.css?v=20261224-3'], ver.get('styles'))
        check('%d ⓪ TWA 1.228.0(225)' % W,
              ver.get('twaName') == '1.228.0' and ver.get('twaCode') == 225,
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
                if swc.get('keys') == ['bm-v1.228.0'] and swc.get('controlled'):
                    break
            check('%d ⓪ 서비스워커 캐시가 bm-v1.228.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.228.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        p0 = sm['pfPrevent']
        check('%d 족저근막 기본: prevent · C~B조 · 10분 · 단계 4 · 비가드' % W,
              p0['on'] and p0['level'] == 'prevent' and p0['tier'] == 'mid' and p0['minutes'] == 10
              and p0['steps'] == 4 and p0['guarded'] is False
              and p0['title'] == '발바닥·족저근막 보호 · 발 아치 & 내재근 강화'
              and p0['label'] == '4단계 예방 · 단족근·카프레이즈·마사지볼', p0)
        check('%d 족저근막 예방 4단계: 부하 조절·단족근(Short Foot)·카프레이즈·마사지볼·스트레칭' % W,
              all(t in ' '.join(p0['names']) for t in ('부하 조절', '단족근(Short Foot)', '발가락 들기 카프레이즈', '마사지볼 이완', '종아리·발바닥 스트레칭')), p0['names'])
        check('%d 족저근막 핵심 큐: 단족근·동적 균형·우세/비우세 다리·마사지볼·정형외과' % W,
              all(t in p0['cue'] for t in ('단족근(Short Foot)', '동적 균형', '우세/비우세 다리', '마사지볼', '정형외과')), p0['cue'][:220])
        check('%d 족저근막 레드 플래그: 2주 이상 아침 첫발 통증·보행 파행·심한 부종·정형외과' % W,
              all(t in (p0['hows'] + ' ' + p0['cue']) for t in ('2주 이상 아침 첫발 통증', '보행 파행', '심한 부종', '정형외과 진료')), p0['hows'][:220])
        p1 = sm['pfDetail']
        check('%d 족저근막 키워드: detail · 12분 · 4단계 · 한 발 단족근 5초 × 8회' % W,
              p1['on'] and p1['level'] == 'detail' and p1['guarded'] is False and p1['steps'] == 4
              and p1['minutes'] == 12 and '한 발 단족근 5초 × 8회' in p1['second'] and '상세' in p1['label'], p1)
        p2 = sm['pfPain']
        check('%d 족저근막 통증: pain · guarded · 8분 · 점프 스매시·깊은 런지·연속 스플릿 스텝 제외·3/10' % W,
              p2['level'] == 'pain' and p2['guarded'] is True and p2['minutes'] == 8 and p2['steps'] == 4
              and '통증' in p2['brief'] and '가벼운 단족근' in p2['brief']
              and all(t in (p2['guardLine'] + ' ' + p2['texts']) for t in ('점프 스매시', '깊은 런지', '연속 스플릿 스텝', '마사지볼', '단족근', '3/10')), p2)
        p3 = sm['pfAcute']
        check('%d 족저근막 급성: acute · guarded · 0분 · 4단계 · 훈련 중단·냉찜질·정형외과' % W,
              p3['on'] and p3['level'] == 'acute' and p3['guarded'] is True and p3['minutes'] == 0
              and p3['steps'] == 4 and '족저근막 급성' in p3['brief']
              and all(t in (p3['texts'] + ' ' + p3['advice']) for t in ('중단', '냉찜질', '정형외과', '2주 이상 아침 첫발 통증', '보행 파행', '심한 부종')), p3)
        p4 = sm['pfGuard']
        check('%d 족저근막 컨디션 4 가드: guarded · 8분 · 4단계 · 가벼운 단족근 60%%' % W,
              p4['level'] == 'prevent' and p4['guarded'] is True and p4['minutes'] == 8 and p4['steps'] == 4
              and '컨디션 4' in p4['guardLine'] and '점프 스매시' in p4['guardLine'] and '60%' in p4['guardLine']
              and '앉아서 발 아치 들기 5초 × 8회 × 2세트 (강도 60%)' in p4['texts'], p4)
        p5 = sm['pfHigh']
        check('%d 족저근막 선수부: high · 10분 · 한 발 단족근 10초 × 12회 × 3세트·15회 카프레이즈' % W,
              p5['tier'] == 'high' and p5['tierLabel'] == 'A조~자강·선수부' and p5['minutes'] == 10
              and any('한 발 서서 아치 들기 10초 × 12회 × 3세트' in nm for nm in p5['names'])
              and any('15회 × 3세트' in nm for nm in p5['names']) and '45초 × 3회' in p5['cue'], p5)
        p6 = sm['pfLow']
        check('%d 족저근막 초심: low · 10분 · 앉아서 발 아치 들기 5초 × 8회 × 2세트' % W,
              p6['tier'] == 'low' and p6['tierLabel'] == '초심~D조' and p6['minutes'] == 10
              and any('앉아서 발 아치 들기 5초 × 8회 × 2세트' in nm for nm in p6['names']), p6)
        p7 = sm['pfRed']
        check('%d 족저근막 2주 레드 플래그: pain 이어도 2주 why·정형외과 안내' % W,
              p7['level'] == 'pain' and p7['guarded'] is True and '2주' in p7['why']
              and '2주 이상 아침 첫발 통증' in p7['guardLine'] and '정형외과' in p7['note'], p7)

        d0 = sm['drBase']
        check('%d 복식 로테이션 기본: base · 복식 · 10분 · 드릴 3 · 비가드' % W,
              d0['on'] and d0['level'] == 'base' and d0['mode'] == 'doubles' and d0['minutes'] == 10
              and d0['drills'] == 3 and d0['guarded'] is False
              and '기본 로테이션 가이드' in d0['reason'], d0)
        d1 = sm['drNoteDoublesMid']
        check('%d 복식 로테이션 C조 복식: note · doubles · mid · 10분 · 10구 × 3세트' % W,
              d1['on'] and d1['level'] == 'note' and d1['mode'] == 'doubles' and d1['tier'] == 'mid'
              and d1['minutes'] == 10 and d1['sets'] == '10구 × 3세트' and d1['guarded'] is False, d1)
        check('%d 복식 로테이션 복식 C조 본문: 하향 샷→전·후위·상향 샷→좌·우·사이드바이사이드·직선 이동 경로' % W,
              all(t in (d1['reason'] + ' ' + d1['line'] + ' ' + d1['cue'] + ' ' + d1['how'])
                  for t in ('하향 샷(스매시·드롭)', '상향 샷(리프트·클리어)', '전·후위 공격 대형', '좌·우 수비 대형', '사이드바이사이드', '직선 이동 경로')), d1['reason'][:200])
        d2 = sm['drLowSingles']
        check('%d 복식 로테이션 단식 초심: singles · low · 8분 · 6구 × 2세트 · 앞뒤 전환' % W,
              d2['level'] == 'note' and d2['mode'] == 'singles' and d2['tier'] == 'low'
              and d2['minutes'] == 8 and d2['sets'] == '6구 × 2세트'
              and all(t in (d2['reason'] + ' ' + d2['line'] + ' ' + d2['how']) for t in ('네트 앞으로 들어갔다가', '중앙 복귀')), d2)
        d3 = sm['drHighDoubles']
        check('%d 복식 로테이션 선수부: weak · high · 12구 × 3세트 · 54~90°·0~18°·숏 서브·기습 롱 서브' % W,
              d3['level'] == 'weak' and d3['tier'] == 'high' and d3['tierLabel'] == 'A조~자강·선수부'
              and d3['sets'] == '12구 × 3세트'
              and all(t in (d3['reason'] + ' ' + d3['line'] + ' ' + d3['cue'] + ' ' + d3['how'])
                      for t in ('54~90°', '0~18°', '팀원 상대각', '수직 샷 방향', '하향→공격 대형', '상향→수비 리셋', '숏 서브', '기습 롱 서브')), d3['cue'][:220])
        d4 = sm['drGuard']
        check('%d 복식 로테이션 컨디션 4 + 무릎 통증: guarded · 드릴 1 · 6분 · 4구 × 1세트 · 60%%' % W,
              d4['guarded'] is True and d4['drills'] == 1 and d4['minutes'] == 6 and d4['sets'] == '4구 × 1세트'
              and '강도 60%' in d4['name'] and '제자리 대형 확인' in d4['name'] and '무릎' in d4['guardLine']
              and '깊은 스플릿 스텝' in d4['guardLine'] and '제자리 대형 확인' in d4['guardLine']
              and '10구 × 3세트' not in d4['line'], d4)
        d5 = sm['drPlan']
        check('%d 복식 로테이션 훈련계획: plan · 단식 · why 훈련계획' % W,
              d5['level'] == 'plan' and d5['mode'] == 'singles' and '훈련계획' in d5['why'], d5)
        src = sm['sources']
        check('%d 출처: 족저근막 DOI 4 + PMID 27692740·22715143·23632367' % W,
              all(d in src['pf'] for d in ('10.1016/j.ptsp.2016.08.008', '10.1123/jsr.21.4.327',
                  '10.1016/j.math.2013.02.007', '10.1249/01.mss.0001161220.26940.27'))
              and all(t in src['pf'] for t in ('27692740', '22715143', '23632367')), src['pf'][:200])
        check('%d 출처: 복식 로테이션 DOI 4 + arXiv:2610.14016' % W,
              all(d in src['dr'] for d in ('10.1155/2022/6422442', '10.17509/jpjo.v9i2.71968',
                  '10.48550/arxiv.2610.14016', '10.1088/1742-6596/1744/3/032248'))
              and 'arXiv:2610.14016' in src['dr'], src['dr'][:200])
        st = sm['stats']
        check('%d 통계값: 족저근막 4주/8주·29점·n=33·p<0.001·DOI 4·PMID 3 · 복식 로테이션 54~90°/0~18°·결승 10경기·DOI 4·arXiv 1' % W,
              st['pf']['minutes'] == 10 and st['pf']['detailMinutes'] == 12 and st['pf']['painMinutes'] == 8
              and st['pf']['lightMinutes'] == 8 and st['pf']['painSafeMax'] == 3 and st['pf']['condGuardMax'] == 4
              and st['pf']['guardSpeedPct'] == 60 and st['pf']['redFlagWeeks'] == 2 and st['pf']['rehabWeeks'] == 8
              and st['pf']['rctWeeks'] == 4 and st['pf']['priorRctMonths'] == 3 and st['pf']['ffiGain'] == 29
              and st['pf']['n'] == 33 and st['pf']['pThreshold'] == 0.001 and st['pf']['doiCount'] == 4
              and st['pf']['pmidCount'] == 3 and st['pf']['steps'] == 4 and st['pf']['tiers'] == 3
              and st['dr']['minutesSingles'] == 8 and st['dr']['minutesDoubles'] == 10
              and st['dr']['guardMinutesSingles'] == 5 and st['dr']['guardMinutesDoubles'] == 6
              and st['dr']['traAttackMin'] == 54 and st['dr']['traAttackMax'] == 90
              and st['dr']['traDefenseMin'] == 0 and st['dr']['traDefenseMax'] == 18
              and st['dr']['finalsMatches'] == 10 and st['dr']['doiCount'] == 4 and st['dr']['arxivCount'] == 1
              and st['dr']['tiers'] == 3 and st['dr']['disciplines'] == 2, st)
        check('%d 화면 문구 안전: 족저근막·복식 로테이션 화면 텍스트에 p값·DOI·신경근 없음' % W,
              all(t not in (p0['line'] + p0['cue'] + p2['guardLine'] + p3['advice'] + d1['reason'] + d1['cue'] + d3['cue'])
                  for t in ('p<', 'p <', 'DOI', '신경근', '원심성', '생체역학')), 'ok')

        # ---------- C · 족저근막 detail + 복식 로테이션 note (복식 C조) ----------
        print('  === %d C · 족저근막 detail + 복식 로테이션 note ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '발바닥 아치가 무너져요 · 복식 로테이션')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 메모 입력이 초안에 들어갔다' % W, '발바닥 아치' in gotNote, gotNote)
        check('%d C 족저근막 카드 켜짐: detail · mid · 12분 · 4단계 · 비가드' % W,
              cs['pf'] and cs['pf']['on'] and cs['pf']['level'] == 'detail'
              and cs['pf']['tier'] == 'mid' and cs['pf']['minutes'] == 12
              and cs['pf']['steps'] == 4 and cs['pf']['guarded'] is False, cs['pf'])
        check('%d C 복식 로테이션 카드 켜짐: note · doubles · mid · 10분 · 드릴 3 · 비가드' % W,
              cs['dr'] and cs['dr']['on'] and cs['dr']['level'] == 'note'
              and cs['dr']['mode'] == 'doubles' and cs['dr']['tier'] == 'mid'
              and cs['dr']['minutes'] == 10 and cs['dr']['drills'] == 3 and cs['dr']['guarded'] is False, cs['dr'])
        check('%d C 두 카드 속성: data-plantar-fascia=detail · tier=mid · data-doubles-rotation=note · mode=doubles · 기본 접힘' % W,
              cs['pfAttr'] == 'detail' and cs['pfTier'] == 'mid'
              and cs['drAttr'] == 'note' and cs['drMode'] == 'doubles' and cs['drTier'] == 'mid'
              and cs['pfFold'] and cs['pfFold']['open'] is False
              and cs['drFold'] and cs['drFold']['open'] is False,
              {'pf': cs['pfAttr'], 'dr': cs['drAttr'], 'pfFold': cs['pfFold'] and cs['pfFold']['open'], 'drFold': cs['drFold'] and cs['drFold']['open']})
        check('%d C 족저근막 접기 요약: 상세 안내 · 4주 단족근·아치 → 4주 카프레이즈·스트레칭 · C~B조 · 단계 4개' % W,
              cs['pfFold'] and all(t in cs['pfFold']['summary'] for t in ('상세 안내', '4주 단족근·아치', 'C~B조', '단계 4개')), cs['pfFold'] and cs['pfFold']['summary'])
        check('%d C 복식 로테이션 접기 요약: 공수 전환 & 전·후위 포지셔닝 · C조·B조 · 복식 · 드릴 3개' % W,
              cs['drFold'] and all(t in cs['drFold']['summary'] for t in ('공수 전환 & 전·후위 포지셔닝', 'C조·B조', '복식', '드릴 3개')), cs['drFold'] and cs['drFold']['summary'])
        check('%d C 최신 카드 순서: drop-shot-disguise → plantar-fascia → doubles-rotation' % W,
              cs['order'].index('drop-shot-disguise') >= 0
              and cs['order'].index('plantar-fascia') > cs['order'].index('drop-shot-disguise')
              and cs['order'].index('doubles-rotation') > cs['order'].index('plantar-fascia'),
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
          const f = document.querySelector('[data-fold="plantar-fascia"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        pftxt = cs['pfFold']['text'] if cs['pfFold'] else ''
        check('%d C 족저근막 펼침: 단족근·발가락 들기 카프레이즈·마사지볼·종아리/발바닥 스트레칭' % W,
              all(t in pftxt for t in ('단족근(Short Foot)', '한 발 단족근 5초 × 8회', '발가락 들기 카프레이즈', '마사지볼 이완', '종아리·발바닥 스트레칭', '부하 조절')), pftxt[:260])
        check('%d C 족저근막 근거: 체계적 문헌고찰·3개월 29점·4주 무작위 대조시험·타월 컬·동적 균형·8주 재활·n=33·참고 논문' % W,
              all(t in pftxt for t in ('체계적 문헌고찰', '3개월', '29점', '4주 무작위 대조시험', '타월 컬', '동적 균형', '내측 세로 아치', '8주 재활', 'n=33', '참고 논문', 'Huffer 2016', 'Lynn 2012', 'Mulligan & Cook 2013', 'Xu 2025')), pftxt[-360:])
        check('%d C 족저근막 레드 플래그 화면: 2주 이상 아침 첫발 통증·보행 파행·심한 부종·정형외과' % W,
              all(t in pftxt for t in ('2주 이상 아침 첫발 통증', '보행 파행', '심한 부종', '정형외과')), pftxt[-260:])
        check('%d C 복식 로테이션 카드도 기본 접힘 유지' % W,
              cs['drFold'] and cs['drFold']['open'] is False, cs['drFold'] and cs['drFold']['open'])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-plantar-fascia]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('plantar-open')

        sel_pf = ['[data-plantar-fascia] .planbox__t', '[data-plantar-fascia] .planbox__v',
                  '[data-plantar-fascia] .bullets li', '[data-plantar-fascia] .planbox__src',
                  '[data-plantar-fascia] .fold__sum span']
        sel_dr = ['[data-doubles-rotation] .planbox__t', '[data-doubles-rotation] .planbox__v',
                  '[data-doubles-rotation] .bullets li', '[data-doubles-rotation] .planbox__src',
                  '[data-doubles-rotation] .fold__sum span']

        def open_folds():
            pg.evaluate("""() => {
              document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
              ['plantar-fascia', 'doubles-rotation'].forEach(k => {
                const f = document.querySelector('[data-fold="' + k + '"]'); if (f) f.open = true;
              });
            }""")
            pg.wait_for_timeout(400)

        def measure_scrolled(sel):
            pg.evaluate("(s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
            pg.wait_for_timeout(300)
            return measure(pg, [sel])

        # Day 34 대비 — 라이트 테마(족저근막 카드 펼침 상태)
        rows_l = [('pf', r) for r in measure_scrolled(sel_pf[0])]
        for sel in sel_pf[1:]:
            rows_l += [('pf', r) for r in measure_scrolled(sel)]

        open_folds()
        cs = card_state(pg)
        drtxt = cs['drFold']['text'] if cs['drFold'] else ''
        check('%d C 복식 로테이션 펼침: 전·후위·좌·우·사이드바이사이드·직선 이동 경로·10구 × 3세트' % W,
              all(t in drtxt for t in ('하향 샷', '상향 샷', '전·후위', '좌·우', '사이드바이사이드', '직선 이동 경로', '10구 × 3세트')), drtxt[:280])
        check('%d C 복식 로테이션 근거: 슈퍼시리즈 결승 10경기·54~90°·0~18°·수직 샷 방향·숏 서브·기습 롱 서브·참고 논문' % W,
              all(t in drtxt for t in ('슈퍼시리즈 결승 10경기', '전위(네트)', '후위(공격)', '직선 이동 경로', '54~90°', '0~18°', '수직 샷 방향', '하향 샷→공격 대형', '상향 샷→수비 리셋', '숏 서브', '기습 롱 서브', '참고 논문', 'Xie 2022', 'Kusnaedi 2024', 'Jhang 2026', 'Lei & Yu 2021')), drtxt[-360:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 복식 로테이션 펼침 후 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 복식 로테이션 펼침 후 CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-doubles-rotation]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('doubles-open')
        for sel in sel_dr:
            rows_l += [('dr', r) for r in measure_scrolled(sel)]
        for lab, r in rows_l:
            check('%d C 명암 대비(라이트) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})

        # Day 34 대비 — 다크 테마 (테마를 바꾸면 접기가 다시 닫히므로 펼침을 다시 연다)
        set_theme(pg, 'th_night')
        open_folds()
        rows_d = []
        for sel in sel_pf:
            rows_d += [('pf', r) for r in measure_scrolled(sel)]
        for sel in sel_dr:
            rows_d += [('dr', r) for r in measure_scrolled(sel)]
        for lab, r in rows_d:
            check('%d C 명암 대비(다크) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})
        set_theme(pg, 'th_def')
        check('%d C 새 카드 대비 항목 수 10개 × 2테마' % W, len(rows_l) >= 10 and len(rows_d) >= 10,
              {'light': len(rows_l), 'dark': len(rows_d)})

        # ---------- D · 무릎 통증 + 메모 '발바닥이 아파요 · 복식 로테이션' → 두 카드 가드 ----------
        print('  === %d D · 족저근막 pain + 복식 로테이션 가드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="pain"] [data-chip="무릎"]')
        pg.wait_for_timeout(300)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '발바닥이 아파요 · 복식 로테이션')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 족저근막 카드 켜짐: pain · guarded · 8분 · 4단계' % W,
              cs['pf'] and cs['pf']['on'] and cs['pf']['level'] == 'pain'
              and cs['pf']['guarded'] is True and cs['pf']['minutes'] == 8
              and cs['pf']['steps'] == 4, cs['pf'])
        check('%d D 족저근막 속성: data-plantar-fascia=pain · guard=on · 기본 접힘' % W,
              cs['pfAttr'] == 'pain' and cs['pfGuard'] == 'on'
              and cs['pfFold'] and cs['pfFold']['open'] is False,
              {'attr': cs['pfAttr'], 'guard': cs['pfGuard'], 'fold': cs['pfFold'] and cs['pfFold']['open']})
        check('%d D 족저근막 접기 요약: 통증 — 가벼운 단족근·마사지볼 · 점프 스매시·깊은 런지·연속 스플릿 스텝 제외 · 단계 4개' % W,
              cs['pfFold'] and all(t in cs['pfFold']['summary'] for t in ('통증 — 가벼운 단족근·마사지볼', '점프 스매시·깊은 런지·연속 스플릿 스텝 제외', '단계 4개')),
              cs['pfFold'] and cs['pfFold']['summary'])
        check('%d D 복식 로테이션 카드: note · guarded(무릎 통증) · 6분 · 드릴 1 · 제자리 대형 확인 60%%' % W,
              cs['dr'] and cs['dr']['level'] == 'note' and cs['dr']['guarded'] is True
              and cs['dr']['minutes'] == 6 and cs['dr']['drills'] == 1
              and cs['drGuard'] == 'on', cs['dr'])
        check('%d D 복식 로테이션 가드 요약·드릴: 가드 — 제자리 대형 확인 60%% · 무릎 통증 · 깊은 스플릿 스텝·큰 이동' % W,
              cs['drFold'] and '가드 — 제자리 대형 확인 60%' in cs['drFold']['summary']
              and all(t in cs['drCardText'] for t in ('제자리 대형 확인', '강도 60%', '무릎 통증', '깊은 스플릿 스텝', '큰 이동')),
              cs['drCardText'][:260])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="plantar-fascia"]'); if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        pftxt = cs['pfFold']['text'] if cs['pfFold'] else ''
        check('%d D 족저근막 펼침: 점프 스매시·깊은 런지·연속 스플릿 스텝·마사지볼·3/10·참고 논문' % W,
              all(t in pftxt for t in ('점프 스매시', '깊은 런지', '연속 스플릿 스텝', '마사지볼', '단족근', '3/10', '참고 논문')), pftxt[:260])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])

        # ---------- E · 족저근막 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 족저근막 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '발바닥이 붓고 욱신거려요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 족저근막 카드: acute · guarded · 0분 · 4단계' % W,
              cs['pf'] and cs['pf']['on'] and cs['pf']['level'] == 'acute'
              and cs['pf']['guarded'] is True and cs['pf']['minutes'] == 0
              and cs['pf']['steps'] == 4, cs['pf'])
        check('%d E 급성 속성: data-plantar-fascia=acute · guard=on' % W,
              cs['pfAttr'] == 'acute' and cs['pfGuard'] == 'on',
              {'attr': cs['pfAttr'], 'guard': cs['pfGuard']})
        check('%d E 급성 본문: 급성 족저근막 보호 · 오늘 훈련 중단 · 정형외과 진료 · 냉찜질 · 2주 이상 아침 첫발 통증' % W,
              all(t in cs['pfCardText'] for t in ('급성 족저근막 보호', '오늘 훈련 중단', '정형외과 진료', '냉찜질', '2주 이상 아침 첫발 통증')),
              cs['pfCardText'][:280])
        check('%d E 복식 로테이션 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['dr'] and cs['dr']['level'] == 'base'
              and ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d E 기본 카드 순서: 드롭샷 위장 뒤에 plantar-fascia, 그 뒤 doubles-rotation' % W,
              cs['order'].index('plantar-fascia') > cs['order'].index('drop-shot-disguise')
              and cs['order'].index('doubles-rotation') > cs['order'].index('plantar-fascia'), cs['order'][-6:])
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
