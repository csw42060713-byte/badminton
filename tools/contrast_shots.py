import functools, http.server, socketserver, threading, sys
from playwright.sync_api import sync_playwright

TAG = sys.argv[1] if len(sys.argv) > 1 else 'after'
ROOT = '/workspace/work/bm-check'; PORT = 9041
OUT = ROOT + '/downloads'

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = """(profile)=>{localStorage.clear();sessionStorage.clear();localStorage.setItem('bm_backend_v1',JSON.stringify('local'));localStorage.setItem('bm_auth_v1',JSON.stringify({kind:'guest',guest:true,name:'조환비',at:new Date().toISOString(),onboardedAt:'2026-11-01 09:00:00',profile:profile}));localStorage.setItem('bm_seen_v1',JSON.stringify(true));return true;}"""

def boot(pg, theme):
    pg.goto('http://127.0.0.1:%d/index.html?nocache=contrast' % PORT, wait_until='load')
    pg.evaluate(AUTH, {'nick': '조환비', 'level': 'C조', 'discipline': '복식', 'region': '경기', 'club': '나래울',
                       'onboardedAt': '2026-11-01 09:00:00', 'theme': {'theme': theme}})
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for theme in ('th_def', 'th_night'):
        name = 'light' if theme == 'th_def' else 'dark'
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='allow',
                            user_agent='Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        pg = ctx.new_page()
        boot(pg, theme)
        pg.evaluate("""(t) => {
          try { const st = BM.app.ctx.store.state; if (st.me) { st.me.theme = st.me.theme || {}; st.me.theme.theme = t; }
            document.documentElement.setAttribute('data-theme', t); BM.app.repaint(); } catch (e) {}
        }""", theme)
        pg.wait_for_timeout(400)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")

        # 1) 라켓 꾸미기 — 참 탭을 열고 파츠 칸이 보이는 자리까지 스크롤
        pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
        pg.wait_for_timeout(1600)
        pg.evaluate("""() => { const t = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]')).find(x => x.getAttribute('data-rk-slot')==='charm'); if (t) t.click(); }""")
        pg.wait_for_timeout(500)
        pg.evaluate("() => { const c=document.querySelector('.sheet__body'); if (c) c.scrollTop = 1180; }")
        pg.wait_for_timeout(400)
        pg.screenshot(path='%s/1223-218-contrast-%s-%s-racket.png' % (OUT, TAG, name))

        # 2) 공유 카드 시트 (첫 화면)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(300)
        pg.evaluate("() => BM.sharecard.open(BM.app.ctx, { mode: 'today' })")
        pg.wait_for_timeout(1500)
        pg.screenshot(path='%s/1223-218-contrast-%s-%s-share.png' % (OUT, TAG, name))
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(300)

        # 3) 하트 시트
        pg.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, {})")
        pg.wait_for_timeout(800)
        pg.screenshot(path='%s/1223-218-contrast-%s-%s-heart.png' % (OUT, TAG, name))
        pg.evaluate("() => BM.ui.closeSheet()")
        ctx.close()
    b.close()
httpd.shutdown()
print('shots', TAG)
