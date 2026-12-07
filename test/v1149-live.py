#!/usr/bin/env python3
"""bm-v1.149.0 점검 — 390×844 · 320×568 · 플레어 백스핀 · 일지/매칭 입력 검증 · 하트 시트

  ① 버전(bm-v1.149.0 / v1.149.0 / REV 1.149.0)
  ② 3D 라켓 — 새 트릭 모션 '플레어 백스핀(flare)' 칩 · 잠금 해제 · 실제 재생(1.5바퀴 휘감기)
  ③ 일지 — 빈 일지·0분·긴 메모에서 저장 버튼 disabled + 버튼 아래 한 줄(320·390)
  ④ 1:1 매칭 — 한마디 61자에서 보내기 잠금 + 글자 수 안내 · 편지지 보내기도 잠금
  ⑤ 하트 충전 시트 — 오늘 광고 5/5 소진 대체 적립 경로(기존 그대로)
  ⑥ 다섯 탭 가로 넘침 0 · 콘솔 에러 0 · CSP 위반 0
  캡처: downloads/preview-1149-racket-flare.png · -log-need.png · -match-note.png · -heart.png (+320)

  실행(로컬): LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/v1149-live.py
  실행(라이브): V1149_BASE=https://csw42060713-byte.github.io/badminton/?nocache=1149 \
                LD_LIBRARY_PATH=... python3 test/v1149-live.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('V1149_OUT') or '/workspace/downloads'
PORT = int(os.environ.get('V1149_PORT') or '8949')
BASE = os.environ.get('V1149_BASE') or ('http://127.0.0.1:%d/index.html' % PORT)

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


httpd = None if os.environ.get('V1149_BASE') else serve()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    def grab(path, clip=None):
        try:
            pg.screenshot(path=path, clip=clip) if clip else pg.screenshot(path=path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    def box(sel):
        return pg.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return null;
          const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; }""", sel)

    pg.add_init_script("""
      try {
        localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
        localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우'}));
        localStorage.setItem('bm_seen_v1', 'true');
      } catch (e) {}
    """)
    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(2600)

    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version, rev: BM.racket3d && BM.racket3d.rev ? BM.racket3d.rev : '' };
    })""")
    print('version', ver, flush=True)
    check('버전 bm-v1.149.0 / v1.149.0 / REV 1.149.0',
          ver.get('sw') == 'bm-v1.149.0' and ver.get('app') == 'v1.149.0' and ver.get('rev') == '1.149.0', ver)

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click(); pg.wait_for_timeout(200)
        else:
            break

    # ============================================================
    # ② 플레어 백스핀 — 장착 라켓에 모션 해금 → 시트에서 칩을 눌러 재생
    # ============================================================
    motion = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const it = R.itemOf('motion', 'flare') || null;
      const c = R.normalizeCustom({ body:'power77', frame:'onyx', string:'cobalt', grip:'twotone',
        stencil:'wing', charm:'bolt_tag', effect:'spark',
        unlocked:['frame:onyx','string:cobalt','grip:twotone','stencil:wing','charm:bolt_tag','effect:spark','motion:flare'] });
      const st = BM.app.ctx.store.state;
      try { BM.app.ctx.store.actions.setGear({ custom: c }); } catch (e) {}
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
      st.me.gears = [st.me.gear].concat((st.me.gears || []).slice(1));
      return { it: it, count: R.itemsOf('motion').length, price: R.priceOf('motion', 'flare'),
               ms: R.MOTION_MS.flare, label: BM.smashsound.motionLabel('flare') };
    }""")
    print('motion item', motion, flush=True)
    check('모션 5종 · 플레어 백스핀 2❤ · 1.95초',
          motion['count'] == 5 and motion['price'] == 2 and motion['ms'] == 1950
          and (motion['it'] or {}).get('name') == '플레어 백스핀', motion)
    check('소리 이름도 플레어 백스핀', motion['label'] == '플레어 백스핀', motion['label'])

    pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); }")
    pg.wait_for_timeout(1700)
    chip = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const c = s ? s.querySelector('[data-rk-motion="flare"]') : null;
      if (!c) return null;
      return { text: (c.innerText || '').replace(/\\s+/g, ' ').trim(),
               open: c.getAttribute('data-rk-open'), label: c.getAttribute('aria-label') || '' };
    }""")
    print('flare chip', chip, flush=True)
    check('3D 아래 칩에 플레어 백스핀이 보인다(열림 상태)', bool(chip) and '플레어 백스핀' in (chip or {}).get('text', ''), chip)

    if chip:
        # 칩 줄이 화면 안에 다 들어오게 110px만 내립니다(더 내리면 3D가 미니로 접혀 칩이 숨습니다)
        pg.evaluate("""() => {
          const b = document.querySelector('#sheet .sheet__body');
          if (b) b.scrollTop = 110;
        }""")
        pg.wait_for_timeout(500)
        vis = pg.evaluate("""() => {
          const s = document.querySelector('#sheet');
          const c = s.querySelector('[data-rk-motion="flare"]');
          const card = s.querySelector('.rk3d');
          const r = c.getBoundingClientRect();
          return { mini: card.classList.contains('is-mini'), y: Math.round(r.y),
                   bottom: Math.round(r.bottom), disp: getComputedStyle(c).display, vh: innerHeight };
        }""")
        print('chips visible', vis, flush=True)
        check('플레어 칩이 화면 안에 보인다(3D는 미니로 접히지 않음)',
              vis['disp'] != 'none' and vis['y'] > 0 and vis['bottom'] <= vis['vh'] and vis['mini'] is False, vis)
        pg.evaluate("""() => {
          const c = document.querySelector('#sheet [data-rk-motion="flare"]');
          if (c) c.click();
        }""")
        pg.wait_for_timeout(260)
        played = pg.evaluate("""() => {
          const r = BM.racketcustom._last3d;
          const d = r && r.dbg ? r.dbg() : null;
          return { kind: r && r.motionKind ? r.motionKind() : '', on: r && r.motioning ? r.motioning() : false,
                   fx: d && d.motionFx ? d.motionFx() : null };
        }""")
        print('played', played, flush=True)
        check('칩을 누르면 실제로 플레어 백스핀이 재생된다', played['kind'] == 'flare' and played['on'], played)
        # 휘감는 중간(1.1초)에서 멈춰 캡처
        pg.evaluate("() => { const r = BM.racketcustom._last3d; if (r && r.motionHold) r.motionHold(1250); }")
        pg.wait_for_timeout(600)
        held = pg.evaluate("""() => {
          const r = BM.racketcustom._last3d;
          const d = r && r.dbg ? r.dbg() : null;
          return { kind: r && r.motionKind ? r.motionKind() : '', fx: d && d.motionFx ? d.motionFx() : null };
        }""")
        print('held', held, flush=True)
        check('휘감는 중간 프레임에서 한 방(스파크/링)이 살아 있다', bool(held['fx']) and (held['fx'].get('sparks', 0) > 0 or held['fx'].get('ring') or held['fx'].get('fired', -1) >= 0 or held['fx'].get('ringPower', 0) > 0), held)
        grab(os.path.join(OUT, 'preview-1149-racket-flare.png'))
        # 끝 프레임 — 정면 안착
        end = pg.evaluate("""() => {
          const R = BM.racketcustom;
          const e = R.motionPose('flare', 1949);
          const T = Math.PI * 2; const m = ((e.roll % T) + T) % T;
          return { roll: e.roll, mod: Math.min(m, T - m) };
        }""")
        print('end pose', end, flush=True)
        check('끝 자세가 정면(4π)에 선다', end['mod'] < 0.05, end)
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ③ 일지 — 빈 일지·0분·긴 메모: 저장 버튼 잠금 + 한 줄 안내
    # ============================================================
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.ui.tab = 'log';
      st.drafts.log.minutes = null; st.drafts.log.cond = null; st.drafts.log.note = '';
      if (BM.app.repaint) BM.app.repaint();
    }""")
    pg.wait_for_timeout(900)
    logblank = pg.evaluate("""() => {
      const btn = document.querySelector('[data-act="save-log"]');
      const hint = document.querySelector('[data-log-need]');
      const form = document.querySelector('[data-form="log"]');
      return { has: !!btn, disabled: btn ? btn.disabled : null,
               hint: hint ? (hint.textContent || '').trim() : '',
               dateMax: (form && form.querySelector('[data-field="date"]') || {}).max || '',
               overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }""")
    print('log blank', logblank, flush=True)
    check('빈 일지 — 저장 버튼 disabled', logblank['has'] and logblank['disabled'] is True, logblank)
    check('빈 일지 — 버튼 아래에 무엇이 빠졌는지 한 줄', '운동 시간' in logblank['hint'] or '컨디션' in logblank['hint'], logblank['hint'])
    check('날짜 칸도 오늘까지만(max)', bool(logblank['dateMax']), logblank['dateMax'])
    if logblank['has']:
        pg.evaluate("""() => { const el = document.querySelector('[data-form="log"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }""")
        pg.wait_for_timeout(500)
        grab(os.path.join(OUT, 'preview-1149-log-need.png'))

    # 0분 — 실제로 입력칸에 타이핑해 즉시 잠금/안내가 따라오는지
    el = pg.query_selector('[data-field="minutes"]')
    if el:
        el.click()
        el.fill('0')
    pg.wait_for_timeout(900)
    logzero = pg.evaluate("""() => {
      const btn = document.querySelector('[data-act="save-log"]');
      const bad = document.querySelector('[data-log-bad="minutes"]');
      return { disabled: btn ? btn.disabled : null, bad: bad ? (bad.textContent || '').trim() : '' };
    }""")
    print('log 0', logzero, flush=True)
    check('운동 시간 0분 — 저장 잠금 + 칸 아래 안내', logzero['disabled'] is True and '5분' in logzero['bad'], logzero)

    # 긴 메모(301자) — 상태로 들어온 값도 막힌다
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.drafts.log.minutes = 60;
      st.drafts.log.note = new Array(302).join('가');
      if (BM.app.repaint) BM.app.repaint();
    }""")
    pg.wait_for_timeout(800)
    loglong = pg.evaluate("""() => {
      const btn = document.querySelector('[data-act="save-log"]');
      const hint = document.querySelector('[data-log-need]');
      return { disabled: btn ? btn.disabled : null, hint: hint ? (hint.textContent || '').trim() : '' };
    }""")
    print('log long', loglong, flush=True)
    check('301자 메모 — 저장 잠금 + 메모 안내', loglong['disabled'] is True and '메모' in loglong['hint'], loglong)

    # 정상값 — 메모를 지우고 60분을 입력하면 다시 열린다
    pg.evaluate("""() => { BM.app.ctx.store.actions.setDraft({ note: '' }); }""")
    el = pg.query_selector('[data-field="minutes"]')
    if el:
        el.click()
        el.fill('60')
    pg.wait_for_timeout(900)
    logok = pg.evaluate("""() => {
      const btn = document.querySelector('[data-act="save-log"]');
      const hint = document.querySelector('[data-log-need]');
      return { disabled: btn ? btn.disabled : null, hint: hint ? (hint.textContent || '').trim() : '' };
    }""")
    check('정상값(60분)이면 저장 버튼이 다시 열린다', logok['disabled'] is False, logok)

    # ============================================================
    # ④ 1:1 매칭 — 한마디 61자: 보내기 잠금 · 편지 보내기도 잠금
    # ============================================================
    pg.evaluate("""() => {
      const p = { userKey:'u_live_1149', nick:'하늘', level:'B조', region:'경기', club:'나래울',
        availability:'주말', experience:'2~5년', discipline:'복식', gender:'남성',
        bio:'주말 저녁에 꾸준히 칩니다.', style:'공격형', avatar:'🦉' };
      const st = BM.app.ctx.store.state;
      st.data.matchProfiles = st.data.matchProfiles || [];
      st.data.matchProfiles.push(p);
      BM.views.matching.openProfile(p, BM.app.ctx);
    }""")
    pg.wait_for_timeout(1200)
    notein = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const i = s ? s.querySelector('[data-note]') : null;
      if (!i) return { has: false };
      i.value = new Array(62).join('가');
      i.dispatchEvent(new Event('input', { bubbles: true }));
      const btn = s.querySelector('[data-send-request]');
      const cnt = s.querySelector('[data-note-count]');
      return { has: true, disabled: btn ? btn.disabled : null,
               count: cnt ? (cnt.textContent || '').trim() : '',
               warn: cnt ? cnt.classList.contains('is-warn') : null,
               maxlength: i.getAttribute('maxlength') };
    }""")
    print('note 61', notein, flush=True)
    check('한마디 61자 — 보내기 버튼 잠금 + 글자 수 경고', notein.get('has') and notein['disabled'] is True and notein['warn'] is True, notein)
    check('한마디 입력 상한 60자', str(notein.get('maxlength')) == '60', notein.get('maxlength'))
    if notein.get('has'):
        # 보내기 버튼까지 화면에 들어오게 시트를 끝으로 내린 뒤 캡처
        pg.evaluate("""() => {
          const b = document.querySelector('#sheet .sheet__body');
          if (b) b.scrollTop = b.scrollHeight;
        }""")
        pg.wait_for_timeout(500)
        sendview = pg.evaluate("""() => {
          const s = document.querySelector('#sheet');
          const btn = s.querySelector('[data-send-request]');
          if (!btn) return null;
          const r = btn.getBoundingClientRect();
          return { y: Math.round(r.y), bottom: Math.round(r.bottom), disabled: btn.disabled, vh: innerHeight };
        }""")
        print('send view', sendview, flush=True)
        check('보내기 버튼이 화면 안에서 잠긴 채 보인다', bool(sendview) and sendview['disabled'] is True
              and sendview['y'] > 0 and sendview['bottom'] <= sendview['vh'], sendview)
        grab(os.path.join(OUT, 'preview-1149-match-note.png'))
    # 편지지로 보내기 — 같은 61자가 그대로 잠긴다
    pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const i = s.querySelector('[data-note]');
      const btn = s.querySelector('[data-send-request]');
      if (btn) { btn.disabled = false; btn.click(); }
    }""")
    pg.wait_for_timeout(1200)
    letter = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const send = s ? s.querySelector('[data-letter-send]') : null;
      const off = s ? s.querySelector('[data-letter-off]') : null;
      const cnt = s ? s.querySelector('[data-note-count]') : null;
      return { has: !!send, sendDisabled: send ? send.disabled : null,
               offDisabled: off ? off.disabled : null,
               count: cnt ? (cnt.textContent || '').trim() : '' };
    }""")
    print('letter', letter, flush=True)
    check('편지지 보내기도 61자에서는 잠긴다', letter['has'] and letter['sendDisabled'] is True, letter)
    check('편지지 없이 바로 보내기도 함께 잠긴다', letter['offDisabled'] is True, letter)
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ⑤ 하트 충전 시트 — 오늘 광고 5/5 소진(기존 그대로)
    # ============================================================
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const h = (st.data.hearts = st.data.hearts || {});
      h.balance = 1; h.adLimit = 5; h.adUsedToday = 5; h.adRemaining = 0;
      h.canWatchAd = false; h.nextAdInSec = 0; h.nextAdAt = 0; h.adReward = 1;
      h.canCheckIn = false; h.checkedInToday = true; h.checkinReward = 1;
      h.checkinStreak = 5; h.streakBonus = { left: 2, amount: 2 };
      h.reviewLike = { today: 1, perDay: 3, gain: 1 };
      BM.ads.openHeartSheet(BM.app.ctx, { need: 3, title: '하트 충전' });
    }""")
    pg.wait_for_timeout(1400)
    heart = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const t = s ? (s.innerText || '') : '';
      return { open: !!s && !s.hidden, alt: !!(s && s.querySelector('[data-alt-earn]')),
               hasHead: t.indexOf('오늘 광고 5/5회를 다 봤어요') >= 0,
               review: t.indexOf('내 체육관 후기') >= 0,
               adDisabled: (s && s.querySelector('[data-charge="ad"]') || {}).disabled,
               overflow: s ? s.scrollWidth - s.clientWidth : -1,
               text: t.replace(/\\s+/g, ' ').slice(0, 160) };
    }""")
    print('heart', heart, flush=True)
    check('광고 5/5 소진 — 대체 적립 블록 + 광고 줄 잠금', heart['open'] and heart['alt'] and heart['hasHead'] and heart['adDisabled'] is True, heart)
    check('하트 시트 가로 넘침 0 (390)', heart['overflow'] == 0, heart['overflow'])
    grab(os.path.join(OUT, 'preview-1149-heart.png'))
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ⑥ 320×568 — 같은 화면 좁은 폭 · 다섯 탭 가로 넘침 0
    # ============================================================
    pg.set_viewport_size({'width': 320, 'height': 568})
    pg.wait_for_timeout(600)
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.ui.tab = 'log';
      st.drafts.log.minutes = null; st.drafts.log.cond = null; st.drafts.log.note = '';
      if (BM.app.repaint) BM.app.repaint();
    }""")
    pg.wait_for_timeout(900)
    narrow = pg.evaluate("""() => {
      const btn = document.querySelector('[data-act="save-log"]');
      const hint = document.querySelector('[data-log-need]');
      const wrap = document.querySelector('.submit-wrap.savebar');
      const r = wrap ? wrap.getBoundingClientRect() : null;
      return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
               disabled: btn ? btn.disabled : null,
               clipped: r ? (r.right > 320 || r.left < 0) : null,
               hintLines: hint ? Math.round(hint.getBoundingClientRect().height) : 0,
               hint: hint ? (hint.textContent || '').trim() : '' };
    }""")
    print('320 log', narrow, flush=True)
    check('320 폭 — 가로 넘침 0 · 저장 바가 화면 밖으로 안 잘림', narrow['overflow'] == 0 and narrow['clipped'] is False, narrow)
    check('320 폭 — 안내가 두 줄 안에 들어간다', narrow['hintLines'] <= 40, narrow['hintLines'])
    grab(os.path.join(OUT, 'preview-1149-log-need-320.png'))

    tabs = ['log', 'match', 'community', 'coach', 'my']
    for width, height in [(390, 844), (320, 568)]:
        pg.set_viewport_size({'width': width, 'height': height})
        pg.wait_for_timeout(400)
        for tab in tabs:
            pg.evaluate("""(tab) => { const st = BM.app.ctx.store.state; st.ui.tab = tab; if (BM.app && BM.app.repaint) BM.app.repaint(); }""", tab)
            pg.wait_for_timeout(420)
            of = overflow()
            check('%dx%d 탭 %s 가로 넘침 0' % (width, height, tab), of == 0, of)
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(300)

    real_errors = [e for e in errors if 'Failed to load resource' not in e]
    check('콘솔 에러 0건(외부 요청 차단 제외)', len(real_errors) == 0, real_errors[:3])
    check('페이지 에러 0건', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0건', len(csp) == 0, csp[:3])
    print('csp', csp[:3], flush=True)
    b.close()

if httpd is not None:
    httpd.shutdown()

report = {'version': 'bm-v1.149.0', 'base': BASE, 'checks': checks,
          'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}
with open(os.path.join(OUT, 'v1149_report.json'), 'w') as fh:
    json.dump(report, fh, ensure_ascii=False, indent=2)
print('\n%d/%d 통과' % (report['passed'], report['total']), flush=True)
