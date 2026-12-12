/* ============================================================
 * test/v1123.test.js — 2026-12-01 저녁 사용성 점검 3건 (로컬 미리보기)
 *
 *  1) 인스타 공유 카드 → 스매시 임팩트: 사진을 쓰지 않는 카드인데 남아 있던
 *     '글씨 위치' 칸을 숨기고, 카드 아래쪽에 옅게 겹쳐 그리던 맥락 없는 숫자(65)를 걷어냅니다.
 *     · 스매시는 카드 안 글씨 자리가 정해져 있어 글씨 위치가 아무것도 바꾸지 않는다.
 *     · 그 밖의 디자인(매거진 등)은 그대로 — 글씨 위치도, 큰 숫자도 예전과 같다.
 *  2) 일지 선택 목록 — 날짜만으로는 같은 날 두 건을 구분할 수 없어 짧은 요약을 함께 붙입니다.
 *     (12/1 · 50분 · 컨디션 6 · 어깨 통증 / 값이 없으면 있는 값으로 채움 / 그래도 같으면 시각)
 *  3) MY → 하트 — 무료 '오늘의 하트 부스트'와 하트로 여는 쪽 이름이 겹치지 않게
 *     하트로 여는 쪽을 '영구 하트 부스트 · 꾸미기'로 부릅니다.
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

  var ME = 'u_1201_me';
  var TODAY = U.ymd();

  function record(o) {
    o = o || {};
    var date = o.date || TODAY;
    return D.toRow({
      id: o.id || U.uid(), type: '기록',
      createdAt: o.createdAt || (date + ' 19:05:00'),
      date: date, nick: '환비', level: 'C조', discipline: o.discipline || '복식', userKey: ME,
      cond: o.cond == null ? 6 : o.cond,
      intensity: o.intensity == null ? 7 : o.intensity,
      minutes: o.minutes == null ? null : o.minutes,
      done: o.done || ['스트록', '풋워크', '게임'],
      score: o.score === undefined ? { a: 21, b: 17 } : o.score,
      result: o.result === undefined ? '승' : o.result,
      pain: o.pain || [], weakness: o.weakness || []
    });
  }

  /* 시트·그리기가 보는 상태 — 내 기록과 프로필만 담백하게 */
  function stateOf(logs) {
    var rows = (logs || []).slice();
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '환비', level: 'C조', discipline: '복식', club: '나래울' },
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null } },
      ui: { tab: 'log' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return { store: { state: st } };
  }

  /* 가짜 2D 컨텍스트 — 캔버스 없이 그리기 호출을 기록 (v180의 mock과 같은 방식) */
  function mockCanvas() {
    var log = { texts: [], fonts: [], fills: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {}, quadraticCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { log.fills.push(g.fillStyle); },
      stroke: function () {},
      createLinearGradient: grad, createRadialGradient: grad,
      measureText: function (text) { return { width: String(text).length * 18 }; },
      fillText: function (text) { log.texts.push(String(text)); log.fonts.push(g.font); },
      drawImage: function () {}
    };
    return { canvas: { width: 0, height: 0, getContext: function () { return g; } }, ctx: g, log: log };
  }

  function bigFontTexts(log) {
    /* 아주 큰 글씨(고스트)로 그려진 글자 — 300px 이상 */
    var out = [];
    log.texts.forEach(function (tx, i) {
      var m = String(log.fonts[i] || '').match(/(\d+)px/);
      if (m && Number(m[1]) >= 300) out.push(tx);
    });
    return out;
  }

  /* ============================================================
   * 1. 스매시 임팩트 — 남아 있던 글씨 위치 칸 · 맥락 없는 숫자
   * ============================================================ */

  test('v1.123 스매시: 사진을 쓰지 않는 카드라 글씨 위치 칸을 숨긴다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({ minutes: 65, cond: 6, pain: ['어깨'] })]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().design = 'smash';
    var html = sc._sheetBody(ctx);
    includes(html, 'class="field sc__textposbox" hidden', '스매시에서는 글씨 위치 칸이 숨김');
    includes(html, 'data-sc-textpos="bottom"', '칸 자체는 남아 상태를 기억한다');
    /* 켜는 순간 다시 그리므로(syncControls) 배너 옆에서도 같은 규칙으로 숨깁니다 */
    var js = readRoot('js/sharecard.js');
    includes(js, "querySelector('.sc__textposbox')", '토글 뒤 동기화에서도 숨김');
    includes(js, 'tpb.hidden = smash', '스매시일 때만 숨김');
  });

  test('v1.123 스매시: 그 밖의 디자인은 글씨 위치 칸이 그대로 보인다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({ minutes: 50 })]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().design = 'magazine';
    var html = sc._sheetBody(ctx);
    includes(html, 'class="field sc__textposbox"', '매거진은 그대로');
    excludes(html, 'class="field sc__textposbox" hidden', '매거진은 숨기지 않음');
    eq((html.match(/data-sc-textpos="/g) || []).length, 3, '아래 · 가운데 · 위 3칸');
  });

  test('v1.123 스매시: 카드에 맥락 없는 숫자 하나(65)를 크게 겹쳐 그리지 않는다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({ minutes: 65, cond: 6 })]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().design = 'smash';
    var spec = sc._specOf(ctx);
    var m = mockCanvas();
    sc.draw(m.canvas, spec);
    eq(bigFontTexts(m.log).length, 0, '아주 큰 고스트 글씨 없음');
    eq(m.log.texts.filter(function (tx) { return tx === '65'; }).length, 0, '숫자 65만 떠 있지 않음');
    includes(m.log.texts.join('|'), '65분', '수치는 라벨과 함께');
    includes(m.log.texts.join('|'), '운동 시간', '무슨 수치인지 함께 적힌다');
    var js = readRoot('js/sharecard.js');
    excludes(js, '큰 숫자 고스트', '예전 고스트 블록은 걷어냄');
  });

  test('v1.123 매거진: 큰 숫자와 글씨 위치는 예전 그대로(회귀 없음)', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({ minutes: 65, cond: 6 })]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().design = 'magazine';
    var spec = sc._specOf(ctx);
    eq(spec.big.value, '65', '큰 숫자는 운동 시간');
    var m = mockCanvas();
    sc.draw(m.canvas, spec);
    var all = m.log.texts.join('|');
    includes(all, '65', '매거진은 큰 숫자를 그린다');
    includes(all, '분', '단위도 함께');
  });

  /* ============================================================
   * 2. 일지 선택 목록 — 날짜 옆 짧은 요약
   * ============================================================ */

  test('v1.123 일지 목록: 날짜 옆에 그 일지의 핵심을 짧게 붙인다', function () {
    var sc = BM.sharecard;
    var long = D.fromRow(record({ minutes: 65, cond: 6, pain: ['어깨'] }));
    var line = sc.logPickHead(long);
    ok(line.indexOf(U.shortDay(TODAY)) === 0, '날짜로 시작 — ' + line);
    includes(line, '65분', '운동 시간');
    includes(line, '컨디션 6', '컨디션');
    ok(line.length <= 24, '한 줄은 24자 안쪽 — ' + line.length);
  });

  test('v1.123 일지 목록: 시간이 없으면 컨디션·통증으로 채운다 (12/1 · 컨디션 6 · 어깨 통증)', function () {
    var sc = BM.sharecard;
    var line = sc.logPickHead(D.fromRow(record({ minutes: null, cond: 6, pain: ['어깨'], result: '패', score: { a: 17, b: 21 } })));
    eq(line, U.shortDay(TODAY) + ' · 컨디션 6 · 어깨 통증', '컨디션 → 통증');
  });

  test('v1.123 일지 목록: 같은 날 두 건이 서로 다른 줄로 갈린다', function () {
    var sc = BM.sharecard;
    var a = D.fromRow(record({ id: 'a', minutes: 50, cond: 6, done: ['스트록', '풋워크'] }));
    var b = D.fromRow(record({ id: 'b', minutes: 70, cond: 8, done: ['스매시', '게임'], createdAt: TODAY + ' 21:20:00' }));
    var lines = sc.logPickTexts([a, b]);
    eq(lines.length, 2, '두 줄');
    ok(lines[0] !== lines[1], '두 줄이 다르다');
    includes(lines[0], '50분', '첫 줄');
    includes(lines[1], '70분', '둘째 줄');
  });

  test('v1.123 일지 목록: 값이 똑같아도 기록한 시각으로 마지막까지 구분한다', function () {
    var sc = BM.sharecard;
    var a = D.fromRow(record({ id: 'a', minutes: 40, cond: 5, createdAt: TODAY + ' 19:05:00' }));
    var b = D.fromRow(record({ id: 'b', minutes: 40, cond: 5, createdAt: TODAY + ' 22:30:00' }));
    var lines = sc.logPickTexts([a, b]);
    ok(lines[0] !== lines[1], '줄이 겹치지 않는다');
    includes(lines[0], '19:05', '첫 기록 시각');
    includes(lines[1], '22:30', '둘째 기록 시각');
  });

  test('v1.123 일지 목록: 시트의 선택 칸이 요약을 그대로 보여 준다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([
      record({ id: 'r1', minutes: 50, cond: 6, pain: ['어깨'] }),
      record({ id: 'r2', minutes: 70, cond: 8, createdAt: TODAY + ' 21:20:00' })
    ]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    var html = sc._sheetBody(ctx);
    includes(html, '<select data-sc-field="recordId">', '일지 선택 칸');
    includes(html, '50분', '첫 일지 요약');
    includes(html, '70분', '둘째 일지 요약');
    includes(html, '컨디션', '컨디션도 함께');
    var options = html.split('<option ').slice(1).map(function (s) { return s.split('</option>')[0]; });
    var seen = {};
    options.forEach(function (o) {
      var text = o.split('>').slice(1).join('>').trim();
      eq(seen[text], undefined, '같은 줄이 두 번 나오지 않는다 — ' + text);
      seen[text] = 1;
    });
  });

  /* ============================================================
   * 3. MY → 하트 — 무료와 유료(영구) 이름 갈라 두기
   * ============================================================ */

  test('v1.123 하트: 하트로 여는 부스트는 "영구 하트 부스트 · 꾸미기"로 부른다', function () {
    var hearts = D.heartStatus(D.index([]), ME, U.parseYmd(TODAY).getTime());
    var html = BM.views.my.heartCard(hearts);
    includes(html, '영구 하트 부스트 · 꾸미기', '유료 쪽 이름에 영구');
    includes(html, '하트 3개로 한 번 열면 매일 출석·광고 적립이 +1', '무엇이 계속 오르는지');
    includes(html, '하트 3개로 열기', '가격은 버튼에');
    excludes(html, '<span class="boostline__t">하트 부스트 · 꾸미기', '무료 줄과 같은 이름은 쓰지 않는다');
  });

  test('v1.123 하트: 무료 줄은 "오늘 첫 광고 보너스(무료) · 하루 1회" (12/6 점심 점검으로 이름 정리)', function () {
    var s = BM.ads.getStatus({
      adLimit: 5, adUsedToday: 0, adRemaining: 5, adReward: 1,
      dailyBoostAmount: 1, dailyBoostLeft: 1, dailyBoost: { amount: 1, usedToday: false }
    });
    var daily = BM.ads.dailyBoostText(s);
    includes(daily, '오늘 첫 광고 보너스(무료)', '무료라고 밝힘');
    includes(daily, '하루 1회', '하루 한 번');
    excludes(daily, '영구', '영구는 유료 쪽 이름');
  });

  test('v1.123 하트: 두 줄의 이름이 서로 다르고, 켠 뒤 문구도 영구를 밝힌다', function () {
    var hearts = D.heartStatus(D.index([]), ME, U.parseYmd(TODAY).getTime());
    var free = BM.ads.dailyBoostText(BM.ads.getStatus({
      adLimit: 5, adUsedToday: 0, adRemaining: 5, adReward: 1, dailyBoostAmount: 1, dailyBoostLeft: 1
    }));
    var paid = BM.views.my.heartCard(hearts);
    ok(free.indexOf('오늘 첫 광고 보너스') === 0, '무료 줄 이름');
    ok(paid.indexOf('영구 하트 부스트 · 꾸미기') > 0, '유료 줄 이름');
    var text = BM.ads.boostText({ boost: { equipped: true, bonus: 1 } });
    includes(text, '영구 하트 부스트 적용 중(+1)', '켠 뒤 한 줄');
  });

  test('v1.123 하트: 프로필 꾸미기 시트는 같은 부스트 카드를 되풀이하지 않는다 (12/3 점심 점검)', function () {
    var js = readRoot('js/views/my.js');
    includes(js, '영구 하트 부스트 — <b>하트 ', '하트 모자랄 때 안내');
    /* bm-v1.138.0 — 꾸미기 모달 안의 제목 중복·'하트 3개로 열기' 카드 중복을 뺐습니다. */
    var start = js.indexOf('function decorateBody');
    var deco = start >= 0 ? js.slice(start, js.indexOf('function sheetScrollOf', start)) : '';
    excludes(deco, '영구 하트 부스트 · 꾸미기', '꾸미기 시트 제목 중복 없음');
    excludes(deco, 'data-act="boost"', '하트로 열기 카드 중복 없음');
  });

  /* ============================================================
   * 4. 버전 · 캐시
   * ============================================================ */

  test('v1.123 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.176.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.176.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.176.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.176.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261212-3', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.176.0', 'TWA 이름');
    eq(twa.appVersion, '1.176.0', 'TWA appVersion');
    eq(twa.appVersionCode, 172, 'TWA 코드 +1');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1123.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.168.0', 'sw 변경 이력');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
