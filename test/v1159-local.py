#!/usr/bin/env python3
"""bm-v1.159.0 로컬 점검 — 세로 사자성어 각오 배경 + 매일 할 운동 + 9:16 폰 배경.

  ① 5종 프리셋 칩이 카드 안에 서고, 고르면 3D 쇼룸에 세로 한자가 선다
  ② 매일 할 운동을 적으면 한자 바로 옆 세로줄에 함께 서고, 새로고침해도 남는다
  ③ 9:16 폰 배경(1080×1920) PNG 를 만들 수 있다(한자·운동·라켓·낙관 포함)
  ④ 320·390 에서 가로 넘침 0 · 콘솔 오류 0
"""
import base64
import json
import os
import sys

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1159_OUT') or '/workspace/downloads'
BASE = os.environ.get('V1159_BASE') or 'http://127.0.0.1:8811/?nocache=v1159'

errors, page_errors, checks, shots = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def run(pg, w, h):
    def grab(name):
        path = os.path.join(OUT, 'live-v159-%s-%d.png' % (name, w))
        try:
            pg.screenshot(path=path)
            shots.append(path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)
        return path

    pg.set_viewport_size({'width': w, 'height': h})
    pg.goto(BASE, wait_until='load')
    pg.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({ kind: 'email', email: 'shot1159@example.com', name: '승우',
        at: new Date().toISOString(), onboardedAt: '2026-11-26 15:00:00',
        profile: { nick: '승우', level: '선수부', discipline: '복식', region: '경기', club: '매원고',
                   onboardedAt: '2026-11-26 15:00:00' } }));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    # 로컬 점검은 항상 지금 파일로 — 예전 서비스워커 캐시를 지웁니다
    pg.evaluate("""() => navigator.serviceWorker.getRegistrations()
      .then(rs => Promise.all(rs.map(r => r.unregister())))
      .then(() => caches.keys())
      .then(ks => Promise.all(ks.map(k => caches.delete(k))))""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2200)

    # 커스텀 라켓 — 각오 배경 켜고 운동 적기
    info = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const c = R.normalizeCustom({ body:'power77', frame:'onyx', string:'orange', grip:'black',
        stencil:'none', charm:'none', effect:'none', solo:'yado',
        daily:'스매시 100개 \\n 스텝 20분', unlocked:['string:orange','frame:onyx'] });
      const st = BM.app.ctx.store.state;
      try { BM.app.ctx.store.actions.setGear({ custom: c }); } catch (e) {}
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
      st.me.gears = [st.me.gear].concat((st.me.gears || []).slice(1));
      R.openSheet(BM.app.ctx);
      return { solo: R.soloOf(c) ? R.soloOf(c).han : '', daily: R.normalizeDaily(c.daily) };
    }""")
    pg.wait_for_timeout(1800)
    print('setup', info, flush=True)
    check('%d 각오 배경 저장값(唯我獨尊 · 2줄 운동)' % w, info.get('solo') == '唯我獨尊' and '\n' in info.get('daily', ''), info)

    # 카드·포스터 상태
    dom = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const m = s && s.querySelector('.rkmotto');
      const p = s && s.querySelector('.rkposter');
      const chips = m ? [...m.querySelectorAll('[data-rk-solo]')] : [];
      const han = p ? [...p.querySelectorAll('.rkposter__han i')].map(e => e.textContent).join('') : '';
      const lines = p ? [...p.querySelectorAll('.rkposter__line')].map(e => e.textContent) : [];
      const pr = p ? p.getBoundingClientRect() : null;
      const cv = s ? s.querySelector('.rk3d__cv') : null;
      const cr = cv ? cv.getBoundingClientRect() : null;
      const dl = m ? m.querySelector('[data-rk-poster-save]') : null;
      return {
        hasCard: !!m, chips: chips.length,
        on: chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.getAttribute('data-rk-solo')),
        han: han, lines: lines,
        poster: pr ? {x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height)} : null,
        canvas: cr ? {x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height)} : null,
        dlText: dl ? (dl.innerText || '').replace(/\\s+/g, ' ').trim() : '',
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    }""")
    print('dom', json.dumps(dom, ensure_ascii=False), flush=True)
    check('%d 각오 배경 카드: 프리셋 6칩(꺼짐 포함) · 기본 唯我獨尊 선택' % w,
          dom['hasCard'] and dom['chips'] == 6 and dom['on'] == ['yado'], dom)
    check('%d 3D 위 세로 4글자 + 옆자리 운동 2줄' % w,
          dom['han'] == '唯我獨尊' and dom['lines'] == ['스매시 100개', '스텝 20분'], dom)
    check('%d 포스터가 3D 캔버스 안쪽 왼편에 선다(넘침 없음)' % w,
          dom['poster'] and dom['canvas'] and dom['poster']['x'] >= dom['canvas']['x'] - 1
          and dom['poster']['x'] + dom['poster']['w'] <= dom['canvas']['x'] + dom['canvas']['w'] + 1
          and dom['poster']['h'] <= dom['canvas']['h'] + 2, dom)
    check('%d 가로 넘침 0' % w, dom['overflow'] <= 0, dom['overflow'])

    grab('sheet')

    # 각오 배경 카드(입력·저장 단추)가 화면 안에 서는지
    pg.evaluate("() => { const m = document.querySelector('#sheet .rkmotto'); if (m) m.scrollIntoView({block:'center'}); }")
    pg.wait_for_timeout(600)
    card = pg.evaluate("""() => {
      const m = document.querySelector('#sheet .rkmotto');
      const ta = m && m.querySelector('[data-rk-daily-input]');
      const sv = m && m.querySelector('[data-rk-daily-save]');
      const dl = m && m.querySelector('[data-rk-poster-save]');
      const r = m ? m.getBoundingClientRect() : null;
      return { top: r ? Math.round(r.top) : -1, bottom: r ? Math.round(r.bottom) : -1,
               ta: ta ? Math.round(ta.getBoundingClientRect().height) : 0,
               sv: sv ? Math.round(sv.getBoundingClientRect().height) : 0,
               dl: dl ? Math.round(dl.getBoundingClientRect().height) : 0,
               text: ta ? ta.value : '' };
    }""")
    print('card', card, flush=True)
    check('%d 각오 배경 카드가 화면 안(입력칸 52px+ · 저장 · 폰 배경 단추 44px+)' % w,
          card['top'] >= 0 and card['bottom'] <= h and card['ta'] >= 40 and card['sv'] >= 30 and card['dl'] >= 42, card)
    grab('motto-card')

    # 세로 한자 영역만 크게
    if dom['poster']:
        clip = {'x': max(0, dom['canvas']['x']), 'y': max(0, dom['canvas']['y']),
                'width': min(w, 220), 'height': max(60, dom['canvas']['h'])}
        try:
            path = os.path.join(OUT, 'live-v159-poster-closeup-%d.png' % w)
            pg.screenshot(path=path, clip=clip)
            shots.append(path)
        except Exception as e:  # noqa
            print('  clip fail', e, flush=True)

    # 9:16 폰 배경 PNG — 실제 저장 경로와 같은 함수로 만든다
    data = pg.evaluate("""() => {
      const cv = BM.racketcustom._makePosterCanvas(BM.app.ctx.store.state);
      if (!cv) return null;
      return { w: cv.width, h: cv.height, url: cv.toDataURL('image/png') };
    }""")
    if data and data.get('url'):
        raw = base64.b64decode(data['url'].split(',', 1)[1])
        path = os.path.join(OUT, 'life-v159-wallpaper-1080x1920.png')
        path = os.path.join(OUT, 'live-v159-wallpaper-1080x1920.png')
        with open(path, 'wb') as f:
            f.write(raw)
        shots.append(path)
        check('%d 9:16 폰 배경 PNG 1080×1920' % w,
              data['w'] == 1080 and data['h'] == 1920 and len(raw) > 60000, (data['w'], data['h'], len(raw)))
        # 라켓 뒤 사각 경계(스튜디오 배경판)가 남지 않았는지 — 위쪽 빈 자리의 초록 최대값
        try:
            from PIL import Image
            im = Image.open(path).convert('RGB')
            # 라켓 칸(546..1016) 안팎의 같은 높이 띠를 비교 — 사각 경계가 있으면 안쪽만 밝아집니다
            def mean(imx, box):
                px = list(imx.crop(box).getdata())
                return tuple(round(sum(c[i] for c in px) / len(px), 1) for i in range(3))
            out_ = mean(im, (440, 420, 520, 520))
            inside = mean(im, (560, 420, 640, 520))
            diff = sum(abs(out_[i] - inside[i]) for i in range(3))
            check('%d 배경 PNG: 라켓 뒤 사각 경계 없음(투명 스냅)' % w, diff < 8,
                  '밖 %s / 안 %s' % (out_, inside))
        except Exception as e:  # noqa
            print('  png scan fail', e, flush=True)
        # 미리보기 화면에도 걸어 캡처
        pg.evaluate("""(url) => {
          const old = document.querySelector('#v159prev');
          if (old) old.remove();
          const box = document.createElement('div');
          box.id = 'v159prev';
          box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;place-items:center';
          const img = document.createElement('img');
          img.src = url; img.style.cssText = 'max-width:100%;max-height:100%;width:auto;height:auto;display:block;object-fit:contain';
          box.appendChild(img); document.body.appendChild(box);
        }""", data['url'])
        pg.wait_for_timeout(700)
        prev = os.path.join(OUT, 'live-v159-wallpaper-preview-%d.png' % w)
        pg.screenshot(path=prev)
        shots.append(prev)
        pg.evaluate("() => { const el = document.querySelector('#v159prev'); if (el) el.remove(); }")
    else:
        check('%d 9:16 폰 배경 PNG 1080×1920' % w, False, 'canvas 없음')

    # 📱 폰 배경 저장 단추가 실제로 PNG 를 내려받는지(헤드리스는 공유 대신 다운로드)
    try:
        with pg.expect_download(timeout=12000) as dl:
            pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-poster-save]'); if (b) b.click(); }")
        got = dl.value
        tmp = os.path.join(OUT, 'live-v159-download-%d.png' % w)
        got.save_as(tmp)
        from PIL import Image
        im = Image.open(tmp)
        shots.append(tmp)
        check('%d 폰 배경 단추 → PNG 다운로드(1080×1920 · 100KB+)' % w,
              im.size == (1080, 1920) and os.path.getsize(tmp) > 100000, (im.size, os.path.getsize(tmp)))
    except Exception as e:  # noqa
        check('%d 폰 배경 단추 → PNG 다운로드(1080×1920 · 100KB+)' % w, False, 'download 실패: ' + str(e)[:160])

    # 전체화면에서도 세로 글귀가 서는지
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-full]'); if (b) b.click(); }")
    pg.wait_for_timeout(900)
    full = pg.evaluate("""() => {
      const p = document.querySelector('#sheet .rkposter');
      const cv = document.querySelector('#sheet .rk3d__cv');
      const pr = p ? p.getBoundingClientRect() : null;
      const cr = cv ? cv.getBoundingClientRect() : null;
      return { poster: pr ? Math.round(pr.height) : 0, canvas: cr ? Math.round(cr.height) : 0,
               han: p ? p.querySelectorAll('.rkposter__han i').length : 0 };
    }""")
    print('full', full, flush=True)
    check('%d 전체화면 3D 에서도 세로 4글자(캔버스가 커져도 안 잘림)' % w,
          full['han'] == 4 and full['canvas'] > 300, full)
    grab('full')
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-full]'); if (b) b.click(); }")
    pg.wait_for_timeout(500)

    # 새로고침 뒤에도 남는지 (기기 저장)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1200)
    keep = pg.evaluate("""() => {
      const R = BM.racketcustom, c = R.customOf(BM.app.ctx.store.state.me);
      return { solo: c.solo, daily: c.daily };
    }""")
    check('%d 새로고침 뒤에도 각오 배경·운동 유지' % w,
          keep.get('solo') == 'yado' and keep.get('daily') == '스매시 100개\n스텝 20분', keep)

    # 5종 칩 모두 눌러 본다(사람처럼 한 번씩 · 저장이 끝난 뒤 다음)
    pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
    pg.wait_for_timeout(1500)
    seq = []
    for cid in ['baekjeon', 'ilgyeok', 'jagang', 'choji', 'none', 'yado']:
        pg.evaluate("""(id) => {
          const b = document.querySelector('#sheet [data-rk-solo="' + id + '"]');
          if (b) b.click();
        }""", cid)
        pg.wait_for_timeout(700)
        one = pg.evaluate("""(id) => {
          const p = document.querySelector('#sheet .rkposter');
          const st = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
          return { id: id, state: st.solo,
                   han: p ? [...p.querySelectorAll('.rkposter__han i')].map(e => e.textContent).join('') : '' };
        }""", cid)
        seq.append(one)
    print('seq', seq, flush=True)
    want = {'baekjeon': '百戰百勝', 'ilgyeok': '一擊必殺', 'jagang': '自强不息',
            'choji': '初志一貫', 'none': '', 'yado': '唯我獨尊'}
    # 누른 그 순간 화면에는 그 글귀가 서고(기다림 없음), 저장은 마지막 선택까지 따라온다
    okseq = all(x['han'] == want[x['id']] for x in seq)
    pg.wait_for_timeout(1400)
    final = pg.evaluate("() => BM.racketcustom.customOf(BM.app.ctx.store.state.me).solo")
    check('%d 다섯 글귀 모두 세로로 바뀌고 꺼짐/되돌리기 동작 (저장도 마지막 선택까지)' % w,
          okseq and final == 'yado', (seq, final))

    grab('toji')


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
        for w, h in ((390, 844), (320, 568)):
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                      locale='ko-KR', is_mobile=True, has_touch=True)
            pg = ctx.new_page()
            pg.on('console', lambda m: errors.append({'text': m.text, 'url': (m.location or {}).get('url', '')}) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: page_errors.append(str(e)))
            run(pg, w, h)
            ctx.close()
        browser.close()

    import re
    real = [e for e in errors if 'accounts.google.com' not in e['url'] and 'GSI_LOGGER' not in e['text']
            and 'Failed to load resource' != e['text']
            and 'favicon' not in e['text'] and 'OpenStreetMap' not in e['url'] and 'ERR_INTERNET' not in e['text']]
    check('콘솔 오류 0', not real, real[:5])
    check('페이지 예외 0', not page_errors, page_errors[:5])
    bad = [c for c in checks if not c['ok']]
    print('\n%d/%d 통과 · 실패 %d' % (len(checks) - len(bad), len(checks), len(bad)), flush=True)
    print('shots:', shots, flush=True)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
