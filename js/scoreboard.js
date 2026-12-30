/* ============================================================
 * scoreboard.js — 코트 점수판 계산 (화면과 분리한 순수 함수)
 *
 * 코트에서 상대와 바로 점수를 세는 21점제(배드민턴 공식) · 25점제(동호인/연습)
 * 점수판이 씁니다. 화면·저장소를 건드리지 않으므로 테스트에서 그대로 돌려 봅니다.
 *
 * 규칙 (배드민턴 공식):
 *   · 21점제: 먼저 21점 + 2점 차  /  20-20(듀스)부터는 2점 차가 날 때까지
 *   · 25점제: 먼저 25점 + 2점 차  /  24-24부터 2점 차
 *   · 최대 30점: 29-29에서 30점을 먼저 가져간 쪽이 이깁니다(2점 차 없이 끝)
 *
 * 2026-12-08 저녁 점검 — 동호인 가벼운 연습 경기용 11점제·15점제를 더했습니다.
 *   · 11점제: 먼저 11점 + 2점 차  /  10-10(듀스)부터는 2점 차가 날 때까지 계속
 *   · 15점제: 먼저 15점 + 2점 차  /  14-14(듀스)부터는 2점 차가 날 때까지 계속
 *   · 짧은 연습 경기라 21·25점제의 30점 상한은 두지 않습니다(듀스가 계속 이어짐).
 *
 * 2026-12-16 아침 점검 — 11점제에도 상한을 두었습니다.
 *   · 21·25점제는 30점에서 끝나는데, 11점제만 '듀스는 계속'이라 14:14 같은 연습 경기가
 *     끝나지 않고 계속 이어졌습니다(동호인 연습 경기는 보통 '15점까지'로 마무리).
 *   · 이제 11점제(2점 차·듀스)는 15점 상한: 14:14에서 15점을 먼저 가져간 쪽이 세트를 가져갑니다.
 *   · 선취(듀스 없음)는 목표 점수에서 바로 끝나므로 상한이 없는 그대로입니다.
 *   · 15점제는 이번 점검 항목이 아니라 종전대로 둡니다(상한 없음 · 듀스 계속).
 *
 * 2026-12-28 점심 점검 — 서브권(serve)과 좌우 서비스 코트를 함께 셉니다.
 *   · 랠리를 이긴 쪽이 다음 서브(serve = 'a' | 'b', 랠리 스코어링).
 *   · 서브하는 쪽 점수가 짝수면 오른쪽 코트, 홀수면 왼쪽 코트(배드민턴 서비스 코트 규칙).
 *   · 다음 세트는 그 세트를 가져간 쪽이 먼저 서브, 세트 초기화는 내 쪽(a) 서브로 시작.
 *   · 되돌리기는 점수와 함께 서브권도 그대로 되돌립니다.
 *
 * 2026-12-11 아침 점검 — 동호인 연습 경기용 '선취(듀스 없음)'를 고를 수 있게 했습니다.
 *   · sudden: true — 목표 점수(11·15·21·25)에 먼저 닿는 쪽이 세트를 가져갑니다.
 *     2점 차도, 듀스도 없습니다(11-10에서 11점을 먼저 가져가면 그대로 세트 종료).
 *   · sudden: false(기본) — 지금까지 그대로 2점 차(듀스). 공식 규칙도 이쪽입니다.
 *   · 점수제와 따로 고를 수 있어 11점제 선취·15점제 선취 모두 됩니다.
 *
 * 저장은 기존 일지 칸 그대로입니다(게임점수 한 칸에 "21:18, 19:21",
 * 25점제는 앞에 "25점제"). 새 시트 칸을 만들지 않습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};

  var MODES = [11, 15, 21, 25];
  var CAP = 30;                      /* 21·25점제 상한 */
  var CAP11 = 15;                    /* 11점제 상한 — 14:14에서 15점 선취 (2026-12-16 아침 점검) */
  var TYPES = ['단식', '복식'];
  var MAX_UNDO = 60;
  var NAME_MAX = 20;                 /* 파트너·상대 이름 글자 수 (일지 '팀' 칸과 같은 상한) */

  function normalMode(m) {
    var n = Number(m);
    return MODES.indexOf(n) >= 0 ? n : 21;
  }

  /* 이 점수제의 상한 — 21·25점제는 30점, 11점제는 15점에서 끝납니다.
   *  15점제는 이번 점검 범위가 아니라 종전대로 두었습니다(듀스 계속). */
  function capOf(m) {
    var n = normalMode(m);
    if (n >= 21) return CAP;
    if (n === 11) return CAP11;
    return 0;
  }
  function normalType(t) { return String(t) === '단식' ? '단식' : '복식'; }

  /* 이름 한 칸 — 줄바꿈·중복 공백은 한 칸으로, 20자까지 */
  function cleanName(v) {
    var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
    return s.length > NAME_MAX ? s.slice(0, NAME_MAX).trim() : s;
  }

  /* 새 점수판 — 0:0에서 시작, 아직 끝난 세트 없음
   *  · partner(내 팀 파트너)·rival(상대 팀)·rival2(복식 상대 두 번째 사람)는 이름표일 뿐이라
   *    점수 계산에 영향이 없습니다. 비워 두어도 예전처럼 점수판만 쓸 수 있습니다. (bm-v1.54.0)
   *  · 2026-12-02 — 복식은 상대가 두 명이라 rival2를 따로 둡니다(단식에서는 쓰지 않음). */
  function create(opts) {
    opts = opts || {};
    return {
      mode: normalMode(opts.mode),
      type: normalType(opts.type),
      partner: cleanName(opts.partner),
      rival: cleanName(opts.rival),
      rival2: cleanName(opts.rival2),
      sudden: opts.sudden === true,   /* true = 선취(듀스 없음) · false = 2점 차(듀스) */
      serve: opts.serve === 'b' ? 'b' : 'a',   /* 서브권 — 0:0 시작은 내 쪽(a) */
      a: 0,
      b: 0,
      over: '',        /* '' | 'a' | 'b' — 지금 세트가 끝났는지 */
      sets: [],        /* 끝난 세트들 [{a, b}] */
      history: []      /* 되돌리기용 점수 기록 */
    };
  }

  function copy(st) {
    st = st || create();
    return {
      mode: normalMode(st.mode),
      type: normalType(st.type),
      partner: cleanName(st.partner),
      rival: cleanName(st.rival),
      rival2: cleanName(st.rival2),
      sudden: !!st.sudden,
      serve: st.serve === 'b' ? 'b' : 'a',
      a: Number(st.a) || 0,
      b: Number(st.b) || 0,
      over: st.over === 'a' || st.over === 'b' ? st.over : '',
      sets: (st.sets || []).map(function (s) { return { a: Number(s.a) || 0, b: Number(s.b) || 0 }; }),
      history: (st.history || []).slice(-MAX_UNDO)
    };
  }

  /* 이름표 바꾸기 — 'partner' | 'rival' | 'rival2' (점수·세트는 그대로). 순수 함수. */
  function setName(st, field, name) {
    var next = copy(st);
    if (field === 'rival') next.rival = cleanName(name);
    else if (field === 'rival2') next.rival2 = cleanName(name);
    else if (field === 'partner') next.partner = cleanName(name);
    return next;
  }

  /* 상대 팀 이름 — 단식은 한 명, 복식은 둘을 '·'로 잇습니다 (비어 있는 이름은 건너뜀) */
  function rivalNames(st) {
    if (!st) return [];
    var out = [];
    if (cleanName(st.rival)) out.push(cleanName(st.rival));
    if (normalType(st.type) !== '단식' && cleanName(st.rival2)) out.push(cleanName(st.rival2));
    return out;
  }

  function rivalText(st) { return rivalNames(st).join('·'); }

  function target(st) { return normalMode(st && st.mode); }

  /* 선취(듀스 없음)인지 — sudden 이 켜져 있으면 2점 차 없이 목표 점수에서 끝납니다 */
  function isSudden(st) { return !!(st && st.sudden); }

  /* 이 세트에 걸린 상한 — 선취는 목표 점수에서 바로 끝나므로 상한이 없습니다 */
  function capFor(st) { return isSudden(st) ? 0 : capOf(target(st)); }

  /* 지금 세트의 승자 — 아직 안 끝났으면 '' */
  function winner(st) {
    if (!st) return '';
    var t = target(st), cap = capFor(st), a = Number(st.a) || 0, b = Number(st.b) || 0;
    var gap = isSudden(st) ? 1 : 2;      /* 선취는 1점 차로도 끝납니다 */
    if (cap && a >= cap && a > b) return 'a';
    if (cap && b >= cap && b > a) return 'b';
    if (a >= t && a - b >= gap) return 'a';
    if (b >= t && b - a >= gap) return 'b';
    return '';
  }

  /* 듀스 — 20-20(25점제는 24-24, 11·15점제는 10-10·14-14)부터 2점 차가 필요합니다
   *  · 선취(듀스 없음)는 듀스가 없으므로 언제나 false */
  function deuce(st) {
    if (!st || isSudden(st)) return false;
    var t = target(st);
    return (Number(st.a) || 0) >= t - 1 && (Number(st.b) || 0) >= t - 1;
  }

  /* 선취로 바꾸기/되돌리기 — 점수는 그대로 두고 규칙만 바꿉니다(그 자리에서 끝났는지 다시 판정) */
  function setSudden(st, on) {
    var next = copy(st);
    next.sudden = !!on;
    next.over = winner(next);
    return next;
  }

  /* 세트 포인트 — 한 점이면 세트가 끝나는 쪽이 있는지
   *  · 상한이 있는 점수제(21·25점제 30점, 11점제 15점)는 상한 바로 앞 점수에서
   *    한 점이면 세트입니다 — 14:14(11점제) · 29:29(21점제)도 해당합니다. */
  function matchPoint(st) {
    if (!st || winner(st)) return false;
    var t = target(st), a = Number(st.a) || 0, b = Number(st.b) || 0;
    var cap = capFor(st);
    if (cap && (a >= cap - 1 || b >= cap - 1)) return true;
    var need = deuce(st) ? Math.max(a, b) + 1 : t;
    return (a >= need - 1 && a - b >= 1) || (b >= need - 1 && b - a >= 1);
  }

  function snapshot(st) {
    return {
      a: st.a, b: st.b, over: st.over, serve: st.serve === 'b' ? 'b' : 'a',
      sets: st.sets.map(function (s) { return { a: s.a, b: s.b }; })
    };
  }

  /* 한 점 — side는 'a'(내 팀) 또는 'b'(상대 팀). 원래 상태는 그대로 둡니다. */
  function point(st, side) {
    var next = copy(st);
    if (next.over) return next;                  /* 세트가 끝났으면 더 안 쌓입니다 */
    next.history.push(snapshot(next));
    if (next.history.length > MAX_UNDO) next.history.shift();
    /* 랠리를 이긴 쪽이 다음 서브 (2026-12-28 점심 점검 — 서브권) */
    if (side === 'b') { next.b += 1; next.serve = 'b'; } else { next.a += 1; next.serve = 'a'; }
    next.over = winner(next);
    return next;
  }

  /* 되돌리기 — 직전 점수로 (세트가 끝난 순간이면 다시 이어 칠 수 있게) */
  function undo(st) {
    var next = copy(st);
    if (!next.history.length) return next;
    var snap = next.history.pop();
    next.a = snap.a;
    next.b = snap.b;
    next.over = snap.over;
    if (snap.serve === 'a' || snap.serve === 'b') next.serve = snap.serve;
    next.sets = (snap.sets || []).map(function (s) { return { a: s.a, b: s.b }; });
    return next;
  }

  /* 지금 세트 비우기 — 0:0으로 되돌립니다(되돌리기 한 번으로 다시 살아납니다).
   * 세트 도중 점수를 잘못 크게 올렸을 때 한 번에 정리하는 버튼이 씁니다. */
  function resetSet(st) {
    var next = copy(st);
    if (!next.a && !next.b && !next.over) return next;   /* 이미 0:0이면 기록도 남기지 않음 */
    next.history.push(snapshot(next));
    if (next.history.length > MAX_UNDO) next.history.shift();
    next.a = 0;
    next.b = 0;
    next.over = '';
    next.serve = 'a';                  /* 세트를 새로 시작하니 내 쪽(a) 서브로 */
    return next;
  }

  /* 다음 세트 — 끝난 세트를 쌓아 두고 0:0으로 */
  function nextSet(st) {
    var next = copy(st);
    if (!next.over) return next;
    next.history.push(snapshot(next));
    if (next.history.length > MAX_UNDO) next.history.shift();
    next.sets.push({ a: next.a, b: next.b });
    var won = next.over === 'b' ? 'b' : 'a';   /* 그 세트를 가져간 쪽이 다음 세트에 먼저 서브 */
    next.a = 0;
    next.b = 0;
    next.over = '';
    next.serve = won;
    return next;
  }

  /* ---------- 서브권 · 서비스 코트 (2026-12-28 점심 점검) ---------- */
  /* 지금 서브하는 쪽 — 'a'(나·내 팀) | 'b'(상대) */
  function serveSide(st) { return st && st.serve === 'b' ? 'b' : 'a'; }

  /* 서브권 바꾸기 — 점수는 그대로 두고 서브하는 쪽만 바꿉니다(시작 서브 정정용) */
  function setServe(st, side) {
    var next = copy(st);
    next.serve = side === 'b' ? 'b' : 'a';
    return next;
  }

  /* 서비스 코트 — 서브하는 쪽 점수가 짝수면 오른쪽, 홀수면 왼쪽.
   *  · 리시버는 서버의 대각선 반대 코트(리시버 자신 기준 같은 오른쪽/왼쪽)에 섭니다. */
  function serveCourt(st) {
    var side = serveSide(st);
    var score = Number(side === 'b' ? (st && st.b) : (st && st.a)) || 0;
    return score % 2 === 0 ? 'right' : 'left';
  }

  /* 지금 몇 세트째인지 — 끝난 세트 수 + 1 (세트가 끝난 뒤면 그 세트 번호) */
  function setNo(st) {
    st = st || {};
    var done = (st.sets || []).length;
    return done + 1;
  }

  /* 세트 스코어 — 내 팀(a) 기준으로 이긴 세트/진 세트 */
  function setScore(st) {
    var s = summary(st);
    return { a: s.wins, b: s.losses, text: s.wins + '-' + s.losses };
  }

  /* 일지에 넣을 경기들 — 끝난 세트만 (진행 중인 0:0은 넣지 않습니다) */
  function games(st) {
    st = st || {};
    var out = (st.sets || []).map(function (s) { return { a: Number(s.a) || 0, b: Number(s.b) || 0 }; });
    if (st.over === 'a' || st.over === 'b') out.push({ a: Number(st.a) || 0, b: Number(st.b) || 0 });
    return out;
  }

  function scoreText(g) { return (g.a) + ':' + (g.b); }

  /* 경기 요약 — 승/패는 내 팀(a) 기준 */
  function summary(st) {
    var list = games(st);
    var wins = 0, losses = 0, draws = 0;
    list.forEach(function (g) {
      if (g.a > g.b) wins++;
      else if (g.a < g.b) losses++;
      else draws++;
    });
    return {
      count: list.length,
      wins: wins,
      losses: losses,
      draws: draws,
      result: !list.length ? '' : wins > losses ? '승' : losses > wins ? '패' : '무',
      text: list.map(scoreText).join(', ')
    };
  }

  /* 메모 한 줄 — 파트너·상대 이름을 적었으면 함께 붙입니다 (bm-v1.54.0)
   *  · 2026-12-02 — 복식처럼 상대가 둘이면 '상대 지호·민수'로 함께 적습니다. */
  function memoText(st, sum) {
    sum = sum || summary(st);
    var who = '';
    if (st.type !== '단식' && cleanName(st.partner)) who += ' · 함께 ' + cleanName(st.partner);
    var rv = rivalText(st);
    if (rv) who += ' · 상대 ' + rv + (rivalNames(st).length > 1 ? ' 팀' : '');
    return '코트 점수판 · ' + normalType(st.type) + ' ' + target(st) + '점제' + (isSudden(st) ? ' 선취' : '') +
      ' ' + sum.text +
      ' (' + sum.wins + '승 ' + sum.losses + '패' + (sum.draws ? ' ' + sum.draws + '무' : '') + ')' + who;
  }

  /* 일지 입력칸에 넣을 값 — 종목(게임)·점수·한 줄 메모를 한 번에 채웁니다.
   *  · 파트너·상대(라이벌) 이름도 같이 넘겨 저장할 때 전적이 함께 쌓입니다(bm-v1.54.0).
   *    점수판에 안 적었으면 일지에 이미 적어 둔 이름을 지우지 않습니다.
   *  · 이미 쓴 메모와 완료 훈련은 지우지 않고 그대로 둡니다. */
  function draftPatch(st, draft) {
    var list = games(st);
    if (!list.length) return null;
    var sum = summary(st);
    draft = draft || {};
    var done = (draft.done || []).slice();
    if (done.indexOf('게임') < 0) done.push('게임');
    return {
      gameMode: target(st),
      games: list,
      result: sum.result,
      done: done,
      partner: cleanName(st.partner) || cleanName(draft.partner),
      /* 복식 상대 두 명은 '팀' 칸 라이벌 한 칸에 다 들어가지 않으므로,
       * 맞대결 전적은 상대 1(없으면 상대 2)로 남기고 두 이름 모두 메모에 적습니다. */
      rival: cleanName(st.rival) || cleanName(st.rival2) || cleanName(draft.rival),
      note: (draft.note && String(draft.note).trim()) ? draft.note : memoText(st, sum)
    };
  }

  /* 점수판 위 문구 — 지금 무엇이 걸려 있는지 한 줄로 */
  function stateText(st) {
    var w = winner(st);
    var t = target(st);
    if (w) return { kind: 'over', text: '세트 종료 · ' + scoreText(st) + (w === 'a' ? ' 승' : ' 패') };
    if (deuce(st)) {
      /* 11점제처럼 30점보다 낮은 상한이 있을 때만 듀스 줄에 그 점수를 적습니다
       *  (21·25점제 듀스 문구는 종전 그대로 — 2026-12-16 아침 점검) */
      var dc = capFor(st);
      return { kind: 'deuce', text: '듀스 · 2점 차' + (dc && dc !== CAP ? ' · ' + dc + '점에서 끝' : '로 이겨야 끝나요') };
    }
    if (matchPoint(st)) return { kind: 'point', text: '세트 포인트' };
    if (isSudden(st)) {
      var sa = Number(st.a) || 0, sb = Number(st.b) || 0;
      /* 10-10(선취)처럼 둘 다 한 점 남은 때는 어느 쪽이든 다음 한 점이 세트 */
      if (sa >= t - 1 && sb >= t - 1) return { kind: 'point', text: sa + ':' + sb + ' · 다음 한 점이 세트' };
      return { kind: 'rule', text: t + '점제 · 선취(듀스 없음) · ' + t + '점 먼저' };
    }
    var cap = capOf(t);
    return { kind: 'rule', text: t + '점제 · 2점 차 · ' + (cap ? '최대 ' + cap + '점' : '듀스는 계속') };
  }

  BM.scoreboard = {
    MODES: MODES, TYPES: TYPES, CAP: CAP, CAP11: CAP11, NAME_MAX: NAME_MAX, capOf: capOf,
    create: create, copy: copy, cleanName: cleanName, setName: setName, rivalNames: rivalNames, rivalText: rivalText,
    target: target, normalMode: normalMode, normalType: normalType,
    isSudden: isSudden, setSudden: setSudden, capFor: capFor,
    winner: winner, deuce: deuce, matchPoint: matchPoint,
    point: point, undo: undo, nextSet: nextSet, resetSet: resetSet,
    serveSide: serveSide, setServe: setServe, serveCourt: serveCourt,
    setNo: setNo, setScore: setScore,
    games: games, scoreText: scoreText, summary: summary, memoText: memoText,
    draftPatch: draftPatch, stateText: stateText
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
