/* ============================================================
 * test/ux1214-1900.test.js — 📸 공유 카드 '카드 문구'를 시트를 열자마자 바로 고친다 (bm-v1.189.0)
 *
 * 승우 님 요청(2026-12-14 밤): "셔틀릭스 저문구도 바꿀수있게"
 *   카드 가운데 크게 뜨는 '셔틀릭스'가 접힌 '세부 옵션' 안에 숨어 있었고,
 *   입력칸도 [직접 쓰기]를 눌러야 열려 바꿀 수 있다는 걸 알 수 없었습니다.
 *   → 문구 칸·'내 문구 더 쓰기'를 접기 밖 미리보기 바로 아래로, 입력칸은 늘 열어 둡니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = BM.seed.ME;

  function stateOf(rows) {
    rows = rows || [];
    return {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_night' }, club: '나래울' },
      rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}, realtime: 'off',
      routine: {}, routinePref: null, proPref: null
    };
  }

  function ctxOf(state) {
    return {
      store: { state: state },
      actions: { setPref: function () {}, setTheme: function () { return { ok: true }; } },
      repaint: function () {}
    };
  }

  function rec() {
    return {
      id: 'r_1214', type: '기록', userKey: ME, nick: '조환비', date: '2026-12-14',
      minutes: 95, cond: 8, intensity: 7, done: ['스트록', '풋워크'], team: '{}',
      games: [{ a: 21, b: 18 }], pain: ['무릎'], weakness: ['풋워크'], note: ''
    };
  }

  function uiOf(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', recordId: 'r_1214', photo: null,
      phrase: '셔틀릭스', phraseComp: '셔틀릭스',
      gym: '나래울', partner: '', rival: '', contest: '', event: 'B조 복식', result: '우승',
      compPartner: '', date: '2026-12-14', video: false, lines: [], phraseSize: 0
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  function sheet(patch) {
    var sc = BM.sharecard;
    sc._setState(uiOf(patch));
    return sc._sheetBody(ctxOf(stateOf([rec()])));
  }

  function slice(html, a, b) { return html.slice(html.indexOf(a), html.indexOf(b)); }

  test('v1.187 카드 문구: 미리보기 바로 아래 · 접기 밖에 있다', function () {
    var html = sheet({});
    var preview = html.indexOf('class="sc__preview');
    var summary = html.indexOf('class="sc__summary"');
    var phrase = html.indexOf('class="field sc__phrase"');
    var input = html.indexOf('class="sc__phraseinput"');
    var more = html.indexOf('<details class="sc__more">');
    var end = html.indexOf('</details>', more);
    ok(preview >= 0 && summary > preview, '미리보기');
    ok(phrase > summary, '문구 칸은 미리보기(요약 줄) 아래');
    ok(input > phrase, '입력칸은 문구 칸 안');
    ok(phrase < more, '문구 칸은 접기 밖');
    ok(input < more, '입력칸도 접기 밖');
    /* 접기 안에 문구 칸은 없다 */
    excludes(html.slice(more, end), 'sc__phrase', '접기 안에 문구 칸 없음');
    includes(html, '세부 옵션 · 색 · 내용 바꾸기', '접기 이름도 정리');
    excludes(html, '<details class="sc__more" open', '접기는 기본 닫힘');
  });

  test('v1.187 카드 문구: 입력칸은 늘 열려 있고 지금 문구가 들어 있다', function () {
    var html = sheet({ phrase: '셔틀릭스' });
    includes(html, 'data-sc-field="phrase"', '오늘 운동 입력칸');
    includes(html, 'aria-label="카드 문구 직접 입력" value="셔틀릭스">', '열린 칸에 지금 문구');
    excludes(html, 'value="셔틀릭스" hidden', 'hidden 없음');
    includes(html, '카드 가운데 크게 뜨는 글자', '바로 고칠 수 있다는 한 줄');
    /* 예전 여닫기 코드는 남아 있지 않다 */
    if (hasNode) {
      var src = readRoot('js/sharecard.js');
      excludes(src, 'syncPhraseInput', '여닫는 함수 없음');
      excludes(src, 'phraseEdit', '여닫기 상태 없음');
      includes(src, 'function phraseInputOf(node)', '칸은 한 곳에서 찾는다');
    }
  });

  test('v1.187 카드 문구: 대회 인증·스매시 카드도 접기 밖에서 바로 고친다', function () {
    var comp = sheet({ mode: 'comp', phraseComp: '12월 첫 대회' });
    var cMore = comp.indexOf('<details class="sc__more">');
    ok(comp.indexOf('data-sc-field="phraseComp"') < cMore, '대회 카드 제목 칸은 접기 밖');
    includes(comp, 'value="12월 첫 대회">', '열린 칸');
    includes(comp, '>카드 제목<', '대회는 카드 제목');

    var smash = sheet({ design: 'smash' });
    var sMore = smash.indexOf('<details class="sc__more">');
    ok(smash.indexOf('class="sc__phraseinput"') < sMore, '스매시 카드도 접기 밖');
    includes(smash, 'data-sc-field="phrase"', '스매시 문구 칸');
  });

  test('v1.187 카드 문구: 1탭 프리셋 칩은 그대로 · 글자 수는 그대로 (12/15 — 직접 쓰기 칩은 중복이라 걷어냄)', function () {
    var html = sheet({});
    ['mintern', 'today', 'record', 'growth', 'court'].forEach(function (id) {
      includes(html, 'data-sc-phrase="' + id + '"', '칩 ' + id);
    });
    includes(html, '>셔틀릭스<', '셔틀릭스 칩');
    /* 입력칸이 늘 열려 있어 '직접 쓰기' 칩은 두지 않는다 (2026-12-15 06:00 점검) */
    excludes(html, '>직접 쓰기<', '중복 칩 없음');
    includes(html, 'data-sc-phrase="mintern" aria-pressed="true"', '기본 칩이 켜짐');
    includes(html, 'data-sc-phrase-count', '글자 수');
    includes(html, '4/24', '지금 글자 수');
    includes(html, 'data-sc-linesize="-1"', '첫 줄 크기 칩도 그대로');
  });

  test('v1.187 카드 문구: \'내 문구 더 쓰기\'도 접기 밖 · 문구 칸 바로 뒤', function () {
    var html = sheet({});
    var phrase = html.indexOf('class="field sc__phrase"');
    var lines = html.indexOf('data-sc-linesbox');
    var more = html.indexOf('<details class="sc__more">');
    ok(lines > phrase, '문구 칸 뒤');
    ok(lines < more, '접기 밖');
    includes(html, '내 문구 더 쓰기', '이름');
    includes(html, 'data-sc-lineadd', '문구 추가 단추');
  });

  test('v1.187 카드 문구: 다른 디자인·사진·색 칸은 그대로 (기존 동작 보호)', function () {
    var html = sheet({});
    includes(html, 'class="field sc__photo"', '사진 칸');
    includes(html, 'data-sc-design="magazine"', '디자인 3종');
    includes(html, 'data-sc-ratio="feed"', '비율');
    includes(html, 'data-sc-pal="night"', '카드 색');
    includes(html, 'data-sc-save', '저장');
    eq((html.match(/data-sc-design="/g) || []).length, 4, '디자인 4종 그대로');
    /* 실존 선수 이름을 쓰지 않는다 */
    excludes(html, '김원호', '실존 선수 이름 없음');
    excludes(html, '안세영', '실존 선수 이름 없음');
  });

  test('v1.187 버전: bm-v1.212.0 · 스타일 캐시 · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.212.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.212.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.212.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.212.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.212.0', 'TWA 이름');
    eq(twa.appVersion, '1.212.0', 'TWA appVersion');
    eq(twa.appVersionCode, 207, 'TWA 코드(직전 182 + 1)');
    includes(readRoot('styles.css'), '.sc__phrasehint', '안내 줄 스타일');
    includes(readRoot('styles.css'), 'border: 1px solid var(--accent-line);', '문구 칸 테두리');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1214-1900.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
