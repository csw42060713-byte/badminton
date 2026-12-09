/* ============================================================
 * test/v1106.test.js — bm-v1.138.0
 *
 *   ① [관리자] 승우 님 계정 `⚡ 바로 완성하기` 전체 허용 — 공개 4종 + 히든 7종 모두,
 *      미보유 파츠·발견 전 히든이라도 버튼이 뜨고, 누르면 하트 0으로 자동 해금·장착
 *   ② [도감 스포일러] 일반 유저가 아직 발견하지 못한 히든 0~1개 상태에서는 정답 파츠
 *      이름·색이 절대 보이지 않는다(2개 이상 근접 힌트는 그대로)
 *   ③ [안내] 일반 유저가 조건을 못 채운 공개 세트에 '왜 ⚡ 버튼이 없는지' 한 줄
 *   ④ [전체화면] 3D 전체화면에서 도감(펼침 ▴)이 어떤 상태에서도 남지 않는다(CSS+DOM)
 *   ⑤ 보호(기존 세트·스매시·모션·3D) · 버전
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var RC = BM.racketcustom;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function readJson(file) { return JSON.parse(readRoot(file)); }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };
  function stateOf(custom, admin, hearts) {
    var st = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME)), rows: [],
      data: BM.store.derive([], BM.seed.ME), drafts: {}, ui: {},
      hearts: { balance: hearts == null ? 10 : hearts }
    };
    st.me.theme = { theme: 'th_night', avatar: '🦋', gear: { custom: custom || null } };
    if (admin) st.me.admin = true;
    return st;
  }
  /* 파츠를 입되 '열지 않은' 상태(잠금)까지 그대로 만드는 helper */
  function custom(o) { return RC.normalizeCustom(o); }
  function bare() { return { body: 'power77', frame: 'matte', string: 'lime', grip: 'black', effect: 'none', unlocked: [] }; }

  /* 비밀 줄 하나만 잘라 옵니다: data-rk-need="<id>:<hits>" ~ </li> */
  function secretRow(html, id, hits) {
    var at = html.indexOf('data-rk-need="' + id + ':' + hits + '"');
    if (at < 0) return '';
    var end = html.indexOf('</li>', at);
    return html.slice(Math.max(0, at - 120), end);
  }
  function hitsOf(c, set) { return RC.setHit(c, set).hits; }
  /* 줄 안에서 조건 칸(정답 파츠가 나오면 안 되는 곳)만 잘라 봅니다 */
  function bitsOf(row) {
    var at = row.indexOf('<em class="rkset__c">');
    if (at < 0) return '';
    return row.slice(at, row.indexOf('</em>', at));
  }
  function partName(slot, id) {
    var it = RC.itemOf(slot, id);
    return it ? it.name : id;
  }

  /* ============================================================
   * ① 관리자 계정 — 11종 전부 바로 완성
   * ============================================================ */

  test('v1.106 관리자: 공개 6종 + 히든 10종 모두 "⚡ 바로 완성하기" 대상이다', function () {
    eq(RC.SETS.length, 16, '세트 16종');
    eq(RC.HIDDEN_SETS.length, 10, '히든 10종');
    var c = custom(bare());
    RC.SETS.forEach(function (s) {
      ok(RC.setMine(c, s, true), '관리자 · ' + s.name + ' 가능');
    });
    /* 일반 유저 규칙은 그대로 — 하나도 못 열었으면 공개 세트도 아직 불가 */
    RC.SETS.forEach(function (s) {
      eq(RC.setMine(c, s, false), false, '일반 유저 · ' + s.name + ' 그대로 막힘');
    });
  });

  test('v1.106 관리자: 발견 전 히든 줄에도 ⚡ 버튼이 서고, 일반 유저에게는 없다', function () {
    var c = custom(bare());
    var adminHtml = RC.setBonusHtml(stateOf(c, true));
    var userHtml = RC.setBonusHtml(stateOf(c, false));
    RC.HIDDEN_SETS.forEach(function (s) {
      includes(adminHtml, 'data-rk-apply-set="' + s.id + '"', '관리자 · 미발견 히든 ' + s.id + ' 버튼');
      excludes(userHtml, 'data-rk-apply-set="' + s.id + '"', '일반 유저 · 미발견 히든 ' + s.id + ' 버튼 없음');
      includes(adminHtml, 'aria-label="히든 조합 바로 완성하기"', '히든은 이름을 숨긴 스크린리더 이름');
    });
    /* 공개 4종도 관리자는 전부 버튼 */
    RC.SETS.filter(function (s) { return !s.hidden; }).forEach(function (s) {
      includes(adminHtml, 'data-rk-apply-set="' + s.id + '"', '관리자 · 공개 ' + s.id + ' 버튼');
    });
    /* 지금 발동 중인 세트는 버튼 대신 '이미 적용 중' */
    var on = custom({ body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', effect: 'none',
      unlocked: ['frame:gold', 'string:gold', 'grip:gold'] });
    var onHtml = RC.setBonusHtml(stateOf(on, true));
    includes(onHtml, '<em class="rkset__on">이미 적용 중</em>', '발동 중 표시');
    excludes(onHtml, 'data-rk-apply-set="thunderGold"', '발동 중에는 버튼 없음');
  });

  test('v1.106 관리자: 적용하면 미보유 파츠를 하트 0으로 열어 바로 장착·저장한다', function () {
    var state = stateOf(custom(bare()), true, 3);
    var saved = null;
    var spent = 0;
    state.actions = {
      setGear: function (patch) { saved = patch.custom; state.me.theme.gear.custom = patch.custom; return { ok: true }; },
      buyRacketPart: function () { spent++; return Promise.resolve({ ok: false }); }
    };
    var ctx = { store: { state: state }, actions: state.actions };
    eq(RC.applySet(null, ctx, 'phantom'), true, '히든 팬텀 적용');
    ok(saved, '저장 호출');
    var after = RC.customOf(state.me);
    eq([after.frame, after.string, after.grip, after.effect].join('/'), 'onyx/black/violet/void', '조건 파츠로 교체');
    ['frame:onyx', 'string:black', 'grip:violet', 'effect:void'].forEach(function (k) {
      ok(after.unlocked.indexOf(k) >= 0, '자동 해금 ' + k);
    });
    eq(RC.activeSet(after).set.id, 'phantom', '그 자리에서 세트 발동');
    eq(state.hearts.balance, 3, '하트는 그대로');
    eq(spent, 0, '구매 경로를 부르지 않는다');
  });

  test('v1.106 관리자: 16종을 하나씩 다 입혀도 전부 발동한다', function () {
    RC.SETS.forEach(function (s) {
      var state = stateOf(custom(bare()), true, 0);
      state.actions = { setGear: function (p) { state.me.theme.gear.custom = p.custom; return { ok: true }; } };
      var ctx = { store: { state: state }, actions: state.actions };
      eq(RC.applySet(null, ctx, s.id), true, s.name + ' 적용');
      var after = RC.customOf(state.me);
      var act = RC.activeSet(after);
      ok(act && act.set.id === s.id, s.name + ' 발동 → ' + (act ? act.set.id : '없음'));
      s.need.forEach(function (n) {
        var ids = Array.isArray(n[1]) ? n[1] : [n[1]];
        ok(ids.indexOf(after[n[0]]) >= 0, s.name + ' · ' + n[0] + ' 조건 충족');
        ok(after.unlocked.indexOf(n[0] + ':' + after[n[0]]) >= 0 || RC.priceOf(n[0], after[n[0]]) === 0,
          s.name + ' · ' + n[0] + ' 해금 기록');
      });
    });
  });

  /* ============================================================
   * ② 도감 스포일러 — 0~1개에서는 정답 파츠 이름·색이 없다
   * ============================================================ */

  test('v1.106 스포일러: 미발견 히든 0~1개 일치 — 감성 힌트·? 자리만, 정답 파츠 이름은 0개', function () {
    var c = custom(bare());
    var html = RC.setBonusHtml(stateOf(c, false));
    RC.HIDDEN_SETS.forEach(function (s) {
      var hits = hitsOf(c, s);
      ok(hits <= 1, s.name + ' 출발 상태는 0~1개');
      var row = secretRow(html, s.id, hits);
      ok(row, s.name + ' 비밀 줄이 있다');
      includes(row, '??? 히든 조합', '제목은 ???');
      includes(row, '맞출수록 힌트가 열려요', '감성 힌트 한 줄');
      excludes(row, s.hint, s.name + ' 정답 조합(s.hint) 없음');
      var bits = bitsOf(row);
      ok(bits.indexOf('? ') >= 0, s.name + ' 조건 칸은 ? 로만');
      /* 이미 맞은 칸(0~1개)은 ✓ 로 보여도 되지만, 안 맞은 칸의 정답 이름은 절대 없습니다 */
      s.need.forEach(function (n) {
        var ids = Array.isArray(n[1]) ? n[1] : [n[1]];
        if (ids.indexOf(c[n[0]]) >= 0) return;
        ids.forEach(function (id) { excludes(bits, partName(n[0], id), s.name + ' · 정답 파츠 이름 "' + partName(n[0], id) + '" 없음'); });
      });
      excludes(row, 'data-rk-apply-set', s.name + ' · 아직 버튼 없음');
    });
  });

  test('v1.106 스포일러: 1개만 맞은 상태에서도 나머지 정답 파츠는 보이지 않는다', function () {
    var c = custom({ body: 'power77', frame: 'onyx', string: 'lime', grip: 'black', effect: 'none',
      unlocked: ['frame:onyx'] });
    var html = RC.setBonusHtml(stateOf(c, false));
    var row = secretRow(html, 'phantom', 1);
    ok(row, '팬텀 1/4 줄');
    var bits = bitsOf(row);
    includes(bits, '✓ 프레임', '이미 맞은 칸은 ✓');
    includes(bits, '? 스트링', '안 맞은 칸은 ?');
    /* 나머지(거트·그립·효과) 정답 이름은 어떤 것도 나오면 안 됩니다 */
    var s = RC.setById('phantom');
    s.need.slice(1).forEach(function (n) {
      var ids = Array.isArray(n[1]) ? n[1] : [n[1]];
      ids.forEach(function (id) {
        excludes(bits, partName(n[0], id), '팬텀 나머지 정답 "' + partName(n[0], id) + '" 없음');
      });
    });
    excludes(row, s.hint, '정답 조합 문장 없음');
  });

  test('v1.106 스포일러: 2개 이상 맞으면 예전처럼 나머지 조건을 열어 준다(승인된 규칙 유지)', function () {
    var c = custom({ body: 'power77', frame: 'onyx', string: 'lime', grip: 'violet', effect: 'none',
      unlocked: ['frame:onyx', 'grip:violet'] });
    var html = RC.setBonusHtml(stateOf(c, false));
    var row = secretRow(html, 'phantom', 2);
    ok(row, '팬텀 2/4 줄');
    includes(row, '✨ 2/4 근접', '근접 배지');
    includes(row, RC.setById('phantom').hint, '2개부터는 정답 조건 공개');
    includes(row, partName('string', 'black'), '남은 거트 이름');
    includes(html, '히든 조합 힌트 해금', '상단 근접 배지');
  });

  test('v1.106 스포일러: 관리자도 도감의 정답 스포일러 규칙은 일반과 같다', function () {
    var c = custom(bare());
    var html = RC.setBonusHtml(stateOf(c, true));
    RC.HIDDEN_SETS.forEach(function (s) {
      var row = secretRow(html, s.id, hitsOf(c, s));
      excludes(row, s.hint, s.name + ' · 관리자에게도 정답 조합 없음');
      var bits = bitsOf(row);
      s.need.forEach(function (n) {
        var ids = Array.isArray(n[1]) ? n[1] : [n[1]];
        if (ids.indexOf(c[n[0]]) >= 0) return;
        ids.forEach(function (id) { excludes(bits, partName(n[0], id), s.name + ' · 관리자에게도 "' + partName(n[0], id) + '" 없음'); });
      });
    });
  });

  /* ============================================================
   * ③ 일반 유저 안내 — 왜 ⚡ 버튼이 없지?
   * ============================================================ */

  test('v1.106 안내: 하트가 있어도 조건을 못 채운 공개 세트에는 이유를 한 줄 적는다', function () {
    var html = RC.setBonusHtml(stateOf(custom(bare()), false, 10));
    includes(html, '미보유 파츠', '못 연 파츠 수 안내');
    includes(html, '열면 바로 완성', '무엇을 하면 되는지');
    includes(html, 'rkset__why', '안내 줄 클래스');
    /* 썬더 골드는 프레임·거트·그립 3개가 필요하고 하나도 못 열었다 */
    includes(html, '미보유 파츠 3개', '남은 개수');
    includes(html, '프레임 ' + partName('frame', 'gold'), '어떤 파츠를 열어야 하는지');
  });

  test('v1.106 안내: 조건을 다 채운 세트(버튼이 뜨는 줄)에는 안내가 붙지 않는다', function () {
    var c = custom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black', effect: 'none',
      unlocked: ['frame:gold', 'string:gold', 'grip:gold'] });
    var html = RC.setBonusHtml(stateOf(c, false));
    includes(html, 'data-rk-apply-set="thunderGold"', '썬더 골드는 버튼');
    var at = html.indexOf('data-rk-apply-set="thunderGold"');
    var row = html.slice(at, html.indexOf('</li>', at));
    excludes(row, 'rkset__why', '버튼이 있는 줄에는 안내 없음');
  });

  test('v1.106 안내: 관리자에게는 안내 대신 버튼이 선다', function () {
    var html = RC.setBonusHtml(stateOf(custom(bare()), true, 10));
    excludes(html, '미보유 파츠', '관리자는 전부 버튼');
  });

  /* ============================================================
   * ④ 전체화면 — 하단 ▴ 잔존 0
   * ============================================================ */

  test('v1.106 전체화면: 도감(펼침 ▴)을 어떤 상태에서도 가리는 CSS 가 있다', function () {
    var css = readRoot('styles.css');
    includes(css, '.sheet.is-rkfull .rksheet > *:not(.rk3d) { display: none !important; }', '직계 카드 확실히 숨김');
    includes(css, '.sheet.is-rkfull .rkset,', '도감 카드(직계가 아니어도) 숨김');
    includes(css, '.sheet.is-rkfull .rkset__book[open] summary::after,\n.sheet.is-rkfull summary::after { content: none !important; }',
      '전체화면에서는 시트 접기 기호(▴)를 그리지 않는다');
    includes(css, '.sheet.is-rkfull .sheet__panel { overflow: hidden; }', '패널 밖으로 넘치지 않게');
  });

  test('v1.106 전체화면: DOM 에서도 3D 말고는 감추고, 나갈 때 되돌린다', function () {
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'function setSheetChrome(hide, host)', '감춤 도우미');
    includes(rc, "var kids = sheetEl.querySelectorAll('.rksheet > *');", '형제 카드');
    includes(rc, "if (kids[i].classList && kids[i].classList.contains('rk3d')) {", '3D 칸은 그대로');
    includes(rc, "el.setAttribute('hidden', '');", '숨김');
    includes(rc, "el.removeAttribute('hidden');", '되돌리기');
    includes(rc, 'setSheetChrome(fullOn, host);', '전체화면 토글에서 호출');
    includes(rc, 'if (fullOn) setSheetChrome(true, host);', '시트를 다시 그려도 유지');
  });

  /* ============================================================
   * ⑤ 보호 · 버전
   * ============================================================ */

  test('v1.106 보호: 기존 세트·파츠·모션·3D·전체화면 API 는 그대로', function () {
    eq(RC.SETS.length, 16, '세트 16종');
    eq(RC.HIDDEN_SETS.length, 10, '히든 10종');
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸');
    eq(RC.MOTIONS.join(','), 'twist,showcase,flip,prismspin,flare', '모션 5종');
    var html = RC.sheetBody(stateOf(custom(bare()), false));
    includes(html, 'data-rk-full="1"', '전체화면 버튼');
    includes(html, 'data-rk-slam="1"', '바닥 강타');
    includes(html, 'rkset__book', '조합 도감');
    /* 일반 유저: 못 연 파츠는 자동 해금되지 않는다 */
    var state = stateOf(custom(bare()), false, 99);
    state.actions = { setGear: function (p) { state.me.theme.gear.custom = p.custom; return { ok: true }; } };
    var ctx = { store: { state: state }, actions: state.actions };
    eq(RC.applySet(null, ctx, 'phantom'), false, '일반 유저는 발견 전 히든 적용 불가');
  });

  /* ============================================================
   * ⑤ 새 임팩트 2종 · 새 세트 4종 (기본 2 · 히든 2)
   * ============================================================ */

  test('v1.106 새 임팩트: 물결(아쿠아 리플) · 용암(용암 균열)이 2D·3D·소리 모두에 이어진다', function () {
    [['riptide', '아쿠아 리플'], ['ember', '용암 균열']].forEach(function (pair) {
      var it = RC.itemOf('effect', pair[0]);
      ok(!!it, pair[1] + ' 파츠');
      eq(it.name, pair[1], '이름');
      ok(it.smash, '스매시 임팩트');
      eq(RC.priceOf('effect', pair[0]), 3, '하트 3');
      var pal = RC.smashPalette(pair[0]);
      ok(pal && pal.hot && pal.mid && pal.ring, '2D 팔레트');
      ok(RC.fxSvg({ effect: pair[0] }).length > 40, '미니 라켓 아이콘');
      /* 소리 — 임팩트마다 다른 층 */
      var lay = BM.smashsound.layers(pair[0], 'air');
      ok(lay.length > 5, pair[1] + ' 소리 층 ' + lay.length);
      eq(BM.smashsound.label(pair[0], 'air'), pair[1], '소리 이름');
    });
    /* 3D — 정타 종류가 새로 생기고, 연출 빌더에 가지가 있다 */
    eq(BM.racket3d.impactKindOf('riptide'), 'water', '물결 정타');
    eq(BM.racket3d.impactKindOf('ember'), 'lava', '용암 정타');
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (id === 'riptide') {", '라켓 주변 물결');
    includes(r3, "} else if (id === 'ember') {", '라켓 주변 용암');
    includes(r3, 'function buildFloorRipples', '바닥 물결');
    includes(r3, "if (fx === 'riptide') {", '세트 물결 연출');
    includes(r3, "if (fx === 'ember') {", '세트 용암 연출');
    includes(r3, "K.parts.water = ", '정타 물결 키트');
    includes(r3, "K.parts.lava = ", '정타 용암 키트');
    includes(r3, "kit.kind === 'water'", '물결 정타 애니메이션');
    includes(r3, "kit.kind === 'lava'", '용암 정타 애니메이션');
    /* 서버 가격표 */
    var sql = readRoot('supabase/heart-rpc-v1.158-all.sql');
    ["effect:riptide", "effect:ember", "frame:teal", "frame:copper", "string:aqua", "grip:aqua", "charm:pearl"].forEach(function (k) {
      includes(sql, "when '" + k + "'", 'SQL ' + k);
    });
  });

  test('v1.106 새 세트: 공개 2종·히든 2종이 실제 파츠로 발동하고 새 연출을 쓴다', function () {
    eq(RC.SETS.length, 16, '세트 16종(공개 6 · 히든 10)');
    eq(RC.SETS.filter(function (s) { return !s.hidden; }).length, 6, '공개 6종');
    eq(RC.HIDDEN_SETS.length, 10, '히든 10종');
    ['aquaRipple', 'copperForge', 'abyss', 'magmaCore'].forEach(function (id) {
      var s = RC.setById(id);
      ok(!!s, id + ' 세트');
      var c = RC.normalizeCustom({ body: 'power77', unlocked: [] });
      s.need.forEach(function (n) {
        var ids = Array.isArray(n[1]) ? n[1] : [n[1]];
        c[n[0]] = ids[0];
        if (RC.priceOf(n[0], ids[0]) > 0) c.unlocked.push(n[0] + ':' + ids[0]);
      });
      c = RC.normalizeCustom(c);
      var act = RC.activeSet(c);
      ok(act && act.set.id === id, id + ' 발동 → ' + (act ? act.set.id : '없음'));
      ok(['riptide', 'ember'].indexOf(s.fx) >= 0, id + ' 새 연출(' + s.fx + ')');
    });
    /* 히든 2종은 공개 세트와 같은 옷으로 동시에 발동하지 않는다 */
    var abyss = RC.setById('abyss');
    var aqua = RC.setById('aquaRipple');
    ok(!aqua.need.every(function (n) {
      return abyss.need.some(function (m) { return m[0] === n[0] && m[1] === n[1]; });
    }), 'abyss ≠ aquaRipple');
  });

  test('v1.106 버전: sw · app · push · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.159.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.159.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.159.0'", 'push 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261209-3', '스타일 캐시 키');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.159.0', 'TWA 이름');
    eq(twa.appVersion, '1.159.0', 'TWA appVersion');
    eq(twa.appVersionCode, 153, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.159.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1106.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.159.0', 'sw 캐시 설명');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
