/* ============================================================
 * test/v1113.test.js — bm-v1.138.0
 *
 *   ✨ 인스타 공유 카드 세련화 + 앱 사용성(편의성) 점검
 *
 *   승우 님 요청: "인스타 올리는거 아이디어 짜서 세련되게 바꿔줘 직접 써보고"
 *                "그리고 앱 쓰기 편하게 고쳐줘" / "다 다 10번씩 써보고"
 *
 *   ① [카드] 라켓 미니 카드 — 네모 테두리 박스 대신 사진에 스며드는 유리판,
 *      같은 색 파츠 이름은 한 번만('골드 · 골드 · 골드' → '골드 프레임·거트·그립').
 *   ② [매거진] 날짜 두 번 표기 제거 · 러닝헤드 포인트 선 · 밝은 사진 글씨 보호.
 *   ③ [영수증] 점선 리더 · 줄이 많아도 종이 밖으로 넘치지 않는 자동 맞춤 · 중복 값 제거.
 *   ④ [필름] 35mm 퍼포레이션 · 날짜 스탬프 · 스탯 줄을 가로지르던 선 위치 수정.
 *   ⑤ [스티커] 셔틀콕 + 세로 포인트 선으로 묶은 스토리 스티커, 크기 확대.
 *   ⑥ [스매시] 박스 칩 → 포스터 타이포, 스윙 잔상, 숫자 고스트.
 *   ⑦ [사용성] 저장 직후 공유 입구는 분석 카드 한 곳 · 상단 터치 영역 확대 ·
 *      내 라켓 모션 이름이 잘리지 않는다 · 공유 시트 요약 두 줄.
 *   ⑧ 버전(sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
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

  var SC = BM.sharecard;
  var RC = BM.racketcustom;

  /* ---------- 가짜 2D 컨텍스트 ---------- */
  function textWidth(text, font) {
    var m = /(\d+)px/.exec(font || '');
    var size = m ? Number(m[1]) : 24;
    var w = 0, src = String(text);
    for (var i = 0; i < src.length; i++) w += src.charCodeAt(i) > 0x2e80 ? size : size * 0.56;
    return w;
  }
  function mock() {
    var log = { texts: [], ys: [], ops: [], strokes: 0, fills: [], gradients: [] };
    function gradient(x0, y0, x1, y1) {
      var g = { x0: x0, y0: y0, x1: x1, y1: y1, stops: [], addColorStop: function (o, c) { g.stops.push(c); } };
      log.gradients.push(g);
      return g;
    }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalAlpha: 1,
      lineCap: '', lineJoin: '', letterSpacing: '0px', globalCompositeOperation: 'source-over',
      clearRect: function () { log.ops.push('clearRect'); }, fillRect: function (x, y, w, h) { log.ops.push('fillRect'); },
      strokeRect: function () {}, rect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arcTo: function () {}, arc: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      fill: function () { log.fills.push(g.fillStyle); log.ops.push('fill'); },
      stroke: function () { log.strokes++; log.ops.push('stroke'); },
      clip: function () {}, save: function () {}, restore: function () {},
      translate: function () {}, scale: function () {}, rotate: function () {},
      createLinearGradient: gradient, createRadialGradient: gradient,
      measureText: function (text) { return { width: textWidth(text, g.font) }; },
      fillText: function (text, x, y) {
        log.texts.push(String(text)); log.ys.push(y == null ? 0 : y); log.ops.push('fillText');
      },
      strokeText: function (text) { log.texts.push(String(text)); },
      drawImage: function () { log.ops.push('drawImage'); }
    };
    var canvas = { width: 0, height: 0, getContext: function () { return g; }, toBlob: function (cb) { cb({ size: 1 }); } };
    return { canvas: canvas, ctx: g, log: log };
  }
  function textsOf(log) { return log.texts.join(' | '); }
  function countOf(hay, needle) { return String(hay).split(needle).length - 1; }

  var F = { pad: 84, safeTop: 0, safeBottom: 0, bottom: 1350, W: 1080, H: 1350, story: false };

  function spec(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', bg: '',
      photo: { width: 1200, height: 900 }, top: '11/24 (화) · 나래울체육관', kicker: '운동 시간',
      phrase: '민턴일기', big: { value: '90', unit: '분', label: '운동 시간' },
      bigLine: '90분 · 2승 1패', stats: [{ label: '경기', value: '2승 1패' }],
      meta: '민호와 함께', metaLine: '민호와 함께', label: '2승 1패 · 11/24 (화)',
      date: '11/24 (화)', comp: null, textPos: 'bottom', photoX: 0, photoY: 0, photoZoom: 1,
      filter: 'auto', showNums: true, win: true, hasStamp: false, stamp: '', badge: '', tagLine: '',
      minutes: 90, doneText: '풋워크', gymName: '나래울체육관', recordText: '2승 1패', condText: '최고',
      noteText: '', partnerName: '민호', rivalName: '', smashItems: [{ k: '운동 시간', v: '90분' }],
      friendCode: '나래#1234', showCode: true, showRacket: true,
      racket: RC.normalizeCustom({ body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', initial: 'SW' }),
      racketLevel: 'prime',
      racketTag: { title: '내 커스텀 라켓', badges: '⚡ 썬더 골드 세트 · 히든 0/10', parts: '골드 프레임·거트·그립 · ✍️ SW', ink: 'SW', accent: '#f2c14e', accent2: '#f2c14e', set: true }
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  /* ============================================================
   * ① 라켓 미니 카드 — 유리판 + 파츠 이름 묶기
   * ============================================================ */

  test('v1.113 카드: 같은 색 파츠는 이름별로 묶어 한 번만 적는다', function () {
    var st = { me: { nick: '승우', level: 'B조', theme: { gear: { custom: RC.normalizeCustom({
      body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', initial: 'SW',
      unlocked: ['frame:gold', 'string:gold', 'grip:gold', 'stencil:star']
    }) } } }, data: {} };
    var tag = SC.racketTagOf(st);
    ok(!!tag, '요약이 있다');
    excludes(tag.parts, '골드 · 골드', '같은 이름이 되풀이되지 않는다 (' + tag.parts + ')');
    includes(tag.parts, '거트·그립', '같은 색 거트·그립은 한 묶음');
    includes(tag.parts, '프레임', '어느 파츠인지');
    includes(tag.parts, '거트', '거트');
    includes(tag.parts, '✍️ SW', '각인은 그대로');
    includes(tag.badges, '골드 세트', '세트 배지 유지');
    includes(tag.badges, '히든', '히든 발견 수 유지');
  });

  test('v1.113 카드: 라켓 미니 카드가 손바닥 크기로 작아지고 사진 자리를 덜 가린다', function () {
    var box = SC.racketTagBox({ pad: 72, safeTop: 220, bottom: 1130, W: 1080, H: 1350, story: false }, spec({ textPos: 'bottom' }));
    ok(box.w <= 480, '폭 480 이하 (' + box.w + ')');
    ok(box.h <= 140, '높이 140 이하 (' + box.h + ')');
    ok(box.y + box.h <= 1130 - 200, '아래 글씨 묶음을 덮지 않는다');
  });

  test('v1.113 카드: 테두리 박스 대신 사진에 스며드는 유리판으로 그린다', function () {
    var m = mock();
    SC.draw(m.canvas, spec({}));
    includes(textsOf(m.log), 'MY RACKET', '제목은 그대로');
    /* 유리판 — 가로로 사라지는 그라데이션(오른쪽 끝이 투명) */
    var plate = m.log.gradients.filter(function (g) {
      return g.stops.length >= 3 && g.stops.some(function (c) { return /rgba\([\d,]+\.?\d*,0\)/.test(String(c)); });
    })[0];
    ok(!!plate, '오른쪽으로 사라지는 판');
  });

  /* ============================================================
   * ② 매거진 — 날짜 중복 제거
   * ============================================================ */

  test('v1.113 매거진: 날짜가 카드에 두 번 찍히지 않는다', function () {
    var m = mock();
    SC.draw(m.canvas, spec({ stats: [], tagLine: '', label: '2승 1패 · 11/24 (화)' }));
    var joined = textsOf(m.log);
    eq(countOf(joined, '11/24 (화)'), 1, '날짜는 한 번만 (' + joined + ')');
    includes(joined, '11/24 (화) · 나래울체육관', '맨 아래 날짜·장소 줄은 그대로');
  });

  test('v1.113 매거진: 문구 위 러닝헤드 포인트 선이 들어간다', function () {
    var src = readRoot('js/sharecard.js');
    includes(src, 'phraseY - 30', '문구 위 짧은 선');
    var m = mock();
    SC.draw(m.canvas, spec({}));
    ok(m.log.strokes >= 2, '선 2개(러닝헤드 + 구분선): ' + m.log.strokes);
  });

  /* ============================================================
   * ③ 영수증 — 자동 맞춤 · 점선 리더
   * ============================================================ */

  test('v1.113 영수증: 줄이 많아도 종이 안에 들어오게 통째로 줄인다', function () {
    var src = readRoot('js/sharecard.js');
    includes(src, 'var k = Math.min(1, avail / need);', '남는 높이에 맞춰 배율');
    includes(src, 'g.scale(k, k)', '모자라면 통째로 축소');
    var m = mock();
    var long = spec({ design: 'receipt', doneText: '풋워크 · 스트록 외 2', noteText: '백핸드 클리어 연습', partnerName: '민호', rivalName: '지호' });
    SC.draw(m.canvas, long);
    var joined = textsOf(m.log);
    includes(joined, 'THANK YOU FOR TODAY', '마지막 인사까지 그린다');
    includes(joined, 'SHUTTLIX RECEIPT', '머리글');
  });

  test('v1.113 영수증: 항목 이름과 값 사이에 점선 리더를 그린다', function () {
    var src = readRoot('js/sharecard.js');
    includes(src, 'function leaderDots', '리더 함수');
    var m = mock();
    SC.draw(m.canvas, spec({ design: 'receipt' }));
    ok(countOf(textsOf(m.log), '2승 1패') === 1, 'TOTAL 아래 중복 값은 지운다: ' + textsOf(m.log));
  });

  /* ============================================================
   * ④ 필름 — 구분선 위치 · 퍼포레이션
   * ============================================================ */

  test('v1.113 필름: 구분선이 스탯 줄을 가로지르지 않는다', function () {
    var box = SC.photoFrameOf ? SC.photoFrameOf({ design: 'film', ratio: 'feed' }) : null;
    var b = box || { x: 64, y: 74, w: 952, h: 1008 };
    ['bottom', 'middle', 'top'].forEach(function (pos) {
      var cap = SC.filmCaption(b, pos);
      ok(cap.l2 - cap.rule >= 40, pos + ' 구분선과 스탯 줄 간격 (' + (cap.l2 - cap.rule) + ')');
      ok(cap.l3 > cap.l2, pos + ' 한 줄 아래로');
    });
  });

  test('v1.113 필름: 35mm 퍼포레이션과 날짜 스탬프', function () {
    var src = readRoot('js/sharecard.js');
    includes(src, 'function filmHoles', '퍼포레이션');
    includes(src, 'filmDateStamp', '날짜 스탬프');
    includes(src, "return mm + ' ' + dd + \" '\" + y;", "11 30 '26 형식");
    var m = mock();
    SC.draw(m.canvas, spec({ design: 'film' }));
    ok(m.log.ops.indexOf('fillRect') >= 0, '구멍을 채워 그린다');
    ok(countOf(textsOf(m.log), "'26") >= 1, '날짜 스탬프 글씨');
  });

  /* ============================================================
   * ⑤ 스티커 · ⑥ 스매시
   * ============================================================ */

  test('v1.113 스티커: 투명 그대로, 셔틀콕 + 세로 포인트 선으로 묶는다', function () {
    var m = mock();
    SC.draw(m.canvas, spec({ design: 'sticker', photo: null, tagLine: '민호랑 콤비 2승 1패' }));
    eq(m.log.ops[0], 'clearRect', '투명하게 시작');
    eq(m.log.fills.filter(function (c) { return String(c).indexOf('rgba') !== 0 && String(c).indexOf('#') === 0; }).length, 0, '불투명 판 없음');
    includes(textsOf(m.log), '90', '큰 숫자');
    includes(textsOf(m.log), '민호랑 콤비 2승 1패', '한 줄');
    ok(m.log.strokes >= 4, '셔틀콕 + 포인트 선');
    eq(countOf(textsOf(m.log), '11/24'), 0, '한 줄이 있으면 날짜를 겹쳐 쓰지 않는다');
  });

  test('v1.113 스매시: 박스 칩 대신 라벨 + 숫자 (bm-v1.186.0 — 기록 띠)', function () {
    var src = readRoot('js/sharecard.js');
    /* bm-v1.186.0 — 카드에서 라켓을 걷어내고 오늘 기록을 '띠'로 그립니다.
     *  박스 대신 모노 라벨 + 큰 숫자라는 원칙은 그대로입니다. */
    includes(src, "g.fillText(it.k, x0, b.labelY);", '라벨은 박스 없이 글씨만');
    includes(src, "g.fillText(it.v, x0, b.valueY);", '숫자는 크게');
    excludes(src, 'function smashChip(', '네모 칩은 남기지 않는다');
    var m = mock();
    SC.draw(m.canvas, spec({ design: 'smash', bg: '' }));
    includes(textsOf(m.log), 'SMASH DAY', '임팩트 제목 유지');
    includes(textsOf(m.log), 'SHUTTLIX', '브랜드');
  });

  /* ============================================================
   * ⑦ 사용성 — 저장 바 겹침 · 터치 영역 · 모션 칸 · 요약 두 줄
   * ============================================================ */

  test('v1.113 사용성: 저장 직후 공유 바가 저장 버튼을 덮지 않는다', function () {
    /* 2026-11-30 — 화면 아래(#saveShare)와 AI 분석 카드 안에 같은 배너가 두 번 뜨던 것을
     * 한 곳(분석 카드 안 .sharebar--now)으로 합쳤습니다. 덮을 바 자체가 없어졌고,
     * '저장하고 AI 분석' 바는 분석을 읽는 동안 스스로 비켜 줍니다(v1.119.0). */
    var src = readRoot('app.js');
    excludes(src, 'function paintSaveShare', '화면 아래 중복 바는 그리지 않는다');
    var css = readRoot('styles.css');
    excludes(css, '.saveshare {', '중복 바 고정 위치 규칙도 없앴다');
    includes(css, '.sharebar--now', '공유 입구는 분석 카드 안 한 곳');
    includes(css, '.view[data-view="log"].savebar-away .submit-wrap.savebar { display: none; }',
      '저장 바가 분석 카드를 가리지 않게 비켜준다');
    includes(css, '.sharebar__x', '공유 스트립 닫기 버튼');
  });

  test('v1.113 사용성: 상단 버튼 터치 영역을 키웠다', function () {
    var css = readRoot('styles.css');
    includes(css, '.hdr .iconbtn { width: 40px; height: 40px;', '하트·아이콘 40px');
    includes(css, '.hdr__chat.iconbtn { width: 42px; height: 42px; }', '채팅 42px');
    includes(css, '.hdr__right .hedracket {', '라켓 버튼');
    includes(css, 'width: 40px; height: 40px; padding: 0;', '라켓 40px');
    /* 공유 바(#saveShare)는 2026-11-30 분석 카드 안 스트립으로 합쳐져 40px 닫기 버튼은 없어졌습니다. */
    includes(css, '.sharebar__x {', '공유 스트립 닫기 버튼');
  });

  test('v1.113 사용성: 내 라켓 모션 이름이 잘리지 않는다(2열 배치)', function () {
    var css = readRoot('styles.css');
    includes(css, '.rkmotions { display: grid; grid-template-columns: 1fr 1fr;', '모션 2열');
  });

  test('v1.113 사용성: 공유 카드 요약이 두 줄까지 보인다', function () {
    var css = readRoot('styles.css');
    includes(css, '-webkit-line-clamp: 2', '두 줄');
  });

  /* ============================================================
   * ⑧ 버전 · 보호
   * ============================================================ */

  test('v1.113 보호: 디자인 4종 · 비율 2종 · 필터 5종 · 토글은 그대로', function () {
    eq(SC.DESIGNS.map(function (d) { return d.id; }).join(','), 'magazine,receipt,film,sticker', '디자인 4종');
    eq(SC.RATIOS.map(function (r) { return r.id; }).join(','), 'feed,story', '비율 2종');
    eq(SC.PHOTO_FILTERS.length, 5, '필터 5종');
    eq(typeof SC.racketOn, 'function', '라켓 토글');
    eq(typeof SC.setRacketOn, 'function', '라켓 토글 저장');
  });

  test('v1.113 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.223.0';", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.223.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.223.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.223.0';", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261224-2', '스타일 캐시 키');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.223.0', 'TWA 이름');
    eq(twa.appVersion, '1.223.0', 'TWA appVersion');
    eq(twa.appVersionCode, 220, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1113.test.js', '테스트 목록');
  });

  test('v1.113 보호: 사진은 폰 안에서만 · 실존 선수 이름 없음', function () {
    var src = readRoot('js/sharecard.js');
    excludes(src, 'fetch(', '사진 업로드 없음');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(src, n, '실존 선수 이름 없음: ' + n);
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
