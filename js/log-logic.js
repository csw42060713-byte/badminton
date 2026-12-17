/* ============================================================
 * js/log-logic.js — 일지(log) 화면의 '계산·요약'만 모은 곳 (bm-v1.196.0)
 *
 *   조환비 님 Day 27 코딩 팁 — '파일·역할 분리(Modularize)' 이어가기
 *     · 화면 그리기(HTML/DOM)는 js/views/log.js 에 그대로 두고,
 *       값만 받아 값만 돌려주는 순수 계산·요약 규칙을 이 파일로 옮겼습니다.
 *     · 여기에는 화면(DOM)·브라우저 저장소·네트워크·타이머 같은 '바깥'을 만지지 않습니다.
 *       (오늘 날짜도 화면이 넘겨 주는 값/기본값만 쓰고, 스스로 시계를 읽지 않습니다.)
 *
 *   옮겨 온 것
 *     ① 완료 훈련 이름 정리 — 빈 값·중복 버리고 손으로 적은 이름은 그대로 (fillDoneOf)
 *     ② '지난 운동 그대로' 채울 값 — 완료 훈련·시간·컨디션·강도·약점 (fillPatchOf)
 *     ③ 최근 훈련 요약 한 줄 — 날짜·시간·컨디션·강도·통증·훈련·약점 (fillSummary)
 *     ④ 방금 저장한 기록 요약 한 줄 — 공유 카드·저장 스트립 (shareNowSummary)
 *     ⑤ 가장 최근 일지 고르기 (latestRecord · lastFillSource)
 *     ⑥ 파트너·상대 이름 집계 — 최근 일지에서 몇 번 함께/맞붙었는지 (recentDuelNames)
 *     ⑦ 게임 점수 초안·요약 — 'N경기 · N승 N패 → 결과' (draftGames · gamesSummaryText)
 *     ⑧ 메모·영상 접기 요약 (detailSummary)
 *
 *   ※ 주간 횟수·강도 분포 같은 주/월 집계는 원래 js/domain.js(logStats)·js/report.js 가
 *     한곳에서 계산합니다 — 같은 계산을 두 곳에 두지 않으려고(Day 25 한곳 관리) 여기로
 *     가져오지 않았고, 이 파일은 '일지 화면이 직접 만들던 값'만 옮겼습니다.
 *
 *   js/views/log.js 는 이 파일을 `var L = BM.logLogic` 으로만 부릅니다 —
 *   화면 문구(HTML)는 예전 그대로이고, 이 파일만 바꾸면 일지 화면의 요약이 함께 따라갑니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;

  /* ---------- ① 완료 훈련 이름 정리 ----------
   *  · 로그가 남긴 문자열이 아닌 값·빈 값은 버리고, 손으로 적은 이름은 그대로 살립니다.
   *  · 대소문자는 건드리지 않고 앞뒤 공백만 정리합니다(사람이 쓴 이름 그대로). */
  function fillDoneOf(rec) {
    var out = [], seen = {};
    ((rec && rec.done) || []).forEach(function (v) {
      var name = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      if (!name || seen[name]) return;
      seen[name] = true;
      out.push(name);
    });
    return out;
  }

  /* ---------- ② '지난 운동 그대로' 채울 값 ----------
   *  · 날짜·게임 점수·파트너·메모는 비워 둡니다(오늘 것은 사람이 적음).
   *  · 완료 훈련은 12개, 약점은 5개까지 — 화면 칩이 넘치지 않게 하던 그대로입니다. */
  function fillPatchOf(rec) {
    var patch = {};
    if (!rec) return patch;
    var done = fillDoneOf(rec).slice(0, 12);
    if (done.length) patch.done = done;
    if (rec.minutes != null && rec.minutes !== '') patch.minutes = Math.max(0, Math.round(Number(rec.minutes) || 0));
    if (rec.cond != null && rec.cond !== '') patch.cond = Number(rec.cond);
    if (rec.intensity != null && rec.intensity !== '') patch.intensity = Number(rec.intensity);
    var weak = (rec.weakness || []).map(function (w) { return String(w == null ? '' : w).trim(); })
      .filter(Boolean).slice(0, 5);
    if (weak.length) patch.weakness = weak;
    return patch;
  }

  /* ---------- ③ 최근 훈련 요약 한 줄 ----------
   *  화면: '지난 운동 그대로' 버튼 아래 미리보기.
   *  예) '12/9 일지 · 60분 · 컨디션 5~6점 · 강도 7 · 허리 통증 · 풋워크·드라이브' */
  function fillSummary(rec) {
    var bits = [];
    if (rec.date) bits.push(U.shortDay(rec.date) + ' 일지');
    if (rec.minutes) bits.push(rec.minutes + '분');
    if (rec.cond != null && rec.cond !== '') bits.push('컨디션 ' + D.condRangeText(rec.cond));
    if (rec.intensity != null && rec.intensity !== '') bits.push('강도 ' + rec.intensity);
    /* 12/9 06:00 점검 — 오늘 고른 아픈 부위가 저장 직후 요약에서 빠져 있었습니다
     *  ('12/9 일지 · 컨디션 5~6점 · 풋워크.' 만 남음). 이제 '허리 통증'처럼 함께 적습니다. */
    var pain = U.uniq((rec.pain || []).filter(Boolean));
    if (pain.length) bits.push(pain.slice(0, 2).join('·') + ' 통증');
    /* bm-v1.132.0 — 훈련도 함께 채우므로 미리보기에도 훈련 이름을 넣습니다 */
    var done = fillDoneOf(rec);
    if (done.length) bits.push(done.slice(0, 2).join('·') + (done.length > 2 ? ' +' + (done.length - 2) : ''));
    var weak = (rec.weakness || []).filter(Boolean);
    if (weak.length) bits.push(weak.slice(0, 2).join('·'));
    return bits.join(' · ');
  }

  /* ---------- ④ 방금 저장한 기록 요약 한 줄 ----------
   *  화면: 저장 직후 공유 스트립·공유 카드 기본 문구.
   *  · 컨디션은 5단계 이름, 훈련과 약점이 같은 말이면 한 번만 적습니다.
   *  · 아무 값도 없으면 '오늘 기록 그대로', 한 가지만 있으면 '오늘 운동 기록'. */
  function shareNowSummary(rec) {
    if (!rec) return '';
    var bits = [];
    var cond = (rec.cond != null && D.condBandOf) ? D.condBandOf(rec.cond) : null;
    if (cond) bits.push(cond.label || cond.short);
    if (rec.minutes) bits.push(rec.minutes + '분');
    if (rec.intensity) bits.push('강도 ' + rec.intensity);
    var pain = U.uniq((rec.pain || []).filter(Boolean));
    if (pain.length) bits.push(pain.slice(0, 2).join('·') + ' 통증');
    var done = U.uniq((rec.done || []).filter(Boolean));
    var weak = U.uniq((rec.weakness || []).filter(Boolean));
    if (done.length) bits.push(done.slice(0, 2).join('·') + (done.length > 2 ? ' +' + (done.length - 2) : ''));
    /* 오늘 아쉬웠던 기술도 한 줄에 — 훈련 이름과 같은 값이면 두 번 쓰지 않습니다 */
    var weakRest = weak.filter(function (w) { return done.indexOf(w) < 0; }).slice(0, done.length ? 1 : 2);
    if (weakRest.length) bits.push(weakRest.join('·'));
    if (!bits.length) bits.push('오늘 기록 그대로');
    else if (bits.length === 1) bits.push('오늘 운동 기록');
    return bits.join(' · ');
  }

  /* ---------- ⑤ 일지 고르기 ---------- */
  /* 일지 기록은 store.derive 에서 최신순이라 records[0] 이 가장 최근입니다. */
  function latestRecord(state) {
    var recs = (state && state.data && state.data.records) || [];
    return recs.length ? recs[0] : null;
  }

  /* '지난 운동 그대로' 의 원본 일지 — **오늘 이전**의 가장 최근 운동.
   *  · 저장 직후 방금 쓴 오늘 일지를 그대로 불러오면 같은 날 일지를 두 번 저장하기 쉽습니다
   *    (2026-12-03 18시 점검).
   *  · 지난 일지를 고치는 중이면 그 일지가 아니라 그보다 앞선 운동에서 가져옵니다.
   *  · 오늘 날짜는 화면이 넘겨 줍니다(opts.today) — 없으면 U.ymd() 로 오늘을 봅니다. */
  function lastFillSource(state, opts) {
    var o = opts || {};
    var recs = (state && state.data && state.data.records) || [];
    var editId = (state && state.ui && state.ui.editLogId) || o.editId;
    var editRec = null;
    if (editId) {
      for (var j = 0; j < recs.length; j++) {
        if (String(recs[j].id) === String(editId)) { editRec = recs[j]; break; }
      }
    }
    var today = o.today || U.ymd();
    var before = editRec ? String(editRec.date || today) : today;
    for (var i = 0; i < recs.length; i++) {
      if (editId && String(recs[i].id) === String(editId)) continue;
      var d = String(recs[i].date || '');
      if (!d) continue;
      if (d < before) return recs[i];
    }
    return null;
  }

  /* ---------- ⑥ 파트너·상대 이름 집계 ----------
   *  최근 일지에서 `파트너`(함께 친 사람) 또는 `상대`(맞붙은 사람)로 적힌 이름을
   *  몇 번 나왔는지·마지막이 언제인지 세어 많이 나온 순서로 돌려줍니다.
   *  · 내 닉네임·깨진 JSON 조각('{...')은 칩으로 띄우지 않습니다.
   *  · opts.fill 이면 이름이 모자랄 때 친구 목록으로 채웁니다(처음 적는 사람도 한 번에). */
  function recentDuelNames(state, field, limit, opts) {
    var o = opts || {};
    var max = Math.max(1, U.num(limit, 4) || 4);
    var me = (state && state.me) || {};
    var myNick = String((me && me.nick) || '').trim();
    var list = [], byName = {};
    function add(name, at) {
      var n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
      /* 깨진 팀 JSON이 이름처럼 남은 값('{...')은 칩으로 띄우지 않습니다 */
      if (!n || n === myNick || n.indexOf('{') >= 0 || n.indexOf('}') >= 0) return;
      var e = byName[n];
      if (!e) { e = byName[n] = { name: n, count: 0, last: '' }; list.push(e); }
      e.count += 1;
      if (at && String(at) > e.last) e.last = String(at);
    }
    ((state && state.data && state.data.records) || []).forEach(function (r) {
      var meta = r ? D.logMeta(r) : null;
      if (meta && meta[field]) add(meta[field], r.date || r.createdAt || '');
    });
    list.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.last < b.last ? 1 : a.last > b.last ? -1 : 0;
    });
    var names = list.slice(0, max).map(function (e) { return e.name; });
    if (o.fill && names.length < max) {
      ((state && state.data && state.data.friends) || []).forEach(function (f) {
        if (names.length >= max) return;
        var n = String((f && f.nick) || '').replace(/\s+/g, ' ').trim();
        if (!n || n === myNick || names.indexOf(n) >= 0) return;
        names.push(n);
      });
    }
    return names;
  }

  function recentPartnerNames(state, limit) { return recentDuelNames(state, 'partner', limit, { fill: true }); }
  function recentRivalNames(state, limit) { return recentDuelNames(state, 'rival', limit); }

  /* ---------- ⑦ 게임 점수 초안·요약 ---------- */
  /* 점수판이 채운 값이 있으면 그 games, 옛 일지의 한 경기 점수(score)면 그것, 없으면 빈 한 줄. */
  function draftGames(d) {
    if (d.games && d.games.length) return d.games;
    if (d.score) return [{ a: d.score.a, b: d.score.b }];
    return [{ a: '', b: '' }];
  }

  /* '3경기 · 2승 1패 → 승' — 점수가 비어 있으면 무엇을 하면 되는지 한 줄. */
  function gamesSummaryText(games) {
    var sum = D.gamesSummary(D.cleanGames(games));
    if (!sum.count) return '점수를 넣으면 승패를 자동으로 계산해요';
    return sum.count + '경기 · ' + sum.wins + '승 ' + sum.losses + '패' +
      (sum.draws ? ' ' + sum.draws + '무' : '') + ' → <b>' + U.esc(sum.result) + '</b>';
  }

  /* ---------- ⑧ 메모·영상 접기 요약 ---------- */
  function detailSummary(d) {
    var bits = [];
    if (String((d && d.note) || '').trim()) bits.push('메모');
    if (String((d && d.video) || '').trim()) bits.push('영상');
    return bits.length ? bits.join(' · ') + ' 있음' : '';
  }

  BM.logLogic = {
    fillDoneOf: fillDoneOf,
    fillPatchOf: fillPatchOf,
    fillSummary: fillSummary,
    shareNowSummary: shareNowSummary,
    latestRecord: latestRecord,
    lastFillSource: lastFillSource,
    recentDuelNames: recentDuelNames,
    recentPartnerNames: recentPartnerNames,
    recentRivalNames: recentRivalNames,
    draftGames: draftGames,
    gamesSummaryText: gamesSummaryText,
    detailSummary: detailSummary
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
