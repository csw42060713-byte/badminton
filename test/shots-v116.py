#!/usr/bin/env python3
"""bm-v1.118.0 — 화면 캡처(수정 확인용). 탭·시트·리포트·점수판."""
import http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8813
TAG = os.environ.get('SHOT_TAG', 'before')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=ROOT, **kw)
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
def tap(pg, loc, w=400):
    pg.evaluate("el => el.scrollIntoView({block:'center'})", loc.element_handle()); pg.wait_for_timeout(120)
    loc.click(); pg.wait_for_timeout(w)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); pg.set_default_timeout(9000)
    pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle'); pg.wait_for_timeout(1000)
    pg.screenshot(path='%s/v116_%s_start.png' % (OUT, TAG))
    pg.click('.start__guest'); pg.wait_for_timeout(1500)
    for _ in range(3):
        c = pg.locator('#sheet [data-close]')
        if c.count() and c.first.is_visible(): c.first.click(); pg.wait_for_timeout(300)
        else: break
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.click('[data-tab="%s"]' % tab); pg.wait_for_timeout(900)
        pg.screenshot(path='%s/v116_%s_%s.png' % (OUT, TAG, tab))
    # 일지 폼으로 스크롤
    pg.click('[data-tab="log"]'); pg.wait_for_timeout(500)
    pg.evaluate("() => { const f=document.querySelector('[data-form=log]'); if(f) f.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path='%s/v116_%s_form.png' % (OUT, TAG))
    pg.locator('.condband').nth(3).click(); pg.wait_for_timeout(150)
    tap(pg, pg.locator('[data-act="save-log"]').first, 1800)
    pg.screenshot(path='%s/v116_%s_after_save.png' % (OUT, TAG))
    # 공유 카드
    tap(pg, pg.locator('[data-act="share-card"]').first, 1400)
    pg.screenshot(path='%s/v116_%s_share.png' % (OUT, TAG))
    pg.locator('#sheet .sheet__head [data-close]').first.click(); pg.wait_for_timeout(500)
    # 점수판
    tap(pg, pg.locator('[data-act="open-scoreboard"]').first, 1000)
    pg.screenshot(path='%s/v116_%s_score.png' % (OUT, TAG))
    pg.locator('#sbfull [data-sb-close]').first.click(); pg.wait_for_timeout(600)
    # 리포트
    tap(pg, pg.locator('[data-act="open-report"]').first, 1000)
    pg.screenshot(path='%s/v116_%s_report.png' % (OUT, TAG))
    pg.locator('.bgp__head [data-rpt-close]').first.click(); pg.wait_for_timeout(500)
    # 라켓
    pg.click('#hdrRacket'); pg.wait_for_timeout(1800)
    pg.screenshot(path='%s/v116_%s_racket.png' % (OUT, TAG))
    pg.locator('.rk3d__tab[data-rk-slot="grip"]').click(); pg.wait_for_timeout(700)
    pg.screenshot(path='%s/v116_%s_racket_grip.png' % (OUT, TAG))
    pg.locator('#sheet .sheet__head [data-close]').first.click(); pg.wait_for_timeout(500)
    # 커뮤니티 게스트 모집 시트
    pg.click('[data-tab="community"]'); pg.wait_for_timeout(700)
    wg = pg.locator('[data-act="write-guest"]').first
    if wg.count():
        tap(pg, wg, 1000)
        pg.screenshot(path='%s/v116_%s_guest.png' % (OUT, TAG))
    b.close()
print('shots done', TAG)
