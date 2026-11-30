/* ============================================================
 * test/v1105.test.js — bm-v1.115.0
 *
 *   ① [커스텀 라켓] 📸 내 라켓 자랑하기 — 3D 스냅샷 + 파츠·세트 배지·각인 + 셔틀릭스
 *      워터마크를 한 장의 인스타 카드(4:5 · 9:16)로 합치는 값·배치·그리기
 *      + 새 파츠 '챔피언 스타' 스텐실(가격표 포함)
 *   ② [하트 동기화] heart_balance 가 매칭 '수락 응답(수정 행)'도 세도록 보정
 *      + 앱이 서버 잔액을 확인해 2하트 차이를 안내(syncHearts · syncText)
 *   ③ [UI 폴리싱] 일지 저장 직후 아래 공유 바가 본문 마지막 줄을 덮지 않게 여백
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var RC = BM.racketcustom, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };
  function stateWith(custom, hearts) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { custom: custom };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME), drafts: {}, ui: {},
      hearts: { balance: hearts == null ? 9 : hearts }
    };
  }

  /* 그리기만 확인하는 가짜 2D 컨텍스트 */
  function mockCtx() {
    var log = { texts: [], images: 0, fills: 0, strokes: 0 };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      canvas: { width: 1080, height: 1350 },
      textAlign: '', textBaseline: '', font: '', fillStyle: '', strokeStyle: '',
      lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1,
      createLinearGradient: grad, createRadialGradient: grad,
      measureText: function (text) { return { width: String(text).length * 16 }; },
      fillText: function (text) { log.texts.push(String(text)); },
      drawImage: function () { log.images++; },
      beginPath: function () {}, closePath: function () {},
      moveTo: function () {}, lineTo: function () {}, quadraticCurveTo: function () {},
      arc: function () {}, ellipse: function () {}, rect: function () {}, clip: function () {},
      fill: function () { log.fills++; }, stroke: function () { log.strokes++; },
      fillRect: function () {}, clearRect: function () {},
      save: function () {}, restore: function () {}
    };
    return { ctx: g, log: log };
  }

  /* ============================================================
   * 1. 📸 내 라켓 자랑 카드 — 값
   * ============================================================ */

  function customOf(parts) {
    var c = RC.blankCustom();
    Object.keys(parts || {}).forEach(function (k) {
      c[k] = parts[k];
      c.unlocked.push(k + ':' + parts[k]);
    });
    return c;
  }

  test('v1.105 자랑 카드: 장착 파츠·바디·등급·각인이 카드 값으로 그대로 나온다', function () {
    var st = stateWith(customOf({
      body: 'aero', frame: 'gold', string: 'lime', grip: 'towel', stencil: 'star', initial: 'SW'
    }));
    var m = RC.cardModel(st);
    eq(m.brand, 'SHUTTLIX', '브랜드');
    eq(m.brandKo, '셔틀릭스', '한글 브랜드');
    eq(m.body, '스피드 에어로', '바디 이름');
    eq(m.rarity, RC.topRarity(RC.normalizeCustom(st.me.theme.gear.custom)).name, '등급');
    eq(m.ink, 'SW', '그립 각인');
    var labels = m.parts.map(function (p) { return p.label + ':' + p.name; });
    includes(labels.join('|'), '테두리:챔피언 골드', '테두리(프레임)');
    includes(labels.join('|'), '거트:형광 라임', '거트');
    includes(labels.join('|'), '그립:타월 베이지', '그립');
    includes(labels.join('|'), '스텐실:챔피언 스타', '스텐실');
    ok(labels.length === 4, '없음 파츠(참·효과)는 카드에서 빠진다 → ' + labels.join(','));
    eq(m.hidden.total, RC.HIDDEN_SETS.length, '히든 전체 수');
  });

  test('v1.105 자랑 카드: 세트가 발동 중이면 세트 이름·문구·색이 배지로 들어간다', function () {
    var set = RC.SETS[0];
    /* 첫 세트의 조건을 그대로 맞춥니다 (need = [slot, id | [ids]]) */
    var custom = RC.blankCustom();
    set.need.forEach(function (n) {
      var ids = RC.needIds(n);
      custom[n[0]] = ids[0];
      custom.unlocked.push(n[0] + ':' + ids[0]);
    });
    var m = RC.cardModel(stateWith(custom));
    ok(m.set, '세트 배지');
    eq(m.set.name, set.name, '세트 이름');
    eq(m.set.tag, set.tag, '세트 문구');
    ok(/^#[0-9a-fA-F]{6}$/.test(m.set.color), '세트 색');
  });

  test('v1.105 자랑 카드: 기본 라켓은 세트 없이 히든 0부터 시작한다', function () {
    var m = RC.cardModel(stateWith(null));
    eq(m.set, null, '기본은 세트 없음');
    eq(m.hidden.found, 0, '히든 0');
    eq(m.body, '파워 77', '기본 바디');
  });

  test('v1.105 자랑 카드: 비율은 4:5(1080×1350) · 9:16(1080×1920) 두 가지', function () {
    eq(RC.CARD_RATIOS.length, 2, '두 비율');
    var a = RC.cardLayout('4x5'), b = RC.cardLayout('9x16');
    eq(a.w + 'x' + a.h, '1080x1350', '피드');
    eq(b.w + 'x' + b.h, '1080x1920', '스토리');
    [a, b].forEach(function (L) {
      ok(L.shot.w > L.w * 0.7, '라켓 칸 폭 ' + L.shot.w);
      ok(L.shot.h > L.h * 0.4, '라켓 칸 높이 ' + L.shot.h);
      ok(L.footY > L.shot.y + L.shot.h - 2, '발 칸이 라켓 아래');
      ok(L.footY < L.h, '발 칸이 카드 안');
    });
    eq(RC.cardRatioOf('nope').id, '4x5', '모르는 값은 피드');
  });

  test('v1.105 자랑 카드: 캔버스에 브랜드·바디·파츠·워터마크가 글자로만 그려진다', function () {
    var st = stateWith(customOf({ body: 'control', frame: 'carbon', string: 'pink', grip: 'mint', initial: 'ACE' }));
    var m = RC.cardModel(st);
    var shot = { width: 540, height: 675 };
    var mock = mockCtx();
    RC.paintCard(mock.ctx, m, '4x5', shot);
    var text = mock.log.texts.join(' | ');
    includes(text, 'SHUTTLIX', '브랜드');
    includes(text, '셔틀릭스', '한글 브랜드');
    includes(text, '내 라켓', '제목');
    includes(text, '컨트롤 아크', '바디 이름');
    includes(text, '테두리 스텔스 카본', '파츠 이름');
    includes(text, '각인 ACE', '각인');
    includes(text, '셔틀릭스(Shuttlix)', '워터마크');
    ok(mock.log.images >= 1, '3D 스냅샷을 그린다');
    /* 스냅샷이 없어도 카드는 그려진다 */
    var mock2 = mockCtx();
    RC.paintCard(mock2.ctx, m, '9x16', null);
    includes(mock2.log.texts.join(' '), '컨트롤 아크', '스냅샷 없이도 값은 들어간다');
  });

  test('v1.105 자랑 카드: 닉네임에 HTML 을 넣어도 카드 글자로만 그려진다', function () {
    var st = stateWith(null);
    st.me.nick = '<img src=x onerror=alert(1)>';
    var m = RC.cardModel(st);
    var mock = mockCtx();
    RC.paintCard(mock.ctx, m, '4x5', null);
    var text = mock.log.texts.join(' | ');
    /* 캔버스 fillText 로만 들어가므로 태그가 실행되지 않습니다(HTML 로 파싱되지 않음) */
    includes(text, '<img', '글자 그대로만 그려진다');
    /* 시트 HTML(버튼 줄)에는 사용자 글자가 섞이지 않는다 */
    var body = RC.bragHtml();
    includes(body, 'data-rk-brag="1"', '자랑하기 버튼');
    includes(body, '내 라켓 자랑하기', '버튼 글자');
    excludes(body, 'onerror', '버튼 줄에 사용자 글자 없음');
  });

  test('v1.105 자랑 카드: 시트의 3D 바로 아래에 자랑하기 버튼이 있다', function () {
    var html = RC.sheetBody(stateWith(null));
    var i3d = html.indexOf('data-rk-3d');
    var ibrag = html.indexOf('data-rk-brag="1"');
    var ipick = html.indexOf('data-rk-pick');
    ok(i3d > 0 && ibrag > 0 && ipick > 0, '세 자리가 모두 있다');
    ok(i3d < ibrag && ibrag < ipick, '3D → 자랑하기 → 파츠 고르기 순서');
    ok(RC.CARD_RATIOS.length === 2, '카드 비율 두 가지');
  });

  /* ============================================================
   * 2. 새 파츠 — 챔피언 스타 스텐실
   * ============================================================ */

  test('v1.105 파츠: 챔피언 스타 스텐실은 3하트 에픽이고 기본은 잠겨 있다', function () {
    var it = RC.itemOf('stencil', 'star');
    ok(it, '파츠가 있다');
    eq(it.name, '챔피언 스타', '이름');
    eq(RC.priceOf('stencil', 'star'), 3, '3하트');
    eq(RC.rarityOf(it.rarity).name, '에픽', '에픽');
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'star'), false, '기본은 잠김');
    eq(RC.freeId('stencil'), 'none', '기본 스텐실은 그대로 없음');
    /* 기존 스텐실 4종은 그대로 */
    ['x', 'bolt', 'crown', 'shuttle'].forEach(function (id) {
      ok(RC.itemOf('stencil', id), '기존 스텐실 ' + id + ' 유지');
    });
    /* 2D/미니 SVG 에서도 별이 그려진다(없는 id 는 빈 도형) */
    var mine = RC.svg(RC.normalizeCustom({ stencil: 'star', unlocked: ['stencil:star'] }));
    var none = RC.svg(RC.normalizeCustom({ stencil: 'none' }));
    ok(mine.length > 0 && mine !== none, '별 스텐실이 그림에 들어간다');
  });

  test('v1.105 파츠: 새 파츠 가격이 서버 가격표(v1.95·v1.105)에도 있다', function () {
    if (!hasNode) return;
    ['supabase/heart-rpc-v1.95-all.sql', 'supabase/heart-rpc-v1.105-all.sql'].forEach(function (f) {
      var sql = readRoot(f);
      includes(sql, "when 'stencil:star'", f + ' 가격표');
    });
  });

  /* ============================================================
   * 3. 하트 동기화 — 매칭 1건 2하트 차이
   * ============================================================ */

  test('v1.105 하트 SQL: 매칭 수락 응답(수정 행)을 서버 잔액에서도 뺀다', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.105-all.sql');
    includes(sql, 'create or replace function public.heart_balance', 'heart_balance 재정의');
    includes(sql, "p.type = '수정'", '수정(응답) 행을 본다');
    includes(sql, "->> 'charged'", '차감값');
    includes(sql, "->> 'payOn'", '수락 때 지불 규칙');
    includes(sql, "coalesce(r.win, '') <> '수락'", '이중 차감 방지');
    includes(sql, 'x.author = r.target', '응답한 사람 = 요청 상대만 인정');
    includes(sql, 'stencil:star', '새 파츠 가격');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝');
    /* v1.99 가 세던 항목은 그대로 남아 있다 */
    ['출석하트', '광고하트', '하트합치기', '선물하트', '내하트사용', '꾸미기구매', '후기하트'].forEach(function (t2) {
      includes(sql, t2, t2 + ' 계산 유지');
    });
  });

  test('v1.105 하트: 앱·서버 가격표가 85개 품목으로 같다', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.112-all.sql');
    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, '가격표 본문');
    var db = {};
    (m[0].match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    eq(Object.keys(app).length, 85, '앱 85개');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
  });

  test('v1.105 하트: syncHearts 가 서버 잔액과 화면 잔액의 차이를 돌려준다', function () {
    var shop = [];
    var fake = {
      mode: 'supabase',
      bootstrap: function () {
        return Promise.resolve({
          me: { key: BM.seed.ME, nick: '나래', theme: { theme: 'th_night' } },
          rows: [], syncedAt: ''
        });
      },
      heartBalance: function (key) {
        shop.push(key);
        return Promise.resolve({ ok: true, balance: 1 });
      },
      append: function () { return Promise.resolve({ id: 'x' }); },
      update: function () { return Promise.resolve({ id: 'x' }); },
      remove: function () { return Promise.resolve({ id: 'x' }); },
      resetDemo: function () { return Promise.resolve({ ok: false }); }
    };
    var store = BM.store.createStore({ api: fake });
    return store.actions.init().then(function () {
      var res = store.actions.syncHearts({ force: true });
      return Promise.resolve(res).then(function (r) {
        ok(r.ok, '확인 성공');
        eq(r.server, 1, '서버 잔액');
        eq(r.app, 3, '화면 잔액(기본 3)');
        eq(r.drift, 2, '2하트 차이');
        eq(store.state.ui.heartsSync.server, 1, '기억해 둔다');
        eq(shop[0], BM.seed.ME, '내 키로 묻는다');
        /* 20초 안에는 서버를 다시 부르지 않는다 */
        var again = store.actions.syncHearts();
        eq(shop.length, 1, '짧은 시간 안 재호출 없음');
        eq(again.cached, true, '기억한 값');
      });
    });
  });

  test('v1.105 하트: 서버 잔액이 화면과 다를 때만 하트 시트에 한 줄이 붙는다', function () {
    eq(BM.ads.syncText(null), '', '기록 없으면 없음');
    function storeWith(server, balance) {
      return { state: { ui: { heartsSync: { server: server, at: Date.now() } }, data: { hearts: { balance: balance } } } };
    }
    eq(BM.ads.syncText(storeWith(1, 3)), '서버 확인 잔액 ❤ 1개 · 화면과 2개 차이를 맞추는 중', '2하트 차이');
    eq(BM.ads.syncText(storeWith(3, 3)), '', '같으면 조용히');
    eq(BM.ads.syncText(storeWith(5, 3)), '서버 확인 잔액 ❤ 5개 · 화면과 2개 차이를 맞추는 중', '반대 방향도 안내');
    includes(readRoot('js/ads.js'), 'data-heart-sync', '시트 본문 지점');
  });

  test('v1.105 하트: 서버가 돌려준 잔액을 기억해 둔다(noteServerBalance)', function () {
    var fake = {
      mode: 'supabase',
      bootstrap: function () {
        return Promise.resolve({ me: { key: BM.seed.ME, nick: '나래', theme: { theme: 'th_night' } }, rows: [], syncedAt: '' });
      },
      rpc: function (name) {
        if (name === 'heart_ad_reward') {
          return Promise.resolve({
            ok: true, gained: 1, base: 1, balance: 7, remaining: 4, nextAdInSec: 30,
            row: { id: 'hrt_1', type: '광고하트', date: '2026-11-29', likes: 1, note: '', target: '', user_key: BM.seed.ME, created_at: '2026-11-29 09:00:00' }
          });
        }
        return Promise.resolve({ ok: false, reason: 'unknown' });
      },
      append: function () { return Promise.resolve({ id: 'x' }); },
      update: function () { return Promise.resolve({ id: 'x' }); },
      remove: function () { return Promise.resolve({ id: 'x' }); },
      resetDemo: function () { return Promise.resolve({ ok: false }); }
    };
    var store = BM.store.createStore({ api: fake });
    return store.actions.init().then(function () {
      return Promise.resolve(store.actions.watchAd({ txId: 'tx-v1105' })).then(function (res) {
        eq(res.ok, true, '광고 적립');
        var sync = store.state.ui.heartsSync || {};
        eq(sync.server, 7, '서버가 알려 준 잔액을 기억');
        ok(sync.at > 0, '시각도 기록');
      });
    });
  });

  test('v1.105 하트: 기기 저장(체험) 모드에서는 서버 확인을 건너뛴다', function () {
    /* 서버 잔액 함수(heartBalance)가 없는 백엔드 = 기기 저장(체험)·시트 브리지 */
    var fake = {
      mode: 'local',
      bootstrap: function () {
        return Promise.resolve({ me: { key: BM.seed.ME, nick: '나래', theme: { theme: 'th_night' } }, rows: [], syncedAt: '' });
      },
      append: function () { return Promise.resolve({ id: 'x' }); },
      update: function () { return Promise.resolve({ id: 'x' }); },
      remove: function () { return Promise.resolve({ id: 'x' }); },
      resetDemo: function () { return Promise.resolve({ ok: false }); }
    };
    var store = BM.store.createStore({ api: fake });
    return store.actions.init().then(function () {
      var r = store.actions.syncHearts({ force: true });
      ok(!r.ok, '서버 없음');
      eq(r.reason, 'local', '이유');
      eq(store.state.ui.heartsSync, undefined, '기록을 만들지 않는다');
    });
  });

  /* ============================================================
   * 4. 일지 아래 공유 바 — 본문을 덮지 않게
   * ============================================================ */

  test('v1.105 여백: 공유 바가 떠 있는 동안만 일지 본문 아래 여백이 늘어난다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.main > .view[data-view="log"] { padding-bottom: 104px; }', '기존 여백 유지');
    var m = css.match(/body\.has-saveshare \.main > \.view\[data-view="log"\] \{ padding-bottom: (\d+)px; \}/);
    ok(m, '바가 떠 있을 때 규칙');
    ok(Number(m[1]) >= 170, '덮이지 않을 만큼(>=170px) → ' + (m && m[1]));
    var js = readRoot('app.js');
    includes(js, "classList.add('has-saveshare')", '바가 뜨면 클래스 추가');
    includes(js, "classList.remove('has-saveshare')", '바가 사라지면 해제');
  });

  /* ============================================================
   * 5. 보호 · 버전
   * ============================================================ */

  test('v1.105 보호: 기존 파츠·모션·바디 가격과 칸은 그대로다', function () {
    eq(RC.MOTIONS.join(','), 'twist,showcase,flip,prismspin', '모션 4종');
    eq(RC.BODY_IDS.join(','), 'power77,aero,control,smash', '바디 4종');
    eq(RC.priceOf('frame', 'matte'), 0, '매트 무료');
    eq(RC.priceOf('frame', 'gold'), 4, '챔피언 골드 4');
    eq(RC.priceOf('grip', 'towel'), 3, '타월 3');
    eq(RC.priceOf('effect', 'aurora'), 3, '오로라 3');
    eq(RC.priceOf('motion', 'flip'), 3, '플립 3');
    eq(RC.INK_MAX, 6, '각인 6자');
    includes(RC.sheetBody(stateWith(null)), 'data-rk-share="1"', '공유 카드에 넣기 유지');
    includes(RC.sheetBody(stateWith(null)), 'data-rk-wallpaper="1"', '바탕화면 유지');
    includes(RC.sheetBody(stateWith(null)), 'data-rk-hearts="1"', '하트 모으기 유지');
  });

  test('v1.105 버전: sw · app · push · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.115.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.115.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.115.0'", 'push.js');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.115.0', 'TWA 이름');
    eq(twa.appVersionCode, 109, 'TWA 버전 코드');
    includes(readRoot('README.md'), 'bm-v1.115.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1105.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
