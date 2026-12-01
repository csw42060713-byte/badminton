#!/usr/bin/env python3
"""bm-v1.123.0 — 라이브(390×844) 저녁 사용성 점검 3건 실조작 확인.

  실행(저장소 루트에서):  python3 test/check-v1123.py      (BM_URL 로 주소 변경 가능)

  · https://csw42060713-byte.github.io/badminton/?nocache=1 에 실제로 올라간 판이
    bm-v1.123.0 / v1.123.0 / styles.css?v=20261201-5 인지 확인합니다.
  · ① 인스타 공유 카드 → 스매시 임팩트: '글씨 위치' 칸 숨김 · 맥락 없는 큰 숫자 없음
    ② 일지 선택 목록: 날짜 + 짧은 요약(같은 날 두 건이 서로 다른 줄)
    ③ MY → 하트: '영구 하트 부스트 · 꾸미기' (무료 '오늘의 하트 부스트'와 이름 분리)
  · 콘솔 오류 · 페이지 오류 · 4xx/5xx · 가로 넘침 · 44px 미만 터치를 함께 셉니다
    (구글 로그인 버튼 GSI 403 은 이 환경의 잡음이라 제외).
  · 점검용 계정·기록은 이 브라우저 안에만 심습니다(서버에 쓰지 않음).
  · 캡처: /workspace/downloads/live-v1123-check.png
"""
import json, os

from playwright.sync_api import sync_playwright

URL = os.environ.get('BM_URL', 'https://csw42060713-byte.github.io/badminton/?nocache=1')
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
SHOT = os.environ.get('BM_SHOT', 'live-v1123-check.png')
BASE = URL.split('?')[0].rsplit('/', 1)[0] + '/'

