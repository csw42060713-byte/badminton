#!/usr/bin/env python3
"""bm-v1.132.0 — 라이브 실터치 검증 + 캡처 (390×844, has_touch)

  · 라이브 https://csw42060713-byte.github.io/badminton/?nocache=1 에서 실제로 눌러 확인합니다.
    ⓪ bm-v1.132.0 반영(sw.js VERSION · app.js 버전 · styles.css 캐시 키 20261202-8)
    ① 라켓 파츠 되돌리기(바꾼 직후 눌러도) · ② 지난 운동 완료 훈련까지  · ③ 일지 초안 새로고침 유지
    ④ 공유 카드 입구 · ⑤ 내 친구 코드 안내 · ⑥ 후기 체육관 지도 검색·후기 카드
  · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0 · 받은 파일 전부 200

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-v1132-live.py
  결과: downloads/live-v1132-check.png · downloads/live-v1132-*.png · downloads/live-v1132-report.json

  ※ 이 작업 환경은 브라우저의 바깥 인터넷 접속이 막혀 있어(TargetClosedError), 라이브 파일을
    그대로 중계하는 1:1 통과 서버(127.0.0.1)로 열어 확인합니다. 화면에 올라오는 바이트는
    라이브(gh-pages)에서 받은 그대로이고, 받은 응답 코드를 4xx/5xx 로 함께 셉니다.
"""
import base64
import http.server
import json
import os
import socketserver
import threading
import urllib.error
import urllib.request
from functools import partial

from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads'
os.makedirs(OUT, exist_ok=True)
PREFIX = OUT + '/live-v1132-'
SHOT = OUT + '/live-v1132-check.png'
ORIGIN = os.environ.get('BM_ORIGIN', 'https://csw42060713-byte.github.io/badminton')
PORT = int(os.environ.get('BM_PROXY_PORT', '8842'))
BASE = os.environ.get('BM_URL', 'http://127.0.0.1:%d/index.html?nocache=1' % PORT)

errors = []
netbad = []
checks = []
upstream = []


class Proxy(http.server.BaseHTTPRequestHandler):
    """라이브(gh-pages) 파일을 그대로 받아 넘기는 통과 서버 — 화면 바이트는 라이브 그대로."""

    def do_GET(self):
        path = self.path if self.path.startswith('/') else '/' + self.path
        url = ORIGIN.rstrip('/') + path
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'BM-v1132-livecheck', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(req, timeout=25) as r:
                body = r.read()
                status = r.status
                ctype = r.headers.get('Content-Type', 'application/octet-stream')
        except urllib.error.HTTPError as e:
            body = e.read() if hasattr(e, 'read') else b''
            status = e.code
            ctype = e.headers.get('Content-Type', 'text/plain') if e.headers else 'text/plain'
        except Exception:
            body = b''
            status = 599
            ctype = 'text/plain'
        upstream.append((status, url))
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        try:
            self.wfile.write(body)
        except Exception:
            pass

    def do_HEAD(self):
        self.do_GET()

    def log_message(self, *a):
        pass


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:160]) if detail != '' else ''), flush=True)


socketserver.TCPServer.allow_reuse_address = True


class _Srv(socketserver.TCPServer):
    allow_reuse_address = True

    def finish_request(self, request, client_address):
        Proxy(request, client_address, self)


httpd = _Srv(('127.0.0.1', PORT), None)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'email', email:'check1132@example.com', name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

