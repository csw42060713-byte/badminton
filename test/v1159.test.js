/* ============================================================
 * test/v1159.test.js — bm-v1.162.0 (2026-12-09 오후)
 *
 *   승우 님 요청: 세로 唯我獨尊(사자성어) 배경 + 바로 옆 '매일 할 운동' +
 *   폰 배경화면 저장 + 바탕화면 APK 연동.
 *
 *   1) 프리셋    — 5종(유아독존·백전백승·일격필살·자강불식·초지일관) · 뜻 · 기본값
 *   2) 입력      — 매일 할 운동 정리(꺾쇠 제거 · 3줄 · 한 줄 18자 · 전체 40자)
 *   3) 저장      — theme.gear.custom 의 solo·daily 두 칸(새 시트 칸·DB 컬럼 없음)
 *                  · 예전 저장값은 꺼짐/빈 글자로 안전하게 · 새로고침 뒤에도 남는다
 *   4) 화면      — 3D 쇼룸 세로 4글자 + 옆자리 운동 · 6칩 카드 · 입력/저장/폰 배경 단추
 *   5) 9:16 PNG  — 배치(한자·구분선·운동·낙관·라켓)가 겹치지 않고 잠금 화면 자리를 비운다
 *   6) 바탕화면  — wallpaper.js 가 bg·daily 를 넘기고, Java 가 같은 키를 읽어 세로 글귀를 그린다
 *   7) 버전 · 보호 — sw / app / push / 3D rev / 스타일 캐시 / TWA · 실존 선수 이름 없음
 *
 *   실행: node test/run.js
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

  var RC = BM.racketcustom;
  var W = BM.wallpaper;
  var ME_KEY = BM.seed.ME;

  var ME = {
    key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { racket: '파워 77', custom: RC.normalizeCustom(custom) };
    me.gear = JSON.parse(JSON.stringify(me.theme.gear));
    me.gears = [JSON.parse(JSON.stringify(me.theme.gear))];
    return { me: me, data: { records: [], gear: null }, ui: {} };
  }

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_queue_dead_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_draft_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    var rows = BM.fixtures.demo();
    U.writeJSON('bm_rows_v1', rows);
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 프리셋 — 다섯 글귀
   * ========================================================= */

  test('v1.159 글귀: 다섯 사자성어(唯我獨尊 기본) + 꺼짐', function () {
    eq(RC.SOLO.length, 5, '다섯 글귀');
    eq(RC.SOLO.map(function (s) { return s.id; }).join(','), 'yado,baekjeon,ilgyeok,jagang,choji', '순서');
    eq(RC.SOLO.map(function (s) { return s.han; }).join(','), '唯我獨尊,百戰百勝,一擊必殺,自强不息,初志一貫', '한자');
    eq(RC.SOLO.map(function (s) { return s.ko; }).join(','), '유아독존,백전백승,일격필살,자강불식,초지일관', '한글');
    eq(RC.SOLO_DEFAULT, 'yado', '기본 = 唯我獨尊');
    eq(RC.SOLO_OFF, 'none', '꺼짐 값');
    eq(RC.SOLO_IDS.join(','), 'none,yado,baekjeon,ilgyeok,jagang,choji', '칩 6개(꺼짐 포함)');
    RC.SOLO.forEach(function (s) {
      eq(s.chars.length, 4, s.han + ' 네 글자');
      eq(s.chars.join(''), s.han, s.han + ' 글자 배열 = 한자열');
      eq(s.han.length, 4, s.han + ' 길이');
      ok(!!s.mean && s.mean.length > 4, s.han + ' 뜻 한 줄');
    });
    includes(RC.SOLO[0].mean, '존귀', '유아독존 뜻');
    includes(RC.SOLO[1].mean, '이긴', '백전백승 뜻');
    includes(RC.SOLO[2].mean, '스매시', '일격필살 뜻');
    includes(RC.SOLO[3].mean, '단련', '자강불식 뜻');
    includes(RC.SOLO[4].mean, '마음', '초지일관 뜻');
  });

  test('v1.159 글귀: 모르는 값·예전 값도 안전하게(모르면 꺼짐, on/solo 는 유아독존)', function () {
    eq(RC.normalizeSolo('yado'), 'yado');
    eq(RC.normalizeSolo('BAEKJEON'), 'baekjeon', '대소문자');
    eq(RC.normalizeSolo('  choji '), 'choji', '공백');
    eq(RC.normalizeSolo('없는글귀'), 'none', '모르는 값 → 꺼짐');
    eq(RC.normalizeSolo(''), 'none');
    eq(RC.normalizeSolo(null), 'none');
    eq(RC.normalizeSolo('on'), 'yado', '예전 불리언 이름');
    eq(RC.normalizeSolo('solo'), 'yado');
    eq(RC.soloOf({ solo: 'ilgyeok' }).han, '一擊必殺');
    eq(RC.soloOf({ solo: 'none' }), null, '꺼짐이면 없음');
  });

  /* =========================================================
   * 2. 매일 할 운동 입력 정리
   * ========================================================= */

  test('v1.159 입력: 매일 할 운동 — 3줄 · 한 줄 18자 · 전체 40자 · 꺾쇠 제거', function () {
    eq(RC.DAILY_MAX, 40, '전체 40자');
    eq(RC.DAILY_LINE_MAX, 18, '한 줄 18자');
    eq(RC.DAILY_LINES, 3, '세로 3줄');
    eq(RC.normalizeDaily('  스매시 100개 · 스텝 20분  '), '스매시 100개 · 스텝 20분', '앞뒤 공백');
    eq(RC.normalizeDaily('스매시 100개\r\n스텝 20분'), '스매시 100개\n스텝 20분', 'CRLF → 두 줄');
    eq(RC.normalizeDaily('가\n\n\n나'), '가\n나', '빈 줄은 버린다');
    eq(RC.normalizeDaily('1\n2\n3\n4\n5'), '1\n2\n3', '최대 3줄');
    eq(RC.normalizeDaily('가'.repeat(30)).length, 18, '한 줄 18자에서 자른다');
    eq(RC.normalizeDaily('가'.repeat(25) + '\n' + '나'.repeat(25)).length, 37, '두 줄 합 37자(18+1+18)');
    eq(RC.normalizeDaily('가'.repeat(18) + '\n' + '나'.repeat(18) + '\n' + '다'.repeat(18)).length, 40, '전체 40자 상한');
    eq(RC.normalizeDaily('<b>스매시</b>'), 'b스매시/b', '꺾쇠는 지운다');
    eq(RC.normalizeDaily('a\u0000b\u001fc'), 'abc', '제어문자 제거');
    eq(RC.normalizeDaily(null), '', '빈 값');
    eq(RC.dailyLines('스매시 100개\n스텝 20분').join('|'), '스매시 100개|스텝 20분', '줄 배열');
    eq(RC.dailyLines('').length, 0, '빈 글자는 0줄');
  });

  /* =========================================================
   * 3. 저장 — theme.gear.custom 의 두 칸
   * ========================================================= */

  test('v1.159 저장: normalizeCustom 이 solo·daily 를 지키고, 예전 저장값은 꺼짐', function () {
    var c = RC.normalizeCustom({ solo: 'baekjeon', daily: '스텝 20분\n스매시 100개' });
    eq(c.solo, 'baekjeon', '글귀');
    eq(c.daily, '스텝 20분\n스매시 100개', '운동');
    var old = RC.normalizeCustom({ frame: 'onyx', string: 'lime' });
    eq(old.solo, 'none', '예전 저장값 → 꺼짐');
    eq(old.daily, '', '예전 저장값 → 빈 글자');
    eq(RC.normalizeCustom('깨진 문자열').solo, 'none', '깨진 저장값도 안전');
    eq(RC.hasCustom(RC.normalizeCustom({ daily: '스텝 20분' })), true, '운동만 적어도 저장');
    eq(RC.hasCustom(RC.normalizeCustom({ solo: 'yado' })), true, '글귀만 골라도 저장');
    eq(RC.hasCustom(RC.normalizeCustom({ solo: 'none' })), false, '둘 다 없으면 빈 라켓');
    /* 저장은 한 칸 그대로 — 새 시트 칸·DB 컬럼 없음 */
    eq(RC.normalizeCustom({ solo: 'yado', daily: 'x' }).unlocked.length, 0, '열림 목록은 그대로');
    includes(readRoot('js/racketcustom.js'), 'theme.gear.custom', '저장 위치는 theme.gear.custom');
  });

  test('v1.159 저장: setGear 로 넣으면 theme.gear.custom 에 그대로 남는다', function () {
    return freshStore().then(function (store) {
      var c = RC.normalizeCustom({ solo: 'choji', daily: '스텝 20분 · 스매시 100개' });
      var res = store.actions.setGear({ custom: c });
      ok(res && res.ok, '저장 성공');
      eq(RC.customOf(store.state.me).solo, 'choji', '지금 상태');
      eq(RC.customOf(store.state.me).daily, '스텝 20분 · 스매시 100개', '운동도 그대로');
      var saved = (store.state.me.theme && store.state.me.theme.gear && store.state.me.theme.gear.custom) || {};
      eq(saved.solo, 'choji', '저장 자리(theme.gear.custom)에 글귀');
      eq(saved.daily, '스텝 20분 · 스매시 100개', '저장 자리에 운동');
      /* 새로고침 뒤 유지되는지는 실제 브라우저 점검(test/v1159-local.py)에서 확인합니다 */
    });
  });

  /* =========================================================
   * 4. 화면 — 3D 쇼룸 + 카드
   * ========================================================= */

  test('v1.159 화면: 3D 쇼룸에 세로 4글자 + 그 옆 세로줄 운동(구분선 사이)', function () {
    var html = RC.posterHtml({ solo: 'yado', daily: '새벽 스텝 20분\n스매시 100개' });
    includes(html, 'class="rkposter"', '포스터');
    includes(html, '<i>唯</i><i>我</i><i>獨</i><i>尊</i>', '네 글자 세로');
    includes(html, 'rkposter__rule', '얇은 세로 구분선');
    includes(html, 'rkposter__daily', '운동 세로줄');
    includes(html, '<span class="rkposter__line">새벽 스텝 20분</span>', '첫 줄');
    includes(html, '<span class="rkposter__line">스매시 100개</span>', '둘째 줄');
    includes(html, 'SHUTTLIX', '붉은 낙관 글자');
    eq(RC.posterHtml({ solo: 'none', daily: '스매시' }), '', '꺼짐이면 아무것도 안 그린다');
    /* 글자는 이스케이프 — 사용자가 적은 글자가 태그가 되지 않는다 */
    var xss = RC.posterHtml({ solo: 'yado', daily: '<b>스매시</b>' });
    excludes(xss, '<b>스매시</b>', '태그로 들어가지 않음');
    includes(xss, '<span class="rkposter__line">b스매시/b</span>', '꺾쇠만 지우고 글자는 남는다');
    /* 3D 판에 포스터가 실제로 붙습니다(캔버스와 같은 칸) */
    var js = readRoot('js/racketcustom.js');
    includes(js, '<div class="rk3d__view">', '3D 칸 감싸기');
    includes(js, 'posterHtml(c)', '3D 위 포스터');
    includes(js, 'syncPoster(host, ctx.store.state)', '저장 뒤 부분 갱신');
  });

  test('v1.159 화면: 각오 배경 카드 — 6칩 · 뜻 한 줄 · 입력 · 저장 · 폰 배경 단추', function () {
    var st = stateWith({ solo: 'jagang', daily: '스텝 20분' });
    var html = RC.mottoHtml(st);
    includes(html, 'data-rk-motto', '카드');
    eq((html.match(/data-rk-solo="/g) || []).length, 6, '칩 6개');
    includes(html, 'data-rk-solo="none"', '꺼짐 칩');
    includes(html, 'data-rk-solo="jagang" aria-pressed="true"', '지금 글귀가 눌린 상태');
    includes(html, '自强不息 — 자강불식 · 쉬지 않고 스스로 단련한다', '뜻 한 줄');
    includes(html, 'data-rk-daily-input', '입력칸');
    includes(html, 'maxlength="40"', '길이 제한');
    includes(html, 'data-rk-daily-save', '저장 단추');
    includes(html, 'data-rk-poster-save', '폰 배경 단추');
    includes(html, '1080×1920', '저장 크기 안내');
    includes(html, '스텝 20분</textarea>', '적어 둔 운동');
    eq((html.match(/data-rk-daily-input/g) || []).length, 1, '입력칸은 하나');
    /* 카드는 3D 바로 아래 */
    var body = RC.sheetBody(st);
    var iPoster = body.indexOf('data-rk-3d');
    var iMotto = body.indexOf('data-rk-motto');
    var iBrag = body.indexOf('class="rkbrag"');
    ok(iPoster >= 0 && iMotto > iPoster && iBrag > iMotto, '3D → 각오 배경 → 자랑 카드 순서');
  });

  /* =========================================================
   * 5. 9:16 폰 배경 PNG — 배치
   * ========================================================= */

  test('v1.159 배경: 1080×1920 배치 — 한자·구분선·운동·낙관·라켓이 서로 겹치지 않는다', function () {
    var L = RC.posterLayout(1080, 1920);
    eq(L.w, 1080, '너비'); eq(L.h, 1920, '높이');
    eq(L.S, 1, '배율 1');
    ok(L.han.x < L.rule.x, '한자 → 구분선 순서');
    ok(L.rule.x < L.daily.x, '구분선 → 운동 순서');
    var hanBottom = L.han.top + L.han.size * 4 + L.han.gap * 3;
    ok(hanBottom < L.seal.y, '네 글자 아래에 낙관');
    eq(L.racket.x + L.racket.w, 1080, '라켓 칸이 오른쪽 끝까지');
    /* 운동 최대 3줄이 라켓 칸을 넘지 않는다 */
    var dailyRight = L.daily.x + L.daily.lead * (RC.DAILY_LINES - 1) + L.daily.size * 0.6;
    ok(dailyRight < L.racket.x + 40, '운동 3줄도 라켓과 겹치지 않는다: ' + dailyRight);
    /* 잠금 화면 위(시계)와 아래(홈 바)는 비운다 */
    ok(L.clockSafe >= 320, '위 시계 자리');
    ok(L.han.top > L.clockSafe, '글자는 시계 자리 아래에서 시작');
    ok(L.footY <= 1900 && L.footY > 1800, '맨 아래 안내 줄');
    /* 9:16 이 아닌 크기로 불러도 비율대로 */
    var half = RC.posterLayout(540, 960);
    eq(half.S, 0.5, '배율'); eq(half.han.x, Math.round(196 * 0.5), '좌표도 절반');
    eq(RC.POSTER_W, 1080); eq(RC.POSTER_H, 1920);
  });

  test('v1.159 배경: posterModel — 꺼짐이면 한자 없음, 운동·별명·오늘 날짜', function () {
    var on = RC.posterModel(stateWith({ solo: 'baekjeon', daily: '스텝 20분\n스매시 100개' }));
    eq(on.solo.han, '百戰百勝', '한자');
    eq(on.solo.chars.join(''), '百戰百勝', '네 글자');
    eq(on.daily.join('|'), '스텝 20분|스매시 100개', '운동 줄');
    eq(on.nick, '나래', '별명');
    eq(on.date, U.ymd(), '오늘 날짜');
    var off = RC.posterModel(stateWith({ solo: 'none', daily: '스텝 20분' }));
    eq(off.solo, null, '꺼짐이면 글귀 없음');
    eq(off.daily.join('|'), '스텝 20분', '운동은 그대로');
    /* 그리기 순서 — 배경 → 라켓 → 한자 → 운동 → 낙관(낙관은 한자 함수 안) */
    var js = readRoot('js/racketcustom.js');
    includes(js, 'paintPosterBackdrop(g, L, accent)', '배경 먼저');
    includes(js, 'paintHanjaChar(g, model.solo.chars[i]', '한자');
    includes(js, 'paintVerticalLine(g, line, L.daily.x', '세로 운동');
    includes(js, 'paintSeal(g, L.seal.x', '낙관');
    includes(js, 'api.snap(720, 1280, { bg: false })', '라켓만 투명하게 떠서 내 배경 위에');
    includes(readRoot('js/racket3d.js'), 'opts.bg === false', '3D가 투명 스냅을 지원');
    includes(readRoot('js/racket3d.js'), 'back.visible = false', '배경판 숨김');
    includes(readRoot('js/racket3d.js'), 'halo.visible = false', '큰 빛판도 숨김(사각 경계 방지)');
  });

  test('v1.159 배경: 저장은 실패해도 화면이 멈추지 않고 안내·재시도 길을 남긴다', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, 'function savePoster(host, ctx, btn)', '저장 함수');
    includes(js, "BM.ui.toast('배경화면을 만들지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error')", '꺼짐 안내');
    includes(js, "btn.setAttribute('aria-busy', 'true'); btn.disabled = true;", '처리 중 잠금');
    includes(js, 'releaseBusy(btn)', '풀기');
    includes(js, "BM.ui.toast('배경화면을 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error')", '실패 안내');
    includes(js, 'BM.sharecard.saveOrShare(cv', '저장·공유 경로');
    includes(js, "shuttlix-wallpaper-' + String(U.ymd()", '파일 이름');
    /* 빠른 칩 연타 — 마지막 선택 하나만 남기고 조용히 다시 시도 */
    includes(js, 'var soloWant = null;', '마지막 선택 기억');
    includes(js, 'function previewSolo(host, ctx, id)', '먼저 보여 주기');
    includes(js, "quietLock: true", '잠금은 조용히');
    includes(js, 'soloWait = root.setTimeout(function () { soloWait = null; runSolo(host, ctx); }, 320)', '잠금이 풀리면 다시');
  });

  /* =========================================================
   * 6. 폰 바탕화면(안드로이드 APK) 연동
   * ========================================================= */

  test('v1.159 바탕화면: 넘기는 설정에 bg(글귀)·daily(운동)가 들어간다', function () {
    var cfg = W.configOf(stateWith({ solo: 'ilgyeok', daily: '스텝 20분\n스매시 100개' }));
    eq(cfg.bg, 'ilgyeok', '글귀 id');
    eq(cfg.daily, '스텝 20분\n스매시 100개', '운동 그대로');
    eq(cfg.v, 2, '설정 버전 그대로');
    eq(W.configOf(stateWith({})).bg, 'none', '꺼짐이면 none');
    /* 주소로 넘길 때 — daily 는 40자까지, 줄바꿈은 ' · '로 펴서 */
    var packed = W.packed({ bg: 'yado', daily: '스텝 20분\n스매시 100개', frameColor: '#111111' });
    eq(packed.daily, '스텝 20분 · 스매시 100개', '줄바꿈 → ·');
    eq(W.packed({ daily: '가'.repeat(50) }).daily.length, 40, '40자 상한');
    eq(W.packed({ bg: 'yado' }).bg, 'yado', 'bg 유지');
    var url = W.deepUrl(W.configOf(stateWith({ solo: 'jagang', daily: '스텝 20분' })), false);
    includes(decodeURIComponent(url), '"bg":"jagang"', '딥링크에 bg');
    includes(decodeURIComponent(url), '"daily":"스텝 20분"', '딥링크에 daily');
  });

  test('v1.159 바탕화면 Java: 같은 키를 읽고 세로 글귀·운동을 그린다', function () {
    var cfg = readRoot('android-wallpaper/WallpaperConfig.java');
    includes(cfg, 'public String bg = "none";', 'bg 기본 꺼짐');
    includes(cfg, 'public String daily = "";', 'daily 기본 빈 글자');
    includes(cfg, 'c.bg = bgOf(m.get("bg"));', 'bg 읽기');
    includes(cfg, 'c.daily = dailyOf(m.get("daily"));', 'daily 읽기');
    includes(cfg, 'public static String bgOf(String v)', 'bgOf');
    includes(cfg, 'public static String presetHan(String id)', '프리셋 → 한자');
    includes(cfg, 'return "唯我獨尊";', '유아독존');
    includes(cfg, 'return "百戰百勝";', '백전백승');
    includes(cfg, 'return "一擊必殺";', '일격필살');
    includes(cfg, 'return "自强不息";', '자강불식');
    includes(cfg, 'return "初志一貫";', '초지일관');
    includes(cfg, 'public static String dailyOf(String v)', 'dailyOf');
    includes(cfg, 'b.append(",\\"bg\\":")', 'toJson 에 bg');
    includes(cfg, 'b.append(",\\"daily\\":").append(q(dailyOf(daily)))', 'toJson 에 daily');
    var art = readRoot('android-wallpaper/WallpaperArt.java');
    includes(art, 'public void drawPoster(Canvas c, float w, float h, float density)', '그리기');
    includes(art, 'WallpaperConfig.presetHan(k.bg)', '같은 프리셋');
    includes(art, 'WallpaperConfig.dailyOf(k.daily)', '같은 운동 정리');
    includes(art, 'new LinearGradient(0f, top, 0f, top + step * 4f', '금빛 세로 그라데이션');
    includes(art, 'SHUTTLIX', '낙관');
    includes(readRoot('android-wallpaper/ShuttlixWallpaperService.java'), 'art.drawPoster(c, w, h, density);', '바탕화면이 그린다');
    includes(readRoot('android-wallpaper/WallpaperSettingsActivity.java'), 'art.drawPoster(c, W, H, density);', '미리보기도 그린다');
  });

  /* =========================================================
   * 7. 버전 · 보호
   * ========================================================= */

  test('v1.159 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.165.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.165.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.165.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.165.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261210-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.165.0', 'TWA 이름');
    eq(twa.appVersion, '1.165.0', 'TWA appVersion');
    eq(twa.appVersionCode, 159, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.165.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1159.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261209-6', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.159 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/racketcustom.js', 'js/racket3d.js', 'js/wallpaper.js', 'app.js',
      'android-wallpaper/WallpaperConfig.java', 'android-wallpaper/WallpaperArt.java',
      'android-wallpaper/ShuttlixWallpaperService.java'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });

  test('v1.159 보호: 기존 공유 카드·3D 쇼룸 동작은 그대로', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, 'api.snap(sw, sh)', '자랑 카드 스냅은 옵션 없이 그대로(배경 포함)');
    includes(js, 'function paintCard(g, model, ratio, shot)', '공유 카드 그리기 유지');
    includes(js, "var CARD_RATIOS = [", '카드 비율 2종 유지');
    includes(readRoot('js/racket3d.js'), "snap: function (w, h, opts)", '옵션 인자 추가(기존 호출 호환)');
    includes(readRoot('js/racket3d.js'), "if (hideBack && back) back.visible = true;", '스냅 뒤 원상 복구');
    var css = readRoot('styles.css');
    includes(css, '.rk3d__view { position: relative; }', '3D 감싸는 칸');
    includes(css, '.rkmotto {', '카드 스타일');
    includes(css, '.rkposter__han i', '세로 한자 스타일');
    includes(css, '.rk3d.is-full .rk3d__view', '전체화면에서도 늘어남');
    includes(css, '.rkposter__daily.is-long .rkposter__line', '긴 운동은 작게');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
