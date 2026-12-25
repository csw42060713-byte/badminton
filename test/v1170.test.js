/* ============================================================
 * test/v1170.test.js — bm-v1.175.0 (2026-12-11 오전 9시 정기 수정)
 *
 *   12-11 07:00 아이디어(ideas.md) 1~3순위를 고정합니다.
 *
 *   1) 신규 무광 프레임 '포레스트 카본(forest)' — 레어 ❤2 · 짙은 숲빛 무광 카본
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸(무광 재질) · 공유 카드/영상 · 폰 바탕화면 파츠 정의
 *      · 서버 가격표(heart-rpc-v1.170-all.sql) 95품목 1:1
 *      · 이미 있던 15종(매트 실버·셀레스티얼 오팔 포함)은 순서·가격 그대로
 *   2) Day 22(로딩·진행 표시) — 공유 카드 저장 · 9:16 배경화면 저장/공유 · 하트 충전 시트
 *      출석/광고 단추를 누르자마자 disabled + 진행 문구로 잠그고, 성공·실패·예외 어느 쪽이든
 *      finally 자리에서 원래 상태로 되돌립니다(실패 뒤 다시 누를 수 있는지까지 검증).
 *   3) 버전 · 보호(실존 선수 이름 금지)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME_KEY = BM.seed.ME;

  /* =========================================================
   * 1. 신규 프레임 — 포레스트 카본
   * ========================================================= */

  test('v1.170 파츠: 포레스트 카본(레어 ❤2 · 짙은 숲빛 무광)이 프레임 16번째, 셀레스티얼 앞', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('frame');
    eq(list.length, 18, '프레임 18종');
    var it = RC.itemOf('frame', 'forest');
    ok(!!it, 'forest 실재');
    eq(it.name, '포레스트 카본', '이름');
    eq(it.color, '#1e4d3b', '짙은 숲빛');
    eq(it.heart, 2, '하트 2개');
    eq(RC.priceOf('frame', 'forest'), 2, '가격 2❤');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.finish, 'matte', '무광 마감');
    eq(it.shine, '#a8e6cf', '민트빛 하이라이트');
    includes(it.note || '', '무광', '특징 한 줄');
    /* 기본은 잠김 — 하트로 열면 그대로 유지됩니다 */
    eq(RC.isUnlocked(RC.blankCustom(), 'frame', 'forest'), false, '기본 잠김');
    eq(RC.normalizeCustom({ frame: 'forest', unlocked: ['frame:forest'] }).frame, 'forest', '연 뒤에는 그대로');
    /* 셀레스티얼 오팔(👑 최상위)은 여전히 맨 끝 */
    eq(list[list.length - 1].id, 'celestia', '셀레스티얼은 맨 끝 그대로');
    eq(list[list.length - 4].id, 'forest', '포레스트 카본');
    eq(list[list.length - 3].id, 'cobalt_carbon', '그 뒤에 코발트 카본');
    eq(list[list.length - 2].id, 'crimson_carbon', '그 뒤에 크림슨 카본(bm-v1.208.0)');
    /* 기존 15종은 순서·가격 그대로 */
    var before = ['matte', 'carbon', 'white', 'navy', 'red', 'onyx', 'gold', 'ice', 'emerald',
      'violet', 'rose', 'teal', 'copper', 'silver',
      'celestia'];
    eq(list.slice(0, 14).map(function (x) { return x.id; }).join(','), before.slice(0, 14).join(','), '기존 14종 순서 그대로');
    eq(RC.priceOf('frame', 'silver'), 3, '매트 실버 3❤ 그대로');
    eq(RC.priceOf('frame', 'celestia'), 7, '셀레스티얼 오팔 7❤ 그대로');
    eq(RC.priceOf('frame', 'matte'), 0, '매트 블랙 무료 그대로');
    eq(RC.itemsOf('frame').filter(function (x) { return x.free; }).length, 1, '무료 프레임 1종 그대로');
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
  });

  test('v1.170 파츠: 앱 전체 95품목 (파츠 91 + 바디 4)', function () {
    var RC = BM.racketcustom;
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 104, '파츠 92종(모션 5 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종');
    eq(RC.MOTIONS.length, 5, '모션 5종');
    eq(total + Object.keys(RC.BODIES).length, 108, '앱 96품목');
  });

  test('v1.170 2D: 미니 라켓(SVG)이 포레스트 카본을 숲빛 무광으로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ frame: 'forest', unlocked: ['frame:forest'] });
    includes(svg, 'stroke="#1e4d3b"', '숲빛 프레임 스트로크');
    includes(svg, 'stroke="#a8e6cf" stroke-width="1.3" stroke-linecap="round" opacity="0.42"', '무광 하이라이트 한 줄');
    excludes(svg, 'stroke="#a8e6cf" stroke-width="1.8"', '금속 반사(1.8)는 없다');
    /* 기존 프레임은 그대로 */
    includes(RC.svg({ frame: 'silver', unlocked: ['frame:silver'] }), 'stroke="#b7bec6"', '매트 실버 그대로');
    includes(RC.svg({ frame: 'celestia', unlocked: ['frame:celestia'] }), 'stroke="#3c3f8e"', '셀레스티얼 그대로');
    /* 공유 카드·영상은 이 drawRacket 한 곳을 지나갑니다 */
    includes(readRoot('js/sharecard.js'), 'RC.drawRacket(', '공유 카드 → drawRacket');
    includes(readRoot('js/sharevideo.js'), 'RC.drawRacket(', '영상 카드 → drawRacket');
  });

  test('v1.170 3D: 쇼룸이 숲빛·무광 마감·하이라이트를 그대로 받는다', function () {
    var R3 = BM.racket3d;
    var st = {
      ready: true, me: { key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식',
        gear: { custom: BM.racketcustom.normalizeCustom({ body: 'power77', frame: 'forest', string: 'lime',
          grip: 'mintcushion', stencil: 'none', charm: 'none', effect: 'none',
          unlocked: ['frame:forest', 'grip:mintcushion'] }) } },
      data: { records: [], gear: null }
    };
    var look = R3.lookOf({ store: { state: st } });
    eq(look.frame.id, 'forest', '3D가 받는 프레임 id');
    eq(look.frame.color, '#1e4d3b', '3D가 받는 숲빛');
    eq(look.frame.finish, 'matte', '3D가 받는 무광 마감');
    eq(look.frame.shine, '#a8e6cf', '3D가 받는 하이라이트');
    var js = readRoot('js/racket3d.js');
    includes(js, "var matte = !metal && look.frame.finish === 'matte';", '무광 재질 가지 그대로');
    includes(js, '포레스트 카본(forest)', '새 프레임이 3D 에서 어떤 재질로 그려지는지 적어 둔다');
  });

  test('v1.170 바탕화면: 팔레트·마감·설정창 목록에 포레스트 카본이 들어간다', function () {
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'FRAMES.put("forest", 0xFF1E4D3B);', '대표색 숲빛');
    includes(cfg, '{"forest", "matte"}', '무광 마감');
    includes(cfg, '{"forest", "포레스트 카본"}', '설정창 목록');
    eq(cfg.indexOf('{"forest", "포레스트 카본"}') < cfg.indexOf('{"celestia", "셀레스티얼 오팔"}'), true, '셀레스티얼 앞');
    includes(cfg, 'FRAMES.put("silver", 0xFFB7BEC6);', '기존 매트 실버 그대로');
    includes(cfg, 'FRAMES.put("celestia", 0xFF3C3F8E);', '기존 셀레스티얼 그대로');
    /* 웹은 앱으로 frameColor 를 PARTS 에서 그대로 보냅니다(새 프레임도 같은 길) */
    includes(readRoot('js/wallpaper.js'), "var it = RC && RC.itemOf ? RC.itemOf(slot, id) : null;", '파츠 색은 PARTS 한 곳에서');
    includes(readRoot('js/wallpaper.js'), "frameColor: color('frame', c.frame)", '프레임 색 전달');
  });

  test('v1.170 SQL: heart-rpc-v1.170-all.sql — 앱 가격표 95품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.226-all.sql');
    includes(sql, 'heart-rpc-v1.226-all.sql — bm-v1.226.0', '파일 머리');
    includes(sql, '108품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'frame:forest'   then 2", '포레스트 카본 2❤');
    includes(sql, "when 'frame:silver'   then 3", '지난 매트 실버 그대로');
    includes(sql, "when 'frame:celestia' then 7", '지난 셀레스티얼 그대로');
    includes(sql, "when 'grip:mintcushion' then 2", '지난 민트 쿠션 그대로');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, 'bm_racket_price 본문');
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
    eq(Object.keys(app).length, 108, '앱 96품목');
    eq(Object.keys(db).length, 108, '서버 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.164-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. Day 22 — 로딩·진행 표시 (disabled 잠금 & finally 복구)
   * ========================================================= */

  test('v1.170 로딩: 공유 카드 저장(PNG)이 누르자마자 잠그고 finally 에서 푼다', function () {
    var src = readRoot('js/sharecard.js');
    /* 연타 두 번째는 즉시 무시 · 첫 누름에서 바로 잠금 */
    includes(src, "if (btn.dataset.busy === '1' || btn.disabled) return;", '연타 차단');
    includes(src, "saveLabelEl.textContent = '저장 중…';", '진행 문구(저장 중…)');
    includes(src, "btn.setAttribute('aria-busy', 'true');", 'aria-busy');
    /* 성공·실패·예외 어느 쪽이든 release — then(release, release) 로 한 번만 */
    includes(src, '.then(release, release);', '성공·실패 모두 복구');
    includes(src, 'saveLabelEl.textContent = saveLabel0;', '원래 문구 복구');
    includes(src, 'btn.disabled = false;', '잠금 해제');
    includes(src, 'setTimeout(release, 15000)', '웹뷰가 toBlob 을 안 끝내도 15초에 단추만 풀림');
    includes(src, "BM.ui.toast('카드를 저장하지 못했어요 · 잠시 뒤 저장을 다시 눌러 주세요', 'error');", '실패 안내 + 재시도');
  });

  test('v1.170 로딩: 9:16 폰 배경화면 저장·공유가 진행 문구와 함께 잠기고 풀린다', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function pressBusy(btn, label)', '잠금 도우미 한 곳');
    includes(src, "var done = pressBusy(btn, '저장 중…');", '📥 파일로 저장 = 저장 중…');
    includes(src, "var done = pressBusy(btn, '준비 중…');", '📤 공유 = 준비 중…');
    includes(src, "var done = pressBusy(btn, '준비 중…');", '9:16 그림 만들기 = 준비 중…');
    includes(src, "if (typeof setTimeout === 'function') setTimeout(build, 16); else build();", '진행 문구를 먼저 그린 뒤 무거운 그림 만들기');
    includes(src, "lblEl.textContent = label;", '부제(.rkdl__sub)는 그대로, 이름 줄만 바꾼다');
    includes(src, 'btn.disabled = false;', '잠금 해제');
    includes(src, '.then(done, done);', '성공·실패 모두 복구');
    includes(src, "BM.ui.toast('배경화면을 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error');", '실패 안내 + 재시도');
  });

  /* 실제 잠금/복구 동작 — 가짜 단추로 실패 경로까지 돌려 봅니다 */
  function fakeBtn(withSub) {
    var cls = [];
    var sub = { textContent: '하루 1회', innerHTML: '하루 1회', isConnected: true };
    var b = {
      disabled: false,
      innerHTML: '<span class="charge__t">출석 체크</span><b class="charge__n">+1</b>',
      textContent: '',
      sub: sub,
      cls: cls,
      classList: {
        add: function (c) { if (cls.indexOf(c) < 0) cls.push(c); },
        remove: function (c) { cls = cls.filter(function (x) { return x !== c; }); b.cls = cls; },
        contains: function (c) { return cls.indexOf(c) >= 0; }
      },
      setAttribute: function (k, v) { b[k] = v; },
      removeAttribute: function (k) { delete b[k]; },
      querySelector: function (sel) { return withSub && sel === '[data-checkin-sub]' ? sub : null; }
    };
    return b;
  }

  test('v1.170 로딩: 출석 단추가 확인 중…으로 잠기고 실패해도 잠긴 채 멈추지 않는다', function () {
    ok(typeof BM.ads.pressRow === 'function', 'pressRow 노출(단위 테스트용)');
    var b = fakeBtn(true);
    var release = BM.ads.pressRow(b, '확인 중…', '[data-checkin-sub]');
    eq(b.disabled, true, '누르자마자 잠금');
    eq(b.sub.textContent, '확인 중…', '진행 문구는 부제 줄에');
    ok(b.classList.contains('is-busy'), '연타 차단 표시');
    eq(b['aria-busy'], 'true', 'aria-busy');
    /* 서버 실패 → finally 자리에서 release */
    return Promise.resolve({ ok: false, reason: 'error' }).then(function (r) {
      release();
      eq(r.ok, false, '실패로 끝남');
      eq(b.disabled, false, '실패해도 잠기지 않는다(다시 누를 수 있음)');
      eq(b.sub.innerHTML, '하루 1회', '원래 문구 복구');
      eq(b.classList.contains('is-busy'), false, '연타 차단 표시도 풀린다');
      ok(!('aria-busy' in b), 'aria-busy 제거');
      release();
      eq(b.disabled, false, '두 번 불러도 안전');
      /* 다시 눌렀을 때도 같은 규칙으로 동작(재시도 가능) */
      var again = BM.ads.pressRow(b, '확인 중…', '[data-checkin-sub]');
      eq(b.disabled, true, '재시도도 잠금');
      again();
      eq(b.disabled, false, '재시도 뒤 풀림');
    });
  });

  test('v1.170 로딩: 예외가 나도 단추가 풀리고, 쿨타임으로 잠겨 있던 상태는 그대로 돌아온다', function () {
    /* 부제 없는 단추(광고 보고 받기) — 통째로 문구가 바뀌었다가 원래 HTML 로 복구 */
    var b = fakeBtn(false);
    var release = BM.ads.pressRow(b, '광고 준비 중…', '[data-ad-sub]');
    eq(b.disabled, true, '잠금');
    eq(b.textContent, '광고 준비 중…', '진행 문구');
    release();
    eq(b.disabled, false, '풀림');
    eq(b.innerHTML.indexOf('출석 체크') >= 0, true, '원래 HTML 복구');

    /* 원래 잠겨 있던 단추는 풀어 주지 않고 그대로 다시 잠근다 */
    var c = fakeBtn(false);
    c.disabled = true;
    var r2 = BM.ads.pressRow(c, '확인 중…', '[data-checkin-sub]');
    eq(c.disabled, true, '잠겨 있던 단추는 잠금 유지');
    r2();
    eq(c.disabled, true, '풀어도 원래 잠김 상태 그대로(쿨타임 무시하지 않음)');
  });

  test('v1.170 로딩: 충전 시트가 출석·광고 단추를 잠그고, 1초 타이머가 그 잠금을 풀지 않는다', function () {
    var ads = readRoot('js/ads.js');
    includes(ads, "var crelease = pressRow(b, '확인 중…', '[data-checkin-sub]');", '출석 = 확인 중…');
    includes(ads, '.then(crelease, crelease);', '출석도 성공·실패 모두 복구');
    includes(ads, "UI.toast('출석 체크를 하지 못했어요 · 잠시 뒤 다시 시도해 주세요', 'error');", '출석 실패 안내 + 재시도');
    includes(ads, "if (b.classList.contains('is-busy')) return;", '연타 차단(출석·광고)');
    includes(ads, "if (b.hasAttribute('data-ad-fill')) b.textContent = '광고 준비 중…';", '광고 진행 문구');
    includes(ads, 'b.disabled = true;', '광고 단추도 disabled 로 잠금');
    includes(ads, 'b.disabled = busyWasDisabled;', '원래 잠김 상태로 복구');
    /* 1초 타이머가 광고를 보는 동안 단추를 다시 열지 않는다 */
    includes(ads, "if (row && !row.classList.contains('is-busy')) row.disabled = !s.canWatchAd;", '타이머가 잠금을 풀지 않음');
    includes(ads, "if (!af.classList.contains('is-busy')) af.disabled = !s.canWatchAd;", '큰 광고 단추도 마찬가지');
    /* 기존 동작 보호 */
    includes(ads, 'if (s.nextAdInSec > 0) startTicker(w);', '쿨타임 카운트다운 그대로');
    includes(ads, "if (wrap && typeof UI.onSheetClose === 'function') UI.onSheetClose(stop);", '닫히면 타이머 정지 그대로');
    includes(ads, 'reopen(live().balance >= need);', '채워지면 이어서 버튼 그대로');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.170 버전: sw · app · push · 3D rev · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.228.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.228.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.228.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.228.0'", '3D 모듈 버전');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.228.0', 'TWA 이름');
    eq(twa.appVersion, '1.228.0', 'TWA appVersion');
    eq(twa.appVersionCode, 225, 'TWA 코드(직전 165 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1170.test.js', '테스트 목록');
  });

  test('v1.170 보호: 새 코드·문구에 실존 선수 이름이 없고, 기존 가격·구조는 그대로', function () {
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/ads.js', 'js/sharecard.js',
      'supabase/heart-rpc-v1.196-all.sql', 'android-wallpaper/v14/WallpaperConfig.java', 'app.js'];
    files.forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var RC = BM.racketcustom;
    /* 저장값·가격 보호 — 예전에 산 파츠는 그대로 열린다 */
    eq(RC.normalizeCustom({ frame: 'silver', unlocked: ['frame:silver'] }).frame, 'silver', '예전 저장값(silver) 그대로');
    eq(RC.normalizeCustom({ frame: 'celestia', unlocked: ['frame:celestia'] }).frame, 'celestia', '예전 저장값(celestia) 그대로');
    eq(RC.normalizeCustom({ frame: '없는프레임' }).frame, RC.PARTS.frame.items[0].id, '모르는 값은 기본 프레임으로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