SEED = r"""
() => {
  const BM = window.BM, U = BM.util, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const stamp = (off, h, m) => {
    const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(h)+':'+p2(m||0)+':00';
  };
  const ymd = (off) => {
    const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
  };
  const rows = [];
  rows.push(D.toRow({ id:U.uid(), type:'프로필', createdAt:stamp(-30,9,10), nick:'조환비', level:'C조', discipline:'복식', userKey:meKey,
    bio:'주말마다 나래울에서 칩니다.',
    theme:{ theme:'th_night', avatar:'🦋', avatarFrame:'court', avatarBg:'plain', avatarBadge:'',
      gear:{ custom:{ unlocked:['frame:matte','frame:carbon','frame:white','string:lime','string:white','grip:black','grip:neon',
        'body:power','body:speed'], frame:'matte', string:'lime', grip:'black', body:'power' } } } }));
  rows.push(D.toRow({ id:U.uid(), type:'매칭프로필', createdAt:stamp(-1,21,30), userKey:meKey, nick:'조환비',
    payload:{ region:'경기', level:'C조', discipline:'복식', club:'나래울', availability:'주말', experience:'2~5년',
      bio:'주말마다 나래울에서 칩니다.', avatar:'🦋', gender:'비공개', activityAt:stamp(0,12,0) } }));

  /* 어제 일지 — '지난 운동 그대로 채우기'의 재료 */
  rows.push(D.toRow({ id:'rec_prev', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), userKey:meKey, nick:'조환비',
    cond:7, intensity:6, minutes:70, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], gameMode:21,
    text:'어제 스트록 연습' }));
  rows.push(D.toRow({ id:'rec_prev2', type:'기록', createdAt:stamp(-3,20,30), date:ymd(-3), userKey:meKey, nick:'조환비',
    cond:6, intensity:5, minutes:60, done:['스트록'], games:[{a:17,b:21}], gameMode:21, text:'사흘 전' }));

  /* 커뮤니티 — 120곳 목록에 없는 구장의 체육관 후기 */
  rows.push(D.toRow({ id:'post_gym1', type:'소셜', createdAt:stamp(0,9,10), date:ymd(0), userKey:'other_gym', nick:'지호',
    plan:{ topic:'체육관 후기', gym:{ name:'올림픽공원 배드민턴장', floor:'좋아요', light:'보통' } },
    text:'🏟️ 올림픽공원 배드민턴장\n바닥 좋아요 · 조명 보통\n코트가 넓고 조명이 밝아요' }));
  rows.push(D.toRow({ id:'post_gym2', type:'소셜', createdAt:stamp(0,10,20), date:ymd(0), userKey:'other_gym2', nick:'민호',
    plan:{ topic:'체육관 후기', gym:{ name:'올림픽공원 배드민턴장', parking:'좋아요' } },
    text:'🏟️ 올림픽공원 배드민턴장\n주차 좋아요\n주차장이 넓어서 편했어요' }));
  rows.push(D.toRow({ id:'post_gym3', type:'소셜', createdAt:stamp(-1,19,0), date:ymd(-1), userKey:'other_gym', nick:'지호',
    plan:{ topic:'체육관 후기', gym:{ name:'광장동실내배드민턴장', floor:'좋아요' } },
    text:'🏟️ 광장동실내배드민턴장\n바닥 좋아요\n역에서 가까워요' }));

  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return rows.length;
}
"""


def snap(page, name):
    path = PREFIX + name + '.png'
    page.screenshot(path=path)
    print('saved', os.path.basename(path), flush=True)
    return path


def dismiss_fly(page):
    page.wait_for_timeout(900)
    for _ in range(3):
        if page.locator('#letterfly [data-lfly-close]').count():
            try:
                page.locator('#letterfly [data-lfly-close]').first.click(timeout=2500)
            except Exception:
                page.evaluate("() => { const el = document.getElementById('letterfly'); if (el) { el.classList.remove('is-on','is-open'); el.hidden = true; } }")
            page.wait_for_timeout(500)
        else:
            break


def close_sheet(page):
    page.evaluate("() => { if (window.BM && BM.ui) BM.ui.closeSheet(); }")
    page.wait_for_timeout(400)


results = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR',
                        timezone_id='Asia/Seoul', service_workers='block', color_scheme='light')
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag',
        'accounts.google.com', 'gstatic')) else r.continue_())
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)

    def on_console(m):
        if m.type != 'error':
            return
        loc = (m.location or {})
        if 'Failed to load resource' in (m.text or ''):
            return
        errors.append({'text': 'console.error: ' + m.text, 'url': loc.get('url', '')})

    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append({'text': 'pageerror: ' + str(e), 'url': ''}))
    page.on('response', lambda r: netbad.append(str(r.status) + ' ' + r.url) if r.status >= 400 and '127.0.0.1' not in r.url else None)
    page.goto(BASE, wait_until='load')
    page.evaluate(AUTH)
    page.reload(wait_until='load')
    page.wait_for_timeout(700)
    print('seeded rows', page.evaluate(SEED), flush=True)
    page.reload(wait_until='load')
    page.wait_for_timeout(2200)
    dismiss_fly(page)

    # ============ ⓪ 버전 반영 ============
    ver = page.evaluate("""async () => {
      const sw = await (await fetch('sw.js?nocache=1', {cache: 'no-store'})).text();
      const html = await (await fetch('index.html?nocache=1', {cache: 'no-store'})).text();
      const m = html.match(/styles\\.css\\?v=([^\"']+)/);
      return { sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1] || '',
               app: (BM.app && BM.app.version) || '',
               css: m ? m[1] : '' };
    }""")
    print('version', ver, flush=True)
    check('⓪ 라이브 sw.js VERSION = bm-v1.132.0', ver['sw'] == 'bm-v1.132.0', ver['sw'])
    check('⓪ 라이브 app.js 버전 = v1.132.0', ver['app'] == 'v1.132.0', ver['app'])
    check('⓪ 라이브 styles.css 캐시 키 = 20261202-8', ver['css'] == '20261202-8', ver['css'])

    # ============ ③ 일지 작성 중 새로고침 — 초안 유지 ============
    page.click("#tabbar [data-tab='log']")
    page.wait_for_timeout(700)
    page.click('[data-fold="detail"] summary')
    page.wait_for_timeout(350)
    page.fill('[data-field="note"]', '새로고침해도 남는 메모')
    page.fill('[data-field="minutes"]', '55')
    page.locator('[data-cond-band]').nth(2).click()
    page.wait_for_timeout(250)
    page.locator('[data-chipgroup="done"] .chip').first.click()
    page.wait_for_timeout(400)
    draft_before = page.evaluate("""() => {
      const s = BM.app.ctx.store.state;
      return { note: s.drafts.log.note, minutes: s.drafts.log.minutes, cond: s.drafts.log.cond,
               done: s.drafts.log.done, cache: (BM.util.readJSON('bm_draft_v1', null) || {}).draft || null };
    }""")
    print('[3-전] 초안', draft_before, flush=True)
    check('③ 쓰는 동안 초안이 기기에 적힌다', bool(draft_before.get('cache')) and draft_before['cache'].get('note') == '새로고침해도 남는 메모', draft_before.get('cache'))
    page.reload(wait_until='load')
    page.wait_for_timeout(2200)
    dismiss_fly(page)
    page.wait_for_timeout(500)
    draft_after = page.evaluate("""() => {
      const s = BM.app.ctx.store.state;
      const ta = document.querySelector('[data-field="note"]');
      const mi = document.querySelector('[data-field="minutes"]');
      return { note: s.drafts.log.note, minutes: s.drafts.log.minutes, cond: s.drafts.log.cond,
               done: s.drafts.log.done,
               noteBox: ta ? ta.value : '(칸 없음)', minutesBox: mi ? mi.value : '(칸 없음)',
               doneOn: Array.from(document.querySelectorAll('[data-chipgroup="done"] .chip.is-on')).map(x => x.getAttribute('data-chip')) };
    }""")
    print('[3-후] 새로고침', draft_after, flush=True)
    results['logDraft'] = draft_after
    check('③ 새로고침해도 메모가 남는다', draft_after['note'] == '새로고침해도 남는 메모' and draft_after['noteBox'] == '새로고침해도 남는 메모', draft_after)
    check('③ 시간·컨디션·완료 훈련도 남는다', str(draft_after['minutes']) == '55' and draft_after['minutesBox'] == '55'
          and draft_after['cond'] == draft_before['cond'] and (draft_after['done'] or []) == (draft_before['done'] or []), draft_after)
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="detail"]');
      if (d && !d.open) d.open = true;
      const n = document.querySelector('[data-field="note"]');
      if (n) n.scrollIntoView({ block: 'center' });
    }""")
    page.wait_for_timeout(700)
    snap(page, 'log-draft')
    page.screenshot(path=SHOT)
    print('saved', os.path.basename(SHOT), flush=True)

    # ============ ② 지난 운동 그대로 채우기 — 완료 훈련까지 ============
    bar = page.evaluate("() => { const q = document.querySelector('[data-act=\"quick-fill\"]'); return q ? q.innerText.replace(/\\n/g,' ') : ''; }")
    print('[2] 버튼', bar, flush=True)
    check('② 채우기 버튼 미리보기에 훈련 이름이 보인다', '지난 운동 그대로' in bar and ('스트록' in bar or '풋워크' in bar), bar)
    page.click('[data-act="quick-fill"]')
    page.wait_for_timeout(900)
    filled = page.evaluate("""() => {
      const s = BM.app.ctx.store.state;
      return { minutes: s.drafts.log.minutes, cond: s.drafts.log.cond, intensity: s.drafts.log.intensity,
               weakness: s.drafts.log.weakness, done: s.drafts.log.done,
               doneOn: Array.from(document.querySelectorAll('[data-chipgroup="done"] .chip.is-on')).map(x => x.getAttribute('data-chip')) };
    }""")
    print('[2] 채운 값', filled, flush=True)
    results['quickFill'] = {'bar': bar, 'filled': filled}
    check('② 완료 훈련이 함께 채워진다', (filled['done'] or []) == ['스트록', '풋워크'], filled)
    check('② 화면의 훈련 칩도 켜져 있다', sorted(filled['doneOn'] or []) == sorted(['스트록', '풋워크']), filled.get('doneOn'))
    check('② 시간·컨디션·강도·약점도 채워진다', str(filled['minutes']) == '70' and filled['cond'] == 7
          and filled['intensity'] == 6 and '풋워크' in (filled['weakness'] or []), filled)
    page.evaluate("""() => {
      const g = document.querySelector('[data-chipgroup="done"]');
      if (g) g.scrollIntoView({ block: 'center' });
    }""")
    page.wait_for_timeout(400)
    snap(page, 'log-quickfill')

    # ============ ① 라켓 파츠 바꾼 뒤 되돌리기 ============
    page.click("#tabbar [data-tab='my']")
    page.wait_for_timeout(900)
    page.click('[data-act="racket-sheet"]')
    page.wait_for_timeout(1200)
    before = page.evaluate("""() => {
      const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
      return { frame: c.frame, grip: c.grip, string: c.string };
    }""")
    target = page.evaluate("""() => {
      const cards = Array.from(document.querySelectorAll('.rkgroup.is-active .rkpart'));
      const pick = cards.find(b => !b.classList.contains('is-on') && !b.classList.contains('is-lock')) || null;
      if (!pick) return null;
      pick.scrollIntoView({ block: 'center' });
      return { slot: pick.getAttribute('data-rk-slot'), id: pick.getAttribute('data-rk-id') };
    }""")
    page.wait_for_timeout(400)
    print('[1] 바꾸기 전', before, '→ 고를 파츠', target, flush=True)
    check('① 바꿀 수 있는 파츠 카드가 있다', bool(target), target)
    page.locator('.rkgroup.is-active .rkpart:not(.is-on):not(.is-lock)').first.click()
    page.wait_for_timeout(700)
    after = page.evaluate("""() => {
      const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
      const bar = document.querySelector('[data-rk-swapbar]');
      return { frame: c.frame, grip: c.grip, string: c.string,
               bar: bar ? bar.innerText.replace(/\\n/g,' ') : '',
               undoBtn: !!document.querySelector('[data-rk-swap-undo]') };
    }""")
    print('[1] 바꾼 뒤', after, flush=True)
    changed = before != after
    check('① 파츠를 바꾸면 조합이 저장된다', changed and (after['frame'], after['grip'], after['string']) != (before['frame'], before['grip'], before['string']), after)
    check('① 고르는 창에 되돌리기 줄과 버튼이 뜬다', after['undoBtn'] and '방금 전으로 되돌리기' in after['bar'], after)
    # 바꾼 직후(저장 잠금 1.2초 안)에 바로 눌러도 되돌아가야 한다 — 실제 손가락과 같은 클릭
    page.locator('[data-rk-swap-undo]').click()
    page.wait_for_timeout(1800)
    undone = page.evaluate("""() => {
      const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
      const t = document.getElementById('toast');
      return { frame: c.frame, grip: c.grip, string: c.string,
               bar: !!document.querySelector('[data-rk-swapbar]'), toast: t ? t.textContent : '' };
    }""")
    print('[1] 되돌린 뒤', undone, flush=True)
    results['racketUndo'] = {'before': before, 'target': target, 'after': after, 'undone': undone}
    check('① 바꾼 직후 눌러도 되돌리면 바꾸기 전 조합 그대로', (undone['frame'], undone['grip'], undone['string']) == (before['frame'], before['grip'], before['string']), undone)
    check('① 되돌린 뒤 줄이 사라지고 안내가 남는다', undone['bar'] is False and '되돌렸어요' in (undone['toast'] or ''), undone)
    page.wait_for_timeout(300)
    snap(page, 'racket-undo')
    # 되돌리기 줄 모양 자체를 한 장 더 (바꾼 직후 5초 동안 뜨는 줄)
    page.locator('.rkgroup.is-active .rkpart:not(.is-on):not(.is-lock)').first.click()
    page.wait_for_timeout(500)
    bar2 = page.evaluate("""() => { const b = document.querySelector('[data-rk-swapbar]'); return b ? b.innerText.replace(/\\n/g,' ') : ''; }""")
    print('[1] 되돌리기 줄', bar2, flush=True)
    check('① 다른 파츠를 바꿔도 되돌리기 줄이 다시 뜬다', '방금 전으로 되돌리기' in (bar2 or ''), bar2)
    snap(page, 'racket-swapbar')
    page.wait_for_timeout(300)

    # ============ ④ 라켓 자랑하기 → 공유 카드로 만들기 ============
    brag = page.evaluate("""() => {
      const box = document.querySelector('.rkbrag');
      const share = document.querySelector('.rkbrag [data-rk-share]');
      if (box) box.scrollIntoView({ block: 'center' });
      return { brag: !!document.querySelector('[data-rk-brag]'), share: !!share,
               shareText: share ? share.innerText : '' };
    }""")
    page.wait_for_timeout(400)
    print('[4] 자랑 카드', brag, flush=True)
    snap(page, 'brag-share')
    check('④ 자랑하기 아래 공유 카드 입구가 있다', brag['brag'] and brag['share'] and '공유 카드' in brag['shareText'], brag)
    page.click('.rkbrag [data-rk-share]')
    page.wait_for_timeout(1400)
    share = page.evaluate("""() => {
      const s = document.getElementById('sheet');
      return { open: !!(s && s.classList.contains('is-on')),
               title: s ? ((s.querySelector('.sheet__head h2') || {}).innerText || '') : '',
               racketToggle: s ? !!s.querySelector('[data-sc-rackettoggle]') : false,
               racketOn: s ? ((s.querySelector('[data-sc-rackettoggle]') || {}).innerText || '') : '',
               hasCanvas: s ? !!s.querySelector('canvas') : false };
    }""")
    print('[4] 공유 카드', share, flush=True)
    snap(page, 'brag-share-sheet')
    results['bragShare'] = {'card': brag, 'sheet': share}
    check('④ 공유 카드 시트가 열린다', share['open'] and '인스타 공유 카드' in (share['title'] or ''), share)
    check('④ 라켓 옵션과 카드 그림이 있다', share['racketToggle'] and share['hasCanvas'], share)
    close_sheet(page)

    # ============ ⑤ 내 친구 코드 입력 ============
    page.click('#hdrChat')
    page.wait_for_timeout(800)
    page.click('[data-dm-add]')
    page.wait_for_timeout(700)
    mycode = page.evaluate("() => BM.views.friends.myCode(BM.app.ctx.store.state)")
    page.fill('[data-code-input]', '#' + mycode)
    page.wait_for_timeout(200)
    page.click('[data-code-form] button[type="submit"]')
    page.wait_for_timeout(700)
    res5 = page.evaluate("""() => {
      const box = document.querySelector('[data-code-result]');
      return { code: BM.views.friends.myCode(BM.app.ctx.store.state),
               text: box ? box.innerText.replace(/\\n/g,' ') : '',
               copy: !!document.querySelector('[data-code-result] [data-code-copy]') };
    }""")
    print('[5] 내 코드', res5, flush=True)
    results['friendCode'] = res5
    check('⑤ 내 코드를 넣으면 내 코드라고 알려 준다', ('내 코드예요' in (res5['text'] or '')) and ('#' + res5['code']) in (res5['text'] or ''), res5)
    check('⑤ 복사 버튼이 함께 뜬다', res5['copy'], res5)
    check('⑤ 찾지 못했어요 문구는 없다', '찾지 못했' not in (res5['text'] or ''), res5)
    snap(page, 'friend-code')
    close_sheet(page)
    page.evaluate("() => { if (BM.app.ctx && BM.app.ctx.actions && BM.app.ctx.actions.closeChats) BM.app.ctx.actions.closeChats(); }")
    page.wait_for_timeout(700)

    # ============ ⑥ 후기 체육관 이름 → 지도 검색 ============
    page.click("#tabbar [data-tab='matching']")
    page.wait_for_timeout(900)
    page.click('[data-act="open-gym-map"]')
    page.wait_for_timeout(1500)
    page.fill('[data-gym-search]', '올림픽')
    page.wait_for_timeout(700)
    sug = page.evaluate("""() => {
      const box = document.querySelector('[data-gymsug]');
      return { open: !!box,
               text: box ? box.innerText.replace(/\\n/g,' | ') : '',
               reviewRow: document.querySelectorAll('[data-gym-review-pick]').length };
    }""")
    print('[6] 검색 후보', sug, flush=True)
    check('⑥ 검색 후보에 후기로 남은 곳이 나온다', sug['reviewRow'] > 0 and '후기로 남은 곳' in (sug['text'] or ''), sug)
    page.locator('[data-gym-review-pick]').first.click()
    page.wait_for_timeout(1100)
    panel = page.evaluate("""() => {
      const p = document.querySelector('[data-gym-review-panel]');
      return { open: !!p, text: p ? p.innerText.replace(/\\n/g,' | ') : '',
               posts: p ? p.querySelectorAll('.gymreviewpanel__item').length : 0 };
    }""")
    print('[6] 후기 카드', panel, flush=True)
    results['gymReview'] = {'suggest': sug, 'panel': panel}
    check('⑥ 누르면 후기 카드가 열린다', panel['open'] and panel['posts'] == 2, panel)
    check('⑥ 카드에 사람 후기 본문이 보인다', '코트가 넓고' in (panel['text'] or '') and '주차장이 넓어서' in (panel['text'] or ''), panel)
    snap(page, 'gym-review')
    page.click('[data-gym-close]')
    page.wait_for_timeout(800)

    page.click("#tabbar [data-tab='community']")
    page.wait_for_timeout(1200)
    comm = page.evaluate("""() => {
      const a = document.querySelector('[data-gym-review-open]');
      if (a) a.scrollIntoView({ block: 'center' });
      return { link: a ? a.innerText.replace(/\\n/g,' ') : '', count: document.querySelectorAll('[data-gym-review-open]').length };
    }""")
    page.wait_for_timeout(400)
    print('[6] 커뮤니티 후기 이름 링크', comm, flush=True)
    snap(page, 'community-review')
    check('⑥ 커뮤니티 후기 이름이 지도로 이어지는 링크다', comm['count'] > 0 and '후기' in (comm['link'] or ''), comm)
    if comm['count']:
        page.locator('[data-gym-review-open]').first.click()
        page.wait_for_timeout(1400)
        comm2 = page.evaluate("""() => {
          const p = document.querySelector('[data-gym-review-panel]');
          return { gymPage: !!document.getElementById('gympage'), panel: !!p,
                   text: p ? p.innerText.split('\\n')[0] : '' };
        }""")
        print('[6] 후기 이름 눌러 지도로', comm2, flush=True)
        results['communityToMap'] = comm2
        check('⑥ 후기 이름을 누르면 지도에 후기 카드가 열린다', comm2['gymPage'] and comm2['panel'], comm2)
        page.click('[data-gym-close]')
        page.wait_for_timeout(600)
    results['communityLink'] = comm

    check('가로 넘침 없음', page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth") == 0, '')
    app_errors = [e for e in errors]
    check('콘솔·페이지 오류 0', len(app_errors) == 0, app_errors[:3])
    live_bad = [(st, u) for (st, u) in upstream if st >= 400]
    check('라이브: 네트워크 4xx/5xx 0', len(netbad) == 0 and len(live_bad) == 0,
          'browser=%s live=%s' % (netbad[:3], live_bad[:5]))
    check('라이브: 받은 파일 전부 200', all(st == 200 for (st, u) in upstream) and len(upstream) > 5,
          '%d건 · %s' % (len(upstream), sorted(set(st for st, u in upstream))))

    report = {'url': BASE, 'origin': ORIGIN, 'upstream': upstream, 'checks': checks, 'errors': errors, 'netbad': netbad, 'results': results,
              'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}
    with open(PREFIX + 'report.json', 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print('\n%d/%d 통과' % (report['passed'], report['total']), flush=True)
    print('errors', errors, netbad, flush=True)
    b.close()
httpd.shutdown()
passed = sum(1 for c in checks if c['ok'])
raise SystemExit(0 if passed == len(checks) else 1)
