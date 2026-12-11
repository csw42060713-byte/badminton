/* ============================================================
 * test/v1161.test.js — bm-v1.162.0 (2026-12-09 저녁)
 *
 *   승우 님 제보: "배경화면 저장 안되는데?"
 *
 *   1) 원인 보호 — 공유창·<a download>+blob: 로 '바로' 넘기던 길을 쓰지 않는다
 *   2) 미리보기  — 실제 <img src="data:image/png;base64,…"> · 꾹 눌러 '이미지 저장' 안내
 *                  · 📥 파일로 저장 · 📤 다른 앱으로 공유 · 🏸 돌아가기 · 1080×1920
 *   3) 글귀 꺼짐 — 그림에만 唯我獨尊 · 저장값(state)은 한 글자도 바뀌지 않는다
 *   4) 3중 저장  — 📥 blob: → data: 폴백(어떤 경우에도 Promise 가 끝난다) · 📤 공유창 없으면 안내
 *   5) 잠금      — 처리 중 aria-busy · 끝나면 풀림
 *   6) 화면      — 이 그림에서만 선택·콜아웃 허용 · 두 단추 한 줄(320px 포함)
 *   7) 버전·보호 — sw / app / push / 3D rev / 스타일 캐시 / TWA · 실존 선수 이름 없음
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var RC = BM.racketcustom;
  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { racket: '파워 77', custom: RC.normalizeCustom(custom) };
    me.gear = JSON.parse(JSON.stringify(me.theme.gear));
    me.gears = [JSON.parse(JSON.stringify(me.theme.gear))];
    return { me: me, data: { records: [{ id: 'r1' }] }, ui: { tab: 'my' } };
  }

  var PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';

  /* =========================================================
   * 1. 미리보기 시트 — 그림·안내·두 단추
   * ========================================================= */

  test('v1.161 미리보기: 실제 <img data:image/png> 로 1080×1920 그림을 보여 준다', function () {
    var html = RC.posterSheetBody({ url: PNG, name: 'x.png', soloAdded: false });
    includes(html, 'data-rk-prev', '미리보기 칸');
    includes(html, 'class="rkprev__img" data-rk-prev-img src="' + PNG + '"', '진짜 img + data: 주소');
    includes(html, 'width="1080" height="1920"', '그림 크기');
    includes(html, '폰 배경화면 미리보기 · 내 라켓 · 1080×1920', '그림 설명(alt)');
    excludes(html, 'undefined', 'undefined 없음');
    /* 그림이 없으면 빈 자리 대신 안내 — 조용한 실패 금지 */
    var none = RC.posterSheetBody({ url: '', soloAdded: false });
    includes(none, '그림을 만들지 못했어요', '그림이 없을 때 안내');
  });

  test('v1.161 미리보기: 꾹 눌러 저장 안내 + 📥 파일로 저장 · 📤 다른 앱으로 공유 · 🏸 돌아가기', function () {
    var html = RC.posterSheetBody({ url: PNG, name: 'x.png', soloAdded: false });
    includes(html, '저장이 안 되면', '눈에 띄는 안내');
    includes(html, "위 그림을 <b>꾹 눌러 '이미지 저장'</b>을 골라 주세요", '꾹 눌러 이미지 저장');
    includes(html, 'data-rk-prev-file', '파일로 저장 단추');
    includes(html, '📥 파일로 저장', '파일로 저장 이름');
    includes(html, 'data-rk-prev-share', '공유 단추');
    includes(html, '📤 다른 앱으로 공유', '공유 이름');
    includes(html, 'data-rk-prev-back', '돌아가기');
    includes(html, '🏸 라켓 꾸미기로 돌아가기', '돌아가기 이름');
    includes(html, '1080×1920 PNG', '크기 안내');
    /* 단추는 눌러야 하는 UI — <button type=button> */
    eq((html.match(/<button type="button"/g) || []).length, 3, '단추 3개(저장·공유·돌아가기)');
  });

  /* bm-v1.168.0 — 각오 배경 제거: 그림에는 라켓만 담기므로 '글귀' 안내가 없습니다. */
  test('v1.167 미리보기: 무엇을 담았는지 내 라켓 한 자루라고 한 줄 알려 준다', function () {
    var html = RC.posterSheetBody({ url: PNG });
    includes(html, '내 커스텀 3D 라켓만 담았어요', '담긴 것 안내');
    includes(html, '1080×1920 PNG', '크기 안내');
    excludes(html, '唯我獨尊', '한자 없음');
    excludes(html, '글귀', '글귀 안내 없음');
    excludes(html, '매일 할 운동', '운동 안내 없음');
  });

  /* =========================================================
   * 2. 글귀 꺼짐 — 그림만 바꾸고 저장값은 그대로
   * ========================================================= */

  test('v1.167 사본: 그림용 사본은 저장값을 건드리지 않고 글자 칸도 없다', function () {
    var st = stateWith({ frame: 'matte' });
    var before = JSON.stringify(st);
    var next = RC.posterStateWith(st);
    eq(JSON.stringify(st), before, '원래 상태는 바뀌지 않는다');
    eq(next.me.theme.gear.custom.frame, 'matte', '그림용 사본은 같은 라켓');
    eq(next.me.gear.custom.frame, 'matte', '화면용 사본도 같은 값');
    var m = RC.posterModel(next);
    eq(m.solo, undefined, '글귀 없음');
    eq(m.daily, undefined, '운동 없음');
  });

  /* =========================================================
   * 3. 저장 흐름 — 미리보기로, 공유창·다운로드로 바로 넘기지 않는다
   * ========================================================= */

  test('v1.161 저장: savePoster 는 미리보기 시트를 연다(예전처럼 공유창/다운로드로 바로 넘기지 않음)', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function savePoster(host, ctx, btn)', '저장 함수');
    /* bm-v1.171.0 — 그림 만들기를 setTimeout 한 번 건너뛰며 들여쓰기가 깊어져 제목 줄만 확인합니다 */
    includes(src, 'BM.ui.openSheet({', '미리보기 시트');
    includes(src, "title: '📱 폰 배경화면 저장'", '미리보기 시트 제목');
    includes(src, 'makePosterCanvas(state)', '지금 라켓 그대로 그림');
    includes(src, "cv.toDataURL('image/png')", 'data: 그림 주소');
    includes(src, 'posterSheetBody(posterPrev)', '시트 본문');
    /* 예전 실패 원인 두 길을, 저장 단추에서 곧바로 부르지 않는다 */
    includes(src, 'if (ev.target.closest(\'[data-rk-prev-file]\'))', '파일로 저장 단추 연결');
    includes(src, 'if (ev.target.closest(\'[data-rk-prev-share]\'))', '공유 단추 연결');
    includes(src, 'if (ev.target.closest(\'[data-rk-prev-back]\'))', '돌아가기 연결');
    includes(src, 'BM.ui.closeSheet();\n            openSheet(ctx);', '돌아가면 라켓 꾸미기로');
    includes(src, "BM.ui.onSheetClose(function () { posterPrev = null; })", '닫으면 큰 그림 문자열을 놓아 준다');
    /* 저장값은 건드리지 않는다 — saveCustom 호출 없음 */
    var save = src.slice(src.indexOf('function savePoster(host, ctx, btn)'), src.indexOf('function savePoster(host, ctx, btn)') + 2600);
    excludes(save, 'saveCustom', '배경 저장이 꾸미기 저장값을 건드리지 않는다');
    excludes(save, 'ctx.actions.setGear', '프로필 저장도 건드리지 않는다');
  });

  test('v1.161 저장: 그림을 그리는 동안 단추를 잠그고(aria-busy) 끝나면 푼다', function () {
    var src = readRoot('js/racketcustom.js');
    /* bm-v1.171.0 (Day 22) — 잠금·진행 문구·되돌리기를 pressBusy 한 곳으로 모읍니다 */
    includes(src, 'function pressBusy(btn, label)', '처리 중 잠금 도우미');
    includes(src, "btn.setAttribute('aria-busy', 'true');", '처리 중 잠금');
    includes(src, 'btn.disabled = true;', '잠금');
    includes(src, 'btn.disabled = false;', '풀기');
    includes(src, "var done = pressBusy(btn, '저장 중…');", '파일로 저장도 잠금');
    includes(src, "var done = pressBusy(btn, '준비 중…');", '공유·그림 만들기도 잠금');
    includes(src, "if (typeof setTimeout === 'function') setTimeout(build, 16); else build();", '진행 문구를 먼저 그린 뒤 그림 만들기');
    includes(src, 'if (ev.target.closest(\'[data-rk-prev-file]\'))', '파일로 저장 단추');
  });

  /* =========================================================
   * 4. 📥 파일로 저장 — blob: → data: · 반드시 끝난다
   * ========================================================= */

  test('v1.161 파일로 저장: blob: 먼저, 못 만들면 data: 폴백 — 어떤 경우에도 Promise 가 끝난다', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function posterAnchor(href, name)', '앵커 내려받기');
    includes(src, "a.download = name", 'download 속성');
    includes(src, "URL.createObjectURL(blob)", 'blob: 주소');
    includes(src, "end(posterAnchor(dataUrl, name) ? 'data' : '')", 'data: 폴백');
    includes(src, "}, 2500)", 'toBlob 이 안 끝나도 2.5초에 풀린다');
    includes(src, 'if (done) return;     /* 이미 data: 로 내려받았으면 두 번 받지 않습니다 */', '두 번 받지 않음');
    includes(src, 'data-rk-prev-file', '단추');
    /* 그림이 없거나 blob 이 비어도 reject 없이 끝난다 */
    return Promise.all([
      RC.posterDownload(null, PNG, 'x.png'),
      RC.posterDownload({ toBlob: function (cb) { cb(null); } }, PNG, 'x.png'),
      RC.posterDownload({ toBlob: function () { throw new Error('boom'); } }, PNG, 'x.png')
    ]).then(function (list) {
      list.forEach(function (r) { eq(typeof r, 'string', '이유 문자열로 끝난다: ' + r); });
      /* Node 에는 document 가 없어 실제 클릭은 못 한다 → '' (조용히 성공으로 속이지 않는다) */
      eq(list[0], '', '화면이 없으면 내려받았다고 하지 않는다');
    });
  });

  test('v1.161 파일로 저장: 실패하면 안내 + 다시 누를 길, 시작하면 어디서 보는지 알려 준다', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, "BM.ui.toast('내려받기를 시작했어요 · 저장 폴더에 안 보이면 위 그림을 꾹 눌러 주세요')", '시작 안내');
    includes(src, "BM.ui.toast('배경화면을 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error')", '실패 안내');
    includes(src, "BM.ui.toast('그림을 아직 못 만들어요 · 잠시 뒤 이 화면을 다시 열어 주세요', 'error')", '그림이 없을 때');
  });

  /* =========================================================
   * 5. 📤 다른 앱으로 공유
   * ========================================================= */

  test('v1.161 공유: 공유창이 없는 브라우저는 조용히 끝내지 않고 파일로 저장을 알려 준다', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function posterShareNow(btn)', '공유 함수');
    includes(src, "hasShare = (typeof navigator !== 'undefined') && !!navigator.share;", '공유 지원 확인');
    includes(src, "BM.ui.toast('이 브라우저에는 공유창이 없어요 · 📥 파일로 저장을 눌러 주세요', 'error')", '미지원 안내');
    includes(src, 'BM.sharecard.saveOrShare(cv, { name: name', '공유창은 기존 공유 경로로');
    includes(src, '공유할 앱을 골라 주세요 · 갤러리 저장이 없으면 위 그림을 꾹 눌러 주세요', '공유 뒤 안내');
    /* 공유 경로를 못 쓰는 화면에서도 길을 남긴다 */
    includes(src, "BM.ui.toast('지금은 공유할 수 없어요 · 📥 파일로 저장을 눌러 주세요', 'error')", '공유 불가 안내');
  });

  /* =========================================================
   * 6. 화면 — 이 그림에서만 선택·콜아웃 허용
   * ========================================================= */

  test('v1.161 화면: .rkprev__img 에서만 user-select·touch-callout 을 풀고, 두 단추는 한 줄', function () {
    var css = readRoot('styles.css');
    var i = css.indexOf('.rkprev__img {');
    ok(i > 0, '.rkprev__img 규칙');
    var block = css.slice(i, i + 520);
    includes(block, '-webkit-user-select: auto; user-select: auto;', '선택 허용');
    includes(block, '-webkit-touch-callout: default;', '길게 누르기 허용(iOS)');
    includes(css, 'background: #060a09;', '밝은 테마에서도 늘 어두운 액자');
    includes(css, 'background: linear-gradient(180deg, rgba(40, 33, 16, 0.97), rgba(20, 17, 9, 0.97));', '안내 띠는 두 테마 모두 어둡게(금색 글자)');
    includes(block, 'pointer-events: auto;', '누를 수 있음');
    excludes(block, 'pointer-events: none', '누르기 막지 않음');
    includes(css, '.rkprev__btns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }', '두 단추 한 줄');
    includes(css, '.rkprev__b {\n  display: flex; align-items: center; justify-content: center;', '단추 내용 가운데');
    includes(css, '.rkprev__b[aria-busy="true"], .rkprev__b[disabled] { opacity: 0.62; }', '처리 중 표시');
    includes(css, '@media (max-width: 350px) {\n  .rkprev__img { max-height: 48vh; }', '320px 대응');
    includes(css, '.rkprev__tip b { color: #fff8e2; font-weight: 900; }', '안내 강조');
    /* 앱 전체 선택 금지 규칙은 그대로 둔다 */
    includes(css, 'body { overscroll-behavior-y: contain; -webkit-user-select: none; user-select: none; }', '전체 규칙 유지');
  });

  test('v1.161 그림: 라켓 스냅 가장자리를 부드럽게 — 배경 위 사각 경계(바닥 빛 띠 끝)가 남지 않는다', function () {
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function featheredShot(shot)', '가장자리 부드럽게');
    includes(src, "g.globalCompositeOperation = 'destination-out';", '가장자리만 지움');
    includes(src, 'var band = Math.max(8, Math.round(Math.min(w, h) * 0.10));', '가장자리 10%만');
    includes(src, 'shot = featheredShot(shot);', '배경 위에 그릴 때 적용');
    includes(src, 'posterModel(state)', '배치·값 함수는 그대로');
  });

  test('v1.161 화면: 1080×1920 그림이 시트 안에 들어오게 최대 높이를 잡는다(390·320)', function () {
    var css = readRoot('styles.css');
    includes(css, 'max-width: 100%; max-height: 50vh;', '390 화면');
    includes(css, 'max-height: 48vh;', '320 화면');
    includes(css, 'display: block; width: auto; height: auto;', '찌그러지지 않게');
  });

  /* =========================================================
   * 7. 버전 · 보호
   * ========================================================= */

  test('v1.161 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.171.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.171.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.171.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.171.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261211-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.171.0', 'TWA 이름');
    eq(twa.appVersion, '1.171.0', 'TWA appVersion');
    eq(twa.appVersionCode, 167, 'TWA 코드(직전 154 + 1)');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('README.md'), '배경화면 저장이 안 되던 문제', 'README 제목');
    includes(readRoot('test/run.js'), 'test/v1161.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261209-6', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.161 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/racketcustom.js', 'styles.css', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