INIT_TEXTS = r"""
(function () {
  window.__canvasTexts = [];
  const proto = CanvasRenderingContext2D.prototype;
  const orig = proto.fillText;
  proto.fillText = function (t) {
    try {
      const m = String(this.font || '').match(/(\d+)px/);
      if (m && Number(m[1]) >= 300) window.__canvasTexts.push(String(t));
    } catch (e) {}
    return orig.apply(this, arguments);
  };
})();
"""

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-11-21 08:30:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.removeItem('bm_share_prefs_v1');
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const today = BM.util.ymd();
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const logs = [
    { date: today, createdAt: today + ' 18:21:00', cond: 6, intensity: 7, minutes: 65,
      done: ['스트록', '풋워크', '게임'], score: { a: 18, b: 21 }, pain: ['어깨'], weak: ['드라이브'] },
    { date: today, createdAt: today + ' 21:10:00', cond: 8, intensity: 6, minutes: 40,
      done: ['벽치기', '코어'], score: { a: 21, b: 15 }, pain: [], weak: ['풋워크'] },
    { date: day(1), createdAt: day(1) + ' 19:30:00', cond: 5, intensity: 6, minutes: 55,
      done: ['스트록', '게임'], score: null, pain: [], weak: [] },
    { date: day(2), createdAt: day(2) + ' 20:10:00', cond: 7, intensity: 8, minutes: 90,
      done: ['풋워크', '게임'], score: { a: 21, b: 19 }, pain: ['무릎'], weak: ['헤어핀'] }
  ];
  const rows = logs.map((l) => BM.domain.toRow({
    id: BM.util.uid(), type: '기록', createdAt: l.createdAt, date: l.date,
    nick: '나래', level: 'C조', discipline: '복식', userKey: me,
    cond: l.cond, intensity: l.intensity, minutes: l.minutes, done: l.done,
    score: l.score, result: BM.domain.resultFromScore(l.score), pain: l.pain, weakness: l.weak
  }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me, count: rows.length, today };
}
"""

OVERFLOW_JS = r"""() => {
  const d = document.documentElement;
  const over = [];
  document.querySelectorAll('#sheet *, .view *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    if (r.right > d.clientWidth + 1.5 || r.left < -1.5) {
      over.push({ cls: (el.className || '').toString().slice(0, 30), l: Math.round(r.left), r: Math.round(r.right) });
    }
  });
  return { docW: d.clientWidth, scrollW: d.scrollWidth, over: over.slice(0, 8) };
}"""

SMALL_JS = r"""() => {
  const out = [];
  const root = document.querySelector('#sheet.is-on') || document.body;
  root.querySelectorAll('button, [role=button], a').forEach((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    const h = r.height + ex, w = r.width + ex;
    if (h < 43.5 || w < 43.5) {
      out.push({ lbl: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24),
                 cls: (el.className || '').toString().slice(0, 34), w: Math.round(w), h: Math.round(h) });
    }
  });
  return out;
}"""


def main():
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': [], 'overflow': [], 'small': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True, locale='ko-KR',
                             timezone_id='Asia/Seoul', service_workers='block', color_scheme='light')
        ctx.add_init_script(INIT_TEXTS)
        pg = ctx.new_page()

        def _console(m):
            if m.type != 'error':
                return
            try:
                loc = (m.location or {}).get('url', '')
            except Exception:
                loc = ''
            if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                return
            st['console'].append((m.text[:200], loc[:90]))

        pg.on('console', _console)
        pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))

        def on_response(r):
            if r.status < 400:
                return
            if 'accounts.google.com' in r.url or 'gstatic.com' in r.url:
                return
            st['http'].append((r.status, r.url[:110]))

        pg.on('response', on_response)

        def wait_app():
            pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
            pg.wait_for_timeout(2400)
            pg.evaluate("""() => {
              const later = document.querySelector('.lfly__later');
              if (later) later.click();
              const el = document.getElementById('letterfly');
              if (el && el.parentNode) el.parentNode.removeChild(el);
              const g = document.getElementById('toast'); if (g) g.classList.remove('is-on');
            }""")
            pg.wait_for_timeout(250)

        def kill_sheets():
            for _ in range(4):
                if pg.locator('#sheet.is-on').count():
                    try:
                        pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1200)
                    except Exception:
                        pg.keyboard.press('Escape')
                pg.wait_for_timeout(200)

        # ---------- 0. 라이브 앱 · 배포판 확인 ----------
        pg.goto(URL, wait_until='networkidle')
        pg.wait_for_timeout(900)
        if pg.locator('.start__guest').count():
            pg.click('.start__guest')
            pg.wait_for_timeout(1200)
        pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
        pg.reload()
        wait_app()
        pg.evaluate(SEED_ROWS)
        pg.reload()
        wait_app()
        kill_sheets()

        appver = pg.evaluate("() => (BM.app && BM.app.version) || ''")
        check('라이브 앱 버전 v1.123.0', appver == 'v1.123.0', appver)

        dep = pg.evaluate(r"""async () => {
          const out = {};
          try {
            const sw = await fetch('sw.js', { cache: 'no-store' });
            const t = await sw.text();
            const m = t.match(/var VERSION = '([^']+)'/);
            out.sw = m ? m[1] : '';
            out.swStatus = sw.status;
          } catch (e) { out.sw = 'err'; }
          try {
            const r = await fetch('index.html', { cache: 'no-store' });
            const h = await r.text();
            const m = h.match(/styles\.css\?v=([0-9-]+)/);
            out.styles = m ? m[1] : '';
            out.htmlStatus = r.status;
          } catch (e) { out.styles = 'err'; }
          return out;
        }""")
        check('배포판 sw.js 가 bm-v1.123.0', dep.get('sw') == 'bm-v1.123.0', json.dumps(dep, ensure_ascii=False))
        check('배포판 스타일 캐시 키 20261201-5', dep.get('styles') == '20261201-5', json.dumps(dep, ensure_ascii=False))

        # ---------- 1. 인스타 공유 카드 → 스매시 임팩트 ----------
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(1100)
        pg.evaluate("""() => {
          const b = document.querySelector('[data-act="share-card"][data-sc-mode="today"]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
        }""")
        pg.wait_for_timeout(1600)
        pg.evaluate("""() => {
          window.__canvasTexts = [];
          const b = document.querySelector('#sheet.is-on [data-sc-smash]');
          if (b) b.click();
        }""")
        pg.wait_for_timeout(1500)
        smash = pg.evaluate("""() => {
          const sh = document.querySelector('#sheet.is-on');
          if (!sh) return null;
          const box = sh.querySelector('.sc__textposbox');
          const visible = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
          const mag = sh.querySelector('[data-sc-magazine]');
          return { state: BM.sharecard._state().design, boxHidden: !!box && box.hidden, boxVisible: visible(box) };
        }""")
        check('스매시 임팩트 카드가 켜짐', bool(smash) and smash.get('state') == 'smash',
              json.dumps(smash, ensure_ascii=False))
        check('스매시에서는 글씨 위치 칸을 숨김',
              bool(smash) and smash.get('boxHidden') is True and not smash.get('boxVisible'),
              json.dumps(smash, ensure_ascii=False))
        big = pg.evaluate("() => window.__canvasTexts || []")
        check('카드에 아주 큰 맥락 없는 숫자를 그리지 않음', len(big) == 0, json.dumps(big, ensure_ascii=False))

        # ---------- 2. 일지 선택 목록 ----------
        opts = pg.evaluate("""() => {
          const sel = document.querySelector('#sheet.is-on select[data-sc-field="recordId"]');
          return sel ? Array.from(sel.options).map((o) => o.textContent.trim()) : null;
        }""")
        check('일지 선택 칸이 날짜 + 짧은 요약을 보여 줌',
              bool(opts) and all(len(o) > 5 and '·' in o for o in opts),
              json.dumps(opts, ensure_ascii=False))
        if opts:
            check('같은 날 두 건이 서로 다른 이름', opts[0] != opts[1], json.dumps(opts[:2], ensure_ascii=False))
            check('요약에 운동 시간·컨디션 같은 핵심이 함께',
                  any('분' in o for o in opts) and any('컨디션' in o for o in opts),
                  json.dumps(opts, ensure_ascii=False))

        # 확인용 캡처 — 스매시 카드 + 일지 목록이 함께 보이는 자리
        pg.evaluate("""() => {
          const sh = document.querySelector('#sheet.is-on');
          if (!sh) return;
          const card = sh.querySelector('.sc__preview');
          if (card) card.scrollIntoView({ block: 'start' });
        }""")
        pg.wait_for_timeout(600)
        path = os.path.join(OUT, SHOT)
        pg.screenshot(path=path)
        shots.append(path)

        # ---------- 3. MY → 하트 ----------
        kill_sheets()
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(1300)
        heart = pg.evaluate(r"""() => {
          const line = document.querySelector('.boostline');
          if (line) line.scrollIntoView({ block: 'center' });
          const card = line ? (line.closest('.card') || line.parentElement) : null;
          return {
            line: line ? line.innerText.replace(/\s+/g, ' ').trim() : '',
            near: card ? card.innerText.replace(/\s+/g, ' ').slice(0, 400) : ''
          };
        }""")
        pg.wait_for_timeout(600)
        check('MY → 하트에 영구 하트 부스트 · 꾸미기 줄이 보임',
              '영구 하트 부스트 · 꾸미기' in (heart['line'] + ' ' + heart['near']),
              json.dumps(heart, ensure_ascii=False)[:220])
        check('무료 줄(오늘의 하트 부스트)이 그대로 보임',
              '오늘의 하트 부스트' in heart['near'], json.dumps(heart, ensure_ascii=False)[:220])

        # ---------- 4. 레이아웃·터치 ----------
        st['overflow'] = pg.evaluate(OVERFLOW_JS)
        st['small'] = pg.evaluate(SMALL_JS)
        check('가로 넘침 없음', st['overflow']['scrollW'] <= st['overflow']['docW'] + 1 and not st['overflow']['over'],
              json.dumps(st['overflow'], ensure_ascii=False)[:220])
        check('44px 미만 터치 없음', len(st['small']) == 0, json.dumps(st['small'][:5], ensure_ascii=False))

        ctx.close()
        br.close()

    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  · ' + str(detail)) if (detail and not ok) else ''))
        if not ok:
            bad += 1
    print()
    print('콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    ok_all = bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
    print('\n%s — 확인 %d/%d · 390×844 · 라이브' % ('✅ 통과' if ok_all else '❌ 실패', len(log) - bad, len(log)))
    return 0 if ok_all else 1


if __name__ == '__main__':
    raise SystemExit(main())
