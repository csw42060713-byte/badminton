"""bm-v1.198.0 — 대표 화면 캡처 (390 · 320) — 눈으로 보고 고칠 곳 찾기 + 보고용 스크린샷"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = bm198.OUT
BASE = 'http://127.0.0.1:8999/index.html'
httpd = bm198.serve(8999)


def clean(pg):
    """편지지·시트가 떠 있으면 닫고 잠깐 기다립니다 (새 요청 편지지는 데이터가 실린 뒤에 떠서
    첫 화면 캡처를 가립니다)"""
    pg.evaluate("""() => {
      try { if (window.BM && BM.letterFly && BM.letterFly.isOpen && BM.letterFly.isOpen()) BM.letterFly.close(); } catch (e) {}
      /* 시트는 닫지 않습니다 — 방금 연 시트를 캡처해야 하니까요 */
    }""")
    pg.wait_for_timeout(500)


def vclick(pg, sel):
    return bool(pg.evaluate("""(sel) => {
      const el = Array.from(document.querySelectorAll(sel))
        .find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; });
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }""", sel))


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        bm198.boot(pg, BASE)
        # 편지지 닫기
        clean(pg)
        pg.wait_for_timeout(2500)
        clean(pg)
        sfx = '' if w == 390 else '-320'

        # 매칭 찾기
        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(900)
        vclick(pg, '[data-act="show-all"]')
        pg.wait_for_timeout(800)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-matching%s.png' % sfx)
        # 프로필 시트
        vclick(pg, '[data-open-profile="u_yer198"]')
        pg.wait_for_timeout(800)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-profile%s.png' % sfx)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)
        # 받은 요청
        vclick(pg, '[data-match-tab="in"]')
        pg.wait_for_timeout(700)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-incoming%s.png' % sfx)
        # 대화
        vclick(pg, '[data-match-tab="chat"]')
        pg.wait_for_timeout(700)
        vclick(pg, '#main li[data-open-chat]')
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-chat%s.png' % sfx)
        pg.evaluate("() => { if (BM.app.ctx.store.state.ui.chatRoom || BM.app.ctx.store.state.ui.chatOpen) BM.app.ctx.actions.closeChats(); }")
        pg.wait_for_timeout(500)

        # 커뮤니티
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-community%s.png' % sfx)
        pg.evaluate("() => window.scrollTo(0, 420)")
        pg.wait_for_timeout(500)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-community-feed%s.png' % sfx)

        # 코치
        pg.evaluate("() => { window.scrollTo(0,0); BM.app.ctx.actions.setTab('coach'); }")
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-coach%s.png' % sfx)
        vclick(pg, '[data-coach-view="u_coach198"]')
        pg.wait_for_timeout(800)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-coach-view%s.png' % sfx)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # 일지 & AI
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-log-top%s.png' % sfx)
        pg.evaluate("""() => {
          const d = BM.app.ctx.store.state.drafts.log;
          d.cond = 6; d.intensity = 7; d.minutes = 60; d.done = ['풋워크', '스매시'];
          d.weakness = ['헤어핀']; d.pain = [];
          BM.app.ctx.actions.analyze();
          BM.app.ctx.refresh();
        }""")
        pg.wait_for_timeout(1200)
        ai = pg.evaluate("""() => {
          const out = document.querySelector('[data-fold="ai-detail"]');
          if (out) { out.open = true; out.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); }
          return !!out;
        }""")
        pg.wait_for_timeout(800)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-log-ai%s.png' % sfx)

        # MY
        pg.evaluate("() => { window.scrollTo(0,0); BM.app.ctx.actions.setTab('my'); }")
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-my%s.png' % sfx)
        vclick(pg, '[data-act="decorate-sheet"]')
        pg.wait_for_timeout(900)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-deco%s.png' % sfx)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # 공유 카드 (디자인 4종 · 비율 2종)
        vclick(pg, '#main [data-act="share-card"]')
        pg.wait_for_timeout(1800)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-sharecard%s.png' % sfx)
        designs = pg.evaluate("""() => Array.from(document.querySelectorAll('#sheet [data-sc-design]'))
          .map(e => e.getAttribute('data-sc-design'))""")
        for i, d in enumerate(designs[:4]):
            vclick(pg, '#sheet [data-sc-design="%s"]' % d)
            pg.wait_for_timeout(700)
            pg.screenshot(path=OUT + '/cap198-share-%s%s.png' % (d, sfx))
        ratios = pg.evaluate("""() => Array.from(document.querySelectorAll('#sheet [data-sc-ratio]'))
          .map(e => e.getAttribute('data-sc-ratio'))""")
        for r in ratios[:2]:
            vclick(pg, '#sheet [data-sc-ratio="%s"]' % r)
            pg.wait_for_timeout(700)
            pg.screenshot(path=OUT + '/cap198-share-ratio-%s%s.png' % (r.replace(':', 'x'), sfx))
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # 3D 라켓
        vclick(pg, '#main [data-act="racket-sheet"]')
        pg.wait_for_timeout(2600)
        clean(pg)
        pg.screenshot(path=OUT + '/cap198-racket%s.png' % sfx)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(500)
        ctx.close()
    browser.close()
httpd.shutdown()
print('done')
