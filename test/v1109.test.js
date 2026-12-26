/* ============================================================
 * test/v1109.test.js — bm-v1.138.0
 *
 *   👑 셀레스티얼 크라운 외형·임팩트 대폭 업그레이드
 *   ("별로 특별한 거 같지 않은데" → 프레임·왕관·아이들·정타를 한 단계 더)
 *
 *   ① [프레임] 진주빛 오팔(밝은 바탕 + 넓은 간섭 + 도는 발광 색)
 *   ② [왕관] 별 스프라이트 5개 → 3D 금관(밴드·봉우리 7·보석 8) + 후광 + 날개
 *   ③ [아이들] 프리즘 리본 3겹 · 프리즘 후광 2겹 · 성좌 궤도 · 별빛 파티클
 *   ④ [정타] 결정 12 · 5색 파동 · 충격파 링 3 · 별똥별 20 · 날개 2 · 섬광
 *   ⑤ [보호] 프리즘 크라운 스핀 · 바닥 강타 38조각 파편화→재조립 · 세트 16종 그대로
 *   ⑥ 버전(sw·app·push·TWA·README·테스트 목록)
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
  function wearSet(set) {
    var c = RC.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black', effect: 'none', unlocked: [] });
    set.need.forEach(function (n) {
      var ids = RC.needIds(n);
      c[n[0]] = ids[0];
      if (RC.priceOf(n[0], ids[0]) > 0) c.unlocked.push(n[0] + ':' + ids[0]);
    });
    return RC.normalizeCustom(c);
  }

  /* ============================================================
   * ① 프레임 — 진주빛 홀로그램 오팔
   * ============================================================ */

  test('v1.109 프레임: 오팔이 밝은 진주 바탕 + 넓은 간섭 + 천천히 도는 발광 색을 갖는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    /* v1.108 의 짙은 남보라는 '다른 프레임과 차이가 없다'는 원인이었습니다 */
    includes(r3, "var opal = c.clone().lerp(new T.Color('#d9e2ff'), 0.40);", '진주 쪽으로 밝힌 바탕');
    includes(r3, 'mat.iridescenceThicknessRange = [110, 1000];', '간섭 두께 범위 확대');
    includes(r3, 'mat.envMapIntensity = 3.0;', '반사 세기');
    includes(r3, 'parts.opal = look.frame.irid && parts.head && parts.head.material ? parts.head.material : null;', '오팔 재질 참조');
    includes(r3, 'opalTmpC.setHSL(oph % 1, 0.85, 0.52);', '도는 발광 색(Hue 순환)');
    includes(r3, 'parts.opal.sheenColor.setHSL((oph + 0.42) % 1, 0.72, 0.80);', '시어 색도 함께 이동');
    /* 파츠 정의는 그대로(가격·irid 표시) */
    var it = RC.itemOf('frame', 'celestia');
    eq(it.irid, true, 'irid 표시 유지');
    eq(RC.priceOf('frame', 'celestia'), 7, '❤7 그대로');
  });

  /* ============================================================
   * ② 왕관 — 3D 금관 + 후광 + 날개
   * ============================================================ */

  test('v1.109 왕관: 별 5개 스프라이트 대신 3D 금관 메쉬가 헤드 위에 얹힌다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var goldMat = new T.MeshPhysicalMaterial({', '금 재질');
    includes(r3, 'new T.CylinderGeometry(BAND_R, BAND_R * 0.90, 25, 44, 1, true), goldMat', '금테 밴드');
    includes(r3, 'var BAND_R = 68;', '밴드 반지름');
    includes(r3, 'for (var sp5 = 0; sp5 < 7; sp5++) {', '봉우리 7개');
    includes(r3, 'new T.ConeGeometry(7.6, tall, 4), goldMat', '봉우리 원뿔');
    includes(r3, 'var tip = new T.Mesh(new T.OctahedronGeometry(5.3, 0), pearlMat);', '봉우리 끝 프리즘 결정');
    includes(r3, 'for (var jw = 0; jw < 8; jw++) {', '보석 8개');
    includes(r3, 'crownBody.position.set(0, 64, 4);', '헤드 정수리 위에 얹힘');
    includes(r3, 'out.attached = crownG;', '라켓 모델에 부착');
    includes(r3, 'parts.model.add(setScene.attached);', '부착 코드 유지');
    /* 금빛 후광 12갈래 + 빛의 날개 2장 */
    includes(r3, 'for (var gy = 0; gy < 12; gy++) {', '후광 12갈래');
    includes(r3, "map: wingTexture('set_cel_l', true", '왼쪽 빛의 날개');
    includes(r3, "map: wingTexture('set_cel_r', false", '오른쪽 빛의 날개');
    includes(r3, 'out.bits.celWings = cWings;', '날개 애니메이션 연결');
    includes(r3, 'out.bits.celGlory = gloryG;', '후광 애니메이션 연결');
  });

  test('v1.109 왕관: 세트를 입으면 카메라가 위로 물러나 왕관·날개가 잘리지 않는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var fitPad = 1;', '여유 배율');
    includes(r3, 'var fitShiftY = 0;', '위로 올리는 시선');
    includes(r3, 'var distH = (spec.span * 0.515 * fitPad) / tan;', 'fit 에 배율 적용');
    includes(r3, 'camera.position.set(0, fitShiftY, Math.max(distH, distW) * 1.02);', '카메라 위치');
    includes(r3, 'camera.lookAt(0, fitShiftY, 0);', '시선 중심');
    includes(r3, "fitPad = (look.set && look.set.id === 'celestialCrown') ? 1.22 : 1;", '셀레스티얼만 22% 여유');
    includes(r3, "fitShiftY = (look.set && look.set.id === 'celestialCrown') ? 50 : 0;", '셀레스티얼만 위로 50');
  });

  /* ============================================================
   * ③ 아이들 — 프리즘 리본 · 후광 · 성좌 궤도 · 파티클
   * ============================================================ */

  test('v1.109 아이들: 프리즘 리본 3겹 · 4색 후광 2겹 · 성좌 궤도 · 별빛 파티클이 함께 산다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'function prismRibbonTexture(key, shift) {', '프리즘 리본 텍스처');
    includes(r3, 'function prismHaloTexture(key) {', '프리즘 후광 텍스처');
    includes(r3, 'var PAL = [[95, 216, 255], [180, 140, 255], [255, 158, 196], [255, 209, 102]];', '4색 팔레트(시안·라벤더·핑크·골드)');
    includes(r3, 'trailRibbon(T, rpts, 24.0 - i * 3.2, 4.0)', '넓어진 리본 3겹');
    includes(r3, "var RIB_TONE = ['#ffffff', '#fff6e2', '#ffeaf4'];", '리본 색');
    includes(r3, 'var cHaloGlow = [];', '빛 띠 후광');
    includes(r3, 'var cPrism = [];', '프리즘 후광 2겹');
    includes(r3, 'for (i = 0; i < 12; i++) {', '고리 위 별 12개');
    includes(r3, 'var SPARK = [\'175,228,255\', \'255,214,160\', \'255,186,224\'];', '3색 별빛 파티클');
    includes(r3, 'for (i = 0; i < 10; i++) {', '큰 별 10개');
    includes(r3, 'var orbRing = new T.Mesh(new T.TorusGeometry(300 - ob * 44, 1.1, 6, 120)', '성좌 궤도 2겹');
    /* v1.108 의 '조용한 바닥' 규칙은 그대로 */
    includes(r3, "var calm = (info && info.fx === 'celestial') ? 0.62 : 1;", '바닥 오라 규칙 유지');
  });

  /* ============================================================
   * ④ 정타 임팩트
   * ============================================================ */

  test('v1.109 정타: 결정 12 · 5색 파동 · 충격파 링 3 · 별똥별 20 · 날개 2 · 섬광이 한꺼번에 터진다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'for (qi = 0; qi < 12; qi++) {', '프리즘 결정 12');
    includes(r3, "var CWAVE_COL = ['#5fb8ff', '#a98bff', '#ffffff', '#ffb04a', '#ff7fb8'];", '5색 빛 파동');
    includes(r3, 'var CRING_COL = [\'#ffc46b\', \'#6fd8ff\', \'#ff8fc4\'];', '금빛·시안·핑크 링');
    includes(r3, 'new T.TorusGeometry(1, 0.014, 6, 96)', '얇은 3D 충격파 링');
    includes(r3, 'for (qi = 0; qi < 20; qi++) {', '별똥별 20개');
    includes(r3, 'function meteorTexture(key, col) {', '유성 텍스처');
    includes(r3, "map: wingTexture('kit9_l', true", '정타 왼쪽 날개');
    includes(r3, "map: wingTexture('kit9_r', false", '정타 오른쪽 날개');
    includes(r3, 'glowTexture(\'kit9_flash\', \'236,244,255\')', '큰 섬광');
    includes(r3, 'MT.material.rotation = Math.atan2(MD.dir.y, MD.dir.x);', '유성이 날아가는 방향을 봄');
    includes(r3, 'var msz = 150 + MD.sp * 110;', '길게 늘인 꼬리');
    eq(BM.racket3d.impactKindOf('celestial'), 'celestial', '정타 종류 유지');
  });

  /* ============================================================
   * ⑤ 기존 기능 보호
   * ============================================================ */

  test('v1.109 보호: 세트 16종 · 파츠 88종 · 프리즘 크라운 스핀 · 바닥 강타 38조각은 그대로', function () {
    eq(RC.SETS.length, 16, '세트 16종');
    eq(RC.HIDDEN_SETS.length, 10, '히든 10종');
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 105, '파츠 92종(에메랄드 윙 참까지)');
    var c = wearSet(RC.setById('celestialCrown'));
    var act = RC.activeSet(c);
    ok(act && act.set.id === 'celestialCrown', '세트 발동 유지');
    eq(RC.MOTION_MS.prismspin, 2100, '프리즘 크라운 스핀 2.1초');
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var SHAT_FLY = 380, SHAT_BACK = 300, SHAT_TOTAL = 680;', '바닥 강타 파편 시간');
    includes(r3, 'function shatterRestore() {', '복구 함수');
    includes(r3, "if (smashKind === 'slam' && after >= 0) updateShatter(after);", '바닥 강타에서만 파편');
    includes(r3, 'if (shatG) shatG.visible = false;', '파편 그룹 숨김');
    includes(r3, 'shatterState: function ()', '점검용 상태 API');
  });

  test('v1.109 보호: 히든 스포일러 규칙(0~1개 비노출 · 2개 근접 공개)이 그대로다', function () {
    var c = RC.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black', effect: 'none', unlocked: [] });
    var html = RC.setBonusHtml(stateOf(c, false));
    var s = RC.setById('celestialCrown');
    includes(html, '??? 히든 조합', '제목은 ???');
    excludes(html, s.hint, '정답 조합 없음');
    var c2 = RC.normalizeCustom({ body: 'power77', frame: 'celestia', string: 'starlight', grip: 'black', effect: 'none',
      unlocked: ['frame:celestia', 'string:starlight'] });
    var html2 = RC.setBonusHtml(stateOf(c2, false));
    includes(html2, s.hint, '2개부터는 조건 공개');
  });

  /* ============================================================
   * ⑥ 버전
   * ============================================================ */

  test('v1.109 버전: sw · app · push · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시 키(CSS 변경 없음)');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('README.md'), '셀레스티얼 크라운 외형·임팩트 대폭 업그레이드', 'README 제목');
    includes(readRoot('test/run.js'), 'test/v1109.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.168.0', 'sw 캐시 설명');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
