/* ============================================================
 * test/v1152.test.js — 🎬 인스타 라켓 버스트 영상 (bm-v1.155.0)
 *
 * 승우 님 요청
 *   "인스타 올리는거 내 라켓이 터지면서 오늘 운동이 나오게 영상 느낌으로 구현하자"
 *   "라켓 셔틀을. 정중앙에 치면서 하던가 지금 디자인 그대로"
 *   "셔틀이 박히게"
 *
 * 이 파일이 지키는 약속
 *  1) 연출 시각표 — 4초(3.8~4.2초) · 9:16 · 순서(차징 → 스윙 → 정중앙 타격 → 박힘 → 버스트 → 카드)
 *  2) 정중앙 타격 — 라켓 헤드가 화면 정중앙(셔틀이 있는 곳)에 닿고, 셔틀은 튕겨 나가지 않고
 *     스트링에 박힌 채 압축 · 정지(히트스톱)된 뒤에 터진다
 *  3) '지금 디자인 그대로' — 마지막 장면은 기존 공유 카드(sharecard.draw)를 9:16 으로 그린 한 장
 *  4) 저장 · 공유 — mp4 → webm(vp9) → webm 순 코덱 선택, 미지원이면 안내 + PNG 폴백
 *  5) 기존 정적 공유 카드 화면은 그대로 (영상 모드에서만 패널이 바뀐다)
 *  6) 버전 동기화 · 실존 선수 이름·비밀값 없음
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

  var ME = 'u_1207_me';
  var TODAY = U.ymd();

  function record(o) {
    o = o || {};
    var date = o.date || TODAY;
    return D.toRow({
      id: o.id || U.uid(), type: '기록',
      createdAt: o.createdAt || (date + ' 19:05:00'),
      date: date, nick: '승우', level: 'C조', discipline: o.discipline || '복식', userKey: ME,
      cond: o.cond == null ? 7 : o.cond,
      intensity: o.intensity == null ? 8 : o.intensity,
      minutes: o.minutes == null ? 65 : o.minutes,
      done: o.done || ['스매시', '풋워크'],
      weakness: o.weakness || ['스매시'],
      games: o.games || [{ a: 21, b: 18 }, { a: 19, b: 21 }, { a: 21, b: 15 }],
      pain: o.pain || []
    });
  }

  var CUSTOM = {
    body: 'power77', frame: 'gold', string: 'gold', grip: 'charcoal', stencil: 'star', charm: 'none',
    effect: 'goldbolt', initial: 'SW',
    unlocked: ['frame:gold', 'string:gold', 'grip:charcoal', 'stencil:star', 'effect:goldbolt']
  };

  function stateOf(logs) {
    var rows = (logs || []).slice();
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '승우', level: 'C조', discipline: '복식', club: '나래울',
        theme: { theme: 'th_night', gear: { custom: CUSTOM } } },
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: TODAY, cond: null } },
      ui: { tab: 'log' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return { store: { state: st } };
  }

  /* ---------- 가짜 2D 컨텍스트 ---------- */
  function textWidth(text, font) {
    var m = /(\d+)px/.exec(font || '');
    var size = m ? Number(m[1]) : 24;
    var w = 0, src = String(text);
    for (var i = 0; i < src.length; i++) w += src.charCodeAt(i) > 0x2e80 ? size : size * 0.56;
    return w;
  }
  function mock() {
    var log = { texts: [], images: [], ops: 0, strokes: 0, fills: 0, alphas: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      shadowColor: '', shadowBlur: 0, globalAlpha: 1, lineCap: '', lineJoin: '', letterSpacing: '0px',
      clearRect: function () {}, fillRect: function () { log.ops++; }, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      rect: function () {}, arcTo: function () {}, arc: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      fill: function () { log.fills++; log.ops++; },
      stroke: function () { log.strokes++; log.ops++; },
      clip: function () {}, save: function () {}, restore: function () {},
      translate: function () {}, scale: function () {}, rotate: function () {},
      createLinearGradient: grad, createRadialGradient: grad,
      measureText: function (text) { return { width: textWidth(text, g.font) }; },
      fillText: function (text) { log.texts.push(String(text)); log.ops++; },
      strokeText: function (text) { log.texts.push(String(text)); },
      drawImage: function (img, x, y, w, h) { log.images.push({ x: x, y: y, w: w, h: h }); }
    };
    return { ctx: g, log: log };
  }

  function model(patch) {
    var m = BM.sharevideo.buildModel({
      mode: 'today', phrase: '오늘도, 배드민턴',
      big: { value: '65', unit: '분', label: '운동 시간' },
      stats: [{ label: '기록', value: '2승 1패' }],
      date: '12/7 (일)', gymName: '나래울체육관', minutes: 65, condText: '좋음',
      recordText: '2승 1패', doneText: '스매시', friendCode: '승우#1234', showCode: true,
      smashItems: [{ k: '운동 시간', v: '65분' }, { k: '오늘 집중', v: '스매시' }],
      racket: BM.racketcustom ? BM.racketcustom.normalizeCustom(CUSTOM) : null,
      racketLevel: 'prime',
      racketTag: { accent: '#f2c14e', accent2: '#f2c14e', badges: '⚡ 골드 세트' }
    });
    Object.keys(patch || {}).forEach(function (k) { m[k] = patch[k]; });
    return m;
  }

  /* ============================================================
   * 1. 시각표 — 4초 · 9:16 · 단계 순서
   * ============================================================ */
  test('v1.152 시각표: 9:16 세로 · 4초(3.8~4.2) · 30fps', function () {
    var v = BM.sharevideo;
    eq(v.W, 1080, '가로 1080');
    eq(v.H, 1920, '세로 1920 (9:16)');
    ok(Math.abs(v.W / v.H - 9 / 16) < 0.0001, '정확히 9:16');
    ok(v.DUR >= 3.8 && v.DUR <= 4.2, '길이 3.8~4.2초: ' + v.DUR);
    eq(v.FPS, 30, 'captureStream 30fps');
    eq(v.T.end, v.DUR, '마지막 시각 = 길이');
  });

  test('v1.152 시각표: 차징 → 스윙 → 타격 → 박힘 → 버스트 → 카드 순서', function () {
    var v = BM.sharevideo, T = v.T;
    ok(T.charge0 < T.swing0 && T.swing0 < T.hit && T.hit < T.burst1 && T.burst1 < v.DUR, '시각 순서');
    eq(v.stageOf(0.10).id, 'charge', '차징');
    eq(v.stageOf(T.swing0 + 0.05).id, 'swing', '스윙');
    eq(v.stageOf(T.hit + 0.01).id, 'impact', '타격 직후는 정지 프레임');
    eq(v.stageOf(T.hit + T.stick + 0.05).id, 'burst', '버스트');
    eq(v.stageOf(T.burst1 + 0.10).id, 'card', '오늘 운동 카드');
    /* 브리프 구간 — 차징 0~0.9s 안에서 타격, 버스트 1.45s 전에 끝나고 카드가 선다 */
    ok(T.hit <= 0.92, '타격은 0.9초 부근: ' + T.hit);
    ok(T.burst1 <= 1.46, '버스트는 1.45초에 끝: ' + T.burst1);
  });

  /* ============================================================
   * 2. 정중앙 타격 · 셔틀이 박히는 순간
   * ============================================================ */
  test('v1.152 박힘: 셔틀이 스트링에 눌려 짧게 멈췄다가 폭발과 함께 사라진다', function () {
    var v = BM.sharevideo, T = v.T;
    eq(v.shuttleSquash(0.4), 1, '맞기 전에는 온전한 모양');
    ok(v.shuttleSquash(T.hit + 0.01) < 0.9, '맞는 순간부터 눌림');
    var stuck = v.shuttleSquash(T.hit + T.stick - 0.001);
    ok(stuck < 0.45 && stuck > 0.3, '히트스톱 마지막 장은 납작하게 박힘: ' + stuck);
    /* 히트스톱 동안에는 한 장으로 멈춥니다(값이 변하지 않음 = 정지 임팩트 프레임) */
    var a = v.shuttleSquash(T.hit + 0.03), b = v.shuttleSquash(T.hit + 0.06);
    ok(b <= a, '정지 프레임 동안 더 벌어지지 않음');
    ok(v.shuttleSquash(T.burst1 - 0.02) > 1, '폭발과 함께 깃이 다시 펴지며 흩어짐');
  });

  test('v1.152 박힘: 맞는 순간 화면이 흔들리고(진동·셰이크) 0.3초에 잦아든다', function () {
    var v = BM.sharevideo, T = v.T;
    eq(v.shakeAt(T.hit - 0.2), 0, '맞기 전에는 흔들림 없음');
    ok(v.shakeAt(T.hit) >= 20, '맞는 순간 가장 크게: ' + v.shakeAt(T.hit));
    var mid = v.shakeAt(T.hit + 0.15);
    ok(mid > 0 && mid < v.shakeAt(T.hit), '중간에는 줄어듦');
    eq(v.shakeAt(T.hit + 0.31), 0, '0.3초 뒤 멈춤');
  });

  test('v1.152 박힘: 라켓 헤드가 화면 정중앙(셔틀 자리)에 닿는다', function () {
    var v = BM.sharevideo;
    var m = mock();
    /* 타격 프레임을 그리면 라켓은 (중앙) 기준으로 그려집니다 — drawRacket 좌표를 직접 확인 */
    var drawn = [];
    var RC = BM.racketcustom;
    var orig = RC.drawRacket;
    RC.drawRacket = function (g, x, y, size, custom, opts) {
      drawn.push({ x: x, y: y, size: size, rot: opts && opts.rot });
      return orig.apply(this, arguments);
    };
    try {
      v.paintFrame(m.ctx, v.W, v.H, v.T.hit + 0.01, model({ card: null }));
    } finally {
      RC.drawRacket = orig;
    }
    ok(drawn.length >= 1, '타격 프레임에 라켓이 그려진다');
    /* 앵커는 헤드 중심을 (32,48)→헤드(32,27) 만큼 역산한 자리라 중앙에서 21*scale 안쪽 */
    var d = drawn[drawn.length - 1];
    var s = d.size / 96;
    ok(Math.abs(d.x - v.W / 2) <= 21 * s + 1, '가로는 정중앙: ' + d.x);
    ok(Math.abs(d.y - v.H * 0.46) <= 21 * s + 1, '세로는 셔틀(중앙) 자리: ' + d.y);
  });

  /* ============================================================
   * 3. 카드 등장 — '지금 디자인 그대로' sharecard.draw 를 씁니다
   * ============================================================ */
  test('v1.152 카드: 마지막 장면은 기존 공유 카드를 9:16 으로 그린 한 장이다', function () {
    var src = readRoot('js/sharevideo.js');
    includes(src, 'BM.sharecard.draw(cv, s)', '카드 한 장은 sharecard.draw 로 그린다');
    includes(src, "s.ratio = 'story'", '9:16 스토리 비율');
    excludes(src, 'paintMagazine', '카드 레이아웃을 새로 만들지 않음(중복 구현 없음)');
    var card = { width: 1080, height: 1920 };
    var m = mock();
    BM.sharevideo.paintFrame(m.ctx, BM.sharevideo.W, BM.sharevideo.H, 2.6, model({ card: card }));
    ok(m.log.images.length >= 1, '카드 한 장을 drawImage 로 얹는다');
    eq(m.log.images[0].w, BM.sharevideo.W, '영상 가로에 꽉');
    eq(m.log.images[0].h, BM.sharevideo.H, '영상 세로에 꽉');
  });

  test('v1.152 카드: 카드가 없어도(오프라인·테스트) 오늘 운동 값이 읽힌다', function () {
    var m = mock();
    var mo = model({ card: null });
    BM.sharevideo.paintFrame(m.ctx, BM.sharevideo.W, BM.sharevideo.H, 3.0, mo);
    var all = m.log.texts.join(' | ');
    includes(all, 'SHUTTLIX', '워드마크');
    includes(all, '65', '오늘 운동 시간');
    includes(all, '분', '단위');
    includes(all, '12/7 (일)', '날짜');
  });

  test('v1.152 카드: 카드는 살짝 확대된 채 나타나 0.53초에 제자리로 정착한다', function () {
    var v = BM.sharevideo, T = v.T;
    eq(v.cardReveal(T.burst1 - 0.01), 0, '폭발 전에는 없음');
    eq(v.cardReveal(T.card1), 1, '정착 완료');
    var mid = v.cardReveal((T.burst1 + T.card1) / 2);
    ok(mid > 0 && mid < 1, '중간은 진행 중: ' + mid);
    eq(v.badgePop(T.badge0 - 0.01), 0, '배지는 카드 뒤에');
    eq(v.badgePop(T.badge1), 1, '배지 팝 완료');
  });

  /* ============================================================
   * 4. 그림 — 전 구간에서 오류 없이 그려진다
   * ============================================================ */
  test('v1.152 그림: 0~4초를 0.05초 간격으로 그려도 예외가 없다', function () {
    var v = BM.sharevideo;
    var mo = model({ card: null });
    var m = mock();
    var steps = Math.round(v.DUR / 0.05);
    for (var i = 0; i <= steps; i++) {
      v.paintFrame(m.ctx, v.W, v.H, i * 0.05, mo);
    }
    ok(m.log.ops > 100, '충분히 그려짐: ' + m.log.ops);
    ok(m.log.strokes > 20, '선(링·라인)도 그려짐');
  });

  test('v1.152 그림: 버스트는 내 라켓 파츠 색 파편으로 터진다', function () {
    var v = BM.sharevideo;
    var mo = model({ card: null });
    ok(mo.colors.length >= 2, '파츠 색 2가지 이상: ' + mo.colors.join(','));
    var m = mock();
    v.paintFrame(m.ctx, v.W, v.H, v.T.hit + v.T.stick + 0.12, mo);
    ok(m.log.fills > 10, '파편·불티가 채워 그려짐: ' + m.log.fills);
    /* 어두운 파츠(카본·차콜)는 밝게 끌어올려 폭발에서 보이게 */
    var dark = v.liven('#1a1d20'), bright = v.liven('#c6f24e');
    ok(dark !== bright, '어두운 색도 밝기 보정');
    var dm = /rgb\((\d+),(\d+),(\d+)\)/.exec(dark);
    ok(dm && Number(dm[1]) > 90, '어두운 프레임도 파편으로 보임: ' + dark);
  });

  test('v1.152 모델: 오늘 운동 값(시간·컨디션·승패·집중)과 라켓 색을 담는다', function () {
    var mo = model();
    eq(mo.minutes, 65, '운동 시간');
    eq(mo.cond, '좋음', '컨디션');
    eq(mo.record, '2승 1패', '승패');
    eq(mo.focus, '스매시', '핵심 기술');
    eq(mo.date, '12/7 (일)', '날짜');
    eq(mo.accent, '#f2c14e', '세트 임팩트 색');
    var off = model({ friendCode: '', showCode: false });
    eq(off.friendCode, '', '친구 코드를 끄면 영상에도 안 들어감');
  });

  /* ============================================================
   * 5. 저장 · 공유 — 코덱 · 실패 폴백
   * ============================================================ */
  test('v1.152 저장: mp4 → webm(vp9) → webm 순으로 지원 코덱을 고른다', function () {
    var v = BM.sharevideo;
    eq(v.pickMime(function () { return true; }), 'video/mp4;codecs=avc1.42E01E', 'mp4 계열 우선');
    eq(v.pickMime(function (m) { return m.indexOf('webm') > 0 && m.indexOf('vp9') > 0; }), 'video/webm;codecs=vp9', 'vp9');
    eq(v.pickMime(function (m) { return m === 'video/webm'; }), 'video/webm', 'webm');
    eq(v.pickMime(function () { return false; }), 'video/webm', '아무것도 없으면 webm 기본값');
    eq(v.extOf('video/mp4;codecs=avc1.42E01E'), 'mp4', 'mp4 확장자');
    eq(v.extOf('video/webm;codecs=vp9'), 'webm', 'webm 확장자');
    eq(v.burstName('2026-12-07', 'mp4'), 'shuttlix-burst-20261207.mp4', '파일 이름');
    eq(v.burstName('', 'webm').indexOf('shuttlix-burst-'), 0, '날짜가 없어도 이름은 만든다');
  });

  test('v1.152 저장: MediaRecorder 가 없으면 unsupported 로 돌려준다(앱은 PNG 폴백)', function () {
    var v = BM.sharevideo;
    var out = null;
    v.recordPass({ captureStream: function () { return {}; } }, {}).then(function (r) { out = r; });
    /* 테스트 샌드박스에는 MediaRecorder 가 없습니다 — 비동기 resolve 를 기다립니다 */
    return Promise.resolve().then(function () {
      ok(out && out.ok === false, '녹화 불가 응답');
      eq(out.reason, 'unsupported', '사유는 unsupported');
      var src = readRoot('js/sharevideo.js');
      includes(src, 'captureStream', '실제 영상은 captureStream 으로 녹화');
      includes(src, 'MediaRecorder', 'MediaRecorder 사용');
      includes(src, 'saveOrShare', '미지원이면 PNG 스냅샷 폴백');
      includes(src, '영상 만드는 중', '녹화 중 진행 문구');
      includes(src, 'disabled', '녹화 중 중복 클릭 방지');
    });
  });

  test('v1.152 저장: 파일은 navigator.share 우선, 없으면 다운로드', function () {
    var src = readRoot('js/sharevideo.js');
    includes(src, 'navigator', '공유 시트');
    includes(src, 'canShare', '파일 공유 가능 여부 확인');
    includes(src, 'downloadBlob', '다운로드 폴백');
    includes(src, "name = burstName(", '파일 이름 규칙');
  });

  /* ============================================================
   * 6. 시트 — 영상 모드에서만 패널이 바뀌고, 카드 화면은 그대로
   * ============================================================ */
  test('v1.152 시트: 공유 카드 시트에 🎬 버스트 영상 버튼이 있다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({})]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    var html = sc._sheetBody(ctx);
    includes(html, 'data-sc-video="1"', '영상 만들기 버튼');
    includes(html, '버스트 영상', '이름');
    includes(html, '4초', '길이 안내');
    /* 카드 화면은 그대로 — 미리보기 캔버스와 저장 버튼이 그대로 있다 */
    includes(html, 'class="sc__canvas"', '정적 카드 미리보기 그대로');
    includes(html, 'data-sc-save', '카드 저장 버튼 그대로');
    excludes(html, 'data-sc-vsave', '영상 모드가 아니면 영상 저장 버튼 없음');
  });

  test('v1.152 시트: 영상 모드는 캔버스·다시 보기·저장 버튼만 보여 준다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({})]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    sc._state().video = true;
    var html = sc._sheetBody(ctx);
    includes(html, 'class="sc__vcanvas"', '영상 캔버스');
    includes(html, 'width="1080" height="1920"', '9:16 캔버스');
    includes(html, 'data-sc-vreplay', '다시 보기');
    includes(html, 'data-sc-vcardback', '카드로 돌아가기');
    includes(html, 'data-sc-vsave', '영상 저장 · 공유');
    includes(html, '9:16', '요약에 비율');
    excludes(html, 'data-sc-save"', '정적 카드 저장 버튼은 숨김');
    excludes(html, 'class="sc__canvas"', '정적 카드 미리보기 없음');
  });

  test('v1.152 시트: 영상 모드에서도 카드 설정(비율·디자인·내용)은 그대로 계산된다', function () {
    var sc = BM.sharecard;
    var ctx = stateOf([record({})]);
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    var before = sc._specOf(ctx);
    sc._state().video = true;
    var after = sc._specOf(ctx);
    eq(after.ratio, before.ratio, '카드 비율 그대로');
    eq(after.design, before.design, '카드 디자인 그대로');
    eq(after.minutes, before.minutes, '운동 시간 그대로');
    eq(after.phrase, before.phrase, '문구 그대로');
    eq(sc._state().video, true, '영상 모드 표시만 켜짐');
  });

  test('v1.152 시트: 시트를 닫으면 영상 재생·녹화도 멈춘다', function () {
    var src = readRoot('js/sharecard.js');
    includes(src, 'onSheetClose', '시트 닫힘 정리 등록');
    includes(src, 'BM.sharevideo.stop()', '재생 정지');
    includes(src, 'mountVideo()', '영상 모드에서만 패널을 붙임');
    includes(src, "if (ui && ui.video) return", '영상 모드에서는 카드 미리보기를 그리지 않음');
  });

  test('v1.152 보호: 새 코드에 실존 선수 이름·비밀값이 없다', function () {
    var src = readRoot('js/sharevideo.js');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, '실존 선수 이름 없음: ' + n); });
    excludes(src, 'AKfycb', '배포 주소 없음');
    excludes(src, 'supabase.co', 'DB 주소 하드코딩 없음');
    excludes(src, 'service_role', '관리자 키 없음');
  });

  /* ============================================================
   * 7. 버전 동기화
   * ============================================================ */
  test('v1.152 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.155.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.155.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.155.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.155.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'js/sharevideo.js', '영상 모듈 로드');
    includes(readRoot('sw.js'), "'./js/sharevideo.js'", '영상 모듈 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.155.0', 'TWA 이름');
    eq(twa.appVersion, '1.155.0', 'TWA appVersion');
    eq(twa.appVersionCode, 149, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.155.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1152.test.js', '테스트 목록');
    includes(readRoot('index.html'), 'styles.css?v=20261208-2', '스타일 캐시 키');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
