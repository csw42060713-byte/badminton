/* ============================================================
 * test/v1121.test.js — bm-v1.128.0
 *
 *   승우 님 요청: "1:1 매칭 편지지가 앱 들어오면 날아오는 연출"
 *   (앱 진입 시 새 매칭 요청 1건을 봉투 → 편지지로 한 번만)
 *
 *   1) 새 요청 — 나에게 온 '대기' 요청만, 최근 것부터
 *   2) 기기 기억 — 한 번 띄운 요청은 다시 날아오지 않음(닫아도 받은 요청 탭에 남음)
 *   3) 여러 건이어도 1건만 + '외 N건' 안내
 *   4) 편지지 내용 — 사진·닉네임·급수·성별·체육관 / 궁합 / 함께 치기 좋은 때 / 한마디
 *   5) 이스케이프 — 한마디·닉네임의 태그가 글자로만 (textContent/esc)
 *   6) 수락·거절 — 매칭 목록과 같은 함수(acceptRequest/declineRequest)를 그대로
 *   7) 연출 — 봉투 포물선·펼침·motion 줄이기·z-index·44px·연타 잠금
 *   8) 버전 동기화
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var U = BM.util, D = BM.domain, SEEN = 'bm_letter_seen_v1';

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', gender: '비공개', style: '공격형',
    availability: '주말', experience: '2~5년',
    theme: { theme: 'th_def', avatar: '🦋' }
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  /* 픽스처에는 '셔틀버스'가 보낸 대기 요청 1건이 이미 있습니다 */
  function stateOf(extraRows) {
    var rows = BM.fixtures.demo();
    (extraRows || []).forEach(function (r) { rows.push(r); });
    var data = BM.store.derive(rows, BM.seed.ME);
    return {
      ready: true, mode: 'local', me: clone(ME), rows: rows, data: data,
      ui: { tab: 'log', matchTab: 'in', matchFilter: {} },
      prefs: {},
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null
    };
  }

  function clearSeen() { try { U.storage.removeItem(SEEN); } catch (e) { /* 무시 */ } }

  function pendingReq(id, key, nick, hoursAgo, note) {
    var when = new Date(Date.now() - (hoursAgo || 1) * 3600 * 1000);
    return D.toRow({
      id: id, type: '매칭신청', createdAt: U.stamp(when), date: U.ymd(when),
      nick: nick, userKey: key, target: BM.seed.ME, status: '대기',
      payload: { note: note == null ? '같이 쳐요' : note, heartCost: 2, payOn: 'accept' }
    });
  }

  function incomingOf(state) { return state.data.requests.filter(function (r) { return r.target === BM.seed.ME && r.status === '대기'; }); }

  /* ============================================================
   * 1. 새 요청 골라내기
   * ============================================================ */

  test('v1.121 새 요청: 나에게 온 대기 요청만, 최근 것부터', function () {
    var st = stateOf([pendingReq('req_new', 'demo_koala', '콕콕이', 1)]);
    var list = BM.letterFly.pendingIncoming(st);
    eq(list.length, 2, '픽스처 1건 + 새 1건');
    eq(String(list[0].id), 'req_new', '가장 최근이 맨 앞');
    list.forEach(function (r) { eq(String(r.target), BM.seed.ME, '나에게 온 요청만'); eq(r.status, '대기', '대기만'); });
  });

  test('v1.121 새 요청: 내가 보낸·이미 수락/거절한 요청은 편지로 오지 않는다', function () {
    var rows = BM.fixtures.demo();
    var mineSent = D.toRow({
      id: 'req_mine', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(), nick: '나래',
      userKey: BM.seed.ME, target: 'demo_koala', status: '대기', payload: { note: '보낸 요청', heartCost: 2 }
    });
    var accepted = D.toRow({
      id: 'req_done', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(), nick: '콕집사',
      userKey: 'demo_chi', target: BM.seed.ME, status: '수락', payload: { note: '이미 수락', heartCost: 2 }
    });
    rows.push(mineSent); rows.push(accepted);
    var st = stateOf(rows.slice(BM.fixtures.demo().length));
    var ids = BM.letterFly.pendingIncoming(st).map(function (r) { return String(r.id); });
    ok(ids.indexOf('req_mine') < 0, '내가 보낸 요청 제외');
    ok(ids.indexOf('req_done') < 0, '이미 수락한 요청 제외');
  });

  /* ============================================================
   * 2. 기기 기억 — 같은 편지가 또 날아오지 않게
   * ============================================================ */

  test('v1.121 중복 방지: 한 번 띄운 요청은 앱을 다시 켜도 잡히지 않는다', function () {
    clearSeen();
    var st = stateOf();
    var first = BM.letterFly.pick(st);
    ok(first.latest, '처음엔 띄울 요청이 있다');
    eq(BM.letterFly.seenList().length, 0, '아직 기록 전');

    BM.letterFly.rememberSeen([String(first.latest.id)]);
    eq(BM.letterFly.seenList().length, 1, '띄운 요청 id 기록');
    eq(BM.letterFly.pick(st).latest, null, '같은 요청은 다시 잡히지 않는다');
    ok(BM.letterFly.pick(st) && BM.letterFly.pick(st).count === 0, '새 요청 0건');

    /* 새 요청이 나중에 오면 그때는 다시 한 번 */
    var st2 = stateOf([pendingReq('req_later', 'demo_koala', '콕콕이', 1)]);
    eq(String(BM.letterFly.pick(st2).latest.id), 'req_later', '새로 온 요청만 편지로');
    clearSeen();
  });

  test('v1.121 기기 기억: 기록이 쌓여도 최근 80개만 남긴다', function () {
    clearSeen();
    var ids = [];
    for (var i = 0; i < 100; i++) ids.push('r' + i);
    BM.letterFly.rememberSeen(ids);
    var list = BM.letterFly.seenList();
    eq(list.length, 80, '저장소가 무한정 커지지 않음');
    eq(list[list.length - 1], 'r99', '가장 최근 것이 남는다');
    clearSeen();
  });

  /* ============================================================
   * 3. 여러 건이어도 1건만
   * ============================================================ */

  test('v1.121 여러 건: 가장 최근 1건만 띄우고 외 N건을 함께 알린다', function () {
    clearSeen();
    var st = stateOf([
      pendingReq('req_a', 'demo_koala', '콕콕이', 3),
      pendingReq('req_b', 'demo_clear', '하늘클리어', 2)
    ]);
    var picked = BM.letterFly.pick(st);
    eq(String(picked.latest.id), 'req_b', '가장 최근 1건');
    eq(picked.count, 3, '새 요청은 3건');
    eq(picked.extra, 2, '나머지 2건');

    var req = incomingOf(st).filter(function (r) { return String(r.id) === 'req_b'; })[0];
    var html = BM.letterFly.paperHtml(st, req, { extra: picked.extra });
    includes(html, '외 2건의 새 요청이 더 있어요', '외 N건 안내');
    excludes(html, '외 0건', '0건일 때는 안내 없음');
    clearSeen();
  });

  test('v1.121 여러 건: 편지 한 장에 함께 알린 요청은 모두 기기에 기록된다', function () {
    clearSeen();
    var st = stateOf([pendingReq('req_a', 'demo_koala', '콕콕이', 3)]);
    var picked = BM.letterFly.pick(st);
    BM.letterFly.rememberSeen([String(picked.latest.id)].concat(picked.ids));
    eq(BM.letterFly.freshIncoming(st).length, 0, '다음에 켜도 또 날아오지 않는다');
    clearSeen();
  });

  /* ============================================================
   * 4. 편지지 내용
   * ============================================================ */

  test('v1.121 편지지: 사진·닉네임·급수·성별·체육관·궁합·한마디가 한 장에', function () {
    clearSeen();
    var st = stateOf();
    var req = BM.letterFly.pendingIncoming(st)[0];
    var html = BM.letterFly.paperHtml(st, req);

    includes(html, '셔틀버스', '보낸 사람 닉네임');
    includes(html, 'C조', '급수');
    includes(html, '남성', '성별');
    includes(html, '나래울', '체육관');
    includes(html, '궁합', '궁합 점수 이름표');
    includes(html, '평일 저녁 어때요?', '보낸 편지 한마디');
    includes(html, '수락하면 보낸 분의 하트 2개가 차감되고 대화가 열려요.', '하트 안내');
    includes(html, 'avx', '프로필 사진/아바타');

    /* 궁합 점수는 매칭 카드와 같은 계산 */
    var p = BM.views.matching.personOf(st, 'demo_suttle');
    var score = D.matchScore(st.me, p, st.me).score;
    includes(html, '<strong>' + score + '</strong>', '궁합 ' + score);
  });

  test('v1.121 편지지: 시간대·체육관이 겹치면 "함께 치기 좋은 때" 한 줄', function () {
    clearSeen();
    var st = stateOf();
    var req = BM.letterFly.pendingIncoming(st)[0];
    var ov = D.matchOverlap(st.data.idx, BM.seed.ME, 'demo_suttle', st.me);
    var html = BM.letterFly.paperHtml(st, req);
    ok(ov.text, '픽스처는 시간대·체육관 힌트가 있다');
    includes(html, 'lfly__when', '한 줄 자리');
    includes(html, U.esc(ov.text), '힌트 문구');
    clearSeen();
  });

  test('v1.121 편지지: 한마디가 비어 있으면 안내 문구로', function () {
    var st = stateOf([pendingReq('req_blank', 'demo_koala', '콕콕이', 1, '')]);
    var req = incomingOf(st).filter(function (r) { return String(r.id) === 'req_blank'; })[0];
    var html = BM.letterFly.paperHtml(st, req);
    includes(html, '한마디 없이 보낸 요청이에요.', '빈 한마디 안내');
  });

  /* ============================================================
   * 5. 이스케이프 — 사람이 쓴 글자는 글자로만
   * ============================================================ */

  test('v1.121 안전: 한마디·닉네임에 들어온 태그는 글자로만 보인다', function () {
    clearSeen();
    var st = stateOf([pendingReq('req_xss', 'demo_koala', '콕콕이', 1, '<img src=x onerror="alert(1)">')]);
    st.data.matchProfiles = st.data.matchProfiles.map(function (mp) {
      if (mp.userKey === 'demo_koala') mp.nick = '<b>콕</b>';
      return mp;
    });
    var req = incomingOf(st).filter(function (r) { return String(r.id) === 'req_xss'; })[0];
    var html = BM.letterFly.paperHtml(st, req);
    excludes(html, '<img', '태그가 그대로 들어가지 않음');
    excludes(html, 'onerror="alert(1)"', '이벤트 속성 제거');
    excludes(html, '<b>콕</b>', '닉네임 태그도 글자로');
    includes(html, '&lt;img', '이스케이프된 글자');
    includes(html, '&lt;b&gt;콕&lt;/b&gt;', '닉네임 이스케이프');

    var shell = BM.letterFly.shellHtml(st, req, { extra: 1 });
    excludes(shell, '<img', '봉투+편지지 전체도 안전');
    clearSeen();
  });

  /* ============================================================
   * 6. 수락 · 거절 — 매칭 목록과 같은 함수
   * ============================================================ */

  test('v1.121 결정 버튼: 수락 · 정중히 거절 · 나중에 보기가 한 장에', function () {
    var st = stateOf();
    var req = BM.letterFly.pendingIncoming(st)[0];
    var html = BM.letterFly.paperHtml(st, req);
    includes(html, 'data-lfly-accept', '수락 버튼');
    includes(html, 'data-lfly-decline', '거절 버튼');
    includes(html, 'data-lfly-close', '닫기/나중에 보기');
    includes(html, '수락하고 대화 시작', '수락 문구');
    includes(html, '정중히 거절', '거절 문구');
    includes(html, '나중에 보기', '나중에 보기 문구');
    includes(html, '받은 요청 탭에서 언제든 다시 볼 수 있어요', '닫아도 남는다는 안내');
  });

  test('v1.121 수락: 매칭 목록과 같은 acceptRequest 를 그대로 부른다(하트·방 규칙 동일)', function () {
    ok(hasNode, '소스 확인은 node 에서만');
    var src = readRoot('js/views/letterfly.js');
    includes(src, 'BM.views.matching.acceptRequest', '수락은 매칭 화면 함수로 위임');
    includes(src, 'BM.views.matching.declineRequest', '거절도 매칭 화면 함수로 위임');
    includes(src, 'respondMatch', '폴백도 같은 저장소 규칙');
    includes(readRoot('js/views/matching.js'), 'acceptRequest: acceptRequest', '매칭 화면이 수락 함수를 열어 둔다');
    includes(readRoot('js/views/matching.js'), 'declineRequest: declineRequest', '거절 함수도 열어 둔다');

    /* 실제 수락 동작: 하트·방 생성은 respondMatch 가 맡고, 화면은 방으로 이어 준다 */
    var st = stateOf();
    var req = BM.letterFly.pendingIncoming(st)[0];
    var calls = [];
    var ctx = {
      store: { state: st },
      actions: {
        respondMatch: function (id, status) {
          calls.push(['respond', id, status]);
          return { ok: true, roomId: String(id), charged: 2, short: 0 };
        },
        openChat: function (roomId, other) { calls.push(['open', roomId, other]); },
        markChatRead: function (roomId, other) { calls.push(['read', roomId, other]); }
      }
    };
    BM.views.matching.acceptRequest(ctx, String(req.id));
    eq(calls[0][0], 'respond'); eq(calls[0][2], '수락', '수락으로 응답');
    ok(calls.some(function (c) { return c[0] === 'open' && c[1] === String(req.id); }), '수락하면 바로 대화방으로');
    ok(calls.some(function (c) { return c[0] === 'read'; }), '대화방 읽음 처리');
  });

  test('v1.121 거절: 매칭 목록과 같은 거절 규칙으로 닫힌다', function () {
    var st = stateOf();
    var req = BM.letterFly.pendingIncoming(st)[0];
    var calls = [];
    var ctx = { store: { state: st }, actions: {
      respondMatch: function (id, status) { calls.push([id, status]); return { ok: true, roomId: id }; }
    } };
    BM.views.matching.declineRequest(ctx, String(req.id));
    eq(calls.length, 1, '한 번만');
    eq(calls[0][0], String(req.id), '같은 요청');
    eq(calls[0][1], '거절', '거절로 응답');
  });

  test('v1.121 한 번만: 앱을 켤 때 한 번 띄우고, 다른 화면 위에는 겹치지 않는다', function () {
    ok(hasNode, '소스 확인은 node 에서만');
    var src = readRoot('js/views/letterfly.js');
    includes(src, 'shownThisRun', '한 번 켤 때 한 번');
    includes(src, 'shownThisRun = true', '띄울 때 표시');
    includes(src, "if (shownThisRun && !opts.force) return { ok: false, reason: 'shown' };", '두 번은 조용히 넘어감');
    includes(src, "document.getElementById('sheet')", '시트가 떠 있으면 미룸');
    includes(src, "classList.contains('is-onboarding')", '온보딩 중에는 안 띄움');
    includes(src, "dm && !dm.hidden", '대화 중에는 방해하지 않음');
    /* node 에는 DOM 이 없으니 조용히 'nodom' 으로 끝난다(오류 없음) */
    var res = BM.letterFly.maybeShow({ store: { state: stateOf() } });
    ok(res && res.ok === false, 'DOM 없이도 오류 없이 끝남');
    eq(res.reason, 'nodom');
  });

  /* ============================================================
   * 7. 연출 — 봉투 포물선 · 펼침 · motion 줄이기 · 44px
   * ============================================================ */

  test('v1.121 연출: 봉투가 포물선으로 날아와 착지한 뒤 편지지가 펼쳐진다', function () {
    ok(hasNode, 'CSS 확인은 node 에서만');
    var css = readRoot('styles.css');
    includes(css, '@keyframes lflyFly', '날아오는 애니메이션');
    includes(css, 'translate3d(-46vw, -58vh, 0)', '위쪽 화면 밖에서 출발');
    includes(css, 'translate3d(-16vw, -34vh, 0)', '포물선 중간');
    includes(css, 'rotateX(-172deg)', '봉투 뚜껑이 열림');
    includes(css, '.lfly.is-open .lfly__paper', '펼쳐진 편지지 상태');
    includes(css, 'scaleY(0.86)', '접힌 종이가 펴지는 시작');
    includes(css, 'radial-gradient(circle at 34% 30%, #d0603f', '밀랍 인장');
    includes(css, 'var(--paper)', '크림 톤 종이색');
    includes(css, 'prefers-reduced-motion: reduce', '모션 줄이기 존중');
    var rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    includes(rm.slice(0, 500), '.lfly__env { animation: none;', '모션 줄이기면 날아오지 않음');
  });

  test('v1.121 레이어·터치: 시트(80)보다 위, 스플래시(90)·토스트(100)보다 아래 · 44px 이상 · 연타 잠금', function () {
    ok(hasNode, 'CSS 확인은 node 에서만');
    var css = readRoot('styles.css');
    var at = css.indexOf('.lfly {');
    ok(at > 0, '.lfly 규칙이 있어야 합니다');
    var block = css.slice(at, css.indexOf('}', at));
    includes(block, 'position: fixed', '전체 화면 겹침');
    includes(block, 'z-index: 86', '시트 80 위 · 스플래시 90 아래');

    var xAt = css.indexOf('.lfly__x {');
    var xBlock = css.slice(xAt, css.indexOf('}', xAt));
    includes(xBlock, 'width: 44px', '닫기 X 44px');
    includes(xBlock, 'height: 44px', '닫기 X 44px 높이');
    includes(css, '.lfly__paper .btn {\n  min-height: 48px;', '수락·거절 48px');
    includes(css, '.lfly__later {\n  display: grid;\n  width: 100%;\n  min-height: 44px;', '나중에 보기 44px');

    var src = readRoot('js/views/letterfly.js');
    includes(src, 'b.disabled = true', '처리 중 연타 잠금');
    includes(src, "'여는 중…'", '진행 문구');
  });

  test('v1.121 안전: 새 화면 문구에 실존 선수 이름이 없다', function () {
    ok(hasNode, '소스 확인은 node 에서만');
    var files = ['js/views/letterfly.js', 'styles.css', 'js/views/matching.js', 'app.js'];
    files.forEach(function (f) {
      var s = readRoot(f);
      ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
        excludes(s, n, f + ' 에 실존 선수·브랜드 이름 없음');
      });
    });
  });

  /* ============================================================
   * 8. 파일 연결 · 버전 동기화
   * ============================================================ */

  test('v1.121 연결: index.html · sw.js 가 새 화면 파일을 함께 싣는다', function () {
    ok(hasNode, '소스 확인은 node 에서만');
    includes(readRoot('index.html'), 'js/views/letterfly.js', 'index 스크립트');
    includes(readRoot('sw.js'), "'./js/views/letterfly.js'", '오프라인 캐시 목록');
    includes(readRoot('app.js'), 'BM.letterFly.maybeShow(ctx)', '앱 진입 트리거');
    includes(readRoot('test/run.js'), 'js/views/letterfly.js', '테스트 로더');
  });

  test('v1.121 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    ok(hasNode, '소스 확인은 node 에서만');
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.128.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.128.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.128.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.128.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261202-4', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.128.0', 'TWA 이름');
    eq(twa.appVersion, '1.128.0', 'TWA appVersion');
    eq(twa.appVersionCode, 122, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.128.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1121.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.128.0', 'sw 변경 이력');
    includes(readRoot('sw.js'), 'v=20261201-5', 'sw 이력의 스타일 캐시 키');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
