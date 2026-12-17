/* ============================================================
 * test/v1112.test.js — bm-v1.138.0
 *
 *   📸 일지 공유 카드에 내 3D 라켓 함께 담기 · 💧✂️ 라켓 상태 연출 · 🪙 매트 실버
 *   · 💛 하트 N개 부족 → 광고 M번이면 바로 해금
 *
 *  ① [일지 공유] '내 3D 라켓 함께 담기' 토글 — 켜면 세트·히든·각인 배지까지 카드에,
 *     끄면 예전 카드와 똑같이(그리지 않음). 매거진·영수증·필름 카드 모두.
 *  ② [저장 직후 스트립] 카드를 열기 전에 스트립에서 바로 켜고 끈다(같은 설정을 기억).
 *  ③ [상태 연출] worn 이면 거트 광택이 가라앉고 '오늘 일지 쓰면 회복' 안내,
 *     broken 이면 경고 띠 + 회복 버튼이 더 또렷하다.
 *  ④ [신규 파츠] 매트 실버(무광 알루미늄) — 3D 무광 재질 · SQL v1.112 가격표 1:1.
 *  ⑤ [수익화] 하트 부족 → '광고 M번 보면 바로 해금 (오늘 K/5회 남음)' · 5회/30초 가드 그대로.
 *  ⑥ 버전(sw · app · push · TWA · README · 테스트 목록)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, ok = t.ok, eq = t.eq, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function readJson(file) { return JSON.parse(readRoot(file)); }

  var RC = BM.racketcustom;
  var SC = BM.sharecard;
  var ME = BM.seed.ME;          /* 사용자 키(demo_me) */
  var ME_ROW = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  /* ---------- 화면 상태 만들기 ---------- */
  function stateOf(custom, hearts) {
    var st = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME_ROW)), rows: [],
      data: BM.store.derive([], BM.seed.ME), drafts: {}, ui: {}, analysis: null,
      queue: [], locks: {}, syncState: 'idle', stats: { writes: 0, blocked: 0, failed: 0 }
    };
    st.me.theme = { theme: 'th_night', avatar: '🦋', gear: { custom: custom || null } };
    if (hearts) st.data.hearts = hearts;
    return st;
  }
  /* 골드 세트(프레임·거트·그립) + 그립 각인 — 카드에 배지로 보여야 하는 값 */
  function goldCustom() {
    return RC.normalizeCustom({
      body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', charm: 'none', effect: 'goldbolt',
      initial: 'SW',
      unlocked: ['frame:gold', 'string:gold', 'grip:gold', 'stencil:star', 'effect:goldbolt']
    });
  }

  /* ---------- 가짜 2D 컨텍스트 (draw 결과의 글자를 그대로 확인) ---------- */
  function textWidth(text, font) {
    var m = /(\d+)px/.exec(font || '');
    var size = m ? Number(m[1]) : 24;
    var w = 0, src = String(text);
    for (var i = 0; i < src.length; i++) w += src.charCodeAt(i) > 0x2e80 ? size : size * 0.56;
    return w;
  }
  function mock() {
    var log = { texts: [], ops: [], images: [], strokes: 0 };
    function gradient() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalAlpha: 1,
      lineCap: '', lineJoin: '', letterSpacing: '0px', globalCompositeOperation: 'source-over',
      clearRect: function () {}, fillRect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      rect: function () {}, arcTo: function () {}, arc: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      fill: function () { log.ops.push('fill'); },
      stroke: function () { log.strokes++; log.ops.push('stroke'); },
      clip: function () {}, save: function () {}, restore: function () {},
      translate: function () {}, scale: function () {}, rotate: function () {},
      createLinearGradient: gradient, createRadialGradient: gradient,
      measureText: function (text) { return { width: textWidth(text, g.font) }; },
      fillText: function (text) { log.texts.push(String(text)); log.ops.push('fillText'); },
      strokeText: function (text) { log.texts.push(String(text)); },
      drawImage: function (img, x, y, w, h) { log.images.push({ x: x, y: y, w: w, h: h }); }
    };
    var canvas = { width: 0, height: 0, getContext: function () { return g; }, toBlob: function (cb) { cb({ size: 1 }); } };
    return { canvas: canvas, ctx: g, log: log };
  }
  function textsOf(log) { return log.texts.join(' | '); }

  function baseSpec(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', bg: '',
      photo: { width: 1200, height: 900 }, top: '11/30 (일) · 나래울체육관', kicker: '운동 시간',
      phrase: '민턴일기', big: { value: '90', unit: '분', label: '운동 시간' },
      bigLine: '90분 · 2승 1패', stats: [{ label: '경기', value: '2승 1패' }],
      meta: '민호와 함께', metaLine: '민호와 함께', label: '2승 1패',
      date: '11/30 (일)', comp: null, textPos: 'bottom', photoX: 0, photoY: 0, photoZoom: 1,
      filter: 'auto', showNums: true, win: true, hasStamp: false, stamp: '', badge: '', tagLine: '',
      minutes: 90, doneText: '풋워크', gymName: '나래울체육관', recordText: '2승 1패', condText: '좋음',
      noteText: '', partnerName: '민호', rivalName: '', smashItems: [{ k: '운동 시간', v: '90분' }],
      friendCode: '나래#1234', showCode: true, showRacket: true,
      racket: RC.normalizeCustom({ body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', initial: 'SW' }),
      racketLevel: 'prime',
      racketTag: SC.racketTagOf(stateOf(goldCustom()))
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  /* ============================================================
   * ① 일지 공유 카드 — 내 3D 라켓 함께 담기
   * ============================================================ */

  test('v1.112 일지 공유: 라켓 요약은 장착 세트 · 히든 발견 수 · 그립 각인 · 파츠를 담는다', function () {
    var tag = SC.racketTagOf(stateOf(goldCustom()));
    ok(!!tag, '요약이 있다');
    includes(tag.badges, '골드 세트', '발동 중인 세트 이름');
    includes(tag.badges, '히든 ', '히든 발견 수');
    includes(tag.parts, '✍️ SW', '그립 각인');
    eq(tag.ink, 'SW', '각인 글자');
    ok(tag.parts.length > 0, '장착 파츠 한 줄: ' + tag.parts);
    eq(tag.set, true, '세트 발동');
    /* 각인이 없으면 각인 배지는 붙지 않는다(원하는 사람만) */
    var plain = SC.racketTagOf(stateOf(RC.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black' })));
    excludes(plain.parts, '✍️', '각인 없으면 각인 글자 없음');
    includes(plain.badges, '파워 77 바디', '세트가 없으면 바디 이름');
  });

  test('v1.112 일지 공유: 매거진 카드에 라켓 미니 카드가 들어가고, 끄면 예전 카드 그대로', function () {
    var on = mock();
    SC.draw(on.canvas, baseSpec({}));
    includes(textsOf(on.log), 'MY RACKET', '라켓 미니 카드 제목');
    includes(textsOf(on.log), '골드 세트', '세트 배지');
    includes(textsOf(on.log), '히든', '히든 발견 수');
    includes(textsOf(on.log), '✍️ SW', '그립 각인');
    ok(on.log.ops.indexOf('stroke') >= 0, '라켓(2D 페인터)이 실제로 그려졌다');

    var off = mock();
    SC.draw(off.canvas, baseSpec({ showRacket: false }));
    excludes(textsOf(off.log), 'MY RACKET', '꺼짐 → 라켓 카드 없음');
    excludes(textsOf(off.log), '✍️ SW', '꺼짐 → 각인 글자 없음');
    /* 끄면 라켓 요약이 있어도 그리지 않는다 = 예전 카드 그대로 */
    var offNoTag = mock();
    var s2 = baseSpec({ showRacket: false });
    delete s2.racketTag;
    SC.draw(offNoTag.canvas, s2);
    eq(textsOf(off.log), textsOf(offNoTag.log), '껐을 때 글자는 예전 카드와 같다');
    eq(off.log.strokes, offNoTag.log.strokes, '껐을 때 선 그리기도 같다');
  });

  test('v1.112 일지 공유: 글씨 위치가 위면 라켓 카드는 아래-왼쪽, 그 밖에는 위-왼쪽', function () {
    var F = { pad: 72, safeTop: 220, bottom: 1130, W: 1080, H: 1350, story: false };
    var bottom = SC.racketTagBox(F, baseSpec({ textPos: 'bottom' }));
    var top = SC.racketTagBox(F, baseSpec({ textPos: 'top' }));
    eq(bottom.y, F.safeTop + 26, '아래 글씨 → 위-왼쪽');
    ok(top.y > bottom.y, '위 글씨 → 아래-왼쪽');
    ok(top.y + top.h <= F.bottom - 40, '날짜 줄을 덮지 않는다');
    ok(bottom.x + bottom.w <= F.W - F.pad, '카드 오른쪽 글씨(워드마크)를 넘지 않는다');
    ok(bottom.y + bottom.h <= F.bottom - 200, '아래 날짜 줄·글씨 묶음을 덮지 않는다');
  });

  test('v1.112 일지 공유: 영수증에는 한 줄 · 필름에는 작은 라켓이 함께 들어간다', function () {
    var rows = SC.receiptRows(baseSpec({}));
    var rk = rows.filter(function (r) { return r.key === '라켓'; })[0];
    ok(!!rk, '영수증 라켓 줄');
    includes(rk.value, '골드 세트', '영수증에 세트 이름');
    var offRows = SC.receiptRows(baseSpec({ showRacket: false }));
    eq(offRows.filter(function (r) { return r.key === '라켓'; }).length, 0, '끄면 영수증 줄도 없다');

    var on = mock();
    SC.draw(on.canvas, baseSpec({ design: 'receipt' }));
    includes(textsOf(on.log), '라켓', '영수증 카드에 라켓 줄');
    includes(textsOf(on.log), '골드 세트', '영수증 카드에 세트 이름');

    var film = mock();
    SC.draw(film.canvas, baseSpec({ design: 'film', textPos: 'bottom' }));
    var filmOff = mock();
    SC.draw(filmOff.canvas, baseSpec({ design: 'film', textPos: 'bottom', showRacket: false }));
    ok(film.log.strokes > filmOff.log.strokes, '필름 카드에 라켓이 더 그려진다');
    includes(textsOf(film.log), '민턴일기', '필름 캡션 그대로');
    eq(film.log.texts.length, filmOff.log.texts.length + 1, '늘어난 글자는 라켓 각인 한 글자뿐');

    /* 스티커(투명 PNG)와 스매시는 예전 그대로 — 스티커에는 라켓 카드가 끼지 않는다 */
    var sticker = mock();
    SC.draw(sticker.canvas, baseSpec({ design: 'sticker', photo: null }));
    excludes(textsOf(sticker.log), 'MY RACKET', '스티커에는 라켓 카드 없음');
  });

  test('v1.112 일지 공유: 3D 를 한 번도 안 열어 봐도 같은 그림(2D 페인터)이고, 꺼진 상태는 기억된다', function () {
    if (!hasNode) return;
    var src = readRoot('js/sharecard.js');
    includes(src, 'RC.drawRacket(g, artCx, artCy', '라켓은 2D 페인터로 그린다');
    includes(src, "if (!tag || spec.showRacket === false) return null;", '꺼짐이면 그리지 않는다');
    /* 화면 토글 문구 */
    includes(src, '내 3D 라켓 함께 담기 ', '공유 시트 토글 이름');
    includes(src, 'title="내 3D 커스텀 라켓과 세트·히든·각인 배지를 카드에 넣어요"', '토글 설명');
    /* 설정을 기기에서 기억한다(share_prefs_v1.racket) */
    var before = SC.racketOn();
    eq(SC.setRacketOn(false), false, '끄기');
    eq(SC.racketOn(), false, '기억됨(꺼짐)');
    eq(SC.setRacketOn(true), true, '켜기');
    eq(SC.racketOn(), true, '기억됨(켜짐)');
    eq(before, true, '기본은 켜짐(스매시 카드와 같은 기본값)');
  });

  /* ============================================================
   * ② 저장 직후 스트립
   * ============================================================ */

  test('v1.112 스트립: 카드를 열기 전에 스트립에서 켜고 끈다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, 'data-act="toggle-racket"', '스트립 토글 버튼');
    includes(log, '내 3D 라켓 함께 담기 <b>', '버튼 글자');
    includes(log, 'BM.sharecard.setRacketOn(!wasOn)', '토글 → 설정 저장');
    includes(log, "rkBtn.setAttribute('aria-pressed'", '누름 상태 표시');
    includes(log, "UI.toast(nextOn ? '내 3D 라켓을 함께 담을게요'", '안내 토스트');
    var css = readRoot('styles.css');
    includes(css, '.sharebar__rkbtn.is-on', '켜짐 스타일');
    includes(css, '.sharebar__rkbtn:active', '누를 때 반응');
  });

  /* ============================================================
   * ③ 라켓 상태 연출 — worn 광택 · broken 경고
   * ============================================================ */

  function stateWithLogs(daysAgo, gear) {
    var rows = [];
    var ymd = function (n) {
      var d = new Date();
      d.setDate(d.getDate() - n);
      return U.ymd(d);
    };
    if (daysAgo != null) {
      rows.push({ type: '기록', id: 'x', clientId: 'x', createdAt: ymd(daysAgo) + ' 10:00:00',
        userKey: BM.seed.ME, nick: '나래', date: ymd(daysAgo), minutes: 60 });
    }
    var st = stateOf(null);
    st.rows = rows;
    st.data = BM.store.derive(rows, BM.seed.ME);
    if (gear) st.me.theme = { theme: 'th_night', gear: gear };
    return st;
  }

  test('v1.112 상태: worn 이면 3D 거트 광택이 가라앉는다(색은 그대로)', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'function stringMaterial(T, hex, level, finish) {', '줄 상태를 받는 거트 재질');
    includes(r3, 'var loose = level === \'worn\';', '느슨 판정');
    includes(r3, 'emissiveIntensity: metal ? 0.10 : (loose ? 0.14 : 0.40),', '발광을 더 낮춘다');
    includes(r3, 'envMapIntensity: metal ? 1.10 : (loose ? 0.26 : 0.55),', '환경 반사를 더 낮춘다');
    includes(r3, 'roughness: metal ? 0.34 : (loose ? 0.68 : 0.50),', '더 거칠게');
    includes(r3, 'var mainMat = stringMaterial(T, look.string.color, look.level, look.string.finish);', '세로줄에 상태를 넘긴다');
    includes(r3, 'var crossMat = stringMaterial(T, look.string.color, look.level, look.string.finish);', '가로줄에 상태를 넘긴다');
  });

  /* bm-v1.168.0 — 배지는 스트링 사용 기간만: ⏳ 교체 임박 / ✂️ 교체 시기(경고 띠) */
  test('v1.112 상태: worn 은 ⏳ 안내, broken 은 ✂️ 경고 띠 + 더 또렷한 교체 버튼', function () {
    var soon = { racket: '아스트록스', string: 'BG80', tension: 26,
      strungAt: (function () { var d = new Date(); d.setDate(d.getDate() - 28); return U.ymd(d); })(), cycleDays: 30 };
    var worn = RC.stageState(stateWithLogs(4, soon));
    eq(worn.level, 'worn', '교체 임박 → worn');
    includes(worn.tip, '⏳', '임박 안내 표시');
    includes(worn.tip, '교체까지 2일', '남은 날 한 줄');
    eq(worn.action, 'restring', '교체일 기록');
    eq(worn.urgent, false, '임박은 경고 아님');

    var due = RC.stageState(stateWithLogs(0, { racket: '아스트록스', string: 'BG80', tension: 26,
      strungAt: (function () { var d = new Date(); d.setDate(d.getDate() - 45); return U.ymd(d); })(), cycleDays: 30 }));
    eq(due.level, 'broken', '교체 시기 지남 → 끊김');
    eq(due.urgent, true, '경고 표시');
    includes(due.tip, '✂️', '교체 필요 안내');
    includes(due.tip, '새 줄로 갈면', '교체로 새 출발');
    eq(due.actionLabel, '오늘 새 줄로 갈았어요', '교체 버튼');

    /* 일지로는 줄이 바뀌지 않는다 — 9일 쉰 라켓도 교체일을 안 적었으면 기록 안내 */
    var idle = RC.stageState(stateWithLogs(9));
    eq(idle.level, 'ok', '9일 쉬어도 줄이 끊기지 않는다');
    includes(idle.tip, '줄 간 날짜', '날짜를 적으라는 안내');

    /* 시트에 안내 줄과 경고 클래스가 함께 그려진다 */
    var html = RC.sheetBody(stateWithLogs(4, soon));
    includes(html, 'rkstate__tip', '임박 안내 줄');
    includes(html, '교체까지 2일', '임박 안내 글자');
    var dueHtml = RC.sheetBody(stateWithLogs(0, { racket: '아스트록스', string: 'BG80', tension: 26,
      strungAt: (function () { var d = new Date(); d.setDate(d.getDate() - 45); return U.ymd(d); })(), cycleDays: 30 }));
    includes(dueHtml, 'rkstate--broken is-urgent', '끊김 경고 클래스');
    includes(dueHtml, 'data-rk-recover="restring"', '교체 버튼 그대로');

    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rkstate__tip', '안내 줄 스타일');
    includes(css, '.rkstate.is-urgent .rkstate__go', '경고 버튼 스타일');
  });

  /* ============================================================
   * ④ 신규 파츠 — 매트 실버
   * ============================================================ */

  test('v1.112 새 파츠: 매트 실버(무광 알루미늄) 3❤ · 3D 무광 재질', function () {
    var it = RC.itemOf('frame', 'silver');
    ok(!!it, 'frame:silver 실재');
    eq(it.name, '매트 실버', '이름');
    eq(RC.priceOf('frame', 'silver'), 3, '하트 3개');
    eq(it.rarity, 'epic', '에픽');
    eq(it.finish, 'matte', '무광 재질 표시');
    eq(RC.isUnlocked(RC.normalizeCustom({ body: 'power77' }), 'frame', 'silver'), false, '기본은 잠김');
    /* 미니 라켓(2D)도 은은한 하이라이트만 */
    var svg = RC.svg(RC.normalizeCustom({ body: 'power77', frame: 'silver', unlocked: ['frame:silver'] }), { level: 'ok' });
    includes(svg, 'opacity="0.42"', '무광 하이라이트(금속 반사 아님)');
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "var matte = !metal && look.frame.finish === 'matte';", '3D 무광 분기');
    includes(r3, 'mat.metalness = 0.62;', '금속보다 낮은 반사');
    includes(r3, 'mat.roughness = 0.56;', '거친 정도를 올림');
    /* 실존 선수·브랜드 이름은 여전히 없다 */
    ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
      excludes(readRoot('js/racketcustom.js'), n, 'racketcustom.js 에 ' + n + ' 없음');
    });
  });

  test('v1.112 SQL: heart-rpc-v1.119-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.196-all.sql');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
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
    eq(Object.keys(app).length, 100, '앱 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    includes(sql, "when 'frame:silver'   then 3", 'SQL 매트 실버 3❤');
  });

  /* ============================================================
   * ⑤ 하트 부족 → 광고 몇 번이면 열리는지
   * ============================================================ */

  test('v1.112 광고 유도: "하트 N개 부족 · 광고 M번 보면 바로 해금 (오늘 K/5회 남음)"', function () {
    var st = BM.ads.getStatus({ balance: 1, adLimit: 5, adUsedToday: 2, adReward: 1 });
    eq(st.adRemaining, 3, '남은 3회');
    eq(BM.ads.adShortText(st, 3), '하트 3개 부족 · 광고 3번 보면 바로 해금 (오늘 3/5회 남음)', '3개 부족 → 3번');
    eq(BM.ads.adShortText(st, 1), '하트 1개 부족 · 광고 1번 보면 바로 해금 (오늘 3/5회 남음)', '1개 부족 → 1번');
    eq(BM.ads.adShortChip(st, 2), '광고 2번이면 열기', '칸 안의 짧은 말(가격 줄이 이미 부족을 말함)');
    /* 오늘 다 봤으면 약속하지 않고 사실대로 */
    var done = BM.ads.getStatus({ balance: 0, adLimit: 5, adUsedToday: 5, adReward: 1 });
    includes(BM.ads.adShortText(done, 2), '오늘 5/5회 다 봤어요', '다 봤을 때');
    includes(BM.ads.adShortChip(done, 2), '내일 광고로', '칩도 사실대로');
    /* 광고가 꺼진 환경에서는 횟수를 약속하지 않는다 */
    var off = BM.ads.getStatus({ balance: 0, adLimit: 0, adUsedToday: 0 });
    includes(BM.ads.adShortText(off, 2), '볼 수 있는 광고가 없어요', '광고 없음');
    eq(BM.ads.adShortText(st, 0), '', '부족하지 않으면 빈 글자');
    /* 오늘 광고로 모을 수 있는 하트 */
    includes(BM.ads.adCanEarnText(st), '오늘 광고로 하트 +3개까지', 'MY 지갑 안내');
  });

  test('v1.112 광고 유도: 파츠·모션 칸이 바로 그 말을 보여 주고, 충전 시트가 이어진다', function () {
    var st = stateWithLogs(0);
    st.data.hearts = { balance: 1, adLimit: 5, adUsedToday: 2, adReward: 1 };
    var html = RC.sheetBody(st);
    includes(html, '♥ 3개 부족', '프레임 onyx(4❤) − 보유 1❤');
    includes(html, '광고 3번', '광고 3번이면 열린다');
    includes(html, '오늘 3/5회 남음', '오늘 남은 횟수(aria/title)');
    var motion = RC.motionChipsHtml(st);
    includes(motion, '광고 1번', '모션도 같은 말');
    includes(motion, '오늘 3/5회 남음', '모션 남은 횟수');
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'BM.ads.adShortChip(adState', '칸 안 짧은 말');
    includes(js, 'BM.ads.adShortText(adState', '자세한 말');
    includes(js, 'title: shortLine ||', '충전 시트 제목도 같은 계산');
  });

  test('v1.112 광고 유도: 1일 5회 · 30초 쿨타임 가드는 그대로다', function () {
    var R = BM.domain.HEART_RULES || {};
    eq(R.AD_PER_DAY, 5, '하루 5회');
    eq(R.AD_COOLDOWN_SEC, 30, '30초 간격');
    var cooling = BM.ads.getStatus({ balance: 0, adLimit: 5, adUsedToday: 1, adReward: 1, nextAdInSec: 22 });
    eq(cooling.canWatchAd, false, '쿨타임 중에는 못 본다');
    includes(BM.ads.adShortText(cooling, 2), '오늘 4/5회 남음', '남은 횟수는 그대로 보여 준다');
    eq(BM.ads.adShortChip(cooling, 2), '광고 2번이면 열기', '쿨타임이어도 필요한 횟수는 알려 준다');
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, "var limit = Math.max(0, numVal(h.adLimit, R.AD_PER_DAY));", '5회 상한 유지');
    includes(ads, 'remaining > 0 && left <= 0', '쿨타임·횟수 가드 유지');
    includes(readRoot('js/store.js'), 'heart_ad_reward', '기존 RPC 이름 유지');
  });

  /* ============================================================
   * ⑥ 버전 · 보호
   * ============================================================ */

  test('v1.112 보호: 공유 카드·스매시·광고·라켓의 기존 동작이 그대로다', function () {
    /* 스매시 카드는 예전처럼 켜져 있으면 라켓을 크게 그린다 */
    var smash = mock();
    SC.draw(smash.canvas, baseSpec({ design: 'smash' }));
    ok(smash.log.strokes > 0, '스매시 카드 그림');
    /* bm-v1.186.0 — 스매시 카드는 라켓 그림·라켓 미니 카드를 그리지 않습니다.
     *  어떤 라켓으로 쳤는지는 'MY RACKET · …' 한 줄로만 남깁니다. */
    excludes(textsOf(smash.log), '내 커스텀 라켓', '스매시 카드에는 라켓 미니 카드 없음');
    /* 사진 없이도 매거진은 그려진다 */
    var noPhoto = mock();
    SC.draw(noPhoto.canvas, baseSpec({ photo: null }));
    ok(textsOf(noPhoto.log).indexOf('90') >= 0, '매거진 기본 값');
    /* 광고 상태 계산은 순수 함수 그대로 */
    eq(BM.ads.getStatus({ balance: 2 }).balance, 2, '잔액 그대로');
    eq(BM.ads.adLeftText({ adLimit: 5, adRemaining: 4 }), '오늘 4/5회 남음', '기존 문구 그대로');
  });

  test('v1.112 버전: sw · app · push · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.196.0';", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.196.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.196.0'", 'push.js');
    includes(readRoot('index.html'), 'styles.css?v=20261217-1', '스타일 캐시 키(CSS 변경)');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.196.0', 'TWA 이름');
    eq(twa.appVersion, '1.196.0', 'TWA appVersion');
    eq(twa.appVersionCode, 192, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1112.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
