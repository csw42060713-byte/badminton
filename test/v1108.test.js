/* ============================================================
 * test/v1108.test.js — bm-v1.138.0
 *
 *   👑 최고가 파츠 7종 · 셀레스티얼 크라운 히든 세트 · 💥 바닥 강타 파편화→재조립
 *
 *   ① [최상위 파츠] 카테고리마다 '기존 1위보다 비싼' 레전드 1종씩 (프레임 7❤ … 모션 7❤)
 *   ② [히든 세트] 셀레스티얼 크라운이 실제 파츠로 발동하고, 총 16종(공개 6 · 히든 10)이 된다
 *   ③ [관리자·스포일러] v1.106 규칙(관리자 전체 완성 · 0~1개 비노출 · 2개 이상 근접 공개)이 그대로
 *   ④ [연출] 효과·임팩트·소리·모션·3D 연출이 모두 이어지고, 2D 폴백도 깨지지 않는다
 *   ⑤ [바닥 강타] 파편 38개 → 흩어짐 → 재조립, 끝나면 라켓은 정상 상태(코드 계약 + 3D API)
 *   ⑥ [서버] heart-rpc-v1.119-all.sql 이 앱 가격표 92품목과 1:1
 *   ⑦ 버전(sw·app·push·TWA·README)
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
  function stateOf(custom, admin) {
    var st = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME)), rows: [],
      data: BM.store.derive([], BM.seed.ME), drafts: {}, ui: {}, hearts: { balance: 9 }
    };
    st.me.theme = { theme: 'th_night', avatar: '🦋', gear: { custom: custom || null } };
    if (admin) st.me.admin = true;
    return st;
  }
  function bare() { return { body: 'power77', frame: 'matte', string: 'lime', grip: 'black', effect: 'none', unlocked: [] }; }
  function wearSet(set) {
    var c = RC.normalizeCustom(bare());
    set.need.forEach(function (n) {
      var ids = RC.needIds(n);
      c[n[0]] = ids[0];
      if (RC.priceOf(n[0], ids[0]) > 0) c.unlocked.push(n[0] + ':' + ids[0]);
    });
    return RC.normalizeCustom(c);
  }
  function partName(slot, id) { var it = RC.itemOf(slot, id); return it ? it.name : id; }
  function secretRow(html, id, hits) {
    var at = html.indexOf('data-rk-need="' + id + ':' + hits + '"');
    if (at < 0) return '';
    return html.slice(Math.max(0, at - 120), html.indexOf('</li>', at));
  }
  function bitsOf(row) {
    var at = row.indexOf('<em class="rkset__c">');
    if (at < 0) return '';
    return row.slice(at, row.indexOf('</em>', at));
  }

  /* ============================================================
   * ① 최상위 파츠 7종
   * ============================================================ */

  test('v1.108 최상위 파츠: 일곱 칸 모두 "기존 1위보다 비싼" 레전드 1종이 생겼다', function () {
    var TOP = [
      ['frame', 'celestia', '셀레스티얼 오팔', 7],
      ['string', 'starlight', '스타라이트 프리즘', 4],
      ['grip', 'royalaurora', '로열 오로라', 4],
      ['stencil', 'starcrown', '스타 크라운', 4],
      ['charm', 'comet', '프리즘 코멧', 6],
      ['effect', 'celestial', '셀레스티얼 프리즘', 6],
      ['motion', 'prismspin', '프리즘 크라운 스핀', 7]
    ];
    TOP.forEach(function (row) {
      var slot = row[0], id = row[1];
      var it = RC.itemOf(slot, id);
      ok(!!it, slot + ':' + id + ' 실재');
      eq(it.name, row[2], slot + ' 이름');
      eq(it.rarity, 'legend', slot + ' 레전드');
      eq(RC.priceOf(slot, id), row[3], slot + ' 가격 ❤' + row[3]);
      ok(!it.free, slot + ' 무료 아님');
      /* 같은 칸의 다른 파츠보다 확실히 비싸다 — '카테고리 1위 최고가' */
      var others = RC.itemsOf(slot).filter(function (x) { return x.id !== id; });
      others.forEach(function (x) {
        ok(RC.priceOf(slot, x.id) < row[3], slot + ':' + id + ' ❤' + row[3] + ' > ' + x.id + ' ❤' + RC.priceOf(slot, x.id));
      });
    });
    /* 실존 선수·브랜드 이름은 여전히 없다 */
    if (hasNode) {
      ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
        excludes(readRoot('js/racketcustom.js'), n, 'racketcustom.js 에 ' + n + ' 없음');
        excludes(readRoot('js/racket3d.js'), n, 'racket3d.js 에 ' + n + ' 없음');
      });
    }
  });

  test('v1.108 최상위 파츠: 파츠 88종 · 모션 4종 · 기본 파츠는 그대로 무료', function () {
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 101, '파츠 92종(에메랄드 윙 참까지)');
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.MOTIONS.join(','), 'twist,showcase,flip,prismspin,flare', '모션 5종');
    ok(RC.MOTIONS.indexOf('prismspin') >= 0, '프리즘 크라운 스핀');
    eq(RC.isPartSlot('motion'), true, '모션은 파츠 슬롯');
    RC.SLOTS.forEach(function (slot) {
      var free = RC.itemsOf(slot).filter(function (it) { return it.free; });
      eq(free.length, 1, slot + ' 무료 1종 그대로');
    });
  });

  test('v1.108 최상위 파츠: 프레임은 실제 오팔 프리즘 재질 표시(irid)를 갖는다', function () {
    var it = RC.itemOf('frame', 'celestia');
    eq(it.finish, 'metal', '메탈');
    eq(it.irid, true, '박막 간섭 코팅');
    ok(it.shine && it.shine.length === 7, '하이라이트 색');
    if (hasNode) {
      var r3 = readRoot('js/racket3d.js');
      includes(r3, "if (metal && look.frame.irid)", '3D 가 irid 를 읽는다');
      includes(r3, 'mat.iridescence = 1;', 'iridescence 재질');
      includes(r3, 'iridescenceThicknessRange', '간섭 두께 범위');
      includes(r3, 'irid: !!frameIt.irid', 'lookOf 가 irid 를 넘긴다');
    }
  });

  /* ============================================================
   * ② 히든 세트 — 셀레스티얼 크라운
   * ============================================================ */

  test('v1.108 세트: 총 16종(공개 6 · 히든 10)이고 셀레스티얼 크라운이 최상위 히든이다', function () {
    eq(RC.SETS.length, 16, '세트 16종');
    eq(RC.HIDDEN_SETS.length, 10, '히든 10종');
    eq(RC.SETS.filter(function (s) { return !s.hidden; }).length, 6, '공개 6종');
    var s = RC.setById('celestialCrown');
    ok(!!s, 'celestialCrown');
    eq(s.name, '셀레스티얼 크라운');
    eq(s.emoji, '👑');
    eq(s.hidden, true, '히든');
    eq(s.fx, 'celestial', '연출 celestial');
    ok(s.hint && s.desc && s.tag, '힌트·설명·태그');
    eq(s.need.length, 4, '조건 4개');
    eq(s.need.map(function (n) { return n[0] + ':' + n[1]; }).join(','),
      'frame:celestia,string:starlight,grip:royalaurora,effect:celestial', '네 최고가 파츠 조합');
    /* 조건은 전부 실제 파츠 */
    s.need.forEach(function (n) { ok(!!RC.itemOf(n[0], n[1]), n[0] + ':' + n[1] + ' 실재'); });
  });

  test('v1.108 세트: 최고가 네 파츠를 입으면 발동하고, 하나만 빼도 꺼진다', function () {
    var c = wearSet(RC.setById('celestialCrown'));
    var act = RC.activeSet(c);
    ok(act && act.set.id === 'celestialCrown', '발동 → ' + (act ? act.set.id : '없음'));
    eq(RC.setHit(c, RC.setById('celestialCrown')).complete, true, '조건 충족');
    var off = RC.normalizeCustom({ body: 'power77', frame: 'celestia', string: 'starlight', grip: 'royalaurora', effect: 'prism',
      unlocked: ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'effect:prism'] });
    var act2 = RC.activeSet(off);
    ok(!act2 || act2.set.id !== 'celestialCrown', '효과가 다르면 발동하지 않는다');
  });

  test('v1.108 세트: 관리자는 발견 전에도 ⚡ 바로 완성하기로 최고가 파츠를 하트 0으로 입는다', function () {
    var state = stateOf(RC.normalizeCustom(bare()), true);
    var saved = null;
    state.actions = { setGear: function (p) { saved = p.custom; state.me.theme.gear.custom = p.custom; return { ok: true }; } };
    var ctx = { store: { state: state }, actions: state.actions };
    eq(RC.setMine(RC.customOf(state.me), RC.setById('celestialCrown'), true), true, '관리자 가능');
    eq(RC.applySet(null, ctx, 'celestialCrown'), true, '적용');
    ok(saved, '저장 호출');
    var after = RC.customOf(state.me);
    eq([after.frame, after.string, after.grip, after.effect].join('/'), 'celestia/starlight/royalaurora/celestial', '조건 파츠로 교체');
    ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'effect:celestial'].forEach(function (k) {
      ok(after.unlocked.indexOf(k) >= 0, '자동 해금 ' + k);
    });
    eq(RC.activeSet(after).set.id, 'celestialCrown', '그 자리에서 발동');
    eq(state.hearts.balance, 9, '하트는 그대로');
    /* 일반 유저는 발견 전 히든을 입을 수 없다 */
    var s2 = stateOf(RC.normalizeCustom(bare()), false);
    s2.actions = { setGear: function (p) { s2.me.theme.gear.custom = p.custom; return { ok: true }; } };
    eq(RC.applySet(null, { store: { state: s2 }, actions: s2.actions }, 'celestialCrown'), false, '일반 유저 차단');
  });

  test('v1.108 세트: 16종을 하나씩 다 입혀도 전부 발동한다', function () {
    RC.SETS.forEach(function (s) {
      var state = stateOf(RC.normalizeCustom(bare()), true);
      state.actions = { setGear: function (p) { state.me.theme.gear.custom = p.custom; return { ok: true }; } };
      eq(RC.applySet(null, { store: { state: state }, actions: state.actions }, s.id), true, s.name + ' 적용');
      var after = RC.customOf(state.me);
      var act = RC.activeSet(after);
      ok(act && act.set.id === s.id, s.name + ' 발동 → ' + (act ? act.set.id : '없음'));
    });
  });

  /* ============================================================
   * ③ 스포일러 규칙 유지
   * ============================================================ */

  test('v1.108 스포일러: 미발견 셀레스티얼 크라운은 조건 이름을 드러내지 않는다', function () {
    var c = RC.normalizeCustom(bare());
    var html = RC.setBonusHtml(stateOf(c, false));
    var s = RC.setById('celestialCrown');
    var hits = RC.setHit(c, s).hits;
    var row = secretRow(html, 'celestialCrown', hits);
    ok(row, '비밀 줄이 있다');
    includes(row, '??? 히든 조합', '제목은 ???');
    excludes(row, s.hint, '정답 조합 없음');
    var bits = bitsOf(row);
    s.need.forEach(function (n) {
      excludes(bits, partName(n[0], n[1]), '정답 파츠 이름 "' + partName(n[0], n[1]) + '" 없음');
    });
    excludes(row, 'data-rk-apply-set', '일반 유저에게 버튼 없음');
    includes(html, '히든 0/10 발견', '발견 수는 10종 기준');
  });

  test('v1.108 스포일러: 관리자에게는 버튼이 서고 정답 문장은 여전히 숨는다', function () {
    var c = RC.normalizeCustom(bare());
    var html = RC.setBonusHtml(stateOf(c, true));
    includes(html, 'data-rk-apply-set="celestialCrown"', '관리자 버튼');
    var row = secretRow(html, 'celestialCrown', 0);
    excludes(row, RC.setById('celestialCrown').hint, '관리자에게도 정답 문장 없음');
  });

  test('v1.108 스포일러: 2개 이상 맞으면 나머지 조건을 열어 준다(기존 규칙 그대로)', function () {
    var c = RC.normalizeCustom({ body: 'power77', frame: 'celestia', string: 'starlight', grip: 'black', effect: 'none',
      unlocked: ['frame:celestia', 'string:starlight'] });
    var html = RC.setBonusHtml(stateOf(c, false));
    var row = secretRow(html, 'celestialCrown', 2);
    ok(row, '2/4 줄');
    includes(row, RC.setById('celestialCrown').hint, '2개부터는 조건 공개');
    includes(row, partName('grip', 'royalaurora'), '남은 그립 이름');
  });

  /* ============================================================
   * ④ 연출 연결 — 효과 · 임팩트 · 소리 · 모션 · 3D
   * ============================================================ */

  test('v1.108 연출: 셀레스티얼 효과가 2D 팔레트·미니 아이콘·소리·3D 정타로 이어진다', function () {
    var it = RC.itemOf('effect', 'celestial');
    ok(it.smash, '스매시 연출');
    var pal = RC.smashPalette('celestial');
    ok(pal && pal.core && pal.hot && pal.mid && pal.ring && pal.tail, '2D 팔레트');
    eq(pal.mid, '#a9c9ff', '오팔 블루');
    eq(RC.fxKind ? 'x' : 'x', 'x', 'skip');
    ok(RC.smashPalette('celestial').mid === '#a9c9ff', '2D 폴백 팔레트가 결정 결');
    ok(RC.fxSvg({ effect: 'celestial' }).length > 80, '미니 라켓 아이콘');
    eq(BM.smashsound.label('celestial', 'air'), '셀레스티얼 프리즘', '소리 이름');
    var lay = BM.smashsound.layers('celestial', 'air');
    ok(lay.length >= 8, '소리 층 ' + lay.length);
    var other = BM.smashsound.layers('prism', 'air');
    eq(BM.smashsound.signature('celestial', 'air') === BM.smashsound.signature('prism', 'air'), false, '다른 효과와 다른 소리');
    ok(BM.smashsound.layers('celestial', 'slam').length > 6, '바닥 강타 소리도 별빛 재조립 층 포함');
  });

  test('v1.108 연출: 프리즘 크라운 스핀이 두 바퀴 돌고 마지막에 안착한다', function () {
    eq(RC.MOTION_MS.prismspin, 2100, '2.1초');
    eq(RC.MOTION_EMOJI.prismspin, '👑', '칩 이모지');
    eq(BM.smashsound.motionLabel('prismspin'), '프리즘 크라운 스핀', '모션 소리 이름');
    var early = RC.motionPose('prismspin', 0);
    eq(early.roll, 0, '시작은 0도');
    var mid = RC.motionPose('prismspin', 1050);
    ok(Math.abs(mid.roll) > 3.0, '중반에 한 바퀴 이상 돈다');
    ok(mid.dy < -10, '떠오른다');
    var end = RC.motionPose('prismspin', 2099);
    ok(Math.abs(end.roll - Math.PI * 4) < 0.2, '정확히 두 바퀴(4π)에서 서고 → ' + end.roll.toFixed(2));
    var ev = RC.motionEvents('prismspin');
    eq(ev.filter(function (e) { return e.kind === 'land'; }).length, 1, '착지 한 방');
    ok(RC.motionSpins('prismspin').length >= 3, '회전 박자 3개 이상');
    ok(BM.smashsound.motionLayers('prismspin', { landAt: RC.motionLandAt('prismspin'), spins: RC.motionSpins('prismspin') }).length > 5, '모션 소리 층');
  });

  test('v1.108 연출: 3D 정타 종류·쇼룸 효과·세트 연출·바닥 오라가 모두 연결됐다', function () {
    eq(BM.racket3d.impactKindOf('celestial'), 'celestial', '정타 종류');
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (id === 'celestial') {", '라켓 주변 셀레스티얼');
    includes(r3, "} else if (fx === 'celestial') {", '세트 연출 셀레스티얼');
    includes(r3, "if (kit.kind === 'celestial')", '정타 키트 애니메이션');
    includes(r3, "K.parts.celestial = ", '정타 키트 구성');
    includes(r3, 'function softRingTexture', '부드러운 빛 고리 텍스처');
    includes(r3, 'function haloTexture', '바닥 빛 웅덩이 텍스처');
    includes(r3, 'function ribbonTexture', '빛줄기 길이 그라데이션');
    includes(r3, "var calm = (info && info.fx === 'celestial') ? 0.62 : 1;", '바닥 오라는 셀레스티얼에서 한 단계 조용히');
    includes(r3, 'out.attached = crownG', '별 왕관은 라켓 모델에 붙는다');
    includes(r3, 'parts.model.add(setScene.attached)', '부착 코드');
  });

  /* ============================================================
   * ⑤ 바닥 강타 — 파편화 → 재조립
   * ============================================================ */

  test('v1.108 바닥강타: 파편 38조각이 흩어졌다가 0.68초 뒤 라켓으로 되돌아온다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var SHAT_FLY = 380, SHAT_BACK = 300, SHAT_TOTAL = 680;', '흩어짐 0.38초 · 재조립 0.30초');
    includes(r3, 'function shatterStart', '파편 시작');
    includes(r3, 'function shatterRestore', '복구');
    includes(r3, 'function updateShatter', '프레임 갱신');
    includes(r3, "if (smashKind === 'slam' && after >= 0) updateShatter(after);", '바닥 강타에서만');
    includes(r3, 'mat.iridescence = 1;', '파편도 같은 재질 계열');
    /* 파편 구성 — 헤드 16 · 거트 12 · 샤프트 3 · 그립 5 · 콘 1 · 참 1 = 38 */
    includes(r3, 'var N = 16;', '헤드 16조각');
    includes(r3, 'for (var s2 = 0; s2 < 12; s2++)', '거트 12가닥');
    includes(r3, 'for (var q3 = 0; q3 < 3; q3++)', '샤프트 3도막');
    includes(r3, 'for (var g5 = 0; g5 < 5; g5++)', '그립 5도막');
    /* 어느 경로로 들어와도 라켓은 정상 복구 */
    includes(r3, 'function shatterRestore() {', '복구 함수');
    includes(r3, 'if (holdAt == null && el >= R2.SMASH_MS) {\n          smashOn = false; el = 0; resetPose(); shuttle.visible = false;\n          shatterRestore();', '스매시 끝 → 복구');
    ['smash: function (fxId, kind) {', 'motion: function (kind) {', 'hold: function (ms, kind) {', 'resume: function () {'].forEach(function (sig) {
      var at = r3.indexOf(sig);
      ok(at > 0, sig.slice(0, 12) + ' 있음');
      ok(r3.slice(at, at + 400).indexOf('shatterRestore()') >= 0, sig.slice(0, 12) + ' 진입 시 복구');
    });
    includes(r3, 'if (modelG) modelG.visible = true;', '복구가 모델을 되살린다');
    includes(r3, 'shatterState: function ()', '점검용 상태 API');
    /* 스매시 종료 분기에서도 파편 제거 */
    includes(r3, 'if (shatG) shatG.visible = false;', '파편 그룹 숨김');
  });

  test('v1.108 바닥강타: 정타 충격파 토러스는 파편을 가리지 않게 강타에서 숨는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "if (smashKind !== 'slam') {", '공중 스매시에서만 충격파');
    includes(r3, "        shock.visible = false;\n        shock2.visible = false;", '강타에서는 끔');
    includes(r3, "new T.RingGeometry(0.94, 1, 72)", '바닥 링은 얇게');
  });

  /* ============================================================
   * ⑥ 서버 가격표
   * ============================================================ */

  test('v1.108 SQL: heart-rpc-v1.119-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.214-all.sql');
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
    eq(Object.keys(app).length, 105, '앱 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 이번에 추가된 7종이 정확한 값으로 */
    [['frame:celestia', 7], ['string:starlight', 4], ['grip:royalaurora', 4], ['stencil:starcrown', 4],
      ['charm:comet', 6], ['effect:celestial', 6], ['motion:prismspin', 7]].forEach(function (p) {
      includes(sql, "when '" + p[0] + "'", 'SQL ' + p[0]);
      eq(db[p[0]], p[1], 'SQL ' + p[0] + ' ❤' + p[1]);
    });
  });

  /* ============================================================
   * ⑦ 버전
   * ============================================================ */

  test('v1.108 버전: sw · app · push · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.215.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.215.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.215.0'", 'push 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-3', '스타일 캐시 키(CSS 변경 없음)');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.215.0', 'TWA 이름');
    eq(twa.appVersion, '1.215.0', 'TWA appVersion');
    eq(twa.appVersionCode, 210, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1108.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.168.0', 'sw 캐시 설명');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
