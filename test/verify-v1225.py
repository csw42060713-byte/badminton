# -*- coding: utf-8 -*-
"""bm-v1.225.0 — 배드민턴 AI 신규 2종: 손목·TFCC 보호 · 척측 지지 & 전완 안정화 ·
드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.225.0 · app.js/js/push.js v1.225.0 · js/racket3d.js REV 1.225.0
     · styles.css?v=20261224-3 · twa-manifest 1.225.0(222)
     · live: 서비스워커 캐시 bm-v1.225.0 하나 · activated · controlled
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 약점 '드롭' + 메모 '손목 TFCC 루틴 알려줘'(복식 C조) — '손목·TFCC 보호 · 척측 지지 & 전완 안정화'(detail)와
     '드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일'(weak)이 네트 플레이 뒤에 기본 접힘으로 서고,
     펼치면 4주 지지 → 3~4주 DRUJ 동적 안정근 → 4주 협응 재훈련·척측 지지 보조기·0.5~1kg 손목 버티기·
     상지 유연성·평균 4점·1년 내 수술 0건·28%(손목 4%·손 4%) · 어깨 외전·라켓면 각도·300Hz·수직(상하)·
     상체 각도·라켓 헤드·손목 신근. 제목 동작·드릴 수 = 실제 카드 수
  D) 손목 통증 칩 + 약점 '드롭' + 메모 '손목이 뻐근하고 어깨가 아파요' — 손목·TFCC pain(guarded, 8분)·
     드롭샷 위장 guarded(폼 체크 60%, 복식 5분)
  E) 메모 '손목이 욱신거려요' — 손목·TFCC acute(guarded, 0분): 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료
  F) SAMPLES — 손목·TFCC prevent/detail/pain/acute/가드/급수 3분기, 드롭샷 위장 base/weak/note/plan ×
     급수 3 × 단식/복식 × 가드, DOI·PMID·stats
  G) Day 34 명암 대비 — 라이트(th_def)·다크(th_night) × 새 두 카드 펼침 본문 4.5:1 이상
  H) 기존 핵심 버튼 — 다섯 탭 이동 · 일지 저장(저장 후 테스트 기록 삭제 복구)
  I) 캡처(390 · 320) — live-1225-225-wrist-open · live-1225-225-drop-open (카드 펼침)

  실행:
    python3 test/verify-v1225.py local
    python3 test/verify-v1225.py live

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
PORT = 9037
OUT = os.path.join(ROOT, 'downloads')
PREFIX = 'live-1225-225' if IS_LIVE else 'local-1225-225'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=225' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=225' % PORT)
REPORT = os.path.join(OUT, 'verify-1225-225-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1224b', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1224b_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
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
  const w0 = AI.wristTfccGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), 'C조');
  out.wrPrevent = { on: w0.on, level: w0.level, tier: w0.tier, minutes: w0.minutes, steps: w0.steps.length,
    guarded: w0.guarded, label: w0.label, title: w0.title, names: w0.steps.map(s => s.name),
    hows: w0.steps.map(s => s.how).join(' '), cue: w0.cue.join(' '), line: w0.line, sourceShort: w0.sourceShort };
  const w1 = AI.wristTfccGuide(mk({ note: '손목 TFCC 루틴 알려줘' }), 'C조');
  out.wrDetail = { on: w1.on, level: w1.level, tier: w1.tier, minutes: w1.minutes, steps: w1.steps.length,
    guarded: w1.guarded, label: w1.label, first: w1.steps[1].name, advice: w1.advice, why: w1.why };
  const w2 = AI.wristTfccGuide(mk({ note: '손목이 뻐근해요' }), 'C조');
  out.wrPain = { level: w2.level, guarded: w2.guarded, minutes: w2.minutes, steps: w2.steps.length,
    label: w2.label, brief: w2.brief, guardLine: w2.guardLine, texts: w2.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const w3 = AI.wristTfccGuide(mk({ note: '손목이 욱신거려요' }), 'C조');
  out.wrAcute = { on: w3.on, level: w3.level, guarded: w3.guarded, minutes: w3.minutes, steps: w3.steps.length,
    label: w3.label, brief: w3.brief, advice: w3.advice, texts: w3.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const w4 = AI.wristTfccGuide(mk({ cond: 4 }), 'C조');
  out.wrGuard = { level: w4.level, guarded: w4.guarded, minutes: w4.minutes, steps: w4.steps.length,
    label: w4.label, guardLine: w4.guardLine, first: w4.steps[0].name,
    texts: w4.steps.map(s => s.name + ' ' + s.how).join(' ') };
  const w5 = AI.wristTfccGuide(mk({}), '선수부');
  out.wrHigh = { tier: w5.tier, tierLabel: w5.tierLabel, minutes: w5.minutes, names: w5.steps.map(s => s.name),
    cue: w5.cue.join(' ') };
  const w6 = AI.wristTfccGuide(mk({}), '초심');
  out.wrLow = { tier: w6.tier, tierLabel: w6.tierLabel, minutes: w6.minutes, names: w6.steps.map(s => s.name) };

  const d0 = AI.dropShotDisguiseGuide(mk({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조', discipline: '복식' });
  out.dsBase = { on: d0.on, level: d0.level, mode: d0.mode, tier: d0.tier, minutes: d0.minutes,
    drills: d0.drills.length, guarded: d0.guarded, label: d0.label, reason: d0.reason };
  const d1 = AI.dropShotDisguiseGuide(mk({ weakness: ['드롭'] }), { level: 'C조', discipline: '복식' });
  out.dsWeakDoublesMid = { on: d1.on, level: d1.level, mode: d1.mode, tier: d1.tier, minutes: d1.minutes,
    sets: d1.drills[0].sets, drills: d1.drills.length, guarded: d1.guarded, label: d1.label,
    line: d1.line, reason: d1.reason, cue: d1.cue.join(' '), how: d1.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d2 = AI.dropShotDisguiseGuide(mk({ weakness: ['슬라이스'] }), { level: '초심', discipline: '단식' });
  out.dsLowSingles = { level: d2.level, mode: d2.mode, tier: d2.tier, minutes: d2.minutes, sets: d2.drills[0].sets,
    line: d2.line, reason: d2.reason, how: d2.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d3 = AI.dropShotDisguiseGuide(mk({ weakness: ['리버스 슬라이스'] }), { level: '선수부', discipline: '복식' });
  out.dsHigh = { tier: d3.tier, tierLabel: d3.tierLabel, sets: d3.drills[0].sets, line: d3.line, reason: d3.reason,
    cue: d3.cue.join(' '), how: d3.drills.map(d => d.name + ' ' + d.how).join(' ') };
  const d4 = AI.dropShotDisguiseGuide(mk({ weakness: ['드롭'], cond: 4, pain: ['어깨'] }), { level: 'C조', discipline: '복식' });
  out.dsGuard = { guarded: d4.guarded, drills: d4.drills.length, minutes: d4.minutes, sets: d4.drills[0].sets,
    name: d4.drills[0].name, guardLine: d4.guardLine, line: d4.line, advice: d4.advice };
  const d5 = AI.dropShotDisguiseGuide(mk({ plan: '드롭샷 위장 드릴 10분' }), { level: 'C조', discipline: '단식' });
  out.dsPlan = { level: d5.level, why: d5.why.join(' '), mode: d5.mode };
  const d6 = AI.dropShotDisguiseGuide(mk({ note: '리버스 슬라이스가 안 된다' }), { level: 'B조', discipline: '단식' });
  out.dsNote = { level: d6.level, why: d6.why.join(' '), tier: d6.tier, mode: d6.mode };

  out.sources = { wr: AI.WRIST_TFCC_LOAD.source, ds: AI.DROP_SHOT_DISGUISE.source,
    wrShort: AI.WRIST_TFCC_LOAD.sourceShort, dsShort: AI.DROP_SHOT_DISGUISE.sourceShort };
  out.stats = { wr: AI.WRIST_TFCC_LOAD_STATS, ds: AI.DROP_SHOT_DISGUISE_STATS };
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
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise)=/g;
      const order = []; let m; while ((m = rx.exec(html))) order.push(m[1]);
      const wt = document.querySelector('[data-wrist-tfcc]');
      const ds = document.querySelector('[data-drop-shot-disguise]');
      const wtFold = document.querySelector('[data-fold="wrist-tfcc"]');
      const dsFold = document.querySelector('[data-fold="drop-shot-disguise"]');
      const summary = (() => { const s = document.querySelector('[data-fold="ai-detail"] summary'); return s ? s.textContent.replace(/\s+/g, ' ').trim() : ''; })();
      const txt = (x) => x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        wt: an.wristTfcc ? { on: an.wristTfcc.on, level: an.wristTfcc.level,
          tier: an.wristTfcc.tier, guarded: an.wristTfcc.guarded, minutes: an.wristTfcc.minutes,
          steps: an.wristTfcc.steps ? an.wristTfcc.steps.length : 0 } : null,
        ds: an.dropShotDisguise ? { on: an.dropShotDisguise.on, level: an.dropShotDisguise.level,
          tier: an.dropShotDisguise.tier, mode: an.dropShotDisguise.mode, guarded: an.dropShotDisguise.guarded,
          minutes: an.dropShotDisguise.minutes, drills: an.dropShotDisguise.drills ? an.dropShotDisguise.drills.length : 0 } : null,
        order: order,
        wtAttr: wt ? wt.getAttribute('data-wrist-tfcc') : null,
        wtTier: wt ? wt.getAttribute('data-wrist-tfcc-tier') : null,
        wtGuard: wt ? wt.getAttribute('data-wrist-tfcc-guard') : null,
        wtFold: wtFold ? { open: wtFold.open, summary: txt(wtFold.querySelector(':scope > summary')), text: txt(wtFold) } : null,
        dsAttr: ds ? ds.getAttribute('data-drop-shot-disguise') : null,
        dsMode: ds ? ds.getAttribute('data-drop-shot-disguise-mode') : null,
        dsTier: ds ? ds.getAttribute('data-drop-shot-disguise-tier') : null,
        dsGuard: ds ? ds.getAttribute('data-drop-shot-disguise-guard') : null,
        dsFold: dsFold ? { open: dsFold.open, summary: txt(dsFold.querySelector(':scope > summary')), text: txt(dsFold) } : null,
        wtCardText: txt(wt), dsCardText: txt(ds),
        detailSummary: summary,
        cards: document.querySelectorAll('[data-region="analysis"] .planbox[data-pause], [data-region="analysis"] .planbox[data-smash-point], [data-region="analysis"] .planbox[data-landing], [data-region="analysis"] .planbox[data-pushoff], [data-region="analysis"] .planbox[data-serve-return], [data-region="analysis"] .planbox[data-deception], [data-region="analysis"] .planbox[data-backhand], [data-region="analysis"] .planbox[data-split-step], [data-region="analysis"] .planbox[data-lunge], [data-region="analysis"] .planbox[data-rotation], [data-region="analysis"] .planbox[data-net-grip], [data-region="analysis"] .planbox[data-drive-backhand], [data-region="analysis"] .planbox[data-backhand-elbow], [data-region="analysis"] .planbox[data-serve-third-shot], [data-region="analysis"] .planbox[data-ankle-balance], [data-region="analysis"] .planbox[data-drop-clear], [data-region="analysis"] .planbox[data-knee-patellar], [data-region="analysis"] .planbox[data-smash-defense], [data-region="analysis"] .planbox[data-hip-groin], [data-region="analysis"] .planbox[data-hamstring], [data-region="analysis"] .planbox[data-serve-return-press], [data-region="analysis"] .planbox[data-elbow-lateral], [data-region="analysis"] .planbox[data-net-play-transition], [data-region="analysis"] .planbox[data-wrist-tfcc], [data-region="analysis"] .planbox[data-drop-shot-disguise]').length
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
          const q = '?x=225';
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
        check('%d ⓪ sw.js VERSION = bm-v1.225.0' % W, ver.get('sw') == 'bm-v1.225.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.225.0' % W,
              ver.get('app') == 'v1.225.0' and ver.get('push') == 'v1.225.0' and ver.get('rev') == '1.225.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261224-3' % W,
              ver.get('styles') == ['styles.css?v=20261224-3'], ver.get('styles'))
        check('%d ⓪ TWA 1.225.0(222)' % W,
              ver.get('twaName') == '1.225.0' and ver.get('twaCode') == 222,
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
                if swc.get('keys') == ['bm-v1.225.0'] and swc.get('controlled'):
                    break
            check('%d ⓪ 서비스워커 캐시가 bm-v1.225.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.225.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- F · SAMPLES (분기·가드·DOI) ----------
        sm = pg.evaluate(SAMPLES)
        w0 = sm['wrPrevent']
        check('%d 손목·TFCC 기본: prevent · C~B조 · 10분 · 단계 4 · 비가드' % W,
              w0['on'] and w0['level'] == 'prevent' and w0['tier'] == 'mid' and w0['minutes'] == 10
              and w0['steps'] == 4 and w0['guarded'] is False
              and w0['title'] == '손목·TFCC 보호 · 척측 지지 & 전완 안정화'
              and w0['label'] == '4주 지지 → 3~4주 안정화 → 4주 재훈련', w0)
        check('%d 손목·TFCC 예방 4단계: 척측 지지·DRUJ 동적 안정근·상지 유연성·복귀 기준' % W,
              all(t in ' '.join(w0['names']) for t in ('척측 지지 보조기 4주', 'DRUJ 동적 안정근', '상지 유연성', '복귀 기준')), w0['names'])
        check('%d 손목·TFCC 핵심 큐: 척측 지지·DRUJ·상지 유연성·4주 지지→3~4주→4주 협응 재훈련' % W,
              all(t in w0['cue'] for t in ('척측 지지 보조기', 'DRUJ', '상지 유연성', '4주 지지 → 3~4주 DRUJ 동적 안정근 → 4주 협응 재훈련')), w0['cue'][:220])
        w1 = sm['wrDetail']
        check('%d 손목·TFCC 키워드: detail · 12분 · 4단계 · 상세 2단계 0.5~1kg' % W,
              w1['on'] and w1['level'] == 'detail' and w1['guarded'] is False and w1['steps'] == 4
              and w1['minutes'] == 12 and '0.5~1kg' in w1['first'] and '상세' in w1['label'], w1)
        w2 = sm['wrPain']
        check('%d 손목·TFCC 통증: pain · guarded · 8분 · 강한 스매시·백핸드·손목 비틀기·무거운 그립 제외·3/10' % W,
              w2['level'] == 'pain' and w2['guarded'] is True and w2['minutes'] == 8 and w2['steps'] == 4
              and '통증' in w2['brief'] and '가벼운 안정근' in w2['brief']
              and all(t in (w2['guardLine'] + ' ' + w2['texts']) for t in ('강한 스매시', '백핸드 강타', '손목 비틀기', '무거운 그립', '척측 지지', '3/10')), w2)
        w3 = sm['wrAcute']
        check('%d 손목·TFCC 급성: acute · guarded · 0분 · 4단계 · 훈련 중단·정형외과·4주 고정·냉찜질' % W,
              w3['on'] and w3['level'] == 'acute' and w3['guarded'] is True and w3['minutes'] == 0
              and w3['steps'] == 4 and '손목·TFCC 급성' in w3['brief']
              and all(t in (w3['texts'] + ' ' + w3['advice']) for t in ('중단', '정형외과', '4주 고정', '냉찜질')), w3)
        w4 = sm['wrGuard']
        check('%d 손목·TFCC 컨디션 4 가드: guarded · 8분 · 4단계 · 가벼운 안정근 60%%' % W,
              w4['level'] == 'prevent' and w4['guarded'] is True and w4['minutes'] == 8 and w4['steps'] == 4
              and '컨디션 4' in w4['guardLine'] and '강한 스매시' in w4['guardLine'] and '60%' in w4['guardLine']
              and '손목 중립 버티기 5초 × 8회 × 2세트 (강도 60%)' in w4['texts'], w4)
        w5 = sm['wrHigh']
        check('%d 손목·TFCC 선수부: high · 10분 · 1kg 회전 저항·손목 신근 편심' % W,
              w5['tier'] == 'high' and w5['tierLabel'] == 'A조~자강·선수부' and w5['minutes'] == 10
              and any('1kg 손목 버티기' in nm for nm in w5['names']) and '1~1.5kg' in w5['cue'], w5)
        w6 = sm['wrLow']
        check('%d 손목·TFCC 초심: low · 10분 · 맨손·0.5L 물병 5초 × 8회 × 2세트' % W,
              w6['tier'] == 'low' and w6['tierLabel'] == '초심~D조' and w6['minutes'] == 10
              and any('손목 중립 버티기 5초 × 8회 × 2세트' in nm for nm in w6['names']), w6)

        d0 = sm['dsBase']
        check('%d 드롭샷 위장 기본: base · 복식 · 8분 · 드릴 2 · 비가드' % W,
              d0['on'] and d0['level'] == 'base' and d0['mode'] == 'doubles' and d0['minutes'] == 8
              and d0['drills'] == 2 and d0['guarded'] is False
              and '기본 드롭샷 가이드' in d0['reason'], d0)
        d1 = sm['dsWeakDoublesMid']
        check('%d 드롭샷 위장 복식 C조: weak · doubles · mid · 8분 · 10구 × 3세트' % W,
              d1['on'] and d1['level'] == 'weak' and d1['mode'] == 'doubles' and d1['tier'] == 'mid'
              and d1['minutes'] == 8 and d1['sets'] == '10구 × 3세트' and d1['guarded'] is False, d1)
        check('%d 드롭샷 위장 복식 C조 본문: 어깨 외전·스매시·라켓면 각도·수직(상하)·상체 각도·라켓 헤드·손목 신근' % W,
              all(t in (d1['reason'] + ' ' + d1['line'] + ' ' + d1['cue'] + ' ' + d1['how'])
                  for t in ('어깨 외전', '스매시', '라켓면 각도', '수직(상하)', '상체 각도', '라켓 헤드', '손목 신근', '편심')), d1['reason'][:200])
        d2 = sm['dsLowSingles']
        check('%d 드롭샷 위장 단식 초심: singles · low · 10분 · 8개 × 2세트 · 라켓면 각도·손목 힘' % W,
              d2['level'] == 'weak' and d2['mode'] == 'singles' and d2['tier'] == 'low'
              and d2['minutes'] == 10 and d2['sets'] == '8개 × 2세트'
              and all(t in (d2['reason'] + ' ' + d2['line'] + ' ' + d2['how']) for t in ('라켓면 각도', '준비 높이', '상체 각도', '손목 힘을 빼고')), d2)
        d3 = sm['dsHigh']
        check('%d 드롭샷 위장 선수부: high · 12구 × 3세트 · 손목 신근 편심·페이크' % W,
              d3['tier'] == 'high' and d3['tierLabel'] == 'A조~자강·선수부' and d3['sets'] == '12구 × 3세트'
              and all(t in (d3['reason'] + ' ' + d3['line'] + ' ' + d3['cue'] + ' ' + d3['how'])
                      for t in ('손목 신근', '편심', '페이크', '스매시·클리어·드롭')), d3['cue'][:220])
        d4 = sm['dsGuard']
        check('%d 드롭샷 위장 컨디션 4 + 어깨 통증: guarded · 드릴 1 · 5분 · 8개 × 2세트 · 60%%' % W,
              d4['guarded'] is True and d4['drills'] == 1 and d4['minutes'] == 5 and d4['sets'] == '8개 × 2세트'
              and '60%' in d4['name'] and '폼 체크' in d4['name'] and '어깨' in d4['guardLine']
              and '풀파워 스매시' in d4['guardLine'] and '오버헤드 스윙' in d4['guardLine']
              and '12구 × 3세트' not in d4['line'], d4)
        d5 = sm['dsPlan']
        check('%d 드롭샷 위장 훈련계획: plan · 단식 · why 훈련계획' % W,
              d5['level'] == 'plan' and d5['mode'] == 'singles' and '훈련계획' in d5['why'], d5)
        d6 = sm['dsNote']
        check('%d 드롭샷 위장 메모: note · B조 mid · 단식 · why 메모' % W,
              d6['level'] == 'note' and d6['tier'] == 'mid' and d6['mode'] == 'singles'
              and '메모' in d6['why'], d6)
        src = sm['sources']
        check('%d 출처: 손목 DOI 3 + PMID 30676202 · 드롭샷 DOI 2 + ISBS 2' % W,
              all(d in src['wr'] for d in ('10.1123/jsr.2018-0095', '10.1142/s2424835526500451', '10.12691/ajssm-7-1-3'))
              and '30676202' in src['wr']
              and all(d in src['ds'] for d in ('10.5103/kjsb.2005.15.1.221', '10.5297/ser.1304.006')), {'wr': src['wr'][:160], 'ds': src['ds'][:160]})
        st = sm['stats']
        check('%d 통계값: 4주/3~4주/4주·평균 4점·수술 0건·28%%·손목 4%%·손 4%% · 8명·300Hz·DOI 2·ISBS 2' % W,
              st['wr']['braceWeeks'] == 4 and st['wr']['drujWeeksMin'] == 3 and st['wr']['drujWeeksMax'] == 4
              and st['wr']['neuromuscWeeks'] == 4 and st['wr']['nprsDrop'] == 4 and st['wr']['surgeryCases'] == 0
              and st['wr']['upperLimbTendinopathyPct'] == 28 and st['wr']['wristPct'] == 4 and st['wr']['handPct'] == 4
              and st['wr']['doiCount'] == 3 and st['wr']['pmidCount'] == 1
              and st['ds']['eliteN'] == 8 and st['ds']['samplingHz'] == 300
              and st['ds']['doiCount'] == 2 and st['ds']['isbsCount'] == 2
              and st['ds']['minutesSingles'] == 10 and st['ds']['minutesDoubles'] == 8, st)

        # ---------- C · 손목·TFCC detail + 드롭샷 위장 weak (드롭 칩 · 복식 C조) ----------
        print('  === %d C · 손목·TFCC detail + 드롭샷 위장 weak ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="드롭"]')
        pg.wait_for_timeout(400)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '손목 TFCC 루틴 알려줘')
        pg.wait_for_timeout(300)
        gotNote = pg.evaluate("() => BM.app.ctx.store.state.drafts.log.note")
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d C 메모 입력이 초안에 들어갔다' % W, '손목 TFCC' in gotNote, gotNote)
        check('%d C 손목·TFCC 카드 켜짐: detail · mid · 12분 · 4단계 · 비가드' % W,
              cs['wt'] and cs['wt']['on'] and cs['wt']['level'] == 'detail'
              and cs['wt']['tier'] == 'mid' and cs['wt']['minutes'] == 12
              and cs['wt']['steps'] == 4 and cs['wt']['guarded'] is False, cs['wt'])
        check('%d C 드롭샷 위장 카드 켜짐: weak · doubles · mid · 8분 · 드릴 2 · 비가드' % W,
              cs['ds'] and cs['ds']['on'] and cs['ds']['level'] == 'weak'
              and cs['ds']['mode'] == 'doubles' and cs['ds']['tier'] == 'mid'
              and cs['ds']['minutes'] == 8 and cs['ds']['drills'] == 2 and cs['ds']['guarded'] is False, cs['ds'])
        check('%d C 두 카드 속성: data-wrist-tfcc=detail · tier=mid · data-drop-shot-disguise=weak · mode=doubles · 기본 접힘' % W,
              cs['wtAttr'] == 'detail' and cs['wtTier'] == 'mid'
              and cs['dsAttr'] == 'weak' and cs['dsMode'] == 'doubles' and cs['dsTier'] == 'mid'
              and cs['wtFold'] and cs['wtFold']['open'] is False
              and cs['dsFold'] and cs['dsFold']['open'] is False,
              {'wt': cs['wtAttr'], 'ds': cs['dsAttr'], 'wtFold': cs['wtFold'] and cs['wtFold']['open'], 'dsFold': cs['dsFold'] and cs['dsFold']['open']})
        check('%d C 손목·TFCC 접기 요약: 상세 안내 · 4주 지지 → 3~4주 안정화 → 4주 재훈련 · C~B조 · 단계 4개' % W,
              cs['wtFold'] and all(t in cs['wtFold']['summary'] for t in ('상세 안내', 'C~B조', '단계 4개')), cs['wtFold'] and cs['wtFold']['summary'])
        check('%d C 드롭샷 위장 접기 요약: 드롭샷·리버스 슬라이스 위장 · C조·B조 · 복식 · 드릴 2개' % W,
              cs['dsFold'] and all(t in cs['dsFold']['summary'] for t in ('드롭샷·리버스 슬라이스 위장', 'C조·B조', '복식', '드릴 2개')), cs['dsFold'] and cs['dsFold']['summary'])
        check('%d C 최신 카드 순서: elbow → net-play → wrist-tfcc · 오늘 약점(드롭) 이름이 제목인 드롭샷 위장 카드는 앞으로' % W,
              cs['order'].index('elbow-lateral') < cs['order'].index('net-play-transition') < cs['order'].index('wrist-tfcc')
              and cs['order'].index('drop-shot-disguise') >= 0
              and cs['order'].index('drop-shot-disguise') < cs['order'].index('wrist-tfcc'),
              cs['order'][:8])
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
          const f = document.querySelector('[data-fold="wrist-tfcc"]');
          if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        wtxt = cs['wtFold']['text'] if cs['wtFold'] else ''
        check('%d C 손목·TFCC 펼침: 0.5~1kg 손목 버티기·회전 저항·상지 유연성·복귀 기준' % W,
              all(t in wtxt for t in ('0.5~1kg', '회전 저항', '손목 신전 3초 내리기 15회', '상지 유연성', '복귀 기준', '4주 지지')), wtxt[:260])
        check('%d C 손목·TFCC 근거: 평균 4점·수술 0건·28%%·손목 4%%·손 4%%·참고 논문·Abdelmegeed·Teh·Senadheera' % W,
              all(t in wtxt for t in ('평균 4점', '수술로 이어진 경우가 없었습니다', '28%(손목 4%·손 4%)', '참고 논문', 'Abdelmegeed 2019', 'Teh 2026', 'Senadheera 2019')), wtxt[-360:])
        check('%d C 드롭샷 위장 카드도 기본 접힘 유지' % W,
              cs['dsFold'] and cs['dsFold']['open'] is False, cs['dsFold'] and cs['dsFold']['open'])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-wrist-tfcc]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('wrist-open')

        sel_wt = ['[data-wrist-tfcc] .planbox__t', '[data-wrist-tfcc] .planbox__v',
                  '[data-wrist-tfcc] .bullets li', '[data-wrist-tfcc] .planbox__src',
                  '[data-wrist-tfcc] .fold__sum span']
        sel_ds = ['[data-drop-shot-disguise] .planbox__t', '[data-drop-shot-disguise] .planbox__v',
                  '[data-drop-shot-disguise] .bullets li', '[data-drop-shot-disguise] .planbox__src',
                  '[data-drop-shot-disguise] .fold__sum span']

        def open_folds():
            pg.evaluate("""() => {
              document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
              ['wrist-tfcc', 'drop-shot-disguise'].forEach(k => {
                const f = document.querySelector('[data-fold="' + k + '"]'); if (f) f.open = true;
              });
            }""")
            pg.wait_for_timeout(400)

        def measure_scrolled(sel):
            pg.evaluate("(s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
            pg.wait_for_timeout(300)
            return measure(pg, [sel])

        # Day 34 대비 — 라이트 테마(wrist 카드 펼침 상태)
        rows_l = [('wrist', r) for r in measure_scrolled(sel_wt[0])]
        for sel in sel_wt[1:]:
            rows_l += [('wrist', r) for r in measure_scrolled(sel)]

        open_folds()
        cs = card_state(pg)
        dtxt = cs['dsFold']['text'] if cs['dsFold'] else ''
        check('%d C 드롭샷 위장 펼침: 어깨 외전·스매시·준비 높이·상체 각도·10구 × 3세트' % W,
              all(t in dtxt for t in ('어깨 외전', '스매시', '준비 높이', '상체 각도', '10구 × 3세트', '라켓면 각도')), dtxt[:280])
        check('%d C 드롭샷 위장 근거: 엘리트 남자 8명·300Hz·한국운동역학회지 2005·수직(상하)·손목 신근·참고 논문' % W,
              all(t in dtxt for t in ('엘리트 남자 8명', '300Hz', '한국운동역학회지 2005', '수직(상하)', '상체 각도', '라켓 헤드', '손목 신근', '참고 논문', 'Liao 2014', 'Chen & Ku 2011', 'Tsai 2000')), dtxt[-360:])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d C 드롭샷 위장 펼침 후 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 드롭샷 위장 펼침 후 CSP 위반 0' % W, len(csp) == 0, csp[:5])
        pg.evaluate("""() => {
          const x = document.querySelector('[data-drop-shot-disguise]');
          if (x) x.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -70);
        }""")
        pg.wait_for_timeout(500)
        shot('drop-open')
        for sel in sel_ds:
            rows_l += [('drop', r) for r in measure_scrolled(sel)]
        for lab, r in rows_l:
            check('%d C 명암 대비(라이트) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})

        # Day 34 대비 — 다크 테마 (테마를 바꾸면 접기가 다시 닫히므로 펼침을 다시 연다)
        set_theme(pg, 'th_night')
        open_folds()
        rows_d = []
        for sel in sel_wt:
            rows_d += [('wrist', r) for r in measure_scrolled(sel)]
        for sel in sel_ds:
            rows_d += [('drop', r) for r in measure_scrolled(sel)]
        for lab, r in rows_d:
            check('%d C 명암 대비(다크) %s %s %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})
        set_theme(pg, 'th_def')
        check('%d C 새 카드 대비 항목 수 10개 × 2테마' % W, len(rows_l) >= 10 and len(rows_d) >= 10,
              {'light': len(rows_l), 'dark': len(rows_d)})

        # ---------- D · 손목 통증 칩 + 드롭 약점 + 메모 '손목이 뻐근하고 어깨가 아파요' → 두 카드 가드 ----------
        print('  === %d D · 손목·TFCC pain + 드롭샷 위장 가드 ===' % W, flush=True)
        boot(pg)
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-chipgroup="weakness"] [data-chip="드롭"]')
        pg.wait_for_timeout(300)
        pg.click('[data-chipgroup="pain"] [data-chip="손목"]')
        pg.wait_for_timeout(300)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '손목이 뻐근하고 어깨가 아파요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d D 손목·TFCC 카드 켜짐: pain · guarded · 8분 · 4단계' % W,
              cs['wt'] and cs['wt']['on'] and cs['wt']['level'] == 'pain'
              and cs['wt']['guarded'] is True and cs['wt']['minutes'] == 8
              and cs['wt']['steps'] == 4, cs['wt'])
        check('%d D 손목·TFCC 속성: data-wrist-tfcc=pain · guard=on · 기본 접힘' % W,
              cs['wtAttr'] == 'pain' and cs['wtGuard'] == 'on'
              and cs['wtFold'] and cs['wtFold']['open'] is False,
              {'attr': cs['wtAttr'], 'guard': cs['wtGuard'], 'fold': cs['wtFold'] and cs['wtFold']['open']})
        check('%d D 손목·TFCC 접기 요약: 통증 — 가벼운 안정근·유연성 · 강한 스매시·손목 비틀기 제외 · 단계 4개' % W,
              cs['wtFold'] and all(t in cs['wtFold']['summary'] for t in ('통증 — 가벼운 안정근·유연성', '강한 스매시·손목 비틀기 제외', '단계 4개')),
              cs['wtFold'] and cs['wtFold']['summary'])
        check('%d D 드롭샷 위장 카드: weak · guarded(손목·어깨 통증) · 5분 · 드릴 1 · 폼 체크 60%%' % W,
              cs['ds'] and cs['ds']['level'] == 'weak' and cs['ds']['guarded'] is True
              and cs['ds']['minutes'] == 5 and cs['ds']['drills'] == 1
              and cs['dsGuard'] == 'on', cs['ds'])
        check('%d D 드롭샷 위장 가드 요약·드릴: 가드 — 폼 체크 60%% · 손목 통증 · 풀파워 스매시·오버헤드 스윙' % W,
              cs['dsFold'] and '가드 — 폼 체크 60%' in cs['dsFold']['summary']
              and all(t in cs['dsCardText'] for t in ('폼 체크', '강도 60%', '손목 통증', '풀파워 스매시', '오버헤드 스윙')),
              cs['dsCardText'][:260])
        pg.evaluate("""() => {
          document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
          const f = document.querySelector('[data-fold="wrist-tfcc"]'); if (f) f.open = true;
        }""")
        pg.wait_for_timeout(400)
        cs = card_state(pg)
        wtxt = cs['wtFold']['text'] if cs['wtFold'] else ''
        check('%d D 손목·TFCC 펼침: 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립·3/10·참고 논문' % W,
              all(t in wtxt for t in ('강한 스매시', '백핸드 강타', '손목 비틀기', '무거운 그립', '3/10', '참고 논문')), wtxt[:260])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d D 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])

        # ---------- E · 손목 급성 메모 → acute 가드 + 일지 저장 버튼 ----------
        print('  === %d E · 손목·TFCC 급성 메모 · acute 카드 ===' % W, flush=True)
        boot(pg)
        seedN3 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        pg.click('[data-cond-band="normal"]')
        pg.wait_for_timeout(250)
        pg.click('[data-fold="detail"] summary')
        pg.wait_for_timeout(300)
        pg.fill('[data-fold="detail"] [data-field="note"]', '손목이 욱신거려요')
        pg.wait_for_timeout(300)
        pg.evaluate('() => { const a = BM.app.ctx.store.actions; a.analyze(); BM.app.ctx.refresh(); }')
        pg.wait_for_timeout(500)
        cs = card_state(pg)
        check('%d E 급성 손목 카드: acute · guarded · 0분 · 4단계' % W,
              cs['wt'] and cs['wt']['on'] and cs['wt']['level'] == 'acute'
              and cs['wt']['guarded'] is True and cs['wt']['minutes'] == 0
              and cs['wt']['steps'] == 4, cs['wt'])
        check('%d E 급성 속성: data-wrist-tfcc=acute · guard=on' % W,
              cs['wtAttr'] == 'acute' and cs['wtGuard'] == 'on',
              {'attr': cs['wtAttr'], 'guard': cs['wtGuard']})
        check('%d E 급성 본문: 급성 손목·TFCC 보호 · 오늘 훈련 중단 · 정형외과 진료 · 4주 고정 · 냉찜질' % W,
              all(t in cs['wtCardText'] for t in ('급성 손목·TFCC 보호', '오늘 훈련 중단', '정형외과 진료', '4주 고정', '냉찜질')),
              cs['wtCardText'][:280])
        check('%d E 드롭샷 위장 카드(base)도 함께 서고 제목 숫자 = 실제 카드 수 (%d)' % (W, cs['cards']),
              cs['ds'] and cs['ds']['level'] == 'base'
              and ('동작·드릴 %d' % cs['cards']) in cs['detailSummary'], cs['detailSummary'][:200])
        check('%d E 기본 카드 순서: 네트 플레이 뒤에 wrist-tfcc, 그 뒤 drop-shot-disguise' % W,
              cs['order'].index('wrist-tfcc') > cs['order'].index('net-play-transition')
              and cs['order'].index('drop-shot-disguise') > cs['order'].index('wrist-tfcc'), cs['order'][-6:])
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
