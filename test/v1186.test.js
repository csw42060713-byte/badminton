/* ============================================================
 * test/v1186.test.js — 📸 인스타 공유 카드 문구 여러 개·크기 4단 + 스매시 카드 '터진 직후' (bm-v1.186.0)
 *
 * 승우 님 요청
 *   "인스타 공유카드에 내라캣이공을 치고난후 다른 라캣이 나오는게 아니라 내가 한 운동들이
 *    멋있게 쫙 나오게하면 좋을거 같아"
 *   "직접 글을써서 넣을수도있게 여러개 만들면 좋을거 같아 글씨 크기 조정도 가능하고"
 *
 * 이 파일이 지키는 약속
 *  1) 내 문구 — 첫 줄 + 추가 3줄(모두 4줄) · 줄마다 크기 4단(작게·보통·크게·특대) · 빈 줄은 그리지 않음
 *  2) 스매시 카드 — 라켓 그림·라켓 미니 카드를 그리지 않고, 중심 문구 + 사방 문구 + 오늘 기록 띠
 *  3) 배치(smashLayout)는 카드와 버스트 영상이 **같은 좌표**를 쓴다(영상에서 정착한 글자가 카드에서 안 움직임)
 *  4) 버스트 영상 — 폭발 뒤 문구·기록이 퍼져 카드 자리에 앉고, 카드는 마지막에 은은하게 넘어온다
 *  5) 시트 — '+ 문구 추가' · 크기 칩 · 지우기 · 4줄이 차면 안내(빈 상태 습관)
 *  6) 기존 동작 보호 — 다른 디자인(매거진·영수증·필름·스티커)의 문구는 예전 그대로
 *  7) 버전 동기화 · 실존 선수 이름 없음
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var SC = BM.sharecard, SV = BM.sharevideo;
  var ME = BM.seed.ME;

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1',
      'bm_share_prefs_v1'].forEach(function (k) { U.storage.removeItem(k); });
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  /* node 에는 localStorage 가 없습니다 — 공유 카드의 '기기 기억'만 잠깐 메모리 저장소로 */
  function withStorage(fn) {
    var had = Object.prototype.hasOwnProperty.call(root, 'localStorage');
    var prev = root.localStorage;
    root.localStorage = U.memoryStorage();
    try { return fn(); } finally {
      if (had) root.localStorage = prev;
      else { try { delete root.localStorage; } catch (e) { root.localStorage = undefined; } }
    }
  }

  function stateOf(records, patch) {
    var rows = BM.fixtures.demo();
    (records || []).forEach(function (r) { rows.push(D.toRow(r)); });
    var st = {
      ready: true, mode: 'local', me: copyOf({ key: ME.key, nick: '나래', level: 'C조', discipline: '복식', club: '나래울',
        theme: { theme: 'th_night', avatar: '🦋',
          gear: { custom: { frame: 'red', string: 'gold', grip: 'neon', stencil: 'bolt', charm: 'medal', effect: 'flare',
            unlocked: ['frame:red', 'string:gold', 'grip:neon', 'stencil:bolt', 'charm:medal', 'effect:flare'] } } } }),
      rows: rows,
      data: BM.store.derive(rows, ME.key),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'log' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  /* 가짜 2D 컨텍스트 — 그리기 호출을 그대로 기록 */
  function mock() {
    var log = { texts: [], ops: [], images: [], strokes: 0, fills: [] };
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, shadowOffsetY: 0, letterSpacing: '0px',
      textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter',
      clearRect: function () { log.ops.push('clearRect'); },
      fillRect: function () { log.ops.push('fillRect'); },
      rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {}, quadraticCurveTo: function () {},
      rotate: function () { log.ops.push('rotate'); },
      translate: function () { log.ops.push('translate'); },
      scale: function () { log.ops.push('scale'); },
      save: function () {}, restore: function () { log.ops.push('restore'); },
      clip: function () {}, fill: function () { log.fills.push(g.fillStyle); },
      stroke: function () { log.strokes++; },
      createLinearGradient: function () { return grad(); },
      createRadialGradient: function () { return grad(); },
      measureText: function (text) { return { width: String(text).length * 18 }; },
      fillText: function (text) { log.texts.push(String(text)); },
      drawImage: function () { log.images.push(true); }
    };
    function grad() { return { addColorStop: function () {} }; }
    return { canvas: { width: 0, height: 0, getContext: function () { return g; } }, ctx: g, log: log };
  }

  function todayRecord(extra) {
    var rec = { id: 'r_today', type: '기록', date: U.ymd(), minutes: 95, cond: 8, intensity: 7,
      done: ['스트록', '풋워크'], weakness: ['풋워크'], games: [{ a: 21, b: 18 }, { a: 19, b: 21 }, { a: 21, b: 15 }],
      result: '승', note: '오늘 저녁 랠리', partner: '민호', rival: '지호' };
    if (extra) Object.keys(extra).forEach(function (k) { rec[k] = extra[k]; });
    return rec;
  }

  function specFor(opts) {
    clearStorage();
    var rec = todayRecord();
    var st = stateOf([rec]);
    st.data.records = [rec].concat(st.data.records);
    var ctx = { store: { state: st } };
    SC._setState(SC._initialState(ctx, { mode: 'today', design: 'smash', record: rec }));
    var ui = SC._state();
    if (opts) {
      Object.keys(opts).forEach(function (k) {
        if (k === 'lines') ui.lines = copyOf(opts.lines);
        else if (k === 'phrase') ui.phrase = opts.phrase;
        else ui[k] = opts[k];
      });
    }
    return { spec: SC._specOf(ctx), ui: ui, ctx: ctx };
  }

  /* ============================================================
   * 1. 내 문구 — 4줄 · 크기 4단
   * ============================================================ */

  test('v1.186 문구: 4줄까지 · 크기 4단(작게·보통·크게·특대) 상수', function () {
    eq(SC.MAX_LINES, 4, '모두 4줄');
    eq(SC.LINE_SIZES.map(function (s) { return s.name; }).join(','), '작게,보통,크게,특대', '크기 이름');
    eq(SC.DEFAULT_LINE_SIZE, 3, '기본 크기');
    ok(SC.sizeK(1) < SC.sizeK(2) && SC.sizeK(2) < SC.sizeK(3) && SC.sizeK(3) < SC.sizeK(4), '단계가 커진다');
    eq(SC.lineSizeById(9).id, 3, '없는 값은 기본으로');
    eq(SC.lineSizeById('4').id, 4, '문자도 숫자로');
  });

  test('v1.186 문구: 처음 열면 첫 줄 하나 · 추가한 줄은 기기에서 기억한다', function () {
    var a = specFor();
    eq(a.spec.phrases.length, 1, '처음엔 한 줄');
    eq(a.spec.phrases[0].text, SC.DEFAULT_PHRASE, '기본 문구');
    eq(a.spec.phrases[0].size, 3, '기본 크기');

    withStorage(function () {
      clearStorage();
      SC._writePrefs({ lines: [{ t: '풋워크 3시간', s: 4 }, { t: '땀은 배신 안 해', s: 2 }], phraseSize: 2 });
      var st = stateOf([todayRecord()]);
      var init = SC._initialState({ store: { state: st } }, {});
      eq(init.lines.length, 2, '저장한 두 줄');
      eq(init.lines[0].text, '풋워크 3시간', '첫 줄 글씨');
      eq(init.lines[0].size, 4, '첫 줄 크기');
      eq(init.phraseSize, 2, '카드 문구 크기');

      /* 깨진 저장값도 조용히 버린다 (Day 13) */
      clearStorage();
      SC._writePrefs({ lines: [{ t: '', s: 9 }, null, { text: '  살아남는 줄  ' }], phraseSize: 'x' });
      var init2 = SC._initialState({ store: { state: stateOf([]) } }, {});
      eq(init2.lines.length, 1, '빈 줄·null은 버린다');
      eq(init2.lines[0].text, '살아남는 줄', '앞뒤 공백은 정리');
      eq(init2.lines[0].size, 3, '크기는 기본으로');
      eq(init2.phraseSize, 3, '잘못된 크기 값도 기본으로');
    });
  });

  test('v1.186 문구: spec.phrases 에 첫 줄 + 추가 줄이 크기와 함께 담긴다(최대 4줄)', function () {
    var a = specFor({ phrase: '오늘도, 배드민턴', lines: [
      { text: '풋워크 3시간', size: 4 }, { text: '땀은 배신 안 해', size: 1 }, { text: '내일도 코트', size: 2 },
      { text: '다섯째 줄은 안 들어감', size: 3 }
    ] });
    eq(a.spec.phrases.length, 4, '네 줄까지만');
    eq(a.spec.phrases[0].text, '오늘도, 배드민턴', '첫 줄은 카드 문구');
    eq(a.spec.phrases.map(function (p) { return p.size; }).join(','), '3,4,1,2', '줄마다 크기');

    var b = specFor({ lines: [{ text: '   ', size: 2 }, { text: '둘째', size: 4 }] });
    eq(b.spec.phrases.length, 2, '빈 줄은 빠진다');
    eq(b.spec.phrases[1].text, '둘째', '남은 줄만');
  });

  test('v1.186 문구: 대회 인증 카드는 제목 하나 그대로(추가 줄은 쓰지 않는다)', function () {
    var st = stateOf([]);
    var ctx = { store: { state: st } };
    SC._setState(SC._initialState(ctx, { mode: 'comp' }));
    var ui = SC._state();
    ui.lines = [{ text: '추가한 줄', size: 4 }];
    ui.phraseComp = '수원시 오픈 준비';
    var spec = SC._specOf(ctx);
    eq(spec.phrases.length, 1, '제목 하나');
    eq(spec.phrases[0].text, '수원시 오픈 준비', '대회 제목');
  });

  test('v1.186 문구: 24자를 넘는 문구는 잘리고, 줄바꿈·제어문자는 공백으로', function () {
    var long = '가나다라마바사아자차카타파하가나다라마바사아자차카타파하';
    var a = specFor({ phrase: long, lines: [{ text: '첫줄\n둘째\t줄', size: 2 }] });
    eq(a.spec.phrases[0].text.length, SC.PHRASE_MAX, '24자에서 자름');
    eq(a.spec.phrases[1].text, '첫줄 둘째 줄', '제어문자는 공백');
  });

  /* ============================================================
   * 2. 스매시 카드 — 라켓을 걷어내고 기록·문구가 퍼진다
   * ============================================================ */

  test('v1.186 스매시: 오늘 기록 띠 — 운동 시간 · 전적 · 오늘 집중 · 컨디션', function () {
    var a = specFor();
    var ks = a.spec.smashItems.map(function (x) { return x.k; });
    includes(ks.join(','), '운동 시간', '운동 시간');
    includes(ks.join(','), '전적', '전적');
    eq(a.spec.smashItems.filter(function (x) { return x.k === '전적'; })[0].v, '2승 1패', '승패 그대로');
    includes(ks.join(','), '오늘 집중', '집중');
    includes(ks.join(','), '컨디션', '컨디션');
    ok(ks.length <= 6, '너무 많지 않게: ' + ks.join(','));
  });

  test('v1.186 스매시: 라켓 그림·라켓 미니 카드를 그리지 않는다', function () {
    var a = specFor({ lines: [{ text: '풋워크 3시간', size: 4 }] });
    var m = mock();
    var drawn = 0, mini = 0;
    var RC = BM.racketcustom;
    var origDraw = RC.drawRacket;
    var origTag = SC.paintRacketTag;
    RC.drawRacket = function () { drawn += 1; return null; };
    SC.paintRacketTag = function () { mini += 1; return null; };
    try { SC.draw(m.canvas, a.spec); } finally { RC.drawRacket = origDraw; SC.paintRacketTag = origTag; }
    eq(drawn, 0, '라켓을 그리지 않는다');
    eq(mini, 0, '라켓 미니 카드도 없다');
    var all = m.log.texts.join('|');
    excludes(all, '내 커스텀 라켓', '미니 카드 제목 없음');
    includes(all, '풋워크 3시간', '내가 쓴 문구는 그대로 보인다');
    includes(all, 'SMASH DAY', '임팩트 제목은 유지');
    includes(all, 'SHUTTLIX', '브랜드');
    includes(all, a.spec.friendCode, '친구 코드');
    ok(m.log.strokes > 8, '충격파·궤적 선: ' + m.log.strokes);
    ok(m.log.ops.indexOf('rotate') >= 0, '문구를 살짝 기울여 그린다');
  });

  test('v1.186 스매시: 배치(smashLayout) — 중심 문구 + 사방 문구 + 아래 기록 띠', function () {
    var a = specFor({ phrase: '오늘도, 배드민턴', lines: [
      { text: '풋워크 3시간', size: 4 }, { text: '땀은 배신 안 해', size: 1 }, { text: '내일도 코트', size: 2 }
    ] });
    var F = { W: 1080, H: 1920, pad: 84, safeTop: 220, safeBottom: 220, top: 220, bottom: 1700, story: true, ratio: 'story' };
    var L = SC.smashLayout(a.spec, F);
    eq(L.hero.text, '오늘도, 배드민턴', '중심은 첫 줄');
    eq(L.items.length, 3, '사방 문구 3개');
    eq(L.items.map(function (i) { return i.text; }).join(','), '풋워크 3시간,땀은 배신 안 해,내일도 코트', '순서');
    ok(L.items[0].px > L.items[1].px, '특대가 작게보다 크다: ' + L.items[0].px + ' / ' + L.items[1].px);
    /* 좌우로 번갈아 — 한쪽에 몰리지 않는다 */
    var aligns = L.items.map(function (i) { return i.align; }).join(',');
    eq(aligns, 'right,left,left', '좌우로 흩어짐(한쪽에 몰리지 않는다)');
    var ys = L.items.map(function (i) { return i.y; });
    ok(ys[0] > L.hero.y - 320 && ys[1] > L.hero.y && ys[2] < L.hero.y, '위·아래로 나뉘어 퍼진다: ' + ys.join(','));
    L.items.forEach(function (it) {
      ok(it.y > F.safeTop + 120 && it.y < F.bottom - 200, it.text + ' 안전 여백 안: ' + it.y);
      ok(it.x > F.pad - 1 && it.x < F.W - F.pad + 1, it.text + ' 좌우 안');
    });
    /* 기록 띠는 문구 아래 · 안전 여백 안 */
    ok(L.band.top > L.hero.y + 100, '띠는 문구 아래');
    ok(L.band.valueY < F.bottom - 40, '띠는 아래 여백 안: ' + L.band.valueY);
    eq(L.band.items.length, 4, '기록 네 칸');
    ok(L.band.items[0].col === 0 && L.band.items[3].col === 3, '칸 순서');
  });

  test('v1.186 스매시: 캔버스에 문구·기록이 실제로 찍힌다(띠 라벨 + 숫자)', function () {
    var a = specFor({ phrase: '오늘도, 배드민턴', lines: [{ text: '풋워크 3시간', size: 4 }] });
    var m = mock();
    SC.draw(m.canvas, a.spec);
    var all = m.log.texts.join('|');
    includes(all, '오늘도, 배드민턴', '중심 문구');
    includes(all, '풋워크 3시간', '추가 문구');
    includes(all, '운동 시간', '띠 라벨');
    includes(all, '95분', '띠 숫자');
    includes(all, '2승 1패', '전적');
    includes(all, '풋워크', '집중');
  });

  test('v1.186 스매시: 기록이 하나도 없어도 카드가 빈다고 깨지지 않는다', function () {
    var a = specFor();
    a.spec.smashItems = [];
    var m = mock();
    SC.draw(m.canvas, a.spec);
    includes(m.log.texts.join('|'), 'SMASH DAY', '제목은 그대로');
    var L = SC.smashLayout(a.spec, { W: 1080, H: 1920, pad: 84, safeTop: 220, safeBottom: 220, top: 220, bottom: 1700, story: true });
    eq(L.band.items.length, 0, '띠 없음');
  });

  test('v1.186 스매시: 피드 4:5 에서도 여백·띠가 화면 안에 선다', function () {
    var a = specFor({ lines: [{ text: '풋워크 3시간', size: 4 }] });
    a.ui.ratio = 'feed';
    var spec = SC._specOf(a.ctx);
    var m = mock();
    SC.draw(m.canvas, spec);
    eq(m.canvas.height, 1350, '피드 높이');
    var F = { W: 1080, H: 1350, pad: 84, safeTop: 0, safeBottom: 0, top: 0, bottom: 1350, story: false };
    var L = SC.smashLayout(spec, F);
    ok(L.band.valueY < 1350 - 60, '띠가 카드 안: ' + L.band.valueY);
    ok(L.band.top > L.hero.y + 80, '띠는 문구 아래');
    includes(m.log.texts.join('|'), '풋워크 3시간', '문구도 그대로');
  });

  /* ============================================================
   * 3. 버스트 영상 — 쫙 퍼져 카드 자리에 정착
   * ============================================================ */

  test('v1.186 영상: 모델이 spec·문구·기록을 그대로 들고 간다', function () {
    var a = specFor({ lines: [{ text: '풋워크 3시간', size: 4 }] });
    var mo = SV.buildModel(a.spec);
    ok(!!mo.spec, 'spec 보관');
    eq(mo.phrases.length, 2, '문구 두 줄');
    eq(mo.smashItems.length, a.spec.smashItems.length, '기록 그대로');
  });

  test('v1.186 영상: 폭발 뒤 문구가 퍼져 카드 자리에 앉는다(카드와 같은 좌표)', function () {
    var a = specFor({ phrase: '오늘도, 배드민턴', lines: [{ text: '풋워크 3시간', size: 4 }] });
    var mo = SV.buildModel(a.spec);
    mo.card = null;
    var m1 = mock();
    var drew = SV.paintSmashSettle(m1.ctx, 1080, 1920, SV.T.burst1 + 0.05, mo);
    eq(drew, true, '스매시 카드는 정착 연출을 그린다');
    includes(m1.log.texts.join('|'), '오늘도, 배드민턴', '중심 문구 등장');
    /* 카드와 같은 자리 — 정착 뒤 좌표가 smashLayout 과 같다 */
    var F = { W: 1080, H: 1920, pad: 84, safeTop: 220, safeBottom: 220, top: 220, bottom: 1700, story: true };
    var L = SC.smashLayout(a.spec, F);
    ok(L.items[0].x > 900, '문구는 오른쪽 자리: ' + L.items[0].x);

    /* 카드가 완전히 앉은 뒤에는 같은 글씨를 한 번 더 얹지 않는다 */
    var mo2 = SV.buildModel(a.spec);
    var m3 = mock();
    eq(SV.paintSmashSettle(m3.ctx, 1080, 1920, SV.T.card1 + 0.3, mo2), true, '카드 뒤에도 연출 플래그는 유지');
    eq(m3.log.texts.length, 0, '글씨는 카드 한 장에만');

    /* 다른 디자인(매거진)은 예전처럼 카드가 떠오른다 */
    var b = specFor();
    b.ui.design = 'magazine';
    var magSpec = SC._specOf(b.ctx);
    var mb = SV.buildModel(magSpec);
    mb.card = null;
    var m2 = mock();
    eq(SV.paintSmashSettle(m2.ctx, 1080, 1920, 1.6, mb), false, '매거진은 정착 연출 없음');
  });

  test('v1.186 영상: 카드는 정착이 끝난 뒤에 은은하게 넘어온다(글자 두 번 그리지 않음)', function () {
    var a = specFor({ lines: [{ text: '풋워크 3시간', size: 4 }] });
    var mo = SV.buildModel(a.spec);
    mo.card = { width: 1080, height: 1920 };
    var early = mock();
    SV.paintFrame(early.ctx, 1080, 1920, 1.60, mo);
    eq(early.log.images.length, 0, '1.60초에는 아직 카드 한 장이 안 올라온다');
    includes(early.log.texts.join('|'), '풋워크 3시간', '대신 문구가 퍼지는 중');
    var late = mock();
    SV.paintFrame(late.ctx, 1080, 1920, 2.20, mo);
    ok(late.log.images.length >= 1, '2.20초에는 카드가 앉는다');
  });

  test('v1.186 영상: 스매시 카드에서는 따로 뜨던 SHUTTLIX 배지를 걷어냈다', function () {
    var src = readRoot('js/sharevideo.js');
    includes(src, 'if (!settled) paintBadge', '배지는 정착 연출이 없을 때만');
    includes(src, 'paintSmashSettle: paintSmashSettle', '테스트·점검용으로 열어 둔다');
    var a = specFor();
    var mo = SV.buildModel(a.spec);
    mo.card = { width: 1080, height: 1920 };
    var m = mock();
    SV.paintFrame(m.ctx, 1080, 1920, 2.6, mo);
    ok(m.log.images.length >= 1, '카드 한 장이 앉고');
    eq(m.log.texts.filter(function (x) { return x === 'SHUTTLIX'; }).length, 0, '배지 글씨는 따로 안 뜬다');
  });

  /* ============================================================
   * 4. 시트 — 추가 · 크기 · 지우기 · 안내
   * ============================================================ */

  test('v1.186 시트: + 문구 추가 · 크기 칩 · 지우기 · 4줄이 차면 안내', function () {
    var a = specFor();
    var html = SC._sheetBody(a.ctx);
    includes(html, 'data-sc-lineadd', '추가 단추');
    includes(html, '내 문구 더 쓰기', '칸 이름');
    includes(html, '아직 더 쓴 문구가 없어요', '빈 상태 안내');
    includes(html, 'data-sc-linesize="-1"', '첫 줄 크기 칩');
    includes(html, '작게', '크기 이름');
    includes(html, '특대', '크기 이름');
    includes(html, '퍼져요', '어디에 쓰이는지 한 줄');

    a.ui.lines = [{ text: '풋워크 3시간', size: 4 }, { text: '땀은 배신 안 해', size: 2 }, { text: '내일도 코트', size: 1 }];
    var full = SC._sheetBody(a.ctx);
    includes(full, 'data-sc-linedel="0"', '지우기 단추');
    includes(full, '4줄까지 쓸 수 있어요', '가득 찼을 때 안내');
    excludes(full, 'data-sc-lineadd', '더 추가 단추는 사라진다');
    includes(full, '4 / 4줄', '줄 수 표시');
  });

  test('v1.186 시트: 첫 줄은 예전 카드 문구 그대로(프리셋·직접 쓰기 유지)', function () {
    var a = specFor();
    var html = SC._sheetBody(a.ctx);
    includes(html, 'data-sc-phrase="mintern"', '프리셋 칩');
    includes(html, 'data-sc-phrase="custom"', '직접 쓰기');
    includes(html, 'data-sc-field="phrase"', '직접 입력칸');
    includes(html, '첫 줄 크기', '첫 줄 크기 라벨');
  });

  test('v1.186 스타일: 새 칸(줄·크기 칩·추가 단추) 규칙이 있다', function () {
    var css = readRoot('styles.css');
    ['.sc__linerow', '.sc__lineinput', '.sc__linesizes', '.sc__linedel', '.sc__lineadd', '.sc__sizechip', '.sc__sizerow']
      .forEach(function (sel) { includes(css, sel, sel); });
  });

  /* ============================================================
   * 5. 보호 — 다른 디자인은 예전 그대로
   * ============================================================ */

  test('v1.186 보호: 매거진·영수증·필름·스티커도 그대로 그려진다', function () {
    ['magazine', 'receipt', 'film', 'sticker'].forEach(function (d) {
      var a = specFor({ phrase: '민턴기록', lines: [{ text: '추가 문구', size: 2 }] });
      a.ui.design = d;
      var spec = SC._specOf(a.ctx);
      var m = mock();
      SC.draw(m.canvas, spec);
      ok(m.log.texts.length > 0, d + ' 글씨');
      includes(m.log.texts.join('|'), '민턴기록', d + ' 첫 줄 문구');
    });
    /* 디자인 4종 · 비율 2종 그대로 */
    eq(SC.DESIGNS.length, 4, '디자인 4종');
    eq(SC.RATIOS.length, 2, '비율 2종');
    eq(SC.PHRASES.length, 5, '프리셋 5종');
  });

  test('v1.186 보호: 이름·코드 토글과 저장 흐름은 그대로', function () {
    var a = specFor();
    var html = SC._sheetBody(a.ctx);
    includes(html, 'data-sc-rackettoggle', '라켓 토글');
    includes(html, 'data-sc-codetoggle', '친구 코드 토글');
    includes(html, 'data-sc-save', '저장 단추');
    includes(html, 'data-sc-video', '버스트 영상 입구');
    ok(typeof SC.saveOrShare === 'function', '저장·공유 그대로');
  });

  test('v1.186 보호: 실존 선수 이름을 쓰지 않는다', function () {
    ['js/sharecard.js', 'js/sharevideo.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' ' + n); });
    });
  });

  test('v1.186 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.190.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.190.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.190.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.190.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261216-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.190.0', 'TWA 이름');
    eq(twa.appVersionCode, 186, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 기록');
    includes(readRoot('test/run.js'), 'test/v1186.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
